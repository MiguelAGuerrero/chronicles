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
- **While walking and following:** it stops following as a pan does; Recenter brings it back.

Chosen as the build's own (named so the owner can overrule them; see the plan):

- **The glyph and the name:** Ionicons `scan-outline` (four corners: a frame), ink on the edge buttons' white disc; spoken "Show you
  and <the area's name>".
- **Its slot:** directly above Locate. On the tab the compass and Move map step one slot up while it is drawn; on the sheet a slot is
  added above Locate or Recenter, and Walk me back and the compass step one up while the sheet is up; the row's cap counts the
  third slot (`EDGE_REACH`).
- **On the sheet it is not drawn while an area's card is open at full height**, as the other edge buttons are under the card there.
- **The area's box:** a neighborhood's ring frame (`frameM`, as the sheet frames it), a town's border when known, else its frame
  (`frameM`), each with your dot in it.

## Mock-up

Not needed: one round icon button of the edge column's existing look beside its peers, a small element on two existing screens; no new
screen, sheet, dialog, flow, transition or component and nothing regrouped (`.claude/skills/mockup.md`, "When one is needed";
decision 0259; the brief's "Open for the owner"). The pictures at 390 and 320 px go in the report.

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

A person who was not told where to look finds it in the column of round buttons at the map's right edge, where Locate is: the button
directly above Locate, a frame's four corners in ink, named "Show you and <the area>" to a screen reader. It is drawn only while there
is something to frame (an area selected and your position known), so it appears beside the selected card's area on the map.

## Every surface, from the code (decision 0167)

The maps that select an area (`grep -rn "areaPoints=" src`; `selectKey` and `useExploreSheet`'s `select`):

| Surface | The button | Criterion |
|---|---|---|
| The Explore tab (`src/app/(tabs)/explore.tsx`), near you, a town's page, a look | yes, above Locate | YA1-YA3, YA5 |
| Navigate's Explore sheet raised, ready (`useReady`'s Locate below it) | yes, above Locate | YA1-YA3, YA5 |
| Navigate's Explore sheet raised, walking (Recenter's slot below it) | yes | YA1-YA5 |
| The sheet with an area's card open at full height | no: the edge column is under the card (XN15) | YA1 |
| Navigate with the sheet down, Chronicle's Map, the outing page, the replay | no: no area is selected there (the owner's call 2) | YA1 |

Locate's hosts (`grep -rn "<LocateButton" src`): the tab and `useReady`; both keep it unchanged (YA3).

## Criteria

- **YA1. Drawn only with something to frame, above Locate.** With an area selected and a position known (the tab's dot,
  `exploreDot`; the sheet's `youAt`), a round edge button is drawn directly above Locate (Recenter's slot on the walk) on the Explore
  tab and on Navigate's raised Explore sheet; with no position, or nothing selected, it is not, and on the sheet it is not drawn while
  an area's card is open at full height. Nothing else in the column overlaps it.
- **YA2. One tap frames both.** A tap fits the map once to one box around your position and the selected area's frame (a
  neighborhood's ring frame, a town's border when known, else its frame), with the screen's padding, so the dot and the whole area
  show (`data-bounds` holds both); the selection, the card and the row are unchanged.
- **YA3. No state.** The next selection, a card opened or closed, and Locate frame as today; a second tap fits the same box again.
- **YA4. On the walk.** On the walk screen while following, the tap stops following as a pan does and Recenter brings it back: with
  the sheet raised the camera does not follow (XN4) and the tap leaves it so; once the sheet is lowered the camera follows the walker
  again, as after a pan with the sheet up.
- **YA5. Quiet, named and reachable.** The button is the edge buttons' 44 pt white disc with an ink glyph, never the accent; it adds
  no number or distance anywhere; its spoken name is "Show you and <the area's name>"; it is a real tap target (nothing covers it)
  at 390 and 320 px, on the sheet at 320 x 568 too.

## Routes and data

No route, no stored field, no read: the box is computed from what each screen already holds (the dot, the selected area, the town
border already drawn). No migration, no host, no dependency.

## Deferred

- The native map's fit with the sheet up and while walking is not run on a phone (`docs/NATIVE_UNVERIFIED.md`).
- A town whose border arrives after the tap: the fit uses the frame known at the tap and does not refit later (the brief's unknown).

## Record

Not built yet.
