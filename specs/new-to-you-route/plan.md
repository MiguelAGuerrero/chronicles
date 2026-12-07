# Plan: a way that leans toward streets your walks haven't been down (NU1-NU10)

From G29, under `/tend inbox G29 yes`; the owner's yes and the three answers are in the spec's "Decisions"; the decision record is
0293 (written with the docs commit). Read by the steward, not held for the owner (slice `--from`). No mock-up: a fourth switch and a
fourth row of the kinds the settings and the preview already draw (decision 0259; the spec's "Mock-up").

## What it answers, and what it does not

E-navigation-5: a person who goes out to notice, choosing a way to a place near streets their own recorded walks have been down,
expects to be offered beside the direct way one that goes down streets those walks have not, said in words, never counted, and not
offered when their walks say nothing of the ground. After this, with a fourth switch on, Go here's preview offers a row "New to you".
It adds no loop with no destination, no count, no list of what is left, no stored cache, no time on a row, and no change for a person
who leaves the switch off.

**What the entry gets wrong** (the spec's first section has the table): the one read it names, `visitedSegmentIds()`, returns ids and
cannot hold criterion 3, which is by street name and by the replay's own key; the read that does is `streetKeysBefore(MAX)`, which
is not "narrow" (web: a whole-store read, 92 ms at 15k visited rows, 538 ms at 79k, 2.5 s at 300k; SQLite 15, 69, 222 ms on a desktop),
so it is bounded by a 5 s timeout and read only with the switch on. The entry's nine files are eight and `scripts/features.js`, not the
same eight: no `nav/types.ts`, no `useReady.tsx`/`StartSettings.tsx` (one shared component), but `walk.tsx` for the fit and
`RoutePreview.tsx` for the wrap. The entry named no read for criterion 4 (`listWalks`, `getPoints`).

## The base it lands on

`node scripts/tend.js base navigation walk-screen`, Dec 7:

- navigation is settling: nothing above low open (one unrated `[loop]` item; its latest sweep was not whole)
- lands on a rough base: walk-screen (a change since its sweep added a screen or a control, 6dd26ea)

A warning: the slice builds only NU1-NU10 and takes none of the areas' items on.

## The shape

1. **The leaning** (`nav/scenic.ts`, core). `Leaning` gains `'newToYou'`; `LEANINGS` gains it last (so Direct, then Green, Sights,
   Storefronts keep their order and a New to you row stands after them); `DEFAULT_LEANINGS` is the first three (the default for a
   person who never saved, NU1); `LEANING_WORDS.newToYou` = "New to you" / "Through streets your walks haven't been down"; `TITLES`
   gains "New to you"; the "up to three" sentence is the settings component's, "up to four" (NU1).
2. **The signal** (`nav/scenicSignals.ts`, core). `Signals` gains an optional `newToYou?: NewToYou`
   (`{ ground: 'none' | 'unread' | 'read'; streets: UnwalkedStreet[] }`, `UnwalkedStreet = { name: string; lines: LngLat[][] }`); absent
   means the switch was off or the read failed, and `bestFor` offers nothing. A pure `newToYouFrom(segments, walkedKeys, unread)`:
   `unread` gives `ground: 'unread'` and no street; with no corridor piece's `streetKey` in `walkedKeys`, `'none'`; otherwise `'read'` and
   the corridor's named (`isNamedStreet`) pieces whose key is not walked, grouped by name, minus every piece within 20 m of the open walk's
   own trace (`openTrace`: a walk has no visited rows until Stop; the steward's 1). `NewToYou` also carries the walked named lines
   (`walked: LngLat[][]`). `Probe` gains `unwalked(p)`, a grid of both sets (as the storefronts' probe is) answering the unwalked name
   within `NEW_TO_YOU.probeM` (5 m) **only when no walked named line lies within the same 5 m** (a bridge over an unwalked street, a
   service road beside a walked boulevard, a crossing: counted as walked, the steward's 5), built only for `'read'`. The
   constants (`NEW_TO_YOU`: `probeM` 5, `runM` 50, `unreadCap` 8, `readMs` 5000) live beside it; `SCENIC.minGainM` (100) is the floor.
3. **The search** (`nav/scenic.ts`). `bestFor` takes the `green` branch's shape for `newToYou`: an edge's appeal is 1 when its midpoint is
   within 5 m of an unwalked named line, the score is the metres of the path so appealing, the best of the three strengths within the
   detour wins if it gains `SCENIC.minGainM` on Direct **and** `passesOf` names at least one street (NU2), so a row never claims what it
   cannot name; `scenicRouteSource` (SR10) and `routeOptions` (the merge, NU6: a New to you way that is 80% another leaning's is that
   row's second leaning only if the other's path also names an unwalked street) get the same rule. `passesOf` gains `unwalked: string[]`
   (named streets run 50 m or more, in the order passed); `passesLine` says "down X and Y, not on your walks"; `Passes.unwalked` is
   optional so no existing literal changes. A pure `newToYouNotice(leanings, signals, options)` gives "No walks of yours near here"
   (`ground: 'none'`) only when New to you is the only leaning on and only Direct came back; `'read'`, `'unread'` and anything else
   give null (the hook falls to today's "No scenic way nearby", NU5). **"No new streets on the way" is not built** (the steward's 2: false
   when Direct itself goes down unwalked streets or the unwalked lie beyond the detour).
4. **The read** (`nav/scenicRead/shell.ts`, shell). `read(from, to, shouldStop, opts?: { newToYou?: boolean; openTrace?: LngLat[] })` (`openTrace`: the open walk's points `goTo` already holds): when asked, beside the
   tiles' `Promise.all`, one `readWalked`: `db.listWalks()`; the stopped walks with `snapped_build == null`; none: not unread; at most
   `unreadCap` of them, each `db.getPoints`, unread when any fix is in `corridorBounds(from, to)` (more than the cap: unread without
   reading); then `db.streetKeysBefore(Number.MAX_SAFE_INTEGER)`. All of it raced against `NEW_TO_YOU.readMs` and any failure or timeout is
   `signals.newToYou = { ground: 'unread', streets: [] }` (no row, nothing called new), never a failed read of the corridor. Without
   the option nothing is read and `signals.newToYou` is absent: the switch off costs nothing (NU3b, NU10).
5. **The hook** (`nav/useNavigation.ts`, view). `goTo` passes `{ newToYou: leanings.includes('newToYou'), openTrace }` (the leanings of the
   destination on a reload, else the setting: SR11; so a reload of a way chosen as New to you reads once, whatever the setting now is); after `routeOptions`, `newToYouNotice` is shown instead of "No scenic way nearby"
   when it answers; nothing else changes. A Walk me back (`kind: 'start'`) never reaches `scenicRead` (SR12: `scenicPlan` refuses it
   first; asserted).
6. **The switch** (`components/RouteLeaningSettings.tsx`): the glyph `footsteps-outline` for `newToYou`, the sub line "up to four";
   `routeLeanings/shell.ts`: the store starts at `DEFAULT_LEANINGS`, an unset or unreadable value and a value with nothing known in it
   read as `DEFAULT_LEANINGS`, an empty list stays all off, a saved list is read as saved (NU1). `_layout.tsx`'s comment ("until they
   load, all three are on") is still true and untouched.
7. **The row** (`components/RoutePreview.tsx`): a row whose leanings include `newToYou` draws its title and its line with no line limit;
   every other row keeps `numberOfLines` 1 and 2 as today (NU8, NU10). It reports the card's height with `onLayout` (`onHeight`).
   **The fit** (`app/walk.tsx`): for a preview with a New to you row, `fitPadding.bottom` is `previewFitBottom(...)` (a pure function in
   `scenic.ts`): `cardAt.bottom + max(300, measured card height + 8)`, **clamped** so top plus bottom padding never exceed the canvas
   and the map keeps at least 160 px above the card where the card leaves room; the fit key carries the height's step, so the map
   frames the routes above the taller card (the camera re-fits a second time after the preview appears: said in the pictures'
   notes); any other preview keeps `cardAt.bottom + 300` and its key exactly (NU10). At 320 x 568 with five rows the floor cannot hold
   (card about 400 px, `cardAt.bottom` about 120): a recorded limit (NU8), the card's scroll ceiling filed for the owner, not built.

### Defaults taken that make something quieter, named so the owner can overrule them

- The switch is off until turned on (the owner's call, so not a default of the build's); the row never leads (Direct first and
  highlighted, SR2); no count and no "all"/"most"/"first" anywhere it draws.
- The notices say what is true, and only when New to you is the only leaning on; with other leanings on a person sees today's words.
- "More than eight unsnapped walks: no row" and "a read that takes over 5 s: no row" are quiet by design: nothing is called new that
  the record does not support. A person cannot tell from the screen why the row is absent (the notice for an unread walk is the
  generic "No scenic way nearby", true).

### Against precedent

No adjacent app leans toward ground the walker has not been down (Apple Maps' Options avoid hills, stairs, busy roads; its Visited
Places and Google Timeline read one's own past; Fog of World's percentage explored is the counter-example). Ours departs because the
persona's job is to notice, and the way is only a preference beside Direct; the departure is the entry's and the owner's yes.

## Where the owner will look for it first

The switch: the walk settings' Scenic routes, beside Green, Sights and Storefronts (the ready bar's settings and the walk's drawer).
The row: Go here's preview, as the others. A person who never turns the switch on sees nothing new (NU10).

## For every screen it changes, one line per action (goal-to-control matrix, `docs/research/ui-references.md`, section 2)

- "Let a way lean toward streets I haven't walked": a switch (the matrix's setting row), once, in the settings the person already opens
  for the other three, as they do. Apple Maps' Options are a list of switches too.
- "Choose among ways to a place": a row and its Go (the matrix's choose-one row), as the other leanings; the row's tap highlights its
  route, as today.

## Data

None: no truth, no cache, no migration, no derivation rule, no host, no dependency, no native module (the map's route draw is today's).
IndexedDB `VERSION` and `MIGRATIONS` unchanged.

## Tests per criterion

Unit, test first (todos in their own commit), each seen failing with its wiring reverted:

- `src/lib/__tests__/navigation/newToYou.test.ts` (new; the steward's amendments in): NU3 `a street the open walk has been down is not offered as new`; NU3 `the keys snapWalk writes are the keys the row reads` (`snapWalk` on a fake collector, then `newToYouFrom` on the same tiles; it replaces a property that was true by construction); NU2 `a walked bridge over an unwalked street counts none of it`; NU5 `newToYouNotice: Direct itself down unwalked streets never says "No new streets on the way"` and `a walk near the way that credited nothing in it`; NU6 `rowWords: the merged line cannot read its closing clause as covering the whole line`; NU8 `previewFitBottom: five rows at 390 x 844 leave 160 px of map above the card, and the padding never exceeds the canvas at 320 x 568`. NU2 (a ladder with one walked street: a way down an unwalked named street is
  offered with its name; unnamed pieces never count; a walked street crossing unwalked ones counts none; Direct already unwalked: no row
  unless it gains 100 m; the words carry no digit, "%", "most", "all", "first", "never walked"), NU3 (`newToYouFrom` against
  `streetKeysBefore` on the in-memory db: a street whose other piece a walk was on is walked; the keys, not a property by construction), NU5 (`newToYouNotice` for none/read/unread, only New to you on,
  the words), NU6 (a way equal to Green's is one row naming both, "Through green, new to you"; unnamed Green's path: two rows), NU7
  (`scenicRouteSource` keeps the leaning, direct when none gains; `scenicPlan` refuses a Walk me back), NU10 (a differential over
  `routeOptions`, `rowWords`, `passesLine` and `scenicRouteSource` with `Signals` with and without `newToYou` and `leanings` without the
  fourth: the same rows, the same words, the same routes on a seeded set of ladders).
- `routeLeanings.test.ts`: NU1 (a person who never saved: the three; a list saved before the fourth: the three, not four; `[...,
  'newToYou']` kept; `[]` all off; unreadable: the three; the store's first value, before load, is the three).
- `scenicRead.test.ts`: NU4 `after clearSnappedBuilds, nine unsnapped walks far from the way give unread` (documents the cap); NU3b (off: no `listWalks`, `getPoints` or `streetKeysBefore` call; on: one `streetKeysBefore`, one `listWalks`;
  a read that never answers gives `unread` after the timeout, injected short), NU4 (an unsnapped stopped walk with a fix in the corridor:
  `unread`; far from it: `read`; nine unsnapped: `unread` with no `getPoints`; an open walk is skipped), NU3 (the keys come from every walk).
- `goHere.test.ts`: NU3b `a reload of a New to you way reads once, a fresh Go here with the switch off reads none`; NU5 and NU7 (the
  hook's own source with fakes: only New to you on and only Direct back: the notice by ground; the setting's leanings reach
  `scenicRead.read`; a destination's saved leanings reach it on a reload; a Walk me back never calls it).
- Journey `scenic` (existing; covers the files; one new scene `scenicWorld.newToYou`): SR1's check changes to four switches, the
  fourth off; NU1 (the fourth is off on a fresh page and after a reload, on once switched, kept); NU2 and E-navigation-5's check
  (Direct's street asserted first, then a recorded walk along it seeded through IndexedDB with its visited rows; the switch on; Go here
  across the block offers Direct and "New to you": a distance, a named street not on the recorded walk, "not on your walks", no digit
  count, no "%", no minutes; and with no recorded walk near the way: Direct alone and "No walks of yours near here"). **E-navigation-5's
  check is one `check(` carrying both halves**: `scenic NU2: a recorded walk along one street, Go here offers New to you down a street
  not on that walk, in words with no count or minutes, and with no recorded walk near the way none is offered (`; NU3 (a street the open
  walk has just been down is not offered); NU4 (after a rules change, `clearSnappedBuilds`, with nine walks the row is absent); NU6 and
  NU8 (the rows at 390 and 320, with the longest street name, the spoken label, each target 44 pt, the highlighted route in view above the
  card; the five-row card is **not** a scene of the world, which cannot hold five real rows: its height at 390 x 844 and 320 x 568 is
  measured by cloning a row twice in the page after a preview shows, and the clamp is asserted by the pure unit above; the report says
  what is visible at 320 x 568); NU10 (with the switch off the preview is as it was: `route-row-*` and the SR2-SR4 checks as before).
  `check:vision` (NU9) is its own gate.

Pictures: the settings with four switches at 390 and 320; the preview with the New to you row at 390 and 320 (and the five-row card's measure at 320 x 568); with the
longest street name.

## The testing's size

Flow (navigation; the preview, what a Go here reads): the `scenic` journey (about 7 minutes, with its new scene), once, and `launch`
once as the smoke (`docs/TESTING.md`, "Size the testing to the change"). The other journeys `check:affected` names for these files
(`drive` for navigation; `walk`, `tabs` for `walk.tsx` and the settings) are not rerun for wiring the unit tests prove; `walk.tsx`'s
change is one prop's value that differs only for a preview with a New to you row, which the `scenic` journey draws. The weekly full pass
is a run of its own. Unit suite: `npm test` whole.

## Cost (`.claude/rules/performance.md`)

- **The read, the one the entry says is measured first** (the spec's table): once per Go here with the switch on; `streetKeysBefore`
  over every walk's visited rows, n = visited rows (a year of daily walks, 100k; a heavy library, 300k): SQLite 15-222 ms on a desktop,
  IndexedDB 92 ms to 2.5 s; beside the corridor's tile read (seconds), inside the cancellable "Finding a route", capped at 5 s. Not
  measured on a device: a NATIVE_UNVERIFIED item (`**Do:** … **Expect:** …`).
- **`listWalks` / `getPoints`:** `listWalks` is the walk rows (hundreds, 0.2-0.5 ms); `getPoints` only for an unsnapped stopped walk,
  at most eight (a walk's points: 1k-30k), usually none.
- **The search:** one more leaning is three more A* runs per Go here (the existing three leanings cost about 1.1 s over a 5.4 km corridor
  of 32,000 pieces in Node, `specs/scenic-routes/spec.md`, SR15); the unwalked grid is built over the unwalked named pieces only. Measured
  in Node on a 30,000-piece grid at the build (`scripts/` is not touched: a unit-test timing guard is not added, the number goes in the
  report); on a phone, device only (NATIVE_UNVERIFIED).
- **Per frame / per fix:** nothing. The card's `onLayout` runs once per preview.

## Native paths that will not run on a device

The route search and the read run on the phone's JS and SQLite as for the other leanings; never run on a device
(`docs/NATIVE_UNVERIFIED.md`: the read's cost at a real library; the switch and the row at the largest text size, which the web cannot
picture; a 320 pt-wide phone's wrap).

## Deferred, and why

The loop with no destination (the owner's call); anything the steward's plan review adds that a person could see or do is filed, not built.

## The size tripwire

`npm run book:files -- HEAD --max-src 8` counts `scripts/features.js` as a source file: eight source files and `features.js` is nine, one
over the default 8 and inside the brief's "stop at plan time if your count passes 10".

## The steward's plan review (Dec 7): triage

The review (aligned if amended; no Never line broken; three high, three medium, six low; none of the three tripwires holds) accepted
the read (`streetKeysBefore`) and the file list. Each finding, as the orchestrator ruled:

- 1 (high) accepted: the open walk's own trace within 20 m is dropped (NU3). 2 (high) accepted, narrower than the steward's words: no
  invented words; "No new streets on the way" is not built, a walk near with nothing gaining the floor gets today's "No scenic way
  nearby" (NU5); the better words are filed. 3 (high) accepted as a recorded limit: the padding is clamped, a floor of 160 px at
  390 x 844 with five rows is asserted by a pure unit, 320 x 568 with five rows is a recorded limit and the card's scroll ceiling a
  filed entry for the owner (decision 0252).
- 4 (medium) accepted: the cap stays, written into NU4 and decision 0293; background re-reading is filed for the owner. 5 (medium)
  accepted: a walked named line within 5 m makes the sample walked. 6 (medium) accepted: one `check(` with both halves; the snap-keys
  test; the line is met for a person who switched the switch on, said in the log and the report.
- 8-12 (low) accepted: NU3b and NU10 read "unless a way chosen as New to you is in use"; the precedent hedged, the counter-examples and
  0222 in the spec; Direct's street asserted in the journey; the merged line's test, two near-identical rows filed `[loop]` low; the
  timed-out `getAll` filed; the measure scripts named at their scratchpad path in the spec. 7 (low) filed with the suggested words.
- Silent 1-4 go to the owner at the close, through the filed entries and the report; the build does not wait on them.
