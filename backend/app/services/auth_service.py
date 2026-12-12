"""Authentication business rules. Knows nothing about HTTP."""

from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.database import violated_constraint
from app.models import User, UserRole
from app.security import hash_password, verify_password


_EMAIL_CONSTRAINT = "uq_users_email"  # name given by the naming convention in database.py


class EmailAlreadyRegisteredError(Exception):
    """Another account already uses this email."""


class InvalidCredentialsError(Exception):
    """Email/password pair did not match. Deliberately vague to avoid revealing which part."""


# Used to spend the same time on bcrypt when the email is unknown, so response time
# does not reveal which emails are registered.
_DUMMY_HASH = hash_password("timing-equaliser")


def _create_user(db: Session, name: str, email: str, password: str, role: UserRole) -> User:
    user = User(name=name, email=email, hashed_password=hash_password(password), role=role)
    db.add(user)
    try:
        # Rely on the UNIQUE constraint instead of check-then-insert, which two
        # simultaneous sign-ups could both pass.
        db.commit()
    except IntegrityError as error:
        db.rollback()
        if violated_constraint(error) == _EMAIL_CONSTRAINT:
            raise EmailAlreadyRegisteredError(email) from None
        raise  # any other violated rule is a bug, not a duplicate email
    return user


def register_user(db: Session, name: str, email: str, password: str) -> User:
    """Create a regular user. The role is never caller-controlled."""
    return _create_user(db, name, email, password, UserRole.USER)


def create_admin(db: Session, name: str, email: str, password: str) -> tuple[User, bool]:
    """Create an admin, or promote the existing account with this email.

    Returns (user, created). An existing account keeps its name and password, so running
    this again can never overwrite someone's login. Only reachable from the CLI, never HTTP.
    """
    user = db.scalar(select(User).where(User.email == email))
    if user is None:
        return _create_user(db, name, email, password, UserRole.ADMIN), True
    if user.role != UserRole.ADMIN:
        user.role = UserRole.ADMIN
        db.commit()
    return user, False


def authenticate_user(db: Session, email: str, password: str) -> User:
    user = db.scalar(select(User).where(User.email == email))
    password_ok = verify_password(password, user.hashed_password if user else _DUMMY_HASH)
    if user is None or not password_ok:
        raise InvalidCredentialsError()
    return user
