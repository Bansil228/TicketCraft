# Project: TicketCraft

## Tech Stack
- **Backend:** Python 3.11+, FastAPI, SQLAlchemy 2.0, PostgreSQL (`psycopg`), Pydantic v2, PyJWT, `bcrypt`, `pytest` + `httpx` + `pytest-cov`
- **Frontend:** React (Vite), HTML5, CSS3, Tailwind CSS, React Router, Vitest + React Testing Library
- **Database:** PostgreSQL (`ticketcraft` for dev, `ticketcraft_test` for tests). Never use SQLite or an in-memory database.

## Core Engineering Workflow (Strict TDD)
1. **Red → Green → Refactor Always:** Never write implementation code before a failing test exists.
   - **Red:** Write focused failing tests for ONE small slice. Stop so I can run `pytest` and verify the failure.
   - **Green:** Write the minimum clean code to make the tests pass. Stop so I can run `pytest` and verify green.
   - **Refactor:** Clean up duplication, naming, or structure while keeping all tests green.
2. **Small, Incremental Steps:** Work on one endpoint, service method, or UI component at a time. Never scaffold multiple endpoints or full pages in a single turn.
3. **No Silent Commits:** Never run `git commit` or `git push` automatically. Wait until I review `git diff` and explicitly ask to commit.

## Code Review & Design Rationale
- After creating or modifying any file, provide a concise summary (3–5 bullets) covering:
  1. What changed and how it connects to the rest of the system.
  2. Why this approach was chosen over alternatives (trade-offs, edge cases, concurrency, or security).
- Pause for my review and questions before moving to the next step.

## Architecture & SOLID Guidelines
Keep backend modules cleanly separated under `backend/app/`:
- `database.py` — SQLAlchemy engine, `SessionLocal`, `Base`, and `get_db` yield dependency
- `models.py` — SQLAlchemy 2.0 ORM models with DB-level constraints
- `schemas.py` — Pydantic v2 request/response schemas
- `dependencies.py` — Auth and role-checking FastAPI dependencies
- `services/` — Business rules, time checks, and atomic transactions
- `routers/` — Thin HTTP layer only; delegate business logic to `services/`
- `main.py` — FastAPI app initialization, CORS, and router registration

## Git & Security Hygiene
- Every AI-assisted commit must use conventional prefixes (`test:`, `feat:`, `refactor:`, `chore:`) and end with **two blank lines** before the co-author trailer:

  Co-authored-by: Claude Code <noreply@anthropic.com>