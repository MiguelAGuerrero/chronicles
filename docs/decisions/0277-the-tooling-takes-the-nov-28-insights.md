# 0277. The loop's tooling takes the Nov 28 insights: the defects the traps list only documented are fixed, the guard reaches every agent commit, a journey counts as an item

Date: 2026-12-01 · Status: accepted · Area: process · Amends: [0156](0156-the-record-documents-change-by-operations.md) (the forbidden-file check also reads every agent commit, for the process files and the gate's tests), [0235](0235-areas-leave-rough-and-the-balance-acts.md) and [0269](0269-the-loops-budget-binds-sweeps-and-t-builds.md) (a `T` build whose only change is a journey counts as one item in the review-fix budget) · Follows [0205](0205-the-loops-tooling-after-the-orchestrated-phases.md)

## Context
On Dec 1 the owner opened `/tend-orchestrator` and, asked who may change `/tend`, its scripts and the orchestrator, chose
"Make the proposals from the last insights file first". That file (the Nov 25-28 session's `orchestration-insights.md`)
listed about twenty defects of the loop's tools. The Nov 27 skill commits had turned most of them into entries of
`.claude/skills/tend/traps.md` and fixed none in code; a check of each proposal against `main` found the six skill changes
already taken and the script defects all still open.

## Decision
The owner's answers, 2026-12-01:
- **P9** (the forbidden-file list "is enforced only on commits whose subject starts 'tend', so any other agent commit can edit them unchecked"): "Yes: apply it to every agent commit, with the lease exemption (Recommended)". Built first strictly, it refused 59 of the last 300 commits on `main` (G-slice specs, `docs/research`, `scripts/features.js`), so the owner ruled its scope: "Process files and the gate tests, with the lease exemption; walk notes exempt (Recommended)".
- **P36** ("a journey-only T build counts zero items, so its review fixes can only be filed and never made"): "Yes: count a journey-only T build as one item (Recommended)".
- **P7** (the `IN_PROGRESS` dates turn `main` red with no commit): "Warn for 3 days before failing, and renew those three entries to 12-10 (Recommended)".
- **Scope:** "The cheap batch plus P6, in three parallel jobs (Recommended)".

What changed, each test-first (`records.test.ts`, `tend.test.ts`, `criteria.test.ts` and the others beside them):
- **`scripts/records.js`:** a `<match>` that falls only inside a sub-bullet is refused (P1); an operation stages its document and the ledger as well as its sidecar (P2); `TEND_ROOT` is honoured (P4); a body with a second top-level bullet is refused and `--new --after <section>` places a new section (P24); the scratch repositories of the two gate tests copy the whole `scripts/` directory (P8).
- **`scripts/tend.js`:** an `Audit: N` trailer is read, a number counts once across a run's commits, `review.docs` and `review.differential` exist, and `"repo":"other"` lets a non-sweep line log `expectations: none` (P3a-d); `commits --loop-only` also reads every agent commit and refuses a file the lease can hold (the skills, hooks, agents, `AGENTS.md`, CI, the loop's scripts and now `records`, `tend`, `expectations` and `walks` `.test.ts`) unless a live `Lease: <id>` row holds it, the walk notes file excepted (P9); a journey-only `T` build counts as one item (P36).
- **The check scripts:** `check:test-first` parses the tests with the TypeScript API and resolves a todo's options (P6); `check:docs` skips a `repo:path` and a path marked `(new)` (P5); an `IN_PROGRESS` entry is silent to day 7, warns on days 8-10 and fails from day 11, and the three entries are renewed to 2026-12-10 (P7); `functionalCoreAudit` reads `load(` only in a file that binds it to `createRequire` (P11); `e2e:baseline` says who can commit the flaky label (P12).
- **The skills:** the weekly full pass is a run of its own, a dead full pass reads "not run", two runs' journeys never overlap, a mid-build reshape goes back to the owner's words, and a slice that changes Explore's first front runs the `qol` journey (P14, P34-P38); `traps.md` drops what is fixed.

## Consequences
- The strict reading of P9 refused 59 of 300 commits; the ruled scope refuses 11, seven of them the loop-budget slice (G7) that built the lease before any lease existed and four of walk notes' gate-test edits: none going forward, since a lease can now hold the gate tests. This batch widened its own lease row to the two gate tests it edits before editing them.
- CI runs the scripts of the push's base, so the new guard applies from the first push after this lands.
- Still the owner's, filed as proposals: exempting `scripts/e2e/flaky.json` from FORBIDDEN so a loop run can keep the label `e2e:baseline` writes; `chronicles-data`'s `politeFetch` (every non-answer "timed out", two tries 30 s apart), which lives in the other repository.
- `docs/VISION.md` is untouched. Nothing here changes what a person sees or does in the app.
