"""PUT /api/events/{id} (admin only): replace an event's details.

Seats are NOT updated here: they change through bookings and the add-seats endpoint,
so a PUT can never overwrite seats that were booked in the meantime.
"""

from datetime import datetime, timedelta, timezone
from decimal import Decimal

import pytest

from app.models import Booking, Event


def in_days(days):
    return datetime.now(timezone.utc) + timedelta(days=days)


def update_payload(**overrides):
    payload = {
        "event_code": "NEW-CODE",
        "name": "Renamed Show",
        "venue": "New Venue",
        "category": "theatre",
        "starts_at": in_days(60).isoformat(),
        "ticket_price": 250.75,
    }
    payload.update(overrides)
    return payload


def url(event):
    return f"/api/events/{event.id}"


# ---------- success ----------

def test_admin_updates_the_event(client, admin_headers, make_event, db):
    event = make_event()
    payload = update_payload()

    response = client.put(url(event), json=payload, headers=admin_headers)

    assert response.status_code == 200
    body = response.json()
    assert body["id"] == event.id
    assert body["event_code"] == "NEW-CODE"
    assert body["name"] == "Renamed Show"
    assert body["venue"] == "New Venue"
    assert body["category"] == "theatre"
    assert body["ticket_price"] == 250.75
    assert datetime.fromisoformat(body["starts_at"]) == datetime.fromisoformat(payload["starts_at"])
    db.refresh(event)
    assert (event.name, event.venue, event.ticket_price) == ("Renamed Show", "New Venue", Decimal("250.75"))


def test_update_never_changes_seats(client, admin_headers, make_event, db):
    event = make_event(seats_available=37)

    body = client.put(url(event), json=update_payload(), headers=admin_headers).json()

    assert body["seats_available"] == 37


def test_seats_cannot_be_sent_in_an_update(client, admin_headers, make_event, db):
    event = make_event(seats_available=37)

    response = client.put(url(event), json=update_payload(seats_available=5), headers=admin_headers)

    assert response.status_code == 422
    db.refresh(event)
    assert event.seats_available == 37


def test_event_code_is_trimmed_and_uppercased(client, admin_headers, make_event):
    event = make_event()

    body = client.put(url(event), json=update_payload(event_code=" abc-9 "), headers=admin_headers).json()

    assert body["event_code"] == "ABC-9"


def test_event_can_keep_its_own_event_code(client, admin_headers, make_event):
    event = make_event(event_code="KEEP-1")

    response = client.put(url(event), json=update_payload(event_code="keep-1"), headers=admin_headers)

    assert response.status_code == 200


def test_changing_the_price_does_not_change_existing_bookings(
    client, admin_headers, make_event, make_user, db
):
    event = make_event(ticket_price=Decimal("499.00"))
    booking = Booking(user=make_user(email="buyer@example.com"), event=event, tickets=2,
                      total_price=Decimal("998.00"))
    db.add(booking)
    db.commit()

    client.put(url(event), json=update_payload(ticket_price=999), headers=admin_headers)

    db.refresh(booking)
    assert booking.total_price == Decimal("998.00")


# ---------- past start times ----------

def test_moving_an_event_to_the_past_is_rejected(client, admin_headers, make_event, db):
    event = make_event()
    original_start = event.starts_at

    response = client.put(
        url(event), json=update_payload(starts_at=in_days(-1).isoformat()), headers=admin_headers
    )

    assert response.status_code == 422
    db.refresh(event)
    assert event.starts_at == original_start


def test_a_past_event_can_be_edited_if_its_start_time_is_unchanged(client, admin_headers, make_event):
    past_event = make_event(starts_at=in_days(-2))

    response = client.put(
        url(past_event),
        json=update_payload(starts_at=past_event.starts_at.isoformat()),
        headers=admin_headers,
    )

    assert response.status_code == 200


# ---------- access control and lookup ----------

def test_anonymous_request_is_unauthorized(client, make_event):
    event = make_event()

    assert client.put(url(event), json=update_payload()).status_code == 401


def test_regular_user_is_forbidden_and_nothing_changes(client, user_headers, make_event, db):
    event = make_event(name="Original")

    response = client.put(url(event), json=update_payload(), headers=user_headers)

    assert response.status_code == 403
    db.refresh(event)
    assert event.name == "Original"


def test_unknown_event_is_not_found(client, admin_headers):
    response = client.put("/api/events/999999", json=update_payload(), headers=admin_headers)

    assert response.status_code == 404
    assert "not found" in response.json()["detail"].lower()


def test_non_numeric_id_is_rejected(client, admin_headers):
    assert client.put("/api/events/abc", json=update_payload(), headers=admin_headers).status_code == 422


# ---------- unique event code ----------

def test_event_code_of_another_event_is_rejected(client, admin_headers, make_event, db):
    make_event(event_code="TAKEN-1")
    event = make_event(event_code="MINE-1")

    response = client.put(url(event), json=update_payload(event_code="taken-1"), headers=admin_headers)

    assert response.status_code == 409
    detail = response.json()["detail"].lower()
    assert "event code" in detail and "already exists" in detail
    db.refresh(event)
    assert event.event_code == "MINE-1"


# ---------- validation ----------

@pytest.mark.parametrize("field", ["event_code", "name", "venue", "category", "starts_at", "ticket_price"])
def test_every_field_is_required(client, admin_headers, make_event, field):
    event = make_event()
    payload = update_payload()
    del payload[field]

    assert client.put(url(event), json=payload, headers=admin_headers).status_code == 422


@pytest.mark.parametrize(
    "overrides",
    [
        {"name": "  "},
        {"venue": ""},
        {"event_code": "E" * 31},
        {"category": "circus"},
        {"ticket_price": -1},
        {"ticket_price": "10.50"},
        {"starts_at": "2099-01-01T10:00:00"},
        {"id": 5},
    ],
)
def test_invalid_input_is_rejected_and_nothing_changes(client, admin_headers, make_event, db, overrides):
    event = make_event(name="Original")

    response = client.put(url(event), json=update_payload(**overrides), headers=admin_headers)

    assert response.status_code == 422
    db.refresh(event)
    assert event.name == "Original"
