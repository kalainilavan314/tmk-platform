from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from sqlalchemy.orm import Session

from app.core.config import Settings
from app.core.request_info import client_ip
from app.db.session import get_db
from app.integrations.sms import DevelopmentSms, SmsDeliveryFailed, SmsSender, SmsUnavailable
from app.modules.auth.dependencies import CurrentMember
from app.modules.auth import service as auth_service
from app.modules.auth.device import describe
from app.modules.auth.repository import find_session_member
from app.modules.auth.session_cookie import set_refresh_cookie, set_session_cookie
from app.modules.identity.recovery import service as recovery_service
from app.modules.identity.recovery.schemas import CodeSentOut
from app.modules.identity.registration import service
from app.modules.identity.registration.schemas import (
    ConsentInput,
    NoticesOut,
    PhoneProofOut,
    ProgressOut,
    RegistrationInput,
    RegistrationOut,
    SignUpPhoneConfirmInput,
    SignUpPhoneInput,
)
from app.modules.membership.repository import find_member_profile
from app.modules.membership.rules import NOTICE_VERSIONS
from app.modules.membership.schemas import MemberProfile

router = APIRouter(prefix="/v1/identity", tags=["registration"])

Db = Annotated[Session, Depends(get_db)]


@router.post(
    "/register",
    status_code=status.HTTP_201_CREATED,
    responses={
        409: {"description": "already_registered: sign in or recover the account instead (FR-AUTH-012)"},
        429: {"description": "too_many_requests: too many new accounts from this address in the last hour"},
        422: {"description": '{"code": "registration_refused", "problems": [...]}, or an invalid body'},
    },
)
def register(body: RegistrationInput, request: Request, response: Response, db: Db) -> RegistrationOut:
    """Create an account with the NIC or passport route (A03, FR-AUTH-010 to 013).

    Returns a session like sign-in. The identity is "Draft" and the
    membership pending; nothing about the person is verified yet.
    """
    settings: Settings = request.app.state.settings
    form = service.Registration(
        route=body.route,
        id_number=body.id_number,
        passport_country=body.passport_country,
        full_name=body.full_name,
        password=body.password,
        language=body.language,
        dob=body.dob,
        gender=body.gender,
        district_code=body.district_code,
        ds_code=body.ds_code,
        gs_code=body.gs_code,
        referral_code=body.referral_code,
        survey_answers=dict(body.survey_answers),
        phone_proof=body.phone_proof,
        email=body.email,
    )
    try:
        registered = service.register(
            db,
            form,
            pepper=settings.nic_pepper.get_secret_value(),
            passport_pattern=settings.passport_number_pattern,
            ip=client_ip(request),
            jwt_secret=settings.jwt_secret.get_secret_value(),
        )
    except service.RegistrationRefused as error:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail={"code": "registration_refused", "problems": error.problems},
        ) from None
    except service.AlreadyRegistered:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="already_registered") from None
    except service.TooManyRegistrations:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS, detail="too_many_requests", headers={"Retry-After": "3600"}
        ) from None

    member = find_session_member(db, registered.member_id)
    assert member is not None
    device = describe(request.headers.get("user-agent"), request.headers.get("x-device-id"))
    signed_in = auth_service.start_session(
        db, member.id, member.session_version, device, settings.jwt_secret.get_secret_value()
    )
    set_session_cookie(response, signed_in.token, settings)
    set_refresh_cookie(response, signed_in.refresh_token, settings)
    profile = find_member_profile(db, registered.member_id)
    assert profile is not None
    return RegistrationOut(
        token=signed_in.token,
        refresh_token=signed_in.refresh_token,
        member=MemberProfile.model_validate(dict(profile)),
        referral_accepted=registered.referral_accepted,
    )


@router.post(
    "/register/phone",
    status_code=status.HTTP_202_ACCEPTED,
    responses={
        422: {"description": "invalid_phone: not a Sri Lankan mobile number"},
        429: {"description": "too_many_requests, with Retry-After"},
        502: {"description": "sms_failed"},
        503: {"description": "sms_not_configured"},
    },
)
def send_sign_up_code(body: SignUpPhoneInput, request: Request, db: Db) -> CodeSentOut:
    """A13 "Confirm by SMS code": send a six-digit code to the number before the account exists."""
    sms: SmsSender = request.app.state.sms
    settings: Settings = request.app.state.settings
    try:
        code = service.send_sign_up_code(db, sms, body.phone, client_ip(request), settings.jwt_secret.get_secret_value())
    except service.InvalidPhone:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_CONTENT, detail="invalid_phone") from None
    except recovery_service.TooManyRequests as error:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS, detail="too_many_requests", headers={"Retry-After": str(error.retry_after)}
        ) from None
    except SmsDeliveryFailed:
        raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail="sms_failed") from None
    except SmsUnavailable:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail="sms_not_configured") from None
    # Only the in-memory development outbox ever returns a code.
    return CodeSentOut(sent=True, dev_code=code if isinstance(sms, DevelopmentSms) else None)


@router.post(
    "/register/phone/confirm",
    responses={
        401: {"description": "invalid_code or too_many_attempts"},
        409: {"description": "phone_unavailable: another account has this number"},
        422: {"description": "invalid_phone"},
    },
)
def confirm_sign_up_phone(body: SignUpPhoneConfirmInput, request: Request, db: Db) -> PhoneProofOut:
    """A13: the code from the SMS. Gives a 30-minute proof to send with the registration."""
    settings: Settings = request.app.state.settings
    try:
        proof = service.confirm_sign_up_phone(db, body.phone, body.code, settings.jwt_secret.get_secret_value())
    except service.InvalidPhone:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_CONTENT, detail="invalid_phone") from None
    except service.CodeRefused as error:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail=error.reason) from None
    except service.PhoneUnavailable:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="phone_unavailable") from None
    return PhoneProofOut(phone_proof=proof)


@router.get("/notices")
def read_notices() -> NoticesOut:
    """The current notice versions. Apps show these notices and send their version back with consent."""
    return NoticesOut(
        terms_and_privacy=NOTICE_VERSIONS["terms_and_privacy"], identity_review=NOTICE_VERSIONS["identity_review"]
    )


@router.post(
    "/me/consent",
    status_code=status.HTTP_204_NO_CONTENT,
    responses={409: {"description": "notice_outdated: show the current notice and ask again"}},
)
def give_identity_consent(body: ConsentInput, member: CurrentMember, request: Request, db: Db) -> None:
    """A04: consent to identity review, given before any image is uploaded (BR-008, FR-REG-003)."""
    try:
        service.give_consent(db, member.id, "identity_review", body.notice_version, client_ip(request))
    except service.NoticeOutdated:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="notice_outdated") from None


@router.get("/me/progress")
def read_my_progress(member: CurrentMember, db: Db) -> ProgressOut:
    """Each registration step and whether it is done, and the next one (FR-AUTH-009, FR-REG-017)."""
    return ProgressOut.from_progress(service.progress(db, member.id))
