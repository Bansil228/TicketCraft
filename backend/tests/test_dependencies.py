"""Auth and role-checking dependencies (the RBAC "middleware").

A tiny throwaway FastAPI app exposes one route per dependency, so these tests
cover the access rules on their own, independent of the real events/bookings
routers that will use them later.

Expected contract:
- `app.security.create_access_token(user_id, expires_delta=None) -> str`
- `app.dependencies.get_current_user`: any valid token -> User, else 401
- `app.dependencies.require_admin`: valid token of an admin -> User, regular user -> 403
"""

from datetime import datetime, timedelta, timezone

import jwt
import pytest
from fastapi import Depends, FastAPI
from fastapi.testclient import TestClient

from app.database import get_db
from app.dependencies import get_current_user, require_admin
from app.models import User, UserRole
from app.security import create_access_token

SECRET = "test-only-secret-key-at-least-32-bytes-long"


@pytest.fixture
def rbac_client(db):
    app = FastAPI()

    @app.get("/me")
    def me(user: User = Depends(get_current_user)):
        return {"id": user.id, "role": user.role.value}

    @app.get("/admin-only")
    def admin_only(user: User = Depends(require_admin)):
        return {"id": user.id}

    app.dependency_overrides[get_db] = lambda: db
    return TestClient(app)


def bearer(token):
    return {"Authorization": f"Bearer {token}"}


def forge_token(payload, key=SECRET):
    return jwt.encode(payload, key, algorithm="HS256")


def claims_for(user_id, **overrides):
    now = datetime.now(timezone.utc)
    return {"sub": str(user_id), "iat": now, "exp": now + timedelta(minutes=5), **overrides}


# ---------- get_current_user: authentication ----------

def test_valid_token_returns_the_user(rbac_client, make_user):
    user = make_user()

    response = rbac_client.get("/me", headers=bearer(create_access_token(user.id)))

    assert response.status_code == 200
    assert response.json() == {"id": user.id, "role": "user"}


def test_missing_authorization_header_is_unauthorized(rbac_client):
    response = rbac_client.get("/me")

    assert response.status_code == 401
    assert response.headers["www-authenticate"] == "Bearer"


def test_non_bearer_scheme_is_unauthorized(rbac_client, make_user):
    token = create_access_token(make_user().id)

    response = rbac_client.get("/me", headers={"Authorization": f"Basic {token}"})

    assert response.status_code == 401


def test_garbage_token_is_unauthorized(rbac_client):
    assert rbac_client.get("/me", headers=bearer("not.a.jwt")).status_code == 401


def test_expired_token_is_unauthorized(rbac_client, make_user):
    token = create_access_token(make_user().id, expires_delta=timedelta(seconds=-1))

    assert rbac_client.get("/me", headers=bearer(token)).status_code == 401


def test_token_signed_with_a_different_secret_is_unauthorized(rbac_client, make_user):
    token = forge_token(claims_for(make_user().id), key="x" * 40)

    assert rbac_client.get("/me", headers=bearer(token)).status_code == 401


def test_unsigned_token_is_unauthorized(rbac_client, make_user):
    # "alg: none" attack: a token with no signature must never be accepted.
    token = jwt.encode(claims_for(make_user().id), key=None, algorithm="none")

    assert rbac_client.get("/me", headers=bearer(token)).status_code == 401


def test_token_without_subject_is_unauthorized(rbac_client):
    token = forge_token({"exp": datetime.now(timezone.utc) + timedelta(minutes=5)})

    assert rbac_client.get("/me", headers=bearer(token)).status_code == 401


def test_token_for_a_user_that_no_longer_exists_is_unauthorized(rbac_client):
    assert rbac_client.get("/me", headers=bearer(create_access_token(999_999))).status_code == 401


# ---------- require_admin: authorization ----------

def test_admin_can_access_admin_route(rbac_client, make_user):
    admin = make_user(email="admin@example.com", role=UserRole.ADMIN)

    response = rbac_client.get("/admin-only", headers=bearer(create_access_token(admin.id)))

    assert response.status_code == 200
    assert response.json() == {"id": admin.id}


def test_regular_user_is_forbidden_on_admin_route(rbac_client, make_user):
    user = make_user()

    response = rbac_client.get("/admin-only", headers=bearer(create_access_token(user.id)))

    assert response.status_code == 403


def test_anonymous_request_to_admin_route_is_unauthorized_not_forbidden(rbac_client):
    # 401 = "who are you?", 403 = "I know who you are, and no".
    assert rbac_client.get("/admin-only").status_code == 401


def test_role_claim_inside_token_is_ignored(rbac_client, make_user):
    # Even a correctly signed token cannot grant admin: the role comes from the database.
    user = make_user()
    token = forge_token(claims_for(user.id, role="admin"))

    assert rbac_client.get("/admin-only", headers=bearer(token)).status_code == 403


def test_role_changes_apply_to_tokens_that_are_already_issued(rbac_client, db, make_user):
    user = make_user()
    token = create_access_token(user.id)
    assert rbac_client.get("/admin-only", headers=bearer(token)).status_code == 403

    user.role = UserRole.ADMIN
    db.flush()

    assert rbac_client.get("/admin-only", headers=bearer(token)).status_code == 200
