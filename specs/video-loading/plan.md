# Plan: the replay's video card shows it is loading (VL1-VL8)

From G24, under `/tend inbox G24 yes`; the brief is `docs/research/replay-video-loading.md`, read whole and not investigated again.
Read by the steward, not held for the owner (slice `--from`). No mock-up: a restyle within the tokens, the owner's own 0087 look
made visible, one line of words (decision 0259; the spec's "Mock-up"). Everything below is the builder's reading of the code on
`origin/main` at `68df84cb`.

## What it answers, and what it does not

A video's card is a flat `#e3e0da` slab until its first frame. After this the card holds the video's own still (a quiet field where
there is none) from its first drawn frame until the first picture is on screen, and says "This video has not loaded" (the owner's words as amended at the plan's review: true of a slow video as of a broken one; decision 0289) once the
stage stops waiting for a video that showed none. Not the whole picture (G25, next), not a long note's pages (G26), not the pulse's
cost, not a spinner or a bar or a count.

## The base it lands on

`node scripts/tend.js base replay`, Dec 5: lands on a rough base: replay (a change since its sweep added a screen or a control
(d7d2a86, 678bfda, 3d7c93d)). A warning: the slice builds only VL1-VL8 and takes none of the area's items on.

## The shape

What the code does today (`Cards.tsx`, `Skeleton.tsx`, `lib/ceremony/media.ts`, `useMediaWait.ts`): `CardVideo` makes the player
and draws a `VideoView`; a `Skeleton` (a `theme.line` layer, opacity 0.55 to 1) stands over it while `!started && !ended && (inSlot
|| waited)`; `started` is the player's `playingChange` (on the web the `<video>`'s `play` event, which fires at the `play()` call).
`trackWait` (core) decides whether the stage waits; its `mediaWait` stops waiting for a video that never starts or that has stood
still for `mediaStartWait` (2 s).

After:

1. **The first picture, in core** (`lib/ceremony/media.ts`), **epoched by view** (the steward's finding 1). The card keeps `framed`,
   the name of the view (`'plain'` or `'picture'`, as `Cards.tsx` already names them) whose first picture was seen; the picture is on
   screen when `framed === view`, so a view swap (an edited video's size is read after the plain view drew) puts the placeholder
   back with no effect and no extra state. `firstPicture(framed, event, view, web)` returns the new `framed`: `firstFrame` (a
   view's `onFirstFrame`: the `VideoView`'s `onFirstFrameRender`, passed by `Cards.tsx` for the plain view and, through the new optional
   prop, by `VideoPicture` for the picture view, each callback a literal view name and a stable setter, since the web keeps the first
   render's) and `moved` (the player's time strictly past where the kept part starts, `movedPast`, from `timeUpdate`) and `ended`
   (`playToEnd`) set it to the view they name or the current one; `ready` (`readyToPlay`, on the web the element's `canplay`) sets it
   **on the web only**; `play` and `error` never do. `videoStand({ shown, gaveUp })`
   answers `{ placeholder: !shown, words: !shown && gaveUp, pulse: !words }`. The tones: `PULSE` ({ low 0.55, high 1, still 0.75 },
   the skeleton's today), `blend` and `toneGap` over hex colours, so a test can say a field's tone on the ground at each end.
2. **The stage's give-up, in core.** `trackWait` returns `gaveUp` beside `wait`: the stage is in the video's slot (or past it) and
   `startGaveUp` says it has stopped waiting (`stalledMs >= mediaStartWait`, or never started and waited that long), the same two
   rules `mediaWait` already reads, now one function both use. `useMediaWait` hands it to the card through an optional
   `onGaveUp` in its options (held in its existing ref, so nothing new runs per frame: it is the 33 ms check that already runs).
3. **The card** (`Cards.tsx`). `CardVideo` keeps `framed` (`useState`, set through `firstPicture` from the views' first-frame
   callbacks, `statusChange`, `timeUpdate` and `playToEnd`; initialised from `player.status === 'readyToPlay'` on the web) and
   `gaveUp`; `shown` is `framed === view`, and draws `VideoStand` over the `VideoView`
   while `videoStand(...).placeholder`. `VideoStand` is one component with three layers: the field (`Skeleton` with `field`, its tone
   `theme.bg`, drawn only while there is no loaded still and no words), the still (a `Picture` of the video's kept still, `fit={VIDEO_FIT}`,
   the same constant the `VideoView`'s `contentFit` reads, so G25 changes both in one place), and the words. A root view carries
   the one accessible name: "Loading" while it stands, the words when they stand (VL7). The still is `useStill(capture, { ask: false })`
   then `useMediaUri` of `thumbShown`'s ref: it never asks the thumbs shell for a still (decoding a video would compete with the
   player). `TurnVideo`'s "file not found yet" and `MomentCard`'s "video file not found yet" draw the same `VideoStand` (no player
   yet); a photo's card keeps its `Skeleton` and now asks for `field`.
4. **The skeleton** (`Skeleton.tsx`). Two optional props: `field` (the layer is `theme.bg`, a tone lighter than the card's ground,
   in place of `theme.line`) and `silent` (no accessible name: the stand's root speaks for it). The memo's bubble passes neither:
   its look and its name are as before (VL5, and a differential test).
5. **The words** (`lib/quietLines.ts`): `VIDEO_NOT_LOADED = 'This video has not loaded'`, said in `theme.muted` at 14 px, centred,
   in a light band (`theme.glass`) only when a still is under it.
6. **`timeUpdateEventInterval = 0.1`** for every card video (trimmed ones had it): the `moved` fallback needs it.

## Files

Source counted by `book:files` (`src/` and `scripts/`): `src/components/ceremony/Cards.tsx`, `src/components/ceremony/Skeleton.tsx`,
`src/lib/ceremony/media.ts`, `src/lib/quietLines.ts` (the entry's four), `src/components/ceremony/useMediaWait.ts` (the give-up, a
fifth), `src/components/edit/EditedVideo.tsx` (the optional `onFirstFrame` on `VideoPicture`, additive: the owner's allowed departure
from the entry's four files, asked at the plan's review) and `scripts/features.js` (every slice's: IN_PROGRESS and the spec's place):
seven, of about eight allowed. Not touched: `Still.tsx`, `Bubbles.tsx`. The media editor draws `VideoPicture` too: its journey
and tests that cover `EditedVideo.tsx` run (named in the report). Beside them: the spec and this plan,
the unit test, the `replay` journey (the late-video helper inside it: `scripts/e2e/harness.js` and `replayWalk.js` are the loop's
FORBIDDEN `scripts/`), `.claude/rules/replay.md` (a bullet), `docs/PRODUCT.md`, `docs/NATIVE_UNVERIFIED.md` (five items, through
`npm run records`), the research brief's `Status:` (loop never edits `docs/research/`: left, said in the report).

## Rulings (the steward's, at the plan pause, and the owner's answers, 2026-12-05)

1. **A fifth source file, `useMediaWait.ts`.** The words need "the stage stopped waiting", which the hook owns. Alternative: a card-owned
   timer of `mediaStartWait`, which would not stop while the walker holds the replay (the stage's wait does), so the words could stand
   over a held card. The builder takes the hook.
2. **Changed (steward finding 1, high; finding 10; the owner: "Add the optional prop (Recommended)").** The first picture is epoched by
   view and `VideoPicture` takes an optional `onFirstFrame`: an edited video that the plain view drew and `VideoPicture` then replaced
   (a new `<video>` tag, blank until its own load) puts the placeholder back (VL9); the web keeps the first render's callback, so each
   view's is a literal view name and a stable setter; `ready` and `moved` are the fallbacks for the current view; `moved` is strictly
   past `startS`. A regression-class defect of the first draft, fixed whatever the budget.
3. **The words.** The owner's amendment (finding 2, high): "True for both cases (Recommended)", the words "This video has not loaded"
   at the stage's give-up, the option's own example (the owner's to reword), the trigger unchanged, decision 0289 (amends 0286).
   **The words' band over a still** (and none on the bare ground), accepted; the build's picture of it over a dark still goes to the reviewers. The brief draws the words on the field only; a still can be dark.
4. **No `error` status in the trigger.** The owner's call is "once the stage stops waiting" (2 s of no picture); `statusChange` `error`
   would only say it sooner. A refused fetch and a slow one differ only in whether a picture arrives.
5. **The still asks for nothing.** A video just kept shows the field until its still is made elsewhere (VS1: after the keep).
6. **The words' accessible name on a phone.** A card is one accessible element (`accessible` on `replay-card`), so a child's
   "Loading" is read on the web and may be swallowed on a phone: VL7 is carried by the web alone (a phone's screen reader gets the
   steps); a `docs/NATIVE_UNVERIFIED.md` item, not a change to the card's name.
7. **Lens 0.** `docs/expectations/replay.md` holds three proposed lines, awaiting the owner (E-replay-1 to 3). None is amended and
   none is drafted: the area has lines awaiting, which lens 0 only tests against (a walk's reach, `node scripts/walks.js lens replay`,
   lists none). None of the three names the video's card; they are judged provisionally in the run log and none is touched.

## Data

No new truth or cache, no migration, no IndexedDB version, no derivation change (`SNAP_RULES`, `STREET_CODE`, `LANDING_CODE`
untouched), no new dependency, host or native module (`onFirstFrameRender` is the installed `expo-video` ~58.0.13's,
`node_modules/expo-video/build/VideoView.types.d.ts`; read, not recalled).

## Tests per criterion

`src/lib/__tests__/replay/videoLoading.test.ts` (the `replay` feature's folder), written first as todos and committed alone:

- **VL1** `VL1: the placeholder stands from the card's first frame until the first picture, never until play()`: `videoStand` and
  `firstPicture('play')` over a fresh card; the wiring read from `Cards.tsx` (the stand is drawn from `videoStand`'s answer, not from
  `started`).
- **VL2** `VL2: with a still the placeholder is the still in the player's fit and never pulses; with none the field's tone differs from the card's ground at both ends and still`
  (`toneGap` of `blend(theme.bg, theme.line, 0.55)`, `1` and `0.75` against `theme.line`, the hex values read from `ui.tsx`); one `VIDEO_FIT`
  used by the `VideoView` and the still's `Picture`.
- **VL3** `VL3: the first picture is decided per event order, never at play, and no frame shows neither`: orders (firstFrame; play then
  firstFrame; ready on the web and on a phone; moved; ended; error; play alone) and the invariant that `placeholder` falls exactly when
  `shown` rises and never rises back; the wiring of `onFirstFrameRender`, `statusChange` and `timeUpdate` in `Cards.tsx`.
- **VL4** `VL4: a turn's video and a photo's card show the same field`: `TurnVideo` and `MomentCard` read from the syntax tree.
- **VL5** `VL5: the memo's waveform skeleton is unchanged`: `Skeleton`'s default layer is still `theme.line`, `Bubbles.tsx` passes
  neither new prop, and the glow's ends are `PULSE`'s old numbers.
- **VL6** `VL6: when the stage stops waiting for a video that showed none, the words stand; a picture takes them away`: `trackWait`'s
  `gaveUp` at the 2 s of both rules and its absence before; `mediaWait` and the clock's hold unchanged (the existing tests of
  `ceremony.test.ts` stay); the words' text, no digit, no apology, no accent, muted ink read from `Cards.tsx`.
- **VL7** `VL7: the placeholder is named Loading and the words name themselves; the card's own name is as before`: read from `Cards.tsx`.
- **VL9** `VL9: a view swap after the first picture puts the placeholder back until the new view's picture`: `firstPicture` per view
  (plain first frame, then the picture view: `shown` false; a late `firstFrame` of the gone view counts for nothing; the picture
  view's own frame, or `moved` / web `ready` for the current view, shows it), `movedPast` strict at `startS` (a trimmed video's
  `currentTime` before metadata), and the wiring read from the syntax tree: each view's first-frame callback is a literal view name
  with a stable setter, `framed` starts from `readyToPlay` on the web only, `VideoPicture` is handed `onFirstFrame`.
- **VL2's tones**: the dim end at 9 levels or more on every channel and the span at 8 or more on the largest, with the numbers in
  the test (the steward asked for N and M written there; 12 and 8 cannot both hold for `theme.bg`: spec "Chosen").
- **VL8** the `replay` journey (below), checks added as `check.todo(` first, then real.

Seen failing with the wiring reverted, as the faster lane asks: each decision's test with its call removed, the wiring tests with the
stand left on `started`.

## The `replay` journey (VL8)

A block before RC4's, after the walk's own flow, in the same browser: it installs the late video **inside the journey file** (the
harness is FORBIDDEN `scripts/`): `URL.createObjectURL` of a `video/webm` blob returns a same-origin URL under `/__late/`, and
`pg.route` fulfils it after a delay (4 s) or aborts it (the refused fetch). Then, at 390 and at 320 px, each reached with "Watch
again" and Next to the video's moment:

- **the field:** the video has no kept still; the card's placeholder is the field from the card's first frame; its composite tone on the
  ground read every 50 ms through a full pulse differs from `rgb(227, 224, 218)` by the floor at both ends; no `<video>` frame yet
  drawn (`readyState` 0); the pictures at the dim and the bright end.
- **the still:** the moment's piece gets `thumb_path` of the journey's own picture; the card's placeholder is that still (`video-still`,
  `object-fit` the player's), no field and no pulse, the same box as the `<video>`; the picture, and the `<video>`'s first frame
  replaces it (it goes when the bytes arrive, not at the `play` call, which the journey records).
- **the words:** at the stage's give-up (2 s) with no picture the words "This video has not loaded" stand over the field and over
  the still (the pulse stopped); when the late bytes arrive (4 s) they go and the picture stands.
- **a swap:** an edited video (a trim, so it is the edited path) whose size is read after its first picture: sampled on every animation
  frame across the swap, each sample has the placeholder or a `<video>` with `readyState >= 2` and `videoWidth > 0` (the steward's
  finding 4); if the page cannot be made to swap late the unit test carries VL9 and the report says so.
- **the refused fetch:** the words stand at the stage's give-up and stay to the card's end; the card kept its slot (its life is
  about the 2 s wait longer than a video that played, not longer than `mediaStartWait` more); picture.
- **a photo's card** shares the skeleton (VL4): with the photo's own bytes (`image/png`) served late the same way, the first card
  ("Blue door") shows the visible field until its picture loads, its tone read as above. If the page cannot hold a picture late,
  the wiring test carries VL4's photo half and the report says so.
- **the memo's bubble** skeleton: read as before (`memo-skeleton` still stands beside its play button, in its old tone).
- no bar, spinner or numeral on the card (the existing scan).

The existing RR23 checks stay as they are (the field keeps the test id `media-skeleton`).

## The testing's size

**Small** to **flow** by `docs/TESTING.md`'s table: a screen's look and what it reads from the player. The journeys: `replay` (the
new checks; about 12 minutes whole), `stacks` (videos in turn: read for the test ids; about 4 minutes, run once), `launch` (the
smoke), none for `Bubbles.tsx` (unchanged, a unit test holds it). `npm test` alone; typecheck and lint. Journeys named by grep for
`media-skeleton`, `video-sound`, `<video>` in `scripts/e2e/journeys/`: `replay` only.

## Cost (`.claude/rules/performance.md`)

n is one card at a time (one video, or one turn of a moment's few). Reads: one `Picture` of the still (already decoded and cached by
the stack and the map's pictures: `cachePolicy` `memory-disk`). Per frame: nothing new; the field's pulse is the skeleton's `Animated`
loop (about sixty small commits a second on the web while it is up, `docs/DEFERRED.md` "Replay ceremony", unchanged and now up for
the whole load where it was gone at the `play()` call; with a still there is no pulse at all). `timeUpdate` at 10 Hz on every card
video, as a trimmed one already has. The 33 ms check is the one that already runs. Harness: none (the pulse's cost is the
deferred item's); the phone's real cost is `docs/NATIVE_UNVERIFIED.md`.

## Native paths that will not run on a device (`docs/NATIVE_UNVERIFIED.md`, through `npm run records`)

`onFirstFrameRender` on iOS (`VideoView.swift`) and Android (`VideoView.kt`) against the real first picture; the still under the
Android ExoPlayer's shutter (`useExoShutter`, default false) and under the player on iOS; a video's real time to its first picture on
a phone (the measurement is Chromium with a late first byte); Safari: WebKit's blink after `load()`, and whether `loadeddata` or
`canplay` is the first picture there; "Loading" and the words read by VoiceOver and TalkBack through the card's one accessible element.

## Goals to controls

No control is added or moved: the card has none of its own beyond "Tap for sound" (untouched). The words are not a button. Where the
owner looks first: the video's card at the moment it arrives on the replay's path, the frame under the card's caption.
Quieter defaults taken: the field is lighter than the ground by 17 to 20 levels at full and about 10 at its dim end (the brief's
candidates), the words are 14 px muted ink with no mark or icon, and no count of anything. Against precedent: Apple Photos,
Google Photos and Instagram show a spinner with the still; this shows none (VISION, restraint), the owner's call.

## Deferred

A made still for a video with none (VS1's); the pulse's cost; the memo's own
failure words (a memo that cannot be played, not asked); a still-less field's tone on a `reduce` phone beyond the one still tone.
