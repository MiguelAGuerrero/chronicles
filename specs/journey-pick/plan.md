<!-- Plan for specs/journey-pick (JP1-JP33), written 2026-11-28 against origin/main 6debdf88; revised the same day after the steward's read
     (S1-S14, triaged below). For the owner's review before any code. -->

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
  `chipWord` and a new `isShopChip` through their current shape only (`Want` and its `match`), and names no chip.
- A fuller per-town card and presets are other slices; the opened row is the seam they will reuse.

## The steward's findings, triaged (the steward ran on `d4c778a6`; its findings are data, each weighed against the code)

| # | Finding | Triage | Where it went |
|---|---|---|---|
| S1 | Every town's kinds is a screen of what waits (0237, 0230) | **Accepted**, verified: `placeCandidates` marks places `unfound` and the outing's read takes them by the kinds switched on, not by Places (`sources.ts`, `app.ts`); an opened row would say kinds from unfound places for every town. Shape: shops (presence) always, attraction kinds only while Explore's Places layer is on. The owner may instead rule that 0230 does not govern the outing (it also says them in a chapter line today, OJ23): D10. | JP8, JP8b, JP11, JP33, D10, D12 |
| S2 | "Take this town along" on every row is a checklist | **Accepted with one change.** Closed rows are plain lines, the control lives in the opened row, no tick, glyph or fill, "in" said in words and by the map line (JP12b). Rejected in part: a *fixed* screen-reader label. A visible label that differs from the spoken name fails WCAG 2.5.3, so the label flips with the action and no pressed state is also announced (the steward's real complaint, a double signal). The mock-up and the ux-reviewer decide the look. | JP4, JP12, JP12b |
| S3 | A field of dots is a layer of selectable points (0121, 0274) | **Accepted.** One shape, size and ink, unmarked at rest, only while Towns is the view, `OutingMap.towns` carries positions only, "in" is the faint line through. The owner rules only for the other shape (D11). | JP19, JP19b, D8, D11 |
| S4 | A passing chapter of one point is a waypoint, and the bar would lead to a centroid | **Accepted**, verified: `walk()` routes to a chapter's last stop (`useJourneyBar.ts`), and a chapter of `stops: [area.at]` is a point with nothing there (`placePlan`'s precedent is a named destination the person chose on Explore). A taken town with nothing is **not a chapter** (OJ44 holds): not in the plan, the bar skips it, the line and the road pass through it. Dropped: the `journeyPlan.ts` change. The owner rules waypoints only if they want the other shape (D6, D11). | JP14, JP14b, D6, D11 |
| S5 | "Just passing." may say what a town lacks and be false | **Accepted.** "Just passing." is gone. "No stop is planned here." is said only after a finished read with at least one chip on and none matching (JP14c). OJ44 needs no rewrite. | JP14, JP14c, JP9 |
| S6 | Your way first in the row is a rank; "Start from this" seeds the owner's journey with a machine's | **Accepted.** Your way is the Towns view's own (summary and Start in its footer), appears once the person has tapped a town, is never in the proposals' row; "Start from this" is withdrawn (JP16, D7). | JP13, JP13b, JP16, D1, D7 |
| S7 | The OJ17 amendment lives only in the plan | **Accepted in effect, moot as a premise.** With S6, OJ17 and OJ18 stand as written; JP13c says so, so there is no owner-doc edit to list. | JP13c, "Amended" below |
| S8 | "New to you." on every row is a coverage map, `been()` is a heuristic, and the trace must be read | **Accepted in part.** "New to you." moves to the opened row only (JP4b). Rejected as stated: no trace is read for it. `been()` is fed by `walkedTowns()`, which reads derived outlines (`outlines.townsOf`), once, beside the gazetteer, today, whatever the chips are; OJ47's trace read is for visited shops and attractions and is not touched. JP6 now says what is read. The heuristic is existing OJ50 machinery and is not changed here. | JP4, JP4b, JP6 |
| S9 | JP1 "every town" against JP3's 2 km merge | **Accepted.** | JP1b |
| S10 | Undo after take/leave contradicts "leaving it out is its undo" | **Accepted.** No Undo in the Towns view. | JP12 |
| S11 | (a) a long list is announced with a count; (b) an unread and an empty row look alike; (c) reach and width both exist | **Accepted all three, (c) verified** (`OutingPage.tsx`: the reach shows only with no destination). (a) is a ux-reviewer point and JP32; (b) is "Looking." in JP9; (c) is JP31. | JP9, JP31, JP32 |
| S12 | (a) a dead one-row view; (b) the pruned plan; (c) `fresh()` vs picks; (d) Places off | **(a), (b), (d) accepted.** **(c) rejected as stated:** `fresh()` clears `ui`, `salts`, `swaps` and Undo, not `left`; `left` is cleared in `setDest` and `setReach` only (`useJourney.ts`), so a chip change already keeps left-out towns. `taken` follows `left`; the plan notes that `fresh()` must not clear it, so nobody copies it blindly. | JP29, JP18, JP33, D9, D12 |
| S13 | The mock-up blocks only the surface | **Accepted.** The pure core is buildable behind its tests now; `journeyWords.ts`' new labels and `OutingMap.towns` wait for the drawing. The drawing is asked to show a closed row with no control, a 60-row list and the dots with Towns on and off. | "Build order", spec "Mock-up" |
| S14 | JP25's grep matches "run" and reaches existing leaning names | **Accepted, with a correction.** Whole words in string literals of the files this slice adds or changes, "run" not on the list. The leaning names are in `leanings.ts`, not `journeyWords.ts`; whether they are a theme in code is the owner's call, recommended no (D13). | JP25, D13 |

