---
paths:
  - "src/lib/outing/**"
  - "src/components/outing/**"
  - "src/lib/__tests__/outing/**"
---
# Plan an outing

One page from Explore: pick what you want to see from a vocabulary, get one proposed circuit (QC1-QC40, decision 0194, the spec is `specs/quick-circuit/spec.md`, its plan `plan.md`, the data side's contract `handoff.md`). It reuses the walk planner's routing (`fitOrder`, the legs, the ceiling and retrace rules, `PlannerCapture`) and adds no second planner.

## What it is

- **The core knows no kind of place** (QC37). It plans over a `Candidate` (id, position, facets by dimension, a name held for a tap or arrival only) and a `Want` (a match over facets): within a dimension any value, across dimensions all (`mergeFacets`, `matches`). `candidates.ts`, `pick.ts`, `plan.ts`, `swap.ts`, `dest.ts` and `arrival.ts` hold no word of a dimension or a shop (a test greps them); `wants.ts` is the vocabulary and the only place an entry is spelled.
- **Shops are presence, never points of interest** (the owner, Nov 16): the stores layer (`stores.ts`, `storesRead.ts`, `storesMerge.ts`) is read only by `outing/`; no store reaches the places archive, marks, the atlas or a checklist (QC31, held by a grep test). A shop enters by what it sells and by nothing a crowd says (QC11, QC12): `isStore` rejects any field beyond id, name, position, facets, src.
- **The pack is chronicles-data's** (`handoff.md`): tile features with flat properties `name`, `id`, `src` and one property per dimension, its values joined by a comma; an unknown dimension or value is dropped, never an error (QC40). Until a pack covers an area the tiles' shops serve the same table (`TILE_FACETS`); a failed pack read leaves nothing and says nothing (`readStores`).
- **Stops are never named before a tap or arrival** (QC17, QC24): a slot says its entry's word and a distance in words (`words.ts`); the destination holds positions only (`outingDest`); a name is resolved from the data at that moment and is never stored. Swap is the nearest other of the picked entries to the stop it replaces, not held, not offered for that slot before, no wrap (QC21).
- **Words** are held to the planner's banned-word grep, whole words, and no digit, ordinal or "of N" (QC25, QC28, QC33).

## The page, destination first (OJ1-OJ40, decisions 0209 and 0210; `specs/outing-journey/`; step 1 of three built)

- **The page is the map** (`components/outing/OutingPage.tsx`, `useJourney.ts`): a field over it opens Explore's `SearchSheet`; a pick, or "Nowhere in particular", is the place the one read is made around (`outingService.open(place, picked)`), and nothing is read before that tap (OJ35). The first page's search over chips and its Loop / One way switch are gone (QC3 retired): a journey is a loop when one can be made, else one way (`planJourneys`).
- **Chips are one list** (`chips.ts`): `wants.ts`'s shop rows (its tests pin those three) beside the attraction rows, whose match is over `kind`, the atlas's eight kinds. **Each chip on widens** (`matchesAny`, OJ14): never `mergeFacets` across chips, which narrows across dimensions and would ask for a shop that is also a monument. The planners take an `Accept` (facets or a rule).
- **A chip over a kind says the one table's name** (`categoryOf(...).label`, `discovery/categories.ts`; decision 0239, tend explore T63): "Views & oddities" on the chip and its spoken name. Each attraction chip's label is read with `categoryOf`, none a literal (chips.test.ts, tend explore audit 50, pins all five). A sentence (the town line, a card's summary) takes `chipWord`, the kind's noun ("Views"), never a name with its "&" (decision 0264).
- **Attractions are a second source** (`sources.ts`, `placeCandidates`): Explore's markable places of the kinds switched on, read with the same tiles as the shops (`app.ts`). It only reads: no shop becomes markable (QC31 holds), and a place not found yet is `unfound`, so its card says "Named when you reach it." (OJ25, OJ40).
- **Journeys are per leaning** (`leanings.ts`, `journeys.ts`): a fixed order that says nothing, two with the same stops are one; `journeys.ts` holds no word of a kind (the core's grep covers it).
- **A leaning is named for everything it can hold** (the owner, 2026-11-25, tend outing T64): the leaning over parks and viewpoints is "Through green and views". Leaning names are phrases about what you pass, not category titles, so 0264's rule that titles take the category's label does not reach them. The scenic routes' "Through green" (`nav/scenic.ts`) is another table, holds no views, and stays. A leaning's name may wrap on its card and as the opened journey's title, never cut (decision 0265, tend outing audit 1).
- **A chip's aliases pass presence's guard**: `sculpture` and `historic` are presence's words and fail it; pick another word.
- Far places: `startChoice` mirrors `walkToChoice` (0121): "When I get there" beside Start past 2 km, alone past 10 km. Step 3 replaces this with a session that records the drive.

## One machine (decision 0211)

- **Every outing is a journey of chapters over areas** (`areas.ts`, `journeys.ts`): where you stand, the towns within the reach (`areasAround`) or toward a place (`areasToward`), each read once by `outingService.open` and planned by `planChapter` (three, else two, of the offered places, a loop else one way, else one place alone). `planJourneys` is not told whether there was a destination; never add a second planner for a new way of choosing areas. Around here is the list of one area.
- **Offered order** is by chip in turn, unfound first, then nearest (`ranked`); `POOL` is how far "Another like this" (`salts`) moves on. A mixed journey leads only when its stops span leanings.
- **Reads are bounded by `AREA_RULES.readMax`** (eight areas, new towns first), sequential, and stopped when the areas change; the gazetteer is loaded only when a reach beyond close by or a destination asks (`useJourney`'s `towns()`), never on opening the page (5.6 MB on the web).
- **The page's position is its own read** (`origin` is `usePagePosition`'s fix; fix outing-current-position, decision 0273; OJ10, QC30): one fresh `locateOnce` as the page opens, once more when the app comes back to the front, on Try again, and at Start when the fix is past `FRESH_FIX_MS` or a walk records (`startFrom`); never Explore's launch fix or `getLastFix()` handed over (Explore passes the page no position), never a watch. A read again within `PAGE_MOVE_M` keeps the point (`settle`), so the reads are not made again for a few metres. While it reads the page says "Finding you…" and proposes nothing; refused, `LOCATION_OFF` under "needs your location", with Open Settings on a phone; no fix in ten seconds, the newer of the held fix and the recording walk's last walked fix (`openWalkLast`, `newerFix`) stands in up to `FRESH_FIX_MS` old, said ("From where you were twenty minutes ago.", counting on while open, `aged`) with the dot muted (`walkerMuted`, the owner's "Muted dot when old"); older, or none, `LOCATE_TIMEOUT` with Try again. The line is said once as it settles (`said`, one live region on the web). Do not write the page's fix back with `setLastFix`: Explore would pair a fresh time with its own older `you` (`walkToChoice`).
- **Visited is read from the trace, never stored** (`visited.ts`, decision 0212): `walkedNear` gives the walked fixes of the newest thirty outings near an area (found through `listWalkAreas`, read with `readTrace` and their pauses and stills), and a candidate within Explore's range of one is `seen`, offered after the new ones. Do not add a visited table without a slice of its own: it would be a cache of the trace.
- Start takes the first chapter only; carrying a journey through the session is step 3.

## The plan a session carries (decision 0213)

- **`journeyPlan.ts`** (core): towns, points, stops' positions, loop; `isJourneyPlan` refuses a field more. `stepPlan` says which town is ahead and prunes the ones behind; **nothing stores reached, passed or done**. A done mark, a count of towns or an ordinal anywhere here is the trip planner's progress bar the vision forbids.
- **`planStore.ts` / `plans.ts`**: meta `outing_journey`, offered by Explore at Start, taken up by the session that starts within two minutes, cleared in `session.ts` at Stop. `navigation` forgets a destination it cannot route ("Too far to walk"), which is why the plan is not in `nav`.
- **`useJourneyBar.ts`** (the walk screen): between towns it gives the line and the point for Maps; within reach it offers the way (`walk()`), never begins it. The word "bar" is presence's in `src/lib`: the hook's field is `next`.
- Start with a far first town passes `dest: null`: the session records and the bar leads; "When I get there" keeps only the first chapter.

## From the second audit (Nov 18)

- **Nothing is routed for you.** `useJourneyBar` never calls `goTo` by itself: within reach it shows "<Town> is here." and "Show the way"; a route that starts on arrival is the nag 0121 ruled out, and it fought the page's own Start (audit 33).
- **The kept plan is only what is ahead** (`stepPlan`, `passBy`, `planStore.keep`): do not read the trace to learn where a session has been, and do not add a `passed`, `reached` or `away` field: a town that is behind leaves the plan, and nothing says why (audit 36-38, 46).
- **`stepPlan`'s order of rules matters**: a town within `leftM` is never behind, whatever else is true (two towns within reach of each other, audit 34); "past it toward the next" needs you to be moving away from it (audit 42); drifting lets even the last town go (audit 45).
- A plan offered for a Start that did not happen is withdrawn (`explore.tsx`), and `load` takes up nothing from the future (audit 44).
- The bar is on the surface's ground with ink, never the route's colour, and holds no ordinal ("next", "first"); its spacing is on the 4 px grid the floating UI is held to (`spacingGrid.test.ts`).
- The plan's key is read with `db.getMeta` directly, as `nav` is: FC8's scan reads those calls, and `metaStore.get` would leave the key "unused".
- While a session records, everything in the page's sheet stays left of the capture stack (`styles.beside`, the cards' width): a new pinned row must too (audit 32).

## From the audit (Nov 17)

- **State asked of one set of journeys is dropped with it**: `fresh()` in `useJourney` clears `salts`, `swaps` and Undo on a new destination, reach, chip or chains. A new piece of per-journey state goes there too, or it outlives its journey (audit 1).
- **`areasToward` spreads the towns it reads along the way** and keeps within 10 km of the line; `areasAround` takes the nearest and only then puts the new first. Never slice a new-first list: that turns "before" into "instead of" (audit 3, 4).
- **`legFor(session)`** is the one way to a read's street graph; `legOver` in the service builds it again each call (audit 5). `walked` is asked once per look and `forget()` starts a new one (audit 6).
- **A line never promises what the page does not keep**: nothing of a journey survives closing the page (OJ34), so no word says "wait", "later" or "kept" (audit 10).
- The page's pinned parts are the footer (cards, dots, the primary) and, opened, the bar with Back: content that must be seen at the first look goes there, not in the scroll (audit 14, 15).

## Traps

- Presence's guard (`presence-readers audit 1`) forbids spelling a poi tag outside presence; `antiques` and `books` are values of the pack's `what` dimension and are allowed under `outing/` only (`PLAIN_IN`).
- `fitOrder` is exported from `walkPlanner/planner.ts` for the outing's ordering; nothing else of the planner changes.
- Native, unverified: the page over Explore's map, the arrival chip on a followed route, the basemap's labels near a stop, the pack's tile read on a device.

## Start in the car (specs/drive-in-the-outing part 1, DO5-DO8)

- `walkToChoice` answers `far` past `NAV.maxM`, never `later`: a far place is still asked. The card's far footer is "Start now" (`atlas-start-far`) beside "When I get there"; Start now offers `placePlan(label, at)` (a one-town journey plan) and starts with no destination, so nothing is routed on foot and the session's bar carries the place. A start that did not happen withdraws the plan, as the outing page's does.
- A tile and a pressed spot treat `far` as `later` did. Do not start a far spot with a plan: it has no name for the bar.
- The e2e is `startfar` (the snap world's Cranston from 11.5 km east).

## From the live build (Nov 18, audits 61 and 62)

- **`planChapter` tries every way of taking three of its pool, then two** (`subsets`), not only the first three and the first two; a combination whose straight lines already pass the ceiling (`straightM`) is skipped without asking for a street.
- **A place joins the pool only when a street reaches it from the town's point** (a one-stop `planStops` with no ceiling), up to `REACH_TRIES` beyond the pool's size. Real towns have shops inside malls and campuses that the street graph never reaches; one of them in a combination fails it.
- **One `LegCache` per chapter**, passed to every `planStops`: a pair of places is routed once. A loop's way back (asked with `avoid`) is a different question and is not cached.
- **A route on real streets costs 40 to 80 ms on a desktop** (27,000 segments about a city centre), and a failed one costs most. A chapter is 15 to 17 of them. Do not add routing per candidate without measuring on real tiles (the e2e's grid hides this).
- To reproduce a live result off the page: the stores pack is a plain file (`curl` the Pages site), and the street tiles can be fetched inside Playwright from the live origin; `decodeTile`, `deriveSegments`, `legOver` and `planChapter` then run under `tsx`.

## Deferred: stop facets and town fixtures (Nov 18)

Two specs are written and not built, deferred by the owner: `specs/shop-facets/` (the outing's chips as facets of every stop) and `specs/town-fixtures/` (a settlement's staples as a layer, never finds). Before touching the chips, the vocabulary (`wants.ts`, `chips.ts`, `leanings.ts`) or the stores contract, read `specs/shop-facets/handoff.md`: it holds the owner's decisions, the draft lists, what was measured and the order to resume in. Ask the owner before building any of it.

Town fixtures' data set was built on Nov 26 (G13, decision 0268): its code is `src/lib/fixtures/` and its rules `.claude/rules/town-fixtures.md`; the spec's screens (TF6-TF13) still wait on a mock-up, and the outing's parts (TF15, TF16) on their own slice.

## Pick your own journey (specs/journey-pick, JP1-JP41; the owner's drawing B, approved 2026-12-01)

- **One list of the towns on the way** (`areas.ts`): `townsAlong` is every town in the band, in the line's order, with no cap; `areasToward` is that list spread to `readMax`, so the page's list and the proposals' areas are never two answers. A band width is a distance step (`bandSteps`: 0 is OJ20's rule). Two towns within `sameM` are one row, the nearer along the line, by distance alone.
- **A row is a town and a distance** (`journeyPick.ts`, `ClosedRow`); an opened row adds `offers` (only the chips that are on that a town's candidates match, found or not, as a chapter's line does: decision 0230 does not govern the outing for the chips the person has on, the owner, Nov 28; with no chip on a row names no kind, JP42) and `isNew` only when there are recorded outings. A row has no seen, done, visited, passed or remaining field; do not add one.
- **Your way is `planJourneys` again** (`planYours`): one leaning holding every chip that is on, over the taken towns and the destination's in the line's order. It is never a card among the proposals (OJ17 and OJ18 stand). A taken town that holds nothing of the chips is `Journey.through`, never a chapter (OJ44): the plan the session carries (`journeyPlan`, unchanged) and the bar never lead to it; the line and the road still pass through it (`takenAreas`, `wayPoints`). A chapter of one point would be a waypoint, which decision 0121 and the owner's call keep out of this slice.
- **What is taken is the page's memory** (`picksAfter`): dropped with a new destination, reach or width, kept through chips and chains, as `left` is; never stored, never in `fresh()`.
- **`readQueue.ts`** decides what is read: the proposals', then the taken, then the opened; never a row nobody opened; one at a time.
- **The screen** (`components/outing/TownsOnTheWay.tsx`, the entry row in `OutingPage.tsx`): a "Towns on the way" row under the journeys opens its own view with Back, as an opened journey does; it has no chapter list. A closed row is a name and a distance and has no control; an opened row says what the town reads, "New to you." there only, and has the one control, whose label follows the action (`takeLabel`, `takeSpoken`); a town that is in is said in words and by the map's faint line, never a tick (C1). No list role (a count would be read aloud): rows are plain views.
- **`useJourney` holds the page's memory** (`taken`, `bandStep`, `openRows`, `townsOpen`, `focusKey`): reads follow `wantedReads` (the proposals', the taken, the opened), `journey` is Your way while the view is open (so `start()`, the road asks and the footer use it), the road's points are `wayPoints` over `takenAreas`, and a taken town that is `through` is in the faint line and the road but never the plan. `fresh()` does not clear `taken`; `setDest`, `setReach` and `setBand` do (`picksAfter`).
- **The map** takes `townDots` and `townBand` (`WalkMap`, web and native): one plain dark dot per town and a faint band, drawn only while the view is open (`townsLayer`); a press on the map near a dot opens its row (`townNear`, the map's own `onPress`). The e2e reads `data-town-dots`, `data-town-band` and `data-town-at` on `outing-map`.
- The Towns footer is Start alone with its line, as drawn (no "When I get there": that is the page's own question, which decision 0274 changes).
- Test ids are numbers (`JP34` and up replaced the steward's suffix ids, which the tooling cannot read); decision bullets in a spec are not `D1.` (it reads as a criterion). The journey `journey` carries the Towns checks (a 545-row way, its longest name at 320 px).
