# Chronicles: testing

How to check a change, from the seconds-long loop to the headless walk. Times
were measured in a cloud container on Nov 3, 2026. The e2e skill
(`.claude/skills/e2e/SKILL.md`) is the short how-to; this is the reference.

## 0. The inner loop: what a change can break

```bash
npm run check:affected   # layers, affected unit tests, typecheck, affected lint; then the e2e journeys to run
npm run test:affected    # only the unit tests that import a changed file, directly or not
npm run test:feature <name> [<name> ...]   # one feature's tests, whole (src/lib/__tests__/<name>/)
npm run test:coverage [<name> ...]         # those tests, with line, branch and function coverage of the features' own sources
npm run lint:affected    # only the changed files that npm run lint covers (src, index.js)
```

- **Features.** `scripts/features.js` is the one map from a feature to what it
  owns: source globs, e2e journeys, specs, its rule file (decision 0091,
  `specs/test-organization/spec.md`). A feature's unit tests are the folder of
  the same name under `src/lib/__tests__/`; `arch/` holds the tree-wide checks
  and `storage/` the Db contract. `arch/features.test.ts` holds the map to the
  tree: every source file in a feature, every test folder a feature, every
  journey and spec claimed, each rule loading for its folder. A new feature is
  a folder and a row; a file in no feature fails that test and is named by
  `check:affected`.

- **Changed** is everything that differs from the merge base with
  `origin/main` (or `main`): the branch's commits, edits, new files, renames
  and deletes (`scripts/affected.js`). With no main to compare with,
  everything runs.
- **Which tests:** each test file that imports a changed file through any
  import (type-only, `import()`, a platform split, JSON included), shortest
  chain printed, listed under its feature. Type-only edges are followed on
  purpose (AC2; the owner, Nov 4): a renamed field fails a named test, not
  only `tsc`. The cost is selection breadth (`types.ts` reaches most files;
  `days.test.ts` reaches storage through `import type`), small while the
  whole suite runs in about 13 s.
- **Coverage** (`test:coverage`, TD2): Node's built-in coverage under tsx,
  limited to the named features' source globs from `scripts/features.js`
  (every file under `src/lib` with no name). A report, never a gate: no
  threshold is set, and CI and the hook don't run it. Node lists only files
  a test loads, so a module no test reaches is absent rather than at 0%.
- **Covered by nothing:** a changed source file that no unit test reaches and
  no journey row covers is named, with its layer and features, in words apart
  from "nothing to run". A shell gets a test over `fakePorts()`, a core module
  a unit test, a screen a check in its feature's journey. A file that only
  builds a shell's app instance says `// @instance: <what>` on its second line
  and counts as covered when the shell it builds from is tested. A test that reads the whole tree instead of importing it
  (the layer check, the meta-key scan) starts with `// @tree-wide: <what it
  reads>` and runs on any change under `src/` or `scripts/`. Mark a new one
  so, or it will be skipped.
- **Everything runs** when the harness changes: `package.json`, the lockfile,
  `tsconfig.json`, `eslint.config.js`, `eslint-suppressions.json`,
  `scripts/layers.js`, `fakes/`, or any non-test file at the root of
  `src/lib/__tests__/` (the contract suite, `foxPoint.ts`, `metaKeys.ts`). A
  fixture inside a feature folder selects only the tests that import it.
