# 0284. Explore in Navigate, slice 1: the calls at the plan's review (the row gives, the pill stays, the card's sections as the tab's, the pills ride above)

Date: 2026-12-02 · Status: accepted, built in `specs/explore-in-navigate` (G15, slice 1 of three) · Area: the walk screen, explore, tabs · Builds: decision 0258 · From: the owner, in person, Dec 2, at the plan's review (the steward's "Silent" questions)

## Context
Decision 0258 (Nov 22) moved Explore into Navigate as a sheet over the walk's own map; G15 is its first slice, answered "Build it now (Recommended)" in
person on Dec 2. The steward's review of the slice's plan found where the approved look met states the canvas does not draw (a short phone, the walk's top
row, the walk screen's own pills and cards at full height, the reused card's sections) and put seven questions only the owner could answer.

## Decision
The owner's answers, in person, Dec 2:

- **"The row gives (Recommended)"** (a short phone): the sheet's row is capped so the capture buttons and the pill always stay on screen; the row scrolls inside.
- **"Pill stays, others give (Recommended)"** (the pill against the street chip and a notice in the walk's top row): the pill stays pinned at the right; the
  street chip is bounded between the chevron and the pill and ellipsizes; a notice wraps to two lines, and one that carries an action (Open Settings, Retry)
  moves under the row.
- **"Keep 'Explore' as drawn (Recommended)"** (the word on the pill): "Explore", beside the options drawer's own "Explore" switch.
- **"Same as the tab (Recommended)"** (the card's Storefronts and complexes sections on the walk screen): complexes and storefront streets stay information
  as in 0147; "waiting" places stay kinds only, never named or listed (0230); the slice's scan covers the card's sections too and allows "Walked N times" in words.
- **"Ride above the card (Recommended)"** (the pills and the top column at full height): the pills ride in the stack's own column and z-order, above the card with
  its footer clear; the top column's actionable items stay above the sheet or the card's top clears them.
- **"Set the destination only (Recommended)"** (a near Walk to on the ready screen): it sets the destination; the strip's Start then starts; with a walk open it
  routes the walk at once.
- **"Hide it in the sheet (Recommended)"** (a far place with a walk open): the sheet's far place offers Open in Maps only, no "When I get there" (0121, 0274).

## Consequences
- The sheet's geometry gives way to the capture stack on every screen (`lib/atlas/sheet.ts`); at full height the card's top clears the top column.
- `AtlasCard` draws "When I get there" only when the host gives `onLater`; the tab always does, so the tab is unchanged.
- The sheet's wiring duplicates the tab's until slice 3 removes the tab (the hook is not lifted out of `explore.tsx` in this slice, so the tab's behaviour cannot change).
- Native, never run on a phone: the sheet's pull, the riding stack against the home indicator, the fit and follow of the one native map with the sheet up.
