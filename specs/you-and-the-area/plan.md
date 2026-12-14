# Plan: one tap frames you and the selected area together (YA1-YA5, G35)

Dec 13, 2026. Built under `/tend inbox G35 yes` (`slice you-and-the-area --from=G35`). The base: `node scripts/tend.js base explore map`
reads "lands on a rough base: explore (a change since its sweep added a screen or a control (323bcea, db7c6ba, e51f4e9, d14f6fa))" and
"lands on a rough base: map (a change since its sweep added a screen or a control (b9fc26b))": resets by new controls, no open medium
or high named. The slice builds only its own criteria.

## Files to touch (eight source files, one new; after the steward's review)

| File | Layer | What |
|---|---|---|
| `src/lib/atlas/sheet.ts` | core | `youAndArea(you, area, border)`: the box (YA2); `youAndAreaShown({ you, selected, card, spot })` (YA1); `youAndAreaLabel(name)` (YA5); `edgeReach(slots)`, `sheetEdgeSlots({ frame, back, turned })` and `rowHeight`'s `edgeSlots`: the row's cap counts the column's real top, four slots walking with Walk me back and the compass both drawn, three with one of them, never fewer than the two it kept (YA5, steward 1; at the build a flat three cut the 390 x 844 row by 16 px, so the count follows what is drawn) |
| `src/lib/stackSlots.ts` | core | `ColumnSlot` is `EdgeSlot` or `frame`; `edgeIndex(slot, sheetUp)`: `frame` is 1, and while the sheet is up `back` and `compass` step one up (YA1); `EDGE_INDEX` unchanged (the sheet down) |
| `src/components/walk/layout.ts` | view | `edgeBottom` reads `edgeIndex(s, sheetUp)` |
| `src/components/atlas/YouAndAreaButton.tsx` (new) | view | the round edge button (LocateButton's look), `testID="you-and-area"`, `data-box` (web) holding the box it fits, for the journey |
| `src/lib/atlas/useExploreSheet.ts` | view | `frameBoth()`: one more fit by the same `nonce` and `fitKey`, its box held only for that nonce, so any later selection or card change fits the area as today (YA2, YA3); returns `both: { box, label } | null` |
| `src/components/walk/ExploreSheet.tsx` | view | draws the button as the sheet's sibling at `edgeBottom('frame')`, `zIndex: Z_ORDER.aboveSheet`, not at full height (YA1) |
| `src/app/walk.tsx` | view | passes the sheet `edge: { back, turned }` (Walk me back drawn, the compass drawn), the turn read as a boolean (`useStore(bearing, showsCompass)`), so the screen renders only when the compass comes or goes (steward 1) |
| `src/app/(tabs)/explore.tsx` | view | draws the button at `bottom: 64` (above Locate's 8) while shown, not while a spot is open (steward 3); the compass and Move map one slot (56) up whenever an area is selected and Locate is in the column (`finding.edgeLocate`; steward 4, the owner's "Steady once selected"); a tap is `setFit` with the box and `framed.current = readerTook(...)`, as a neighborhood's selection marks the reader's camera (YA2, YA3) |

`useReady.tsx` does not change, and `walk.tsx` only by the prop above: their edge buttons read `at.edgeBottom`, which shifts in `layout.ts`. Tests, the journey
and `scripts/features.js` apart. `npm run book:files -- HEAD --max-src 8` before each commit.

## Data

None: no truth, no cache, no migration, no IndexedDB version. The box is computed from what each screen holds.

## Tests per criterion

New feature folder: none; the explore feature's (`src/lib/__tests__/explore/youAndArea.test.ts`, new) and a new journey
`scripts/e2e/journeys/youandarea.js` (the tab and the sheet, ready and walking, 390 x 844 and 320 x 568), added to `explore`'s
journeys in `scripts/features.js`.

| Id | Unit (`youAndArea.test.ts`) | Journey (`youandarea`) |
|---|---|---|
| YA1 | `YA1: drawn only with an area selected, a position, and no card at full height`; `YA1: the frame slot is above Locate, and the sheet lifts Walk me back and the compass one slot` | `YA1: ...` the button above Locate with nothing overlapping it on the tab and the sheet; absent with no position (a page with geolocation refused); `YA1: walking with the sheet raised, the button is the column's lowest button and nothing overlaps it, with and without Recenter`; `YA1: not drawn while a long-pressed spot is open on the tab`; `YA1: Move map holds its place on the tab when the position arrives after a selection` |
| YA2 | `YA2: the box holds you and a neighborhood's ring frame`, `... a town's border when known, else its frame` | `YA2: one tap frames the dot and the selected town together (data-bounds holds data-box and data-walker); the selection and the row unchanged` |
| YA3 | (no core state to test) | `YA3: a second tap fits the same box; selecting another card frames that card as today (data-bounds no longer holds you)` |
| YA4 | `YA4: with the sheet raised the walk map does not follow` (`followWhile`, the existing rule, named) | `YA4: on the walk, after the tap the camera stays on the box while the sheet is up, and follows the walker again once lowered` |
| YA5 | `YA5: the name says you and the area in words, with no digit the name lacks`; `YA5: the reach counts the column's real top: four slots walking with Walk me back and the compass, never fewer than two` | `YA5: walking at 320 x 568 with the map turned, the compass, Walk me back and the button are clear of the pill's row`; `YA5: ...` 44 pt, ink glyph on white (no accent), reachable (a trial click) at 390 and 320 x 568, pictures `youandarea-tab-390`, `-320`, `youandarea-sheet-390`, `-320x568`, `youandarea-walk-390` |

Each unit test is written first as a todo (`{ todo: 'test first' }`), committed alone, then made real with its code; each is seen failing
with its wiring reverted.

## The testing's size

**flow** (`docs/TESTING.md`, "Size the testing to the change"): a new journey (`youandarea`, about 3-4 minutes) and `launch` (the
smoke) before publishing. Found by grep for what moves: `edgeBottom('back'|'compass')` hosts are `walk.tsx` (Walk me back, the
compass) and `useReady` (Locate); with the sheet up they step one slot up. The `exploresheet` journey measures the riding column and
the row's cap (XN13) and the walk's Walk me back: it holds changed geometry, so it runs too (about 6 minutes). Journeys run before
publishing: `youandarea`, `exploresheet` and `launch`. The tab's compass and
Move map step up only while the button is drawn: `freelook` presses Move map by test id (no position check found by grep:
`grep -n "move-map" scripts/e2e/journeys/*.js` at the build), so it is left to CI and the weekly pass unless the grep finds a
position read.

## Deferred

- The native map's fit and the following pause on the native walk map: never run on a phone (`docs/NATIVE_UNVERIFIED.md`, "Explore in
  Navigate", one item).
- A town border arriving after the tap is not refit (the brief's unknown, accepted).

## Native paths

No native-only code. `WalkMap.native.tsx` takes the same `fitBounds`/`fitKey`/`fitPadding` on both screens; the fit with the sheet up
and walking is unverified on a device.

## Cost

Reads and writes nothing. Per tap: one bounds union (O(1)) and one fit. Per render: `youAndAreaShown` (O(1)) and, on the sheet, the
town's border already computed (`townFrame` over the drawn set, as the tab already does at a selection). Nothing per frame or per fix
beyond a memo keyed on the selection, the dot and the border. Harness: none needed ("device only" for the native fit).

## The actions (goal-to-control)

| Goal | How often, where | Control | Matrix row (`docs/research/ui-references.md`, section 2) | Adjacent apps |
|---|---|---|---|---|
| See where the selected area lies from me | now and then, standing or walking, one hand, a glance | a round icon button in the map's edge column, above Locate | none: section 2 has no row for a map's camera action; the app's own is the edge column (`.claude/rules/walk-screen.md`, "One geometry for both states": "the 44 pt edge buttons sit above them in the same column (Locate on the ready screen where Recenter sits on the walk, then walk me back, then the compass"), a 44 pt disc with its own container (`ui-patterns.md`'s exception: "an exception needs a container and 3:1 contrast") | Apple Maps: Overview, one tap on the route card or a mode button; Google Maps: a voice command only |

**Against precedent:** Apple's Overview comes with a button back (Turn-by-Turn); this one has none, by the owner's call 3: the next
selection, Locate, and lowering the sheet walking, each frame as today. Apple frames a route; there is no route here, so the box is
you and the area.

**Where the owner will look first:** at the map's right edge, beside Locate, while a card is selected. They see a white disc with a
frame's four corners, above Locate.

**Defaults that make it quieter** (the owner may overrule each): no word under or beside the icon (the edge buttons have none); the
ink glyph, never the accent; not drawn while the sheet's card is open at full height; not drawn on Navigate with the sheet down.

## The steward's review (Dec 13) and the rulings (Dec 14)

Report: go to tests. Accepted 5, deferred 0, rejected 0:

1. (medium) The walking column is four slots high with Walk me back and the compass both drawn; `edgeReach` counts the real top
   (above). Test: "YA5: walking at 320 x 568 with the map turned, the compass, Walk me back and the button are clear of the pill's row".
2. (medium) On the walk with the sheet raised Recenter is often not drawn: the wording is "the lowest free slot above the stack on
   the walk, above Recenter when it is drawn". Test: "YA1: walking with the sheet raised, the button is the column's lowest button and
   nothing overlaps it, with and without Recenter".
3. (low) Not drawn while a long-pressed spot is open on the tab (`spot` into `youAndAreaShown`). Test: "YA1: not drawn while a
   long-pressed spot is open on the tab".
4. (low) On the tab the compass and Move map step up whenever an area is selected and Locate is in the column (the owner's "Steady
   once selected"). Test: "YA1: Move map holds its place on the tab when the position arrives after a selection".
5. (low) The glyph `scan-outline` stays the build's call; pictured at 390 on the tab and the sheet (`youandarea-tab-390`,
   `youandarea-sheet-390`) with a fallback named in the report (a frame with the dot inside).

Call 3 below is ruled by the owner's "Lowering is enough": YA4 reworded, nothing new built (XN4 unchanged).

## Judgment calls for the steward

1. **The slot and what moves.** The column above Locate is not empty: on the tab the compass (while the map is turned, 64) and Move
   map (120) sit above Locate (8); on the sheet Walk me back (`back`, slot 1, walking away from the start) and the compass (slot 1 on
   the ready screen while turned, slot 2 walking beside Walk me back). Recommended: the button takes the slot directly above Locate,
   and what sat above steps one slot up while it is drawn (the tab) or while the sheet is up (the sheet, so the column does not shift
   as a selection or a fix comes and goes). The alternative, the button at the column's top (nothing moves), puts it two or three slots
   away from Locate, with a gap at 64 whenever the map is north-up.
2. **The row's cap.** `EDGE_REACH` (116) counts two edge slots, so `rowHeight` keeps Locate and one more clear of the pill's row.
   Recommended: count three (172): on a 390 x 844 phone the row's content is under the cap either way (nothing changes); on a short
   phone the row scrolls inside 56 px sooner, and the walking column (Recenter's slot, the button, Walk me back) stays under the pill's
   row; at 320 x 568 the row is at `MIN_ROW` (88) and the column's top is measured in the journey against the pill.
3. **YA4's meaning, measured.** With the sheet raised the walk map already does not follow (`follow` is null while `exploreUp`,
   `followWhile`), a pan with the sheet up does not set `following` false (`onUserMove` ignores it), and Recenter is not drawn (it
   draws only while `following` is false); lowering the sheet follows again. So "stops following as a pan does; Recenter brings it
   back" is met by the tap being one more sheet fit: following is held while the sheet is up, and lowering the sheet (Recenter's own
   action is `lowerExplore` and `setFollowing(true)`) brings it back. Recommended: build nothing more for YA4 and check it in the
   journey; the alternative (the tap sets `following` false, so after lowering the map stays on the box until Recenter) changes what
   lowering the sheet does (XN4), beyond the approved shape.
4. **On the sheet, the town's border.** The sheet frames a town by `frameM` (0.6 of its reach) at a selection, never by its border;
   the entry's criterion 2 says "a town's border when known else its frame". Recommended: the box uses the drawn border when the sheet
   has it (`townFrame(drawn, tintedId)`), as the tab's selection does, else `frameM`; the selection's own fit is unchanged (XN4).
5. **The name:** "Show you and Fox Point" (the area's name) rather than a fixed "Show me and the area": it says what the tap will
   frame. A name in a label is a word, not a count.

## Expectation lines (lens 0)

`explore` has three proposed lines, awaiting the owner (E-explore-1..3); none is about this job, and `node scripts/walks.js lens
explore` lists no walk's reach. By `expectations.md`, step 3, nothing more is drafted and no line is amended; the lines are judged
provisionally at the close.
