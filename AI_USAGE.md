# AI usage

This document records how AI assistance was used to build the warehouse system. The task history
and verification results come from `planning/WORK_LOG.md` and the git history of the two
repositories; the tool list and the human-contribution section are labelled where they record the
author's account rather than the log, because the log records the driver only as "AI".

## Scope and sources

- `planning/Design_Round.md` (brief), `planning/ARCHITECTURE.md`, `planning/PROJECT_PLAN.md` and
  `AGENTS.md` set the requirements and the working rules.
- `planning/WORK_LOG.md` is the running record: one entry per task with the commands run and their
  results.
- The git history of `warehouse-api` and `warehouse-ui` shows what was committed and when.

## Tools used

As reported by the author (not derived from `WORK_LOG.md`, which records the driver only as "AI"):

- **Claude** — planning documents and prompts.
- **Gemini** — prompt drafting and UI review.
- **OpenCode** and **Freebuff** — CLI coding agents/harnesses running DeepSeek V4.1 Flash and
  GLM 5.3.
- **Codex** — CLI coding agent running GPT-6 Luna.

Which tasks each tool performed is recorded only where the work log or git history names a task;
for the rest, the split between tools is not recorded, so no per-tool share is claimed.

**Shell and tooling used to verify the work:** Git Bash and PowerShell on Windows 11; Python
virtual environments, `pip`, Django management commands, `pytest`, `ruff`; Node.js, `npm`,
`npx tsc -b`, ESLint, `vite build`; Playwright with headless Chromium; `git`.

No AI service is called by the application at runtime, and no AI key is part of either repository.

## Work supported, with evidence

Each row is a claim that the log or a commit backs. "Log" means an entry in
`planning/WORK_LOG.md` with that heading; commit hashes are from the repository named.

| Claim | Evidence |
|---|---|
| The stack, repository layout and working rules were decided before coding, with the user's phase-0 rulings. | Log `2026-11-28 - P0.1` / `P0.2`; `AGENTS.md` sections 1-6. |
| The API skeleton, settings, health endpoint and initial tests were written by AI. | Log `2026-11-28 - A1 - AI`; commit `dedcd7f` ("A1: Django skeleton, env-driven settings, /health/"). |
| Token auth, the warehouse schema and constraints, demo seeding and atomic load/unload were written by AI, with the locations migration rewritten after review. | Log `2026-11-28 - A3 correction: self-contained locations migration - AI`; commit `557b29c` ("A2-A5: token auth, warehouse schema and constraints, demo seeding, load/unload services"). |
| The map with ETag/304, pallet details, shuttle, dashboard, history, inventory and the OpenAPI schema were written by AI. | Log entries for A6-A7; commit `103afca` ("A6-A7: warehouse endpoints, OpenAPI schema, dashboard, inventory and history"). |
| User administration and the cross-cutting API test suite (permission matrix, same-cell race, history arithmetic, seed idempotency) were written by AI. | Log entries for A8-A9; commit `2b53df8` ("A8-A9: user administration, cross-cutting API tests"). |
| The API README, `evaluation.json` and `.env.example` were written by AI and audited. | Log `2026-11-29 - A11…`; commit `7cd80cb` ("A11: API README, evaluation.json, env example"). |
| The UI screens U1-U9 were written by AI: typed client, login/session, map polling, load/unload, shuttle, dashboard, user management, responsive layout. | Log `2026-11-29 - U1-U9 continuation: UI finished, type/lint/build fixed, verified live - AI`; commit `U1-U9: application screens` in `warehouse-ui` (created in the submission task). |
| The Playwright suite T1/T2 was written by AI and passed 11/11 three times. | Log `2026-11-30 - T1-T2: Playwright suite - AI` (commands, counts and JSON summary); commit `T1-T2: Playwright suite`. |
| The operation feedback (confirmation banner, 3-second cell highlight) and the fix that keeps the Load dialog open when its cell is taken were written by AI. | Log `2026-11-30 - UI audit follow-up… - AI`; `src/features/map/MapPage.tsx`, `LoadDialog.tsx`, `UnloadDialog.tsx`. |
| The README, DESIGN and this document were revised by AI at the user's request for submission. | Log `2026-11-30 - Documentation for submission - AI`; commits `Docs: README, DESIGN, AI_USAGE` and the API README commit. |
| The UI was first restyled to a dark telemetry theme (palette, typography, map states, login, dashboard, users) and two admin scenarios were added to the Playwright suite: a role change and a password reset. A later pass replaced that theme; see the next row. | Log `2026-11-30 - U10: dark theme, admin specs, verification gate - AI`. |
| The final visual pass replaced the dark telemetry theme with a tactile light-industrial HMI (matte chassis, white plates, carbon command bars, orange signal), added a persisted two-position night-shift switch with a pre-paint boot script, and made the favicon follow the colour scheme. | Log `2026-11-30 - Light-industrial HMI redesign and night shift - AI`; `src/index.css`, `src/app/ThemeToggle.tsx`, `index.html`, `public/favicon.svg`, `src/app/Layout.tsx`. |
| Both applications were deployed: the API as a Vercel Python function on a Neon Postgres branch, the UI as a Vercel static build, then checked in a headless browser against the hosted pair. | Log `2026-11-30 - D3/D4: Vercel and Neon deployment - AI`. |
| The motion layer (press dip, fade-and-rise entrances, 260 ms KPI/stat stagger, 320 ms telemetry bars, instant theme swap with a gliding switch thumb) and the audit fixes were written by AI in the final polish pass, then verified with the full Playwright suite and a 24-screenshot matrix. | Log `2026-12-01 - Final polish, audit and production verification - AI`; `src/index.css`, `src/app/ThemeToggle.tsx`, `src/features/dashboard/DashboardPage.tsx`, `src/features/shuttle/ShuttlePage.tsx`. |
| In-flight feedback was added in the last pass: 14 px spinners inside buttons that wait on the API, a 350 ms minimum hold on the sign-in band, and the removal of the shell header bar and the auto-sync chip animation so background polling stays silent. | Log `2026-12-01 - Loading feedback; auto-sync motion removed - AI`; `src/components/Spinner.tsx`, `src/components/LoadingBar.tsx`, `src/app/Layout.tsx`, `src/features/map/MapPage.tsx`. |

