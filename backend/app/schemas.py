"""Pydantic v2 request/response schemas."""

from datetime import datetime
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
)

from app.models import EventCategory, UserRole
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


class EventCreate(BaseModel):
    # forbid: unknown fields (such as "id") are rejected, never silently ignored.
    model_config = ConfigDict(extra="forbid")

    event_code: EventCode
    name: EventText
    venue: EventText
    category: EventCategory
    starts_at: AwareDatetime  # a timezone is required; naive datetimes are ambiguous
    ticket_price: TicketPrice
    seats_available: SeatCount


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
