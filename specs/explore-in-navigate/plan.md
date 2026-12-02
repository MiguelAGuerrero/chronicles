# Explore in Navigate, slice 1: the plan (XN1-XN12)

Written Dec 2, 2026, under `/tend inbox G15 yes`; read by the steward, not held for the owner (`slice` skill, `--from`).
The mock-up is approved as drawn (`docs/mockups/explore-in-navigate/`, "Approve as drawn (Recommended)", Nov 22); where this plan draws
something the canvas does not, it is a judgment call (J1-J12 below) put to the reviewers.

## The plan as the steward's review and the owner's answers left it (Dec 2)

The steward's review (`reviews/tend-explore-g15-20261202-plan-steward.md`: gate aligned if reshaped; four high, four medium, four low) and the owner's
seven answers (spec, "Decisions"; decision 0284) change the plan below as follows. Where this section and a later one disagree, this section wins.

- **Nothing runs while the sheet is down (steward 6, XN17).** The atlas reads and every derived value live in `ExploreSheet`'s child hook,
  `useExploreSheet`, which exists only while raised; `WalkScreen` holds only `raised` (one `useState`) and reads a `sheetDraw` store. The hook writes
  `sheetDraw` (the map's area points, ring, border, fit) and `sheetRide` (the stack's lift) from effects and clears both on unmount; while down the
  map's merged props are `undefined`, so they never move and `render:map` does not. `useAtlas` is never called while down (its mount-time
  `loadSettings` is the reason).
- **The stack gives way, the row gives (steward 1, Silent 1, XN13).** `sheetGeometry` caps the row: `rowH = min(contentH, H - barTop - topClear - reach)`,
  `topClear = insets.top + 4 + 44 + 8`, `reach = STACK_GAP + 3 CAP + 2 STACK_GAP + STACK_GAP` (216); the header and the row scroll inside it (a vertical
  scroll over the carousel). At 568 high the row is about 227.
- **The full-height top clears the top column (steward 2, XN14).** `top = max(insets.top + 72, topColBottom + 8)`, from the column's measured bottom
  (walking: `topColH`, now kept while the sheet is up too; ready: `useReady` reports its `top` view's height while the sheet is up).
- **The pills ride above the card (steward 4, Silent 5, XN15).** `useStackLayout`'s `pills` carries a `zIndex` above the sheet while it is up (the hosts
  spread `at.pills`, so no host changes), and at full height its bottom is `barTop + footerH + 8`, `footerH` the card's measured footer
  (`AtlasCard`'s `onFooterHeight`), so the footer is clear; at the row they ride above Layers as now. The stack's root takes the same `zIndex`.
- **The pill and the top row (steward 3, Silent 2, XN16).** Plain walking row: the pill is `minRow`'s last child (pinned right, `flexShrink: 0`, measured
  once for its width); `chipCell` is bounded `left: 52, right: pillW + 8`, the chip `maxWidth: '100%'` and its text one line, ellipsized; a notice that
  carries an action (`openSettings`, `maps`) renders under the row (`noticeBelow`, as while navigating) and any other stays in the row beside the pill
  and wraps (measured: if "Walk started · recording" takes three lines at 320 the build puts every notice under the row and says so). While the
  navigation bar or the journey bar holds the row, the pill is the column's last child, right-aligned (J1, with XN14).
- **The pill is disabled only while lowered (steward 7, J8).** Raised, it always lowers (a route found, a preview, a stop close the sheet instead:
  an effect on `quiet`, `navigation.finding`, `navigation.preview`, `isDrawing`, `stopping` lowers it). Mid-memo it works.
- **Z-order (steward 8, XN17).** Sheet 4; the top column (none; the sheet's top clears it); the walk's cards 2; Layers' button and panel 3 (never
  overlapping the sheet: lifted above it, covered at full); the options drawer 3 (never up with the sheet: raising either lowers the other); the quiet ask 5
  (the sheet lowers when it opens); GapDraw 6 (the sheet lowers when drawing begins); the capture stack and the pills 5 while the sheet is up. A unit
  test pins the table (`SHEET_Z` and the others by name) and that nothing the table puts under the sheet overlaps it.
