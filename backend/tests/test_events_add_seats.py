"""POST /api/events/{id}/add-seats (admin only): { "seats": 50 } adds to the current count."""

import pytest

from app.models import Event

INT_MAX = 2_147_483_647


def url(event):
    return f"/api/events/{event.id}/add-seats"


def test_admin_adds_seats_on_top_of_the_current_count(client, admin_headers, make_event, db):
    event = make_event(seats_available=7)

    response = client.post(url(event), json={"seats": 50}, headers=admin_headers)

    assert response.status_code == 200
    body = response.json()
    assert body["id"] == event.id
    assert body["seats_available"] == 57
    db.refresh(event)
    assert event.seats_available == 57


def test_adding_seats_changes_nothing_else(client, admin_headers, make_event):
    event = make_event(name="Rock Night", seats_available=1)

    body = client.post(url(event), json={"seats": 5}, headers=admin_headers).json()

    assert body["name"] == "Rock Night"
    assert body["ticket_price"] == 100.0
    assert body["event_code"] == event.event_code


def test_a_sold_out_event_can_be_booked_again_after_adding_seats(
    client, admin_headers, user_headers, make_event
):
    event = make_event(seats_available=0)
    book_url = f"/api/events/{event.id}/book"
    assert client.post(book_url, json={"tickets": 1}, headers=user_headers).status_code == 409

    client.post(url(event), json={"seats": 2}, headers=admin_headers)

    assert client.post(book_url, json={"tickets": 2}, headers=user_headers).status_code == 201


@pytest.mark.parametrize("seats", [0, -1, 2.5, "5", "five", True, None, 1_000_001])
def test_seats_must_be_a_whole_number_between_1_and_1_million(
    client, admin_headers, make_event, db, seats
):
    event = make_event(seats_available=10)

    response = client.post(url(event), json={"seats": seats}, headers=admin_headers)

    assert response.status_code == 422
    db.refresh(event)
    assert event.seats_available == 10


def test_seats_field_is_required_and_unknown_fields_are_rejected(client, admin_headers, make_event):
    event = make_event()

    assert client.post(url(event), json={}, headers=admin_headers).status_code == 422
    assert client.post(url(event), json={"seats": 1, "name": "x"}, headers=admin_headers).status_code == 422


def test_seat_count_cannot_overflow_the_database_limit(client, admin_headers, make_event, db):
    event = make_event(seats_available=INT_MAX)

    response = client.post(url(event), json={"seats": 1}, headers=admin_headers)

    assert response.status_code == 409
    db.refresh(event)
    assert event.seats_available == INT_MAX


def test_anonymous_request_is_unauthorized(client, make_event):
    assert client.post(url(make_event()), json={"seats": 5}).status_code == 401


def test_regular_user_is_forbidden_and_seats_stay(client, user_headers, make_event, db):
    event = make_event(seats_available=10)

    assert client.post(url(event), json={"seats": 5}, headers=user_headers).status_code == 403
    db.refresh(event)
    assert event.seats_available == 10


def test_unknown_event_is_not_found(client, admin_headers):
    response = client.post("/api/events/999999/add-seats", json={"seats": 5}, headers=admin_headers)

    assert response.status_code == 404
    assert "not found" in response.json()["detail"].lower()


def test_non_numeric_event_id_is_rejected(client, admin_headers):
    assert client.post("/api/events/abc/add-seats", json={"seats": 5}, headers=admin_headers).status_code == 422
