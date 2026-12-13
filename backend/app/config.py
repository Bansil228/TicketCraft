"""Application settings, read from environment variables (backend/.env in development)."""

import os
from datetime import timedelta
from pathlib import Path

from dotenv import load_dotenv

load_dotenv(Path(__file__).resolve().parents[1] / ".env")  # backend/.env

_DRIVER = "postgresql+psycopg"


def normalize_database_url(url: str) -> str:
    """Make a hosted PostgreSQL URL usable by SQLAlchemy with the psycopg 3 driver.

    Neon, Supabase and Render hand out `postgres://...` or `postgresql://...`, which
    SQLAlchemy would send to the old psycopg2 driver. Only the scheme is rewritten; the rest
    of the URL (credentials, host, `?sslmode=require`) is left exactly as given.
    """
    url = url.strip()
    for scheme in ("postgres://", "postgresql://"):
        if url.startswith(scheme):
            return f"{_DRIVER}://{url[len(scheme):]}"
    return url


def parse_cors_origins(value: str | None) -> list[str]:
    """Turn the comma-separated CORS_ORIGINS setting into a clean list of origins.

    Browsers send origins without a trailing slash, so one typed with a slash would never
    match; blank entries are dropped. Unset or blank falls back to the Vite dev server.
    """
    origins = [origin.strip().rstrip("/") for origin in (value or "").split(",")]
    return [origin for origin in origins if origin] or ["http://localhost:5173"]


DATABASE_URL = normalize_database_url(
    os.getenv("DATABASE_URL", "postgresql+psycopg://postgres:postgres@localhost:5432/ticketcraft")
)

ACCESS_TOKEN_LIFETIME = timedelta(minutes=int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "60")))

# Comma-separated list of allowed frontend origins; defaults to the Vite dev server.
CORS_ORIGINS = parse_cors_origins(os.getenv("CORS_ORIGINS"))


def get_jwt_secret_key() -> str:
    """Read on every call (not at import) so a missing key fails loudly where it is used."""
    return os.environ["JWT_SECRET_KEY"]