## Files to touch

| File | Layer | What |
|---|---|---|
| `src/lib/outing/areas.ts` | core | `townsAlong(towns, from, to, walked, widthM)`: every town in the band, `{ name, at, alongM, isNew }`, in line order, `distinct` by `sameM` (JP1b), none behind or beyond; `bandWidthM(lenM, step)` and `BAND_STEPS(units)`; `areasToward` becomes `spread(townsAlong(...))` (the existing even spread to `readMax`) so JP2 holds by construction. |
| `src/lib/outing/journeyPick.ts` (new) | core | `takenAreas(rows, taken, destKey)`: the taken towns plus the destination's, in line order; `yoursLeaning(picked)`: the one `{ id: 'yours', name, chips: ids }`; `offersOf(cands, chips)`: the chips the town's candidates match, in `CHIPS` order, from the chips the caller hands it (the view hands the shop chips alone while Places is off, JP8b; core holds no word of a shop or an attraction). Holds no word of a kind. |
| `src/lib/outing/chips.ts` | core | Exports `isShopChip(id)` (the private `SHOP_IDS`), so the view can pick the chips JP8b allows. Nothing else changes. |
| `src/lib/outing/journeys.ts` | core | `planJourneys` gains `keep?: ReadonlySet<string>` (area keys). A kept area whose `planChapter` is null is not a chapter (OJ44) and is returned on the journey as `through: Area[]`, in order, so the line and the road can pass through it. Nothing else changes; the file still names no kind. |
| `src/lib/outing/journeyPlan.ts` | core | **Unchanged** (S4: no passing chapter exists). |
| `src/lib/outing/readQueue.ts` (new) | core | Pure: which area to read next given the areas wanted, the reads held and the ones in progress; stops what is no longer wanted (JP9). |
| `src/lib/outing/journeyWords.ts` | core | The words, **after the drawing is approved** (S13): the switch's labels, the take/leave labels, `YOURS_NAME`, "Your way goes through here.", "No stop is planned here.", "Looking.", `BAND_LINE`, `bandLabel`, `noTownLine`, the footer's one-liners. `LEAVE_OUT_LABEL` and `townLine` are reused. |
| `src/lib/outing/map.ts` | core | **After the drawing:** `OutingMap` gains `towns: LngLat[]` (positions only, JP19b) and `band: LngLat[][] \| null`; still no field for a name, kind, count or state (QC24). `link` passes through the taken towns, chapters or `through`. |
| `src/lib/outing/useJourney.ts` | view | State: `taken: ReadonlySet<string>` (area keys; cleared in `setDest` and `setBand`, not in `fresh()`, as `left`), `bandStep`, `view: 'journeys' \| 'towns'`, the opened row; `along` rows from `townsAlong`; `readQueue` driving reads for opened or taken rows beside the proposals' reads; Places layer state read through the layers module; `yours` from `outingService.journeys` with `keep`, selected as `journey` while the view is Towns (so `start()`, the road asks and the footer use it), `take`/`leave`. `roadPoints` takes the journey's chapters and `through` in line order. |
| `src/components/outing/OutingPage.tsx` | view | The "Journeys \| Towns" switch (JP29), the Towns footer. |
| `src/components/outing/TownsOnTheWay.tsx` (new) | view | The list: plain closed rows, the opened row, the one control, the band step segment, the states. The sheet's existing styles and the reach segment's pattern (`outing-reach`). |
| `src/components/map/WalkMap.tsx`, `.web.tsx`, `.native.tsx`, `types.ts` | view | A small layer for the dots and the band, beside the outing's faint link (`link`, OJ51); shown only while Towns is the view. Native: MapLibre RN. |
| `scripts/features.js` | map | `journey-pick` in the `outing` feature's `specs` and in `IN_PROGRESS` (done). |
| `.claude/rules/outing.md`, `docs/PRODUCT.md`, `docs/NATIVE_UNVERIFIED.md`, `docs/DEFERRED.md` | docs | At build: the rule's new lines (taken is page memory and `fresh()` leaves it; a kept town with nothing is `through`, never a chapter; the list reads nothing; attraction kinds follow Places), the product text, the native items, the deferred ones, through `npm run records`. |
| `docs/decisions/0277-*` | record | Written when the owner approves this plan: the answers to D1-D13 and the new row for 0213's table. |

