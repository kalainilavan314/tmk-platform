"""Registration, consent and registration progress (BRD A03 to A18).

A new account starts with Identity "Draft" (the Express states
"nic_format" for a well-formed NIC, otherwise "unverified") and a Pending
membership. Format checks never verify anyone (FR-AUTH-011, FR-REG-016).
A13 can confirm a mobile number before the account exists: an SMS code to
the number gives a 30-minute proof (phone_proofs), and registration makes
that number the recovery contact (FR-REG-028). An optional email is kept as
given, unconfirmed.
"""

import uuid
from dataclasses import dataclass
from datetime import UTC, date, datetime

from sqlalchemy.orm import Session

from app.core.security import hash_password, nic_hash, one_time_code_hash, passport_hash
from app.integrations.sms import SmsSender
from app.modules.audit import service as audit
from app.modules.identity.documents import repository as documents_repository
from app.modules.identity.recovery import repository as recovery_repository
from app.modules.identity.recovery import rules as recovery_rules
from app.modules.identity.recovery import service as recovery_service
from app.modules.identity.recovery.rules import MAX_REGISTRATIONS_PER_IP_PER_HOUR
from app.modules.identity.registration import phone_proofs, repository, rules
from app.modules.identity.registration.repository import NewMember
from app.modules.identity.registration.rules import Route
from app.modules.identity.reviews import repository as reviews_repository
from app.modules.identity.reviews.rules import REQUIRED_DOCUMENTS
from app.modules.membership.invitations import repository as invitations
from app.modules.membership import repository as membership_repository
from app.modules.membership.rules import NOTICE_VERSIONS, ConsentType


class RegistrationRefused(Exception):
    def __init__(self, problems: list[str]) -> None:
        super().__init__(", ".join(problems))
        self.problems = problems


class AlreadyRegistered(Exception):
    """The ID number belongs to an account already; the app offers sign-in and recovery (FR-AUTH-012)."""


class TooManyRegistrations(Exception):
    """[ASSUMPTION] More than a handful of new accounts from one address in an hour."""


class NoticeOutdated(Exception):
    """The member was shown an older version of the notice than the current one."""


@dataclass(frozen=True)
class Registration:
    route: Route
    id_number: str
    passport_country: str | None
    full_name: str
    password: str
    language: str
    dob: date | None
    gender: str | None
    district_code: str | None
    ds_code: str | None
    gs_code: str | None
    referral_code: str | None
    survey_answers: dict[str, str]
    phone_proof: str | None = None
    email: str | None = None


@dataclass(frozen=True)
class Registered:
    member_id: uuid.UUID
    referral_accepted: bool | None  # None when no code was given


def id_hash(route: Route, id_number: str, passport_country: str | None, pepper: str) -> str:
    if route == "nic":
        return nic_hash(id_number, pepper)
    assert passport_country is not None
    return passport_hash(id_number, passport_country, pepper)


def register(
    db: Session, form: Registration, *, pepper: str, passport_pattern: str, ip: str, jwt_secret: str
) -> Registered:
    if recovery_repository.registrations_from(db, ip) >= MAX_REGISTRATIONS_PER_IP_PER_HOUR:
        raise TooManyRegistrations()
    id_number = rules.normalise_id_number(form.id_number)
    country = form.passport_country.strip().upper() if form.passport_country else None
    problems = [
        *rules.check_name(form.full_name),
        *rules.check_id_number(form.route, id_number, country, passport_pattern),
        *rules.check_password(form.password, id_number),
        *rules.check_birth_date(form.dob, datetime.now(UTC).date()),
        *rules.check_area(form.district_code, form.ds_code, form.gs_code),
    ]
    email = rules.normalise_email(form.email) if form.email else None
    problems += rules.check_email(email)
    phone: str | None = None
    if form.phone_proof:
        try:
            phone = phone_proofs.read(form.phone_proof, jwt_secret)
        except phone_proofs.InvalidPhoneProof:
            problems.append("phone_confirmation_expired")
        else:
            if recovery_repository.phone_in_use(db, phone, _NO_MEMBER):
                problems.append("phone_unavailable")
    if not problems and not repository.area_exists(db, form.district_code, form.ds_code, form.gs_code):
        problems.append("unknown_area")
    if problems:
        raise RegistrationRefused(problems)

    hashed_id = id_hash(form.route, id_number, country, pepper)
    if repository.id_number_taken(db, hashed_id):
        raise AlreadyRegistered()

    referrer = repository.find_referrer(db, form.referral_code) if form.referral_code else None
    # A NIC in a valid format is all sign-up can attest; it is not identity verification.
    status = "nic_format" if form.route == "nic" else "unverified"
    try:
        member_id = repository.insert_member(
            db,
            NewMember(
                full_name=form.full_name.strip(),
                id_hash=hashed_id,
                verification_status=status,
                password_hash=hash_password(form.password),
                language=form.language,
                dob=form.dob,
                gender=form.gender,
                district_code=form.district_code,
                ds_code=form.ds_code,
                gs_code=form.gs_code,
                referred_by=referrer,
            ),
        )
    except repository.IdNumberTaken:
        raise AlreadyRegistered() from None

    repository.insert_identity_record(db, member_id, form.route, country)
    repository.record_initial_verification(db, member_id, status)
    membership_repository.record_consent(db, member_id, "terms_and_privacy", NOTICE_VERSIONS["terms_and_privacy"])
    if referrer:
        repository.record_referral(db, referrer, member_id)
        if form.referral_code and form.referral_code.strip().upper().startswith("INV-"):
            invitations.mark_joined(db, form.referral_code.strip().upper(), member_id)
    if form.survey_answers:
        repository.save_survey_answers(db, member_id, form.survey_answers)
    if phone:
        recovery_repository.set_contact(db, member_id, phone, confirmed_by=None)
    if email:
        repository.save_email(db, member_id, email)
    # Ids and the route only: never the ID number, its hash or survey answers.
    audit.record(
        db,
        actor_id=member_id,
        action="identity.account.registered",
        target_type="member",
        target_id=str(member_id),
        details={"memberId": str(member_id), "route": form.route, "phoneConfirmed": phone is not None, "emailGiven": email is not None},
        ip=ip,
    )
    db.commit()
    return Registered(member_id=member_id, referral_accepted=(referrer is not None) if form.referral_code else None)


