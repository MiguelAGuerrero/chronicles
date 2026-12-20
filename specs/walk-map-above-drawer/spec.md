<!-- Repo first: from the owner's proposal G9 (docs/STATUS.md, "Next evolutions"; filed 2026-11-20 by /investigate from the owner's
     own ask, brief docs/research/walk-map-under-drawer.md), answered yes on Nov 21 and, in person, on 2026-12-19: "Build G9 on
     today's drawer" (the walk drawer sections slice dependency dropped). Built under `/tend inbox G9 yes`. Not a tab of the concept
     doc (https://claude.ai/artifact/6P9aUdZJAdReBi6yFVtwa7). No decision is amended. -->

# The walk's map keeps you above its raised drawer (DR)

Dec 20, 2026 · the owner

With the walk's drawer raised (This walk, 60% of the screen), the follow camera keeps the walker in the middle of the whole canvas,
so the dot sits under the drawer and the map left above it is empty ground. This slice keeps the walker in the middle of the part of
the map left above the raised drawer while the camera follows, moving with the drawer as it rises and falls, and puts it back in
the middle of the screen once lowered. Nothing new is drawn or said, and nothing is kept on the map: every fit lands as today.

## Vision

```
Idea: with the walk's drawer up, the map keeps you in the middle of the part left above it, instead of under it.
Verb: Earn (the map you walk by stays readable while you read This walk or change a setting).
Touches: Always, "Restraint in motion, colour and copy" (the camera moves with the drawer's own spring, never on its own);
Always, "Capture is one tap away" (not moved by this slice: on today's drawer the raised drawer covers the capture stack, so
capture is two taps away while it is up, the owner's item in docs/DEFERRED.md, "The settings drawer covers the capture stack");
decision 0076 (one screen, one geometry).
Verdict: aligned
Shape: as asked: following, the walker's dot sits in the middle of the map above the raised drawer, the "?" range ring drawn
around it with Places on; lowered, it is in the middle of the screen as today; nothing new is drawn or said.
Precedent: Google Maps and Apple Maps keep the focus above their sheets (from memory, unverified); maplibre's padding shifts the
vanishing point (source read, verified).
Criteria: DR1-DR4.
Open: none
```

(The gate is the entry's: G9's `/vision` block, from the owner's `/investigate` and their answers; it was not run again. The
steward's plan review, Dec 20, read the verb as Earn alone (Honour is the capture's verb) and the capture line as above: both taken
into the block, the orchestrator's rulings. On today's
drawer the entry's "Touches" names two criteria of the walk drawer sections slice, WD11 and WD17, which never reached `main`: that
slice's spec is not on `main`, so neither is touched; see "Read against today's drawer".)

## Decisions

The owner's calls, Nov 20 (`/investigate`, AskUserQuestion, both the recommended one; no decision record):

- **What the map shows above the raised drawer:** keep you centred above it (not the whole walk so far, not left as it is).
- **How tall the drawer opens:** 60% for every view, one height (`raisedHeight`, `components/walk/layout.ts`; unchanged).

Their yes, Nov 21, to build once the walk drawer sections slice was on `main`; and in person, 2026-12-19 (AskUserQuestion),
verbatim: "Build G9 on today's drawer": the dependency is dropped and the slice is built against the drawer `main` has now.

At the plan's review, 2026-12-20, in person (AskUserQuestion), asked whether the map should keep following with the "?" range ring
drawn (Places on, the default) or follow only with Places off, verbatim: "Follow with the ring too (Recommended)". With Places on and
This walk raised, the map fits the ring once as the drawer rises, then keeps following the walker above the drawer, the ring drawn
around them, in place of the one fixed fit. The ring's fit is framed in the part above the drawer, so it lands where the follow keeps
the walker and the follow takes over without a jump.

## Read against today's drawer

The entry's criteria were written for the walk drawer sections slice (`claude/serene-sagan-lz8nzp`, never on `main`). On `main`'s
drawer (`app/walk.tsx`, `components/walk/ReadyBar.tsx`, read Dec 20):

- **One view.** The raised drawer is "This walk", the walk's settings in one list; there are no sections. "Any view" is that one.
- **No riding capture column.** The capture stack and the edge buttons stay at their places and the raised drawer (z 3) is drawn
  over them; nothing rides its edge (the sections slice's WD17). So "left of the riding capture column" has nothing to measure:
  the dot is kept in the middle of the map's width, where it is today.
- **The ring.** With Places on (the default) and the walk's settings loaded, the raised drawer draws the "?" range ring and fits
  the map to it, and on `main` the camera then follows no one (`walk.tsx`, `follow={... && !ring ...}`), so the dot walks out under
  the drawer; the sections slice's WD11 is the Explore section's copy of that fit. The owner's answer of Dec 20 ("Follow with the
  ring too") keeps the fit as the raise's first move and follows after it lands (DR4). That fit padded its bottom for a canvas
  ending at the strip, while the walk's runs under it (the ring's middle about 38 px under the follow's at 390 x 844, its lowest
  edge under the drawer); it is framed in the part above the drawer now, so the follow takes over where it lands.
- **The ring's fit and the column (the UI review's U6, in the entry's criterion 3):** with no riding column there is nothing for
  the ring's fit to keep clear of; dropped on today's drawer, and noted for the sections slice if it is ever built.

## Mock-up

Not needed: nothing is drawn, moved or worded; the camera keeps the dot in the part of the map that shows (a camera offset), no new
screen, sheet, dialog, flow, transition or component (`.claude/skills/mockup.md`, "When one is needed"; decision 0259).

## How adjacent apps do it

The job: keep the map's focus clear of a raised sheet (`docs/research/adjacent-apps.md`, "Keep the map's focus clear of a raised
sheet (Earn)").

- **Google Maps** (iOS, Android): pulled up, a place's or a trip's sheet leaves the map above it, and the blue dot or the place is
  moved into that part, not left under the sheet. Source: from memory, unverified. **Unverified**.
- **Apple Maps** (iOS): with the card at the bottom raised, the map's centre sits in the part left above it. Source: from memory,
  unverified. **Unverified**.
- **maplibre-gl 6.16** (the web map's library, not an app): a camera's `padding` is "Dimensions in pixels applied on each side of
  the viewport for shifting the vanishing point" (`node_modules/maplibre-gl/src/ui/camera.ts`). Source: the installed package, read
  Nov 20. **Verified** (source read).

The shape follows both apps: the focus moves into the part the sheet leaves. It departs from the library's means: the map keeps no
padding (the trap that fix 2 settled for `showPoint`: a padding kept on the map is counted again by every later fit), so the follow
camera's centre is offset instead, and every fit lands as today.

## Where it is found (the finding criterion, decision 0167)

Nothing new to find: no control is added. The walker raises the drawer as today (a drag on the grip or the numbers, a tap on them
or on …) and sees their dot in the map above it.

## Every surface, from the code (decision 0167)

The follow camera's hosts (`grep -rn "follow=" src`) and the drawer's (`grep -rn "<ReadyBar" src`):

| Surface | The lift | Criterion |
|---|---|---|
| The walk screen, walking, following, the drawer raised, Places off (`app/walk.tsx`) | yes | DR1-DR3 |
| The walk screen, walking, the drawer raised with the ring drawn (Places on, the default) | yes, once the ring's fit has landed | DR1, DR4 |
| The walk screen, ready (`components/walk/useReady.tsx`'s bar) | no: the ready map does not follow | DR3 |
| The replay (`app/replay/[id].tsx`, `follow` and `followZoom`) | no: no drawer; the lift stays 0 | DR3 |
| The Explore sheet raised on the walk | no: the camera does not follow while it is up (XN4) | DR3 |

## Criteria

- **DR1. You, above the raised drawer.** Following on the walk, with the walk's drawer raised (This walk), the walker's dot is drawn
  in the middle of the map above the drawer's top edge, and in the middle of the map's width, within 8 px, at 390 x 844 and at
  320 x 568, the map turned or north-up, with Places on (the ring drawn) and off; lowered, it is in the middle of the screen as
  today.
- **DR2. With the drawer, not after it.** The camera moves with the drawer: a raise, a lowering and a drag of the drawer (its grip or its numbers) move the dot
  in the same frames as the drawer's edge (at once with reduced motion); a pan while it is up stops following as today, so a later
  fix leaves the camera where the pan left it.
- **DR3. Nothing left on the map.** After the drawer is lowered, the dot is in the middle of the screen again, and a later fit
  lands where it would have before the raise (the ring's on raising again, the same box within 2 px; the route preview's as
  today): the map keeps no padding.
- **DR4. The ring follows too** (the owner's answer, Dec 20). With Places on, raising This walk fits the map to the "?" range ring
  in the part above the drawer, the walker in its middle where DR1 keeps them; once that fit lands the camera follows the walker,
  the ring around them, so a later fix leaves the dot above the drawer, within 8 px, and the ring whole above the drawer's edge at
  390 x 844. A new range fits again first, then follows.

## Routes and data

No route, no stored field, no read, no migration, no host, no dependency.

## Deferred

- The native follow with the lift: never run on a phone (`docs/NATIVE_UNVERIFIED.md`).

## Record

Built Dec 20, 2026 under `/tend inbox G9 yes` (branch `tend/inbox-20261220-0315`), on the drawer `main` has now, web verified by the
e2e; native never run on a phone (`docs/NATIVE_UNVERIFIED.md`, "Navigate, ready", one item).

- **DR1-DR4:** passed: `src/lib/__tests__/map/followLift.test.ts` (7 tests) and the `drawerfollow` journey (19 checks with the review's two: Places off and
  on, 390 x 844 and 320 x 568, north-up and turned, the drawer rising, falling and dragged, reduced motion, a pan, the ring's box
  after a raise and a lowering); each criterion's todo came first (`check:test-first`, 4 of 4). The pin of tend map 15
  (`map/followNorth.test.ts`) now counts the follow's three jumps, the drawer's lift the third.
- **The plan review (the steward, Dec 20):** three drifts, no breach: S1 to the owner, answered "Follow with the ring too
  (Recommended)" (DR4); S2 and S3 accepted into the Vision block (the plan's "The steward's review").
- **The diff review (the auditor and the ux-reviewer, one round, Dec 20; rulings Dec 20):** accepted 2, fixed: `walk-map-above-drawer
  audit 1` (Explore opened from the raised drawer saved the lifted centre, so lowering the sheet came back to a view centred under
  the drawer; medium, the build's own regression: the view saved is the walker's own now) and `2` (the 320 x 568 pictures were blank:
  the journey had walked the dot off the harness's street grid; the same steps draw the map at the base and on the branch; the
  journey comes back onto the grid and checks the ring's pixels); to the owner 1 (no way back to following above the raised drawer,
  the ux-reviewer's U2, `[owner]` in `docs/DEFERRED.md`); deferred 6 lows `[loop]` (the auditor's F3-F6, the ux-reviewer's U3, U4) and
  the grip's mouse drag (below). Before publishing `exploresheet` (62 ok), `freelook` (24 ok) and `launch` ran after the last code
  change too; the other journeys over the changed files wait for CI and the weekly full pass.
- **Found at the build:** a mouse drag on the resting grip did not lift the bar in headless Chromium, a drag on the numbers did (the
  journey drags the numbers; the grip's own rule holds touches, `navigate-ready touch 1-2`).
- **Deferred:** the native follow with the lift (above).
- **The base:** `node scripts/tend.js base --here walk-screen map` reads both areas rough by resets (controls added), as before the
  slice; nothing above low is open that was not: left walk-screen and map no rougher.
