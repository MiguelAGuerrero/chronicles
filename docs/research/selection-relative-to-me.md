# Where the selected area lies from you: investigation (2026-12-12)

From: the owner's /investigate, 2026-12-12: "Sometimes I notice I'm heading in a direction and I would want to be able
to see where the current selection is relative to me. [...] wherever it's spawned, you see the selection in view, which
is intended. But I want there to be some way, a feature to see where it is relative to me in my current location. So
effectively to zoom out where it encompasses the dot indicator of me and the selected area." Queued as G35. Status:
built in you-and-the-area.

## What the owner saw

No picture; the two screens were read in code.

| Mark | What it is | Drawn by |
|---|---|---|
| The selected card's area on the map (a neighborhood's ring, a town's tinted border, its name) | The selection, framed when chosen | Explore tab: `selectKey`, `src/app/(tabs)/explore.tsx:713` (a neighborhood eased to by `showPoint` keeping its zoom, a town framed whole by `townPicked`); Navigate's sheet: `frame` = `boundsOf([sel.area.at], frameM(sel.area))`, `src/lib/atlas/useExploreSheet.ts:105` |
| Your dot | Where you are | Explore: `walker={exploreDot(pos)}`, `explore.tsx:922`; the walk screen's own walker on Navigate |
| Locate | Frames you alone, 250 m around (`LOCATE_FIT_M`) | `src/components/walk/useReady.tsx:186-191`; Explore's `LocateButton`, `explore.tsx:1093`, which also drops the pick and closes any card (`explore-find-you.md`, fix locate-selection) |

## Why it reads wrong

1. No framing on either screen holds both ends. A selection frames the area only (`explore.tsx:713-731`,
   `useExploreSheet.ts:105-110`) and Locate frames you only (`useReady.tsx:191`; on the tab, after dropping the pick). This
   was chosen on purpose (EC5, XN4: "the map eases to it keeping its zoom"), and the owner keeps it ("which is intended").
2. The one other way is a pinch out, which on Explore is the only way to change the view: one finger never pans its
   map (`onSwipe`, decision 0092/0124). A pinch around the area's middle often leaves your dot off the screen, so you
   pinch, look, and pinch again.
3. A distance in words exists on the area's card ("… away"), but it says how far, not which way.

Nothing here has run on a phone: the fit of the one native map with the sheet up is in `docs/NATIVE_UNVERIFIED.md`,
"Explore in Navigate".

## How adjacent apps do it

Recorded in `docs/research/adjacent-apps.md`, "See where a chosen place lies from you".

- **Apple Maps** (iOS 27): "You can zoom out to see your entire route onscreen, from the starting point to the
  destination", with an "Overview Mode button" and a "Turn-by-Turn Mode button" to go back. Source:
  https://support.apple.com/en-ie/guide/iphone/iph1b3553719/ios (read Dec 12, partly as a summary). **Verified**
  (as a summary, so the words may not be exact).
- **Apple Maps** (iOS 14): walking, "Tap the route card at the bottom of the screen, then tap Overview." Source:
  https://support.apple.com/guide/iphone/overview-route-directions-a-list-iphd18fd55e5/14.0 (read Dec 12, partly as
  a summary). **Verified**.
- **Google Maps** (Android): the navigation help page has no overview sentence; "Show route overview" is a voice
  command (androidcentral). Source: https://support.google.com/maps/answer/3273406?hl=en (read Dec 12, whole).
  **Verified** for the absence; the voice command is **Unverified**.

Both of Apple's overviews are a route's: start to destination. Chronicles has no route to a selected area, so the
shape keeps the overview's one tap and zoom out, framed on you and the area instead.

## Options

| # | The change | Causes | Vision risk | Cost |
|---|---|---|---|---|
| A | A new edge button beside Locate that fits your dot and the selected area once | 1, 2 | Low: one quiet control, no number (Restraint) | S-M: a core bounds helper, the tab, the sheet, the edge column; no native-only code |
| B | Locate fits both while an area is selected | 1, 2 | Low | S; reverses fix locate-selection (Locate drops the pick) |
| C | Every selection fits both | 1, 2 | Low; a far town zooms the map out every time | S; reverses EC5's "keeping its zoom" |
| D | An arrow at the map's edge points to an off-screen selection | 1 (direction only) | A new kind of mark, chrome over content | M; a new component on both renderers |
| E | Leave it | none | none | It costs a pinch, often two, each time, and on Explore one finger cannot pan to look |