- **E2E:** each journey is a file under `scripts/e2e/journeys/` that exports
  its name, the files it covers and its run; `scripts/e2e-scenarios.js` reads
  the folder. `check:affected` names the journeys to run, with the feature
  that owns each, and the changed screens no journey covers (add a check to
  the feature's journey if the slice changes what they show). The full flow
  (`journeys/full.js`) runs only when the owner asks and has no row.
- The end of a slice adds the whole unit suite, lint and the typecheck
  (section 6); CI runs them on every push to `main`.

## 1. The fast loop: unit tests

```bash
npm test                                                      # every unit test
npm run test:feature rides                                    # one feature's folder
npx tsx --test src/lib/__tests__/rides/rides.test.ts          # one file
npx tsx --test --test-name-pattern "rides audit" src/lib/__tests__/rides/rides.test.ts   # tests by name
```

- `npm test` is `tsx --test 'src/lib/__tests__/**/*.test.ts'` (Node's test
  runner, TAP output, summary at the end): 21 folders, 74 files, about 790
  tests, about 13 s.
- **Layout:** one folder per feature of `scripts/features.js` (`recording`,
  `rides`, `streets`, `gaps`, `navigation`, `replay`, `moments`,
  `walk-screen`, `tabs`, `explore`, `landing`, `places`, `map`, `captures`,
  `chronicle`, `motion`, `notify`, `deletion`, `memories`, `walkability`), plus `arch/` (the
  layers, the meta keys, the functional-core audit, the affected checks, the
  feature map, the fakes' and the store's own tests) and `storage/` (the Db
  contract). Shared helpers stay at the root: `fakes/`, `dbContract.ts`,
  `metaKeys.ts`, `mvtFixture.ts`, `foxPoint.ts` (a street grid and
  `walkAlong`, used by four features), `layers.baseline.json`. A test goes in
  the folder of the feature it proves; a file that proves two belongs to the
  one whose module it imports most, and names both specs' ids.
- One file: `rides/rides.test.ts` is 34 tests in about 1 s. `--test-name-pattern`
  is a regex over test names: the line above runs that file's 9
  `rides audit N` tests only.
- **Tests import only core modules, fakes and types.** Node can't load React
  Native (Flow source, native modules), so nothing a test imports, even
  indirectly, may import `react-native`, Expo modules or the db. That is why
  `tileMath.ts` (core) is split from `tiles.ts` (a shell; imports `db`): move
  logic to test into a core module beside its screen or hook.
- **Layers** (`layers.test.ts`, `.claude/rules/functional-core.md`): every
  `src/lib` module starts with `// @layer core|shell|adapter|view`, and a core
  module imports only core. A failure names the file, the import, what it
  reaches and the fix. Known violations are in `layers.baseline.json`, which
  only shrinks: fixing one fails the test until its line is deleted.
- **Shell tests** run a shell against `fakePorts()` (`__tests__/fakes`):
  `memoryDb()`, a fake recorder and notifier, a clock that moves only when
  told (`clock.advance(ms)`) and counting ids, sharing one call log.
  `failNext(method, error)` fails the next call to one method. Assert the end
  state (what `memoryDb` and the store hold); `log.effects()` lists the calls
  that changed something, in order, for when order is the requirement.
  Files in `__tests__/fakes/` are helpers, not tests.
- **The Db contract** (`dbContract.ts`, run by `db.contract.test.ts`) holds
  `memoryDb()` and the IndexedDB store (`db/index.web.ts` over
  fake-indexeddb, a fresh module per case, since it caches its connection)
  to the same cases. Every `Db` method needs a case (`FC7 every Db method has
  a contract case`). Since the moment table (MT11, decision 0123) the native
  store runs the same cases: `db/sqliteStore.ts` over Node's built-in SQLite
  through `__tests__/fakes/nodeSqlite.ts`, a small stand-in for the
  `expo-sqlite` calls it makes, one in-memory database per case. A case marked
  "(web store as it is)" pins each store's own answer (`store` is 'sqlite').
  `storage/momentMigration.test.ts` runs every SQLite migration in Node and the
  IndexedDB upgrade from a version-17 database built by the frozen schema
  `scripts/e2e/fixtures/web17.js`; the `upgrade` journey does the same in the
  browser.
- **Fixtures** live in `src/lib/__tests__/`:
  - `mvtFixture.ts`: a test-only vector-tile encoder, since the tile host is
    blocked from cloud sessions. No test imports it now (its user went with
    the ambient hints); use it when a test needs decoded tiles.
  - `recording/outAndBack.json`: the tabs e2e walk of Nov 2, 200 m out and
    straight back with a pause, as recorded (`still.test.ts`, `SNAP_RULES` 6);
    `recording/eastonSlow.json` and `landing/phillipsburg.json` are real
    traces and places beside the tests that read them.
  - Keep made-up traces well inside one z14 tile unless the test is about
    tile edges: at lon -71.4, lat 41.82 a tile edge is 50 m away, so the
    tests sit at lat 41.812.
  - Real OpenMapTiles data: tileserver-gl's `test_data.zip` GitHub release
    (a Zurich mbtiles) is reachable from cloud sessions.
- **Naming.** A test names what it proves, starting with the criterion it
  covers (`G4 the duration follows the fix interval, clamped`, or the id in
  parentheses: `... (R10)`). An audit finding's regression test is
  `<slice> audit N: ...` (`rides audit 3`, `tabs audit 1`, `gaps audit 2`),
  so `--test-name-pattern "<slice> audit"` runs one audit's regressions.

## 2. Typecheck and lint

```bash
npm run typecheck   # tsc --noEmit: about 37 s cold, 25 s warm
npm run lint        # expo lint (ESLint, eslint-config-expo): about 6 s
```

- Lint catches what TypeScript accepts (`import/namespace`: a wrong
  expo-location enum name once passed tsc) and the React Compiler rules.
- Lint also holds the import boundaries (`no-restricted-imports` in
  `eslint.config.js`, over `src/**` and `index.js`). Each message names the fix:
  - `Modal` from `react-native`: use `components/Modal` (react-native-web's
    leaks a portal per render under a hidden screen).
  - anything from `react-native-reanimated`: use React Native's `Animated`
    with `lib/motionTokens` and `lib/motion`.
  - `setAudioModeAsync` from `expo-audio`: use `setAudioMode` from
    `lib/audioMode`.
  - anything from `expo-haptics`: use `feedback(kind)` from `lib/motion`.
  The wrappers themselves (`components/Modal.tsx`, `lib/audioMode.native.ts`,
  `lib/haptics.ts`) are exempt.
- Lint holds the layers too: in core modules, the clock, randomness, timers
  and module-level `let`/`var`; in views (`src/app`, `src/components`, view
  hooks), imports of the `db`, `recorder`, `notifier` or `ports` (under
  `no-restricted-syntax`, its own rule). Known violations are
  counted per file and rule in `eslint-suppressions.json` (ESLint's bulk
  suppressions). After fixing some, `npx eslint src index.js
  --prune-suppressions`; a stale count fails lint. Never `--suppress-all`.

## 3. The e2e: a headless walk of the web build

```bash
npm run export:web && npm run e2e:web
```

- `npm run export:web` builds `dist/`: about 34 s cold, 8 s with Metro's cache
  warm. The e2e serves `dist/` as it is, so **re-export after every change**.
- **Never export with a symlinked `node_modules`** (a worktree pointing at the
  primary's): Metro bakes the link's absolute path into the asset URLs, the
  icon font and the map's assets 404, and journeys fail on the GPS and the map
  (fix ios-video, Nov 5). Give a worktree `cp -al <primary>/node_modules
  node_modules` (same lockfile) or `npm ci`.
- `scripts/e2e-web.js` is the entry: it builds the harness and runs one
  journey (`E2E_ONLY=<name>`, the file `scripts/e2e/journeys/<name>.js`) or
  the full flow (`scripts/e2e/journeys/full.js`). The harness
  (`scripts/e2e/harness.js`) serves `dist/` locally (unknown paths get
  `index.html`, like Pages' `404.html`), drives Playwright's full Chromium
  headless (`channel: 'chromium'`: the old headless shell denies
  notifications) and holds the helpers every journey shares (`freshPage`,
  `check`, `drawerTo`, `tabTo`, the GPS start, the tile routes); a journey
  destructures what it uses from the one object `run(h)` receives. Playwright
  is not in `package.json`; it comes from the environment.
- A journey file exports `{ name, covers, run }`: `name` equals its file name,
  `covers` the source globs it checks (what `check:affected` reads), `run(h)`
  the checks. The file is its registration: `scripts/e2e-scenarios.js` reads
  the folder. `full.js` exports `full: true` and no `covers`.
- What it fakes, in the harness only (the app has no simulation):
  - **GPS**: Playwright's `setGeolocation`, moved at 5 m/s with one fix a
    second; faster is dropped as a GPS jump.
  - **Tiles**: a fake z14 street grid near Fox Point, Providence, routed in
    place of `tiles.openfreemap.org`. The base map gets it as a GeoJSON style;
    the app's own tile reads (explore, landing) get it as real vector tiles
    through `scripts/mvt-encode.mjs`, decoded by the app's own decoder.
  - **Microphone**: Chromium's fake device. **Sound**: iOS's rule (none before
    a tap) is copied into a fresh page whose `HTMLMediaElement.prototype.play`
    refuses until a `pointerdown`.
- It also checks that nothing is requested beyond `localhost` and the tile host.

### Scenarios and switches

| `E2E_ONLY` | runs |
|---|---|
| (unset) | the full flow (`scripts/e2e/journeys/full.js`): every journey's `checks` once, in the order of the one story: `launch`, `walk`, `chronicle`, `notifications`, `atlas`, `memories`, `days`, `sensors`, the fresh-browser flows, then `tabs`, `gaps`, `ready`, `hidden`, `nudge`, `snap`, then `deletion`; about 15 minutes |
| `launch` | the launch (NV1-NV6, NV11, NV16, NT1, NT2): the old `/explore` path, stale replay and day links, each tab at its path with one live map, the manifest and the service worker; then in fresh browsers an address that is no page in light and dark appearance, one tab bar and Back leaving the app, a query and a hash, the page as served with its script blocked, the same address from inside the app and with a walk open read fast and held back (OG1-OG10, specs/own-ground); then in fresh browsers Walk here from Explore (NV12, NV15), a reload with a walk minimized (NV8) and Start with Explore and a destination (NV25) |
| `walk` | the first walk: the ready bar's settings (NR7, NV20-NV24, NT4, NV23), the hint and M7 banners, 300 m at 5 m/s with a note, a reminder, a captioned photo, a voice memo, a video, arrival, hold-to-stop, the leak and render budgets, and the replay with its stops and captions. Ends on the walk's card; the next four start there |
| `chronicle` | after the walk (runs `walk` first when alone): placing and places of interest (D1), the card's finds and low (E11, U13), naming, Chronicle's star and sheet (H1, H5, H6, H7, NV27), the map view across a replay and the tabs (NV3, NV4), the walks list (M6), muted playback, reduce motion (M2), the ready bar's spring (NR7, NR9) |
| `notifications` | after the walk: a reminder tapped with Chronicle in front, and from another tab (NV13); bulk placement behind a cover (H8) |
| `atlas` | after the walk: the place view's checklist (E10), the atlas grid and tiles (AT1-AT14), the area card drawer, a town page, landing's busy streets (AD) |
| `memories` | after the walk: Walk here from a star (N11), the walk back along the first route, the reminder firing once (R6, R9), memory pins and previews (MR3, MR4), a cold-open notice, a bus ride (R6). Ends on the ride walk's card |
| `deletion` | after `walk` and `memories`: clearing walks and moments (D1-D11), the GPS log from More, undo, what is left, later walks' new streets (D7) |
| `days` | Moments and days (M1-M17) in a browser of its own, nothing kept yet |
| `sensors` | motion from the phone's sensors (MO1, MO5, MO8) in a browser of its own |
| `tabs` | the Navigation & tabs audit's regression checks (`tabs audit N`, U1-U15) |
| `gaps` | a walk with two GPS gaps written into storage, then a reload: one gap fills by itself, one is offered faint (G5, G6, G9, G10, G12; `window.__project`, `data-runs`, `data-faint`) |
| `hidden` | the hidden-page notice: a 70 s gap with the page on screen raises none, one spent hidden does (decision 0072; fixes and `Date.now` jump by `__shift`, visibility faked by `__vis`) |
| `ready` | Navigate, ready (NR1-NR13): the ready walk screen at launch, the chevron back to the tab beneath, the bar pulled up, a destination line, a memo in the stack, Start in place (boxes unchanged), a moment before and a capture after, NR11's overlaps at 375×667 with every edge button up, the web note and a denied location (29 checks, about three minutes) |
| `nudge` | the pocket alert (PA2, PA3, PA5, PA6), in a touch context (`freshPage(..., { touch: true })`, so the switch is offered): `navigator.vibrate` recorded by an init script; an exploring walk gives one double-tap as the first "?" comes into range, Start gives none, a quiet walk none. The exploring walk goes first: a walk that starts where the last ended, by the memorial, finds it already named |
| `marks` | an exploring walk through an area read before draws the marks it passes (Nov 2 repro) |
| `outlines` | town outlines and borders (TO3, TO10, TO12, TB1, TB2): a fake divisions archive (z12 and z10) with Pawtucket's outline around the start and Central Falls beside it; the Explore title names Pawtucket, and Providence (the nearest point) when no outline holds you; the map's `data-borders` says Pawtucket tinted and Central Falls lined, on Explore and the town page. Elsewhere the archive holds no towns, so a 404 never counts as a console error |
| `grading` | atlas grading (AG3): a thin ring 6 km west (Quiet Hollow, one café) shows no kinds and no character line on its tile, and no kind rows on its card |
| `replay` | replay rhythm (RR6-RR16, RR19) and the replay's engine (RC1-RC4, RC7, RC9, RC10: a re-watch, one with reduce motion and the day read frame by frame with the app's counters on): a seeded walk with a captioned photo, a note, a memo, a 20-minute gap crossed by a hop and a 4-minute one too small to see (a stand), watched with no taps but the ones it checks; the camera and the breaks read frame by frame at 390 and 320 px (RC11, RC12, RC14, RC17-RC22), from the first beat to past the card, so the opening and the close are read too (RC23-RC26: `bookendsOf`, `lastViewOf`, the seeded walk's one passed place named on its last view; Skip pressed on the last view, RC27); what stays behind and a moment on screen from the same frames (RC28-RC30, RC34-RC36: `staysOf`; the stack as the one control, RC31, RC45); then its day, read the same way (RC23-RC26, RC46); then a third walk of eighteen photos that fills the stack past a 320 px phone's bound (RC30, `seedPhotoWalk`, with one place passed so its last view names it beside the stack); and the UI review's fixes (`replay-ceremony ui 1-3, 5-8`: a standing picture tapped open at both widths, a whisper's ground, the opening's two fades (`fadesOf`), a hop's white edge (`hopEdgeOf`), and, last, a card's map turned in code (`__turn`: the page is loaded again with the counters on; two fingers do not turn a replay's map) and watched again); and the owner's defaults (`replay-ceremony ui 10, 12-14`: the top row's words and boxes at both widths, the 320 px last view's one line under the walk, and a fourth walk north past two places, `seedNorthWalk`, whose whispers stand beside the line and come one at a time; ui 11's question is the `gaps` journey's, asked at 320 by 568 inside the card's sheet). Video sound is refused as iOS does, so the journey drops that one expected console error |
| `edit` | media editing (ME1-ME23): the editor opening by itself after a capture on the walk screen, Navigate and the bar, every tool on a photo and a video, what is stored, what the viewer shows, and what Download saves |
| `snap` | discrete navigation (DN1-DN13): four more neighborhoods around Fox Point and Cranston west of Providence (`serveSnap`); swipes by mouse drag select the area that way (`data-selected` on the area points), centre it under the title card (`window.__project`), scroll its tile into view, return on the opposite swipe; arrow keys and `+`; the wheel and the long press still work; a tap clears; a town's page swipes to Cranston and back; Navigate's map still pans; then the audit's checks (`discrete-navigation audit 1, 4-7, 10, 11`), audit 1 at 1200 px wide. `window.__unproject` (with `__perf`) gives the centre areas are framed at |
| `scenic` | scenic routes (SR1-SR14): India Point Park and a footway a block north of Transit Street (`scenicWorld`); the leanings' defaults, Route here with nothing scenic (the notice), the preview's two rows in words, the faint alternate (`data-alternates` on the map, with `__perf`), a row highlighted (`data-selected`), Cancel and Escape, Go on Through green and the leaning kept in meta `nav`, a reload resuming it with no preview; all three off, kept across a reload, Route here going direct. Other journeys reach a route through the harness's `routed`, which takes Direct when a preview shows |
| `journal` | the journal (JN1-JN18, JN20-JN24, decision 0155), in its own browser: an empty journal, then writing (stored from the first character, kept across a reload, one fix, an emptied entry not kept), a photo with a line and a voice note as one entry, @ a moment, sixty seeded entries (opens at the foot, older ones load above, the slip, a dateline to the Map, the contents and the threads, a response at the end, a refused microphone, the failed page), then a walk minimized under Memories and its replay |
| `reload` | a reload with a walk minimized keeps it reachable: the bar's ›, its Stop, the tabs |
| `shell` | the Home Screen app keeps its own files (KS1-KS6, KS9, KS11, decision 0283), in browsers of its own over a server the journey runs itself (two builds, each through `scripts/shell-list.js`, a request log, the line cut by refusing connections as well as `setOffline`): a first launch keeps the shell; a reload asks the server for none of it; offline, Memories, the stack, a note kept with its place and time, `wispr/return`, an open walk; a deploy runs the old build once and the new next; the return check; `preview/` and `?notice=`; a cleared cache; no host but its own. Chromium, not an iPhone |
| `walkability` | walkability (WK1-WK4, WK13, WK14, WK17, WK20-WK22): the switch on the Explore and Navigate maps, what it draws from Overture's tile, the fallback to Overpass, the band icons and their tooltips |
| `headsup` | the walkability heads-up (WH3, WH7-WH10, WH13): on a routed walk over fast roads, a quiet line says a stretch built around cars is ahead; nothing buzzes, nothing is pressable, End takes it away |
| `position` | where you are, now (YH1-YH7, G17): an init script hangs, refuses (the site blocked) and moves the GPS, shifts the clock, sends the page to the back (`visibilitychange`) and counts the browser's open watches; Explore after a drive leads with Cranston, the tab's focus and the app's return each read once, a pick kept within the town, Navigate's ready map on the return, no watch left open, a fix twenty minutes old said and muted, any fix aged out past thirty minutes with nothing read, refused: the notice each front until dismissed for the launch, no dot, no walk time; about three minutes |
| `quietend` | a walk left running (QE1-QE10, G16): a walk on the grid moved 20 hours back in storage (IndexedDB) and the page opened again 400 m away; the paused strip at 320 beside a day-long time, the walk screen's held Stop asks (Resume under it closes it, the camera one tap), End it: the card's own time, the end mark at the last corner, no dotted hop; a second walk asked on the bar's Stop over Chronicle, Keep it all, then its More's row and ask, the row gone after; Chronicle's rows; about four minutes |
| `qol` | quality of life QL1-QL28: Locate, the scale bar, the trace's end markers, the units segment, time left while navigating, the denied-location chip (a second context without the permission), a photo's pin thumbnail, editing a note from the replay, month headers, rename from a Chronicle row (29 checks, about a minute) |

