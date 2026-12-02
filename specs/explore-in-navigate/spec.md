<!-- Repo first: from the owner's proposal G15 (docs/STATUS.md, "Next evolutions"; filed 2026-11-22 from the owner's /investigate, decision 0258),
     answered yes in person (2026-12-02: "Build it now (Recommended)", the first slice of three), built under `/tend inbox G15 yes`.
     Not a tab of the concept doc: it moves Explore's atlas onto the walk screen, over the walk's own map. -->

# Explore in Navigate: a sheet over the walk's own map (XN)

Dec 2, 2026 · the owner

The owner, Nov 22 (/investigate): "The navigate and explore pages should be merged into one, with the explore being a full-width dialog
that can be triggered from the navigate view." Asked what they meant: "if you want to explore the area that you're in, you have to minimize
the walk and then open up the Explore tab. Whereas it seems more intuitive and immersive if the Explore functionality is accessible while
you are in the Navigate. Whether that be to suggest a tour, or suggest a walk, or just scope out points of interest in your area."

The brief is `docs/research/explore-in-navigate.md`; decision 0258 holds the owner's calls. This is **slice 1 of three**: the pill and the
sheet on the walk screen, ready and walking, holding "Near you", the row of area cards and an area's card, over the walk's own map, with
Walk to in place. Slice 2 (town pages and the Towns pill, search, Plan an outing and the walk planner from the sheet) and slice 3 (the
Explore tab removed) are not this slice's; **the Explore tab stays exactly as it is** (`src/app/(tabs)/explore.tsx` is not touched).

**Done when:** on a walk in progress, at 390 px, the owner can see the areas around them, open one and set it as where the walk goes,
without minimizing the walk or leaving the walk screen; the walk's trace, the walker and the capture stack stay in view the whole time.

## Vision

```
Idea: "if you want to explore the area that you're in, you have to minimize the walk and then open up the Explore tab … more intuitive and
immersive if the Explore functionality is accessible while you are in the Navigate." Reshaped with the owner: the Explore tab removed
(slice 3), Explore a full-width sheet raised from the walk screen, ready or walking, over the walk's own map.
Verb: earn (VISION: Earn is "Explore, Navigate", help the walker notice; the merge puts noticing where the walk is).
Touches: Always, "Capture is one tap away on every screen you walk or capture from"; Never, "A capture behind a menu, a drawer or an extra tap";
Never, tallies, "No counts on Explore (NV14)"; Never, "A card or screen that lists what is left to find" (0230) and "Who it is for": "not
tourists working through a list"; Never, nagging; Always, "A route is a suggestion"; Always, "Restraint". Decisions amended: 0112, 0124 (the
swipe on the map, for the sheet), 0076's way back (slice 3); kept: 0076's one screen, NV4, NV10.
Verdict: aligned if reshaped
Shape: as asked, with: the sheet opens only on a tap; the captures stay one tap away at every height; Explore's rules carried into the sheet
(no count, no list of what is left, no unfound place named).
Precedent: Apple Maps' search card over its one map (verified); Google Maps' Explore sheet over the same map (unverified); AllTrails' two
tabs, the split this leaves (unverified).
Criteria: the sheet opens only from its control; with the sheet at any height camera, mic and note are one tap and uncovered; no count; no
list of places to find; Walk to sets the destination in place or routes the open walk; one live map.
Open: none (the look went to the mock-up, approved).
```

## Decisions

The owner's calls, in order (decision 0258, `docs/decisions/0258-explore-in-navigate.md`):

- **A sheet over the walk's own map**, not a full-screen dialog with a map of its own (the owner, Nov 22).
- **The Explore tab is removed**: "Remove it (Recommended)", last, in slice 3 (the owner, Nov 22).
- **The sheet holds all of Explore**, ready and walking alike: "All of it (Recommended)" (the owner, Nov 22); this slice holds the row and an area's card.
- **With the sheet up, the map pans freely and the row steps by its own swipe**: "Map pans; row steps itself (Recommended)" (the owner, Nov 22); amends
  0124's swipe on the map for the sheet.
