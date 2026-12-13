"""Simultaneous requests must never oversell seats or refund a cancellation twice.

These tests use real commits on separate connections (the other tests run inside a
rolled-back transaction, which can't show races), so they clean up after themselves.
"""

from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone
from decimal import Decimal

import pytest
from sqlalchemy import delete, func, select
from sqlalchemy.orm import Session

from app.models import Booking, BookingStatus, Event, EventCategory, User
from app.services import booking_service

EMAIL = "race@example.com"
CODE = "RACE-1"


@pytest.fixture
def race_data(engine):
    """Committed user + event; removed again afterwards."""
    with Session(engine) as session:
        user = User(email=EMAIL, name="Racer", hashed_password="x")
        event = Event(
            event_code=CODE, name="Race", venue="Track", category=EventCategory.SPORTS,
            starts_at=datetime.now(timezone.utc) + timedelta(days=5),
            ticket_price=Decimal("10.00"), seats_available=5,
        )
        session.add_all([user, event])
        session.commit()
        ids = (user.id, event.id)
    yield ids
    with Session(engine) as session:
        session.execute(delete(Booking).where(Booking.event_id == ids[1]))
        session.execute(delete(Event).where(Event.id == ids[1]))
        session.execute(delete(User).where(User.id == ids[0]))
        session.commit()


def test_simultaneous_bookings_never_oversell(engine, race_data):
    user_id, event_id = race_data

    def attempt(_):
        with Session(engine) as session:
            try:
                booking_service.book_tickets(session, user_id, event_id, 1)
                return True
            except booking_service.InsufficientSeatsError:
                return False

    with ThreadPoolExecutor(max_workers=10) as pool:
        results = list(pool.map(attempt, range(10)))

    with Session(engine) as session:
        seats = session.scalar(select(Event.seats_available).where(Event.id == event_id))
        bookings = session.scalar(select(func.count()).select_from(Booking).where(Booking.event_id == event_id))
    assert results.count(True) == 5  # exactly the 5 seats that existed
    assert seats == 0
    assert bookings == 5


def test_simultaneous_cancellations_return_the_seats_only_once(engine, race_data):
    user_id, event_id = race_data
    with Session(engine) as session:
        session.execute(Event.__table__.update().where(Event.id == event_id).values(seats_available=3))
        booking = Booking(user_id=user_id, event_id=event_id, tickets=2, total_price=Decimal("20.00"))
        session.add(booking)
        session.commit()
        booking_id = booking.id

    def attempt(_):
        with Session(engine) as session:
            try:
                booking_service.cancel_booking(session, user_id, booking_id)
                return True
            except booking_service.BookingAlreadyCancelledError:
                return False

    with ThreadPoolExecutor(max_workers=6) as pool:
        results = list(pool.map(attempt, range(6)))

    with Session(engine) as session:
        seats = session.scalar(select(Event.seats_available).where(Event.id == event_id))
        status = session.scalar(select(Booking.status).where(Booking.id == booking_id))
    assert results.count(True) == 1
    assert seats == 5  # 3 + the 2 tickets, refunded once
    assert status == BookingStatus.CANCELLED
