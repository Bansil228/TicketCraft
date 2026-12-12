"""POST /api/auth/login

Users are created through the register endpoint so these tests don't depend on
how passwords are hashed internally.
"""

import jwt
import pytest

REGISTER_URL = "/api/auth/register"
LOGIN_URL = "/api/auth/login"
CREDENTIALS = {"email": "alice@example.com", "password": "Str0ngPass!"}


@pytest.fixture
def registered_user(client):
    response = client.post(REGISTER_URL, json={"name": "Alice", **CREDENTIALS})
    assert response.status_code == 201
    return response.json()


def test_login_returns_bearer_access_token(client, registered_user):
    response = client.post(LOGIN_URL, json=CREDENTIALS)

    assert response.status_code == 200
    body = response.json()
    assert body["token_type"] == "bearer"
    assert body["access_token"]


def test_login_token_identifies_the_user_and_expires(client, registered_user):
    token = client.post(LOGIN_URL, json=CREDENTIALS).json()["access_token"]

    # Decoded with the test secret (set in conftest); the claims are what matter here.
    claims = jwt.decode(
        token, "test-only-secret-key-at-least-32-bytes-long", algorithms=["HS256"]
    )
    assert claims["sub"] == str(registered_user["id"])
    assert claims["exp"] > claims["iat"]


def test_login_does_not_put_the_password_in_the_response(client, registered_user):
    body = client.post(LOGIN_URL, json=CREDENTIALS).json()

    assert "password" not in str(body).lower()


def test_login_accepts_email_in_any_case(client, registered_user):
    response = client.post(LOGIN_URL, json={**CREDENTIALS, "email": "ALICE@Example.com"})

    assert response.status_code == 200


def test_login_rejects_wrong_password(client, registered_user):
    response = client.post(LOGIN_URL, json={**CREDENTIALS, "password": "WrongPass123"})

    assert response.status_code == 401
    assert response.headers["www-authenticate"] == "Bearer"


def test_login_rejects_unknown_email(client):
    response = client.post(LOGIN_URL, json=CREDENTIALS)

    assert response.status_code == 401


def test_login_gives_same_error_for_wrong_password_and_unknown_email(client, registered_user):
    # Identical responses so attackers can't discover which emails are registered.
    wrong_password = client.post(LOGIN_URL, json={**CREDENTIALS, "password": "WrongPass123"})
    unknown_email = client.post(LOGIN_URL, json={**CREDENTIALS, "email": "nobody@example.com"})

    assert wrong_password.status_code == unknown_email.status_code == 401
    assert wrong_password.json() == unknown_email.json()


@pytest.mark.parametrize("field", ["email", "password"])
def test_login_requires_both_fields(client, field):
    payload = {k: v for k, v in CREDENTIALS.items() if k != field}

    assert client.post(LOGIN_URL, json=payload).status_code == 422
