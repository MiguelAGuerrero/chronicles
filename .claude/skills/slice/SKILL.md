---
name: slice
description: Build a vertical slice the owner's way, spec-first and test-first - numbered acceptance criteria in specs/<slug>/spec.md, a plan the owner reviews before code, one failing test per criterion, the code, the docs, the full suite. Use for any new feature or a continued slice ("build X", "next slice", "start on the spec's Y tab").
when_to_use: Starting or resuming a feature slice; the owner names a tab of the concept doc or a feature to build; any change bigger than a local fix.
argument-hint: <slice-name> [--from=G<n>]
---

# Slice: $ARGUMENTS

Spec first, tests first, then code. The slice is done when every criterion's
test passes with typecheck, lint, `npm test` and the e2e, and the docs say so.

## Run by the owner, or from an approved proposal

- **`/slice <name>`**, typed by the owner: as written below, with the plan
  reviewed before any code, and nothing pushed to `main`.
- **`/slice <name> --from=G<n>`**, run only by `/tend inbox G<n> yes`
  (decision 0130), in the worktree `/tend` opened: the owner's yes to that
  entry in `docs/STATUS.md`, "Next evolutions", is the go-ahead for its
  numbered criteria and no more. Typed by anyone else, or with an entry that
  is not there or has no numbered criteria, it is plain `/slice`. An entry with a
  `Brief:` line (filed by `/investigate`, decision 0231): read that brief whole
  first. Its decoded screen, ranked causes, `file:line` references and the owner's
  calls are the plan's starting point; do not investigate again what it settled,
  and set its `Status:` line to "built in <slug>" with the slice's docs. Then:
  - step 1b: the entry's verdict, shape, Touches, precedent and criteria are
    the gate's answer; write them as the spec's "## Vision" section (with its `Verdict:`
    line) and do not gate again;
  - step 2: the entry's criteria are the spec's, numbered with the slice's
    prefix. Add only the states those criteria imply (empty, failed, undone);
    anything else a person could see or do is a new proposal: note it for
    `/tend` to file, and do not build it;
  - step 3: write the plan and run the steward, then **go on without
    stopping**, unless `.claude/skills/ship.md`, "Hard stops", is met, an
    accepted steward finding changes what a person sees beyond the approved
    shape, or the slice's look needs a mock-up (0259) and the entry has no approved `Mock-up:`
    line, or the plan draws a look its mock-up did not show (decision 0252,
    `.claude/skills/mockup.md`); the spec's "## Mock-up" carries the entry's
    drawing as `Approved: with G<n>, "<the owner's words>" (the owner, <date>)`. Then stop building and return "Stopped on" with the question and
    your recommended answer; ask nothing yourself;
  - step 9: when everything is green, commit and return the result block.
    Do not push and do not clean up: `/tend` runs the review, publishes and
    removes the entry (its section 10).

Either way the report ends with the result block (`.claude/skills/ship.md`).
The map of the skills is `.claude/skills/README.md`.

## Standing rules

- **Ask before architectural decisions**: libraries, data model, platform
  strategy, navigation flow. Use AskUserQuestion with a recommended option.
  Local fixes don't need asking.
- **Native has never run on a device.** Say so in any report that touches
  native code, and add each untried native path to `docs/NATIVE_UNVERIFIED.md`,
  the device acceptance suite, as a test for the first phone run: one line,
  `- [ ] **Do:** … **Expect:** … (IDS)` (DV2, DV3). A criterion only a phone
  can check goes in `UNTESTED` in `scripts/features.js` as `device: <why>`,
  and gets an item naming its id; `check:docs` fails otherwise.
- Local-only, no simulation, native first: see `.claude/rules/` and
  `docs/ARCHITECTURE.md` before touching recording, streets, the replay or storage.

## 1. Read

1. `docs/STATUS.md` (what is shipped, in flight, next) and `docs/PRODUCT.md`.
2. `specs/<slug>/spec.md`, where `<slug>` is the kebab-case slice name.
3. The spec's source is the owner's concept doc,
   https://claude.ai/artifact/6P9aUdZJAdReBi6yFVtwa7 (read it with the
   Claude Docs tools, never WebFetch). If the slice's tab changed since the
   spec's "Last exported" date, re-export the tab into the spec; the doc wins.
4. The `.claude/rules/<area>.md` files whose `paths:` cover the files you expect
   to touch.
