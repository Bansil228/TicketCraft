"""Maps domain errors raised by the services to HTTP responses, in one place.

Routers stay free of try/except: they call a service, and anything the service rejects
becomes the matching status code and `{"detail": ...}` body registered here.
"""

from collections.abc import Callable

from fastapi import FastAPI, Request, status
from fastapi.responses import JSONResponse

from app.services import auth_service, booking_service, event_service


def _seats_message(error: booking_service.InsufficientSeatsError) -> str:
    if error.available == 0:
        return "This event is sold out"
    plural = "s" if error.available != 1 else ""
    return f"Only {error.available} seat{plural} available"


# exception class -> (status code, detail text or function of the exception, extra headers)
_BEARER = {"WWW-Authenticate": "Bearer"}
_ERRORS: dict[type[Exception], tuple[int, str | Callable, dict[str, str] | None]] = {
    # auth
    auth_service.EmailAlreadyRegisteredError: (
        status.HTTP_409_CONFLICT, "An account with this email already exists", None),
    auth_service.InvalidCredentialsError: (
        status.HTTP_401_UNAUTHORIZED, "Incorrect email or password", _BEARER),
    # events
    event_service.EventNotFoundError: (status.HTTP_404_NOT_FOUND, "Event not found", None),
    event_service.DuplicateEventCodeError: (
        status.HTTP_409_CONFLICT, "An event with this event code already exists", None),
    event_service.EventInPastError: (
        status.HTTP_422_UNPROCESSABLE_CONTENT, "Event start time must be in the future", None),
    event_service.EventHasBookingsError: (
        status.HTTP_409_CONFLICT, "This event has bookings and cannot be deleted", None),
    event_service.TooManySeatsError: (
        status.HTTP_409_CONFLICT, "Too many seats: the total would exceed the maximum", None),
    # bookings
    booking_service.EventAlreadyStartedError: (
        status.HTTP_409_CONFLICT, "This event has already started", None),
    booking_service.InsufficientSeatsError: (status.HTTP_409_CONFLICT, _seats_message, None),
    booking_service.BookingTotalTooLargeError: (
        status.HTTP_422_UNPROCESSABLE_CONTENT,
        "The total price is too large for one booking; book fewer tickets", None),
    booking_service.BookingNotFoundError: (status.HTTP_404_NOT_FOUND, "Booking not found", None),
    booking_service.BookingAlreadyCancelledError: (
        status.HTTP_409_CONFLICT, "This booking has already been cancelled", None),
    booking_service.CancellationClosedError: (
        status.HTTP_409_CONFLICT,
        "This booking can't be cancelled because the event has started", None),
}


def _make_handler(status_code: int, detail: str | Callable, headers: dict[str, str] | None):
    async def handler(request: Request, error: Exception) -> JSONResponse:
        text = detail(error) if callable(detail) else detail
        return JSONResponse({"detail": text}, status_code=status_code, headers=headers)

    return handler


def register_error_handlers(app: FastAPI) -> None:
    for error_type, (status_code, detail, headers) in _ERRORS.items():
        app.add_exception_handler(error_type, _make_handler(status_code, detail, headers))
