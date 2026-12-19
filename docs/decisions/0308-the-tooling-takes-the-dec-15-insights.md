# 0308. The loop's tooling takes the Dec 13-15 insights: the balance runs without packages, a full pass resumes, red.json is part of a pass's record

Date: 2026-12-19 · Status: accepted · Area: process · Amends: [0277](0277-the-tooling-takes-the-nov-28-insights.md) (FORBIDDEN frees `scripts/e2e/red.json` alone), [0226](0226-check-e2e-names-the-changes-own-journeys.md) (the known-red list a full pass writes is committed with its record) · Follows [0277](0277-the-tooling-takes-the-nov-28-insights.md)

## Context
On Dec 19 the owner opened `/tend-orchestrator` and, asked who may change `/tend`, its scripts and the orchestrator,
chose "Make last insights first". The last insights file (the Dec 13-15 session's `orchestration-insights.md`, recovered
from that session's transcript) listed sixteen frictions; a check of each against `main` (69bdf60) found all sixteen
open.

## Decision
The owner's answers, 2026-12-19:
- **Scope:** "Tooling + skills (Recommended)": the script defects (items 1-3, 5, 7-9) by a non-loop run, test-first; the
  skill wording (items 11-16) by the orchestrator.
- **Item 4** (`scripts/e2e/red.json` is written by a full pass but a loop commit may not hold `scripts/`): "Let loop
  commits hold it (Recommended)".
- **Item 6** (runs measured `npm test` at 14 minutes and proposed gating on `test:affected`): "Keep npm test as the gate
  (Recommended)"; about 13 s at rest, the 14 minutes was the load of journeys running beside it.
- **Item 10** (0156's cap of two removals per section per commit): "Keep the cap (Recommended)".

What changed, each script fix test-first (`tend.test.ts`, `e2eAll.test.ts`, `bookkeeping.test.ts`, `affected.test.ts`,
`criteria.test.ts`):
- **`scripts/tend.js`:** `balance`, `next` and `state` read each journey's `covers` from its text, so they run in a
  worktree with no `node_modules` (1); FORBIDDEN frees `scripts/e2e/red.json` alone, and RECORD holds it (4); `tend:log`
  of mode `e2e` writes the ledger's balance and compass as `balance --write` does, the shape the Dec 7 pass's record had (5).
- **`scripts/e2e-all.js`:** each journey's log ends with a status line (passed, red, timed out at the limit, stopped,
  exit N), and `--out <dir> --resume` reads back the finished logs of the same build, so a pass runs in chunks (2, 3).
- **`scripts/bookkeeping.js`:** `next-decision --check` counts the worktree's decisions not yet on main that follow
  main's last with no gap (7); `landed` names the e2e's export in `dist/` and does not compare it with the live bundle,
  which carries no commit marker (8).
- **`scripts/affected.js`, `scripts/todo-reporter.js`, `scripts/test-first.js`:** a todo is reported as a todo, not a
  failed test; `check:test-first` takes a slug or a spec path, and with none checks the specs the branch changed (9).
  `E2E_SOFT` stays a flag set by hand, by design (`docs/TESTING.md`).
- **The skills:** the run brief keeps a progress file per run, read by the resume after a stop (11); a reviewer's prompt
  never asks it to write a file (12); nothing is published while a question of the run's is with the owner (14); one
  pictures folder per run (15); the `ux-reviewer`'s blind check comes before the owner's look check (16); `traps.md`
  takes `git commit -F` (13), `npm test` measured at rest (6) and the cap's workaround (10); `/tend` section 10 says an
  e2e pass's record may hold `red.json` and that its log writes the balance.

## Consequences
- The orchestrator can read the balance, `next` and the compass from its bare tools worktree.
- A full pass that outlasts a session's two-hour background limit resumes instead of starting over.
- CI runs the scripts of the push's base, so the new FORBIDDEN applies from the first push after this lands.
- `docs/VISION.md` is untouched. Nothing here changes what a person sees or does in the app.
