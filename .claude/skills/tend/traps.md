# Known traps: what the gates and tools misread, and what a session cannot do

Facts runs paid for (the orchestrated session of Nov 25-27, 2026), each with what to do instead, so no run spends a
review round rediscovering one. Read it before the run's first commit, and again when a check refuses what looks
right. None of it changes what the loop decides: `SKILL.md` and `ship.md` do. A trap met that is not here goes in the
run's report as friction, facts only; the loop never edits this file.

## The record operations (`npm run records`)

- **An operation stages what it wrote** (its sidecar, the document and the ledger it bumped), but `tend:log` stages
  nothing: `git add` `runs.jsonl` after it, before the commit; `npm run check:records -- origin/main..HEAD` after the
  commit names a document the replay misses.
- **A `<match>` finds a whole item, its sub-bullets included.** A match that falls only inside a sub-bullet is refused
  (it would act on the whole parent, run 1): match text from the item's first line. To change one sub-bullet, `set`
  the parent with its whole text changed in that one place, or `note` it.
- **`deferred|native item add --file` adds one item:** a body with a second top-level bullet (`- `, `* ` or `+ ` at
  column 0) is refused (run 9): one operation per bullet. Flush-left numbered lines nest under the item.
- **`--new` makes its section at the end of the file** unless `--after <section>` names the section it follows.
- **`check:records` honours `TEND_ROOT`:** it reads the checkout `TEND_ROOT` names, else the one the script sits in.

## The run log and the commit gates

- **`tend:log` reads audit numbers from a subject's start or an `Audit: N` trailer** (`tend <area> audit 8: …`,
  `audit 8, audit 9`, `audit 8-10`; `Audit: 8, 10-12`): a number in parentheses in the subject is not read, so use the
  trailer (runs 3, 4). Each shipped number, audit number and built `T` entry counts once across a run's commits, so a
  fix and its rule line no longer count twice.
- **`"expectations":"none: <why>"` needs a grown slice whose spec reads `Verdict: no surface`,** or the line's
  `"repo":"other"` on a non-sweep line whose code is all in another repository (run 8); a sweep is never exempt and any
  other `repo` value is refused.
- **`review` counts `docs` and `differential`** beside accepted, deferred, rejected and high: a finding answered only
  in the docs or only by a differential is counted there (runs 4, 8).
- **`commits --loop-only`, what CI runs, holds the loop's limits (FORBIDDEN, a named test, a `Source:`) to `tend …`
  subjects, and every other agent commit to the process files and the gate tests** (`records`, `tend`, `expectations`
  and `walks` `.test.ts` in `src/lib/__tests__/arch/`; decision 0277, the owner's ruling of 2026-12-01, amending 0156):
  an agent commit that edits one needs a live `Lease: <id>` row that holds it. Specs, research, other scripts and the
  walk notes file stay free for agents. Without `--loop-only` the same command refuses every non-`tend` commit. The record gate and the expectation and walk-note gates read every agent commit
  either way. A gate passing is no grant: what the loop may touch is section 1's, and a `G` build's process files
  need `ship.md`'s lease ("Open the worktree").
- **Write a commit message to a file and commit with `git commit -F <file>`:** an unquoted heredoc in the shell eats
  backticks, and a message that names a path or a command lost its words that way (Dec 15).
- **Two removals or rewrites per section per commit** (`remove`, `set`, `retag`; decision 0156, the owner's cap, kept
  on 2026-12-19): a clean-up that needs more spreads them over commits, each carrying its own trailers.
- **`--loop-only` reads none of a `G` build's slice commits,** and no `tend …` commit until the record commit exists
  (run 4): a clean exit before then says nothing about the run's own loop commits.

## Tests

- **`check:test-first` reads syntax, in the history.** Each test file at each commit is parsed (the TypeScript API): a
  todo is a call (`test`, `it`, `step`, `qstep`, `check`, and their `.todo`) whose options resolve to a `todo`
  property: an object literal, a constant bound in the same file, or a spread of such. Options it cannot resolve (an
  imported constant, a computed object) are reported for that id and never counted as a real test: keep the constant
  in the file (runs 2, 5; the pins slice). It reads each commit of the branch since `main`: the todos go in a commit
  before the code's, never the same one.
- **A tests-first commit whose test imports a module the code commit adds does not load** under `npm test` at that
  commit (run 1); `check:test-first` still counts it, since it reads the text.
- **CI's build job clones 50 commits deep** (`.github/workflows/pages.yml`; only the records job reads the whole
  history). A test that runs `tend.js next`, `balance` or anything reading history on the checkout is green here and
  refuses there, by design (AS6): run 5 turned `main` red for 21 minutes. Such a test builds a scratch repository
  (as `tend.test.ts`'s `repo()` does); reproduce CI with `git clone --depth 50 file://<worktree>`.
- **`main` goes red by the calendar, after a warning.** A spec in `IN_PROGRESS` (`scripts/features.js`) is silent to
  its 7th day, warns on days 8-10 (`check:docs` names it and the date it will fail) and fails `check:docs` and TG20
  from its 11th (`scripts/criteria.js`), with no commit. Red at open with nothing landed: read `IN_PROGRESS`'s `since`
  dates first. Renewing or retiring an entry is the owner's (they renewed three on Nov 26, and to 2026-12-10 on Dec 1).
- **`check:docs` refuses a backticked path that does not exist** in a doc it checks: each skill's `SKILL.md` (not the
  reference files beside it: `scripts/check-docs.js`, `listSkills`), the rules, the agents, DEFERRED and
  NATIVE_UNVERIFIED. Another repository's file is written `repo:path` (`chronicles-data:src/http.ts`) and a file the
  text promises to create is marked `` `path` (new) `` (one space, then `(new)`, straight after the closing
  backtick): both are skipped (`scripts/docpaths.js`); any other missing path fails. A reference file's paths are not
  checked, so check them by hand.
