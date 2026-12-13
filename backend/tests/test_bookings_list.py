"""GET /api/bookings/me: the logged-in user's own bookings, newest first."""

from datetime import datetime, timedelta, timezone

from app.models import BookingStatus

URL = "/api/bookings/me"


def ids(response):
    return [booking["id"] for booking in response.json()]


def test_anonymous_request_is_unauthorized(client):
    assert client.get(URL).status_code == 401


def test_user_without_bookings_gets_an_empty_list(client, user_headers):
    response = client.get(URL, headers=user_headers)

    assert response.status_code == 200
    assert response.json() == []


def test_returns_only_the_logged_in_users_bookings(
    client, user_headers, regular_user, make_user, make_event, make_booking
):
    event = make_event()
    mine = make_booking(regular_user, event)
    make_booking(make_user(email="someone-else@example.com"), event)

    assert ids(client.get(URL, headers=user_headers)) == [mine.id]


def test_newest_booking_comes_first(client, user_headers, regular_user, make_event, make_booking):
    event = make_event()
    now = datetime.now(timezone.utc)
    oldest = make_booking(regular_user, event, booked_at=now - timedelta(days=3))
    newest = make_booking(regular_user, event, booked_at=now - timedelta(hours=1))
    middle = make_booking(regular_user, event, booked_at=now - timedelta(days=1))

    assert ids(client.get(URL, headers=user_headers)) == [newest.id, middle.id, oldest.id]


def test_each_booking_includes_its_event_and_price_details(
    client, user_headers, regular_user, make_event, make_booking
):
    event = make_event(name="Rock Night", venue="City Arena")
    booking = make_booking(regular_user, event, tickets=3)

    body = client.get(URL, headers=user_headers).json()[0]

    assert body["id"] == booking.id
    assert body["tickets"] == 3
    assert body["total_price"] == 300.0
    assert body["status"] == "confirmed"
    assert body["booked_at"]
    assert body["event"]["name"] == "Rock Night"
    assert body["event"]["venue"] == "City Arena"
    assert body["event"]["id"] == event.id


def test_cancelled_bookings_are_listed_and_cannot_be_cancelled_again(
    client, user_headers, regular_user, make_event, make_booking
):
    make_booking(regular_user, make_event(), status=BookingStatus.CANCELLED)

    body = client.get(URL, headers=user_headers).json()[0]

    assert body["status"] == "cancelled"
    assert body["can_cancel"] is False


def test_can_cancel_is_true_only_for_confirmed_bookings_of_upcoming_events(
    client, user_headers, regular_user, make_event, make_booking
):
    upcoming = make_booking(regular_user, make_event())
    started = make_booking(
        regular_user, make_event(starts_at=datetime.now(timezone.utc) - timedelta(hours=1))
    )

    flags = {b["id"]: b["can_cancel"] for b in client.get(URL, headers=user_headers).json()}

    assert flags == {upcoming.id: True, started.id: False}
