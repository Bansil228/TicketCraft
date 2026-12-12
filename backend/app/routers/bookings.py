"""Thin HTTP layer for /api/bookings; all rules live in services.booking_service."""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import get_current_user
from app.models import User
from app.schemas import BookingResponse
from app.services import booking_service

router = APIRouter(prefix="/api/bookings", tags=["bookings"])


@router.get("/me", response_model=list[BookingResponse])
def my_bookings(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return booking_service.list_user_bookings(db, user.id)


@router.post("/{booking_id}/cancel", response_model=BookingResponse)
def cancel_booking(
    booking_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)
):
    try:
        return booking_service.cancel_booking(db, user.id, booking_id)
    except booking_service.BookingNotFoundError:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="Booking not found")
    except booking_service.BookingAlreadyCancelledError:
        raise HTTPException(status.HTTP_409_CONFLICT, detail="This booking has already been cancelled")
    except booking_service.CancellationClosedError:
        raise HTTPException(
            status.HTTP_409_CONFLICT,
            detail="This booking can't be cancelled because the event has started",
        )
