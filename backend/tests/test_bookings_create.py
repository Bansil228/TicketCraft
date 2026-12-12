"""POST /api/events/{id}/book (any logged-in user)

Seats go down by the number of tickets, atomically. A booking stores the user, event,
ticket count, total price (price at booking time x tickets), time and status.
"""

from datetime import datetime, timedelta, timezone
from decimal import Decimal

import pytest
from sqlalchemy import func, select

from app.models import Booking, BookingStatus


def url(event):
    return f"/api/events/{event.id}/book"


def booking_count(db):
    return db.scalar(select(func.count()).select_from(Booking))


def book(client, headers, event, tickets):
    return client.post(url(event), json={"tickets": tickets}, headers=headers)


# ---------- success ----------

def test_user_books_tickets_and_gets_the_booking_back(client, user_headers, make_event):
    event = make_event(name="Rock Night", ticket_price=Decimal("499.00"))

    response = book(client, user_headers, event, 2)

    assert response.status_code == 201
    body = response.json()
    assert body["id"] > 0
    assert body["tickets"] == 2
    assert body["total_price"] == 998.0  # a JSON number, like ticket_price on events
    assert body["status"] == "confirmed"
    assert body["booked_at"]
    assert body["can_cancel"] is True
    assert body["event"]["id"] == event.id
    assert body["event"]["name"] == "Rock Night"
    assert set(body["event"]) == {"id", "event_code", "name", "venue", "category", "starts_at"}


def test_booking_is_stored_for_the_logged_in_user(client, user_headers, regular_user, make_event, db):
    event = make_event(ticket_price=Decimal("499.00"))

    booking_id = book(client, user_headers, event, 2).json()["id"]

    stored = db.get(Booking, booking_id)
    assert stored.user_id == regular_user.id
    assert stored.event_id == event.id
    assert stored.tickets == 2
    assert stored.total_price == Decimal("998.00")
    assert stored.status == BookingStatus.CONFIRMED
    assert stored.booked_at is not None


def test_seats_available_decrease_by_the_number_of_tickets(client, user_headers, make_event, db):
    event = make_event(seats_available=10)

    book(client, user_headers, event, 3)

    db.refresh(event)
    assert event.seats_available == 7


def test_total_price_is_exact_to_the_cent(client, user_headers, make_event):
    event = make_event(ticket_price=Decimal("99.99"))

    assert book(client, user_headers, event, 3).json()["total_price"] == 299.97


def test_the_last_seats_can_be_booked(client, user_headers, make_event, db):
    event = make_event(seats_available=4)

    assert book(client, user_headers, event, 4).status_code == 201
    db.refresh(event)
    assert event.seats_available == 0


def test_the_same_user_can_book_the_same_event_more_than_once(client, user_headers, make_event, db):
    event = make_event(seats_available=10)

    book(client, user_headers, event, 2)
    book(client, user_headers, event, 3)

    db.refresh(event)
    assert event.seats_available == 5
    assert booking_count(db) == 2


def test_admin_can_book_too(client, admin_headers, make_event):
    assert book(client, admin_headers, make_event(), 1).status_code == 201


# ---------- rejected: seats ----------

def test_more_tickets_than_seats_is_rejected_and_nothing_changes(client, user_headers, make_event, db):
    event = make_event(seats_available=3)

    response = book(client, user_headers, event, 4)

    assert response.status_code == 409
    detail = response.json()["detail"].lower()
    assert "3" in detail and "seat" in detail
    db.refresh(event)
    assert event.seats_available == 3
    assert booking_count(db) == 0


def test_sold_out_event_cannot_be_booked(client, user_headers, make_event, db):
    event = make_event(seats_available=0)

    response = book(client, user_headers, event, 1)

    assert response.status_code == 409
    assert "sold out" in response.json()["detail"].lower()
    assert booking_count(db) == 0


@pytest.mark.parametrize("tickets", [0, -1, 2.5, "2", "two", True, None])
def test_ticket_count_must_be_a_whole_number_of_at_least_one(
    client, user_headers, make_event, db, tickets
):
    event = make_event(seats_available=10)

    response = book(client, user_headers, event, tickets)

    assert response.status_code == 422
    db.refresh(event)
    assert event.seats_available == 10
    assert booking_count(db) == 0


def test_tickets_field_is_required(client, user_headers, make_event):
    assert client.post(url(make_event()), json={}, headers=user_headers).status_code == 422


def test_unknown_fields_are_rejected(client, user_headers, make_event, db):
    response = client.post(url(make_event()), json={"tickets": 1, "user_id": 99}, headers=user_headers)

    assert response.status_code == 422
    assert booking_count(db) == 0


# ---------- rejected: event state ----------

def test_event_that_already_started_cannot_be_booked(client, user_headers, make_event, db):
    event = make_event(starts_at=datetime.now(timezone.utc) - timedelta(minutes=1), seats_available=10)

    response = book(client, user_headers, event, 1)

    assert response.status_code == 409
    assert "started" in response.json()["detail"].lower()
    db.refresh(event)
    assert event.seats_available == 10
    assert booking_count(db) == 0


def test_total_price_too_large_to_store_is_rejected_and_seats_kept(client, user_headers, make_event, db):
    event = make_event(ticket_price=Decimal("99999999.99"), seats_available=10)

    response = book(client, user_headers, event, 2)

    assert response.status_code == 422
    assert "too large" in response.json()["detail"].lower()
    db.refresh(event)
    assert event.seats_available == 10
    assert booking_count(db) == 0


# ---------- access and lookup ----------

def test_anonymous_request_is_unauthorized(client, make_event, db):
    response = client.post(url(make_event()), json={"tickets": 1})

    assert response.status_code == 401
    assert booking_count(db) == 0


def test_unknown_event_is_not_found(client, user_headers):
    response = client.post("/api/events/999999/book", json={"tickets": 1}, headers=user_headers)

    assert response.status_code == 404
    assert "not found" in response.json()["detail"].lower()


def test_non_numeric_event_id_is_rejected(client, user_headers):
    assert client.post("/api/events/abc/book", json={"tickets": 1}, headers=user_headers).status_code == 422
