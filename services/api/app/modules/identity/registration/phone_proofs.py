"""The short-lived proof, between a correct sign-up SMS code (A13) and registration, that the person
holds the phone number.

No account exists yet when A13 confirms the number, so the proof names only the number. It expires
after 30 minutes and is signed with a key derived from JWT_SECRET for this purpose alone, with its own
audience, so it can never be used as a session or a reset token. Registration checks again that no
other account has the number.
"""

import hashlib
import hmac
from datetime import UTC, datetime, timedelta

import jwt

LIFETIME = timedelta(minutes=30)
_AUDIENCE = "my-people:registration-phone"


class InvalidPhoneProof(Exception):
    pass


def _key(jwt_secret: str) -> bytes:
    return hmac.new(jwt_secret.encode("utf-8"), b"my-people registration phone v1", hashlib.sha256).digest()


def sign(phone: str, jwt_secret: str, issued_at: datetime | None = None) -> str:
    issued_at = issued_at or datetime.now(UTC)
    payload = {
        "sub": phone,
        "aud": _AUDIENCE,
        "iat": int(issued_at.timestamp()),
        "exp": int((issued_at + LIFETIME).timestamp()),
    }
    return jwt.encode(payload, _key(jwt_secret), algorithm="HS256")


def read(token: str, jwt_secret: str) -> str:
    """The confirmed phone number."""
    try:
        payload = jwt.decode(token, _key(jwt_secret), algorithms=["HS256"], audience=_AUDIENCE, options={"require": ["sub", "exp"]})
        return str(payload["sub"])
    except (jwt.InvalidTokenError, ValueError, TypeError):
        raise InvalidPhoneProof() from None
