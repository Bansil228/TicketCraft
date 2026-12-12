"""Thin HTTP layer for /api/events; all rules live in services.event_service."""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import require_admin
from app.schemas import EventCreate, EventResponse
from app.services import event_service

router = APIRouter(prefix="/api/events", tags=["events"])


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
        raise HTTPException(
            status.HTTP_409_CONFLICT, detail="An event with this event code already exists"
        )
    except event_service.EventInPastError:
        raise HTTPException(
            status.HTTP_422_UNPROCESSABLE_CONTENT, detail="Event start time must be in the future"
        )
