"""Password hashing (bcrypt) and JWT creation/verification."""

import os
from datetime import datetime, timedelta, timezone

import bcrypt
import jwt

JWT_ALGORITHM = "HS256"
DEFAULT_TOKEN_LIFETIME = timedelta(minutes=60)

# bcrypt silently ignores everything after 72 bytes, so longer passwords are rejected up front.
BCRYPT_MAX_PASSWORD_BYTES = 72


def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()


def verify_password(password: str, hashed_password: str) -> bool:
    return bcrypt.checkpw(password.encode(), hashed_password.encode())


def _secret_key() -> str:
    # Read on every call (not at import) so a missing key fails loudly where it is used.
    return os.environ["JWT_SECRET_KEY"]


def create_access_token(user_id: int, expires_delta: timedelta | None = None) -> str:
    """Sign a short-lived token that identifies the user. Role is deliberately NOT included:
    it is always read from the database so role changes apply immediately."""
    issued_at = datetime.now(timezone.utc)
    claims = {
        "sub": str(user_id),  # JWT spec requires the subject to be a string
        "iat": issued_at,
        "exp": issued_at + (expires_delta if expires_delta is not None else DEFAULT_TOKEN_LIFETIME),
    }
    return jwt.encode(claims, _secret_key(), algorithm=JWT_ALGORITHM)


def decode_access_token(token: str) -> int:
    """Return the user id from a valid token.

    Raises jwt.PyJWTError for a bad signature, expiry, wrong algorithm or missing claims,
    and ValueError if the subject is not a user id.
    """
    claims = jwt.decode(
        token,
        _secret_key(),
        algorithms=[JWT_ALGORITHM],  # pinning the algorithm blocks "alg: none" tokens
        options={"require": ["sub", "exp"]},
    )
    return int(claims["sub"])