No other module changes. `service.ts`, `plan.ts`, `candidates.ts`, `pick.ts`, `swap.ts` and the road engine are used as they are.

## Data

- **No new truth, no cache, no migration, no IndexedDB version, no meta key.** The picks, the band step, the view and the open row are the
  page's memory (JP18, OJ34). `outing_journey` (meta) holds exactly today's shape: `journeyPlan` is unchanged.
- `SNAP_RULES`, `STREET_CODE`, `LANDING_CODE` and `ATLAS_CODE` do not move: nothing derived changes.
- The gazetteer and `walkedTowns()` are read as today (only when a destination or a reach asks).

## Tests per criterion

Each is a todo first, named by its id, committed alone before any code (`/slice` step 5). Files are in `src/lib/__tests__/outing/` unless
said; the feature folder is `outing`. JP16 is withdrawn: no test.

| Criterion | Test file and name | What it proves |
|---|---|---|
| JP1 | `along.test.ts` "JP1: every town in the band, none behind or beyond, the destination last, no cap" | forty towns all returned; one behind and one beyond left out; a town with nothing of the chips still listed |
| JP1b | `along.test.ts` "JP1b: two towns within 2 km are one row, the nearer along the line, whatever either holds" | permuting chips and `isNew` leaves the pair's row |
| JP2 | `along.test.ts` "JP2: areasToward is the list spread to its bound, unchanged at the default width" | the old fixtures' result byte-equal; with eight or fewer towns equal to the list |
| JP3 | `along.test.ts` "JP3: in line order, never by what a town holds, new or name" | permuting the towns and the chips leaves the order |
| JP4 | `pickWords.test.ts` "JP4: a closed row is its name and a straight-line distance" ; `pickState.test.ts` "JP4: a closed row has no control" | the row's shape; the banned-word and digit grep |
| JP4b | `pickState.test.ts` "JP4b: new to you only on an opened row, and only with recorded outings" | |
| JP5 | `along.test.ts` "JP5: the steps in km and miles; the first is today's rule; wider adds towns, never removes" ; `pickState.test.ts` "JP5: a new width starts the look again" | `bandWidthM`, `BAND_STEPS`; the reducer clears `taken` |
| JP6 | `pickState.test.ts` "JP6: the list is built with no read of a town and no trace" (a fake `OutingDeps` whose `read` and `walked.trace` throw) | rows exist; `walkedTowns` is the only other read |
| JP7 | `along.test.ts` "JP7: no town but the destination's gives no list"; journey checks for one, many, the failed read, no position | |
| JP8 | `journeyPick.test.ts` "JP8: offersOf names the shop chips a town's candidates match, in chip order, no counts" | |
| JP8b | `journeyPick.test.ts` "JP8b: with the attraction chips withheld, no word of an unfound attraction"; `pickState.test.ts` "JP8b: the view withholds attraction chips while Places is off" | over candidates with `unfound` |
| JP9 | `readQueue.test.ts` "JP9: one at a time; opened or taken only; stopped when the wanted changes"; journey checks for "Looking." and a failed row | |
| JP10 | `journeyPick.test.ts` "JP10: a row's line names no place and holds no banned word" | |
| JP11 | `journeyPick.test.ts` "JP11: no row carries a seen, done or remaining field" (a key-set check) | |
| JP12 | `pickState.test.ts` "JP12: take and leave from an opened row; the destination is always in; no Undo" | |
| JP12b | journey check "JP12b: no control on a closed row, no tick, glyph or fill in the view, the label is the spoken name"; `pickWords.test.ts` "JP12b: the words say it" | |
| JP13 | `journeyPick.test.ts` "JP13: Your way over the taken towns and the destination's, in line order, by planJourneys" (a spy shows no other planner); `pickState.test.ts` "JP13: Your way's summary and Start show only once a town is taken; with none, one line and no Start" | |
| JP13b | `pickState.test.ts` "JP13b: Your way is never in the journeys row, and the row is the same whether or not it equals one" | |
| JP13c | `journeys.test.ts` (existing OJ17/OJ18 tests) stay green unchanged | |
| JP14 | `journeyPick.test.ts` "JP14: a kept town with nothing of the chips is not a chapter and is `through`, in order" | |
| JP14b | `journeyPlan.test.ts` "JP14b: a plan with the chapters alone leaves a through town out"; `journeyBar.test.ts` (existing hook's pure part) "JP14b: nothing is said at a town that is not a chapter" | |
| JP14c | `pickState.test.ts` "JP14c: no stop is planned here only after a finished read with a chip on" | |
| JP15 | `journeyPick.test.ts` "JP15: taking a town never reorders the others" | |
| JP17 | `journeyPick.test.ts` "JP17: swap works in Your way; another like this is not offered for it" | |
| JP18 | `pickState.test.ts` "JP18: nothing stored; destination or width drops the picks; chips and chains keep them"; a grep test that the slice's files call no `setMeta` | |
| JP19 | `map.test.ts` "JP19: band and towns, no label, kind or count field"; journey check for the layer | |
| JP19b | `map.test.ts` "JP19b: towns carry positions only"; journey check "dots only while Towns is the view, all one size" | |
| JP20 | `pickState.test.ts` "JP20: a dot opens its row and takes nothing" ; journey check | |
| JP21 | `map.test.ts` "JP21: the frame holds you, the taken towns and the destination, never the whole list" | `outingFrameBounds` |
| JP22 | `journeyPlan.test.ts` "JP22: Your way's plan holds its chapters in order with their points and stops, nothing of which were taken" | |
| JP23 | `pickState.test.ts` "JP23: Your way's road points are you, the taken towns in line order, chapter or not, then the destination" | |
| JP24 | `pickWords.test.ts` "JP24: no count, ordinal, tick or progress in any line the slice adds" | |
| JP25 | `pickTheme.test.ts` "JP25: no theme word in the slice's string literals" | whole words, "run" excluded, `wants.ts`/`chips.ts`/`leanings.ts` out of reach |
| JP26 | `pickState.test.ts` "JP26: no host, nothing read before the page opens" | |
| JP27 | journey check (`journey`) "JP27: with a session recording, the Towns view stays left of the capture stack at 320 px" | |
| JP28 | `pickWords.test.ts` "JP28: every new line passes the banned-word grep; a control's spoken name carries the town" | |
| JP29 | `pickState.test.ts` "JP29: the switch only with a destination and a town besides the destination's"; journey check; "switching keeps the picks" | |
| JP30 | the existing `outing` unit tests and the `outing`, `journey` and `startfar` journeys unchanged and green; a journey check "JP30: with no destination the page has no new control" | |
| JP31 | journey check "JP31: reach only with no destination, width only with one in the Towns view" | |
| JP32 | journey check "JP32: the Towns list has no role that announces a count" | |
| JP33 | `pickState.test.ts` "JP33: with Places off the rows, dots and band still show" | |

Orchestration of the reads (JP9) is split on purpose: the queue's decisions are pure (`readQueue.ts`), the effect that runs them stays in
the hook and is exercised by the journey, as the existing "read each area once" effect is. The slice adds no write and no port, so no
`fakePorts()` shell test. New journey checks go in `journey` (`scripts/e2e/journeys/`), which already seeds a gazetteer and a destination
(a long way with several towns is its fixture to extend). The journeys `npm run check:affected` names are `outing`, `journey`, `startfar`,
each run once at the end.

## Screens: one line per action (goal, how often, control, matrix row)

Matrix rows are `docs/research/ui-references.md` section 2. Revised for S2, S6, S10.

| User goal | How often, in what situation | Control | Matrix row and precedent |
|---|---|---|---|
| See the towns on the way | Once per plan, with a destination named and a town besides it in the band | A two-way switch under the chips, "Journeys \| Towns" | #13 (two to five related views of the same content; nouns); the page's reach segment (`outing-reach`) |
| See what a town holds | Per town, while browsing | The plain row opens in place (a disclosure with `expanded`) | #11; precedent `outing-slot-open` |
| Take a town along, or leave it out | A few times per plan; planning, not walking | One button in the opened row; its visible label is its spoken name and flips with the action; no pressed state | #14's rule against colour-only state; WCAG 2.5.3; the action-label pattern (Mute/Unmute). Not a switch or a checkbox in a list, which would put a tick on every row (S2). No swipe-only gesture (#25) |
| Widen or narrow where I look | Rarely | "How wide to look", a segment of three steps named by distance, in the Towns view | #13 and #15; the reach's own segment, reused for consistency |
| Plan my own and begin | Once per plan | Your way's summary and Start in the Towns footer, as the proposals' Start sits in theirs | #22 (primary action, one per screen); the page's existing footer |
| Find a town's row from the map | Occasionally | A tap on its dot: the same action as opening the row (no gesture-only path) | #25's "the same action reachable without the gesture" |
| See the map without the sheet | As today | "Show the map" (`outing-peek`), unchanged | existing |

Withdrawn: Undo for take and leave (S10: leaving it out is its undo) and "Start from this" (S6, D7). A control the matrix says to avoid:
none is used. Points for the ux-reviewer: a long list in the sheet with the footer pinned at 320 px; the opened row's control and its
words on a 60-row list; the switch's place beside the chips; that no row reads as a checklist; a list role that announces a count (JP32).

## Mock-up

Needed, not drawn, not approved (decision 0259; spec "Mock-up"). The owner approves a drawing before any UI test or code, before the new
screen copy and before `OutingMap.towns`. The pure core without words or surface can be built test-first now: `areas.ts` (`townsAlong`,
`areasToward`), `journeyPick.ts`, `journeys.ts`' `keep` and `through`, `readQueue.ts`, `chips.ts`' `isShopChip`.

## Build order

1. Tests first, as todos, committed alone (all JP ids; the journey checks as `check.todo`).
2. The pure core with no words and no surface: JP1-JP3, JP1b, JP5 (the maths), JP8, JP8b (core half), JP9 (the queue), JP11, JP13 (the
   planning), JP14, JP15, JP17.
3. After the owner approves the drawing: the words (`journeyWords.ts`), `map.ts`, then, after G18, `useJourney`, `TownsOnTheWay`,
   `OutingPage`, the map layer (JP4, JP4b, JP6, JP12, JP12b, JP13b, JP14b, JP14c, JP18-JP24, JP29, JP31-JP33).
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
- **Reading by the Places layer.** `offersOf`'s gate reads a layer state the outing page does not read today; the build step reads it
  through the layers module's own reader and adds no key (the state is `map_layers`, FC8's scan applies).
