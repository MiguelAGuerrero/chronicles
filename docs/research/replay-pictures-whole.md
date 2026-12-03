# The replay's pictures: investigation (2026-12-03)

From: the owner's /investigate, 2026-12-03: "In the replay screen, I noticed that the pictures are not to fit. So it shows a cropped thumbnail instead of the whole view. We should consider a sizing strategy so that on replay we see the entire picture throughout the walk." Queued as G25. Status: queued.

Pictures: `docs/research/replay-pictures-whole/` (web build, 390 x 844, deviceScaleFactor 1, a walk seeded with photos of four shapes, each with trees at its edges, "L" and "R" at its top corners, a border and a house in the middle, so a crop shows). The candidate sheets are CSS stand-ins at the app's real sizes, not the app.

## What the owner saw

| Mark | Code | At 390 px | What each photo shape shows today |
|---|---|---|---|
| The card (a photo's big beat) | `src/components/ceremony/Cards.tsx:265` `<Picture fit="cover">`; box `Cards.tsx:288-289`; size `src/lib/ceremony/room.ts` `cardWidth`, `CARD_ASPECT = 1.15`, `cardSize` | card 257.4 wide, picture box 243.4 x 296 (0.822), the full file, not the small copy | 4:3 shows 62% (38% cut: both trees and the L and R marks gone); 3:2 55%; 16:9 46% (only the house); 1:1 82%; 3:4 91%; 9:16 68% |
| An edited photo's card | `Cards.tsx:36-40` `coverRect`, `CardPhoto` | the same box | the owner's own crop from the editor is cropped again to the card's shape |
| A video's card | `Cards.tsx:157` `VideoView contentFit="cover"`; edited: `coverRect` | the same box | a landscape video loses 38% to 54% |
| A picture standing on the map | `src/components/ceremony/Still.tsx:28` `fit="cover"`, drawn by `Pictures.tsx`; `room.ts` `PICTURE.size = 36` | frame 36 x 36, picture 32 x 32; the small copy (240 px long edge, aspect kept: measured 240x180, 180x240, 240x240, 240x135) | 4:3 and 3:4 75%; 16:9 and 9:16 56%; 1:1 100% |
| The stack at the right edge | `Stack.tsx` using `Still`; `room.ts` `STACK` 44 x 50 | picture 38.7-40 x 40.7-41.9 | 4:3 71%; 3:4 79%; 16:9 53% |
| A stack moment's grid | `Grid.tsx` using `MomentPicture` (`src/components/chronicle/MomentPicture.tsx:33` `fit="cover"`) | equal square cells, 119.7 px in a 2 x 2, about 78 px in a 3 x 3 | 4:3 and 3:4 75%; 16:9 56% (MS17: "each picture cropped to fill its square") |
| A video's still | `Still.tsx`, `MomentPicture.tsx` | a 720 px still in the same boxes, `cover` | as above |
| The viewer (a tap on a standing picture or the stack) | `CaptureView.tsx:336` `EditedPhoto`, `fitRect` | the whole photo on black, caption on the photo | everything (picture `today-viewer-390.png`) |

Other surfaces with the same cover rule, named and not in this ask: Chronicle's `MomentCard.tsx:55` (170 px tall), the gallery tile (`GalleryTile.tsx`, which already offers Square or Aspect: MG21), the round map pins (`CapturePinView.tsx:78`, 0154), `MemoryPreview.tsx:53` and `ReminderCard.tsx:31` (48 px square).

Pictures of today: `today-card-landscape-4-3.png` (the 4:3 card: the house only, the trees and the L and R gone), `today-card-wide-16-9.png`, `today-card-landscape-4-3-grid.png` (the grid), `today-standing-390.png` (the pictures on the map and the stack), `today-viewer-390.png` (the viewer, whole).

## Why it reads wrong

1. The standing pictures and the stack fill a square or near-square with `cover` of a thumbnail that holds the whole photo (`Still.tsx:28`): the only pictures present throughout the walk, so the likeliest "cropped thumbnail"; a landscape loses 25% to 44%.
2. The card is a fixed portrait box filled with `cover` (`Cards.tsx:265`, `CARD_ASPECT`): the biggest crop; the commonest shot, a 4:3 landscape, loses 38% of its width, a 16:9 54%. The full file is decoded there, not the small copy.
3. The grid's equal square cells with `cover` (`Grid.tsx`, `MomentPicture.tsx:33`), and a video's card and still the same.
4. The round map pins (`CapturePinView.tsx:78`): a marker, not the picture; not in this ask.

Chosen on purpose, with a decision or spec: MS17 (`specs/moment-stacks/spec.md:72`, the owner's round 2 answers, Nov 10: "each picture cropped to fill its square"); RC28 and RC34 (`specs/replay-ceremony`, decision 0206: the picture stands at its place; its fit was not said); `CARD_ASPECT` 1.15 and the polaroid card (0206, "as the mock-up shows it"); MG21 and 0139 (the gallery's Square default follows iOS Photos); 0003 (the viewer is whole); 0038, 0065 (small copies on maps and previews); 0154 (the pins unchanged). Never seen on a phone: native `expo-image` and `expo-video` `contentFit`, the `EditedPicture` SVG, the thumbnail pipeline.

## How adjacent apps do it

Lines are in `docs/research/adjacent-apps.md`, "Show a photo whole or filled in a small frame (Return)". **All unverified except this repo's own gallery.**
- Relive (route replay, 16:9): a 4:3 photo "will be displayed with black bars on the sides", a vertical photo "always" does, no setting (support text as a search result gave it; the page returned 404). Bars, never a crop. **Unverified.**
- Apple Photos: Square Photo Grid fills, Aspect Ratio Grid shows each thumbnail "in its captured dimension"; the viewer is whole (a search result's quotation of Apple's guide). **Unverified.**
- Instagram Stories: bars, a blurred fill or a crop (marketing blogs, in disagreement): the blurred fill is a counter-example (restraint). **Unverified.**
- This app's gallery (MG21, 0139): the same two fits (`Picture`'s `fit`). **Verified** (the code).
- iMovie: Fit, Crop to Fill or Ken Burns, chosen by the maker. **Unverified.**