## The owner's calls

Asked Dec 12 with AskUserQuestion; every answer the recommended one.

1. The shape: **A new button** (offered: Locate does it, every selection, an edge arrow).
2. Where: **both area maps**, the Explore tab and Navigate's Explore sheet, built once in core (offered: the sheet only;
   also Navigate's destinations).
3. A second tap: **nothing new**, one-shot, no state (offered: toggles back, Apple's Overview/Turn-by-Turn pair).
4. While walking and following: **stops following** as a pan does; Recenter brings it back (offered: keeps both in view
   as you move).

No decision is amended: EC5, XN4 and fix locate-selection stand.

## The recommendation

Shape A, sized **S** (four criteria).

```
## Vision
Idea: on Explore and Navigate's Explore sheet, a way to zoom out until the map holds both my dot and the selected area.
Verb: earn (it shows the walker where an area lies from where they stand, so they can choose to head for it)
Touches: Always "Restraint in motion, colour and copy" (one icon button, the camera's own ease, no accent); Never "Tallies" (no count or number added; the card's distance in words stays as is); decisions 0124 EC5 and XN4 (a selection frames the area: kept), fix locate-selection (Locate: kept), 0092/0124 (one finger never pans Explore's map: why a tap is needed).
Verdict: aligned
Shape: as asked: one edge button, one fit, no state
Precedent: Apple Maps' Overview zooms out to the whole route, start to destination (support.apple.com, iOS 27 and 14, read Dec 12, partly as a summary, verified); Google Maps' help has none on the page (verified absence).
Criteria: the frame holds your dot and the whole selected area; no number or distance appears with it; with no fix the button is not drawn.
Open: none
```

The slice (prefix to be named by `/slice`):

1. With an area selected and a position known (Explore's `youAt`, the sheet's `youAt`), an edge button beside Locate
   (above it, in the same column) is drawn; with no position, or nothing selected, it is not.
2. A tap fits the map once to one box around your position and the selected area's frame (a neighborhood's ring, a
   town's border when known else its frame), with the screen's own padding, so the dot and the whole area are both on
   the map (`data-bounds` holds both); the selection, the card and the row are unchanged.
3. It keeps no state: the next selection, a card opened or closed, and Locate frame as today; a second tap fits the
   same box again.
4. On the walk screen while following, the tap stops following as a pan does and Recenter brings it back; with the
   sheet raised (following already off) nothing else changes.

Source files: a core helper (`src/lib/atlas/`, a box around you and the area, tested), `src/app/(tabs)/explore.tsx`,
`src/lib/atlas/useExploreSheet.ts` (or `components/walk/ExploreSheet.tsx`), the edge column's slot
(`components/walk/layout.ts`, `lib/atlas/sheet.ts`'s `EDGE_REACH`), a small button component. About five; no native-only
code, but the native map's fit with the sheet up is unverified.

## Done when

On the web build at 390 x 844, on the Explore tab and on Navigate with the Explore sheet raised, with a town 5 km away
selected: one tap on the new button shows your dot and the whole town on the map together, and selecting another card
frames that card as today.

## What the slice will touch

- Files above; layers: the helper core, the screens view, no new port.
- Journeys: `carousel` (the tab's row) and the explore-in-navigate sheet journey; each gets a step that taps the button
  and reads `data-bounds`.
- Checks first: `npm run test:feature explore`, `npm run check:affected`.
- Native paths: the native map's fit (`WalkMap.native.tsx`) with the sheet up and while following, never run on a phone.

## Open for the owner

None. The button's icon and its spoken name ("Show me and the area" or the like) are a small element beside its peers
(`mockup.md`, "Not needed"); the builder picks within the edge buttons' look and says it in the slice's report.

## Engineering unknowns

- The edge column's room: the sheet's `EDGE_REACH` (116) counts two edge slots; a third slot lowers the row's room on
  a short phone (`rowHeight`, `MIN_ROW`). The builder either adds a slot and checks 320 x 568, or puts the button in the
  compass's slot when the compass is hidden.
- Explore's map keeps no padding after an ease (map.md's trap): the fit passes the frame's padding itself, through
  `fitPadding`, never `easeTo({ padding })`.
- A town whose border arrives after the tap: the fit uses the frame known at the tap; it does not refit later.
- Never run on a phone: the native fit, the following pause on the native walk map.