5. **The base it lands on** (decision 0235): `node scripts/tend.js base <area>…` for the areas the slice touches
   (`--spec <slug>` once the spec is listed in `scripts/features.js`). An area it reads as rough prints
   "lands on a rough base" with its open medium and high items: copy those lines into the plan. A warning, never a block: the
   slice builds only its own criteria, and does not take the area's items on.

## 1b. Gate (decision 0094)

Run `/vision` on the slice, in the owner's words. Its block becomes the spec's
"## Vision" section (`npm run check:vision` fails a new spec without one).

- **out**: stop; show the owner the verdict and the shape that fits, and ask with
  AskUserQuestion (the shape first, recommended). Their reaffirmation is their call:
  record it in `docs/decisions/` and go on.
- **aligned if reshaped**: the reshaped version is the slice; its criteria join
  the spec's own.
- **not now**: stop and ask; a decision already says why.
- **no surface**: the section is the one line; skip the steward in step 3.

## 2. Spec

1. Write or confirm numbered, testable acceptance criteria in
   `specs/<slug>/spec.md`, each with an id (`XX1`, `XX2`, ... with the tab's
   prefix). A criterion names an observable outcome, never an implementation.
2. Put owner's calls already made in the spec's "Decisions" list, with the date.
2a. **The owner's task, in their words** (decision 0167). For each thing a person can newly do, the first
   criterion is the task as the owner said it ("put a type on a note"), and it carries a **finding
   criterion**: someone who was not told where the control is can find it from the screen they would look
   on. A control is found by ink and a word or a symbol people already know; "a slot named X" checked by
   its test id or its spoken name is a mechanism, not a finding criterion, and passes for a control nobody
   can see.
2b. **Every surface, from the code, not from memory** (decision 0167). When the feature attaches to
   something drawn in more than one place (a note, a moment, a page, a pin), list every host of that
   component (`grep -rn "<Component" src`) and every route into it, and give each one a criterion or a
   line saying why the feature is not there. "A new note's page" is one host of the page; the page opened
   from a note being written, from the viewer's Edit and from Respond are three more.
2c. **How adjacent apps do it** (decision 0193). A section of that name in the spec: 2-3 adjacent apps'
   handling of the slice's job, the gate's `Precedent:` line its start, each entry as
   `docs/research/adjacent-apps.md` writes them (`- **<App>**: <controls, words, flow>. Source: <URL |
   observed <date> | from memory, unverified>. **Verified** | **Unverified**.`), counter-examples marked.
   Record a new finding in that file too. `check:docs` fails a spec in `IN_PROGRESS`, or new, without an
   entry naming an app and a source (`scripts/precedent.js`).
3. Number the gate's criteria with the slice's prefix, beside the others: they
   get tests like any criterion.
3a. **Mock-up** (decisions 0252, 0259). Unless the gate said no surface: a section `## Mock-up` with its `Drawing:`
   and `Approved:` lines, made and asked in step 3 (`.claude/skills/mockup.md`), or, when the slice's look needs no
   drawing ("When one is needed": only small elements, restyles or words), one line `Not needed: <why>`.
   `check:docs` fails a new spec with a surface and neither (`scripts/mockup.js`).
4. List the spec in `IN_PROGRESS` in `scripts/features.js` (`{ branch, since }`):
   every live criterion must have a test or a recorded reason, or the docs
   check fails (TG20), and the entry exempts the slice's criteria while it is
   built, for 7 days quietly and up to 10 with a warning.

## 3. Plan (the owner reviews it before any code)

Write `specs/<slug>/plan.md`:

- files to touch (routes in `src/app/`, modules in `src/lib/`, components);
- data: new truth or cache, SQLite migration number and IndexedDB version;
- tests per criterion: the test file in its feature folder
  (`src/lib/__tests__/<feature>/`) and the name for each id; a new feature (a
  folder and a row in `scripts/features.js`) or a new journey, if the slice needs one;
- **the testing's size** (none, small, flow or build; `docs/TESTING.md`, "Size the testing to the change", decision 0223): the journeys it
  implies, found by grep for what is removed or renamed, and their minutes from that section's table;
