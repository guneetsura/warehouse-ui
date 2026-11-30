# AI usage

This document records how AI assistance was used to build the warehouse system. It is drawn from
`planning/WORK_LOG.md` and the git history of the two repositories, and it describes what the log
records rather than an estimate of effort. Where the log is silent, the gap is listed as a question
at the end instead of being filled in.

## Scope and sources

- `planning/Design_Round.md` (brief), `planning/ARCHITECTURE.md`, `planning/PROJECT_PLAN.md` and
  `AGENTS.md` set the requirements and the working rules.
- `planning/WORK_LOG.md` is the running record: one entry per task with the commands run and their
  results.
- The git history of `warehouse-api` and `warehouse-ui` shows what was committed and when.

## Tools used

- **Interactive AI coding-assistant sessions** working directly in the workspace: reading the
  planning documents, writing and editing files, running commands, and reviewing their own output.
  The work log records the driver only as "AI"; it does not record a product name. The commits it
  describes were authored by the agent environment (`zwork <zwork@local>`), which is also not a
  product name. See question 1.
- **Shell and tooling used to verify the work:** Git Bash and PowerShell on Windows 11; Python
  virtual environments, `pip`, Django management commands, `pytest`, `ruff`; Node.js, `npm`,
  `npx tsc -b`, ESLint, `vite build`; Playwright with headless Chromium; `git`.
- No AI service is called by the application at runtime, and no AI key is part of either repository.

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
| The motion layer (press dip, fade-and-rise entrances, telemetry bars, header loading band, instant theme swap with a gliding switch thumb) and the audit fixes were written by AI in the final polish pass, then verified with the full Playwright suite and a 24-screenshot matrix. | Log `2026-12-01 - Final polish, audit and production verification - AI`; `src/index.css`, `src/components/LoadingBar.tsx`, `src/app/Layout.tsx`, `src/app/ThemeToggle.tsx`, `src/features/dashboard/DashboardPage.tsx`, `src/features/shuttle/ShuttlePage.tsx`. |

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
- **Playwright workers could not start (resolved).** The 30 November run reached
  `Running 15 tests using 1 worker` and exited 1 with `Error: spawn EPERM` at
  `WorkerHost.startRunner`; a direct headless `chromium.launch()` failed the same way. In the
  1 December pass the same sandbox denied SQLite's temporary statement journal as well: the four
  mutating tests returned HTTP 500 with `sqlite3.OperationalError: unable to open database file` from
  `StockEvent.objects.create` inside the savepoint. Pointing `TMP` and `TEMP` at a writable
  directory fixed both, and the full suite then passed 15/15. No application file was changed for
  this; it is an environment restriction, not a production defect (log `2026-12-01…`).

## Verification practice

No result was reported without running the command. Examples recorded in the log:

- `python -m pytest -q` in `warehouse-api` -> `358 passed in 48.25s` before the A11 commit, then
  `361 passed in 13.72s` after it on a temporary database (the two extra tests are the evaluator
  tests added with A11).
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
  0 errors and the same two `react-refresh` warnings, `npm run build` -> exit 0 (943 kB chunk, one
  notice, no error), `npm test` -> 13 passed, 0 failed, 0 skipped in 32.4 s, exit code 0.
- A scripted layout and contrast audit over all routes at 1280x900, 768x1024 and 375x812 measured
  0 px horizontal overflow in every combination and no WCAG AA failure; the lowest contrast ratio was
  6.73:1. The audit script and its screenshots were temporary and were deleted afterwards.
- The deployed pair was checked with real HTTP requests (`/health/`, the OpenAPI schema, login as
  each role, `CORS` header) and with two Playwright specs that perform no writes, which passed 4/4.

## Final visual pass (1 December 2026)

The dark telemetry theme was replaced, not tuned: a matte `#F2F3F5` chassis, white plates, carbon
command bars, one orange signal and a 16 px CAD dot grid. A 52x32 two-position switch selects a
retuned night-shift palette (near-black chassis, `#16181D` plates, violet signal) and persists in
`localStorage["warehouse.theme"]`; a pre-paint boot script prevents a light flash, and the favicon
node follows `prefers-color-scheme`. The map keeps three redundant state cues, the 3-second flash
and the `role="status"` banner; the load/unload conflict paths are unchanged.

