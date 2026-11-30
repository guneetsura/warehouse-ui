# warehouse-ui

React + TypeScript single-page UI for a 5x5 shuttle warehouse. It shows the live floor map, load and
unload actions, the shuttle status, the auditor dashboard and admin user management.

- API repository: <https://github.com/guneetsura/warehouse-api>
- UI repository: <https://github.com/guneetsura/warehouse-ui>
- API documentation: [warehouse-api README](https://github.com/guneetsura/warehouse-api#readme)
- Architecture and decisions: [DESIGN.md](DESIGN.md)
- How AI was used: [AI_USAGE.md](AI_USAGE.md)

## Hosted deployment

| Part | URL |
|---|---|
| UI | <https://iitb-assignment-ui.vercel.app> |
| API | <https://iitb-assignment.vercel.app> |
| Browser login | <https://iitb-assignment-ui.vercel.app/login> |

The UI is a static Vercel build (`vercel.json` rewrites every path to `index.html` for client-side
routing, with `VITE_API_BASE_URL` pointing at the API project). The API runs as a Vercel Python
function against a seeded Neon Postgres branch. Sign in with the three demo accounts from the six
`EVAL_*` values; `https://iitb-assignment.vercel.app/health/` is the unauthenticated readiness check.

## Overview

The API owns every rule and every write. The UI is a client: role checks here only hide controls, and
the backend still answers 403 if a request is forced.

| Role | Screens | Can operate the warehouse |
|---|---|---|
| Admin | Map, Shuttle, Dashboard, Users | yes (load, unload, manage users) |
| Auditor | Map, Shuttle, Dashboard | no |
| Technician | Map, Shuttle | yes (load, unload) |

Screens:

- **Map** — all 25 locations (A1 is the transfer point), free/occupied state with text and icon, a
  legend, pallet details for the selected cell, load and unload dialogs, polled every 3 seconds.
- **Load** — pallet number, barcode, product name, quantity and destination; server field errors and
  409 conflicts (occupied cell, pallet number or barcode in use) are shown in place.
- **Unload** — select an occupied cell, confirm, send the pallet id the screen showed; stale and
  empty cells are handled.
- **Shuttle** — identifier, status and battery percentage.
- **Dashboard** (auditor, admin) — occupied and free counts, a seven-day occupancy chart, a plain
  explanation of a daily value, pallet/warehouse information, recent movements, and a searchable,
  sortable, paginated inventory table.
- **Users** (admin) — create auditor or technician accounts, change roles, set passwords, deactivate
  (remove access), with API safeguards shown as messages.

Every action that waits on the API says so in place: the button keeps its layout, swaps to a busy
label ("Signing in…", "Loading…", "Creating…") and shows a 14 px spinner. The sign-in card carries a
2 px orange band while a login is pending, held for at least 350 ms so a fast local response cannot
flash it. The app shell header has no progress bar, and the 3-second map poll is silent: the
`AUTO-SYNC 3 s` chip is a static label. The Shuttle schematic keeps a travelling guide rail and
breathing sensor arcs. Motion is disabled under `prefers-reduced-motion`.

## Requirements

- **Node.js 24 LTS** (26 LTS also accepted). `.nvmrc` pins 24 and `engines.node` is `>=24.0.0
  <27.0.0`. Verified with Node `v26.13.1` and npm `11.19.1`.
- **Python 3.14** for the API (3.12 and 3.13 also work; see the API README).
- Chromium, installed through Playwright (step 4 below).

## Setup and run

Run the API first. The commands below assume the two repositories are siblings.

### 1. API (PowerShell)

```powershell
cd warehouse-api
py -3.14 -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt

$env:SQLITE_PATH = "$PWD\db.sqlite3"
# The six EVAL_* variables supply the demo users' usernames and passwords.
python manage.py migrate --noinput
python manage.py seed_demo
python manage.py runserver 127.0.0.1:8000 --noreload
```

### 1. API (POSIX)

```bash
cd warehouse-api
python3 -m venv .venv
. .venv/bin/activate
pip install -r requirements.txt

export SQLITE_PATH="$PWD/db.sqlite3"
export EVAL_ADMIN_USERNAME=demo_admin
export EVAL_ADMIN_PASSWORD='<12-128-character-password>'
export EVAL_AUDITOR_USERNAME=demo_auditor
export EVAL_AUDITOR_PASSWORD='<12-128-character-password>'
export EVAL_TECHNICIAN_USERNAME=demo_technician
export EVAL_TECHNICIAN_PASSWORD='<12-128-character-password>'
python manage.py migrate --noinput
python manage.py seed_demo
python manage.py runserver 127.0.0.1:8000 --noreload
```

`migrate` creates the schema; `seed_demo` creates the three demo accounts, the shuttle and
deterministic sample data. Both are safe to repeat. A missing password variable skips only that
account — there is no default password.

### 2. UI (PowerShell)

```powershell
cd warehouse-ui
npm install
$env:VITE_API_BASE_URL = "http://127.0.0.1:8000"
$env:HOST = "127.0.0.1"; $env:PORT = "5173"
npm start
```

### 2. UI (POSIX)

```bash
cd warehouse-ui
npm install
export VITE_API_BASE_URL=http://127.0.0.1:8000
export HOST=127.0.0.1 PORT=5173
npm start
```

Open <http://127.0.0.1:5173>. If `HOST`/`PORT` are unset the dev server binds `127.0.0.1:5173`.

### 3. Demo accounts

`seed_demo` creates one account per role. Default usernames (the evaluator may supply different ones
through `EVAL_*`):

| Role | Username |
|---|---|
| Admin | `demo_admin` |
| Auditor | `demo_auditor` |
| Technician | `demo_technician` |

Passwords come only from the `EVAL_*_PASSWORD` variables. They are not in this repository and are not
printed by any command.

### 4. Chromium for the end-to-end tests

```bash
npx playwright install chromium
```

### 5. Run the tests

With the API and UI running:

```powershell
$env:API_BASE_URL = "http://127.0.0.1:8000"
$env:UI_BASE_URL  = "http://127.0.0.1:5173"
$env:PLAYWRIGHT_JSON_OUTPUT_FILE = "test-results/results.json"
npm test
```

```bash
API_BASE_URL=http://127.0.0.1:8000 \
UI_BASE_URL=http://127.0.0.1:5173 \
PLAYWRIGHT_JSON_OUTPUT_FILE=test-results/results.json \
npm test
```

The six `EVAL_*` variables must be set in the same shell; global setup logs in as each role through
the API and saves its storage state. It fails with a message naming any missing variable and never
prints a value.

## Recorded test results

- Command: `npm test` (Playwright, Chromium, one worker), against a local API on a seeded SQLite
  database and Vite on 5173.
- Date: **1 December 2026**.
- Result: **15 passed, 0 failed, 0 skipped**, 28.6 s, exit code 0. The JSON report recorded
  `expected 15, unexpected 0, flaky 0, skipped 0`.
- Covered: role login and navigation for all three roles; technician load (cell shows occupied with
  matching details); load into a cell taken meanwhile rejected with a message and no change; unload
  frees the cell; a second browser context sees the change within 5 seconds; auditor has no controls
  and a direct API call returns 403; admin creates a user who can log in, then deactivates them and
  the old token returns 401; admin changes a role and the API stores it; admin resets a password, the
  old token stops working and the new password signs in; dashboard counts equal map counts; the map
  and Load dialog at 375 px; keyboard selection of a map cell; theme switch persists across a reload.
- Hosted run (same date, after the loading-feedback pass): `npx playwright test
  e2e/roles.spec.ts e2e/dashboard.spec.ts` with
  `UI_BASE_URL=https://iitb-assignment-ui.vercel.app` and
  `API_BASE_URL=https://iitb-assignment.vercel.app` -> **5 passed**, 23.0 s, exit code 0. These two
  specs are read-only: role login and navigation for all three roles, the theme switch, and the
  dashboard counts against the map. The deployment (`iitb-assignment-28cpw0zbq`) served
  `assets/index-BxUUlgeb.css`, which contains `rise-stagger`, `dash-flow`, `sensor-arc`,
  `theme-switching` and no `theme-transitioning`; it contains no `sync-fill` and no
  `radar-pulse`, matching the removed live-sync animation. The entry script is
  `assets/index-5t-pTjvW.js`; `/health/` answered `200 {"status": "ok"}`.
- Environment note: on this Windows host Playwright must run with `TMP` and `TEMP` pointing at a
  writable directory. SQLite savepoints create a statement journal under `%LOCALAPPDATA%\Temp`, and a
  sandbox that denies that path turns the four mutating tests into HTTP 500s. The workaround is
  environmental; no application code depends on it.

These are the real counts from the run recorded in `planning/WORK_LOG.md`; they are not estimated or
edited. The API suite is separate (`pytest`, see the API README).

## Environment variables

| Variable | Used by | Purpose |
|---|---|---|
| `VITE_API_BASE_URL` | UI (build and dev) | API origin, e.g. `http://127.0.0.1:8000`; wins over the `REACT_APP_` name |
| `REACT_APP_API_BASE_URL` | UI (build and dev) | Alternative API origin name; `vite.config.ts` maps it into `VITE_API_BASE_URL` |
| `HOST`, `PORT` | `npm start` | Dev server binding; default `127.0.0.1:5173` (`strictPort`) |
| `API_BASE_URL` | Playwright | API origin used by global setup and direct API calls |
| `UI_BASE_URL`, `BASE_URL` | Playwright | UI base URL (`baseURL`); `UI_BASE_URL` wins |
| `PLAYWRIGHT_JSON_OUTPUT_FILE` | Playwright | JSON report path; default `test-results/results.json` |
| `EVAL_ADMIN_USERNAME`, `EVAL_ADMIN_PASSWORD` | seeding, Playwright | Admin demo account |
| `EVAL_AUDITOR_USERNAME`, `EVAL_AUDITOR_PASSWORD` | seeding, Playwright | Auditor demo account |
| `EVAL_TECHNICIAN_USERNAME`, `EVAL_TECHNICIAN_PASSWORD` | seeding, Playwright | Technician demo account |

Only `VITE_*` / `REACT_APP_*` values reach the browser; `EVAL_*` values are read by Node (tests) and
by the API's seeding command. The API's own variables (`SQLITE_PATH`, `DATABASE_URL`,
`DJANGO_SECRET_KEY`, `DJANGO_ALLOWED_HOSTS`, `CORS_ALLOWED_ORIGINS`, `DJANGO_ENV`) are documented in
the [API README](https://github.com/guneetsura/warehouse-api#readme). `.env.example` in this
repository holds placeholders only.

## Commands

```bash
npm install
npm start            # Vite dev server; honours HOST and PORT
npm test             # Playwright, Chromium, non-interactive
npm run build        # tsc -b && vite build
npm run typecheck    # tsc -b
npm run lint         # ESLint
npm run api:types    # regenerate src/api/schema.d.ts from openapi/warehouse-api.json
```

## Structure

```
src/app/         router guards and the shell (header, desktop nav, bottom tabs)
src/api/         generated schema, typed client, TanStack Query hooks
src/features/    auth, map, operations (load/unload), shuttle, dashboard, users
src/components/  shared UI primitives (button, dialog, field)
src/lib/         environment mapping and formatting helpers
e2e/             Playwright config support: global setup, API helpers, specs
```

Server state lives in TanStack Query; the session lives in React context. Mutations use `retry: 0` and
are never applied optimistically: after a change the returned cell is written into the map cache, and
the next poll is a full read. The bearer token is kept in `localStorage` (documented trade-off: it
survives reloads and works with Playwright storage state, but is readable by script; there is no
third-party script on the page, tokens expire after 8 hours and can be revoked server-side).

## Accessibility and layout

- Map cells are real `<button>`s with labels such as "B2, occupied, pallet PLT-1001"; state is shown
  by colour, text and icon, never colour alone.
- A1 is drawn as a distinct blue, dashed, hatched "Transfer" cell.
- Free/occupied wording stays visible at 375 px, targets are at least 44 px, and navigation moves to
  a bottom tab bar below 768 px; details and dialogs become bottom sheets above the tab bar.
- Dialogs close on Escape and keep focus rings visible.
- The shell is a tactile light-industrial HMI: a matte `#F2F3F5` chassis, white machined plates,
  1 px hairlines, carbon command bars and one orange signal (`#FF5500`). Geist sets the prose; Geist
  Mono with tabular numerals sets counts, pallet ids, coordinates and timestamps. Free, occupied and
  transfer cells repeat their state with a border treatment, an icon shape and a word.
- A 52x32 two-position switch in the header selects the night-shift theme. It writes
  `localStorage["warehouse.theme"]`, follows `prefers-color-scheme` on the first visit only, and an
  inline boot script applies the class before paint. Night shift uses a near-black chassis, raised
  `#16181D` plates and a violet signal (`#A78BFA`); the favicon node follows the same colour split.
- Token-pair contrast is 7.29:1, 7.60:1 and 8.01:1 for free/occupied/transfer ink in light, and
  11.31:1, 9.49:1 and 9.79:1 in dark; secondary ink is 4.90:1 on the light chassis.
- The layout is built for 1280x900, 768x1024 and 375x812, and the mobile spec asserts no horizontal
  overflow and targets of at least 44 px. The final browser audit ran 24 screenshots over `/`,
  `/shuttle`, `/dashboard` and `/users` at those three viewports in both themes: no console error,
  no page error, no failed request, no HTTP response >= 400, page-level horizontal overflow 0 px in
  every combination, and the lowest token-pair contrast ratio 6.73:1 (see `DESIGN.md` section 10.3).

## Known limitations

- The UI is exercised against SQLite locally and against the seeded Neon branch when run at the
  hosted URLs; the full mutating suite has not been run against the hosted pair.
- Routes are code-split, so the entry bundle and the chart route load separately. The final build
  emitted a 354.29 kB entry (`index-Ck1ZgDPh.js`, gzip 114.94 kB) and a 430.00 kB dashboard route
  chunk (`DashboardPage-DkyNNLz-.js`, gzip 121.46 kB); Recharts and the seven-day chart keep the
  dashboard chunk the larger of the two. Smaller route chunks: Map 23.86 kB, Users 15.47 kB,
  dialog 120.14 kB, Shuttle 9.44 kB.
- The seven-day chart shows closing counts (one value per day), not intraday peaks.
- History and dashboard refresh only when their screen is opened or invalidated by a mutation; only
  the map polls continuously.
- Free-tier APIs can take longer than 4 seconds to wake; login shows a "Waking the server" message
  after that delay instead of looking frozen.
- `npm test` expects the servers to be running; the config has no `webServer` block by design.
