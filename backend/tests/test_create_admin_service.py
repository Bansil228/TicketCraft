"""auth_service.create_admin: the only supported way to get an admin account.

Contract: create_admin(db, name, email, password) -> (user, created)
- unknown email  -> new admin user, created=True
- existing email -> that user is promoted to admin, created=False; their name and
  password are NOT changed (running the command must never overwrite a login)
"""

import bcrypt
from sqlalchemy import func, select

from app.models import User, UserRole
from app.services import auth_service

PASSWORD = "Str0ngPass!"


def test_creates_a_new_admin_user(db):
    user, created = auth_service.create_admin(db, "Admin", "admin@example.com", PASSWORD)

    assert created is True
    stored = db.scalar(select(User).where(User.email == "admin@example.com"))
    assert stored.id == user.id
    assert stored.name == "Admin"
    assert stored.role == UserRole.ADMIN


def test_new_admin_password_is_stored_as_a_bcrypt_hash(db):
    user, _ = auth_service.create_admin(db, "Admin", "admin@example.com", PASSWORD)

    assert user.hashed_password != PASSWORD
    assert bcrypt.checkpw(PASSWORD.encode(), user.hashed_password.encode())


def test_new_admin_can_log_in_through_the_api(client, db):
    auth_service.create_admin(db, "Admin", "admin@example.com", PASSWORD)

    response = client.post(
        "/api/auth/login", json={"email": "admin@example.com", "password": PASSWORD}
    )

    assert response.status_code == 200


def test_existing_regular_user_is_promoted_not_duplicated(db, make_user):
    existing = make_user(email="member@example.com")

    user, created = auth_service.create_admin(db, "Someone Else", "member@example.com", PASSWORD)

    assert created is False
    assert user.id == existing.id
    assert user.role == UserRole.ADMIN


def test_promotion_keeps_the_existing_name_and_password(db, make_user):
    existing = make_user(email="member@example.com")
    original_name, original_hash = existing.name, existing.hashed_password

    user, _ = auth_service.create_admin(db, "Someone Else", "member@example.com", PASSWORD)

    assert user.name == original_name
    assert user.hashed_password == original_hash


def test_existing_admin_is_left_unchanged(db):
    first, _ = auth_service.create_admin(db, "Admin", "admin@example.com", PASSWORD)

    second, created = auth_service.create_admin(db, "Admin", "admin@example.com", PASSWORD)

    assert created is False
    assert second.id == first.id
    assert second.role == UserRole.ADMIN


def test_running_twice_leaves_exactly_one_user(db):
    auth_service.create_admin(db, "Admin", "admin@example.com", PASSWORD)
    auth_service.create_admin(db, "Admin", "admin@example.com", PASSWORD)

    count = db.scalar(select(func.count()).select_from(User))
    assert count == 1
