"""Database plumbing: engine, session factory, declarative Base and the `get_db` dependency."""

from collections.abc import Iterator

from sqlalchemy import MetaData, create_engine
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from app.config import DATABASE_URL

# Predictable constraint names (e.g. "uq_events_event_code") make IntegrityErrors
# easy to map to clear API errors in the service layer.
NAMING_CONVENTION = {
    "ix": "ix_%(column_0_label)s",
    "uq": "uq_%(table_name)s_%(column_0_name)s",
    "ck": "ck_%(table_name)s_%(constraint_name)s",
    "fk": "fk_%(table_name)s_%(column_0_name)s_%(referred_table_name)s",
    "pk": "pk_%(table_name)s",
}


class Base(DeclarativeBase):
    metadata = MetaData(naming_convention=NAMING_CONVENTION)


engine = create_engine(DATABASE_URL, pool_pre_ping=True)
SessionLocal = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)


def get_db() -> Iterator[Session]:
    """FastAPI dependency: one session per request, always closed afterwards."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def violated_constraint(error: IntegrityError) -> str | None:
    """Name of the constraint an IntegrityError broke (see NAMING_CONVENTION), if PostgreSQL says."""
    return getattr(getattr(error.orig, "diag", None), "constraint_name", None)
