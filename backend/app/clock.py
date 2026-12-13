"""The single source of "now", so every time rule uses the same timezone-aware UTC clock."""

from datetime import datetime, timezone


def utc_now() -> datetime:
    return datetime.now(timezone.utc)