- **Wiring (steward 9).** No tile foot (`AtlasTile` gets no `walk`, `onWalk` or `onMaps`: the canvas draws none). `destinationFor({ walking, walkOpen, choice,
  far })` names every route of the card: `onWalk` and `onWalkAt` (the footer, a storefront street, a complex), `askFirst`, `onLater`, `onStartFar`.
  Ready: near with a fresh fix, set the destination (`chooseDest`); far or aged, ask (Walk now = `startTo`, When I get there = set it); no `onStartFar`.
  Walking: route (`goTo`) and never ask; `onLater` and `onStartFar` are undefined, and `AtlasCard` draws "When I get there" only when `onLater` is given, so a
  far place with a walk open offers Open in Maps only (Silent 7). `startTo(dest)` is `useReady`'s own `start` with the destination (`onStarting`,
  `walkStart.start(dest, { inPlace: true })`, `onStarted(params)`), so the screen becomes the walk.
- **Focus (steward 12, XN17's sibling in XN1).** Raising moves focus to the sheet's header (`focusOn`), lowering gives it back to the pill; the sheet is not a
  trap (no `useFocusTrap`), as a non-modal surface should not be.
- **The camera back, said as it is (steward 10).** XN4's words now say "within a zoom level".
- **Precedent (steward 11).** The Apple and Google lines in the actions table below are marked unverified or "not yet recorded" (only the search card over one
  map is recorded, verified); "no adjacent app has the captures riding" is a claim from memory, unverified; the matrix rows are the sheet rows (24, 23) and
  row 22 for the stack, and rows 11 are not claimed for a card row.
- **Files.** Still nine source files and one script: the z-index rides in `useStackLayout`, so `AddToMomentPill.tsx` and the hosts of `at.pills` are not touched;
  `sheetRide.ts` holds two stores. The tripwire (about twelve) holds.
- **The tab's AtlasCard path stays as it is**: `onLater` is always given by the tab, `onPlan` always given, `onFooterHeight` unused, layout kinds
  `sheet` and `side` unchanged.

## What it builds, in one paragraph

A sheet over the walk screen's one map. An "Explore" pill beside the chevron (ready) or Minimize (walking) raises it; it holds "Near you" and
the row of area cards (`AtlasCarousel` of `AtlasTile`s, unchanged), and a tap on the selected card opens that area's card (`AtlasCard`, inline)
at full height in the sheet. The walk map draws the selected area (a neighborhood's ring, a town's tinted border, its name alone) and eases
to it. The capture stack, Layers and the pills ride above the sheet's top edge at the row's height, and float over the card at full height.
Walk to sets the ready screen's destination, or routes the open walk. Nothing about the Explore tab changes.

## Files (nine source files, one script; the tripwire for this run is more than about twelve)

| File | Change | Layer |
|---|---|---|
| `src/lib/atlas/sheet.ts` | **new**: the sheet's decisions: state and events (pill, Back, Escape, pull, close), the row over its places, the map's draw for a selected area, the frame and restore, the lift, Walk to by screen, the status words | core |
| `src/lib/atlas/sheetRide.ts` | **new**: one `Store<{ up, lift }>`: how far the stack rides above the strip (`useStackLayout` reads it; the sheet sets it) | shell (`@instance`) |
| `src/lib/atlas/useExploreSheet.ts` | **new**: the view hook over `useAtlas`: position, the row, selection, the open card, the map's draw props, the card's props; runs its reads only while raised and in front | view |
| `src/components/walk/ExploreSheet.tsx` | **new**: the pill and the sheet (grip, header, row, inline card, pull) | view |
| `src/components/atlas/AtlasCard.tsx` | a third layout, `{ kind: 'inline', clearRight }`: no scrim, no pull, no `hideTabs`, no focus trap, filling its host; `onPlan` optional (slice 2 gives it the planner: with none, a kind row is no button) | view |
| `src/components/walk/layout.ts` | `useStackLayout` reads `sheetRide`: the capture, edge, Layers and pill bottoms add the lift; `barTop` (the strip) never moves; returns `lift` and `sheetUp` | view |
| `src/components/walk/CaptureStack.tsx` | one style: above the sheet (z-index) while it is up | view |
| `src/components/walk/useReady.tsx` | the pill in the chevron's row (a prop), `startTo(dest)`, `chooseDest` returned, the Locate tap lowers the sheet first, the drawer's raise lowers the sheet | view |
| `src/app/walk.tsx` | the hook, the sheet host, the pill (walking), the map's props merged (area points, ring, borders, fit, follow), Back and focus rules, inert pins while up | view |
| `scripts/features.js` | `IN_PROGRESS`, the spec and the journey in `explore`'s lists, `UNTESTED` for XN10 | script |

Not touched: `src/app/(tabs)/explore.tsx` (T79's run holds its title block; the tab's behaviour is unchanged, which is the owner's stop), the
map renderers, `AtlasCarousel`, `AtlasTile`, `useAtlas`, any storage, any dependency.

**J9. The hook is not lifted out of `explore.tsx`.** G15 said Explore's inline state would be lifted into a hook. Lifting about 600 lines of
`explore.tsx` into one hook, so both hosts read it, changes the tab's file wholesale (T79's run edits it now) and risks the tab's own
behaviour, which the owner's tripwire forbids changing in this slice. The sheet's hook is its own, small (selection, the open card, the map's
draw, Walk to), built on the same core functions the tab uses (`rowOf`, `firstSelection`, `areaPins`, `familiarity`, `walkTarget`,
`storefrontsOf`, `nextDoor`, `useAtlas`), so no decision is written twice; what repeats is the wiring, which slice 3 deletes with the tab.
Recorded in `docs/DEFERRED.md` as a `[loop]` item for slice 3.

## Data

No new truth or cache, no migration, no IndexedDB version, no derivation bump. The sheet reads what the tab reads (`useAtlas`: the atlas near
and ring reads, `atlas_area`), only while raised.

## Core: `lib/atlas/sheet.ts`

```
type SheetState = { raised: boolean; card: string | null }            // the sheet and the area whose card is open in it
sheetEvent(s, 'pill' | 'back' | 'escape' | 'pull' | 'lower' | 'raise' | 'open-card' | 'close-card') -> SheetState
backDoes(s) -> 'close-card' | 'lower' | 'none'                        // what Back or Escape does: the card first, then the sheet
sheetHeight(s) -> 'row' | 'full'                                      // full only with a card open
pillWords(raised) -> { label: 'Explore' | 'Close Explore', expanded }
sheetRow({ neighborhoods, towns, townsListed, placed }) -> Listed[]   // rowOf over the sheet's places; unplaced and not "here" when no position
sheetMap({ shown, selected }) -> { ring: {center, radiusM} | null, litKey: string | null, pins }   // XN3: a neighborhood's ring or a town's border, one name
frameM(area) -> number                                                // the pad of the frame: a neighborhood's ring, a town's 0.6 of its reach
viewBounds(camera, size) -> Bounds                                    // where the ready map was, to return to
followWhile({ raised, following }) -> boolean                         // no follow while raised; lowered, it follows again
ride({ raised, card, rowH }) -> { lift, edges: 'shown' | 'covered' }  // XN5: rowH at the row; 0 and the edges covered at full
destinationFor({ walking, choice }) -> 'route' | 'destination' | 'ask'   // Walk to by screen and distance (0121, NV10)
statusWords({ position, status, listing, offline }) -> string | null  // XN11, in the tab's own words
```

A test per function, named by its id (`XN1: ...`), todo first, committed before the code; each seen failing with its wiring undone.

## Shell: `lib/atlas/sheetRide.ts`

`sheetRide = createStore({ up: false, lift: 0 })`; the host sets it from `ride()`; `useStackLayout` reads two primitives
(`useStore(sheetRide, s => s.lift)`, `s.up`), so the stack's consumers render again only when it changes (never while the sheet is down).
Cleared when the walk screen unmounts, so the planner's stack and the ready screen's never keep a lift.

## View: `useExploreSheet`

Inputs from the walk screen: `here` (the walk's live fix, or the ready fix), `fresh` (a fix read in this visit, not an aged one), `focused`,
`walking`. Runs `useAtlas(raised && focused, from, null, false)`; builds `shown` with `sheetRow`; `selected = firstSelection(order, picked)`;
`areaPins(shown, selected, false)`; `famOf`; the card's `ringOf` (waiting and finds, as the tab does), `storefrontsOf`, `nextDoor`; the lit
town's border (`useOutlineSet` over `from` and the lit town, `outlineOf`, `bordersFor`, as the tab does, only while raised). Returns the
sheet's props and the map's: `areaPoints`, `ring`, `borders`, `fitBounds`, `fitKey` (keys from 200000, apart from the ring's 100000+), `fitPadding`.
Selecting (a tap, the row's own scroll, Next door) sets `picked`, closes the card, and frames the area (`frameM`); a tap on the selected card
opens its card and frames the area's ring; nothing selects by itself but the first area while none is picked.

## View: `ExploreSheet` and the pill

- **The pill** (`ExplorePill`): 44 pt, a compass glyph and "Explore", the chevron's mirror in the same row; closed, the chevron's white
  surface and edge; raised, ink (`theme.ink`) with white text, `aria-expanded`, spoken "Explore" / "Close Explore". Disabled (dimmed, spoken as
  disabled, as Minimize is) while a route is found or previewed, a gap's way is drawn, or the walk is stopping; with the forgotten-stop ask up,
  its tap closes the ask and does nothing else (as `raiseOptions` does).
- **The sheet**: a white surface, radius 16 at the top, a shadow, a 36 x 5 grip; bottom-anchored at the strip's top (`at.barTop`), as tall as
  its content at the row (about 340 at 390), `top = insets.top + 72` at full. Header: "Near you" (22, 800) over the row's words
  (`nearWords`); the row (`AtlasCarousel` at the screen's width, `AtlasTile`s with `drill` false in this slice, J2); or the status card
  (XN11). At full: `AtlasCard` inline, with its ✕ closing the card back to the row; the card's content, header and footer clear the stack's
  column on the right (J12). Entry: one spring translate (the app's, `MOTION.spring`), none with reduced motion; lowering unmounts at once (J10).
- **The pull**: a `PanResponder` on the grip and header, the app's pattern (`AtlasCard`'s `createPull`): the sheet follows a downward finger, a
  let-go past 30% of its height or a downward fling calls `pull` (the card at full; the sheet at the row); short of it, it springs back.
- **Back and Escape**: while raised and in front, one handler: with a card open the card's own (`AtlasCard`'s) closes it; with none, this one
  lowers the sheet (`backDoes`), only while `screenFocused` (every handler on this screen waits for focus, `walk-screen.md`).

## The walk screen, ready and walking (`walk.tsx`, `useReady.tsx`)

- **The pill's place.** Ready: the right end of the chevron's row (`useReady`'s `closeRow`). Walking: the last child of `minRow`, so the notice
  (flex 1) narrows beside it and the chevron, the street chip (centred, absolute) and the row never move. J1: while the navigation bar or the
  journey bar holds that row (each is `flex: 1` and would be squeezed to about 190 px, breaking the T42 two-row bar), the pill is the top
  column's last child, right-aligned under whatever the column holds.
- **The map.** `WalkMap` gets, only while raised: `areaPoints`, `ring` (the sheet's ahead of the range ring: the two are never up together),
  `borders` (the lit town's, else as now), `fitBounds`/`fitKey`/`fitPadding` (above the preview's and the ring's), `follow` null (walking),
  `onUserMove` ignored. Lowered: walking sets `following` true (it follows again, XN4); ready refits to `viewBounds(saved camera)` (the
  camera is kept from `onCameraChange` into a ref, J5). One `WalkMap`, mounted at its one place in both states (NV4, NR6).
- **Raising** lowers the options drawer and closes the spot card, a place card, a memory card and a gap's card (`raiseOptions(true)` is
  `lowerSheet()` first, so the two are never up together); the ready bar's raise does the same.
- **Inert with the sheet up** (J7, XN12): `lowerFirst()` (a pin, a memory, a place, a long press) returns handled; the map's tap closes Layers
  and nothing else; `walkHearsEscape`'s other handlers wait for the sheet's own (they are `screenFocused`-gated, and the sheet, with no card
  open, is the one that lowers; none else is up with it).
- **Walk to** (XN6): `destinationFor`: walking, `navigation.goTo(dest)` (the walk's own route, NV10); ready, near with a fresh fix
  sets the destination (`chooseDest`, the "To <place>" line) with no walk started; far or no fresh fix, the card asks as the tab's does
  (0121): "Walk now" starts the walk in place with that destination (`startTo`), "When I get there" sets it (J4). Either way the sheet lowers
  and the screen does not change. Open in Maps as today (`useOpenInMaps`). A place too far to walk shows "When I get there" alone, as
  today, and sets it; the outing journey's "Start now" (`onStartFar`) is not offered (slice 2's).
- **Leaving.** `useFocusEffect` cleanup lowers the sheet, so Minimize, a tab or a page over the walk never leaves it up (XN12); Stop,
  or the screen unmounting, clears `sheetRide`.

## Judgment calls the plan makes (J1-J12), for the reviewers to rule on

- **J1 The pill's place while a navigation bar or the journey bar holds the top row.** The canvas draws no such state. The pill goes under the
  bar, right-aligned, in the column where the street chip and notices already sit, never squeezing the T42 bar. (A look the canvas did not
  show: the steward is asked whether it needs the owner before the build.)
- **J2 A town's card has no "See its neighborhoods" footer in this slice.** Its page is slice 2's; the tile says "Opens its card" and a
  tap on the selected town opens the area's card (the card a "?" on the tab's map opens for a town today).
- **J3 No magnifier and no "Plan an outing" in the sheet's header.** Both are slice 2's; drawing a control that does nothing would be a lie.
- **J4 The far question on the ready screen.** Near and fresh: Walk to sets the destination (the criterion). Far or aged: the tab's own
  question, "Walk now" starting the walk in place toward it, "When I get there" setting it. Walking: no question (the tab's own rule with a walk open).
- **J5 The ready map returns to "where it was" by a fit to the saved view's bounds**, at the ready padding: within a zoom level, not the
  exact camera (the renderers expose no set-camera, only fit and showPoint).
- **J6 (resolved by the owner's Silent 5, "Ride above the card (Recommended)")** The pills ride above the card at full height, in the stack's own column and z-order, with the footer clear.
- **J7 Pins, memories, places and the long press are inert while the sheet is up**; a tap on the map closes Layers only.
- **J8 The pill is disabled only while lowered** (a route found or previewed, a gap's way drawn, the walk stopping); raised, it always lowers, and those states lower the sheet.
- **J9 The hook is its own**, not lifted out of `explore.tsx` (above).
- **J10 The sheet springs in and unmounts at once on lowering**; no exit animation.
- **J11 The scale bar rides up with the stack** (`at.lift` added to its inset), so it stays above the sheet, and Layers above it (the canvas
  draws no scale bar raised).
- **J12 The card's body and footer clear the stack's column on the right at full height** (a 72 px right padding), where the canvas
  clears only its lower rows: scrolling content never passes under a capture button.

## Tests per criterion

| Criterion | Unit (`src/lib/__tests__/explore/sheet.test.ts`) | Journey `exploresheet` |
|---|---|---|
| XN1 | `XN1: the pill raises, a second tap, Back, Escape and a pull lower; a card closes first; nothing raises` | the pill, ink and `aria-expanded`, level with the chevron; tap, tap, Escape, drag; never raised by a fix or a map tap |
| XN2 | `XN2: the row is rowOf's over the sheet's places; unplaced with no position` | "Near you", the cards in order, the selected outlined, the strip's Start (ready) / numbers and Pause (walking) unchanged |
| XN3 | `XN3: a neighborhood draws its ring, a town its border, one name` | one `canvas`, one area point named (`data-selected`), the walker and the trace still drawn |
| XN4 | `XN4: the frame, follow, restore` | selecting moves the map (`data-zoom`/centre); a drag pans; lowered, following returns (walking) |
| XN5 | `XN5: the lift at the row, none and the edges covered at full` | each of camera, mic and note: its box above the sheet's top at the row, inside the card's at full; a real click on each reaches its handler (one tap) |
| XN6 | `XN6: Walk to by screen and distance` | ready: Walk to sets "To <place>" and the screen stays; walking: the route's bar shows; the far card asks; Open in Maps |
| XN7 | `XN7: the sheet's words carry no count` (and a source scan of the sheet's files) | the sheet's text holds no count and no "?" place |
| XN8 | (the geometry in core: the pill's and the sheet's boxes) | boxes at 320 and 390: nothing cut, nothing overlapping, the strip clear |
| XN9 | (the journey) | shots, ready and walking, row and card, 390 and 320; `carousel` and `atlas` green as the tab's smoke |
| XN10 | `UNTESTED` `device:`; the items in `NATIVE_UNVERIFIED.md` | |
| XN11 | `XN11: the status words, each state` | the empty states in the harness's offline and no-fix worlds |
| XN12 | `XN12: lowered, reset; leaving lowers` | Minimize lowers it; raised again, the first area is selected |

The journey seeds the longest names the sheet can meet (a town, a neighborhood and a street with long names) and a long destination line.

**The testing's size** (`docs/TESTING.md`, "Size the testing to the change"): a build. The new journey alone first; then `ready`, `walk` and
`launch` (the screen they share changed: the pill beside the chevron and Minimize, the top row's boxes, the stack's geometry; `walk`'s T42
bar measurements are the reason), and `carousel` and `atlas` (AtlasCard changed; the tab is unchanged). `npm test` alone, in the
background, once. The weekly full pass if due.

## Deferred, and why

The "?" marks and dots of the selected area, the neighborhood's own ground line and its complexes on the walk's map (not in XN3; the sheet's
map draws the ring or the border and the name); an exit animation; the exact camera return on ready; the pills over the full card. Each a
`[loop]` item in `docs/DEFERRED.md`'s sections for walk-screen and explore if the build leaves it.

## Native paths that will not run on a device

The sheet's pull (`PanResponder` over MapLibre RN's view, the horizontal row's scroll inside it), the riding stack against the home
indicator (`insets.bottom` in `barTop`), the fit and `follow` of the one native map with the sheet up, the `AtlasCard` inline on native, the
Back handler order with the sheet and the drawer. Items in `docs/NATIVE_UNVERIFIED.md` naming XN10, written in the build.

## Cost (`.claude/rules/performance.md`)

- **Reads.** Only `useAtlas`'s (the tab's own: near reads of z14 and z11 tiles, ring reads one at a time, `atlas_area` writes), only while
  the sheet is raised and the walk screen in front; n = at most 12 tiles (`ATLAS_RULES`). Nothing is read while it is down.
- **Per frame / per fix.** Nothing per frame. The walk screen already re-renders per fix; the hook adds none while the sheet is down
  (no subscription but `useStackLayout`'s two primitives, changed only by raising and lowering). While raised the screen renders with the
  atlas's state changes (selection, reads), as the tab does.
- **The map.** One `WalkMap`; area points are the tab's own markers (a dozen at most); no new source on native beyond the ring.
- **Harness.** `scripts/perf-walk.js`, three minutes, before and after with the sheet down (`render:walk`, `render:map`, heap, nodes), as
  G20's build did; and the journey asserts `render:walk` does not move over an idle second with the sheet down. A native cost is a device item.

## Actions (goal, situation, control, matrix row, how adjacent apps do it)

| Goal | How often, where | Control | Matrix row | Adjacent apps |
|---|---|---|---|---|
| See the areas around me without leaving the walk | a few times a walk, standing or walking slowly | the "Explore" pill, top right | 24 (a quick, scoped sub-task without losing context: a sheet with a grabber, one at a time; iOS's sits at a rest height, this one is raised by a labelled control) | Apple's search card over one map; Google's Explore sheet |
| Lower it and get back to the walk | after each look | the pill again, Back, Escape, a pull down | 23 (dismiss a sheet: a button, the system's Back, a swipe down) | Apple, Google: drag down |
| Pick an area | each look | a card in the row (a tap or its swipe) | none claimed (a card in a row: the sheet rows' own) | Apple's results card (not yet recorded) |
| Read an area | some looks | a tap on the selected card, full height | 24 (a larger detent) | Apple's place card (not yet recorded) |
| Head for it | the aim of the look | "Walk to" in the card's footer (accent, the one primary action) | none claimed (a card's primary action) | Apple's Directions button (not yet recorded) |
| Capture while it is up | any time | the stack, riding above the sheet | 22 (the primary action on a screen used while walking: one prominent, 44 pt or more) | none known (from memory, unverified: their sheets sit over the map's own controls) |

**Where the owner will look first:** the top right, mirroring the chevron, where the pill is drawn; what they see is the word "Explore" and the
compass, and on a tap the sheet from the bottom with their map still above it. **Defaults that make a control quieter:** none; the pill is
ink and labelled, at 44 pt. **Against precedent:** the captures riding above the sheet (no adjacent app has them) and the sheet that never
rises by itself (Apple's and Google's sheets are always up at a rest height): the first a Never line, the second the person on the move.

## Expectation lines (lens 0, decision 0236)

Area `walk-screen`. The ratified lines (E-walk-screen-2 to -5) are tested against; one line is drafted for the steward to check against
VISION's Never lines and the persona:

- **E-walk-screen-6** A person who goes out to notice, using the walk screen, would reasonably expect to look at the areas around them, and pick
  one to head for, without minimizing the walk. Check: pending until the journey exists (`exploresheet`), then `set-check`.
  Grounds: VISION "Who it is for"; adjacent-apps "Browse what is near from the map you walk on" (Apple Maps, verified; Google Maps, unverified).
  Serves: Earn; the sheet puts noticing where the walk is.
