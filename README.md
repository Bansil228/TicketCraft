# TicketCraft

TicketCraft is a full-stack **event ticket booking system**. People register, browse upcoming events, search and filter them, book tickets and cancel bookings. Admins create, update and delete events and add seats.


| Layer | Stack |
|---|---|
| Backend | Python 3.11+, FastAPI, SQLAlchemy 2.0, PostgreSQL (`psycopg`), Pydantic v2, JWT (PyJWT), `bcrypt` |
| Frontend | React 19 (Vite), Tailwind CSS v4, React Router, HTML5/CSS3 |
| Tests | `pytest` + `httpx` + `pytest-cov` (backend), Vitest + React Testing Library (frontend) |
| Database | PostgreSQL: `ticketcraft` for development, `ticketcraft_test` for tests. No SQLite or in-memory database anywhere. |

## Contents

1. [Features](#features)
2. [Screenshots](#screenshots)
3. [Project structure](#project-structure)
4. [Setup and run locally](#setup-and-run-locally)
5. [Deployment](#deployment)
6. [API reference](#api-reference)
7. [Business rules](#business-rules)
8. [Design decisions](#design-decisions)
9. [Tests](#tests)
10. [Development process (TDD)](#development-process-tdd)
11. [My AI Usage](#my-ai-usage)
12. [Known limitations](#known-limitations)

## Features

**For every user**
- Register and log in (JWT). A session survives a page refresh, and an expired session sends you back to the login page with an explanation.
- Dashboard of all upcoming events, shown as ticket-style cards with price in ₹, seats left and a "Selling fast" badge when few seats remain.
- Search and filter by name, venue, category, date range and price range. Date filters follow the user's **local** days (see [Design decisions](#design-decisions)).
- **Book** button on every event with a ticket-count chooser and a live total. It is disabled when the event is sold out or has already started, and an event that starts while the page is open becomes unbookable without a refresh.
- **My Bookings** page with each booking's status, tickets and total, and a **Cancel** button only on bookings that can still be cancelled.

**For admins**
- Create, edit and delete events, and add seats, all from one management table.

**Experience**
- Responsive layout: a filter sidebar on desktop, and a collapsible "Filters" panel on phones so events are visible straight away.
- Dark emerald, gold and neon-purple theme, toast notifications, skeleton loaders, focus management in dialogs, keyboard support (Esc closes dialogs), and reduced-motion support.

## Screenshots

### Login and registration

| Login | Register |
|---|---|
| ![Login page](docs/screenshots/login.png) | ![Registration page](docs/screenshots/register.png) |

### Dashboard: upcoming events with search and filters

![Dashboard with filter sidebar and event cards](docs/screenshots/dashboard.png)

### My Bookings

![My bookings page with Cancel buttons](docs/screenshots/my-bookings.png)

### Admin: manage events

![Admin page with the events table](docs/screenshots/admin.png)

## Project structure

```
TicketCraft/
├── backend/
│   ├── app/
│   │   ├── main.py            # app setup, CORS, router registration
│   │   ├── database.py        # engine, SessionLocal, Base, get_db
│   │   ├── models.py          # ORM models with database-level constraints
│   │   ├── schemas.py         # Pydantic request/response schemas
│   │   ├── dependencies.py    # auth and role-checking dependencies
│   │   ├── routers/           # thin HTTP layer (auth, events, bookings)
│   │   ├── services/          # business rules and atomic transactions
│   │   ├── cli.py             # `create-admin` command
│   │   └── ...                # config, security, clock, error handlers
│   └── tests/                 # pytest suite against the real test database
├── frontend/
│   ├── src/
│   │   ├── api/               # fetch client + auth/events/bookings calls
│   │   ├── context/           # AuthContext, ToastContext
│   │   ├── hooks/             # useRemoteData, useEvents, useBookings, useNow, ...
│   │   ├── validation/        # client-side rules mirroring the backend
│   │   ├── components/        # shared UI, dialogs, event/booking cards
│   │   ├── pages/             # Login, Register, Dashboard, MyBookings, Admin
│   │   └── lib/               # formatting and date-range helpers
│   └── public/                # logo and favicon
├── postman/                   # API collection used while developing
├── prompts/                   # AI chat history (see "My AI Usage")
└── CLAUDE.md                  # working rules used for the AI-assisted workflow
```

The backend follows the layering required by the project rules: routers only handle HTTP and delegate to `services/`, which hold the business rules and transactions; `models.py` carries the constraints so the database is the last line of defence.

## Setup and run locally

### Prerequisites
- Python 3.11 or newer
- Node.js 20 or newer (with npm)
- PostgreSQL 14 or newer, running locally

### 1. Create the databases

```bash
psql -U postgres -c "CREATE DATABASE ticketcraft;"
psql -U postgres -c "CREATE DATABASE ticketcraft_test;"
```

The tables are created automatically when the API starts (`create_all` only adds missing tables and never touches existing data).

### 2. Backend

```bash
cd backend

# create and activate a virtual environment
python -m venv venv
source venv/bin/activate          # macOS / Linux
venv\Scripts\activate             # Windows

pip install -r requirements.txt

# configure
cp .env.example .env              # Windows: copy .env.example .env
```

Edit `backend/.env`:

| Variable | Meaning |
|---|---|
| `DATABASE_URL` | Development database, e.g. `postgresql+psycopg://postgres:postgres@localhost:5432/ticketcraft` |
| `TEST_DATABASE_URL` | Test database, e.g. `postgresql+psycopg://postgres:postgres@localhost:5432/ticketcraft_test` |
| `JWT_SECRET_KEY` | A long random string (at least 32 bytes) used to sign tokens |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | Optional, defaults to 60 |
| `CORS_ORIGINS` | Optional, comma-separated, defaults to `http://localhost:5173` |

Start the API:

```bash
python -m uvicorn app.main:app --reload --port 8000
```

The API is now at <http://localhost:8000> and interactive docs are at <http://localhost:8000/docs>.

**Create an admin.** Registration always creates a normal user, so admins are created from the command line. The password is prompted for (hidden) and never passed as an argument:

```bash
python -m app.cli create-admin --email admin@example.com --name "Admin"
```

If the email already belongs to an account, that account is promoted to admin.

### 3. Frontend

In a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Open <http://localhost:5173>. The dev server proxies `/api` to `http://localhost:8000`. To point at another backend, set `VITE_API_PROXY_TARGET`, for example `VITE_API_PROXY_TARGET=http://localhost:8001 npm run dev`.

Other scripts: `npm run build` (production build), `npm run lint`, `npm test`.

### 4. Try it
1. Create an admin with the command above, log in at <http://localhost:5173/login> and open **Admin** to add a few events (the start time must be in the future).
2. Register a normal user in a private window, browse, search and book tickets, then cancel one from **My bookings**.

## Deployment

The project is set up to run as three separate pieces: the database on **Neon** (or Supabase), the API on **Render**, and the frontend on **Vercel**. Nothing is hard-coded: every address and secret comes from environment variables (see `backend/.env.example` and `frontend/.env.example`).

### 1. Database (Neon or Supabase)
1. Create a PostgreSQL project and copy its connection string.
2. Use it as it is. `postgres://` and `postgresql://` URLs are accepted, the psycopg driver is added automatically, and options such as `?sslmode=require` are kept. The tables are created on the API's first start.
3. On Supabase use the **direct** or **session pooler** string, not the transaction pooler (port 6543).

### 2. Backend (Render)
1. Create a new **Blueprint** from this repository. Render reads [`render.yaml`](render.yaml), which runs the API from the `backend` folder with `uvicorn app.main:app --host 0.0.0.0 --port $PORT`.
2. Set the variables Render asks for:

| Variable | Value |
|---|---|
| `DATABASE_URL` | The Neon / Supabase connection string |
| `CORS_ORIGINS` | Your Vercel address, e.g. `https://ticketcraft.vercel.app` (no trailing slash; several allowed, comma-separated) |
| `JWT_SECRET_KEY` | Generated automatically by Render |

3. When it is live, `https://<your-service>.onrender.com/docs` shows the API documentation.
4. **Create an admin** (a fresh database has none). Run the command from your own computer against the production database:

```bash
cd backend
DATABASE_URL="<neon connection string>" JWT_SECRET_KEY=any python -m app.cli create-admin --email you@example.com --name "Admin"
```

On Windows PowerShell set the variables first: `$env:DATABASE_URL="<neon connection string>"; $env:JWT_SECRET_KEY="any"`.

### 3. Frontend (Vercel)
1. Import the repository and set the **Root Directory** to `frontend`. The framework (Vite), build command and output folder are detected automatically.
2. Add one environment variable: `VITE_API_BASE_URL` = your Render address, e.g. `https://ticketcraft-api.onrender.com` (no trailing slash). It is baked in at build time, so redeploy after changing it.
3. [`frontend/vercel.json`](frontend/vercel.json) sends every route to the app, so refreshing `/bookings` or `/admin` works.
4. Copy the Vercel address into the backend's `CORS_ORIGINS` and redeploy the backend.

> On Render's free plan the API sleeps when idle, so the first request after a quiet period can take 30 seconds or more.

## API reference

All routes are under `/api`. Errors are returned as `{"detail": ...}`; validation errors (422) carry a list of problems.

| Method | Path | Access | Purpose |
|---|---|---|---|
| POST | `/api/auth/register` | public | Create an account |
| POST | `/api/auth/login` | public | Log in, returns a JWT |
| GET | `/api/auth/me` | user | The logged-in user's profile and role |
| GET | `/api/events` | user | Upcoming events, soonest first |
| GET | `/api/events/search` | user | Filter by `name`, `venue`, `category`, `date_from`, `date_to`, `min_price`, `max_price` |
| POST | `/api/events` | admin | Create an event |
| PUT | `/api/events/{id}` | admin | Replace an event's editable fields |
| DELETE | `/api/events/{id}` | admin | Delete an event that has no bookings |
| POST | `/api/events/{id}/add-seats` | admin | `{ "seats": 50 }` |
| POST | `/api/events/{id}/book` | user | `{ "tickets": 2 }` |
| GET | `/api/bookings/me` | user | The caller's bookings (includes `can_cancel`) |
| POST | `/api/bookings/{id}/cancel` | user | Cancel your own booking |

An event has a unique id, a unique event code, name, venue, category (`concert`, `conference`, `sports`, `theatre`), start date and time, ticket price and seats available.

## Business rules

All rules are enforced by the backend. The frontend repeats the checks only to give instant feedback.

- **Unique event code:** creating or updating an event with an existing code is rejected (409) with a clear message.
- **Ticket count:** a whole number of at least 1 and no more than the seats available. Invalid requests are rejected and seats never change.
- **No past events:** an event whose start time has passed cannot be booked, and events cannot be created in the past.
- **Booking record:** every booking stores the user, event, number of tickets, total price (the price at booking time × tickets), booking time and a status (`confirmed` or `cancelled`).
- **Cancellation:** only the owner can cancel, only before the event starts, and a booking cannot be cancelled twice. Cancelling returns the tickets to the seats available.

## Design decisions

- **Atomic seat handling.** Booking and cancelling change seats inside one transaction, and a dedicated concurrency test checks that two simultaneous bookings for the last seats cannot oversell.
- **Database constraints, not just checks.** The unique event code and non-negative seats are database constraints, so a race between two requests cannot slip past application code. Violations are mapped to clear API errors.
- **Role from the database.** The JWT carries no role. The role is read from the database on every call, so demoting an admin takes effect immediately. A small `/api/auth/me` endpoint lets the frontend know who is logged in.
- **Passwords.** Hashed with `bcrypt`. Login spends the same time whether or not the email exists, so response time does not reveal registered emails.
- **Admins are created from the command line**, never through registration, so no request can make itself an admin.
- **Local-day date filters.** The API filters by whole UTC days, but people think in their own days. The dashboard asks the API for one extra day on each side and then keeps only events whose local date is inside the chosen range. This fixed a real bug found during manual testing: an event at 00:30 IST on 21 Dec matched a filter ending on 20 Dec. The backend API was left unchanged.
- **Prices in ₹.** The backend stores a plain number. The ₹ formatting (`en-IN`) is done on the frontend only.
- **Expired sessions.** A 401 on any request that carried a token ends the session once and shows "Your session has expired". Wrong-login 401s are not treated as expiry, and a late reply to an old token cannot log out a newer login.
- **Client validation mirrors the server's limits** (lengths, decimals, 72-byte password limit) so mistakes appear next to the field, and server validation messages name the field they are about.

## Tests

The project has **278 backend tests (98% coverage)** and **211 frontend tests**, all passing. They run against real infrastructure: the backend suite uses the PostgreSQL `ticketcraft_test` database, and the frontend suite renders the whole app.

```bash
cd backend  && python -m pytest -q --cov=app   # backend
cd frontend && npm test                         # frontend
```

The full results, coverage table and per-area breakdown are in **[TEST_REPORT.md](TEST_REPORT.md)**.

## Development process (TDD)

The git history follows the **Red → Green → Refactor** rhythm, one small slice at a time. For each slice there is a `test:` commit with failing tests, then a `feat:` or `fix:` commit that makes them pass, then (where useful) a `refactor:` commit that cleans up with all tests green.

```bash
git log --oneline
```

Working rules for the AI-assisted workflow live in [`CLAUDE.md`](CLAUDE.md): never write implementation before a failing test exists, work in small steps, never commit without review, and use conventional commit prefixes. Every commit where an AI tool helped ends with a co-author trailer.

## My AI Usage

## My AI Usage

### AI Tools Used
- **Google Gemini:** Used for conceptual prep, architecture planning, and evaluating design trade-offs (e.g., FastAPI + SQLAlchemy layering, PostgreSQL concurrency, RBAC vs. ownership checks, and testing strategy).
- **Claude Code:** Used as an interactive pair programmer inside the repository to scaffold boilerplate, write tests, and implement backend and frontend slices incrementally.

### How I Directed AI (Decisions & Guardrails)
Rather than generating the entire application in one prompt, I structured my AI workflow around strict engineering guardrails so I remained in control of architecture, security, and code quality:

- **Standing Repo Rules (`CLAUDE.md`):** Configured a lean `CLAUDE.md` at the project root enforcing a strict **Red → Green → Refactor** TDD loop, single-slice incremental work (one endpoint or UI component at a time), SOLID module separation (`routers/`, `services/`, `models.py`, `schemas.py`), and no automatic commits.
- **Incremental Domain Direction:** Deliberately kept business and security rules out of `CLAUDE.md` and introduced them step-by-step in my prompts (e.g., blocking `role` escalation on signup, enforcing unique `event_code`, snapshotting `ticket_price`, and using row-level locking with `with_for_update()`). This prevented the AI from jumping ahead of failing tests and kept the commit history faithful to TDD.
- **Tool-Level Security Boundaries (`.claude/settings.json`):** Configured `permissions.deny` rules to block Claude Code from reading or modifying `backend/.env` and `prompts/**`. Python still loaded `.env` at runtime for tests and local runs, while credentials stayed out of exported AI transcripts and chat logs remained untouched.
- **Real Test Database Over ORM Mocks:** Decided to test backend endpoints against a dedicated PostgreSQL test database (`ticketcraft_test`) instead of mocking SQLAlchemy, ensuring SQL filters, `UNIQUE`/`CHECK` constraints, `TIMESTAMPTZ` checks, and atomic transactions were genuinely verified—while using mocks only in frontend Vitest tests to isolate UI behavior.
- **Diff Review & Design Rationale:** Required a brief rationale after every file edit, reviewed `git diff` manually before staging, and asked targeted "why" questions on unfamiliar patterns before committing with the required `Co-authored-by:` trailer.


### Things I verified and corrected
AI output was not taken on trust:
- I tested the app by hand and found problems the tests had missed, such as the **date filter showing an event outside the chosen range** (a UTC versus local-time mismatch) and the **events being hard to see on first load** on desktop and mobile. Both became new failing tests first, then fixes.
- An error-case sweep against the real API found that expired sessions were not handled mid-session, that the client validators were missing limits the server enforces, and that very long login passwords return a 500 from the backend. The first two were fixed with tests; the third is listed under [Known limitations](#known-limitations).
- Some of the assistant's own early tests contained mistakes (for example assertions that matched two elements at once, or a fake-timer setup that hung). These were caught when the tests were run and corrected.

### Reflection
- **What helped most:** the Red-Green-Refactor loop made AI assistance safe. A failing test written first is a precise specification, so the generated code could be checked by running the suite instead of by trust. Having the assistant write the tedious parts (table-driven validation tests, boilerplate wiring, styling classes) while I decided scope and reviewed every diff made the project much faster than writing it alone.
- **Where I had to be careful:** the assistant is eager to do more than asked. The rule "one small slice, then stop for review" in `CLAUDE.md` kept the work reviewable. It could also write a test that passes for the wrong reason, so I made sure I had seen each test fail before the implementation existed.
- **Limits:** passing tests proved logic, not looks or real-world use. Layout, timezone behaviour and first-impression problems only showed up when I used the app myself, so manual testing stayed essential.
- **Responsibility:** I can explain every file in this repository, and the co-author trailer on each assisted commit records where the AI helped.

## Known limitations

- **Login with a password longer than 72 bytes** returns a 500 from the backend (bcrypt's limit). Registration rejects such passwords properly, and the frontend now stops them before sending, but a direct API call to `/api/auth/login` still fails. The fix is a length check on the login request schema.

