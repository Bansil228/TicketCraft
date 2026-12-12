"""GET /api/events/search: filter upcoming events by name, venue, category, dates and price.

Filters combine with AND. Text matching is partial and case-insensitive. Date and price
ranges include both ends. Dates are whole days in UTC. Only upcoming events are searched.
"""

from datetime import datetime, timedelta, timezone
from decimal import Decimal

import pytest

from app.models import EventCategory

URL = "/api/events/search"


def at(day, hour=10, minute=0):
    """A fixed future moment on 2099-03-<day> (UTC)."""
    return datetime(2099, 3, day, hour, minute, tzinfo=timezone.utc)


def search(client, headers, **params):
    return client.get(URL, params=params, headers=headers)


def ids(response):
    return [event["id"] for event in response.json()]


# ---------- access and basics ----------

def test_anonymous_request_is_unauthorized(client):
    assert client.get(URL).status_code == 401


def test_without_filters_returns_all_upcoming_events_soonest_first(client, user_headers, make_event):
    later = make_event(starts_at=at(20))
    sooner = make_event(starts_at=at(10))
    make_event(starts_at=datetime.now(timezone.utc) - timedelta(days=1))  # past: excluded

    response = search(client, user_headers)

    assert response.status_code == 200
    assert ids(response) == [sooner.id, later.id]


def test_no_match_gives_an_empty_list(client, user_headers, make_event):
    make_event(name="Rock Night")

    response = search(client, user_headers, name="opera")

    assert response.status_code == 200
    assert response.json() == []


def test_past_events_are_never_returned_even_if_they_match(client, user_headers, make_event):
    make_event(name="Old Rock Night", starts_at=datetime.now(timezone.utc) - timedelta(days=3))

    assert search(client, user_headers, name="rock").json() == []


# ---------- text filters ----------

def test_name_matches_partially_and_ignoring_case(client, user_headers, make_event):
    match = make_event(name="Rock Night")
    make_event(name="Jazz Evening")

    assert ids(search(client, user_headers, name="rOCK")) == [match.id]
    assert ids(search(client, user_headers, name="k nig")) == [match.id]


def test_percent_and_underscore_in_a_search_are_taken_literally(client, user_headers, make_event):
    literal = make_event(name="100% Pure Comedy")
    make_event(name="Rock Night")

    assert ids(search(client, user_headers, name="%")) == [literal.id]
    assert search(client, user_headers, name="_").json() == []


def test_venue_matches_partially_and_ignoring_case(client, user_headers, make_event):
    match = make_event(venue="Grand Opera House")
    make_event(venue="City Arena")

    assert ids(search(client, user_headers, venue="OPERA")) == [match.id]


def test_category_filter(client, user_headers, make_event):
    sports = make_event(category=EventCategory.SPORTS)
    make_event(category=EventCategory.CONCERT)

    assert ids(search(client, user_headers, category="sports")) == [sports.id]


def test_unknown_category_is_rejected(client, user_headers):
    assert search(client, user_headers, category="circus").status_code == 422


# ---------- date range (whole days, UTC, both ends included) ----------

@pytest.fixture
def three_days(make_event):
    early = make_event(starts_at=at(10, hour=10))
    late_evening = make_event(starts_at=at(11, hour=23, minute=30))
    midnight = make_event(starts_at=at(12, hour=0))
    return early, late_evening, midnight


def test_date_from_includes_that_whole_day(client, user_headers, three_days):
    _, late_evening, midnight = three_days

    assert ids(search(client, user_headers, date_from="2099-03-11")) == [late_evening.id, midnight.id]


def test_date_to_includes_that_whole_day(client, user_headers, three_days):
    early, late_evening, _ = three_days

    assert ids(search(client, user_headers, date_to="2099-03-11")) == [early.id, late_evening.id]


def test_a_single_day_range(client, user_headers, three_days):
    _, late_evening, _ = three_days

    response = search(client, user_headers, date_from="2099-03-11", date_to="2099-03-11")

    assert ids(response) == [late_evening.id]


@pytest.mark.parametrize("params", [{"date_from": "soon"}, {"date_to": "2099-13-45"}])
def test_invalid_dates_are_rejected(client, user_headers, params):
    assert search(client, user_headers, **params).status_code == 422


def test_date_from_after_date_to_is_rejected(client, user_headers):
    response = search(client, user_headers, date_from="2099-03-12", date_to="2099-03-10")

    assert response.status_code == 422


# ---------- price range (both ends included) ----------

@pytest.fixture
def three_prices(make_event):
    cheap = make_event(ticket_price=Decimal("50.00"))
    mid = make_event(ticket_price=Decimal("100.00"))
    dear = make_event(ticket_price=Decimal("150.00"))
    return cheap, mid, dear


def test_min_price_is_inclusive(client, user_headers, three_prices):
    _, mid, dear = three_prices

    assert sorted(ids(search(client, user_headers, min_price=100))) == sorted([mid.id, dear.id])


def test_max_price_is_inclusive(client, user_headers, three_prices):
    cheap, mid, _ = three_prices

    assert sorted(ids(search(client, user_headers, max_price=100))) == sorted([cheap.id, mid.id])


def test_min_and_max_price_together(client, user_headers, three_prices):
    _, mid, _ = three_prices

    assert ids(search(client, user_headers, min_price=100, max_price=100)) == [mid.id]


def test_decimal_prices_are_supported(client, user_headers, make_event):
    event = make_event(ticket_price=Decimal("99.99"))

    assert ids(search(client, user_headers, min_price="99.99", max_price="99.99")) == [event.id]


@pytest.mark.parametrize(
    "params", [{"min_price": -1}, {"max_price": -0.5}, {"min_price": "cheap"}]
)
def test_invalid_prices_are_rejected(client, user_headers, params):
    assert search(client, user_headers, **params).status_code == 422


def test_min_price_above_max_price_is_rejected(client, user_headers):
    assert search(client, user_headers, min_price=200, max_price=100).status_code == 422


# ---------- combining filters ----------

def test_filters_combine_with_and(client, user_headers, make_event):
    match = make_event(name="Rock Night", category=EventCategory.CONCERT, ticket_price=Decimal("80"))
    make_event(name="Rock Cup", category=EventCategory.SPORTS, ticket_price=Decimal("80"))
    make_event(name="Rock Night 2", category=EventCategory.CONCERT, ticket_price=Decimal("300"))

    response = search(client, user_headers, name="rock", category="concert", max_price=100)

    assert ids(response) == [match.id]
