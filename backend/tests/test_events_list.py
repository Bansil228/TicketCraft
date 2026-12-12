"""GET /api/events: upcoming events, soonest first. Any logged-in user may list."""

from datetime import datetime, timedelta, timezone

URL = "/api/events"


def in_days(days):
    return datetime.now(timezone.utc) + timedelta(days=days)


def ids(response):
    return [event["id"] for event in response.json()]


def test_anonymous_request_is_unauthorized(client):
    assert client.get(URL).status_code == 401


def test_regular_user_sees_upcoming_events(client, user_headers, make_event):
    event = make_event()

    response = client.get(URL, headers=user_headers)

    assert response.status_code == 200
    assert ids(response) == [event.id]


def test_admin_can_list_events_too(client, admin_headers, make_event):
    event = make_event()

    assert ids(client.get(URL, headers=admin_headers)) == [event.id]


def test_no_events_gives_an_empty_list(client, user_headers):
    response = client.get(URL, headers=user_headers)

    assert response.status_code == 200
    assert response.json() == []


def test_past_events_are_not_listed(client, user_headers, make_event):
    make_event(starts_at=in_days(-1))
    upcoming = make_event()

    assert ids(client.get(URL, headers=user_headers)) == [upcoming.id]


def test_events_are_ordered_soonest_first(client, user_headers, make_event):
    later = make_event(starts_at=in_days(30))
    soonest = make_event(starts_at=in_days(10))
    middle = make_event(starts_at=in_days(20))

    assert ids(client.get(URL, headers=user_headers)) == [soonest.id, middle.id, later.id]


def test_sold_out_events_are_still_listed(client, user_headers, make_event):
    # The UI shows them with a disabled "Book" button instead of hiding them.
    sold_out = make_event(seats_available=0)

    assert ids(client.get(URL, headers=user_headers)) == [sold_out.id]


def test_each_event_shows_all_public_fields_with_a_numeric_price(client, user_headers, make_event):
    event = make_event()

    body = client.get(URL, headers=user_headers).json()[0]

    assert set(body) == {
        "id", "event_code", "name", "venue", "category", "starts_at",
        "ticket_price", "seats_available",
    }
    assert body["event_code"] == event.event_code
    assert body["category"] == "concert"
    assert body["ticket_price"] == 100.0
    assert body["seats_available"] == 50
