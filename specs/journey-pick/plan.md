<!-- Plan for specs/journey-pick (JP1-JP30), written 2026-11-28 against origin/main 6debdf88. For the owner's review before any code. The steward
     has NOT been run on it: the parent runs it and sends the findings back for triage (see "The steward's findings"). -->

# Pick your own journey: the plan

## What this builds, in one paragraph

With a destination named, a **Towns** view lists every town in the band along the straight line (the gazetteer's points, no read of any
town), one control takes a town along, and the taken towns plan a journey called **Your way** through the same `planJourneys` the proposals
use. A band-width step, a small layer on the map (plain dots and a faint strip) and "Start from this" on a proposal finish it. The state is
the page's own; nothing is stored. No kind, theme or preset is added.

## Read first, and the order against other work

- Rules and records: `.claude/rules/outing.md` (the one machine, "From the audit", "From the second audit": a new piece of per-journey state
  goes in `fresh()`; no `passed`/`reached` field; a line never promises what the page does not keep), `.claude/rules/roads.md`, `map.md`,
  decisions 0209-0213, 0215-0218, 0274, specs `outing-journey` (OJ), `road-engine` (RE), `drive-in-the-outing` (DO).
- **G18** (decision 0274, "A far outing starts with the drive: Plan an outing offers Start alone") rewrites `startChoice`, `later` and
  OJ28's wording in `useJourney.ts` and `OutingPage.tsx`, the files this slice edits most. Build this slice's pure core first; build its
  hook and page changes after G18 lands, or rebase on it.
- **shop-facets (SHF)** replaces the chips with facets and changes `chips.ts`, `wants.ts`, `leanings.ts`. This slice reads `CHIPS` and
  `chipWord` through their current shape only (`Want` and its `match`), so it survives that change; it names no chip.
- A fuller per-town card and presets are other slices; the row here is the seam they will reuse (an opened row shows the town line).

## Files to touch