`marks`, `outlines`, `grading`, `replay`, `edit`, `reload`, `walkability`, `headsup` and `qol` are not
part of the full flow: they run only by name.

Every journey has a `covers` list, so `check:affected` names the ones a change
touches. A journey that continues the story (`chronicle`, `notifications`,
`atlas`, `memories`, `deletion`) exports `checks(h)`, the block as the full
flow runs it, and `run(h)`, which runs its prerequisites first (`walk`, and
for `deletion` the `memories` checks) and, where the walk's card is not where
it begins, a short `arrive` to Chronicle that does nothing in the full flow.
The entry ends each named journey with the nothing-leaves-the-device and
no-console-errors checks (`h.nothingLeaves()`, `h.noConsoleErrors()`).

| variable | effect |
|---|---|
| `E2E_ONLY=<scenario>` | run one scenario alone, in a fresh browser context |
| `E2E_MILES=1` | keep the browser's en-US region, so distances default to miles; by default every context reports en-CA to the units default (QL13) |
| `E2E_SOFT=1` | a failed check prints `not ok - ...` and the run goes on; a throwing `step()` too. For seeing every failure on code from before a fix |
| `E2E_MOBILE=1` | fresh contexts get a touch screen (`isMobile`, `hasTouch`, 3x), so taps come as touches |
| `E2E_SHOTS=<dir>` | a screenshot of each screen along the way (`shot(pg, name)`) |
| `E2E_FAIL_SHOT=<file>` | the page at the failure, plus every other open page as `<file>-N.png` |
| `E2E_BASE=/chronicles` | serve and load the build under that sub-path (see below) |
| `E2E_FORCE=1` | run a journey that is already green on these inputs (see "The e2e's economy") |

