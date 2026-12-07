<!-- Repo first: from the owner's proposal G25 (docs/STATUS.md, "Next evolutions"; filed 2026-12-03 from the owner's /investigate,
     "In the replay screen, I noticed that the pictures are not to fit. So it shows a cropped thumbnail instead of the whole view. We
     should consider a sizing strategy so that on replay we see the entire picture throughout the walk"), answered yes in person
     2026-12-06 ("Yes, build G25 (Recommended)"), built under `/tend inbox G25 yes`. Not a tab of the concept doc
     (https://claude.ai/artifact/6P9aUdZJAdReBi6yFVtwa7); it amends the way the moment stacks' MS17 and decision 0123 fit a grid's
     pictures (decision 0287). -->

# The replay shows every photo whole (WF)

Dec 6, 2026 · the owner

The owner's words (/investigate, Dec 3): "In the replay screen, I noticed that the pictures are not to fit. So it shows a cropped thumbnail
instead of the whole view. We should consider a sizing strategy so that on replay we see the entire picture throughout the walk." The brief
is `docs/research/replay-pictures-whole.md` (what each surface draws today, why it reads wrong, the options and the owner's four calls);
this slice builds G25's eight criteria and no more. Decision 0287 records the amendment.

## What this slice answers, and what it does not

- **It answers a crop.** Every picture the replay draws fills its frame with `cover` and cuts what does not fit: the card's fixed portrait
  box (243.4 x 296 px at 390 px wide) cuts 38% of a 4:3 landscape photo and 54% of a 16:9 one; the picture left standing on the map
  (32 x 32 px) and the stack entry cut a landscape or portrait photo by a quarter to nearly half, though the small copy they draw holds the
  whole photo; the grid's square cells cut the same way, and a video's card and still too. After this slice each of them shows the whole
  picture inside the frame it has, centred on the card's own grey `#e3e0da` (`theme.line`), with bars where the shape leaves room.
- **A photo's drift ends at the whole photo** (the plan review, the owner's call): a held photo's slow growth (RC36) would crop a `contain` photo
  by 3.6 px a side at its end, so the drift now runs from 0.97 to exactly 1: the photo grows to whole as its hold ends. The one core change, the
  drift value's range in `lib/ceremony/rhythm.ts`.
- **The frames keep their sizes.** `PICTURE` (36 px), `STACK` (44 x 50), the card's picture box, the camera's settling of a pin under a
  card, the overlap rule and the stack's bound are `lib/ceremony/room.ts`'s and are not touched (no core change). Only what is drawn
  inside each frame changes: `cover` to `contain`.
- **It amends MS17 and completes RC28 and RC34.** MS17 ("each picture cropped to fill its square", the owner's round 2 answers of Nov 10,
  `specs/moment-stacks`) now reads: each picture whole in its square cell. The mirror of that spec is the owner's doc and is not edited
  here (decision 0287). RC28 and RC34 said where a picture stands and never how it is fitted; they are completed, not reversed.
- **The other surfaces are as they were.** `MomentPicture`'s new `fit` defaults to `cover`: the gallery's tiles (MG21, 0139), Chronicle's
  moment cards, the journal's entries and stacks, a thread's rail and responses, the Add to this moment list, a memory's preview, the
  reminder card, the map's round pins (0154) and the viewer (0003, already whole) are not touched, and a test holds it.
- **G24's placeholder takes the same fit.** The still G24 holds under a loading video card reads `VIDEO_FIT`, the one constant the player
  reads, so the whole frame stands in the same box before and after the first picture. G24's field is removed once the still has loaded,
  so no pulse ever shows in a bar; the bars are the card's own `#e3e0da`, which the field's tone differs from (VL2).
- **Never seen on a phone.** The e2e runs Chromium; `expo-image` and `expo-video` `contentFit="contain"` on a phone, an edited photo and an
  edited video drawn whole, and the 36 px frame and the 44 x 50 stack entry with a wide photo are `docs/NATIVE_UNVERIFIED.md` items.

## Vision

```
Idea: In the replay a photo is shown whole, never cropped to fit a frame, on the card, on the map where it stands, in the stack, in a moment's grid and as a video.
Verb: return (a moment comes back as it was kept; nothing is cropped away)
Touches: VISION's question for Return, "does it bring the moment back as it was?" (a crop is the nearest thing to bringing back less); Always, "Restraint in motion, colour and copy: the content is the novelty, not the chrome" (a plain ground, the card's own grey, never a blurred or tinted fill; the photo's slow growth to whole is the card's own drift, no new motion); neighbours, not anchors: Always, "A moment carries its context" (a cropped thumbnail is the nearest to a bare one), Always, "Moments and the trace are truth", Never, "Editing out the lows" (a crop decides what the walker sees, at the least); decisions 0139 and MG21 (the gallery's whole-in-square option, kept as it is), 0003 (the viewer is whole), 0206 and RC28/RC34 (the picture stands at its place: completed, not reversed), 0123 and MS17 (the grid's square crops: amended by 0287, the owner's call), 0203 and 0206 (the grid kept as a form), 0154 (the map's pins unchanged).
Verdict: aligned
Shape: as answered: every photo whole inside its frame on `theme.line` (#e3e0da); frames, camera, overlap rule and stack bound unchanged; the grid keeps its equal square cells; a video's card and still whole.
Precedent: Relive's trip replay shows a photo whole with black bars and no crop (support text via a search result, page not read: unverified); Apple Photos' viewer is whole and its grid fills a square beside an Aspect Ratio Grid (a search result's quotation of Apple's guide: unverified); this app's gallery has the same two fits (MG21, 0139; verified in this repo). Instagram's blurred fill and iMovie's crop-to-fill are counter-examples (unverified).
Criteria: WF1-WF8, G25's eight, with WF1b, WF4b, WF4c and WF5b the plan review's.
Open: none.
```

## Decisions

The owner's calls, in person, 2026-12-03 (`docs/research/replay-pictures-whole.md`, "The owner's calls"), each "(Recommended)", and decision 0287:

- **Scope:** "Everywhere the replay draws a photo (Recommended)": the card, the pictures standing on the map and the stack.
- **Fit:** "Whole in today's frame, with bars (Recommended)" (offered, not chosen: the frame follows the photo's shape; a blurred fill; the
  gallery's setting).
- **Ground:** "The card's own light grey #e3e0da (Recommended)" (offered, not chosen: white; black).
- **Grid and video:** "Yes, all whole (Recommended; reverses MS17's crops)" (offered, not chosen: the grid stays cropped; the grid whole and a
  video filled).
- **Build it:** "Yes, build G25 (Recommended)" (the owner, in person, 2026-12-06): the entry's own calls from the Dec 3 `/investigate` stand.

The owner's answers at the plan's review, in person, 2026-12-06 (the steward's four Silent questions), each "(Recommended)":

- **Photo drift:** "End the drift at the whole photo (Recommended)": a photo held in its card (RC36) grows a few hundredths closer over its hold; under `contain` that would crop it at the end of the hold, so the drift now runs from 0.97 up to exactly 1 (the drift value rises to 0 as the hold ends): never cropped, the photo grows to whole. A small core change (`lib/ceremony/rhythm.ts`), the owner's: amends RC36's "drifts 3% closer" to "grows 3% to whole".
- **Play mark:** "Keep it as it is (Recommended)": a video's mark stays at its frame's corner (about 41% of a 16:9 or 9:16 still on the map, about 31% in the stack), not moved to the picture's corner and not shrunk.
- **Grid bars:** "Yes, the card's grey everywhere (Recommended)": the grid's bars are `#e3e0da`, the cells no longer read as squares beside the 4 px gaps; the cell boxes stay equal squares.
- **Small frames:** "Frames stay; judge from the pictures (Recommended)": `PICTURE` and `STACK` keep their sizes; the build's pictures at 390 px decide whether the owner asks for more.

Chosen as the build's own (the owner pushes back on the pictures):

- **One fit word per surface, from one rule.** `contain` is `Picture`'s existing `fit` (`expo-image`'s `contentFit`) and `expo-video`'s
  `contentFit`; an edited photo or video is drawn at its edited shape's `fitRect` (the rect the viewer already uses, `EditedPhoto.tsx`) in
  place of the card's `coverRect`, which goes.
- **The grid's ground** comes from the fit, in one place, `MomentPicture`: `theme.line` when the fit is `contain`, `#ebe7df` otherwise (the other
  surfaces' empty-cell tone, which stays), with a comment saying why.
- **`VIDEO_FIT` changes in one place** (G24's constant): `cover` to `contain`; the unit test G24 wrote that pins the literal is the one
  that moves with it (VL2 is held as written: one constant, the player and the still reading it).

## Mock-up

Not needed: a fit and a ground within tokens (`.claude/skills/mockup.md`, "When one is needed": a restyle of small elements; decision 0259:
"when in doubt, build and show"); no new screen, sheet, dialog, flow, transition or component. The candidates, drawn as CSS stand-ins at
the app's real sizes, are in `docs/research/replay-pictures-whole/` (`cand-cards-1170.png`, `cand-small-1170.png`, `cand-ground-1170.png`);
the pictures of the built states at 390 and 320 px go in the build's report.

## How adjacent apps do it

The job: show a photo whole, or filled, in a small frame in a replay (`docs/research/adjacent-apps.md`, "Show a photo whole or filled in a
small frame (Return)").

- **Relive** (route replay, 16:9): a 4:3 photo "will be displayed with black bars on the sides", a vertical photo "always" does, no setting:
  bars, never a crop. Source: https://support.relive.com/kb/guide/en/full-screen-photos-in-my-video-iiwAIXKbGq/Steps/3669594 , as a
  search result gave it (the page returned 404). **Unverified**.
- **Apple Photos** (iOS): Square Photo Grid fills a square; Aspect Ratio Grid shows each thumbnail "in its captured dimension"; the viewer is
  whole. Source: a search result's quotation of Apple's iPhone guide, https://support.apple.com/en-gw/guide/iphone/iph4efb36f5c/ios .
  **Unverified**.
- **This app's gallery** (MG21, decision 0139): the same two fits, Square (cover) and Aspect (contain), through `Picture`'s `fit`. Source:
  `src/components/gallery/`, read Dec 6, 2026. **Verified** (the code).
- **Instagram Stories**: blurred or black bars, or a crop; the blurred fill is the counter-example (decoration made of the photo's own
  pixels, against restraint). Source: marketing blogs that disagree (https://instasize.com/blog/why-are-my-instagram-stories-big).
  **Unverified**.

- **iMovie**: Fit, Crop to Fill or Ken Burns, chosen by the maker (from memory). **Unverified**; a counter-example.

Where this departs: the small pictures (the map and the stack) are whole where Apple Photos' grid fills them, because the owner asked for "the
entire picture throughout the walk". Relive and Apple's viewer show a photo whole where it is the subject (both unverified); Instagram and iMovie crop or
fill by choice. The bars are the card's own grey `#e3e0da`, not Relive's black: the owner's call.

## Every surface (decision 0167)

From the code (`grep -rn "<Still\|<MomentPicture\|contentFit\|fit=\"cover\"" src`):

- **A photo's card** (`MomentCard`'s `card-photo` in `Cards.tsx`, drawn by `Stage` for a walk's replay and `src/app/day/[key].tsx` for a day's):
  WF1. The same component in both; the `replay` journey carries it.
- **An edited photo's card** (`CardPhoto`, `EditedPicture`): WF2.
- **The picture standing on the map** (`Pictures.tsx` through `Still`) and **the stack at the right edge** (`Stack.tsx` through `Still`): WF3.
- **A video's card**, plain (`VideoView`), edited (`VideoPicture`), in its turn in a moment's card (`TurnVideo`, `Turns`), the still under it
  while it loads (`VideoStand`), and a video's still on the map and in the stack (`Still`): WF4. A video with no still keeps its tile
  (`COLORS.video`, unchanged).
- **A moment's grid** (`Grid.tsx` through `MomentPicture`): WF5.
- **Not hosts, unchanged (WF6):** the gallery's tiles, Chronicle's `MomentCard`, the journal's `Entry`, `Slip` and its own `StackGrid`,
  `ThreadsRail`, `ResponseEntry`, `AddToThread`, `NoteText` (all `MomentPicture` with its default), `MemoryPreview`, `ReminderCard`, the
  round pins (`CapturePinView`), the viewer (`CaptureView`).

## Criteria

G25's eight, in its words, numbered with the slice's prefix. The owner's task is "see the entire picture throughout the walk": there is no
control; a whole picture is found by being drawn whole, on every surface that draws it.

1. **WF1** A photo's card shows the whole photo, a 4:3 landscape and a 3:4 portrait alike, with nothing cut off at 390 and 320 px; the picture
   box keeps its size (243.4 x 296 at 390 px) and the photo is centred in it on `theme.line` (#e3e0da).
   **WF1b** (the plan review's, the owner's call) The photo is whole for all of its hold, the drift included: the drift's scale is never above
   1 (it runs from 0.97 to exactly 1 over the hold, the drift value rising to 0), so nothing is cut at any frame; and it still moves across
   the hold (RC36, "never looks frozen"). A unit test over the plan; the journey reads the photo's scale against its box.
2. **WF2** An edited photo's card shows its edited shape whole.
3. **WF3** A picture standing on the map and an entry in the stack show the whole photo on the same grey; `PICTURE`, `STACK`, the overlap rule,
   the camera's pin settling and the stack's bound are unchanged. A 1:1 photo fills its frame on the map only (the stack's 38 x 40 leaves a bar
   of about 1 px): the journey's reads carry a tolerance of 1 px or 2%.
4. **WF4** A video's card (plain, edited, and in its turn in a moment's card) and its still show the whole frame; a video with no still keeps
   its tile; the still G24 puts under the player while it loads takes the same contain fit as the player (one constant), so the whole frame
   stands in the same box before and after the first picture, and its bars are the same #e3e0da that G24's loading field must differ from
   (G24's VL2).
   **WF4b** The report pictures a 16:9 and a 9:16 video on the map and in the stack at 390 px and records the share of the still the play mark
   covers (no pass or fail number: the owner judges from the pictures).
   **WF4c** A lone plain video's card, a video turned a quarter (its edited shape portrait), a 1:1 video and a video with no still (its tile)
   are drawn and their rects read against the video's own (or edited) size within 1 px.
5. **WF5** A moment's grid keeps its equal square cells, their count, the 3 x 3 closest square, the scroll past nine and a last row's shared
   widths, and shows each picture whole in its cell.
   **WF5b** The grid's cell boxes (not the images) are the equal squares they were; a cell's ground is `theme.line` only where the fit is
   `contain` (a unit assertion), `#ebe7df` for every other host.
6. **WF6** `MomentPicture`'s new `fit` defaults to `cover`: the gallery, Chronicle's moment cards, the pins, a memory's preview, the reminder
   card and the viewer are unchanged (a test holds it).
7. **WF7** No count or word is added, no picture's pixels are altered or beautified, and no ground is drawn behind a picture's bars but
   `theme.line` (`#ebe7df` where the fit is `cover`), no blur filter, no new `Text`: a scan of the four files and `Pictures.tsx` and `Stack.tsx`
   names the allowed set (`VideoMark`, G24's field and its words band), and is shown to fail on a hand-written blur and tint.
8. **WF8** The `replay` and `stacks` journeys picture a 4:3, a 3:4 and a 16:9 photo at 390 and 320 px and read that each image's drawn rectangle
   keeps the photo's own aspect inside its frame, within 1 px or 2%.

Done when (G25's): on the web build at 390 x 844 and 320 x 568, a replay of a walk with a 4:3 landscape photo shows all of it on the card (the
house, both trees, the L and R marks, the whole border), centred on the grey with bars above and below; the picture standing on the map and
the stack entry show the whole photo; a 3:4 portrait and a 16:9 photo show whole; a moment of several pieces shows each whole in its square
cell; a video card shows its whole frame.

## Not in this slice

- **The frames growing** so a 16:9 photo is more than 32 x 18 px on the map and 38 x 21 px in the stack: not asked; `PICTURE` and `STACK`
  keep their sizes (the owner may overrule after seeing the pictures).
- **A frame that follows the photo's shape** (the brief's option B), **a blurred or tinted fill** (C), **the gallery's setting** (E): offered
  and not chosen.
- **The card's full-file decode.** The card draws the full file and not the small copy; a thumbnail would not change the fit. Not touched.
- **The map's round pins, the viewer, Chronicle's moment cards, the gallery, a memory's preview, the reminder card:** as they were (WF6).
- **A long note's pages** (G26): the bubble, not the card. Not touched.

## Tests

Unit: `src/lib/__tests__/replay/wholePictures.test.ts` (WF1-WF8, WF1b, WF4c, WF5b and `whole-pictures audit 1` to `3`: the screens read from their syntax trees, the plan's frames for the drift, a scan of the six files for a blur, a tint or a ground but the card's grey, each seen failing on hand-written snippets), with three existing tests amended because each pinned what the owner changed (`moment.test.ts` RC36, `videoLoading.test.ts` VL2, `captures/pictures.test.ts` EI5). Journeys: `replay` (a block of its own, `wholePictures(h)`, over eight shapes seeded in `scripts/e2e/wholePictures.js`: every photo's and video's card at 390 and 320 px with the test pictures' magenta border read at the corners of the drawn rectangle and the card's grey in the bars, every frame of every photo card's life, the pictures standing on the map and in the stack, WF4b's share of a still under the Play mark) and `stacks` (the grid's three shapes, the cells' boxes and grounds, a 1:1 video in a moment's card).

## Record

2026-12-06 and 07, branch `tend/inbox-g25-20261206`, from G25 under `/tend inbox G25 yes` (the owner's word, in person, 2026-12-06: "Yes, build G25 (Recommended)"; the plan pause's four answers, each "(Recommended)": "End the drift at the whole photo", "Keep it as it is", "Yes, the card's grey everywhere", "Frames stay; judge from the pictures"). WF1-WF8, WF1b, WF4b, WF4c and WF5b built, test-first by history. Six source files (`rhythm.ts` and its comment in `types.ts`, `Cards.tsx`, `Still.tsx`, `Grid.tsx`, `MomentPicture.tsx`), the shared journey helper and `scripts/features.js`; the review added a comment-only edit to `motionTokens.ts`. No dependency, no migration, no derivation bump, no data-model change; the only core change is the drift's range (0.97 up to 1, `rhythm.ts`), the owner's call.

Evidence at the head: `npm test` 4565 tests, 4564 ok, 0 failed, 1 todo (the suite's own); typecheck and lint clean (18 warnings, none new); `check:docs` ok. Journeys on the web build (Chromium, DPR 1): `stacks` 46, `launch` 76, `gallery` 45, `videothumbs` 16, every check ok; `replay` run with `E2E_SOFT=1`: 215 ok and 18 not ok, the same 18 that are red on main's own export (the whisper and last-view lines: `replay-ceremony ui 1, 3, 5, 10, 12, 13, 14`, RC25, RC26), none this change's. The old and new differential (`MomentPicture`'s default is `cover` on `#ebe7df` as at the base, the style order is as it was, no host but the grid passes a `fit`, the drift is the old value minus 0.03 under the same condition) passes. Every frame of every photo card's life at 390 px: scale 0.9706 to 0.999997, the picture never outside its box (475 frames).

**The diff review** (the auditor and the ux-reviewer; nothing high): the auditor's 1 (medium), the field could show in the bars of a video card when a stand is made anew (an edited video's view swap, the card's own player taking over from the one waiting for its file), because the stand's memory of a loaded still restarted: fixed by `STILLS_LOADED` in `Cards.tsx` (outside the stand), unit-tested (`whole-pictures audit 1`) and read in the `replay` journey; the web journey could not make the swap in the order the code allows (the plain view's picture before the size is read), so its frame check is a guard and the unit scan is what fails without the fix. The fix changed one older check: `RR23`'s journey line read the field on every sight of the video's still and so relied on the flash this fix removes; it now reads the stand (the video's own still, or the field), as G24 amended RR23. The auditor's 2 (the ground behind a video in a turn was pinned by nothing, WF7's allowed grounds being by file): `whole-pictures audit 2` names every ground in `Cards.tsx` by its style key, and the 1:1 video's check asserts its bars. The auditor's 3 (a plain video's check read no pixel): `whole-pictures audit 3`, the video's border at the corners of its own rectangle and the grey beside it. The auditor's 4 (two comments said the photo drifts closer): fixed, comment only. The auditor's 5 and the ux-reviewer's 3 (an edited photo taken with the phone on its side; a very pale photo on the card's grey): two additions to the second `docs/NATIVE_UNVERIFIED.md` item. The ux-reviewer's 1, 4 and the auditor's optional stack-entry pixel read are filed in `docs/DEFERRED.md` as `[loop]` lows.

**The panorama's sliver** (the ux-reviewer's 2, low, for the owner): a 4:1 panorama is 32 x 8 px on the map and about 6 px in the stack, a strip too thin to recognise. It is a known consequence of the owner's "Frames stay; judge from the pictures" and of the 16:9 line the brief already drew; the frames are theirs to change after seeing the pictures (decision 0287 is not rewritten here). The Play mark covers about 41% of a 9:16 video's still on the map and about 33% in the stack (WF4b, the pictures are the evidence): kept, the owner's answer.

**Left `replay` no rougher** (`tend.js base --here replay`): its own report says the area lands on a rough base because of a screen or a control added since its sweep (d7d2a86, 678bfda, 3d7c93d), none of them this change; this change adds no screen, control or word.

**Not run:** a phone (expo-image and expo-video `contentFit="contain"` on iOS and Android, an edited photo and video drawn whole, the 36 px and 44 x 50 frames with a wide photo, the largest text size, VoiceOver and TalkBack: two `docs/NATIVE_UNVERIFIED.md` items), Safari and WebKit.