The motion layer is deliberately small: a 2 px `#FF5500` indeterminate band on the header (and on
the sign-in card) while the first route queries or a login are unresolved, 220 ms telemetry bars,
180 ms fade-and-rise entrances, a 0.985 press dip, and a `prefers-reduced-motion` switch that
removes travel and stagger. All of it runs on `transform`/`opacity`, so no animation shifts layout
or delays a selector. The theme itself swaps in one frame; only the switch thumb glides. A first
attempt cross-faded every surface over 200-240 ms, but against the dot grid and the chart marks the
mix of animated and static colours read as a flip, so the cross-fade was removed rather than tuned.

Verified after the pass:

- `npx tsc -b` -> exit 0.
- `npm run lint` -> exit 0, 0 errors and 0 warnings.
- `npm run build` -> exit 0; `index.html` 1.29 kB (gzip 0.69), `assets/index-BFJFAKZO.css` 63.34 kB
  (12.80), `assets/index-Cwj5yeQd.js` 353.88 kB (114.78), `DashboardPage-DfFUY3SN.js` 429.83
  (121.44), `dialog-JiYhxAxv.js` 120.14 (37.03), built in 618 ms.
- `npx playwright test --list` -> exit 0, 15 tests in 6 files.
- `npm test` -> 15 passed, 0 failed, 0 skipped in 40.0 s, exit 0; the JSON report recorded
  `expected 15, unexpected 0, flaky 0, skipped 0`.
- 24 screenshots across `/`, `/shuttle`, `/dashboard` and `/users` at 1280x900, 768x1024 and
  375x812 in both themes: no console error, no failed request, no HTTP response >= 400, and
  page-level horizontal overflow measured 0 px in every combination.
- Chromium probes of the motion: the band measured 2 px and `rgb(255, 85, 0)` while delayed queries
  were unresolved; `.bar-col` rendered 14 times (7 days x 2 segments); under reduced motion the band
  was a static 1280 px mark with `animation: none`; the theme click reached the final dark chassis
  on the first frame, no panel or bay kept a running colour transition, `theme-switching` cleared
  within 100 ms, and the switch thumb's `translate` was sampled mid-glide (16.8 px at 55 ms, 28 px
  at 218 ms).
- Token contrast computed from the hex pairs: light free/occupied/transfer 7.29/7.60/8.01, secondary
  ink on chassis 4.90; dark 11.31/9.49/9.79, secondary ink on chassis 7.63.
- `git status --porcelain` in `warehouse-api` is empty.

Not verified: the contrast ratios above are computed from the token pairs, not sampled from rendered
pixels, and no automated axe run was made. The hosted pair is checked separately; see the README.

## Human review and decisions

- The user reviewed each task's walkthrough and the running application, chose when to publish, and
  set the environment (Node version, `local-env.ps1`, the six `EVAL_*` values).
- Commits and pushes were made only when the user asked; this submission task is an explicit,
  one-off exception to the "never commit or push" rule.
- The user is expected to explain the system without AI, so the code is plain and commented and each
  task ended with a walkthrough.

## Not covered

- The API's pytest suite has not been run against Neon Postgres; the hosted branch was verified with
  `migrate`, `seed_demo` and live requests instead.
- The hosted Playwright run covered only the read-only role and dashboard specs. The mutating specs
  (load, unload, user administration, password reset) were run against local SQLite, not the hosted
  database, to avoid writing test data into it.
- No coverage percentage is claimed. The counts above are suite totals, not a coverage measure.

## Gaps: questions for the user

The log does not answer these, so they are not asserted above:

1. **Tool name.** The log records the driver as "AI" and git shows the author environment
   `zwork <zwork@local>`. Which AI product or session name(s) should this document list?
2. **Unlogged UI file origins.** Step 2 found `src/api/client.ts`, `src/api/queries.ts`, `src/app/*`,
   `src/components/ui/dialog.tsx`, `src/components/ui/field.tsx`, `src/features/*`, `src/lib/env.ts`
   and `src/lib/format.ts` untracked, and the earlier log entry describes them only as one AI run
   without dates. Were any of them written or edited by you, and when?
3. **Working-tree edits.** `DESIGN.md`, `README.md`, `src/App.tsx`, `src/components/ui/button.tsx`
   and `src/lib/utils.ts` were modified before this task without a matching log entry. Which changes
   were yours?
4. **Test count.** The API README says 358 tests (29 Nov 2026); the log also records `361 passed`
   after the A11 commit. Which figure should the submission quote, and on which Python version?
5. **Non-AI contributions.** The log does not say who wrote `run.ps1`, `local-env.ps1` or the initial
   phase-0 scaffolding. Were these yours, the AI's, or shared?
