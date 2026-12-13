"""DELETE /api/events/{id} (admin only).

An event that has any booking (confirmed or cancelled) cannot be deleted, so booking
history is never lost.
"""

from decimal import Decimal

import pytest
from sqlalchemy import select

from app.models import Booking, BookingStatus, Event


def url(event_or_id):
    event_id = event_or_id if isinstance(event_or_id, int) else event_or_id.id
    return f"/api/events/{event_id}"


def event_exists(db, event_id):
    return db.scalar(select(Event).where(Event.id == event_id)) is not None


def book(db, user, event, status=BookingStatus.CONFIRMED):
    booking = Booking(user=user, event=event, tickets=1, total_price=Decimal("100.00"), status=status)
    db.add(booking)
    db.commit()  # committed so the service's rollback on a failed delete keeps it
    return booking


def test_admin_deletes_an_event_without_bookings(client, admin_headers, make_event, db):
    event = make_event()
    event_id = event.id

    response = client.delete(url(event), headers=admin_headers)

    assert response.status_code == 204
    assert response.content == b""
    db.expire_all()
    assert not event_exists(db, event_id)


def test_deleting_one_event_leaves_the_others(client, admin_headers, make_event, db):
    doomed, other = make_event(), make_event()

    client.delete(url(doomed), headers=admin_headers)

    assert event_exists(db, other.id)


def test_deleted_event_disappears_from_the_list(client, admin_headers, user_headers, make_event):
    event = make_event()
    client.delete(url(event), headers=admin_headers)

    assert client.get("/api/events", headers=user_headers).json() == []


def test_deleting_twice_gives_not_found(client, admin_headers, make_event):
    event = make_event()
    client.delete(url(event), headers=admin_headers)

    assert client.delete(url(event), headers=admin_headers).status_code == 404


def test_unknown_event_is_not_found(client, admin_headers):
    response = client.delete(url(999_999), headers=admin_headers)

    assert response.status_code == 404
    assert "not found" in response.json()["detail"].lower()


def test_anonymous_request_is_unauthorized(client, make_event, db):
    event = make_event()

    assert client.delete(url(event)).status_code == 401
    assert event_exists(db, event.id)


def test_regular_user_is_forbidden_and_the_event_stays(client, user_headers, make_event, db):
    event = make_event()

    assert client.delete(url(event), headers=user_headers).status_code == 403
    assert event_exists(db, event.id)


@pytest.mark.parametrize("status", [BookingStatus.CONFIRMED, BookingStatus.CANCELLED])
def test_event_with_any_booking_cannot_be_deleted(
    client, admin_headers, make_event, make_user, db, status
):
    event = make_event()
    book(db, make_user(email="buyer@example.com"), event, status)

    response = client.delete(url(event), headers=admin_headers)

    assert response.status_code == 409
    assert "bookings" in response.json()["detail"].lower()
    assert event_exists(db, event.id)


def test_non_numeric_id_is_rejected(client, admin_headers):
    assert client.delete("/api/events/abc", headers=admin_headers).status_code == 422
