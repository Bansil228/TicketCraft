# TicketCraft: Test Report

Results of the full test suites at the time of submission (13 December 2026). Back to the [README](README.md).

| Suite | Result | Coverage |
|---|---|---|
| Backend (`pytest`) | **278 passed**, 0 failed | **98%** (518 statements, 8 missed) |
| Frontend (Vitest + React Testing Library) | **211 passed** (31 files), 0 failed | not measured (see below) |

Both suites run against real infrastructure: the backend suite uses the real PostgreSQL `ticketcraft_test` database (each test is rolled back so tests never see each other's data), and the frontend suite renders the whole app and mocks only the API layer.

## Backend: 278 passed, 98% coverage

```bash
cd backend
python -m pytest -q --cov=app --cov-report=term-missing
```

```
278 passed in 18.77s

Name                              Stmts   Miss  Cover   Missing
---------------------------------------------------------------
app\cli.py                           40      1    98%   83
app\database.py                      17      4    76%   32-36
app\services\auth_service.py         37      1    97%   39
app\services\event_service.py        85      2    98%   56, 168
(all other modules)                                    100%
---------------------------------------------------------------
TOTAL                               518      8    98%
```

| Area | Tests |
|---|---|
| Registration | 21 |
| Login | 9 |
| `/me` | 5 |
| Events: create | 48 |
| Events: list | 8 |
| Events: search | 24 |
| Events: update | 27 |
| Events: delete | 10 |
| Events: add seats | 17 |
| Bookings: create | 23 |
| Bookings: cancel | 11 |
| Bookings: list | 7 |
| Bookings: concurrency | 2 |
| Auth dependencies and roles | 14 |
| Models and constraints | 21 |
| CLI and admin service | 11 + 7 |
| Startup | 3 |
| Deployment settings (database URL, CORS origins) | 10 |

The few uncovered lines are the database session helper's cleanup lines and a couple of defensive branches in the services.

## Frontend: 211 passed (31 files)

```bash
cd frontend
npm test
```

```
 Test Files  31 passed (31)
      Tests  211 passed (211)
```

| Area | Tests |
|---|---|
| Login and registration pages | 11 |
| Auth context, API client and session expiry | 34 |
| Dashboard: list, search, date filters | 20 |
| Dashboard: booking | 15 |
| Search filters component | 14 |
| My Bookings | 11 |
| Admin page and event form | 21 |
| Toasts, modal focus, auto-focus | 18 |
| Client validation (booking, server-limit rules) | 22 |
| Helpers and hooks (formatting, dates, clock) | 14 |
| App routing and guards | 9 |
| Events/bookings/search API calls | 15 |
| API base URL for deployment | 6 |
| Logo | 1 |

The date-filter tests build their times from local wall-clock values, so they give the same result in any timezone (also checked under `TZ=UTC` and `TZ=America/Los_Angeles`).

`npm run build` succeeds and `npm run lint` reports only fast-refresh warnings for the two context files that export a provider and its hook together.

## How to reproduce

```bash
# backend (needs PostgreSQL and the ticketcraft_test database, see the README)
cd backend
python -m pytest -q --cov=app --cov-report=term-missing

# frontend
cd frontend
npm test
npm run build      # production build succeeds
npm run lint       # only the two fast-refresh warnings noted above
```

The frontend suite occasionally fails every file with "Vitest failed to find the current suite" on a cold or parallel first run after files were added. It is a runner start-up issue, not a test failure: running `npx vitest run --no-file-parallelism` once clears it, and the normal run then passes.

## Not covered by automated tests

- Visual design, responsive layout and animations were checked by hand in the browser.
- Frontend code coverage is not reported yet because `@vitest/coverage-v8` is not installed; the `test:coverage` script is ready for it.
