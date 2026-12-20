# Plan: the walk's map keeps you above its raised drawer (DR1-DR4, G9)

Dec 20, 2026. Built under `/tend inbox G9 yes` (`slice walk-map-above-drawer --from=G9`), on the drawer `main` has now (the owner,
2026-12-19: "Build G9 on today's drawer"). The base: `node scripts/tend.js base walk-screen map` reads "lands on a rough base:
walk-screen (a change since its sweep added a screen or a control (6dd26ea))" and "lands on a rough base: map (a change since its
sweep added a screen or a control (b9fc26b))": resets by new controls, no open medium or high named. The slice builds only its own
criteria.

## The shape, in one paragraph

The drawer reports its height as it moves (each frame of its spring, each move of a drag, once with reduced motion). The walk
screen turns that height into a lift, in pixels: none at rest, half the raised drawer's height once it is fully up, in proportion
between. The map is told the lift through its handle, outside React (no render per frame). While following, the camera's centre is
put that many pixels below the walker, along the screen's down at the map's bearing, so the walker is drawn that far above the
middle: in the middle of the map above the drawer when it is up. The map keeps no padding: maplibre-gl keeps a camera's `padding`
and adds it to every later fit (the trap fix 2 settled for `showPoint`), so the follow's centre is offset instead, and every fit,
`showPoint` and Recenter land as today. A lift of 0 gives the walker's own point, so the lowered drawer follows exactly as today.