## Corrections made during the work

These are cases where AI output was checked and changed, not accepted as produced:

- **A3 locations migration.** The first version was not self-contained; it was rewritten so the 25
  rows come from the migration itself, idempotently and reversibly (log entry "A3 correction:
  self-contained locations migration").
- **A4/A5 demo seeding and services.** Review tightened re-run behaviour (no needless password hash
  rewrite or token revocation), error handling and tests; the log records the changes in those task
  entries.
- **UI continuation after an interrupted run.** The screens existed but the build failed.
  `unwrap()` had been handed a promise, so every response type collapsed to `{}`; ordering
  parameters were typed from the generated schema; two setState-in-effect lint errors were removed
  without suppression; a local CORS default was added because browser login was blocked (log
  `2026-11-29 - U1-U9 continuation…`).
- **ETag preflight.** `If-None-Match` was not in the CORS allow-list and `ETag` was not exposed, so
  cross-origin map polling could not use 304. Both were fixed and two API regression tests added
  (log `2026-11-30 - UI audit…`, `warehouse/tests/test_request_handling.py`).
- **Stale unload.** A 409 `STALE_PALLET` now clears the ETag cache and refetches the map, so a second
  attempt cannot repeat the stale action (log `2026-11-30 - UI audit…`).
- **Load dialog disappearing.** In the audit follow-up, the 3-second map poll could unmount an open
  Load dialog if another session took the selected cell; the 409 was therefore unreachable. The
  dialog now stays open, keeps the cell listed, and shows the API message (log `2026-11-30 - UI audit
  follow-up…`).
- **Playwright first run.** Three tests failed for two real reasons: the API stores pallet numbers
  uppercase while the test helper generated lowercase ones, and the 409 assertion matched two
  `role="alert"` nodes. The helper now uppercases pallet numbers and the assertion targets the first
  alert. The suite then passed; no test was skipped or weakened (log `2026-11-30 - T1-T2…`).
- **Demo login returning 401.** The stored password hashes did not match the passwords in
  `local-env.ps1` because the database had aged past an earlier seeding run. Re-running the
  idempotent `seed_demo` fixed all three accounts; no API code changed, and the conclusion was
  checked by logging in as each role rather than assumed (log `2026-11-30 - U10…`).
- **Playwright against the wrong ports.** A suite run failed because the API's CORS allow-list names
  `:5173` and `:8000`, while the servers had been started on other ports. The fix was to run the real
  `run.ps1` on its defaults rather than loosen the API's CORS policy (log `2026-11-30 - U10…`).
- **Horizontal overflow at 768 px.** The first layout audit measured 23 px of overflow, caused by the
  header competing for width at tablet size. The username and the "Log out" label now appear only at
  `lg` and above, with the button keeping an `aria-label`. Re-measured: 0 px (log `2026-11-30 - U10…`).
- **Truncated pallet numbers at 375 px.** The cell padding and font size were reduced below `sm` and
  the grid gap tightened so full pallet numbers fit; the target size stays at least 44 px (log
  `2026-11-30 - U10…`).
- **Vercel deployment.** Three problems were found and fixed in the deployed configuration, not in
  either repository: auto-detection probes `manage.py` before dependencies exist, a catch-all rewrite
  hands Django the function path instead of the request path, and deployment protection blocked the
  demo URLs. The API is deployed from a temporary copy with a WSGI entry point that restores the
  original path; protection is off on both projects (log `2026-11-30 - D3/D4…`).
- **Light-theme contrast and invalid CSS.** In the final redesign, secondary ink `#64748B` measured
  4.29:1 on the `#F2F3F5` chassis, below AA for the 11 px labels; it was darkened to `#5B6B80`
  (4.90:1). A group of declarations after `.hatch` had lost its selector and was assigned the missing
  `.hardware-badge` selector instead of being left invalid at top level.
- **Grey state chips.** The audit found the map legend and the Bay Inspector rendering state chips in
  neutral grey: `.chip` declared its neutral surface after `.cell-free/.cell-occupied/.cell-transfer`
  with equal specificity, so it won the cascade. The neutral parts moved into `:where(.chip)`
  (zero specificity) and the state surfaces now show in both themes.
- **Set-password dialog stuck open.** An audit simplification routed the mutation through
  `unwrap()`; that endpoint answers `204 No Content`, so `unwrap` threw and the dialog never closed.
  `e2e/admin.spec.ts` failed on `getByRole("dialog")` count 1. The mutation now checks
  `response.ok` explicitly and keeps the 401 session-expiry path; the spec passes again.
- **Unload dialog occupant drift.** The dialog captured `cell.pallet` live, so a 3-second poll could
  swap the pallet under the confirmation before submit; it is frozen with `useState` at open.
  Related fixes in the same pass: the Load success notice reports the API-normalised pallet number,
  the confirmation ring restarts on a repeated hit, the refresh button keeps keyboard focus during
  polling, and a closed dialog returns focus to its opener.
- **Playwright sandbox environment.** Workers and the API's temporary SQLite statement journal
  need a writable `TMP` and `TEMP`; with both pointed at a writable directory the full suite
  passed 15/15. No application file was changed for this, and it is an environment restriction,
  not a production defect (log `2026-12-01…`).

## Verification practice

No result was reported without running the command. Examples recorded in the log:

- `python -m pytest -q` in `warehouse-api` -> `358 passed in 48.25s` on 29 November before the
  A11 commit, then `361 passed in 13.72s` after it on a temporary database (the two extra tests are
  the evaluator tests added with A11). At the submitted commit: **363 passed at the submitted commit
  (Python 3.14.2, SQLite)** in 33.19 s. Python 3.12.10 is installed on this host but has no pytest,
  so the 3.12 run was not made.
- `ruff check .`, `ruff format --check .`, `manage.py check`,
  `makemigrations --check --dry-run`, `spectacular --validate --fail-on-warn` -> clean.
- `npm install` -> 0 vulnerabilities; `npx tsc -b` -> exit 0; `npm run lint` -> 0 errors and the two
  known `react-refresh` warnings; `npm run build` -> exit 0.
- Headless Chromium audits against a live API at 1280x900, 768x1024 and 375x812, recording role
  navigation, load/unload, the 409 and 403 paths, dashboard counts, the shuttle page and the
  cold-start message.
- `npm test` -> 11 passed, 0 failed, 0 skipped on three consecutive runs on the same seeded database;
  the JSON report recorded `tests 11, expected 11, unexpected 0, flaky 0, skipped 0`.
- After the redesign and the two added admin scenarios: `npx tsc -b` -> exit 0, `npm run lint` ->
  0 errors and the same two `react-refresh` warnings, `npm run build` -> exit 0 (one notice, no
  error; the bundle was not yet route-split), `npm test` -> 13 passed, 0 failed, 0 skipped in 32.4 s,
  exit code 0.
- A scripted layout and contrast audit over all routes at 1280x900, 768x1024 and 375x812 measured
  0 px horizontal overflow in every combination and no WCAG AA failure; the lowest contrast ratio was
  6.73:1. The audit script and its screenshots were temporary and were deleted afterwards.
- The deployed pair was checked with real HTTP requests (`/health/`, the OpenAPI schema, login as
  each role, `CORS` header) and with two Playwright specs that perform no writes; the final hosted
  run passed 5/5 in 23.0 s on deployment `iitb-assignment-28cpw0zbq`.

## Final visual pass (1 December 2026)

The dark telemetry theme was replaced, not tuned: a matte `#F2F3F5` chassis, white plates, carbon
command bars, one orange signal and a 16 px CAD dot grid. A 52x32 two-position switch selects a
retuned night-shift palette (near-black chassis, `#16181D` plates, violet signal) and persists in
`localStorage["warehouse.theme"]`; a pre-paint boot script prevents a light flash, and the favicon
node follows `prefers-color-scheme`. The map keeps three redundant state cues, the 3-second flash
and the `role="status"` banner; the load/unload conflict paths are unchanged.

The motion layer is deliberately small: 14 px spinning `Loader2` icons inside buttons that are
waiting on the API, a 2 px `#FF5500` band on the sign-in card held for at least 350 ms so a 30 ms
response cannot flash it, 320 ms telemetry bars, 260 ms fade-and-rise entrances (KPI and stat tiles
45 ms apart), a 0.985 press dip, and travelling guide-rail dashes with breathing sensor arcs on the
Shuttle schematic. The app shell header has no progress bar, and the 3-second map poll is silent: the
`AUTO-SYNC 3 s` chip is a static label. All motion runs on `transform`/`opacity`, so nothing
reflows the grid or delays a selector. The theme itself swaps in one frame; only the switch thumb
glides. A first attempt cross-faded every surface over 200-240 ms, but against the dot grid and the
chart marks the mix of animated and static colours read as a flip, so the cross-fade was removed
rather than tuned.

Verified after the final loading-feedback pass (1 December 2026):

- `npx tsc -b` -> exit 0.
- `npm run lint` -> exit 0, 0 errors and 0 warnings.
- `npm run build` -> exit 0; `index.html` 1.29 kB (gzip 0.69), `assets/index-voxlkRY9.css` 64.07 kB
  (12.98), `assets/index-Ck1ZgDPh.js` 354.29 kB (114.94), `DashboardPage-DkyNNLz-.js` 430.00
  (121.46), `dialog-BJDZ826n.js` 120.14 (37.03), `MapPage-CbQdy-tl.js` 23.86 (6.82),
  `UsersPage-8psmFB8s.js` 15.47 (4.57), `ShuttlePage-DCKMn-AO.js` 9.44 (3.12), built in 714 ms.
- `npx playwright test --list` -> exit 0, 15 tests in 6 files.
- `npm test` -> 15 passed, 0 failed, 0 skipped in 28.6 s, exit 0; the JSON report recorded
  `expected 15, unexpected 0, flaky 0, skipped 0`.
- Hosted run on deployment `iitb-assignment-28cpw0zbq`: 5 passed, 0 failed, 0 skipped in 23.0 s
  (`e2e/roles.spec.ts` + `e2e/dashboard.spec.ts`), exit 0.
- 24 fresh screenshots across `/`, `/shuttle`, `/dashboard` and `/users` at 1280x900, 768x1024
  and 375x812 in both themes: no console error, no page error, no failed request, no HTTP response
  >= 400, and page-level horizontal overflow measured 0 px in every combination.
- Chromium probes of the motion: a login delayed by 900 ms showed one spinning `Loader2` and no
  header loading bar (`header [data-loading]` count 0); the app shell header had no loading bar on
  first load or after navigation; the map showed no `.radar-ring`, no `.sync-fill`, and the
  `MapPage` resource loaded once; computed styles gave `dash-flow` 1.6 s, `sensor-arc` 2.6 s,
  `seg-in`/`bar-grow`/`bar-col-in` 320 ms, and KPI and stat tiles 260 ms at 0/45/90/135 ms
  delays; `.bar-col` rendered 14 times (7 days x 2 segments); under reduced motion the rail, arcs
  and tiles reported `animation: none`.
- Token contrast computed from the hex pairs: light free/occupied/transfer 7.29/7.60/8.01, secondary
  ink on chassis 4.90; dark 11.31/9.49/9.79, secondary ink on chassis 7.63.
- `git status --porcelain` in `warehouse-api` is empty.

Not verified: the contrast ratios above are computed from the token pairs, not sampled from rendered
pixels, and no automated axe run was made. The hosted pair is checked separately; see the README.

## Human contribution (as reported by the author; not derived from `WORK_LOG.md`)

- The author reviewed each task and its diff, ran the application locally and live, configured the
  environment variables (`local-env.ps1`, the six `EVAL_*` values) and made the scope and UI/UX
  rulings.
- The author created the Vercel and Neon accounts and projects, supplied access, and approved the
  deployment. The work log records the deployment task (D3/D4) as AI-driven, so this section does not
  claim that the author performed the deployment steps.
- The author chose when to publish and is expected to explain the system without AI, so the code is
  plain and commented and each task ended with a walkthrough.
- Commits and pushes were made only when the author asked; this submission task is an explicit,
  one-off exception to the "never commit or push" rule. Not every commit carries an
  `AI-assisted: yes` trailer: the last three UI commits do not.

## Not covered

- The API's pytest suite has not been run against Neon Postgres; the hosted branch was verified with
  `migrate`, `seed_demo` and live requests instead.
- The hosted Playwright run covered only the read-only role and dashboard specs. The mutating specs
  (load, unload, user administration, password reset) were run against local SQLite, not the hosted
  database, to avoid writing test data into it.
- No coverage percentage is claimed. The counts above are suite totals, not a coverage measure.

