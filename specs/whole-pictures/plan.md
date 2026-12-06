# Plan: the replay shows every photo whole (WF1-WF8)

From G25, under `/tend inbox G25 yes`; the brief is `docs/research/replay-pictures-whole.md`, read whole and not investigated again. Read
by the steward, not held for the owner (slice `--from`). No mock-up: a fit and a ground within the tokens (decision 0259; the spec's
"Mock-up"). Everything below is the builder's reading of the code on `origin/main` at `e313c9a4`, after G24 (`specs/video-loading`) landed:
`Cards.tsx` and `Still.tsx` as G24 left them are what this plan edits.

## What it answers, and what it does not

Every picture the replay draws fills its frame with `cover` and cuts what does not fit. After this a photo, a video's frame and a grid's
picture stand whole inside the frame they have, centred on `theme.line` (#e3e0da), with bars where the shape leaves room. Not a new frame
size, not a frame that follows the photo, not a blurred or tinted fill, not the gallery's setting, not the viewer, the pins or the other
`MomentPicture` hosts (WF6).

## The base it lands on

`node scripts/tend.js base replay`, Dec 6: lands on a rough base: replay (a change since its sweep added a screen or a control (d7d2a86,
678bfda, 3d7c93d)). A warning: the slice builds only WF1-WF8 and takes none of the area's items on.

## The shape

What the code does today, read from the files:

- `Still.tsx:28` draws a photo's small copy or a video's still with `fit="cover"` filling the box it is put in; the frames around it
  (`Pictures.tsx` `styles.picture`, `Stack.tsx` `styles.picture`) already carry `backgroundColor: theme.line` and `overflow: 'hidden'`.
- `Cards.tsx` draws an unedited photo's card as `<Picture ... fit="cover">` in the picture box (`styles.media`, `theme.line`, `imgH`
  high, `w - 14` wide); an edited photo through `CardPhoto` (`coverRect` places `EditedPicture` over a `fill` and the box clips it); a
  video through `VideoView contentFit={VIDEO_FIT}` (G24's constant, `'cover'`), its stand's still `<Picture fit={VIDEO_FIT}>`, and an
  edited video through `VideoPicture` at `coverRect`'s rect.
- `Grid.tsx` draws `MomentPicture` in each equal cell; `MomentPicture.tsx:33` is `fit="cover"` on a `#ebe7df` box.

After:

1. **One rule: `contain`.** `Still.tsx`: `fit="contain"`. `Cards.tsx`: the unedited photo's `Picture` `fit="contain"`; `VIDEO_FIT = 'contain'`
   (the player's `contentFit` and the stand's still both read it already, so the whole frame stands in the same box before and after the
   first picture); `CardPhoto` and the edited `VideoPicture` place their picture at the edited shape's `fitRect` (the viewer's own
   function, exported from `EditedPhoto.tsx`, which `Cards.tsx` already imports from) in place of `coverRect`, which goes: the rect's
   `x`/`y` become `left`/`top`. The picture boxes keep their size and their `theme.line` ground and clip (`overflow: 'hidden'`), so
   the bars are the box's own colour and nothing needs drawing.
2. **`MomentPicture` gets a `fit` prop, default `cover`.** `fit` is passed to its `Picture`; its box's ground comes from the fit, in this one
   place (`fit === 'contain' ? theme.line : '#ebe7df'`, a comment saying why): `theme.line` (the card's own grey) for `contain`, so no other surface moves a pixel. `Grid.tsx` passes `fit="contain"`.
   The grid's cells, counts, scroll and shared last-row widths are `lib/ceremony/grid.ts`'s and `Grid.tsx`'s own numbers: untouched.
3. **The photo's drift ends at whole** (the steward's finding 1, the owner's call of 2026-12-06). `card-photo` is scaled by `1 + drift`
   (`Cards.tsx`), `drift` rising 0 to 0.03 over the hold (`rhythm.ts`), clipped by the picture box: under `contain` a 4:3 photo (243.4 px
   wide at 390) would be 250.7 px at the hold's end, 3.6 px a side cut. `rhythm.ts` now gives `-R.drift * (1 - clamp01(v / dur))`: 0.97 up
   to exactly 1. The view keeps `1 + drift`; the screens import no `REPLAY_RHYTHM`. The `RC36` test (`moment.test.ts`) pins the new range;
   `WF1b` pins that it never goes above 0 and still strictly rises. A core change the owner decided, so no tripwire; no other value of the
   rhythm moves (the differential check on the plan's other frames).
4. **The frames are untouched.** `room.ts` (`PICTURE`, `STACK`, `CARD_ASPECT`, `cardSize`, the overlap rule), the camera's settling and
   the stack's bound are not edited; a test pins `PICTURE.size` 36, `STACK` 44 x 50 and the 243.4 x 296 picture box at 390 px.
5. **G24's stand stays as it is.** The field is removed once the still has loaded, so no pulse shows in a bar; a photo's card's skeleton
   field stands over the whole box until its picture loads, as today.

No word, count, control, setting, stored field or data is added; no picture's pixels are touched; no blurred or tinted fill (WF7).

## Files

Source counted by `book:files` (`src/` and `scripts/`): `src/components/ceremony/Still.tsx`, `src/components/ceremony/Cards.tsx`,
`src/components/chronicle/MomentPicture.tsx`, `src/components/ceremony/Grid.tsx` (the entry's four), `scripts/features.js` (every
slice's: IN_PROGRESS and the spec's place): seven, of about eight allowed (`src/lib/ceremony/rhythm.ts` for the drift and `src/lib/ceremony/types.ts` for its comment). `EditedPhoto.tsx`'s `fitRect` is already exported and is
imported, not edited. Beside them: the spec and this plan, the unit test, the `replay` and `stacks` journeys' new checks (the shapes seeded
inside the journeys; `scripts/e2e/replayWalk.js` and the harness are not touched), a one-word update to G24's VL2 test (the literal it
pins), the replay rule file's lines, `docs/PRODUCT.md`, `docs/NATIVE_UNVERIFIED.md` through `npm run records`.

