"""Settings helpers used when the app is deployed (Render + Neon/Supabase + Vercel)."""

import pytest

from app.config import normalize_database_url, parse_cors_origins


class TestNormalizeDatabaseUrl:
    """Hosted PostgreSQL gives out plain URLs, but SQLAlchemy needs to be told to use psycopg 3."""

    @pytest.mark.parametrize(
        "given, expected",
        [
            ("postgres://u:p@host/db", "postgresql+psycopg://u:p@host/db"),
            ("postgresql://u:p@host/db", "postgresql+psycopg://u:p@host/db"),
        ],
    )
    def test_adds_the_psycopg_driver(self, given, expected):
        assert normalize_database_url(given) == expected

    def test_keeps_query_parameters_such_as_sslmode(self):
        url = "postgresql://u:p@ep-1.neon.tech/db?sslmode=require&channel_binding=require"
        assert normalize_database_url(url) == (
            "postgresql+psycopg://u:p@ep-1.neon.tech/db?sslmode=require&channel_binding=require"
        )

    def test_leaves_a_url_that_already_names_the_driver_alone(self):
        url = "postgresql+psycopg://u:p@localhost:5432/ticketcraft"
        assert normalize_database_url(url) == url

    def test_only_rewrites_the_scheme_not_the_rest_of_the_url(self):
        # A password that happens to contain the word "postgres://" must stay intact.
        assert normalize_database_url("postgres://u:postgres://x@host/db") == (
            "postgresql+psycopg://u:postgres://x@host/db"
        )

    def test_ignores_surrounding_whitespace(self):
        assert normalize_database_url("  postgres://u:p@host/db\n") == "postgresql+psycopg://u:p@host/db"


class TestParseCorsOrigins:
    """CORS_ORIGINS is a comma-separated environment variable typed by a person."""

    def test_splits_on_commas_and_trims_spaces(self):
        assert parse_cors_origins("https://a.vercel.app, http://localhost:5173") == [
            "https://a.vercel.app",
            "http://localhost:5173",
        ]

    def test_removes_trailing_slashes_so_the_browser_origin_matches(self):
        # Browsers send "https://a.vercel.app" with no slash; "https://a.vercel.app/" would never match.
        assert parse_cors_origins("https://a.vercel.app/") == ["https://a.vercel.app"]

    def test_skips_empty_entries(self):
        assert parse_cors_origins("https://a.vercel.app,, ,") == ["https://a.vercel.app"]

    def test_defaults_to_the_vite_dev_server_when_unset_or_blank(self):
        assert parse_cors_origins(None) == ["http://localhost:5173"]
        assert parse_cors_origins("   ") == ["http://localhost:5173"]