Measured: `E2E_ONLY=qol npm run e2e:web` passed 19 checks in 32 s (the full
flow, several minutes, was not timed).

### The e2e's economy

A journey is minutes of browser, and the owner's rule (decision 0074) is that a change
runs the journeys `npm run check:affected` names and no more. The tooling holds a session
to it (`scripts/e2e/economy.js`; tests `arch/e2eEconomy.test.ts`):

- **A green cache** (`.e2e-green.json`, never committed). A journey that passes with
  `E2E_ONLY` records its inputs: its own file, the files it covers, the harness
  (`scripts/e2e/*`, the fixtures and encoders), the exported build (`dist/index.html`)
  and the flags (`E2E_MOBILE`, `E2E_MILES`, `E2E_BASE`, `E2E_SOFT`). The same inputs
  again print "already green" and exit 0; `E2E_FORCE=1` runs it anyway. A failed or
  `E2E_SOFT` run is never recorded, so a failure and its reruns always run.
- **The plan** (`npm run check:e2e`, and the end of `check:affected`; decision 0226): it names to run only the
  change's own journeys, one whose file changed or whose checks name a criterion id in the branch's commit
  subjects (`TC1-TC9`), and lists the rest it reaches as "Reached, not run"; `--reach` names them all. A source change
  that is only comments or types does not name a journey (the file is compared as
  TypeScript's transpile: comments and types gone, code, strings and JSX text kept; a file
  that does not parse is never taken for a comment); a journey whose own file changed is
  named; a journey that passed with its covered files as they are is listed apart as
  already green. `--since <sha>` compares with that commit, for the files changed since a
  slice's last green run or an audit's start.