With Places on (the owner's answer of Dec 20, "Follow with the ring too (Recommended)"): raising This walk still fits the map to the
ring first (`walkFit`'s ring branch, unchanged), with its padding now the part above the drawer (`aboveDrawer`: the top's padding,
and the drawer's height plus the same at the bottom, on a canvas that runs under it), so the ring's middle is where the follow keeps
the walker; the follow waits until that fit lands (`onFitSettled` reports the ring's key; `ringHolds` in core), so no follow jump cuts
the fit's ease, then takes over without a jump. Raising again, or a new range (a new key), waits for its fit again.

## Files to touch (seven source files, one new)

| File | Layer | What |
|---|---|---|
| `src/lib/followLift.ts` (new) | core | `followLift({ drawerH, restH, fullH })`: the lift in pixels, 0 at rest, `fullH / 2` fully raised, in proportion between, clamped (DR1, DR2); `liftedCenter(at, liftPx, zoom, bearing)`: the camera centre that draws `at` `liftPx` above the screen's middle, in Web Mercator at maplibre's 512 px tiles, rotated by the bearing; `at` itself for a lift of 0 (DR1, DR3); `aboveDrawer({ top, drawerH, side })`: the ring's fit padding, whose middle is the lifted point (DR4); `ringHolds({ ringKey, landedKey })`: the follow waits while the ring's fit has not landed (DR4) |
| `src/components/map/types.ts` | view | `WalkMapHandle.liftFollow(px: number)`: the follow camera keeps the walker this many pixels above the middle (0: the middle) |
| `src/components/map/WalkMap.web.tsx` | view | a `lift` ref; the glide's per-frame follow (`applyFrame`) and the follow effect's recenter jump to `liftedCenter(...)` at the map's zoom and bearing, and the effect's "under 2 px" skip measures against the lifted point; `liftFollow` sets the ref and, while following (`followMoves`), jumps at once, so the camera moves in the drawer's frame even with no new fix |
| `src/components/map/WalkMap.native.tsx` | view | the same through `GlideFollow`: a small store holds the lift (read only by `GlideFollow`, a leaf, NF1), and its jump goes to `liftedCenter(...)` at the zoom and bearing last reported (`onRegionDidChange`); native unverified |
| `src/components/walk/ReadyBar.tsx` | view | `onHeight?: (h, rest, full) => void`, called from a listener on its own `Animated.Value` (the spring, the drag, the reduced motion `setValue`), the callback kept in a ref updated in an effect (React Compiler) |
| `src/app/walk.tsx` | view | the walk's `ReadyBar` passes `onHeight={(h, rest, full) => mapRef.current?.liftFollow(followLift({ drawerH: h, restH: rest, fullH: full }))}`; `follow` no longer off for the ring but while `ringHolds` (the ring's fit not landed: `ringLanded`, set by `onFitSettled` for the ring's key, cleared on each raise); the ring's `fitPadding` is `aboveDrawer(...)`. Found by grep, what else reads `ring` there: the map's `ring` prop, `walkFit` (unchanged), `raiseOptions`' "lowered with the ring up: follow again" (unchanged) |
| `scripts/features.js` | - | `src/lib/followLift.ts` in `map`'s sources; the spec in `walk-screen`'s specs; the journey `drawerfollow` in `walk-screen`'s journeys; `IN_PROGRESS` while built |

The ready screen's bar (`useReady`) passes no `onHeight`: the ready map does not follow. Tests, the journey and the record documents
apart. `npm run book:files -- HEAD --max-src 8` before each commit.

## Data

None: no truth, no cache, no migration, no IndexedDB version. Nothing is stored; the lift lives in a ref.

## Tests per criterion

The `map` feature's folder (`src/lib/__tests__/map/followLift.test.ts`, new) and a new journey `scripts/e2e/journeys/drawerfollow.js`
(the walk, mock GPS on the harness's grid, Places off and on), in `walk-screen`'s journeys.

| Id | Unit (`followLift.test.ts`) | Journey (`drawerfollow`) |
|---|---|---|
| DR1 | `DR1: fully raised, the lift is half the drawer's height, so the walker is in the middle of the map above it`; `DR1: lowered, the lift is 0 and the camera's centre is the walker's own point`; `DR1: the lifted centre draws the walker the lift's pixels above the middle, at any bearing` (round trip through the Mercator projection, at bearings 0, 90, 200, at two latitudes) | `DR1: following with This walk raised, the dot is in the middle of the map above the drawer and of its width, within 8 px` at 390 x 844 and at 320 x 568, north-up and with the map turned (`__turn`); `DR1: lowered, the dot is in the middle of the screen as today`; pictures `drawerfollow-raised-390`, `-320x568`, `-turned-390`, `-lowered-390` |
| DR2 | `DR2: the lift moves in proportion with the drawer's height, from 0 at rest to half the raised height, never past either` | `DR2: mid-raise, the dot is between where it began and where it ends, in step with the drawer's edge` (sampled each animation frame while the spring runs: the dot's y against the lift the drawer's top gives, within 8 px at each sample); `DR2: a drag of the drawer moves the dot with it`; `DR2: with reduced motion, the dot is above the drawer at once` (a page emulating `prefers-reduced-motion`); `DR2: a pan while it is up stops following: a later fix leaves the camera where the pan left it` |
| DR4 | `DR4: the ring's fit padding has its middle where the lift keeps the walker`; `DR4: the follow waits while the ring's fit has not landed, and follows once it has` | `DR4: with Places on, raising fits the ring above the drawer, the dot in its middle`; `DR4: once the ring's fit lands, a later fix leaves the dot above the drawer and the ring whole above its edge`; picture `drawerfollow-ring-390`, `-ring-320x568` |
| DR3 | `DR3: no follow jump of either map passes a padding, and the web map never sets one` (reads the two renderers' source: the follow's `jumpTo` calls take a centre, and `setPadding`/`padding:` appear only in the fits and `showPoint` as on `main`) | `DR3: lowered, the dot is back in the middle of the screen`; `DR3: after a raise and a lowering, raising with Places on fits the ring to the same box, within 2 px`; `DR3: after a raise and a lowering, the map's padding is 0 on every side` (read through `window.__padding`, defined only when `window.__perf` is, as `__project` is) |

Each unit test is written first as a todo (`{ todo: 'test first' }`) and each journey check as `check.todo(`, committed alone, then made
real with its code; each unit test is seen failing with its wiring reverted (the lift forced to 0; the follow jumping to the bare
walker).

## The testing's size

**small** (`docs/TESTING.md`, "Size the testing to the change"): one screen's camera. The new journey `drawerfollow` (about 3
minutes) and `launch` (the smoke) before publishing. Found by grep: no control, test id or word is removed or renamed
(`walk-summary`, `walk-grip`, `walk-bar`, `options-card` unchanged); the follow with the drawer lowered is unchanged by construction
(a lift of 0 is the walker's own point, DR1's unit test), so `walk`, `qol` (the compass while following) and `exploresheet` are left
to CI and the weekly full pass.

## Deferred

- The native follow with the lift (`GlideFollow`, `liftedCenter` at the reported zoom and bearing): never run on a phone
  (`docs/NATIVE_UNVERIFIED.md`, one item: "the dot above the raised drawer").
- The entry's "the ring's fit keeps clear of the riding column" (U6): no column rides today's drawer; dropped (the spec, "Read
  against today's drawer").

## Native paths that will not run on a device

`WalkMap.native.tsx`'s `GlideFollow` with the lift; `ReadyBar`'s height listener on a phone (the JS-driven spring, as today).

## Cost

Per drawer frame (a raise or a lowering, about 30 frames of the app's spring; a drag's moves): one `jumpTo` on the web map while
following, `perfCount('camera')`, and on native one store set and one `jumpTo` from `GlideFollow`; nothing renders the walk screen
or the map component (the handle and the store are outside React, NF1). Per glide frame while raised: the same one `jumpTo` as
today, with a few multiplications for the centre. n does not grow with the walk's length. Measured by the journey's `__perf`
camera count around a raise (`perfCount`); `scripts/perf-walk.js` not needed: the steady walk with the drawer down is unchanged.

## Goal to control

No control is added or changed. The one action: **read This walk beside where I am** (raise the drawer: a drag on the grip, a tap
on the numbers or on …, as today; often, mid-walk, one-handed; the goal-to-control matrix's row 24, a sheet with a grabber,
`docs/research/ui-references.md`, section 2, unchanged). How adjacent apps do it: Google Maps and Apple Maps move the focus into the
part the sheet leaves (the spec, "How adjacent apps do it").

## Against precedent

The same as both apps: the dot moves into the part above the sheet. The only departure is the library's means (an offset centre in
place of a kept padding), for the reason in the shape above; nothing a person sees differs.

## Where the owner will look first

Raise This walk mid-walk: the dot is in the map above the drawer, the streets around it showing. Defaults taken, none quieter: the
lift follows the drawer's own spring; the dot is in the middle of the map's width (nothing rides the right edge on today's drawer).

## The steward's review

The steward, Dec 20 (three drifts, no breach), and the rulings:

- **S1** (drift): with Places on, the default, the ring stops the follow, so DR1 showed only with Places off. To the owner, who
  answered in person: "Follow with the ring too (Recommended)". Accepted as DR4 and DR1's "with Places on and off".
- **S2** (drift): "Capture is one tap away (unchanged)" is not so on today's drawer, which covers the stack (`docs/DEFERRED.md`, the
  owner's item "The settings drawer covers the capture stack"). Accepted: the spec's Touches say so; no criterion.
- **S3** (drift): the verb is Earn alone. Accepted.
- Lens 0: no line proposed (the steward's ruling). Calls 1, 3, 4: within the owner's words; the ring's static view was S1.