- **The look, as drawn**: "Approve as drawn (Recommended)" (the owner, Nov 22), the canvas `docs/mockups/explore-in-navigate/`.
- **"Build it now (Recommended)"** (the owner, in person, 2026-12-02): the whole slice 1 of three, this one.

## Mock-up

Drawing: https://claude.ai/artifact/BYDBWTYdQdvDimi8LLQ8gv (docs/mockups/explore-in-navigate/)
Approved: with G15, "Approve as drawn (Recommended)" (the owner, 2026-11-22).

What the build draws that the canvas does not, each a judgment call put to the reviewers (the plan lists them, J1-J12): the pill's place while a
navigation bar or the journey bar holds the top row; the slice's row without the magnifier and "Plan an outing" (slice 2's) and a town's card
without its "See its neighborhoods" footer (a town's page is slice 2's); the strip's scale bar riding up with the stack.

## How adjacent apps do it

The job: look at what is around you, pick a place and head for it, without leaving the map you are on. As `docs/research/adjacent-apps.md`,
"Browse what is near from the map you walk on", records them (Nov 22).

- **Apple Maps** (iOS 15 guide): nearby places start from the search card's "Find Nearby" categories over the one map; "swipe up on the
  information card to see all results", and "drag the map to another area … then tap Search Here". Source:
  https://support.apple.com/en-asia/guide/iphone/iphbaf51b2c0/15.0/ios (read Nov 22, partly as a summary). **Verified**.
- **Google Maps** (Android, iOS, 2024-25): the Explore tab's content is a sheet over the same map, which can be lowered but not hidden; the tab
  itself stays (Explore, You, Contribute). Source: 9to5google, "Google Maps redesign sheets" (Jan 21, 2025) and the bottom-bar redesign (Jul 31,
  2024), from a search summary. **Unverified**.
- **AllTrails** (iOS, Android): Explore (find trails, list or map) and Navigate (record an activity) are separate tabs; a trail is followed by
  opening it from Explore and tapping Start, or from Navigate with "Add route". Source: support.alltrails.com, "Understanding the AllTrails App"
  and "Using the Navigate feature", from a search summary. **Unverified**. The split this leaves (0258).

This shape follows the first two (one map, a card over it) and departs from the third. Where it departs from Apple's and Google's sheets: it
never rises by itself and is raised by a control that says its word (the person on the move; "nothing raises it by itself"), and the
captures ride above it (a Never line, "a capture behind a drawer").

## Every surface (decision 0167)

From the code (`grep -rn "useStackLayout\|<CaptureStack\|<AtlasCard\|<AtlasCarousel" src`):

- **The walk screen, ready** (`app/walk.tsx` with `components/walk/useReady.tsx`): the pill beside the chevron, the sheet, the map's area
  drawing, the stack and Layers riding above the sheet, Walk to setting the destination: XN1-XN9.
- **The walk screen, walking** (`app/walk.tsx`): the pill beside Minimize (below the bar while a navigation bar or the journey bar holds the
  row), the sheet, the stack riding above it, Walk to routing the walk (NV10): XN1-XN9.
- **The capture stack's other hosts** (`components/MomentBar.tsx`, the ready screen's own; `components/planner/PlannerCapture.tsx`, the
  planner's; `components/RecordingBar.tsx`, the bar's, which uses no `useStackLayout`): the lift is the sheet's alone, so the planner and the bar
  never move (XN5 names the check).
- **The ready bar and the pills** (`components/walk/ReadyBar.tsx`, `AddToMomentPill.tsx`): the strip never moves; the pills ride with the stack (XN5).
- **The area's card** (`components/atlas/AtlasCard.tsx`): hosted by the Explore tab (unchanged: a full-screen drawer or a side panel) and now
  by the sheet, inline.