- **Known flakes are labelled, never skipped.** `npm run e2e:baseline -- <journey>
  [--runs N]` runs the journey on a scratch worktree of `origin/main` and records a check
  that failed there in `scripts/e2e/flaky.json` (the commit, the date, how often). The
  runner prints "known flake" under that check's failure and the run **still fails**:
  nothing is skipped, quarantined or turned green. A journey that never failed on `main`
  records nothing, so its failure on a branch is the branch's until shown otherwise.
  A run that stops before its checks (a locator's timeout, a throw) counts as a failure named
  `stopped: <its first error line>`, never as a pass: stopped every run means `main` is broken
  there (resurface, Nov 18, read "passed 3/3" through three timeouts until it did).

- **Known red, and timing under load** (decision 0226): a clean full `e2e:all` pass writes `scripts/e2e/red.json`, the
  checks red on `main` per journey; `e2e:batch` labels a failure of one of them "red on main, not this change" and
  does not count it. A timing failure in a batch (a budget in ms, a long task) runs again alone, once, and a pass alone
  counts.
- **Side by side** (decision 0204): `npm run e2e:batch -- <journey> ...` runs the named journeys three at a time
  (`-j N` for another width) against the `dist/` already exported, each on a port of its own, one line per journey
  and the logs in a folder; the green cache holds as for one run (it is written whole, so runs side by side never
  lose each other's passes). Three journeys took the time of the slowest alone (87 s, Nov 18).
- **Trust the cache, verify once** (decision 0204): `E2E_FORCE=1` only for a reason you can name; after a merge, the
  journeys `check:affected -- --since <the last green commit>` names, never the whole set again; a journey an agent
  ran green on a commit is not run again on that commit by the session that asked for it.

The habit it replaces: sweeping the whole named set at every checkpoint, rerunning a flaky
check on the branch to see whether it flakes. Run each named journey once, at the end;
rerun the ones you edited or whose covered files changed since.

### How a run reads

- `check(ok, 'QL3: what it proves (values)')` prints `ok - ...` or throws
  `FAILED: ...`, ending the run with exit code 1. Id first, measured values
  in parentheses, so a failure says what it saw.
- `step(name, fn)` wraps checks that may throw; under `E2E_SOFT` it prints
  `not ok - <name>: <error's first line>` and goes on.
- A flow of its own uses `freshPage(label)` (own GPS, tile route, error
  capture); close it with `c.close()`.

### The sub-path build (GitHub Pages)

```bash
CHRONICLES_BASE_URL=/chronicles npm run export:web
E2E_BASE=/chronicles npm run e2e:web
```

`app.config.js` turns `CHRONICLES_BASE_URL` into `experiments.baseUrl`; the
harness 404s paths outside `E2E_BASE`, so an asset loaded from the root fails.
Re-export without the variable afterwards for the plain e2e.

### Traps

- `tiles.delayMs` slows only the network. Tiles the page read moments ago are kept in memory
  (`createTileBodies`, the last 16), so a check that a read waits must read tiles nothing has read since the
  page loaded: reload first, as gaps audit 4 does (fix gaps-done-wait).
- Run journeys one at a time. Two at once on one machine failed timing checks
  that pass alone (the first walk's video pin label, a walk started from the
  home saying it is recording; Nov 4 deploy).
- A pin's tap area is 48 px: a "what happened here" press goes 30 px beside
  it. A pin on a map with no `onPinPress` is labelled without ". Open".
- Web long presses wait 300 ms so a double-tap zoom isn't also a press. A
  click within 1 s of a long press is ignored as its end: wait 1.1 s
  (`waitForTimeout(1100)`) before tapping the map after one.
- Ionicons draw private-use glyphs that print as nothing. Compare through the
  font's glyph map: `glyph('pause')`, and `iconOf(text)` in messages.
- `shownCount(pg, sel)` skips elements under `[aria-hidden=true]` (the tabs
  behind the one in front). The walker puck is `aria-hidden` itself: count it
  directly. The scale bar is `aria-hidden` too.
- Reduced motion: `emulateMedia({ reducedMotion: 'reduce' })`. A mouse drag
  on a moving element reads as a tap: drag a moving sheet with CDP touch
  events (`Input.dispatchTouchEvent`). A mouse drag doesn't pan the home map.
- The area card's grip: a short mouse pull springs back fine, but a second
  mouse pull on it never returns (`page.mouse.move` waits forever on its
  first step; the page stops answering, Nov 4). The `atlas` journey pulls it
  the length of the screen with CDP touch events instead.
- `window.__perf = {}` (in `addInitScript`) turns on `perfCount`: renders,
  `setData`, camera moves, `fit`, and the puck's `data-at`. The busy window
  fails above 2.5 walk-screen renders a second. `window.__enters` and
  `window.__lifts` record motion entrances.
- Map facts are data attributes written straight to the DOM, never renders:
  `data-zoom`, `data-rides`, `data-ends`, `data-center`, `data-walker`,
  `data-runs`, `data-faint`; `data-ids` on memory pins.
- There is one `canvas.maplibregl-canvas` during a walk and after it (the home
  map is taken down while it isn't focused). A leak check counts `<body>`'s
  children and CDP listeners across the walk; a `Modal` from `react-native` is
  the usual cause.
- A Playwright double click on the recording bar never reaches it twice (the
  bar is gone after the first push), so that regression is a unit test.
- Each capture adds a replay stop: loop on Continue. Captions are checked
  through their aria-label after the photo's size loaded.
- A storage write that fails: CDP's `Storage.overrideQuotaForOrigin` is
  ignored for a Playwright context in this headless Chromium (a page session
  and a persistent context write on; a browser session answers "Internal
  error"; Nov 18). The `atlas` journey's `tend explore audit 32` step refuses
  the writes in the page instead: an init script, behind a `localStorage`
  flag, aborts the transaction of each put it names, as a full disk aborts it.

- `data-center` is the canvas's middle, not the middle of what you see: a
  screen that fits with uneven padding (Explore: 84 px under its title, 24 px
  at the bottom) frames the fix (top - bottom) / 2 px below it. Measure a
  framing in pixels against the padding (`qol QL10`), not in metres from
  `data-center`.
- A distance the app says holds a no-break space between its number and its
  unit (`formatDistance`, `formatRange`; tend map 21, Nov 18), so `/\d+ m/`
  never matches it. A check on one matches `[ \u00a0]`, not `\s` (which
  takes a line break too); an exact string says the `\u00a0` outright.
## 4. The long walk: `scripts/perf-walk.js`

```bash
npm run export:web && PERF_MIN=3 node scripts/perf-walk.js
```

A memory and CPU harness, not a pass/fail test. It walks a dense fake downtown
(streets every 80 m, 600 places) at 2.5 m/s with a photo every two minutes,
and prints a JSON line every 30 s: heap, nodes, listeners, markers, CPU,
layout and style time, `perfCount` rates. Look for a column that only grows.

- `PERF_MIN`: minutes walked (default 10).
- `PERF_SEED=<n>`: n fixes of history first, for a long walk.
- `PERF_PROFILE=<file>`: a CPU profile of the walking part, with the top
  functions printed (export with `--no-minify` for readable names).
- It serves `dist/` from the root only (no `CHRONICLES_BASE_URL` build). Its
  scan step clicks `[data-testid=scan]`, retired with scan, and is skipped.

### The replay's path beat: `scripts/perf-replay.js`

```bash
npm run export:web && node scripts/perf-replay.js
```

The owner's iPhone report of a stuttering replay (Nov 18, decision 0206; `docs/research/replay-frame-pipeline.md`). It
seeds the `replay` journey's walk (`scripts/e2e/replayWalk.js`: two photos, a video, a note, a 20-minute gap, a memo,
a 4-minute gap too small to see, one place passed without stopping),
lets the first replay reach its card, then watches it again once per CPU throttle (`PERF_RATES`, default `1,4,6`) and
reads the path beat, from its first frame (the opening's dive) to the card. Per throttle, over the beat and over its stretches (nothing
arriving or leaving, the walker moving): frames a second, how often the walker's place changed, React commits, renders
of the screen and the map component (`render:replay`, `render:map`), map data sent (`setData:*`) and messages to the
map's worker, the main thread's share in script, and how far the line's end was from the dot and the map's centre
from where its frame put the camera (`data-cam`), in px. It ends with one table. (The camera holds and re-frames since
replay ceremony RC12, so it is no longer at the dot; a build that says no `data-cam` is measured the old way, the
line's end and the dot from the map's centre.)

- `PERF_DSF` (default 1): the device scale at 390 x 844. Headless Chromium draws WebGL in software, so a phone's 3x
  canvas binds every build to software GL and the numbers say nothing; measure on the small canvas.
- `PERF_JSON=<file>` writes the numbers; `PERF_PROFILE=<file>` a CPU profile per throttle; `E2E_DIST=<dir>` serves
  another export, to compare two builds. (The engine's ceiling on frames a second is `REPLAY_ENGINE.frameMs`, a
  token: a build measures the one it was exported with.)
- A build that sends the line as data is read from the worker's messages (the end of the last `trace` the worker had
  answered); one that reveals it says where it ends (`data-reveal-end`, written only when measuring).
- **What it can't see:** as `perf-explore.js`: no WebKit, no real GPU, one fixture, and the map's worker is not
  throttled (CDP refuses it for a worker). Frames a second here are bound by software GL at every throttle; the
  counts (renders, sends, commits) and the px apart are what to compare. A phone's frame rate is the owner's look.
- The `replay` journey holds the counts (RC1-RC4, RC7, RC9, RC10): it reads the page's own frames with the app's
  counters on (`recordFrames`, `stretchOf` in `scripts/e2e/journeys/replay.js`). The camera (RC11, RC12, RC14) and the
  breaks (RC17-RC21; RC22 with reduce motion emulated) are read from the same frames (`cameraOf`, `breaksOf`): a
  re-watch at 390 and at 320 px, with `rc-*` pictures of each state under `E2E_SHOTS` (Pause stands the replay still
  for each; a whisper is caught by a watcher in the page, which presses Pause in the frame that first shows it). When measuring, the map also says how strongly it draws the trace (`data-trace-shown`) and a hop's
  edge (`data-hop-edge`); the walker's fade is its puck's own opacity.

### Explore in a dense city: `scripts/perf-explore.js`

```bash
npm run export:web && node scripts/perf-explore.js
```

The owner's Baltimore report (Nov 12). It builds a 3 km downtown on the e2e harness (a named street every 60 m cut
into blocks, alleys, 2,000 places, a town and eight neighborhoods), opens the town's page with the Busy layer on,
throttles the CPU (`PERF_RATE`, default 4), then times `PERF_SWITCHES` card taps to the next neighborhood and
`PERF_DRAGS` drags with Move map on. Each prints frame intervals (p50, p95, max, over 50 ms), long tasks, the
browser's script, layout and style time, the map's DOM markers and, per switch, the `perfCount` deltas
(`render:explore`, `setData:*`, `marker:*`: one per React root a marker rebuild mounts).

- `PERF_BUSY=0` leaves the Busy layer off (the control). `PERF_JSON=<file>` writes the numbers; `PERF_SHOT=<file>`
  the screen after the switches.
- `PERF_PROFILE=<file>` with `PERF_PROFILE_PHASE=switch|drag` profiles one phase. Export with `--no-minify
  --source-maps --output-dir <dir>` and pass `E2E_DIST=<dir>` to read the names.
- **What it can't see:** throttled Chromium scales the CPU only. It draws WebGL in software (the `(program)` share
  of a profile is mostly that) and doesn't model WebKit's compositing of DOM markers, so a drag that is smooth here
  can still stutter on an iPhone. Treat it as a gate for main-thread work, and confirm on the phone.

