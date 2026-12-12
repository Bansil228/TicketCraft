"""Authentication business rules. Knows nothing about HTTP."""

from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models import User, UserRole
from app.security import hash_password, verify_password


class EmailAlreadyRegisteredError(Exception):
    """Another account already uses this email."""


class InvalidCredentialsError(Exception):
    """Email/password pair did not match. Deliberately vague to avoid revealing which part."""


# Used to spend the same time on bcrypt when the email is unknown, so response time
# does not reveal which emails are registered.
_DUMMY_HASH = hash_password("timing-equaliser")


def register_user(db: Session, name: str, email: str, password: str) -> User:
    """Create a regular user. The role is never caller-controlled."""
    user = User(
        name=name,
        email=email,
        hashed_password=hash_password(password),
        role=UserRole.USER,
    )
    db.add(user)
    try:
        # Rely on the UNIQUE constraint instead of check-then-insert, which two
        # simultaneous sign-ups could both pass.
        db.commit()
    except IntegrityError:
        db.rollback()
        raise EmailAlreadyRegisteredError(email) from None
    return user


def authenticate_user(db: Session, email: str, password: str) -> User:
    user = db.scalar(select(User).where(User.email == email))
    password_ok = verify_password(password, user.hashed_password if user else _DUMMY_HASH)
    if user is None or not password_ok:
        raise InvalidCredentialsError()
    return user
