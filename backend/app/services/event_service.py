"""Event business rules. Knows nothing about HTTP."""

from datetime import date, datetime, time, timedelta, timezone
from decimal import Decimal

from sqlalchemy import select, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models import Event, EventCategory

# Names given to these constraints by the naming convention in database.py.
_EVENT_CODE_CONSTRAINT = "uq_events_event_code"
_BOOKING_EVENT_FK_CONSTRAINT = "fk_bookings_event_id_events"
_MAX_SEATS = 2_147_483_647  # INTEGER column limit


class DuplicateEventCodeError(Exception):
    """Another event already uses this event code."""


class EventInPastError(Exception):
    """The event's start time has already passed."""


class EventNotFoundError(Exception):
    """No event has this id."""


class EventHasBookingsError(Exception):
    """The event has bookings (confirmed or cancelled) and must be kept."""


class TooManySeatsError(Exception):
    """Adding these seats would exceed the largest seat count the database can store."""


def _violated_constraint(error: IntegrityError) -> str | None:
    return getattr(getattr(error.orig, "diag", None), "constraint_name", None)


def _now() -> datetime:
    return datetime.now(timezone.utc)


def _commit_event(db: Session, event_code: str) -> None:
    """Commit, turning a duplicate event code into a domain error.

    Relies on the UNIQUE constraint instead of check-then-write, which two simultaneous
    requests could both pass.
    """
    try:
        db.commit()
    except IntegrityError as error:
        db.rollback()
        if _violated_constraint(error) == _EVENT_CODE_CONSTRAINT:
            raise DuplicateEventCodeError(event_code) from None
        raise  # any other violated rule is a bug, not a duplicate code


def _get_event(db: Session, event_id: int) -> Event:
    event = db.get(Event, event_id)
    if event is None:
        raise EventNotFoundError(event_id)
    return event


def create_event(
    db: Session,
    *,
    event_code: str,
    name: str,
    venue: str,
    category: EventCategory,
    starts_at: datetime,
    ticket_price: Decimal,
    seats_available: int,
) -> Event:
    if starts_at <= _now():
        raise EventInPastError()

    event = Event(
        event_code=event_code,
        name=name,
        venue=venue,
        category=category,
        starts_at=starts_at,
        ticket_price=ticket_price,
        seats_available=seats_available,
    )
    db.add(event)
    _commit_event(db, event_code)
    return event


def search_events(
    db: Session,
    *,
    name: str | None = None,
    venue: str | None = None,
    category: EventCategory | None = None,
    date_from: date | None = None,
    date_to: date | None = None,
    min_price: Decimal | None = None,
    max_price: Decimal | None = None,
) -> list[Event]:
    """Upcoming events, soonest first, narrowed by whichever filters are given.

    With no filters this is the plain "all upcoming events" list.
    """
    query = select(Event).where(Event.starts_at > _now())

    if name:
        query = query.where(Event.name.icontains(name, autoescape=True))  # literal % and _
    if venue:
        query = query.where(Event.venue.icontains(venue, autoescape=True))
    if category is not None:
        query = query.where(Event.category == category)
    if date_from is not None:
        query = query.where(Event.starts_at >= datetime.combine(date_from, time.min, timezone.utc))
    if date_to is not None:  # include the whole last day
        query = query.where(
            Event.starts_at < datetime.combine(date_to + timedelta(days=1), time.min, timezone.utc)
        )
    if min_price is not None:
        query = query.where(Event.ticket_price >= min_price)
    if max_price is not None:
        query = query.where(Event.ticket_price <= max_price)

    return list(db.scalars(query.order_by(Event.starts_at, Event.id)))


def update_event(
    db: Session,
    event_id: int,
    *,
    event_code: str,
    name: str,
    venue: str,
    category: EventCategory,
    starts_at: datetime,
    ticket_price: Decimal,
) -> Event:
    """Replace the editable details. Seats are deliberately not touched here."""
    event = _get_event(db, event_id)
    # Moving an event into the past is refused, but a past event's other details stay
    # editable as long as its start time is left as it is.
    if starts_at != event.starts_at and starts_at <= _now():
        raise EventInPastError()

    event.event_code = event_code
    event.name = name
    event.venue = venue
    event.category = category
    event.starts_at = starts_at
    event.ticket_price = ticket_price
    _commit_event(db, event_code)
    return event


def delete_event(db: Session, event_id: int) -> None:
    """Delete an event that has no bookings. The database's ON DELETE RESTRICT is the
    guard, so a booking made at the same moment can't slip through a check-then-delete."""
    event = _get_event(db, event_id)
    db.delete(event)
    try:
        db.commit()
    except IntegrityError as error:
        db.rollback()
        if _violated_constraint(error) == _BOOKING_EVENT_FK_CONSTRAINT:
            raise EventHasBookingsError(event_id) from None
        raise


def add_seats(db: Session, event_id: int, seats: int) -> Event:
    """Add seats to an event.

    One atomic UPDATE (seats = seats + n) rather than read-modify-write, so bookings made at
    the same moment are never overwritten.
    """
    updated_id = db.scalar(
        update(Event)
        .where(Event.id == event_id, Event.seats_available <= _MAX_SEATS - seats)
        .values(seats_available=Event.seats_available + seats)
        .returning(Event.id)
        .execution_options(synchronize_session=False)
    )
    if updated_id is None:
        db.rollback()
        # Nothing was updated: either the event doesn't exist or the count would overflow.
        _get_event(db, event_id)  # raises EventNotFoundError if missing
        raise TooManySeatsError(event_id)
    db.commit()
    return _get_event(db, event_id)