### Smooth switches: the `switches` journey

```bash
npm run export:web && E2E_ONLY=switches E2E_FORCE=1 npm run e2e:web
```

The owner's small-town report (Nov 13, decision 0166). The harness's `smallWorld` (Smallton, five neighborhoods 0.9-1.3
km out and Far Hollow 2.4 km west, each with a short shopping street) is served while it runs. On Smallton's page with
the Busy layer on it steps every neighborhood once at normal speed, then at 4x CPU (`E2E_SWITCH_RATE`) steps to the end
of the row and back, so every step back is a revisit. It reads the app's `perfCount`/`perfMark` through a Proxy on
`window.__perf` that stamps each with the page clock, so a switch's map sends, outline derivations and listings are
placed before, during or after its move (`mark:moved` to `mark:settled`).

- **SS9 is measured against the camera alone**: after each switch the camera goes back where the switch began and makes
  the same move with the app idle, started by a key (`window.__easeNext`, then F9). A move started from
  `page.evaluate` got almost no frames in headless Chromium, so it measured nothing.
- At 4x CPU the camera alone's long tasks vary from 0 to about 350 ms per round trip from run to run: compare medians,
  side by side, never a fixed sum.
- In this world only the town's own streets are named (each neighborhood is more than its ring from them), so SS10
  zooms on the town's card.

