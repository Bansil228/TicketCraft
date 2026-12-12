"""Thin HTTP layer for /api/events; all rules live in services.event_service.

Listing and searching need a logged-in user; changing events needs an admin.
"""

from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import get_current_user, require_admin
from app.schemas import EventCreate, EventResponse, EventSearchFilters, EventUpdate
from app.services import event_service

router = APIRouter(prefix="/api/events", tags=["events"])

_DUPLICATE_CODE = HTTPException(
    status.HTTP_409_CONFLICT, detail="An event with this event code already exists"
)
_IN_PAST = HTTPException(
    status.HTTP_422_UNPROCESSABLE_CONTENT, detail="Event start time must be in the future"
)
_NOT_FOUND = HTTPException(status.HTTP_404_NOT_FOUND, detail="Event not found")


@router.get(
    "", response_model=list[EventResponse], dependencies=[Depends(get_current_user)]
)
def list_upcoming_events(db: Session = Depends(get_db)):
    return event_service.search_events(db)


@router.get(
    "/search", response_model=list[EventResponse], dependencies=[Depends(get_current_user)]
)
def search_events(filters: Annotated[EventSearchFilters, Query()], db: Session = Depends(get_db)):
    return event_service.search_events(db, **filters.model_dump())


@router.post(
    "",
    response_model=EventResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_admin)],
)
def create_event(payload: EventCreate, db: Session = Depends(get_db)):
    try:
        return event_service.create_event(db, **payload.model_dump())
    except event_service.DuplicateEventCodeError:
        raise _DUPLICATE_CODE
    except event_service.EventInPastError:
        raise _IN_PAST


@router.put(
    "/{event_id}", response_model=EventResponse, dependencies=[Depends(require_admin)]
)
def update_event(event_id: int, payload: EventUpdate, db: Session = Depends(get_db)):
    try:
        return event_service.update_event(db, event_id, **payload.model_dump())
    except event_service.EventNotFoundError:
        raise _NOT_FOUND
    except event_service.DuplicateEventCodeError:
        raise _DUPLICATE_CODE
    except event_service.EventInPastError:
        raise _IN_PAST


@router.delete(
    "/{event_id}", status_code=status.HTTP_204_NO_CONTENT, dependencies=[Depends(require_admin)]
)
def delete_event(event_id: int, db: Session = Depends(get_db)):
    try:
        event_service.delete_event(db, event_id)
    except event_service.EventNotFoundError:
        raise _NOT_FOUND
    except event_service.EventHasBookingsError:
        raise HTTPException(
            status.HTTP_409_CONFLICT,
            detail="This event has bookings and cannot be deleted",
        )
    return Response(status_code=status.HTTP_204_NO_CONTENT)