# No account has this id; phone_in_use then asks whether any account has the number.
_NO_MEMBER = uuid.UUID(int=0)


class InvalidPhone(Exception):
    pass


class PhoneUnavailable(Exception):
    pass


class CodeRefused(Exception):
    def __init__(self, reason: str) -> None:
        super().__init__(reason)
        self.reason = reason


def send_sign_up_code(db: Session, sms: SmsSender, raw_phone: str, ip: str, jwt_secret: str) -> str:
    """A13: send a code to the number typed during sign-up, within the code limits shared with
    recovery and a further limit per address. The answer never says whether an account has the
    number; only someone holding the phone learns that, at confirm."""
    phone = recovery_rules.normalise_phone(raw_phone)
    if phone is None or not phone.startswith(rules.SIGN_UP_PHONE_PREFIX):
        raise InvalidPhone()
    if repository.sign_up_codes_from(db, ip) >= rules.MAX_SIGN_UP_CODES_PER_IP_PER_HOUR:
        raise recovery_service.TooManyRequests(3600)
    return recovery_service.send_code(db, sms, phone=phone, purpose=recovery_rules.REGISTER_PHONE, ip=ip, jwt_secret=jwt_secret)


def confirm_sign_up_phone(db: Session, raw_phone: str, code: str, jwt_secret: str) -> str:
    """A13: the code is right, so the person holds the phone; returns the proof registration takes."""
    phone = recovery_rules.normalise_phone(raw_phone)
    if phone is None:
        raise InvalidPhone()
    result = recovery_repository.consume_code(
        db, phone=phone, purpose=recovery_rules.REGISTER_PHONE, code_hash=one_time_code_hash(code, jwt_secret)
    )
    db.commit()  # keep the attempt count, or the code's use
    if result != "ok":
        raise CodeRefused("too_many_attempts" if result == "too_many_attempts" else "invalid_code")
    if recovery_repository.phone_in_use(db, phone, _NO_MEMBER):
        raise PhoneUnavailable()
    return phone_proofs.sign(phone, jwt_secret)


def give_consent(db: Session, member_id: uuid.UUID, consent_type: ConsentType, notice_version: str, ip: str) -> None:
    """Record consent to the notice the member was shown (BR-008); it must be the current one."""
    current = NOTICE_VERSIONS[consent_type]
    if notice_version != current:
        raise NoticeOutdated()
    if membership_repository.has_consent(db, member_id, consent_type, current):
        return
    membership_repository.record_consent(db, member_id, consent_type, current)
    audit.record(
        db,
        actor_id=member_id,
        action="membership.consent.given",
        target_type="member",
        target_id=str(member_id),
        details={"memberId": str(member_id), "consentType": consent_type, "noticeVersion": current},
        ip=ip,
    )
    db.commit()


def has_identity_consent(db: Session, member_id: uuid.UUID) -> bool:
    return membership_repository.has_consent(db, member_id, "identity_review", NOTICE_VERSIONS["identity_review"])


@dataclass(frozen=True)
class Step:
    name: str
    done: bool


@dataclass(frozen=True)
class Progress:
    route: str
    steps: list[Step]
    review_state: str | None

    @property
    def next_step(self) -> str | None:
        return next((step.name for step in self.steps if not step.done), None)


def progress(db: Session, member_id: uuid.UUID) -> Progress:
    """Where the member is in registration (FR-AUTH-009, FR-REG-017): consent, each image
    the route needs, then submission. Accepted items are never asked for again."""
    route = repository.account_route(db, member_id)
    received = {d.kind for d in documents_repository.current_documents(db, member_id)}
    review = reviews_repository.latest_review(db, member_id)
    # Confirmed already (also by the Express app before /v1): the review refuses a new
    # submission as already_verified, so asking for these steps would trap the member.
    already_verified = repository.identity_confirmed(db, member_id)
    steps = [
        Step("identity_consent", already_verified or has_identity_consent(db, member_id)),
        *(Step(kind, already_verified or kind in received) for kind in REQUIRED_DOCUMENTS[route]),  # type: ignore[index]
        Step("submit", already_verified or review is not None),
    ]
    review_state = review.state if review else "verified" if already_verified else None
    return Progress(route=route, steps=steps, review_state=review_state)