## 5. CI

`.github/workflows/pages.yml` runs on pushes to `main`: `npm ci`,
`check:docs`, typecheck, `npm test`, lint, the `/chronicles` export and the
deploy. **The e2e is not in CI** (it needs a browser and takes about 15
minutes): it is the agent's job before merging.

## 6. Before calling work done

```bash
npm run typecheck && npm run lint && npm test
npm run check:affected                                  # names the e2e journeys for what changed, and what nothing covers
npm run test:feature <feature>                          # the slice's feature, whole
npm run export:web && E2E_ONLY=<journey> npm run e2e:web   # the journeys chosen below, not every one it names
```

### Size the testing to the change (the owner's call, Nov 18, decision 0223)

Testing is sized by what a change can break, never by how many journeys `check:affected` names. The where-ive-been
slice (one button removed, one layer added) ran about an hour of journeys where 15 to 20 minutes proved it: its new
journey ran seven times for its own bugs, journeys ran for shell wiring a unit test already proved, a failure in a
journey it did not need got a three-run baseline on `main`, and the same seven journeys ran again after a merge for
the deploy.

**Size the change first, then pick.** Before any journey, write down the change's size, the journeys it implies and
their minutes (the table below). A set bigger than the size allows is a question for the owner, not a default.

| Size | What changed | Journeys |
|---|---|---|
| none | logic, rules, copy or wiring a unit test proves; docs; tests | none: `npm test` is the proof |
| small | one screen's control or look: a control added, removed, renamed or moved; a colour; a layer's row | the journey holding the change's own checks (new or edited), and each journey naming a removed or renamed test id, word or slot (`grep -ln "<testid>\|<words>" scripts/e2e/journeys/*.js`), once each |
| flow | wiring between screens, navigation, what a screen stores and reads back, the recorder | small's set, and the journeys holding checks on that wiring (rule 2 below) |
| build | Babel, Metro, `app.json` experiments | every main screen's journey once (below) |

The full flow only when the owner asks (0074). **`npm test` runs at every size, `none` included** (about 13 s; 0223's
addendum): sizing cuts journeys, never the unit suite, which CI fails a deploy on.

- **A removal is found by grep, not by the file map.** Removing a control breaks only the journeys that touch it: grep
  its test id, its words and its slot's name. `check:affected` lists every journey of every feature owning a file the
  change edits; for a removal most of that list holds nothing the change reaches.
- **Wiring a unit test covers adds no journey.** A shell function that now also calls another (Stop also builds a
  cache; a decision also drops one), proven by its shell test over `fakePorts()`, needs no journey, even when its file
  maps to one.
- **A new journey runs alone until it is green**, and its pictures are read before it joins a batch: its own bugs (a
  test id two elements share, a control a state hides, a fixture off the street grid) cost one journey's minutes each
  try, not a batch's.
- **A failure in a journey the size did not call for is not chased.** Drop the journey from the set: no rerun and no
  baseline. `npm run e2e:baseline` is for a failing journey the change needs.
- **A timing check that fails in a batch** (a cone, a glide, a count over seconds) is rerun alone once before
  anything else: three journeys on four cores slow the page.
- **After a merge from `main`, rerun only the journeys whose files or checks the merge changed** (`npm run
  check:affected -- --since <last green commit>`), and only those the size calls for. `main`'s own changes were
  checked on `main`.
