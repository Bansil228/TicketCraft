"""Command-line tools. Usage (from backend/):

    python -m app.cli create-admin --email admin@example.com --name "Admin"

The password is prompted for (hidden), never passed as an argument, so it cannot leak
into shell history or process listings.
"""

import argparse
import getpass
import sys
from collections.abc import Callable, Sequence
from contextlib import AbstractContextManager

from pydantic import ValidationError
from sqlalchemy.orm import Session

from app.database import SessionLocal
from app.schemas import RegisterRequest
from app.services import auth_service


def _build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(prog="python -m app.cli", description="TicketCraft admin tools")
    commands = parser.add_subparsers(dest="command", required=True)

    create_admin = commands.add_parser(
        "create-admin",
        help="create an admin, or promote the existing account with this email",
        description=(
            "Create an admin account. If the email already belongs to an account, that account "
            "is promoted to admin and its name and password are left unchanged."
        ),
    )
    create_admin.add_argument("--email", required=True)
    create_admin.add_argument("--name", required=True)
    return parser


def _create_admin(
    args: argparse.Namespace,
    session_factory: Callable[[], AbstractContextManager[Session]],
    prompt_password: Callable[[str], str],
) -> int:
    password = prompt_password("Password: ")
    if password != prompt_password("Confirm password: "):
        print("Error: passwords do not match", file=sys.stderr)
        return 1

    try:
        # Same rules as the public register endpoint (email format, 8-72 byte password, ...).
        data = RegisterRequest(name=args.name, email=args.email, password=password)
    except ValidationError as error:
        for problem in error.errors():
            field = ".".join(str(part) for part in problem["loc"])
            print(f"Error: {field}: {problem['msg']}", file=sys.stderr)
        return 1

    with session_factory() as db:
        _, created = auth_service.create_admin(db, data.name, data.email, data.password)

    if created:
        print(f"Created admin {data.email}")
    else:
        print(
            f"Existing account {data.email} is now an admin "
            "(promoted if it was a regular user; name and password unchanged)"
        )
    return 0


def main(
    argv: Sequence[str] | None = None,
    *,
    session_factory: Callable[[], AbstractContextManager[Session]] = SessionLocal,
    prompt_password: Callable[[str], str] = getpass.getpass,
) -> int:
    args = _build_parser().parse_args(argv)
    return _create_admin(args, session_factory, prompt_password)


if __name__ == "__main__":
    sys.exit(main())
