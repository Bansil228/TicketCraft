"""Schema tests: the database itself must enforce the core data rules.

Service-layer validation gives friendly errors, but these constraints are the
last line of defence (e.g. against concurrent bookings driving seats negative).
Invalid enum values are inserted with raw SQL so the test proves the *database*
rejects them, not just the ORM.
"""

from datetime import datetime, timedelta, timezone
from decimal import Decimal

import pytest
from sqlalchemy import select, text
from sqlalchemy.exc import IntegrityError

from app.models import Booking, BookingStatus, Event, EventCategory, User, UserRole


# ---------- helpers ----------

def make_user(db, email="alice@example.com", **overrides):
    user = User(email=email, name="Alice", hashed_password="hashed", **overrides)
    db.add(user)
    db.flush()
    return user


def make_event(db, event_code="EVT-001", **overrides):
    fields = dict(
        event_code=event_code,
        name="Rock Night",
        venue="City Arena",
        category=EventCategory.CONCERT,
        starts_at=datetime.now(timezone.utc) + timedelta(days=30),
        ticket_price=Decimal("499.00"),
        seats_available=100,
    )
    fields.update(overrides)
    event = Event(**fields)
    db.add(event)
    db.flush()
    return event


def make_booking(db, user, event, **overrides):
    fields = dict(user=user, event=event, tickets=2, total_price=Decimal("998.00"))
    fields.update(overrides)
    booking = Booking(**fields)
    db.add(booking)
    db.flush()
    return booking


# ---------- users ----------

def test_user_defaults_to_regular_role_and_records_created_at(db):
    user = make_user(db)
    db.refresh(user)

    assert user.id is not None
    assert user.role == UserRole.USER
    assert user.created_at is not None


def test_user_email_must_be_unique(db):
    make_user(db, email="dup@example.com")

    with pytest.raises(IntegrityError):
        make_user(db, email="dup@example.com")


def test_user_role_rejects_unknown_value(db):
    with pytest.raises(IntegrityError):
        db.execute(text(
            "INSERT INTO users (email, name, hashed_password, role) "
            "VALUES ('x@example.com', 'X', 'hashed', 'superuser')"
        ))


# ---------- events ----------

def test_event_persists_all_required_fields(db):
    event = make_event(db)
    db.refresh(event)

    assert event.id is not None
    assert event.event_code == "EVT-001"
    assert event.category == EventCategory.CONCERT
    assert event.ticket_price == Decimal("499.00")
    assert event.seats_available == 100
    assert event.starts_at.tzinfo is not None


def test_event_code_must_be_unique(db):
    make_event(db, event_code="DUP-1")

    with pytest.raises(IntegrityError):
        make_event(db, event_code="DUP-1")


@pytest.mark.parametrize("field", ["event_code", "name", "venue", "starts_at"])
def test_event_required_fields_cannot_be_null(db, field):
    with pytest.raises(IntegrityError):
        make_event(db, **{field: None})


def test_event_seats_available_cannot_be_negative(db):
    with pytest.raises(IntegrityError):
        make_event(db, seats_available=-1)


def test_event_ticket_price_cannot_be_negative(db):
    with pytest.raises(IntegrityError):
        make_event(db, ticket_price=Decimal("-0.01"))


def test_event_category_rejects_unknown_value(db):
    with pytest.raises(IntegrityError):
        db.execute(text(
            "INSERT INTO events "
            "(event_code, name, venue, category, starts_at, ticket_price, seats_available) "
            "VALUES ('BAD-1', 'X', 'Y', 'circus', now() + interval '1 day', 10, 10)"
        ))


# ---------- bookings ----------

def test_booking_defaults_to_confirmed_and_records_booked_at(db):
    booking = make_booking(db, make_user(db), make_event(db))
    db.refresh(booking)

    assert booking.id is not None
    assert booking.status == BookingStatus.CONFIRMED
    assert booking.booked_at is not None
    assert booking.total_price == Decimal("998.00")


@pytest.mark.parametrize("tickets", [0, -1])
def test_booking_tickets_must_be_at_least_one(db, tickets):
    with pytest.raises(IntegrityError):
        make_booking(db, make_user(db), make_event(db), tickets=tickets)


def test_booking_total_price_cannot_be_negative(db):
    with pytest.raises(IntegrityError):
        make_booking(db, make_user(db), make_event(db), total_price=Decimal("-1.00"))


def test_booking_status_rejects_unknown_value(db):
    user, event = make_user(db), make_event(db)

    with pytest.raises(IntegrityError):
        db.execute(
            text(
                "INSERT INTO bookings (user_id, event_id, tickets, total_price, status) "
                "VALUES (:user_id, :event_id, 1, 10, 'refunded')"
            ),
            {"user_id": user.id, "event_id": event.id},
        )


def test_booking_requires_existing_user_and_event(db):
    with pytest.raises(IntegrityError):
        db.execute(text(
            "INSERT INTO bookings (user_id, event_id, tickets, total_price) "
            "VALUES (999999, 999999, 1, 10)"
        ))


def test_user_and_event_expose_their_bookings(db):
    user, event = make_user(db), make_event(db)
    booking = make_booking(db, user, event)

    assert user.bookings == [booking]
    assert event.bookings == [booking]


def test_event_without_bookings_can_be_deleted(db):
    event = make_event(db)
    event_id = event.id

    db.delete(event)
    db.flush()

    assert db.scalar(select(Event).where(Event.id == event_id)) is None


def test_event_with_bookings_cannot_be_deleted(db):
    # Raw SQL proves the database itself (ON DELETE RESTRICT) blocks the delete,
    # independent of any ORM cascade settings. Applies to cancelled bookings too.
    booking = make_booking(db, make_user(db), make_event(db))

    with pytest.raises(IntegrityError):
        db.execute(text("DELETE FROM events WHERE id = :id"), {"id": booking.event_id})
