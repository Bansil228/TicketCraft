"""Thin HTTP layer for /api/events; all rules live in the services.

Listing, searching and booking need a logged-in user; changing events and seats needs an admin.
Rejections raised by the services become HTTP errors in app.error_handlers.
"""

from typing import Annotated

from fastapi import APIRouter, Depends, Query, Response, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import get_current_user, require_admin
from app.models import User
from app.schemas import (
    AddSeatsRequest,
    BookingResponse,
    BookRequest,
    EventCreate,
    EventResponse,
    EventSearchFilters,
    EventUpdate,
)
from app.services import booking_service, event_service

router = APIRouter(prefix="/api/events", tags=["events"])

logged_in = [Depends(get_current_user)]
admin_only = [Depends(require_admin)]


@router.get("", response_model=list[EventResponse], dependencies=logged_in)
def list_upcoming_events(db: Session = Depends(get_db)):
    return event_service.search_events(db)


@router.get("/search", response_model=list[EventResponse], dependencies=logged_in)
def search_events(filters: Annotated[EventSearchFilters, Query()], db: Session = Depends(get_db)):
    return event_service.search_events(db, **filters.model_dump())


@router.post(
    "", response_model=EventResponse, status_code=status.HTTP_201_CREATED, dependencies=admin_only
)
def create_event(payload: EventCreate, db: Session = Depends(get_db)):
    return event_service.create_event(db, **payload.model_dump())


@router.put("/{event_id}", response_model=EventResponse, dependencies=admin_only)
def update_event(event_id: int, payload: EventUpdate, db: Session = Depends(get_db)):
    return event_service.update_event(db, event_id, **payload.model_dump())


@router.delete("/{event_id}", status_code=status.HTTP_204_NO_CONTENT, dependencies=admin_only)
def delete_event(event_id: int, db: Session = Depends(get_db)):
    event_service.delete_event(db, event_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post("/{event_id}/add-seats", response_model=EventResponse, dependencies=admin_only)
def add_seats(event_id: int, payload: AddSeatsRequest, db: Session = Depends(get_db)):
    return event_service.add_seats(db, event_id, payload.seats)


@router.post(
    "/{event_id}/book", response_model=BookingResponse, status_code=status.HTTP_201_CREATED
)
def book_event(
    event_id: int,
    payload: BookRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return booking_service.book_tickets(db, user.id, event_id, payload.tickets)
