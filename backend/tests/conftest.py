"""Shared pytest fixtures.

Every test runs against the real PostgreSQL test database (`ticketcraft_test`).
Each test gets a session bound to an outer transaction that is rolled back
afterwards, so tests never see each other's data.
"""

import os
from pathlib import Path

import pytest
from dotenv import load_dotenv
from sqlalchemy import create_engine
from sqlalchemy.orm import Session

# Must be set before the app is imported. Long enough to avoid PyJWT's weak-key warning.
os.environ["JWT_SECRET_KEY"] = "test-only-secret-key-at-least-32-bytes-long"

from app import models  # noqa: E402,F401  (registers all tables on Base.metadata)
from app.database import Base  # noqa: E402

load_dotenv(Path(__file__).resolve().parents[1] / ".env")  # backend/.env

TEST_DATABASE_URL = os.getenv(
    "TEST_DATABASE_URL",
    "postgresql+psycopg://postgres:postgres@localhost:5432/ticketcraft_test",
)


@pytest.fixture(scope="session")
def engine():
    # Safety net: the schema is dropped and recreated, so never point this at a real database.
    assert TEST_DATABASE_URL.rsplit("/", 1)[-1].endswith("_test"), (
        "TEST_DATABASE_URL must point to a database whose name ends with '_test'"
    )
    engine = create_engine(TEST_DATABASE_URL)
    Base.metadata.drop_all(engine)
    Base.metadata.create_all(engine)
    yield engine
    Base.metadata.drop_all(engine)
    engine.dispose()


@pytest.fixture
def db(engine):
    connection = engine.connect()
    outer_transaction = connection.begin()
    session = Session(bind=connection, join_transaction_mode="create_savepoint")
    yield session
    session.close()
    outer_transaction.rollback()
    connection.close()


@pytest.fixture
def client(db):
    """HTTP test client whose requests use the same rolled-back test session."""
    # Imported lazily so the model tests don't depend on the API existing.
    from fastapi.testclient import TestClient

    from app.database import get_db
    from app.main import app

    app.dependency_overrides[get_db] = lambda: db
    # Deliberately NOT used as a context manager: that would run the app's startup
    # (table creation) against the real dev database. test_startup.py covers startup.
    yield TestClient(app)
    app.dependency_overrides.clear()


@pytest.fixture
def make_user(db):
    """Factory that inserts a user directly (no HTTP, no real password hash)."""
    from app.models import User, UserRole

    def _make_user(email="user@example.com", role=UserRole.USER):
        user = User(email=email, name="Test User", hashed_password="not-a-real-hash", role=role)
        db.add(user)
        db.commit()  # commit (not flush): see the note on make_event
        return user

    return _make_user


def _bearer_for(user):
    from app.security import create_access_token

    return {"Authorization": f"Bearer {create_access_token(user.id)}"}


@pytest.fixture
def admin_headers(make_user):
    """Authorization header for a logged-in admin."""
    from app.models import UserRole

    return _bearer_for(make_user(email="admin@example.com", role=UserRole.ADMIN))


@pytest.fixture
def regular_user(make_user):
    """The regular user that `user_headers` logs in as."""
    return make_user(email="user@example.com")


@pytest.fixture
def user_headers(regular_user):
    """Authorization header for a logged-in regular user."""
    return _bearer_for(regular_user)


@pytest.fixture
def make_event(db):
    """Factory that inserts an event directly. Defaults: upcoming, 50 seats, 100.00 per ticket."""
    import itertools
    from datetime import datetime, timedelta, timezone
    from decimal import Decimal

    from app.models import Event, EventCategory

    numbers = itertools.count(1)

    def _make_event(**overrides):
        n = next(numbers)
        fields = dict(
            event_code=f"EVT-{n:03d}",
            name=f"Event {n}",
            venue="City Arena",
            category=EventCategory.CONCERT,
            starts_at=datetime.now(timezone.utc) + timedelta(days=30),
            ticket_price=Decimal("100.00"),
            seats_available=50,
        )
        fields.update(overrides)
        event = Event(**fields)
        db.add(event)
        # Commit, not flush: when a service rolls back after a failed request, only that
        # request's work may be undone. Committed rows survive; the outer transaction opened
        # by the db fixture still discards everything when the test ends.
        db.commit()
        return event

    return _make_event


@pytest.fixture
def make_booking(db):
    """Factory that inserts a booking directly (committed, like make_event).

    Seats are NOT decremented: set the event's seats_available to what the test needs.
    """
    from app.models import Booking, BookingStatus

    def _make_booking(user, event, tickets=2, status=BookingStatus.CONFIRMED,
                      total_price=None, booked_at=None):
        fields = dict(
            user=user,
            event=event,
            tickets=tickets,
            status=status,
            total_price=total_price if total_price is not None else event.ticket_price * tickets,
        )
        if booked_at is not None:
            fields["booked_at"] = booked_at
        booking = Booking(**fields)
        db.add(booking)
        db.commit()
        return booking

    return _make_booking
