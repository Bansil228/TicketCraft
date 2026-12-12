"""Application settings, read from environment variables (backend/.env in development)."""

import os
from datetime import timedelta
from pathlib import Path

from dotenv import load_dotenv

load_dotenv(Path(__file__).resolve().parents[1] / ".env")  # backend/.env

DATABASE_URL = os.getenv(
    "DATABASE_URL",
    "postgresql+psycopg://postgres:postgres@localhost:5432/ticketcraft",
)

ACCESS_TOKEN_LIFETIME = timedelta(minutes=int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "60")))

# Comma-separated list of allowed frontend origins; defaults to the Vite dev server.
CORS_ORIGINS = [
    origin.strip()
    for origin in os.getenv("CORS_ORIGINS", "http://localhost:5173").split(",")
    if origin.strip()
]


def get_jwt_secret_key() -> str:
    """Read on every call (not at import) so a missing key fails loudly where it is used."""
    return os.environ["JWT_SECRET_KEY"]
