<!-- Plan for specs/journey-pick (JP1-JP41), written 2026-11-28 against origin/main 6debdf88; revised the same day after the steward's read
     (S1-S14, triaged below) and the owner's rulings of Nov 28 (0230 does not govern the outing; the recommended defaults for the rest).
     The pure core is being built; the screen waits for an approved drawing (0259). -->

# Pick your own journey: the plan

## What this builds, in one paragraph

With a destination named (and a town besides the destination's in the band), a **Towns** view lists every town in the band along the
straight line as plain lines (the gazetteer's points, no read of any town). Opening a line reads that town and says what it holds; the
opened line has one control, to take the town along. The taken towns plan **Your way** through the same `planJourneys` the proposals use,
shown in the Towns view's footer with Start, never among the proposals. A band-width step and a small layer on the map (one plain dot per
town while Towns is the view, a faint band, the faint line through the taken towns) finish it. The state is the page's own; nothing is
stored. No kind, theme or preset is added.

## Read first, and the order against other work

- Rules and records: `.claude/rules/outing.md` (the one machine, "From the audit", "From the second audit": a new piece of per-journey state
  goes in `fresh()` unless it is the person's, like `left`; no `passed`/`reached` field; a line never promises what the page does not
  keep), `.claude/rules/roads.md`, `map.md`, `layers.md`, decisions 0209-0213, 0215-0218, 0230, 0237, 0274, specs `outing-journey` (OJ),
  `road-engine` (RE), `drive-in-the-outing` (DO), `places-layer` (PL).
- **G18** (decision 0274, "A far outing starts with the drive: Plan an outing offers Start alone") rewrites `startChoice`, `later` and
  OJ28's wording in `useJourney.ts` and `OutingPage.tsx`, the files this slice edits most. Build the pure core first; build the hook and
  page parts after G18 lands, or rebase on it.
- **shop-facets (SHF)** replaces the chips with facets and changes `chips.ts`, `wants.ts`, `leanings.ts`. This slice reads `CHIPS`,
  `chipWord` through their current shape only (`Want` and its `match`), and names no chip.
- A fuller per-town card and presets are other slices; the opened row is the seam they will reuse.

## The steward's findings, triaged (the steward ran on `d4c778a6`; its findings are data, each weighed against the code)

| # | Finding | Triage | Where it went (the steward's suffix ids are JP34-JP41: 1b, 4b, 12b, 13b, 13c, 14b, 14c, 19b) |
|---|---|---|---|
| S1 | Every town's kinds is a screen of what waits (0237, 0230) | **Accepted at first, then ruled on by the owner (Nov 28): 0230 does not govern the outing.** The steward's gate on Explore's Places layer is dropped; an opened row says the kinds a town's map read shows, found or not, in OJ23's words, with no place name, count or quantity word. Verified before the ruling: the outing's read takes unfound attractions by the kinds switched on, not by Places (`sources.ts`, `app.ts`), as a chapter line already does. | JP8, JP11, JP33; D10 (decided) |
| S2 | "Take this town along" on every row is a checklist | **Accepted with one change.** Closed rows are plain lines, the control lives in the opened row, no tick, glyph or fill, "in" said in words and by the map line (JP36). Rejected in part: a *fixed* screen-reader label. A visible label that differs from the spoken name fails WCAG 2.5.3, so the label flips with the action and no pressed state is also announced (the steward's real complaint, a double signal). The mock-up and the ux-reviewer decide the look. | JP4, JP12, JP36 |
| S3 | A field of dots is a layer of selectable points (0121, 0274) | **Accepted.** One shape, size and ink, unmarked at rest, only while Towns is the view, `OutingMap.towns` carries positions only, "in" is the faint line through. The owner rules only for the other shape (D11). | JP19, JP41, D8, D11 |
| S4 | A passing chapter of one point is a waypoint, and the bar would lead to a centroid | **Accepted**, verified: `walk()` routes to a chapter's last stop (`useJourneyBar.ts`), and a chapter of `stops: [area.at]` is a point with nothing there (`placePlan`'s precedent is a named destination the person chose on Explore). A taken town with nothing is **not a chapter** (OJ44 holds): not in the plan, the bar skips it, the line and the road pass through it. Dropped: the `journeyPlan.ts` change. The owner rules waypoints only if they want the other shape (D6, D11). | JP14, JP39, D6, D11 |
| S5 | "Just passing." may say what a town lacks and be false | **Accepted.** "Just passing." is gone. "No stop is planned here." is said only after a finished read with at least one chip on and none matching (JP40). OJ44 needs no rewrite. | JP14, JP40, JP9 |
| S6 | Your way first in the row is a rank; "Start from this" seeds the owner's journey with a machine's | **Accepted.** Your way is the Towns view's own (summary and Start in its footer), appears once the person has tapped a town, is never in the proposals' row; "Start from this" is withdrawn (JP16, D7). | JP13, JP37, JP16, D1, D7 |
| S7 | The OJ17 amendment lives only in the plan | **Accepted in effect, moot as a premise.** With S6, OJ17 and OJ18 stand as written; JP38 says so, so there is no owner-doc edit to list. | JP38, "Amended" below |
| S8 | "New to you." on every row is a coverage map, `been()` is a heuristic, and the trace must be read | **Accepted in part.** "New to you." moves to the opened row only (JP35). Rejected as stated: no trace is read for it. `been()` is fed by `walkedTowns()`, which reads derived outlines (`outlines.townsOf`), once, beside the gazetteer, today, whatever the chips are; OJ47's trace read is for visited shops and attractions and is not touched. JP6 now says what is read. The heuristic is existing OJ50 machinery and is not changed here. | JP4, JP35, JP6 |
| S9 | JP1 "every town" against JP3's 2 km merge | **Accepted.** | JP34 |
| S10 | Undo after take/leave contradicts "leaving it out is its undo" | **Accepted.** No Undo in the Towns view. | JP12 |
| S11 | (a) a long list is announced with a count; (b) an unread and an empty row look alike; (c) reach and width both exist | **Accepted all three, (c) verified** (`OutingPage.tsx`: the reach shows only with no destination). (a) is a ux-reviewer point and JP32; (b) is "Looking." in JP9; (c) is JP31. | JP9, JP31, JP32 |
| S12 | (a) a dead one-row view; (b) the pruned plan; (c) `fresh()` vs picks; (d) Places off | **(a), (b), (d) accepted.** **(c) rejected as stated:** `fresh()` clears `ui`, `salts`, `swaps` and Undo, not `left`; `left` is cleared in `setDest` and `setReach` only (`useJourney.ts`), so a chip change already keeps left-out towns. `taken` follows `left`; the plan notes that `fresh()` must not clear it, so nobody copies it blindly. | JP29, JP18, JP33, D9, D12 |
| S13 | The mock-up blocks only the surface | **Accepted.** The pure core is buildable behind its tests now; `journeyWords.ts`' new labels and `OutingMap.towns` wait for the drawing. The drawing is asked to show a closed row with no control, a 60-row list and the dots with Towns on and off. | "Build order", spec "Mock-up" |
| S14 | JP25's grep matches "run" and reaches existing leaning names | **Accepted, with a correction.** Whole words in string literals of the files this slice adds or changes, "run" not on the list. The leaning names are in `leanings.ts`, not `journeyWords.ts`; whether they are a theme in code is the owner's call, recommended no (D13). | JP25, D13 |

## Files to touch

| File | Layer | What |
|---|---|---|
| `src/lib/outing/areas.ts` | core | `townsAlong(towns, from, to, walked, widthM)`: every town in the band, `{ name, at, alongM, isNew }`, in line order, `distinct` by `sameM` (JP34), none behind or beyond; `bandWidthM(lenM, step)` and `BAND_STEPS(units)`; `areasToward` becomes `spread(townsAlong(...))` (the existing even spread to `readMax`) so JP2 holds by construction. |
| `src/lib/outing/journeyPick.ts` (new) | core | `takenAreas(rows, taken, destKey)`: the taken towns plus the destination's, in line order; `yoursLeaning(picked)`: the one `{ id: 'yours', name, chips: ids }`; `offersOf(cands, chips)`: the chips the town's candidates match, in the chips' order, found or not (D10); the closed row, the opened row, `planYours`, `wayPoints`, `toggleTaken`, `picksAfter`, `townsOffered`, `noStopHere`. Holds no word of a kind and no screen copy: the name of Your way is handed in. |
| `src/lib/outing/journeys.ts` | core | `planJourneys` gains `keep?: ReadonlySet<string>` (area keys). A kept area whose `planChapter` is null is not a chapter (OJ44) and is returned on the journey as `through: Area[]`, in order, so the line and the road can pass through it. Nothing else changes; the file still names no kind. |
| `src/lib/outing/journeyPlan.ts` | core | **Unchanged** (S4: no passing chapter exists). |
| `src/lib/outing/readQueue.ts` (new) | core | Pure: which area to read next given the areas wanted, the reads held and the ones in progress; stops what is no longer wanted (JP9). |
| `src/lib/outing/journeyWords.ts` | core | The words, **after the drawing is approved** (S13): the switch's labels, the take/leave labels, `YOURS_NAME`, "Your way goes through here.", "No stop is planned here.", "Looking.", `BAND_LINE`, `bandLabel`, `noTownLine`, the footer's one-liners. `LEAVE_OUT_LABEL` and `townLine` are reused. |
| `src/lib/outing/map.ts` | core | **After the drawing:** `OutingMap` gains `towns: LngLat[]` (positions only, JP41) and `band: LngLat[][] \| null`; still no field for a name, kind, count or state (QC24). `link` passes through the taken towns, chapters or `through`. |
| `src/lib/outing/useJourney.ts` | view | State: `taken: ReadonlySet<string>` (area keys; cleared in `setDest` and `setBand`, not in `fresh()`, as `left`), `bandStep`, `view: 'journeys' \| 'towns'`, the opened row; `along` rows from `townsAlong`; `readQueue` driving reads for opened or taken rows beside the proposals' reads; `yours` from `outingService.journeys` with `keep`, selected as `journey` while the view is Towns (so `start()`, the road asks and the footer use it), `take`/`leave`. `roadPoints` takes the journey's chapters and `through` in line order. |
| `src/components/outing/OutingPage.tsx` | view | The "Journeys \| Towns" switch (JP29), the Towns footer. |
| `src/components/outing/TownsOnTheWay.tsx` (new) | view | The list: plain closed rows, the opened row, the one control, the band step segment, the states. The sheet's existing styles and the reach segment's pattern (`outing-reach`). |
| `src/components/map/WalkMap.tsx`, `.web.tsx`, `.native.tsx`, `types.ts` | view | A small layer for the dots and the band, beside the outing's faint link (`link`, OJ51); shown only while Towns is the view. Native: MapLibre RN. |
| `scripts/features.js` | map | `journey-pick` in the `outing` feature's `specs` and in `IN_PROGRESS` (done). |
| `.claude/rules/outing.md`, `docs/PRODUCT.md`, `docs/NATIVE_UNVERIFIED.md`, `docs/DEFERRED.md` | docs | At build: the rule's new lines (taken is page memory and `fresh()` leaves it; a kept town with nothing is `through`, never a chapter; the list reads nothing; attraction kinds follow Places), the product text, the native items, the deferred ones, through `npm run records`. |
| `docs/decisions/<next number>-*` | record | Written when the owner approves this plan: the answers to D1-D13 and the new row for 0213's table. Numbered at the time with `npm run book:next-decision -- --check <NNNN> <file>` after a fetch and rebase (0277 is taken on main). |

No other module changes. `service.ts`, `plan.ts`, `candidates.ts`, `pick.ts`, `swap.ts` and the road engine are used as they are.

## Data

- **No new truth, no cache, no migration, no IndexedDB version, no meta key.** The picks, the band step, the view and the open row are the
  page's memory (JP18, OJ34). `outing_journey` (meta) holds exactly today's shape: `journeyPlan` is unchanged.
- `SNAP_RULES`, `STREET_CODE`, `LANDING_CODE` and `ATLAS_CODE` do not move: nothing derived changes.
- The gazetteer and `walkedTowns()` are read as today (only when a destination or a reach asks).

## Tests per criterion

Each is a todo first, named by its id, committed alone before any code (`/slice` step 5). Files are in `src/lib/__tests__/outing/`; the
feature folder is `outing`. JP16 is withdrawn (RETIRED): no test. The tooling reads an id as a prefix and digits, so the steward's suffix ids
are JP34-JP41 (JP8 is dropped by the ruling on 0230).

**Built now (the pure core, no screen, no screen copy):**

| Criterion | Test file and name | What it proves |
|---|---|---|
| JP1 | `along.test.ts` "JP1: every town in the band, none behind or beyond, the destination last, no cap" | forty towns all returned; one behind and one beyond left out; a town with nothing of the chips still listed |
| JP34 | `along.test.ts` "JP34: two towns within 2 km are one row, the nearer along the line, whatever either holds" | permuting chips and `isNew` leaves the pair's row |
| JP2 | `along.test.ts` "JP2: areasToward is the list spread to its bound, unchanged at the default width" | the old result byte-equal; with eight or fewer towns equal to the list |
| JP3 | `along.test.ts` "JP3: in line order, never by what a town holds, new or name" | permuting the towns and the chips leaves the order |
| JP5 (maths) | `along.test.ts` "JP5: the steps in km and miles; the first is today's rule; wider adds towns, never removes" | `bandWidthM`, `bandSteps` |
| JP7 (core) | `along.test.ts` "JP7: no town but the destination's gives the destination alone" | |
| JP4, JP35 (rows) | `journeyPick.test.ts` "JP4: a closed row is its name, its place and a straight-line distance, nothing else" ; "JP35: new to you only on an opened row, and only with recorded outings" | the rows' key sets |
| JP8 | `journeyPick.test.ts` "JP8: offersOf names the chips a town's candidates match, found or not, in chip order, no counts" | |
| JP10 | `journeyPick.test.ts` "JP10: a row's line names no place and holds no banned word" | with `townLine` over `chipWord` |
| JP11 | `journeyPick.test.ts` "JP11: no row carries a seen, done or remaining field" | the key sets |
| JP9 (queue) | `readQueue.test.ts` "JP9: one at a time; the proposals', then taken, then opened; stopped when the wanted changes" | |
| JP12 (core) | `journeyPick.test.ts` "JP12: toggling takes and leaves; the destination is always in" | |
| JP13 | `journeyPick.test.ts` "JP13: Your way over the taken towns and the destination's, in line order, by planJourneys; none taken, none" | a spy shows no other planner |
| JP14 | `journeyPick.test.ts` "JP14: a kept town with nothing of the chips is not a chapter and is `through`, in order" | |
| JP15 | `journeyPick.test.ts` "JP15: taking a town never reorders the others" | |
| JP18 (core) | `journeyPick.test.ts` "JP18: picks drop with a new destination, reach or width, and stay through chips and chains" | `picksAfter` |
| JP22 | `journeyPick.test.ts` "JP22: Your way's plan holds its chapters in order with their points and stops, nothing of which were taken" | |
| JP23 (core) | `journeyPick.test.ts` "JP23: the road's points are you, every taken town in line order, chapter or not, then the destination" | `wayPoints` |
| JP29 (core) | `journeyPick.test.ts` "JP29: the Towns view is offered only with a town besides the destination's" | `townsOffered` |
| JP38 | `journeyPick.test.ts` "JP38: with no keep, the journeys are exactly what OJ17 and OJ18 say" | the existing OJ17/OJ18 tests stay green too |
| JP39 (plan) | `journeyPick.test.ts` "JP39: the plan carries the chapters alone, never a town gone through" | |
| JP40 (core) | `journeyPick.test.ts` "JP40: no stop is planned here only after a finished read with a chip on and none matching" | `noStopHere` |
| JP24 (core), JP25 | `pickTheme.test.ts` "JP24: no count, ordinal, tick or progress word in the slice's string literals" ; "JP25: no theme word in the slice's string literals" | whole words, "run" excluded; `wants.ts`, `chips.ts`, `leanings.ts` out of reach |
| JP30 (core) | `journeyPick.test.ts` "JP30: without keep, planJourneys gives what it gave" | |

A criterion marked (core), (maths), (rows), (plan), (queue) is only partly tested by the above: its screen half is a todo in `pickScreen.test.ts`
(named by the same id) and stays untested until the screen is built, so the tooling counts it as untested.

**Waits for the approved drawing (todo in `pickScreen.test.ts` until then, each with its reason):**

JP4, JP35 (a closed row has no control; "New to you." on the opened row), JP5 (placement, not remembered), JP6 (the list builds with no read of a
town and no trace: the hook), JP7 (the screen's states), JP9 (the effect, "Looking.", the failed row), JP12 (the one control in the opened row, no
Undo), JP36 (no tick, glyph or fill; the label is the spoken name), JP13 (the footer's summary and Start), JP37 (never in the swipe row), JP39 (the
bar says nothing), JP40 (the words), JP17 (swap and no "Another like this" in Your way), JP18 (the hook's state), JP19, JP41, JP20, JP21 (the map),
JP23 (the hook's asks), JP24 (the page), JP26, JP27, JP28, JP29 (the switch), JP30 (the journeys unchanged), JP31, JP32, JP33.

New journey checks go in `journey` (`scripts/e2e/journeys/`) when the screen is built. The journeys `npm run check:affected` names are
`outing`, `journey`, `startfar`, each run once at the end. No e2e runs for the core: it changes no screen.

## Screens: one line per action (goal, how often, control, matrix row)

Matrix rows are `docs/research/ui-references.md` section 2. Rewritten for candidate B as built and the reviews of 2026-12-01 (it still
described the switch).

| User goal | How often, in what situation | Control | Matrix row and precedent |
|---|---|---|---|
| See the towns on the way | Once per plan, with a destination named and a town besides it in the band | One row, "Towns on the way", in the pinned footer directly under the journey card at 390 px (in the scroll under the chips below 360 px), opening the view over the sheet | #11 (a row that opens a related view, pushed with Back); `outing-see` as the page's precedent for a pinned opener; "found before quiet" (0167) |
| Go back | Each visit | Back in the view's bar, 48 px target with a hit slop | #23; the opened journey's own bar |
| See what a town holds | Per town, while browsing | The plain row opens in place; its state is `aria-expanded` | #11; `outing-slot-open` |
| Take a town along, or leave it out | A few times per plan; planning, not walking | One 48 px button in the opened row; its visible label is its spoken name with the town and flips with the action; no pressed state | #14's rule against colour-only state; WCAG 2.5.3; the action-label pattern (Mute/Unmute); not a switch or checkbox on every row (it would put a tick on each) |
| Widen or narrow where I look | Rarely | "How wide to look", three 48 px steps named by distance, in the Towns view, the step being how far off the line a town may lie each side | #13 and #15; the reach's own segment |
| Try a failed read again | Rarely | "Try again" in the opened row of that town, and in the footer for a failed taken town | #21 (an inline failure with its remedy) |
| Plan my own and begin | Once per plan | Your way's summary and Start in the view's footer; no Start until every taken town and the destination are read | #22 (one primary action, one per screen) |
| Find a town's row from the map | Occasionally | A press on a dot (only where dots are separate): the same action as opening the row | #25's "the same action reachable without the gesture" |
| See the map without the sheet | As today | "Show the map", unchanged | existing |

Withdrawn: Undo for take and leave (S10) and "Start from this" (S6). A control the matrix says to avoid: none. Rejected, with the reason
in the spec's Record: C2 (the owner chose C1), a monotone "away", the vision opinion on a long list (the narrowest width is its only
shortener; no counts), and editing the approved drawing's stack order or caption.

## Mock-up

Needed, not drawn, not approved (decision 0259; spec "Mock-up"). The owner approves a drawing before any UI test or code, before the new
screen copy and before `OutingMap.towns`. The pure core without words or surface can be built test-first now: `areas.ts` (`townsAlong`,
`areasToward`), `journeyPick.ts`, `journeys.ts`' `keep` and `through`, `readQueue.ts`. `chips.ts` is not touched (the Places gate is gone, D10).

## Build order

1. Tests first, as todos, committed alone (all JP ids; the journey checks as `check.todo`).
2. The pure core with no words and no surface: JP1-JP3, JP34, JP5 (the maths), JP8, JP8 (core half), JP9 (the queue), JP11, JP13 (the
   planning), JP14, JP15, JP17.
3. After the owner approves the drawing: the words (`journeyWords.ts`), `map.ts`, then, after G18, `useJourney`, `TownsOnTheWay`,
   `OutingPage`, the map layer (JP4, JP35, JP6, JP12, JP36, JP37, JP39, JP40, JP18-JP24, JP29, JP31-JP33).
4. `npm run check:affected`, typecheck, lint, `npm test`, the three journeys once.
5. The UI review (decision 0145): the journey's pictures at 390 and 320 px, the `ux-reviewer`, each accepted finding behind a
   `journey-pick ui N` test.
6. Docs through `npm run records`; `/docs-gc`; take `journey-pick` out of `IN_PROGRESS`.

## Deferred, and why

- A mark per kind and the town outlines on the page's map: owed since 0211; the map component on two platforms is its own slice (D8).
- Reordering by hand: against 0213's "the order is the lie of the land" unless the owner overrules (D5).
- "Start from this" (S6, D7); a taken town as a plan stop of one point (S4, D6, D11).
- Presets, the fuller town card, pins, chips as facets: each its own slice, each in the owner's queue.
- A journey kept between visits: OJ34. Reading every town of a long band at once: changes OJ37's bound (D4). Towns by border (D2).

## Native paths that will not run on a device

Never run on a phone, each to be a `docs/NATIVE_UNVERIFIED.md` item at build (`npm run records -- native item add`): the dot field and band on
MapLibre RN; a long list of rows scrolling inside the sheet with the footer pinned; a tap on a dot reaching its row on a phone's touch
targets; the sheet's "Journeys | Towns" switch at a large text size; a screen reader on the Towns list (JP32). A criterion only a phone
can check goes in `UNTESTED` as `device: <why>` (JP20 and JP32 on native are the likeliest).

## Risks

- **A long list.** A 300 km way can list many towns; rows are plain lines and read nothing, so the cost is rendering. Check on a
  60-town fixture; a `FlatList` only if it measures (and with no role that announces a count, JP32).
- **"Every town" leans on the gazetteer.** Its coverage and what it counts as a town decide what a row is; the slice does not change it.
  The first build step checks a real way with the bundled gazetteer and reports what it lists.
- **`through` towns and the road.** `roadPoints` must take the journey's chapters and `through` in one line order; a unit test pins it
  (JP23), as the road engine's asks are keyed by their points (RE8).
- **Your way with no stop in any town.** The footer says why and offers no Start (JP13, OJ22); the line and the road are still drawn.
- **G18 collision.** Both edit `useJourney.start`/`later` area files; rebase on G18 before step 3.

## Amended

- OJ17 and OJ18: **not amended** (Your way is not a proposal, JP38). OJ44: held. OJ48: held (the plan's shape is unchanged).
- OJ26's label and OJ50's line: reused. OJ50's "New to you." moves on this page to the opened row (JP35); the journeys' chapter lines
  keep it where they say it.
- Decision 0213's table gains a row (the spec's "How adjacent apps do it").
- Rules, at build: `.claude/rules/outing.md` gains the lines under "Files to touch".

## Owner decisions

Taken on Nov 28: **D10 ruled (0230 does not govern the outing)**, and the recommended defaults for D1-D9, D11-D13 (Your way is the Towns view's
own; towns by the gazetteer's points; three width steps, not remembered; reads on open and on take; the line's order, no reorder; a taken town with
nothing is not a chapter; "Start from this" withdrawn; the switch only with a town besides the destination's; no one-point chapter and no extra
dots; rows and dots show with Places off, indeed nothing reads the layer; leaning names are data). They are the owner's to overrule. What remains is
the mock-up: no drawing exists, none is written here, and the screen waits.

## After the three reviews (2026-12-01): what changed and which test holds it

| Criterion | Change | Test |
|---|---|---|
| JP42 | `useJourney` opens rows from the chips that are on | `pickAuditSource` JP42 (scan), `pickAudit` JP42, journey JP42 |
| JP43 | `wantedReads(viewOpen)`, `pruneHeld`, `closeTowns` drops its reads, `dotReachM`, the map's `onPress` third argument | `pickAudit` JP43 x3, `readQueue` |
| JP44 | `yoursState`; Your way is planned once every taken town and the destination are read; the footer's states | `pickAudit` JP44, journey JP44 |
| JP45, JP46 | `townsLine`, `separateDots`, `townsMetersPerPixel`; the destination is not a dot (its pin stays); `alternatesThin`; band 0.05 | `pickAudit` JP45, JP46 x2, `pickAuditSource` JP46, journey JP45, JP46 |
| JP47, JP55 | the entry row pinned under the card from 360 px; the sheet one height (`TOWNS_SHEET`) | journey JP47, JP55 |
| JP48, JP49 | the queue in the hook (`nextRead`, no cleanup), `retryRow` | `readQueue` JP49, `pickAudit` JP48, `pickAuditSource` JP49, journey JP48, JP49 |
| JP50 | `planKept` in the service, `planJourneys`'s `plan` argument | `pickAudit` JP50 |
| JP51 | `pruneTaken`, derived in the hook | `pickAudit` JP51 |
| JP52, JP53, JP54 | 48 px targets and Back's hit slop; `memo` rows with stable controls, `rowViews` in a memo; `focus` with a press count | `pickAuditSource` JP52, JP53, journey JP52, JP53, JP54 |

Tests that could not fail were made to: the JP13 equality is now a scan that no second planner exists, JP18 is a scan of `setDest`, `setReach`
and `setBand`, JP36 reads the take control's element, the theme and words scans cover the page, the words and the service, and the dead
`staleReads` went. The narrowest width is the only shortener of a long list (the ux-reviewer's opinion on 545 rows is not taken: no count is
shown and the vision guard holds).
