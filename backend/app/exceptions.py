"""Shared HTTP error builders."""

from fastapi import HTTPException, status


def unauthorized(detail: str) -> HTTPException:
    """401 with the WWW-Authenticate header the HTTP spec requires for Bearer auth."""
    return HTTPException(
        status.HTTP_401_UNAUTHORIZED, detail=detail, headers={"WWW-Authenticate": "Bearer"}
    )
