"""`python -m app.cli create-admin --email ... --name ...`

Contract: app.cli.main(argv=None, *, session_factory=SessionLocal,
prompt_password=getpass.getpass) -> exit code
- the password is prompted twice, never taken from the command line (it would end up
  in shell history and process listings)
- 0 on success; 1 for invalid input or a password mismatch; argparse exits with 2
  for missing arguments
- input is validated with the same rules as the register endpoint
"""

from contextlib import nullcontext

import pytest
from sqlalchemy import func, select

from app.cli import main
from app.models import User, UserRole

PASSWORD = "Str0ngPass!"


@pytest.fixture
def run_cli(db):
    """Run the CLI against the test session, typing `passwords` at the prompts."""

    def _run(*args, passwords=(PASSWORD, PASSWORD)):
        typed = iter(passwords)
        return main(
            list(args),
            # nullcontext: the CLI must not close the shared, rolled-back test session.
            session_factory=lambda: nullcontext(db),
            prompt_password=lambda prompt="": next(typed),
        )

    return _run


def user_count(db):
    return db.scalar(select(func.count()).select_from(User))


def test_create_admin_creates_an_admin_and_exits_zero(run_cli, db, capsys):
    exit_code = run_cli("create-admin", "--email", "admin@example.com", "--name", "Admin")

    assert exit_code == 0
    user = db.scalar(select(User).where(User.email == "admin@example.com"))
    assert user.role == UserRole.ADMIN
    assert "admin@example.com" in capsys.readouterr().out


def test_create_admin_normalises_the_email(run_cli, db):
    run_cli("create-admin", "--email", "Admin@Example.COM", "--name", "Admin")

    assert db.scalar(select(User).where(User.email == "admin@example.com")) is not None


def test_create_admin_never_prints_the_password(run_cli, capsys):
    run_cli("create-admin", "--email", "admin@example.com", "--name", "Admin")

    captured = capsys.readouterr()
    assert PASSWORD not in captured.out + captured.err


def test_create_admin_promotes_an_existing_user(run_cli, db, make_user, capsys):
    existing = make_user(email="member@example.com")

    exit_code = run_cli("create-admin", "--email", "member@example.com", "--name", "Member")

    assert exit_code == 0
    assert existing.role == UserRole.ADMIN
    assert user_count(db) == 1
    assert "promoted" in capsys.readouterr().out.lower()


def test_create_admin_rejects_mismatched_passwords(run_cli, db, capsys):
    exit_code = run_cli(
        "create-admin", "--email", "admin@example.com", "--name", "Admin",
        passwords=(PASSWORD, "SomethingElse1"),
    )

    assert exit_code == 1
    assert user_count(db) == 0
    assert "match" in capsys.readouterr().err.lower()


@pytest.mark.parametrize("password", ["short", "a" * 73])
def test_create_admin_rejects_passwords_the_register_endpoint_would_reject(
    run_cli, db, capsys, password
):
    exit_code = run_cli(
        "create-admin", "--email", "admin@example.com", "--name", "Admin",
        passwords=(password, password),
    )

    assert exit_code == 1
    assert user_count(db) == 0
    assert capsys.readouterr().err  # a clear error message was shown


def test_create_admin_rejects_an_invalid_email(run_cli, db, capsys):
    exit_code = run_cli("create-admin", "--email", "not-an-email", "--name", "Admin")

    assert exit_code == 1
    assert user_count(db) == 0
    assert "email" in capsys.readouterr().err.lower()


@pytest.mark.parametrize("missing", ["--email", "--name"])
def test_create_admin_requires_email_and_name(run_cli, missing):
    args = {"--email": "admin@example.com", "--name": "Admin"}
    del args[missing]
    argv = [part for pair in args.items() for part in pair]

    with pytest.raises(SystemExit) as exc_info:
        run_cli("create-admin", *argv)

    assert exc_info.value.code == 2


def test_cli_requires_a_command(run_cli):
    with pytest.raises(SystemExit) as exc_info:
        run_cli()

    assert exc_info.value.code == 2
