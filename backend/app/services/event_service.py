"""Event business rules. Knows nothing about HTTP."""

from datetime import datetime, timezone
from decimal import Decimal

from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models import Event, EventCategory

# Name given to the UNIQUE constraint by the naming convention in database.py.
_EVENT_CODE_CONSTRAINT = "uq_events_event_code"


class DuplicateEventCodeError(Exception):
    """Another event already uses this event code."""


class EventInPastError(Exception):
    """The event's start time has already passed."""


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
    if starts_at <= datetime.now(timezone.utc):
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
    try:
        # Rely on the UNIQUE constraint instead of check-then-insert, which two
        # simultaneous requests could both pass.
        db.commit()
    except IntegrityError as error:
        db.rollback()
        if getattr(error.orig.diag, "constraint_name", None) == _EVENT_CODE_CONSTRAINT:
            raise DuplicateEventCodeError(event_code) from None
        raise  # any other violated rule is a bug, not a duplicate code
    return event
