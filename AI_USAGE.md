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

## Human review and decisions

- The user reviewed each task's walkthrough and the running application, chose when to publish, and
  set the environment (Node version, `local-env.ps1`, the six `EVAL_*` values).
- Commits and pushes were made only when the user asked; this submission task is an explicit,
  one-off exception to the "never commit or push" rule.
- The user is expected to explain the system without AI, so the code is plain and commented and each
  task ended with a walkthrough.

## Not covered

- No hosted deployment has been made and no Postgres run has been performed for this submission.
- The UI suite runs against SQLite only, like the API suite.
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
