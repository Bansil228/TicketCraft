"""Shared pytest fixtures.

Every test runs against the real PostgreSQL test database (`ticketcraft_test`).
Each test gets a session bound to an outer transaction that is rolled back
afterwards, so tests never see each other's data.
"""

import os
from pathlib import Path

import pytest
from dotenv import load_dotenv
from sqlalchemy import create_engine
from sqlalchemy.orm import Session

from app import models  # noqa: F401  (registers all tables on Base.metadata)
from app.database import Base

load_dotenv(Path(__file__).resolve().parents[1] / ".env")  # backend/.env

TEST_DATABASE_URL = os.getenv(
    "TEST_DATABASE_URL",
    "postgresql+psycopg://postgres:postgres@localhost:5432/ticketcraft_test",
)


@pytest.fixture(scope="session")
def engine():
    # Safety net: the schema is dropped and recreated, so never point this at a real database.
    assert TEST_DATABASE_URL.rsplit("/", 1)[-1].endswith("_test"), (
        "TEST_DATABASE_URL must point to a database whose name ends with '_test'"
    )
    engine = create_engine(TEST_DATABASE_URL)
    Base.metadata.drop_all(engine)
    Base.metadata.create_all(engine)
    yield engine
    Base.metadata.drop_all(engine)
    engine.dispose()


@pytest.fixture
def db(engine):
    connection = engine.connect()
    outer_transaction = connection.begin()
    session = Session(bind=connection, join_transaction_mode="create_savepoint")
    yield session
    session.close()
    outer_transaction.rollback()
    connection.close()
