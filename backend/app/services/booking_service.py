"""Booking business rules. Knows nothing about HTTP.

Seat counts are only ever changed with single atomic UPDATE statements (and a row lock when
cancelling), so simultaneous requests can neither oversell an event nor refund twice.
"""

from datetime import datetime, timezone
from decimal import Decimal

from sqlalchemy import select, update
from sqlalchemy.orm import Session, joinedload

from app.models import Booking, BookingStatus, Event
from app.services.event_service import EventNotFoundError

# Largest value the NUMERIC(10, 2) total_price column can hold.
_MAX_TOTAL_PRICE = Decimal("99999999.99")


class EventAlreadyStartedError(Exception):
    """The event has already started, so it can no longer be booked."""


class InsufficientSeatsError(Exception):
    """Fewer seats are available than tickets requested (available may be 0)."""

    def __init__(self, available: int):
        super().__init__(available)
        self.available = available


class BookingTotalTooLargeError(Exception):
    """price x tickets does not fit in the total_price column."""


class BookingNotFoundError(Exception):
    """No booking with this id belongs to this user."""


class BookingAlreadyCancelledError(Exception):
    """The booking was cancelled before."""


class CancellationClosedError(Exception):
    """The event has started, so its bookings can no longer be cancelled."""


def _now() -> datetime:
    return datetime.now(timezone.utc)


def book_tickets(db: Session, user_id: int, event_id: int, tickets: int) -> Booking:
    # Take the seats and read the price in ONE statement. The WHERE clause is the rule:
    # enough seats and not started. Two requests for the last seat can't both match it.
    price = db.scalar(
        update(Event)
        .where(
            Event.id == event_id,
            Event.seats_available >= tickets,
            Event.starts_at > _now(),
        )
        .values(seats_available=Event.seats_available - tickets)
        .returning(Event.ticket_price)
        .execution_options(synchronize_session=False)
    )

    if price is None:  # nothing was updated: work out why (reading columns, not cached objects)
        event = db.execute(
            select(Event.starts_at, Event.seats_available).where(Event.id == event_id)
        ).first()
        if event is None:
            raise EventNotFoundError(event_id)
        if event.starts_at <= _now():
            raise EventAlreadyStartedError(event_id)
        raise InsufficientSeatsError(event.seats_available)

    total_price = price * tickets
    if total_price > _MAX_TOTAL_PRICE:
        db.rollback()  # give the seats back
        raise BookingTotalTooLargeError(total_price)

    booking = Booking(user_id=user_id, event_id=event_id, tickets=tickets, total_price=total_price)
    db.add(booking)
    db.commit()  # seats and booking are saved together or not at all
    return booking


def list_user_bookings(db: Session, user_id: int) -> list[Booking]:
    """The user's bookings, newest first."""
    query = (
        select(Booking)
        .where(Booking.user_id == user_id)
        .options(joinedload(Booking.event))
        .order_by(Booking.booked_at.desc(), Booking.id.desc())
    )
    return list(db.scalars(query))


def cancel_booking(db: Session, user_id: int, booking_id: int) -> Booking:
    # Lock the booking row: a second simultaneous cancel waits here, then sees "cancelled".
    booking = db.scalar(
        select(Booking)
        .where(Booking.id == booking_id)
        .with_for_update()
        .execution_options(populate_existing=True)
    )
    # Someone else's booking looks exactly like a missing one, so ids can't be probed.
    if booking is None or booking.user_id != user_id:
        db.rollback()
        raise BookingNotFoundError(booking_id)
    if booking.status == BookingStatus.CANCELLED:
        db.rollback()
        raise BookingAlreadyCancelledError(booking_id)
    if booking.event.starts_at <= _now():
        db.rollback()
        raise CancellationClosedError(booking_id)

    booking.status = BookingStatus.CANCELLED
    db.execute(
        update(Event)
        .where(Event.id == booking.event_id)
        .values(seats_available=Event.seats_available + booking.tickets)
        .execution_options(synchronize_session=False)
    )
    db.commit()
    return booking
