"""App startup creates any missing database tables.

Each test starts from an empty test database and points the app at it. The tables are
recreated afterwards so the other tests (which expect them to exist) are unaffected.
"""

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import inspect, text

from app.database import Base

EXPECTED_TABLES = {"users", "events", "bookings"}


@pytest.fixture
def empty_database(engine, monkeypatch):
    # raising=False: the attribute doesn't exist until the startup code is written.
    monkeypatch.setattr("app.main.engine", engine, raising=False)
    Base.metadata.drop_all(engine)
    yield engine
    Base.metadata.create_all(engine)


def start_app():
    from app.main import app

    return TestClient(app)  # used as a context manager by the tests: runs startup/shutdown


def table_names(engine):
    return set(inspect(engine).get_table_names())


def test_startup_creates_the_missing_tables(empty_database):
    assert table_names(empty_database) == set()

    with start_app():
        pass

    assert EXPECTED_TABLES <= table_names(empty_database)


def test_startup_can_run_repeatedly(empty_database):
    with start_app():
        pass
    with start_app():
        pass

    assert EXPECTED_TABLES <= table_names(empty_database)


def test_startup_keeps_existing_data(empty_database):
    Base.metadata.create_all(empty_database)
    with empty_database.begin() as connection:
        connection.execute(text(
            "INSERT INTO users (email, name, hashed_password) VALUES ('keep@example.com', 'Keep', 'x')"
        ))

    try:
        with start_app():
            pass

        with empty_database.connect() as connection:
            emails = connection.execute(text("SELECT email FROM users")).scalars().all()
        assert emails == ["keep@example.com"]
    finally:
        with empty_database.begin() as connection:
            connection.execute(text("DELETE FROM users WHERE email = 'keep@example.com'"))