Where a photo is the subject (a viewer, a trip replay) it is shown whole with bars; where it is a small marker in a grid, filling is the default. The shape departs for the small pictures (whole, where Apple Photos fills): the owner asked for "the entire picture throughout the walk".

## Options

| Option | Answers | Vision risk | Cost |
|---|---|---|---|
| **A. Whole in today's frame, with bars** | 1, 2, 3 | none | four source files; native `contentFit="contain"` untried |
| B. The frame follows the photo's shape within bounds | 2 | low; the card's height moves the camera's pin settling | M or L: the photo's shape is stored nowhere (a read before the telling, or a stored size: a data-model decision); needs a mock-up |
| C. A blurred or tinted fill behind a contained photo | 2 | medium: decoration made of the photo's pixels, against restraint; useless at 32 px | A plus a blurred copy |
| D. Card whole, small pictures filled | 2 | none | `Cards.tsx` only; the pictures along the walk still cut |
| E. Follow the gallery's Square or Aspect setting | 1, 2 | couples a ceremony to a view setting | M, adds a setting |
| F. Leave it | none | none | the complaint stands; the whole photo is one tap away on a standing picture or the stack, not while the replay plays |

## The owner's calls

Asked in person, Dec 3, with the pictures in this folder:
1. Scope: "Everywhere the replay draws a photo (Recommended)" (offered: only the card; the card and the standing pictures; leave it). The card, the pictures standing on the map and the stack.
2. Fit: "Whole in today's frame, with bars (Recommended)" (offered: the frame follows the photo; a blurred fill; the gallery's setting). Pictures: `cand-cards-1170.png`, `cand-small-1170.png`.
3. Ground: "The card's own light grey #e3e0da (Recommended)" (offered: white; black). Picture: `cand-ground-1170.png`.
4. Grid and video: "Yes, all whole (Recommended; reverses MS17's crops)" (offered: the grid stays cropped, a single photo and video whole; the grid whole, video filled).

Decision written: **0287** (amends 0123, MS17).

## The recommendation

Option A as answered: one rule, "a photo is shown whole", through one `fit`, on every surface the replay draws; the frames keep their sizes, so the camera, the overlap rule and the stack are untouched.

/vision, on the shape as answered:
```
## Vision
Idea: In the replay a photo is shown whole, never cropped to fit a frame, on the card, on the map where it stands, in the stack, in a moment's grid and as a video.
Verb: return (a moment comes back as it was kept; nothing is cropped away)
Touches: Always, "A moment carries its context ... It never appears as a bare thumbnail" (a thumbnail that cuts the picture is the nearest to one); Always, "Moments and the trace are truth" (the replay shows the photo, not a reframing of it); Always, "Restraint in motion, colour and copy: the content is the novelty, not the chrome" (a plain ground, the card's own grey, never a blurred or tinted fill); Never, "Editing out the lows" (a crop decides what the walker sees); decisions 0139 and MG21 (the gallery's whole-in-square option, kept as it is), 0003 (the viewer is whole), 0206 and RC28/RC34 (the picture stands at its place: completed, not reversed), 0123 and MS17 (the grid's square crops: amended by 0287, the owner's call), 0203 and 0206 (the grid kept as a form), 0154 (the map's pins unchanged).
Verdict: aligned
Shape: as answered: every photo whole inside its frame on `theme.line` (#e3e0da); frames, camera, overlap rule and stack bound unchanged; the grid keeps its equal square cells; a video's card and still whole.
Precedent: Relive's trip replay shows a photo whole with black bars and no crop (support text via a search result, page not read: unverified); Apple Photos' viewer is whole and its grid fills a square beside an Aspect Ratio Grid (a search result's quotation of Apple's guide: unverified); this app's gallery has the same two fits (MG21, 0139; verified in this repo). Instagram's blurred fill is a counter-example (unverified).
Criteria: see the slice below.
Open: none.
```
Size: **M**. About eight criteria, four source files (`Still.tsx`, `Cards.tsx`, `MomentPicture.tsx`, `Grid.tsx`), no data model, derivation, dependency, host or navigation change. No mock-up (0259: a fit and a ground within tokens; "when in doubt, build and show": the builder's pictures at 390 and 320 px go in the report).

## Done when

The same replay screen, the same question: on the web build at 390 x 844 and 320 x 568, a replay of a walk with a 4:3 landscape photo (the e2e's seeded walk with a photo of that shape), the card shows all of it (the house, both trees, the L and R marks, the whole border), centred on the grey with bars above and below; the picture standing on the map and the stack entry show the whole photo too; a 3:4 portrait and a 16:9 photo show whole; the moment of several pieces shows each whole in its square cell; a video card shows its whole frame.

## What the slice will touch

- `src/components/ceremony/Still.tsx` (the stack and the standing pictures: `fit="contain"`), `src/components/ceremony/Cards.tsx` (the photo's `Picture`, `CardPhoto`'s `coverRect` to a `fitRect`-style contain rect, `CardVideo`'s `contentFit` and its edited cover), `src/components/chronicle/MomentPicture.tsx` (a `fit` prop, default `cover`), `src/components/ceremony/Grid.tsx` (passes `contain`). Layers: all views; no core change (the frame's size, `room.ts`, is untouched). A tiny pure helper for the contain rect may sit beside `fitRect` in `EditedPhoto`.
- Tests: `src/lib/__tests__/replay/` (a test that every replay picture passes a contain fit and that no other surface's default changed); journeys `replay` and `stacks`, pictured at 390 and 320 px. Checks to run first: `npm run check:affected`, `npm run check:e2e`.
- Native paths, unverified (for `docs/NATIVE_UNVERIFIED.md`, through `npm run records`): `expo-image` and `expo-video` `contentFit="contain"` on a phone, an edited photo and an edited video (`EditedPicture`, `VideoPicture`) drawn whole, the 36 px frame on a phone.
- G24 (the video's loading still) builds first and puts a placeholder `absoluteFill` of the media frame under the player: this slice gives that still and the player one `contentFit` constant (contain), and the bars are `#e3e0da`, the ground G24's field must differ from (its VL2).
- Sequence: after G24 (the replay video-loading entry), which edits `Cards.tsx` at build time.

## Open for the owner

None.

## Engineering unknowns

- A 16:9 photo is 32 x 18 px on the map and 38 x 21 px in the stack: seen whole, and small. `PICTURE` and `STACK` keep their sizes; growing them was not asked (the builder shows pictures; the owner may overrule).
- The card still decodes the full file; a thumbnail would not change the fit. Not touched.
- An edited photo's contain rect uses the edited shape (`editedSize`); `CardPhoto` waits for `useNaturalSize` as now.
- Contain bars on a video before its first frame: the skeleton and the card's ground are the same grey.
- The replay's captions (RC38-RC44) wait for the first phone build; a whole photo lets a caption sit against the photo as the viewer's does.