- what is deferred, and why;
- native paths that will not run on a device;
- **cost** (`.claude/rules/performance.md`): what the slice reads and writes and its n at scale (a
  4-hour outing on foot or by car, a library of years), what runs per frame, per fix or on a tab's focus, and the harness that
  measures it (`scripts/perf-walk.js`, `scripts/perf-explore.js`, a `perfCount` key), or "device only";
  a cost already in `docs/DEFERRED.md` is named there;
- for every screen it adds or changes, one line per action: the user's goal, how
  often and in what situation, the control, and its row in the goal-to-control
  matrix (`docs/research/ui-references.md`, section 2), and how the spec's
  adjacent apps do the same action ("How adjacent apps do it"). A control the matrix says
  to avoid needs a reason the owner accepts (`.claude/rules/ui-patterns.md`);
- **against precedent** (decision 0193): where our shape departs from every app in the spec's "How
  adjacent apps do it", and the reason (a Never line, restraint, the person on the move: one-handed on foot, a glance in a vehicle); a
  departure with no reason is a question for the owner, not a default;
- for every such action, **where the owner will look for it first**, and what they will see there; and
  every default you took that makes a control quieter (muted, smaller, wordless, behind a tap), named as a
  default so the owner can overrule it. Restraint is the vision's; a control that cannot be found is not
  restraint (`.claude/rules/ui-patterns.md`, "Found before quiet").

Then run the `steward` subagent (`.claude/agents/steward.md`) on the spec and
plan, unless the gate said no surface. Triage each finding in the plan (accept
into a criterion, or reject with the reason), so the owner reviews both at once.

