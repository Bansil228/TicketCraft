"""GET /api/auth/me: who is the logged-in user (the frontend needs the name and role)."""

URL = "/api/auth/me"


def test_anonymous_request_is_unauthorized(client):
    assert client.get(URL).status_code == 401


def test_invalid_token_is_unauthorized(client):
    response = client.get(URL, headers={"Authorization": "Bearer not-a-real-token"})

    assert response.status_code == 401


def test_returns_the_logged_in_users_profile(client, user_headers, regular_user):
    response = client.get(URL, headers=user_headers)

    assert response.status_code == 200
    assert response.json() == {
        "id": regular_user.id,
        "name": regular_user.name,
        "email": "user@example.com",
        "role": "user",
    }


def test_admin_profile_reports_the_admin_role(client, admin_headers):
    response = client.get(URL, headers=admin_headers)

    assert response.status_code == 200
    assert response.json()["role"] == "admin"


def test_never_exposes_the_password_hash(client, user_headers):
    body = client.get(URL, headers=user_headers).json()

    assert "hashed_password" not in body
    assert "password" not in body