- **The deploy's sub-path run** (`/deploy`): the change's own journey and `launch` (the base-URL smoke) against
  `/chronicles`. Journeys green on the root build at the same commit are not run again, unless the change touches
  base-URL or routing code (`app.config.js`, `experiments.baseUrl`, `public/`, `lib/walkNav`, a route's path).
- **A long journey runs once for a change.** A second run of one over five minutes is asked of the owner first.

Measured minutes (the cloud container, Nov 18; alone or three in a batch), for the estimate:

| Journey | Minutes |
|---|---|
| `qol` | 11 |
| `palette` | 6.5 |
| `walk` | 2 to 5 |
| `launch`, `ready`, `where` | 2 |
| `reload`, `layers`, `gaps` | about 1 |

### Choosing the journeys

`check:e2e` names the change's own journeys and lists the rest it *reaches* apart (decision 0226); `--reach` is
the whole list, not what a change must run. Size the change first (above), then choose from it (the owner's call, Nov 10, after the UI conformance audit ran
eight journeys for 27 minutes where three, about 12, proved every fix):

1. **Logic a unit test proves needs no journey.** A core or shell change with its own test (the Undo window,
   a reminder filter, a view rule like `viewerBars`) is done by `npm test`.
2. **Run a journey only for what a person sees or the wiring between screens**, and only one that holds a
   check for it: `grep -l "<criterion ids>\|<slice> audit" scripts/e2e/journeys/*.js`. A journey with no check
   on the change is a reach, not a must.
3. **Count the prerequisites.** `chronicle`, `memories` and `deletion` run `walk` first, and `deletion` runs
   the `memories` checks too: running `walk`, `chronicle`, `memories` and `deletion` by name walks four
   times. Run the one that contains the others. If the chosen set would replay more than the full flow
   (about 15 minutes, every journey once), ask the owner for the full flow instead.
4. **Run a new or edited check alone first**, in its own journey, before any batch: a wrong assumption in
   the check (an item that screen never offers) costs one journey, not a batch.
5. **After a fix, rerun only the journeys whose files or checks the fix touched.**
6. **The loop's lane** (`/tend` and the orchestrator's runs; decision 0181): before publishing, the
   journeys holding a new or changed check, plus `launch` as the smoke, and no other. The rest of the
   reached set waits for the weekly full pass, which a run makes when the run log
   (`.claude/skills/tend/runs.jsonl`) has no `"e2e":"full"` line in seven days
   (`node scripts/tend.js e2e-due` says which, from `main`'s log); CI runs no journey. The pass is
   `npm run e2e:all` (`scripts/e2e-all.js`, about 75 to 100 minutes): the export, the full flow, then
   each journey the full flow does not hold, by name, all with `E2E_SOFT=1`. It reads each run's `ok`
   and `not ok` lines by journey (the full flow prints `# journey: <name>` before each block; its
   list is `journeys` in `full.js`), not exit codes; reruns alone each journey with a failure; calls a
   check red when it fails in the pass and alone, flaky when it passes in the other run (a check the
   other run never reached stays red), compared without its measured values and matched against
   `flaky.json` the same way; and prints a summary and the run log's line, mode `e2e`
   (`npm run tend:log -- <range> '{"mode":"e2e","e2e":"full","deploy":"main","base":…,"journeys":…,"ok":…,"red":[{"journey":…,"check":…}],"flaky":[],"minutes":…}'`).
   It exits 1 while a check is red. `--only <a,b>` runs those journeys by name (`full` for the full
   flow), `--no-export` keeps `dist/`, `--out <dir>` keeps each run's output there. Each run's log
   ends with a status line (passed, red, timed out at the limit, stopped by a signal, or the exit),
   so a pass killed midway can be read; `--resume` with the same `--out` reads a journey whose log
   ends with its status line from the same build instead of running it again, so a pass runs in
   chunks, each under a background command's two hours. A red check is
   triaged as a finding; a pass made on its own writes only its log line and the records of what it
   found.

A change that reaches every screen through the build (`app.json` experiments, Babel or Metro config) maps to no
journey by its files: `check:affected` names only those that read it. Pick the journeys of every main screen by hand
(decision 0207's compiler ran twenty), still once each; the full flow only when the owner asks.

State in the report the change's size, which journeys ran and their minutes, which were reached and skipped, and why.

A slice that changes a screen adds or extends its own journey (`/e2e`); one
that changes no screen runs no e2e. The full flow (no `E2E_ONLY`, about 15
minutes) and `/audit` run only when the owner asks (decision 0074); the loop's
weekly full pass is that ask, made once (0181).

The Stop hook (`.claude/hooks/check-done.sh`) runs `check:docs` on any
change; with `.ts`/`.tsx` changed, the typecheck; and with TypeScript or a
script under `scripts/` changed, the layer check and the affected unit tests,
the tree-wide ones included (`node scripts/affected.js hook`, TG13): it blocks
the end of a turn on any of them. `check:docs` also fails when a new spec
shares a criterion prefix with another, or two decision records share a
number (`scripts/collisions.js`, TG14, TG15).

**A test from an old branch** (made before the feature folders) lands at the
root of `src/lib/__tests__/`, and `arch/features.test.ts` names it. Move it
with `npm run move-test <file> <feature>`: each relative path is resolved from
the old folder and written again from the new one (TG16).

## 7. What this proves, and what it doesn't

Native has never run on a device. The unit tests prove pure logic and the e2e
the web build in Chromium; neither runs `*.native.ts(x)`, SQLite migrations,
the background task or MapLibre RN. Say so in any report touching native code.

What only a phone can check is kept as the **device acceptance suite**,
`docs/NATIVE_UNVERIFIED.md` (specs/device-acceptance, DV1-DV7): one line per
test, `- [ ] **Do:** … **Expect:** … (IDS)`, under its area, with how to run it
first (a development build, a fresh install and an upgrade). A pass is ticked
with `— passed <Mon D>, <device> (<OS>)`; a failure stays open with what
happened. `npm run check:device [--area <words>]` lists what is open for a
phone run. `check:docs` holds the format and ties every `device:` entry in
`UNTESTED` to an item. Its section "The web e2e's stand-ins" names each fake
the journeys use for a phone (haptics, sensors, notifications, the screen
reader, the camera, ...) and the journey that uses it.

## Spec traceability

**Every live criterion has a status** (`scripts/criteria.js`, TG20-TG22), held by
`check:docs`, so the Stop hook and CI fail on a criterion with none of these:
named by a real test (a test's or step's name, or an e2e check's message;
never a todo), retired (`RETIRED`), untested on purpose with a kind and a
reason (`UNTESTED`: `device: ...` or `deferred: ...`), or in the legacy
baseline `scripts/criteria.baseline.json` (untested when the gate arrived; it
only shrinks, and a stale entry fails until removed). A spec a slice is
building is listed in `IN_PROGRESS` (branch, start date) and exempt for 7
days, then with a warning to day 10. `RETIRED`, `UNTESTED` and `IN_PROGRESS` are in `scripts/features.js`.

**Test-first shows in the history** (TG24, TG25): a slice commits its failing
tests as todos (`test('XX1: ...', { todo: 'test first' }, ...)`, or
`check.todo(ok, 'XX1: ...')` in a journey) before any code, then makes each
real with its code. `npm run check:test-first <slug>` reads the branch and
fails on a criterion whose todo did not come first. `/slice` runs it at done,
`/deploy` before it ships.


`npm run check:specs` (`scripts/check-specs.js`) lists the criterion ids in
`specs/*/spec.md` that no unit test or e2e file names. A prefix two specs
share (M, R, D) is looked for only in the folders of the features that list
each spec (`scripts/features.js`), so `R1` in `src/lib/__tests__/explore/recall.test.ts` counts
for v1-discovery and not for rides. Ids the app retired are declared in
`RETIRED` there, with who retired them, and listed apart from live ids. It is
a report by default (exit 0); `--feature <name>` reports one feature's specs,
`--strict` exits 1 on a live id with no test. A retired id counts as still
tested only where a test's name or an e2e check or step names it (TD1), never
a comment or an assertion message (not in CI or the hook: the
owner's call when the live list is empty). Run it at the end of a slice; a
criterion of the slice that shows up is missing its test.

## The docs check

`npm run check:docs` (`scripts/check-docs.js`, about 0.1 s) fails when:

- `AGENTS.md` passes 200 lines or 12,000 bytes. It loads into every session;
  bytes are the real cost, since long lines dodge a line count.
- A rule file passes 40,000 characters (Claude sees only its start), or a
  skill passes 500 lines.
- A `paths:` glob in `.claude/rules/*.md` matches no file, so that rule never
  loads.
- A path named in backticks in `AGENTS.md`, `README.md`, the rule files,
  skills, agents, or `docs/` (except `STATUS.md`, `decisions/` and research
  notes) doesn't exist. Short module names count: `lib/quietLines` resolves
  against `src/`, `src/lib/`, `src/components/` and `src/app/`.

It runs in CI before the export, so a failure blocks the Pages deploy, and in
the Stop hook, so an agent fixes it in the same turn. Each failure says what
to do.