**The mock-up** (decisions 0252, 0259), unless the gate said no surface or the look needs none (`mockup.md`, "When
one is needed"; the spec's `Not needed: <why>`): draw every screen the plan adds or changes,
before beside after, its states and the steward's accepted findings in it, and publish it as
`.claude/skills/mockup.md` says. The plan links it.

Stop and show the owner the plan and the mock-up, and ask for both with AskUserQuestion ("Approve as drawn
(Recommended)", the other shape when there is one, "Redraw: say what"). Write their words into the spec's
"## Mock-up" `Approved:` line. Continue only on their go-ahead; no test or code before the look is approved
(`--from=G<n>`: see the top of this file).

## 4. Track

Add a row to `docs/STATUS.md` "In flight": slice, spec path, started, state
(`npm run records -- inflight add --file <row>`; it goes on top, newest first). Later
changes to the row are `inflight set <match> --file <row>`. Every change to
`docs/STATUS.md`, `docs/DEFERRED.md` and `docs/NATIVE_UNVERIFIED.md` is a `npm run
records` operation (decision 0156, `.claude/skills/ship.md`, "The record documents"). Every agent commit
is gated, a slice's as much as the loop's: CI replays each commit that carries your `Claude-Session:` or
`Co-Authored-By: Claude` trailer and fails one that changes the documents by hand. What the slice leaves
for the owner's call goes in a "From <skill>" section (`section add`, then `section item add`). When
merging `origin/main` conflicts in the documents, `npm run records -- redo` during the merge (it takes
`main`'s side), then the slice's entries filed again in a commit of their own.

## 5. Tests first

For each criterion, write one failing test before its code, as a **todo**, and
commit them before any code:

- pure logic: a unit test in `src/lib/__tests__/<feature>/<module>.test.ts` (the
  feature's folder; a new feature is a folder and a row in `scripts/features.js`), run by
  `npm test` (`tsx --test`). Nothing a test imports may import React Native:
  split pure modules from ones that touch the db or the map.
- orchestration (write order, failures, guards, reload): a shell test with
  `fakePorts()` (`.claude/rules/functional-core.md`).
- screens: only for what a screen shows, a check in the slice's own e2e
  journey (a file under `scripts/e2e/journeys/` exporting its name, the files it
  covers and its run; `E2E_ONLY=<name>` runs it; see `/e2e`). A slice that changes no screen has
  no e2e step.
- Name every test by its criterion id, and mark it todo:
  `test('QL3: ...', { todo: 'test first' }, () => { ... })`, or in a journey
  `check.todo(ok, 'QL3: ...')`. A todo runs and shows `not ok ... # TODO`,
  but never fails the run, so the Stop hook lets the turn end.

Run the new tests (`npm run test:affected` picks them up) and confirm each
fails for the right reason. Commit them alone, the code untouched:
`<Slice>: tests first (QL1-QL8, failing)`. That commit is the record
`npm run check:test-first` reads (TG24). A test from a branch made before the feature
folders goes in with `npm run move-test <file> <feature>`, which keeps its
paths right.

## 6. Implement

1. Make each test pass, criterion by criterion, and make it real in the same
   commit as its code: drop `{ todo: ... }`, turn `check.todo(` into `check(`.
   A todo id counts as untested (TG23). Between criteria, run
   `npm run check:affected`: the layer check, the tests that import what
   changed, the typecheck and lint of the changed files, and the e2e
   scenarios that cover them. The whole suite is for step 9. Between criteria
   run only the journeys you edited, rewrote or added (`npm run check:e2e`
   names them, by file and criterion id, decision 0226): each named journey runs once, at the end, not at every
   checkpoint. A journey already green on these inputs is not run again
   (`E2E_FORCE=1` overrides, for a reason you can name). A slice that changes Explore's first front (what it opens on,
   its position, permission and "Near you" states) also runs the `qol` journey to its end: G17 missed three things
   there (a stale `qol` check, "Near you" with no position, no Open Settings on a phone).
2. Keep truth vs cache: never patch derived data, recompute from the trace.
3. Pass the walk's pauses (and stills) everywhere a trace is read, drawn or
   measured; `tr.walked` for walked-only consumers, `smoothKept(tr)` for the
   ridden too.
4. Web-only code only where no Expo module covers the feature on web; list
   each exception, with its reason, in `docs/ARCHITECTURE.md` ("Web
   exceptions to native first"). Check `node_modules/<module>/build/*.web.*`
   first.
5. Changing a snapping, placing or reading rule: bump `SNAP_RULES`
   (`src/lib/tiles.ts`); a street-derivation change bumps `STREET_CODE`.
6. New schema: append to `MIGRATIONS` (SQLite, never edit an old one) and bump
   IndexedDB `VERSION` with an `oldVersion < N` step.

## 7. Docs as you go

- A new rule or trap: the matching `.claude/rules/<area>.md`. A slice with its own decision record and its own
  code folder gets its own `.claude/rules/<topic>.md` instead, `paths:` narrowed to that folder, rather than
  appending to its area's file. A rule file past the warning size
  (`check:docs` warns at 20,000 characters) is split by topic before more is added (decision 0173).
- An owner's call made during the slice: `docs/decisions/` (date, the call, why), numbered by
  `npm run book:next-decision` in the worktree (any checkout cut from `main` since decision 0174) after
  your last fetch, never claimed early; before publishing, `npm run book:next-decision -- --check
  <NNNN> <file>`.
- What was left out: `docs/DEFERRED.md` (`npm run records -- deferred item add
  "<section>" --file <item>`, `--new` for the slice's own section); untried native
  code: an item in `docs/NATIVE_UNVERIFIED.md` (`**Do:** … **Expect:** …`;
  `native item add`). A check the slice changed is removed and added again
  (`item remove`, `item add`), or noted (`item note`), never rewritten in place.
- A feature shipped or changed: `docs/PRODUCT.md`.
- The spec's record section: what passed, what was deferred.

## 8. Audit, when the owner asks

`/audit <slug>` runs only when the owner asks (decision 0074); the UI review in step 9 runs on every slice that
changes a screen, audit or not (decision 0145). Then fix the
accepted findings, each behind a regression test named `<slug> audit N`, N on from
`npm run book:next-audit -- <slug>` in the worktree.

## 9. Before done

```bash
npm run typecheck && npm run lint && npm test
npm run check:affected                                  # names the e2e journeys for the slice's files
npm run test:feature <feature>                          # the slice's feature, whole
npm run check:test-first <slug>                         # each criterion's todo came before its real test
npm run export:web && E2E_ONLY=<journey> npm run e2e:web   # the slice's own and those its size calls for (docs/TESTING.md, "Size the testing to the change")
```

A slice whose plan named a harness under **cost** runs it before its first code commit and again here,
and the report gives both numbers; a native cost is an item in `docs/NATIVE_UNVERIFIED.md`.

**Size first** (`docs/TESTING.md`, "Size the testing to the change", decision 0223). `check:affected`'s list is what the slice reaches, not what it runs: a
removed or renamed control is found by grep in the journeys, wiring a shell test proves runs no journey, the slice's new
journey runs alone until green before any batch, a failure in a journey the size did not call for is dropped, not
chased, and a long journey runs once. The report gives the size, the journeys and their minutes.

**The e2e's economy (docs/TESTING.md, `scripts/e2e/economy.js`).** Each journey is minutes
of browser, so the named ones run once, at the end, and the rest is mechanical:

- `check:affected` leaves out a source change that is only comments or types, names a
  journey whose own file you edited, and lists apart the journeys that passed with their
  files as they are now. A journey already green on exactly these inputs (its file, the
  files it covers, the harness, the build, the flags) prints "already green" and exits;
  `E2E_FORCE=1` runs it anyway. Never re-sweep the whole set after a later change: rerun
  the journeys that cover the files you changed since (`npm run check:affected -- --since <sha>`).
- A failure outside the slice's files is not rerun on the branch to see if it flakes. Run
  `npm run e2e:baseline -- <journey>` once: it runs the journey on a scratch worktree of
  `main` and records a check that failed there in `scripts/e2e/flaky.json`. A recorded
  check is labelled "known flake" and still fails the run: nothing is skipped or
  quarantined. A journey that never failed on `main` leaves the failure the slice's own.
- The slice's report says which journeys ran, how many runs there were, and why any ran
  more than once.

**One review round** (decision 0204): when the owner will want the slice audited, run this UI review, the cold find
below and `/audit`'s steward and auditor together, once; never a review round and then an audit round. Run journeys
three at a time with `npm run e2e:batch`; a timing check that fails in a batch is rerun alone once before anything else.

**The UI review** (decision 0145), when the slice changes a screen: run its journeys with
`E2E_SHOTS=<scratchpad>/shots` (390 x 844), each seeding the longest text its screen can meet, and spawn the
`ux-reviewer` subagent with the pictures, the spec, the plan's goal-to-control lines and the approved mock-up (a
difference from it is a finding). Triage each finding in the
spec's record (accept, defer, reject); an accepted one gets a regression test named `<slug> ui N` before its fix. A
slice with an open accepted UI finding is not done. An accepted fix that changes the approved look is drawn and asked
first (`.claude/skills/mockup.md`); under `--from`, returned as "Stopped on".

**The cold find** (decision 0167), before that review and apart from it: spawn the `ux-reviewer` with the
pictures and one sentence per task in the owner's words ("put a type on the note you are writing"), and
nothing else: no goal-to-control lines, no spec, no names of controls. It says where it would tap and
why, or that it cannot tell. A task it cannot place, or places wrongly, is a `high` finding however well
the control tests. Only then give it the plan's lines for the review above; a reviewer told where a
control is cannot tell you whether it can be found.

**Show the owner** (decision 0167): send the pictures of each new or moved control with `SendUserFile`,
one line each saying where it is and what a tap does. The report's first section is "Where to find it".

All green. A "Covered by nothing" line from `check:affected` for a file the
slice wrote is a gap: give it a test (a shell over `fakePorts()`, a core unit
test, a check in the feature's journey) or record it in `docs/DEFERRED.md`.
No e2e when no journey covers the slice's files and it changes no
screen; the full flow (no `E2E_ONLY`) only when the owner asks. Then:

1. Take the spec out of `IN_PROGRESS` in `scripts/features.js`; `npm run
   check:docs` then holds every criterion to a test (TG20). Run step 1.5's command again as `node scripts/tend.js base --here …`
   (the base the branch leaves), and say in the spec's record whether the slice left each area no rougher: "left <area> no rougher", or what is now open above low
   that was not (a warning, never a block).
2. Update `docs/STATUS.md`: a row in "Slices" (`npm run records -- slice row add
   --file <row>`, or `slice row set <match>` for one already there) and the "In flight"
   row removed (`inflight remove <match>`), or left in flight with its state
   (`inflight set`), with the audit's counts if there was one. Then `npm run
   check:records -- origin/main`, and the commit's message carries the lines
   `npm run records -- trailers` prints.
3. Run `/docs-gc`.
4. Commit, criterion ids in the message as the repo does:
   `Navigate: a Locate button (QL9-QL12)`. Do not push to `main`; that is
   `/deploy` (or, under `--from=G<n>`, the `/tend` run that called this).

## Report

State what shipped by criterion id, what is deferred, the audit's counts, and
that native code has not run on a device.