- **The Explore tab** (`app/(tabs)/explore.tsx`): unchanged in this slice (XN9).
- **Not here, and why:** the town page, the search, Plan an outing and the walk planner (slice 2); the long press's What's here with the sheet up
  (slice 2: a long press on the map does nothing while the sheet is up, as a pin's tap does nothing); the Explore tab's removal (slice 3).

## Criteria

G15's ten, in its words, numbered with the slice's prefix, and the states they imply.

1. **XN1** The walk screen, ready and walking, shows an ink "Explore" pill at the top right (44 pt, the compass glyph, `aria-expanded`); a tap
   raises the sheet, a second tap, a pull down, Back and Escape lower it (a card open in it closes first); nothing raises it by itself. A person
   who was not told where it is finds it from the screen: the word "Explore" and the compass, level with the chevron at the opposite corner.
2. **XN2** Raised, the sheet holds "Near you" and the row of area cards in Explore's order (`rowOf`), the selected card outlined, as drawn; the
   strip below it is unchanged (Start, or the walk's numbers and Pause).
3. **XN3** The walk's map draws the selected area's ring (a town: its border) and names only it; the walker, the trace and any route stay drawn;
   one live map, no second canvas (NV4).
4. **XN4** Selecting a card, by a tap or the row's own swipe, eases the walk map to that area; one finger on the map pans it (0258); lowered, the
   camera follows again (walking) or returns to where it was (ready).
5. **XN5** At the row's height the capture stack and Layers ride above the sheet's top edge; with an area's card at full height the camera, mic and
   note float at the right edge over it; each is one tap at every height.
6. **XN6** A tap on the selected card opens the area's card at full height in the sheet; Walk to sets the destination on the ready screen without
   leaving it, or routes the open walk (NV10); a far Walk to asks as today (0121); Open in Maps as today.
7. **XN7** The sheet shows no count of places, areas or finds, never names an unfound place, and lists no places left to find (AT7, NV14).
8. **XN8** At 320 px nothing in the sheet, the pill or the strip is cut or overlaps (the drawn 320 board).
9. **XN9** A journey for the sheet, ready and walking, pictures each state at 390 and 320; the Explore tab is unchanged in this slice.
10. **XN10** The sheet's pull and the riding stack on MapLibre RN are recorded in `docs/NATIVE_UNVERIFIED.md`.

The states the ten imply (added, nothing a person can newly do):

11. **XN11** With no area to show the sheet's row is one status card in the Explore tab's own words, never blank: reading ("Reading the map around
    you…"), a failed read ("Couldn’t read the map. It will try again in a moment."), none named ("No towns are named on the map here."), no
    position ("Find where you are to see the areas around you."); with no position the cards say no distance and no "You’re here" (AT1, YH5).
12. **XN12** Lowered, the sheet and its card are gone and its reads stop; raised again it starts at the row with the first area selected; leaving
    the walk screen (Minimize, a tab, a page over it) lowers it. With the sheet up, a tap on the map closes the Layers panel and nothing else; a
    pin's tap and a long press do nothing (slice 2 gives the press its What's here).

## Not in this slice

Slice 2: town pages and the Towns pill, search, Plan an outing, the walk planner from a kind, the long press's What's here with the sheet up.
Slice 3: the Explore tab removed (two tabs, `/explore` to the walk screen with the sheet up, the journeys moved off `tab-explore`, `launch`'s tab
check, `docs/expectations/tabs.md`, PRODUCT). Not built here, recorded in `docs/DEFERRED.md` if met: the "?" and dots of the selected area on the
walk's map, the neighborhood's own ground line and its complexes (Explore's map draws them; the sheet's map draws the ring or the border and the
name, as XN3 says).

## Tests

Unit, `src/lib/__tests__/explore/sheet.test.ts` (feature `explore`; core `lib/atlas/sheet.ts`): XN1 (the pill's states, what a tap, Back,
Escape and a pull do, nothing raising), XN2 (the row is `rowOf`'s over the sheet's places), XN3 (what the map draws for a neighborhood and
a town), XN4 (the frame for each level, follow and restore), XN5 (the lift at each height, edges covered at full), XN6 (the destination by
screen and distance), XN7 (the sheet's words carry no count, a source scan of the sheet's files), XN11 (the status words), XN12 (the
sheet's reset). Journey `exploresheet` (new, `scripts/e2e/journeys/exploresheet.js`, feature `explore`): XN1-XN9 and XN12 in the browser,
ready and walking, 390 and 320 pictures. XN10: `UNTESTED` with `device:` and the items in `docs/NATIVE_UNVERIFIED.md`. The `ready`, `walk`
and `launch` journeys run as the plan says.

## Record

Not yet built.
