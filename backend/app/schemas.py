"""Pydantic v2 request/response schemas."""

from datetime import date, datetime
from decimal import Decimal
from typing import Annotated

from pydantic import (
    AfterValidator,
    AwareDatetime,
    BaseModel,
    BeforeValidator,
    ConfigDict,
    EmailStr,
    Field,
    PlainSerializer,
    StringConstraints,
    field_validator,
    model_validator,
)

from app.models import BookingStatus, EventCategory, UserRole
from app.security import BCRYPT_MAX_PASSWORD_BYTES

# Emails are compared case-insensitively, so they are stored and looked up in lowercase.
NormalizedEmail = Annotated[EmailStr, AfterValidator(str.lower)]


class RegisterRequest(BaseModel):
    # forbid: unknown fields such as "role" are rejected, never silently ignored.
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    name: str = Field(min_length=1, max_length=100)
    email: NormalizedEmail
    password: str = Field(min_length=8)

    @field_validator("password")
    @classmethod
    def fit_bcrypt_limit(cls, value: str) -> str:
        if len(value.encode()) > BCRYPT_MAX_PASSWORD_BYTES:
            raise ValueError(f"Password must be at most {BCRYPT_MAX_PASSWORD_BYTES} bytes")
        return value


class LoginRequest(BaseModel):
    email: NormalizedEmail
    password: str


class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    email: EmailStr
    role: UserRole


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"


# ---------- events ----------

def _require_json_number(value):
    """Accept numbers only. Pydantic would otherwise convert strings such as "10.50"."""
    if isinstance(value, bool) or not isinstance(value, (int, float, Decimal)):
        raise ValueError("Price must be a number")
    return value


# Matches the NUMERIC(10, 2) column: at most 8 digits before the point and 2 after.
# A plain JSON number both ways (never a string); doubles hold such values exactly enough.
TicketPrice = Annotated[
    Decimal,
    BeforeValidator(_require_json_number),
    Field(ge=0, max_digits=10, decimal_places=2),
    PlainSerializer(float, return_type=float, when_used="json"),
]

# Matches the INTEGER column's upper limit.
SeatCount = Annotated[int, Field(ge=0, le=2_147_483_647)]

# Codes are compared case-insensitively, so they are stored trimmed and in uppercase.
EventCode = Annotated[
    str,
    StringConstraints(strip_whitespace=True, min_length=1, max_length=30),
    AfterValidator(str.upper),
]
EventText = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=200)]


class EventDetails(BaseModel):
    """Fields an admin can edit. Seats are not among them: they change through bookings
    and the add-seats endpoint, so an edit can never overwrite concurrently booked seats."""

    # forbid: unknown fields (such as "id") are rejected, never silently ignored.
    model_config = ConfigDict(extra="forbid")

    event_code: EventCode
    name: EventText
    venue: EventText
    category: EventCategory
    starts_at: AwareDatetime  # a timezone is required; naive datetimes are ambiguous
    ticket_price: TicketPrice


class EventCreate(EventDetails):
    seats_available: SeatCount


class EventUpdate(EventDetails):
    """PUT replaces every editable field, so all of them are required."""


# Query-string prices arrive as text, so unlike TicketPrice this accepts numeric strings.
SearchPrice = Annotated[Decimal, Field(ge=0, max_digits=10, decimal_places=2)]


class EventSearchFilters(BaseModel):
    """Query parameters of GET /api/events/search. Every filter is optional."""

    name: Annotated[str | None, StringConstraints(strip_whitespace=True, max_length=200)] = None
    venue: Annotated[str | None, StringConstraints(strip_whitespace=True, max_length=200)] = None
    category: EventCategory | None = None
    date_from: date | None = None  # whole days, UTC, both ends included
    date_to: date | None = None
    min_price: SearchPrice | None = None
    max_price: SearchPrice | None = None

    @model_validator(mode="after")
    def ranges_must_not_be_reversed(self):
        if self.date_from and self.date_to and self.date_from > self.date_to:
            raise ValueError("date_from must not be after date_to")
        if self.min_price is not None and self.max_price is not None and self.min_price > self.max_price:
            raise ValueError("min_price must not be above max_price")
        return self


class EventSummary(BaseModel):
    """The event details shown inside a booking."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    event_code: str
    name: str
    venue: str
    category: EventCategory
    starts_at: datetime


class EventResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    event_code: str
    name: str
    venue: str
    category: EventCategory
    starts_at: datetime
    ticket_price: TicketPrice
    seats_available: int


# ---------- bookings and seats ----------

# strict: only real JSON integers; "2", 2.5 and true are rejected, like ticket_price.
# The upper bounds keep results inside the INTEGER column.
TicketCount = Annotated[int, Field(strict=True, ge=1, le=2_147_483_647)]
SeatsToAdd = Annotated[int, Field(strict=True, ge=1, le=1_000_000)]


class BookRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    tickets: TicketCount


class AddSeatsRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    seats: SeatsToAdd


class BookingResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    event: EventSummary
    tickets: int
    total_price: TicketPrice
    status: BookingStatus
    booked_at: datetime
    can_cancel: bool
