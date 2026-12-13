"""POST /api/auth/register

Registration only ever creates regular users. Admins are created with a CLI
command, never through the public API.
"""

import bcrypt
import pytest
from sqlalchemy import select

from app.models import User, UserRole

URL = "/api/auth/register"
VALID = {"name": "Alice", "email": "alice@example.com", "password": "Str0ngPass!"}


def test_register_creates_user_and_returns_public_profile(client):
    response = client.post(URL, json=VALID)

    assert response.status_code == 201
    body = response.json()
    assert body["id"] > 0
    assert body["name"] == "Alice"
    assert body["email"] == "alice@example.com"
    assert body["role"] == "user"


def test_register_response_never_exposes_password_data(client):
    body = client.post(URL, json=VALID).json()

    assert "password" not in body
    assert "hashed_password" not in body


def test_register_stores_a_bcrypt_hash_not_the_plain_password(client, db):
    client.post(URL, json=VALID)

    user = db.scalar(select(User).where(User.email == "alice@example.com"))
    assert user.hashed_password != VALID["password"]
    assert bcrypt.checkpw(VALID["password"].encode(), user.hashed_password.encode())


def test_register_always_creates_a_regular_user(client, db):
    client.post(URL, json=VALID)

    user = db.scalar(select(User).where(User.email == "alice@example.com"))
    assert user.role == UserRole.USER


def test_register_rejects_attempt_to_choose_a_role(client, db):
    response = client.post(URL, json={**VALID, "role": "admin"})

    assert response.status_code == 422
    assert db.scalar(select(User).where(User.email == "alice@example.com")) is None


def test_register_normalises_email_to_lowercase(client):
    body = client.post(URL, json={**VALID, "email": "Alice@Example.COM"}).json()

    assert body["email"] == "alice@example.com"


def test_register_rejects_duplicate_email_with_clear_error(client):
    client.post(URL, json=VALID)

    response = client.post(URL, json=VALID)

    assert response.status_code == 409
    assert "already" in response.json()["detail"].lower()


def test_register_duplicate_check_ignores_email_case(client):
    client.post(URL, json=VALID)

    response = client.post(URL, json={**VALID, "email": "ALICE@example.com"})

    assert response.status_code == 409


@pytest.mark.parametrize("field", ["name", "email", "password"])
def test_register_requires_all_fields(client, field):
    payload = {k: v for k, v in VALID.items() if k != field}

    assert client.post(URL, json=payload).status_code == 422


@pytest.mark.parametrize("email", ["not-an-email", "missing-at.example.com", "a@", ""])
def test_register_rejects_invalid_email(client, email):
    assert client.post(URL, json={**VALID, "email": email}).status_code == 422


@pytest.mark.parametrize("password", ["", "short", "1234567"])
def test_register_rejects_password_shorter_than_8_characters(client, password):
    assert client.post(URL, json={**VALID, "password": password}).status_code == 422


@pytest.mark.parametrize("name", ["", "   "])
def test_register_rejects_blank_name(client, name):
    assert client.post(URL, json={**VALID, "name": name}).status_code == 422


def test_register_rejects_password_longer_than_bcrypt_limit(client):
    # bcrypt only reads the first 72 bytes; reject longer input instead of truncating silently.
    assert client.post(URL, json={**VALID, "password": "a" * 73}).status_code == 422