| File | Layer | What |
|---|---|---|
| `src/lib/outing/areas.ts` | core | `townsAlong(towns, from, to, walked, widthM)`: every town in the band, `{ name, at, alongM, isNew }`, in line order, `distinct` by `sameM`, none behind or beyond; `bandWidthM(lenM, step)` and `BAND_STEPS(units)`; `areasToward` becomes `spread(townsAlong(...))` (the existing even spread to `readMax`) so JP2 holds by construction; `withoutAreas` stays. |
| `src/lib/outing/journeyPick.ts` (new) | core | `takenAreas(rows, taken, destKey)`: the taken towns plus the destination's, in line order (no pick: none); `yoursLeaning(picked)`: the one `{ id: 'yours', name: 'Your way', chips: ids }`; `passingChapter(area)`: `{ area, outing: { stops: [], path: [area.at], lengthM: 0, loop: false } }`; `offersOf(cands, chips)`: the chips (all of them) the town's candidates match, in `CHIPS` order, for the row's line. Holds no word of a kind: chips are handed in. |
| `src/lib/outing/journeys.ts` | core | `planJourneys` gains `keep?: ReadonlySet<string>` (area keys): a kept area whose `planChapter` is null becomes a `passingChapter`, in order (JP14). Nothing else changes; the file still names no kind. |
| `src/lib/outing/journeyPlan.ts` | core | `journeyPlan(j)`: a chapter with no stops carries `stops: [area.at]` (as `placePlan` does), so `isJourneyPlan` (which needs a stop) is unchanged and JP22 needs no schema change. |
| `src/lib/outing/journeyWords.ts` | core | The words: `TOWNS_VIEW_LABEL`, `JOURNEYS_VIEW_LABEL`, `TAKE_LABEL` ("Take this town along"), `YOURS_NAME` ("Your way"), `PASSING_LINE` ("Just passing."), `START_FROM_LABEL` ("Start from this"), `BAND_LINE` ("How wide to look"), `bandLabel(m, units)`, `noTownLine(dest)`, `offersLine(words)` (reuses `townLine`), `LOOKING_LINE`, `youAreHere`-style destination row line. `LEAVE_OUT_LABEL` is reused. |
| `src/lib/outing/map.ts` | core | `OutingMap` gains `towns: { at: LngLat; taken: boolean; dest: boolean }[]` and `band: LngLat[][] | null` (a polygon of the band's width); still no field for a name, kind or count (QC24). |
| `src/lib/outing/useJourney.ts` | view | State: `taken: ReadonlySet<string>` (area keys), `bandStep`, `opened rows`; `along` rows from `townsAlong`; `readQueue` (reads on a row's open or take, sequential, stopped on change) replacing the "read every area" effect's input for rows the proposals did not ask for; `yours` journey from `outingService.journeys` with `keep`; `take`/`leave` (with Undo, JP12), `startFrom(journey)` (JP16), `setBand` (which `fresh()`es and clears `taken`, like `setReach`). `fresh()` clears the new state (the rule in `outing.md`). |
| `src/lib/outing/readQueue.ts` (new) | core | Pure: which area to read next given the areas wanted, the reads held and the ones in progress; stops what is no longer wanted (JP9). `useJourney`'s effect calls it. |
| `src/components/outing/OutingPage.tsx` | view | The "Journeys \| Towns" switch (only with a destination, JP29) and the Your way card first in the row (JP13). |
| `src/components/outing/TownsOnTheWay.tsx` (new) | view | The list: a row per town, its disclosure, its take/leave control, the band step segment, the empty and failed states. Uses the sheet's existing styles and the reach segment's pattern (`outing-reach`). |
| `src/components/map/WalkMap.tsx`, `.web.tsx`, `.native.tsx`, `types.ts` | view | A small plain layer for the towns' dots and the band strip, drawn as the outing's faint link already is (`link`, OJ51). Native: MapLibre RN. |
| `scripts/features.js` | map | `journey-pick` added to the `outing` feature's `specs`; an `IN_PROGRESS` entry. |
| `.claude/rules/outing.md`, `docs/PRODUCT.md`, `docs/NATIVE_UNVERIFIED.md`, `docs/DEFERRED.md` | docs | At build: the rule's new lines (taken is page memory; a kept area is a passing chapter; the list reads nothing), the product text, the native items, the deferred ones, through `npm run records` for the three record documents. |
| `docs/decisions/0277-*` | record | Written when the owner approves this plan: the owner's answers to D1-D9, the new row for 0213's table. Listed in VISION.md's Precedents only if the owner wants (the page is at its size budget). |

No other module changes. `service.ts`, `plan.ts`, `candidates.ts`, `pick.ts`, `swap.ts` and the road engine are used as they are.

## Data

- **No new truth, no cache, no migration, no IndexedDB version, no meta key.** The picks, the band step and the open row are the page's
  memory (JP18, OJ34). `outing_journey` (meta) holds the same shape as today; a passing chapter is `stops: [its point]`.
- `SNAP_RULES`, `STREET_CODE`, `LANDING_CODE` and `ATLAS_CODE` do not move: nothing derived changes.
- The gazetteer is read as today (`towns()` in `useJourney.ts`, only when a destination or a reach asks).

## Tests per criterion

Each is a todo first, named by its id, committed alone before any code (`/slice` step 5). Files are in `src/lib/__tests__/outing/` unless
said; the feature folder is `outing` (`scripts/features.js`).

| Criterion | Test file and name | What it proves |
|---|---|---|
| JP1 | `along.test.ts` "JP1: every town in the band, none behind or beyond, the destination last, no cap" | 40 towns in a band all returned; one behind and one beyond left out; a town with nothing of the chips still listed |
| JP2 | `along.test.ts` "JP2: areasToward is the list spread to its bound, unchanged at the default width" | the old fixtures' `areasToward` result byte-equal before and after; with eight or fewer towns equal to the list |
| JP3 | `along.test.ts` "JP3: in line order, never by what a town holds, new or name; same inputs, same rows; two within 2 km one row" | permuting the towns and the chips leaves the order |
| JP4 | `pickWords.test.ts` "JP4: a row's words" | name, "away" distance, "New to you." and nothing else; the banned-word and digit grep over the line functions |
| JP5 | `along.test.ts` "JP5: the width steps in km and miles; the first is today's rule; a wider step adds towns, never removes" ; `pickState.test.ts` "JP5: a new width starts the look again" | `bandWidthM`, `BAND_STEPS`; the reducer clears `taken` |
| JP6 | `pickState.test.ts` "JP6: the list is built from the towns alone" (a fake `OutingDeps` whose `read` throws) | the rows exist with no read |
| JP7 | `along.test.ts` "JP7: no town gives the destination alone"; journey check for one, many, the failed read and no position | pure empty case; screen states |
| JP8 | `journeyPick.test.ts` "JP8: offersOf names the chips a town's candidates match, in chip order, no counts" | with shop and attraction candidates; none gives an empty list |
| JP9 | `readQueue.test.ts` "JP9: one at a time; opened or taken only; stopped when the wanted changes" | queue order, no row read unasked, cancellation; the view's wiring in the `journey` journey |
| JP10 | `journeyPick.test.ts` "JP10: a row's line names no place and holds no banned word; an unfound place is never named" | over candidates with `unfound` and named shops |
| JP11 | `journeyPick.test.ts` "JP11: no row carries a seen, done or remaining field" (a type-level and key-set check on the row) | the row's shape |
| JP12 | `pickState.test.ts` "JP12: take, leave, undo; the destination is always in" | the reducer; the control's label/state/spoken name in the journey |
| JP13 | `journeyPick.test.ts` "JP13: Your way is first, over the taken towns and the destination's, in line order, by planJourneys" ; "JP13: none taken, no such journey" | one planner (a spy shows `planJourneys` called, no other) |
| JP14 | `journeyPick.test.ts` "JP14: a taken town with nothing of the chips is a passing chapter with its point alone" ; `journeyPlan.test.ts` "JP14: a passing chapter is a plan chapter with one stop, and `isJourneyPlan` takes it" | the plan shape unchanged |
| JP15 | `journeyPick.test.ts` "JP15: taking a town never reorders the others; no optimise word" | order stable under take order |
| JP16 | `pickState.test.ts` "JP16: start from this takes the proposal's towns, not where you stand, and leaves the proposal alone" | |
| JP17 | `journeyPick.test.ts` "JP17: swap works in Your way; another like this is not offered for it" | `another()` guards |
| JP18 | `pickState.test.ts` "JP18: nothing stored; a new destination, width or close drops the picks; chips keep them"; a grep test that `journeyPick.ts` and the state call no `setMeta` | |
| JP19 | `map.test.ts` "JP19: towns and band, no label, kind or count field" | `OutingMap`'s key set; the band polygon's width; journey check for the layer |
| JP20 | `pickState.test.ts` "JP20: a dot opens its row and takes nothing"; journey check | |
| JP21 | `map.test.ts` "JP21: the frame holds you, the taken towns and the destination, never the whole list" | `outingFrameBounds` |
| JP22 | `journeyPlan.test.ts` "JP22: Your way's plan holds towns in order with their points and stops, and nothing of which were taken" | `journeyPlan(yours)` equals a plan with the same chapters |
| JP23 | `pickState.test.ts` "JP23: Your way's road is asked by its points once the page is not reading" | the asks list |
| JP24 | `pickWords.test.ts` "JP24: no count, ordinal, tick or progress in any line the slice adds" | grep over the words module |
| JP25 | `pickTheme.test.ts` "JP25: no theme word in the slice's files" | a grep over `areas.ts`, `journeyPick.ts`, `readQueue.ts`, `journeyWords.ts`'s new lines, `TownsOnTheWay.tsx`, the hook (the core's existing grep, QC37, extended to them) |
| JP26 | `pickState.test.ts` "JP26: no host, nothing before the page opens" | `fakePorts`-style deps count zero reads on open |
| JP27 | journey check (`journey`): "JP27: with a session recording, the Towns view stays left of the capture stack at 320 px" | screenshot-free layout check as OJ39's |
| JP28 | `pickWords.test.ts` "JP28: every new line passes the banned-word grep; a control's spoken name carries the town and its state" | |
| JP29 | journey check: "JP29: the switch only with a destination; switching keeps the picks" | |
| JP30 | the existing `outing` unit tests and the `outing`, `journey` and `startfar` journeys unchanged and green; a journey check "JP30: with no destination the page has no new control" | |

Orchestration of the reads (JP9) is split on purpose: the queue's decisions are pure (`readQueue.ts`), the effect that runs them stays
in the hook and is exercised by the journey, as the existing "read each area once" effect is. A shell test over `fakePorts()` is not
needed: the slice adds no write and no port.

The journeys the slice's files reach (`npm run check:affected` names them): `outing`, `journey`, `startfar`. New checks go in `journey`
(`scripts/e2e/journeys/`), which already seeds a gazetteer and a destination; a long way with several towns is its fixture to extend. Run
each named journey once at the end, as `docs/TESTING.md` says.

## Screens: one line per action (goal, how often, control, matrix row)

Matrix rows are `docs/research/ui-references.md` section 2.

| User goal | How often, in what situation | Control | Matrix row and precedent |
|---|---|---|---|
| See the towns on the way | Once per plan, with a destination named | A two-way switch under the chips, "Journeys \| Towns" | #13 (switch between two to five related views of the same content; nouns); the page's own reach segment (`outing-reach`) |
| Take a town along, or leave it out | Several times per plan, divided attention is not assumed (planning, not walking) | A labelled toggle on the row with a glyph, a word and `aria-pressed`; the label flips "Take this town along" / "Leave this town out" | #14 (a toggle effective at once; never colour alone); the chips' own `aria-pressed` pattern; no swipe-only gesture (#25) |
| Undo a take or a leave | Right after it | The page's existing Undo and Dismiss line (`outing-undo`), kept until used or dismissed | #10 and #7 |
| See what a town holds | Per town while browsing, occasionally | The row opens in place (a disclosure with `expanded`), as a stop's slot does | #11; precedent `outing-slot-open` |
| Widen or narrow where I look | Rarely, once or twice per plan | "How wide to look", a segment of three steps named by distance | #13 and #15 (fewer than seven: a segment is the page's own choice for the reach, reused for consistency) |
| Start a journey of my own from a proposal | Occasionally | "Start from this", a secondary button beside Back and "Another like this" in an opened journey | a button beside its peers (0259: no mock-up for a lone button, but this one sits in a new flow; the drawing shows it); #3 is the matrix's rare-action row, and the page has no More menu |
| Find a town's row from the map | Occasionally | A tap on its dot, the same action as the row's (no gesture-only path) | #25's "the same action reachable without the gesture" |
| See the map without the sheet | As today | "Show the map" (`outing-peek`), unchanged | existing |

A control the matrix says to avoid: none is used. Points for the ux-reviewer: the take control's resemblance to a checkbox in a list
(the vision's "tick" worry); the "Journeys \| Towns" switch's place beside the chips and the pinned footer at 320 px; a long list inside
the sheet with the footer pinned.

## Mock-up

Needed, not drawn, not approved (decision 0259; spec "Mock-up"). The drawing is the owner's to approve before any UI test or code; the
pure core (areas, journeyPick, journeys' `keep`, readQueue, words, map's fields) has no surface and can be built test-first without it.

## Build order

1. Tests first, as todos, committed alone (all JP ids; the journey checks as `check.todo`).
2. Core, each behind its test: `townsAlong` and `areasToward` (JP1-JP3, JP5), `journeyPick` and `keep` (JP13-JP15), `journeyPlan`
   (JP14, JP22), `readQueue` (JP9), words (JP4, JP24, JP28), `map` (JP19, JP21).
3. After the owner approves the drawing, and after G18: `useJourney` (JP6, JP12, JP16-JP18, JP20, JP23), `TownsOnTheWay`,
   `OutingPage`, the map layer.
4. `npm run check:affected`, typecheck, lint, `npm test`, the three journeys once.
5. The UI review (decision 0145): the journey's pictures at 390 and 320 px, the `ux-reviewer`, each accepted finding behind a `journey-pick ui N` test.
6. Docs through `npm run records`; `/docs-gc`; take `journey-pick` out of `IN_PROGRESS`.

## Deferred, and why

- A mark per kind and the town outlines on the page's map: owed since 0211; the map component on two platforms is its own slice (D8).
- Reordering by hand: against 0213's "the order is the lie of the land" unless the owner overrules (D5).
- Presets, the fuller town card, pins, chips as facets: each its own slice, each in the owner's queue.
- A journey kept between visits: OJ34.
- Reading every town of a long band at once: changes OJ37's bound (D4).
- Towns by border: a tile read along the whole line (D2).

## Native paths that will not run on a device

Never run on a phone, each to be a `docs/NATIVE_UNVERIFIED.md` item at build (`npm run records -- native item add`): the towns and band layer
on MapLibre RN; a long list of rows scrolling inside the sheet with the footer pinned; a tap on a dot reaching its row on a phone's touch
targets; the sheet's "Journeys | Towns" switch under a large text size. A criterion only a phone can check goes in `UNTESTED` as
`device: <why>` (JP20 on native is the likeliest).

## Risks

- **A long list.** A 300 km way can list many towns; the list is rows of two lines and reads nothing, so cost is rendering, which the
  sheet's existing virtualization (a plain `ScrollView` today) may not cover: check on a 60-town fixture; a `FlatList` only if it measures.
- **"Every town" leans on the gazetteer.** Its coverage and what it counts as a town (hamlets, neighborhoods) decide what a row is; the
  slice does not change it. The first build step checks a real way with the bundled gazetteer and reports what it lists.
- **An opened row reads a town**, so an opened row that fails says so alone and retries alone (JP9); the proposals' reads are unchanged.
- **Passing chapters and the session's bar.** `stepPlan` treats a chapter by `nearM` over its point and stops; a passing chapter's one stop
  is its point, so the bar behaves; a unit test on a plan with passing chapters pins it (JP22).
- **Your way is a fourth card.** OJ17 says at most three journeys; Your way is the person's own, not a proposal, and OJ17 is reworded to
  say so (a criterion amended in the owner's doc at build).

## Amended

- OJ17 ("At most three journeys are offered"): Your way is offered in addition, when towns are taken (JP13).
- OJ20's "No sentence says how many as a digit" and OJ26 ("Leave this town out" removes a town and replans the rest): unchanged; JP12 reuses
  the label and makes leaving the inverse of taking.
- Decision 0213's table gains a row (the spec's "How adjacent apps do it").

## The steward's findings

Not run. This plan was written by a fork that cannot spawn the steward; the parent runs it on `spec.md` and this file and sends the
findings for triage here. Points for it: the dots as "pins that are not moments" (0274); the take control as a checklist; the Towns view as a
list that tells a person what each town still holds (0237), kinds only; any row a person could read as brighter for holding more; whether
"Your way" invites a comparison with the proposals.