- **Guards that read names, not meaning:** `functionalCoreAudit` reads `load(` as a package only in a file that binds
  `load = createRequire(`; the PS7 guard flags a data pack's vocabulary spelled outside `src/lib/presence/` (run 4
  moved the list there).
- **The skills' wording tests** (`src/lib/__tests__/arch/`) pin phrases; some read the text unflattened, so a phrase
  wrapped across two lines fails them, and a skill file that names a record document by its file name must be listed
  in records audit 14. `records.test.ts` and `bookkeeping.test.ts` copy the whole `scripts/` directory into their
  scratch repositories, so a new script module needs no list edit. (These bind a build that edits process files, as G7
  and G8 did; a sweep edits none.)

## Journeys and pictures

- **Flakes and reds that are not the run's:** `atlas` (look-cancel, and its entries in `scripts/e2e/flaky.json`) and
  `launch` (the Layers click intercepted by "Past the sights"; not in `flaky.json`) fail now and then; `placeoffer`
  PO5 is red on `main` itself (filed). Confirm red at rest, k of n, on both ends (section 10, step 2) before calling
  one the run's.
- **`npm run e2e:baseline` writes `scripts/e2e/flaky.json`,** which a loop commit may not hold (FORBIDDEN: `scripts/`):
  restore it with `git checkout -- scripts/e2e/flaky.json` before committing, and name the flake in the report (the
  script prints the entry and says who can commit it: the owner, or a session that is not the loop).
- **The harness's base-map streets are an inline GeoJSON source built at start-up** (`scripts/e2e/harness.js`,
  `style`): a scene's streets reach the base map only by joining that source (as `edgeStyle` does for G5's scene),
  not by tiles served later.
- **MapLibre evaluates a `fill-pattern` expression at whole zooms only** (`.claude/rules/walkability.md`): a look
  that changes with zoom is pictured between whole levels too.
- **A full pass that dies says nothing about the journeys it never reached.** A missing log, or one with no status line
  at its end, is "not run", never green: the Nov 24 "green" for `nudge` was a pass killed before it had a log. Resume
  the pass with `--out <dir> --resume`, which reads back each finished log of the same build.
- **`npm test` measured slow while journeys ran is the load, not the suite** (about 13 s at rest; a run reported 14
  minutes with journeys going, Dec 13-15): run it with no journeys going, and measure before calling it slow. It stays
  the gate before publishing (the owner, 2026-12-19).
- **Two heavy journeys on one machine make reds.** T80's red came entirely from overlapping `qol` runs: run a journey
  alone before judging a red, and never two runs' journeys at once.

## Looks, questions and claims

- **A look is chosen from pictures of its worst case,** not only its best: the read's edge, a zoom between whole
  levels, the longest text, the degenerate geometry. G5's approved fade already showed the cut the auditor found. A
  mock-up or a look pause shows candidates side by side, each with its worst case beside it.
- **Check a question's premise in the code before it goes to the owner,** and any claim passed on from another run
  in the file it names: the area card's "On foot" section, asked about as drawing the car icon, is words only
  (`AtlasCard.tsx`); two NATIVE_UNVERIFIED lines said to read 44 pt named no size. The owner answers what they are told.
- **A reshape made mid-build goes back to the owner's words.** Build the approved shape and file the reshape as an
  entry: T68 ("about once a screen") and gallery 6 (title clipping) drifted from the approved shape and each drew
  several mediums.

## Data and second repositories

- **A data build is read by its log lines, not its green status:** which sources were ticked, each extract's
  answer or fallback ("using <older build>"), and "Not published". Two green manual builds (Nov 26-27) published no
  fixtures pack: Wikidata was ticked too, and OpenStreetMap fell back whole. `/data-build` holds the rest.
- **A manual workflow dispatch is the owner's click:** the session's GitHub app is refused (403 "Resource not
  accessible by integration"). The skill the owner typed asks them; a run called by another skill says so in its
  "Stopped on" and its caller asks. Never route around it.
- **A push to `chronicles-data`** is under `ship.md`'s grant paragraph: only when the owner names that repository.

## The session: restarts and refusals

- **Restarts** (about eight in two days) keep the worktree and its commits, not the rest (section 0, step 3); the
  scratchpad path may change: keep the one the run started with.
- **A reviewer cut off by a restart left no report:** a transcript of tool calls is not a report. Rerun the same
  prompt pinned to the committed range it reviews (`<base>..<sha>`), so the run can keep working meanwhile (twice:
  a G13 steward, a G5 auditor).
- **The auto-mode classifier refuses some actions** (relaying "the owner approved" to a subagent, fetching a signed
  artifact URL, `git checkout` over uncommitted new files, removing a stray file). Never route around it: the skill
  the owner typed asks them; a run called by another skill reports it in "Stopped on" for its caller to ask. The
  proxy also refuses remote branch deletion: `ship.md`, "Clean up", step 4.
- **The session's skill list may name copies scoped to worktrees that are gone:** read the skills from the run's own
  worktree.