- **`through` towns and the road.** `roadPoints` must take the journey's chapters and `through` in one line order; a unit test pins it
  (JP23), as the road engine's asks are keyed by their points (RE8).
- **Your way with no stop in any town.** The footer says why and offers no Start (JP13, OJ22); the line and the road are still drawn.
- **G18 collision.** Both edit `useJourney.start`/`later` area files; rebase on G18 before step 3.

## Amended

- OJ17 and OJ18: **not amended** (Your way is not a proposal, JP13c). OJ44: held. OJ48: held (the plan's shape is unchanged).
- OJ26's label and OJ50's line: reused. OJ50's "New to you." moves on this page to the opened row (JP4b); the journeys' chapter lines
  keep it where they say it.
- Decision 0213's table gains a row (the spec's "How adjacent apps do it").
- Rules, at build: `.claude/rules/outing.md` gains the lines under "Files to touch".

## Owner decisions that remain, with the recommended answer

D1 (Your way is the Towns view's own, not a card among proposals: recommended); D2 (points, not borders); D3 (three steps, the first
today's rule, not remembered); D4 (read on open and on take); D5 (the line's order, no reorder); D6 (a taken town with nothing is not a
chapter); D7 ("Start from this" withdrawn); D8 (one plain dot, Towns view only); D9 (the switch only with a town besides the
destination's); **D10 (does 0230 govern the outing? Built to need no ruling; the owner may say it does not)**; **D11 (waypoints and dots:
rule only if the other shapes are wanted)**; D12 (rows and dots show with Places off); D13 (leaning names are data, not a theme in code).
