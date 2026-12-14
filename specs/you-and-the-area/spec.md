<!-- Repo first: from the owner's proposal G35 (docs/STATUS.md, "Next evolutions"; filed 2026-12-12 by /investigate from the owner's
     own ask, brief docs/research/selection-relative-to-me.md), answered yes in person 2026-12-13 ("G35 then G34 (Recommended)"),
     built under `/tend inbox G35 yes`. Not a tab of the concept doc (https://claude.ai/artifact/6P9aUdZJAdReBi6yFVtwa7). No decision
     is amended: EC5, XN4 and fix locate-selection stand. -->

# One tap frames you and the selected area together (YA)

Dec 13, 2026 · the owner

Selecting an area on Explore frames the area alone (EC5, XN4), and Locate frames you alone. A walker heading somewhere who wants to
see where the selected area lies from them has to pinch out, look, and pinch again, on a map one finger cannot pan. This slice adds
one quiet round button in the edge column, above Locate, on the two maps that select areas: the Explore tab and Navigate's raised
Explore sheet. One tap fits the map once to a box around your dot and the selected area. Nothing is kept: the next selection, a card
and Locate frame as they do today.

## Vision

```
Idea: on Explore and Navigate's Explore sheet, a way to zoom out until the map holds both my dot and the selected area.
Verb: Earn (it shows the walker where an area lies from where they stand, so they can choose to head for it)
Touches: Always "Restraint in motion, colour and copy" (one icon button, the camera's own ease, no accent); Never "Tallies" (no count or number added; the card's distance in words stays as is); decisions 0124 EC5 and XN4 (a selection frames the area: kept), fix locate-selection (Locate: kept), 0092/0124 (one finger never pans Explore's map: why a tap is needed).
Verdict: aligned
Shape: as asked: one edge button, one fit, no state
Precedent: Apple Maps' Overview zooms out to the whole route, start to destination (support.apple.com, iOS 27 and 14, read Dec 12, partly as a summary, verified); Google Maps' help has none on the page (verified absence).
Criteria: YA1-YA5.
Open: none
```

(The gate is the entry's: G35's `/vision` block, from the owner's `/investigate` and their answer; it was not run again.)

## Decisions

The owner's calls, Dec 12 (`/investigate`, AskUserQuestion, every answer the recommended one), and their yes, Dec 13 ("G35 then G34
(Recommended)"):

- **The shape:** a new edge button beside Locate (not Locate itself, not every selection, not an edge arrow).
- **Where:** both area maps, the Explore tab and Navigate's Explore sheet, built once in core.
- **A second tap:** nothing new, one-shot, no state (not Apple's Overview and Turn-by-Turn pair).
- **While walking and following:** it stops following as a pan does; Recenter brings it back. Read with the owner's answer of Dec 14
  (below): the camera stays on the box while the sheet is up; lowering the sheet, as Recenter does, follows the walker again.

The owner's answers to the steward's two Silent questions at the plan review, Dec 14 (AskUserQuestion), verbatim:

- "When you said 'Recenter brings it back' while walking, did you mean the framed view should stay after you lower the sheet until
  you tap Recenter, or is lowering the sheet, which already follows you again, enough?": "Lowering is enough (Recommended)".
- "On the Explore tab, should the compass and Move map keep their place when the new button comes and goes, leaving a gap above
  Locate, or move up only while it is drawn?": "Steady once selected (Recommended)".

The owner's answers at the review of the build, Dec 14 (AskUserQuestion, with the pictures youandarea-tab-320x568,
youandarea-walk-320x568 and youandarea-tab-390), verbatim:

- To the second column at 320 x 568 (the edge slots past the column's top standing in a column to its left, `edgePlace`): "Keep the
  second column (Recommended)".
- To the glyph (Ionicons `scan-outline`, four corners): "Keep the four-corner frame (Recommended)".

Chosen as the build's own (named so the owner can overrule them; see the plan):

- **The glyph and the name:** Ionicons `scan-outline` (four corners: a frame), ink on the edge buttons' white disc; spoken "Show you
  and <the area's name>".
- **Its slot:** on the tab, directly above Locate; the compass and Move map step one slot up whenever an area is selected and Locate
  is in the column, so they hold their place as the position comes and goes (the owner's "Steady once selected"). On the sheet, the
  lowest free slot above the stack, above Locate on the ready screen and above Recenter when it is drawn on the walk; Walk me back
  and the compass step one up while the sheet is up; the row's cap counts the column's real top: four slots while walking with
  Walk me back and the compass both drawn, three with one of them, and the two it always kept with Locate and the button alone
  (`sheetEdgeSlots`), so a tall phone's row stays whole on the ready screen.
- **On the tab it is not drawn while a long-pressed spot is open**, as Locate gives its place to the spot's card then.
- **On the sheet it is not drawn while an area's card is open at full height**, as the other edge buttons are under the card there.
- **The area's box:** a neighborhood's ring frame (`frameM`, as the sheet frames it), a town's border when known, else its frame
  (`frameM`), each with your dot in it.

## Mock-up

Not needed: one round icon button of the edge column's existing look beside its peers, a small element on two existing
screens; no new screen, sheet, dialog, flow, transition or component (`.claude/skills/mockup.md`, "When one is needed"; decision 0259;
the brief's "Open for the owner"). The build did regroup the edge buttons at 320 x 568 (the second column, YA5): that regrouping was
shown to the owner in pictures at the review (youandarea-tab-320x568, youandarea-walk-320x568, youandarea-tab-390) and kept, Dec 14
("Keep the second column (Recommended)"; decisions 0252, 0259).

## How adjacent apps do it

The job: see where a chosen place lies from you (`docs/research/adjacent-apps.md`, "See where a chosen place lies from you (Earn)").

- **Apple Maps** (iOS 27): "You can zoom out to see your entire route onscreen, from the starting point to the destination"; an
  "Overview Mode button" shows it, a "Turn-by-Turn Mode button" goes back. Source:
  https://support.apple.com/en-ie/guide/iphone/iph1b3553719/ios , read Dec 12, partly as a summary. **Verified**.
- **Apple Maps** (iOS 14): walking or transit, "Tap the route card at the bottom of the screen, then tap Overview." Source:
  https://support.apple.com/guide/iphone/overview-route-directions-a-list-iphd18fd55e5/14.0 , read Dec 12, partly as a summary.
  **Verified**.
- **Google Maps** (Android): the navigation help page has no overview of the whole route; "Show route overview" is a voice command.
  Source: https://support.google.com/maps/answer/3273406?hl=en , read Dec 12 (the absence verified); the voice command from a search
  summary. **Unverified**.

Both of Apple's overviews are a route's, start to destination, and come with a button back. Chronicles has no route to a selected
area, so the shape keeps the overview's one tap and zoom out, framed on you and the area, and needs no button back: the next
selection, Locate and (walking) lowering the sheet each frame as today (the owner's call 3).

## Where it is found (the finding criterion, decision 0167)

A person who was not told where to look finds it in the column of round buttons at the map's right edge, where Locate is: on the tab the button
directly above Locate; on the walk the lowest free slot above the stack, above Recenter when it is drawn; a frame's four corners in ink, named "Show you and <the area>" to a screen reader. It is drawn only while there
is something to frame (an area selected and your position known), so it appears beside the selected card's area on the map.

## Every surface, from the code (decision 0167)

The maps that select an area (`grep -rn "areaPoints=" src`; `selectKey` and `useExploreSheet`'s `select`):

| Surface | The button | Criterion |
|---|---|---|
| The Explore tab (`src/app/(tabs)/explore.tsx`), near you, a town's page, a look | yes, above Locate | YA1-YA3, YA5 |
| Navigate's Explore sheet raised, ready (`useReady`'s Locate below it) | yes, above Locate | YA1-YA3, YA5 |
| Navigate's Explore sheet raised, walking (above Recenter's slot, Recenter drawn or not) | yes | YA1-YA5 |
| The Explore tab with a long-pressed spot open | no: the spot's card holds Locate's place | YA1 |
| The sheet with an area's card open at full height | no: the edge column is under the card (XN15) | YA1 |
| Navigate with the sheet down, Chronicle's Map, the outing page, the replay | no: no area is selected there (the owner's call 2) | YA1 |

Locate's hosts (`grep -rn "<LocateButton" src`): the tab and `useReady`; both keep it unchanged (YA3).

## Criteria

- **YA1. Drawn only with something to frame, above Locate.** With an area selected and a position known (the tab's dot,
  `exploreDot`; the sheet's `youAt`), a round edge button is drawn directly above Locate on the Explore tab and on Navigate's raised
  Explore sheet ready, and in the lowest free slot above the stack on the walk, above Recenter when it is drawn; with no position, or
  nothing selected, it is not; on the tab it is not drawn while a long-pressed spot is open, and on the sheet not while an area's card
  is open at full height. Nothing else in the column overlaps it. On the tab the compass and Move map step one slot up whenever an
  area is selected and Locate is in the column, so they hold their place when the position arrives after a selection.
- **YA2. One tap frames both.** A tap fits the map once to one box around your position and the selected area's frame (a
  neighborhood's ring frame, a town's border when known, else its frame), with the screen's padding, so the dot and the whole area
  show (`data-bounds` holds both); the selection, the card and the row are unchanged.
- **YA3. No state.** The next selection, a card opened or closed, and Locate frame as today; a second tap fits the same box again.
- **YA4. On the walk.** On the walk screen while following, the camera stays on the box while the sheet is up; lowering the sheet,
  as Recenter does, follows the walker again (the owner's answer, Dec 14: "Lowering is enough"). Nothing new is built: with the
  sheet raised the camera does not follow (XN4, unchanged) and the tap leaves it so.
- **YA5. Quiet, named and reachable.** The button is the edge buttons' 44 pt white disc with an ink glyph, never the accent; it adds
  no number or distance anywhere; its spoken name is "Show you and <the area's name>"; it is a real tap target (nothing covers it)
  at 390 and 320 px, on the sheet at 320 x 568 too, where walking with the map turned the compass, Walk me back and the button stay
  clear of the pill's row.

## Routes and data

No route, no stored field, no read: the box is computed from what each screen already holds (the dot, the selected area, the town
border already drawn). No migration, no host, no dependency.

## Deferred

- The native map's fit with the sheet up and while walking is not run on a phone (`docs/NATIVE_UNVERIFIED.md`).
- A town whose border arrives after the tap: the fit uses the frame known at the tap and does not refit later (the brief's unknown).
- At 320 x 568 with nothing selected, the frame button's reserved slot leaves a hole in the first column (`docs/DEFERRED.md`, the
  review's auditor 4, low).
- At 320 x 568 with the sheet up, a stack of pills (a memo's toast and Add to this moment, a discarded memo, the storage line) covers
  the second column's buttons; keeping the pills left of it pushes them off the screen (`docs/DEFERRED.md`, the review's auditor 5,
  low).

## Record

Built Dec 14, 2026 under `/tend inbox G35 yes` (branch `tend/inbox-20261213-1611`), web verified by the e2e; native never run on a
phone (`docs/NATIVE_UNVERIFIED.md`, "Explore in Navigate", one item).

- **YA1-YA5:** passed: `src/lib/__tests__/explore/youAndArea.test.ts` (14 tests) and the `youandarea` journey (34 checks, the tab, the
  sheet ready and walking, 390 x 844, 320 x 700 and 320 x 568); each criterion's todo came first (`check:test-first`).
- **The build's review (the auditor and the ux-reviewer, Dec 14; rulings Dec 14):** accepted 6 (fixed as you-and-the-area audit 1-3:
  the edge slots count from the top column's bottom, so none stands over the web notice; the fit of you and the area pads by the
  columns drawn and the stack, 8 clear of your dot; the tab counts its slots for the row of cards, so Move map does not jump columns as
  they arrive; and the unit tests' vacuous check and the base's column), deferred 2 (auditor 4 and 5, low, above), rejected 0; the
  second column and the glyph went to the owner and were kept (Decisions).
- **The plan review (the steward, Dec 13; rulings Dec 14):** accepted 5, deferred 0, rejected 0 (the plan's "The steward's review"). The
  owner's two answers of Dec 14 are recorded under "Decisions" above.
- **Found at the build:** a flat three-slot cap cut the 390 x 844 ready row by 16 px, so the cap counts the column's real top
  (`sheetEdgeSlots`: two, as before, with Locate and the button alone); at 320 x 568 only two edge slots fit under the pill's row at the
  row's least height, so the slots past it stand in a second column to the left (`edgePlace`); on the tab your dot at the box's edge
  sat under the edge column, so that fit pads its right side clear of it.
- **Deferred:** the native fit (above); a town's border arriving after the tap is not refit; the review's auditor 4 and 5 (above).
- **The base:** `node scripts/tend.js base --here explore map` reads both areas rough by resets (controls added), this slice's
  commit among explore's; nothing above low is open that was not: left explore and map no rougher.