## Tests per criterion

`src/lib/__tests__/replay/wholePictures.test.ts` (the feature's folder), titles `WF1: ...` to `WF8: ...`, todo first. The screens are not
importable by `npm test` (React Native), so each reads the syntax tree of the file it names (the way `videoLoading.test.ts` does) and holds
the numbers from core; what a person sees is the journeys'.

| Id | Unit test | Journey (todo first, then real) |
|---|---|---|
| WF1 | the unedited photo's `Picture` in `card-photo` is `fit="contain"`; the picture box is `theme.line`, clipped, and `cardSize` at 390 px is 257.4 wide with the box 243.4 x 296 | `replay`: a 4:3 and a 3:4 card at 390 and 320 px |
| WF2 | `CardPhoto` places at `fitRect` of `editedSize`, no `coverRect` left in `Cards.tsx` | `replay`: a fourth seeded photo, 16:9 with a crop to the middle half, its card at 390 and 320 px: the `EditedPicture`'s rect keeps the edited shape inside the box; a NATIVE_UNVERIFIED line |
| WF3 | (a 1 px or 2% tolerance in the journey's reads) `Still`'s `Picture` is `fit="contain"`; the standing picture's and the stack entry's boxes are `theme.line`; `PICTURE.size` 36, `STACK` 44 x 50 | `replay`: a 4:3, 3:4 and 16:9 picture standing and in the stack at 390 and 320 px |
| WF4c | the edited video's placement reads `fitRect` of `editedSize` (WF4's scan) | `replay`: a lone plain video; `stacks`: a video turned a quarter (portrait edited shape), a 1:1 video, and a video with no still (its tile): each drawn rect read against its size within 1 px |
| WF4 | `VIDEO_FIT = 'contain'`, read by the `VideoView`'s `contentFit` and the stand's still; the edited video is at `fitRect`; a video with no still keeps its `COLORS.video` tile in `Still` | `stacks`: the moment's videos in turn, `object-fit` and the played video's frame whole in the box |
| WF1b | `drift` over a photo's hold is never above 0, rises strictly across it, ends at 0, starts at -0.03; a video and reduce motion give none (the `RC36` test updated to it) | `replay`: `scaleOf(card-photo)` stays at or under 1.001 over the hold and the picture's rect inside the box |
| WF5 | `Grid.tsx` passes `fit="contain"` to its `MomentPicture`; `gridLayout` and `rowShare` for 1 to 12 pieces are what `main` has (a differential of the pinned numbers) | `stacks`: a 4:3, 3:4 and 16:9 picture in the grid's three cells at 390 and 320 px |
| WF5b | `MomentPicture`'s box ground is `theme.line` only when `fit === 'contain'` and `#ebe7df` otherwise (read from the syntax tree) | `stacks`: the `grid-cell` boxes (not the images) are the same equal squares as before at 390 and 320 px |
| WF6 | `MomentPicture`'s `fit` is optional with default `cover`; no consumer but `Grid.tsx` passes a `fit`; a rendered default is the old tree (a differential test in the scratchpad for the auditor) | the `gallery`, `chronicle`, `journal` pictures unchanged: not re-run, the default is held by the test |
| WF7 | in `Cards.tsx`, `Still.tsx`, `Grid.tsx`, `MomentPicture.tsx`, `Pictures.tsx`, `Stack.tsx`: no ground behind a picture but `theme.line` (and `#ebe7df` where the fit is `cover`), no blur filter, no `<Text` that `main` lacks; the allowed set is `VideoMark`, G24's field and its words band; the scan is shown to fail on a hand-written blur and tint | the existing word and numeral scans of the `replay` journey |
| WF8 | the two journeys name checks `WF8: ...` (a scan) | `replay` and `stacks`: each image's drawn rectangle, from the `<img>`'s `object-fit` and natural size, keeps the photo's aspect and lies inside its frame, at 390 and 320 px |

Each unit test is seen failing with its wiring reverted (the `fit` back to `cover`, the default of `MomentPicture` changed, `Grid` not passing).
G24's VL2 test pins `const VIDEO_FIT = 'cover'`; that literal is what the owner's call changes, so the test moves with it (to `'contain'`, still
"one constant, read by the player and the still").

## The testing's size

Small, a look: the journey holding the change's own checks. `replay` (long, about 20 minutes: run once), `stacks` (about 6 minutes), and
`launch` (the smoke). The journeys naming a changed surface by grep (`replay-picture`, `stack-entry`, `card-photo`, `grid-cell`,
`video-still`): `replay` and `stacks`; `edit` is not run (`EditedPhoto.tsx` and `EditedVideo.tsx` are imported, not edited). A removed
or renamed control: none. The weekly full pass is not this run's.

## Cost

Nothing is read or stored. `contain` and `cover` cost the same to draw (`expo-image`'s `contentFit`; the web's `object-fit`); an edited
card's `fitRect` is one division per render, as `coverRect` was. No per-frame work, no new state, no list grows. The replay's frame loop is
the engine's, outside React (`replay-ceremony`); nothing here reads a frame. Harness: none needed; device only for a long grid on a phone.

## Native paths that will not run on a device

For `docs/NATIVE_UNVERIFIED.md` through `npm run records`: `expo-image` and `expo-video` `contentFit="contain"` on a phone (the player's
bars on iOS and Android: Android's player shutter and iOS's video layer may draw their own colour in a bar, not `#e3e0da`); an edited photo
and an edited video drawn whole (`EditedPicture` and `VideoPicture` at the contain rect, in a card); the 36 px frame and the 44 x 50 stack
entry with a 16:9 photo on a phone; the still under the player with the same fit.

## What is deferred, and why

The frames growing (a 16:9 photo is 32 x 18 px on the map and 38 x 21 px in the stack): not asked, the owner decides after the pictures; filed
in `docs/DEFERRED.md` as an `[owner]` item only if the pictures show it too small to read.

## For every screen it changes: one line per action

There is no new control and no action; the replay's controls (hold, Next, Skip, the stack as a button, a standing picture as a button) are
as they were, and their targets (a standing picture's 44 px hit area, the stack's) are `room.ts`'s and not touched. The owner's task is "see
the entire picture throughout the walk": found by being drawn, on every surface that draws it (the spec's "Every surface").

## Against precedent (decision 0193)

Where the shape departs from the apps in the spec's "How adjacent apps do it": the small pictures (the map and the stack) are whole where
Apple Photos' grid fills a square; the reason is the owner's ask, "the entire picture throughout the walk", and where a photo is the subject
(a card) every app shows it whole. No other departure.

## Defaults taken that make something quieter

None: nothing is muted, smaller or wordless. The bars are `#e3e0da`, the owner's pick. Two consequences, named so the owner can overrule them
after the pictures (the plan review's Silent questions 2 and 4, answered "Keep it as it is" and "Frames stay; judge from the pictures"): a 16:9
photo on the map is small (32 x 18 px, 38 x 21 in the stack), and a video's play mark, kept at its frame's corner, covers about 41% of a 16:9
or 9:16 still on the map and about 31% in the stack. The report pictures a 16:9 and a 9:16 video there (WF4b).

## Judgment calls the steward ruled on

The steward's review of the plan (`/tmp/claude-0/s/052761076741/scratchpad/reviews/tend-inbox-g25-20261206-plan-steward.md`): findings 1 to 6 and 8 accepted
into the criteria above (WF1b, WF4b, WF4c, WF5b, WF7's wording, the tolerance, the adjacent-apps text and the Vision anchors); 7 ruled right (the
viewer's `fitRect` is not edited). The three calls below, as asked:

1. The grid's bars are `theme.line` (`#e3e0da`, the card's ground the owner picked), not `MomentPicture`'s `#ebe7df`, which every other
   host keeps: right, or should the grid's cells keep `#ebe7df`?
2. A video's mark (`VideoMark`) stays at the frame's bottom-right corner (`Still`, `MomentPicture`), so over a bar when the picture is
   wide, not over the picture: right, or should it follow the picture's corner?
3. `fitRect` returns `x`/`y`; `Cards.tsx` converts to `left`/`top` rather than editing the viewer's helper.
