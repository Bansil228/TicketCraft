"""POST /api/bookings/{id}/cancel

Only the user who made the booking, only before the event starts, never twice. The
tickets go back to the event's seats exactly once.
"""

from datetime import datetime, timedelta, timezone
from decimal import Decimal

from app.models import BookingStatus


def url(booking):
    return f"/api/bookings/{booking.id}/cancel"


def started_event(make_event, **overrides):
    return make_event(starts_at=datetime.now(timezone.utc) - timedelta(hours=1), **overrides)


# ---------- success ----------

def test_user_cancels_their_booking(client, user_headers, regular_user, make_event, make_booking, db):
    booking = make_booking(regular_user, make_event(seats_available=5), tickets=2)

    response = client.post(url(booking), headers=user_headers)

    assert response.status_code == 200
    body = response.json()
    assert body["id"] == booking.id
    assert body["status"] == "cancelled"
    assert body["can_cancel"] is False
    db.refresh(booking)
    assert booking.status == BookingStatus.CANCELLED


def test_cancelling_returns_the_tickets_to_the_seats(
    client, user_headers, regular_user, make_event, make_booking, db
):
    event = make_event(seats_available=5)
    booking = make_booking(regular_user, event, tickets=2)

    client.post(url(booking), headers=user_headers)

    db.refresh(event)
    assert event.seats_available == 7


def test_cancelling_keeps_the_recorded_total_price(client, user_headers, regular_user, make_event, make_booking, db):
    booking = make_booking(regular_user, make_event(), tickets=2, total_price=Decimal("123.45"))

    body = client.post(url(booking), headers=user_headers).json()

    assert body["total_price"] == 123.45


def test_freed_seats_can_be_booked_by_someone_else(
    client, user_headers, admin_headers, regular_user, make_event, make_booking
):
    event = make_event(seats_available=0)
    booking = make_booking(regular_user, event, tickets=2)
    book_url = f"/api/events/{event.id}/book"
    assert client.post(book_url, json={"tickets": 2}, headers=admin_headers).status_code == 409

    client.post(url(booking), headers=user_headers)

    assert client.post(book_url, json={"tickets": 2}, headers=admin_headers).status_code == 201


# ---------- rejected ----------

def test_cancelling_twice_is_rejected_and_seats_are_returned_only_once(
    client, user_headers, regular_user, make_event, make_booking, db
):
    event = make_event(seats_available=5)
    booking = make_booking(regular_user, event, tickets=2)
    assert client.post(url(booking), headers=user_headers).status_code == 200

    response = client.post(url(booking), headers=user_headers)

    assert response.status_code == 409
    assert "already" in response.json()["detail"].lower()
    db.refresh(event)
    assert event.seats_available == 7


def test_booking_that_is_already_cancelled_cannot_be_cancelled(
    client, user_headers, regular_user, make_event, make_booking, db
):
    event = make_event(seats_available=5)
    booking = make_booking(regular_user, event, status=BookingStatus.CANCELLED)

    assert client.post(url(booking), headers=user_headers).status_code == 409
    db.refresh(event)
    assert event.seats_available == 5


def test_booking_cannot_be_cancelled_after_the_event_started(
    client, user_headers, regular_user, make_event, make_booking, db
):
    event = started_event(make_event, seats_available=5)
    booking = make_booking(regular_user, event, tickets=2)

    response = client.post(url(booking), headers=user_headers)

    assert response.status_code == 409
    assert "started" in response.json()["detail"].lower()
    db.refresh(booking)
    db.refresh(event)
    assert booking.status == BookingStatus.CONFIRMED
    assert event.seats_available == 5


def test_someone_elses_booking_looks_like_it_does_not_exist(
    client, admin_headers, regular_user, make_event, make_booking, db
):
    # Not even an admin may cancel it, and a 404 (not 403) doesn't reveal that the id exists.
    event = make_event(seats_available=5)
    booking = make_booking(regular_user, event)

    response = client.post(url(booking), headers=admin_headers)

    assert response.status_code == 404
    db.refresh(booking)
    db.refresh(event)
    assert booking.status == BookingStatus.CONFIRMED
    assert event.seats_available == 5


def test_unknown_booking_is_not_found(client, user_headers):
    response = client.post("/api/bookings/999999/cancel", headers=user_headers)

    assert response.status_code == 404
    assert "not found" in response.json()["detail"].lower()


def test_non_numeric_booking_id_is_rejected(client, user_headers):
    assert client.post("/api/bookings/abc/cancel", headers=user_headers).status_code == 422


def test_anonymous_request_is_unauthorized(client, regular_user, make_event, make_booking):
    booking = make_booking(regular_user, make_event())

    assert client.post(url(booking)).status_code == 401
