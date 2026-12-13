"""POST /api/events (admin only)

Rules covered: admin-only access, unique event code (case-insensitive), input
validation with clear 422 errors, and no events dated in the past.
"""

from datetime import datetime, timedelta, timezone
from decimal import Decimal

import pytest
from sqlalchemy import func, select

from app.models import Event, EventCategory

URL = "/api/events"


def future(days=30):
    return datetime.now(timezone.utc) + timedelta(days=days)


def valid_payload(**overrides):
    payload = {
        "event_code": "EVT-001",
        "name": "Rock Night",
        "venue": "City Arena",
        "category": "concert",
        "starts_at": future().isoformat(),
        "ticket_price": 499.5,
        "seats_available": 100,
    }
    payload.update(overrides)
    return payload


def event_count(db):
    return db.scalar(select(func.count()).select_from(Event))


# ---------- success ----------

def test_admin_creates_event_and_gets_it_back(client, admin_headers):
    payload = valid_payload()

    response = client.post(URL, json=payload, headers=admin_headers)

    assert response.status_code == 201
    body = response.json()
    assert body["id"] > 0
    assert body["event_code"] == "EVT-001"
    assert body["name"] == "Rock Night"
    assert body["venue"] == "City Arena"
    assert body["category"] == "concert"
    assert body["seats_available"] == 100
    assert body["ticket_price"] == 499.5  # a JSON number, not a string
    assert datetime.fromisoformat(body["starts_at"]) == datetime.fromisoformat(payload["starts_at"])


def test_created_event_is_saved_in_the_database(client, admin_headers, db):
    event_id = client.post(URL, json=valid_payload(), headers=admin_headers).json()["id"]

    event = db.get(Event, event_id)
    assert event.event_code == "EVT-001"
    assert event.category == EventCategory.CONCERT
    assert event.ticket_price == Decimal("499.50")
    assert event.seats_available == 100


def test_event_code_is_trimmed_and_stored_in_uppercase(client, admin_headers):
    body = client.post(
        URL, json=valid_payload(event_code="  evt-001 "), headers=admin_headers
    ).json()

    assert body["event_code"] == "EVT-001"


def test_text_fields_are_trimmed(client, admin_headers):
    body = client.post(
        URL, json=valid_payload(name="  Rock Night ", venue=" City Arena  "), headers=admin_headers
    ).json()

    assert body["name"] == "Rock Night"
    assert body["venue"] == "City Arena"


@pytest.mark.parametrize("category", ["concert", "conference", "sports", "theatre"])
def test_every_category_is_accepted(client, admin_headers, category):
    response = client.post(URL, json=valid_payload(category=category), headers=admin_headers)

    assert response.status_code == 201
    assert response.json()["category"] == category


def test_free_event_with_no_seats_yet_is_allowed(client, admin_headers):
    # Price 0 is a free event; 0 seats lets an admin create it now and use add-seats later.
    response = client.post(
        URL, json=valid_payload(ticket_price=0, seats_available=0), headers=admin_headers
    )

    assert response.status_code == 201


# ---------- access control ----------

def test_anonymous_request_is_unauthorized(client, db):
    response = client.post(URL, json=valid_payload())

    assert response.status_code == 401
    assert event_count(db) == 0


def test_regular_user_is_forbidden_and_nothing_is_created(client, user_headers, db):
    response = client.post(URL, json=valid_payload(), headers=user_headers)

    assert response.status_code == 403
    assert event_count(db) == 0


# ---------- unique event code ----------

def test_duplicate_event_code_is_rejected_with_a_clear_error(client, admin_headers, db):
    client.post(URL, json=valid_payload(), headers=admin_headers)

    response = client.post(URL, json=valid_payload(name="Another Show"), headers=admin_headers)

    assert response.status_code == 409
    detail = response.json()["detail"].lower()
    assert "event code" in detail and "already exists" in detail
    assert event_count(db) == 1


def test_duplicate_event_code_check_ignores_case_and_spaces(client, admin_headers, db):
    client.post(URL, json=valid_payload(event_code="EVT-001"), headers=admin_headers)

    response = client.post(URL, json=valid_payload(event_code=" evt-001"), headers=admin_headers)

    assert response.status_code == 409
    assert event_count(db) == 1


# ---------- validation ----------

@pytest.mark.parametrize(
    "field",
    ["event_code", "name", "venue", "category", "starts_at", "ticket_price", "seats_available"],
)
def test_every_field_is_required(client, admin_headers, field):
    payload = valid_payload()
    del payload[field]

    assert client.post(URL, json=payload, headers=admin_headers).status_code == 422


@pytest.mark.parametrize("field", ["event_code", "name", "venue"])
@pytest.mark.parametrize("blank", ["", "   "])
def test_text_fields_cannot_be_blank(client, admin_headers, field, blank):
    response = client.post(URL, json=valid_payload(**{field: blank}), headers=admin_headers)

    assert response.status_code == 422


@pytest.mark.parametrize(
    "field, too_long",
    [("event_code", "E" * 31), ("name", "N" * 201), ("venue", "V" * 201)],
)
def test_text_fields_respect_their_column_length(client, admin_headers, field, too_long):
    # Must be a 422, not a database error (500) when the value doesn't fit.
    response = client.post(URL, json=valid_payload(**{field: too_long}), headers=admin_headers)

    assert response.status_code == 422


@pytest.mark.parametrize("category", ["circus", "", "Concert"])
def test_unknown_category_is_rejected(client, admin_headers, category):
    response = client.post(URL, json=valid_payload(category=category), headers=admin_headers)

    assert response.status_code == 422


@pytest.mark.parametrize("price", [-1, -0.01, 10.999, 100_000_000, "free"])
def test_invalid_ticket_price_is_rejected(client, admin_headers, price):
    response = client.post(URL, json=valid_payload(ticket_price=price), headers=admin_headers)

    assert response.status_code == 422


@pytest.mark.parametrize("price", ["10.50", "10", True])
def test_ticket_price_must_be_a_json_number_not_a_string_or_boolean(client, admin_headers, price):
    response = client.post(URL, json=valid_payload(ticket_price=price), headers=admin_headers)

    assert response.status_code == 422


@pytest.mark.parametrize("seats", [-1, 2.5, "many", 2_147_483_648])
def test_invalid_seats_available_is_rejected(client, admin_headers, seats):
    response = client.post(URL, json=valid_payload(seats_available=seats), headers=admin_headers)

    assert response.status_code == 422


def test_event_in_the_past_is_rejected(client, admin_headers, db):
    response = client.post(
        URL, json=valid_payload(starts_at=future(days=-1).isoformat()), headers=admin_headers
    )

    assert response.status_code == 422
    assert event_count(db) == 0


def test_start_time_without_a_timezone_is_rejected(client, admin_headers):
    # "2099-01-01T10:00:00" is ambiguous; clients must say which timezone they mean.
    response = client.post(
        URL, json=valid_payload(starts_at="2099-01-01T10:00:00"), headers=admin_headers
    )

    assert response.status_code == 422


def test_start_time_must_be_a_valid_datetime(client, admin_headers):
    response = client.post(URL, json=valid_payload(starts_at="next friday"), headers=admin_headers)

    assert response.status_code == 422


def test_unknown_fields_are_rejected_so_the_id_cannot_be_chosen(client, admin_headers, db):
    response = client.post(URL, json=valid_payload(id=999), headers=admin_headers)

    assert response.status_code == 422
    assert event_count(db) == 0
