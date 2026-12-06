<!-- Repo first: from the owner's proposal G24 (docs/STATUS.md, "Next evolutions"; filed 2026-12-03 from the owner's
     /investigate, "When loading videos on the replay screen, sometimes it takes a bit to load up and it shows a blank
     photo"), answered yes in person 2026-12-05 ("Proceed with defaults"), built under `/tend inbox G24 yes`. Not a tab of
     the concept doc (https://claude.ai/artifact/6P9aUdZJAdReBi6yFVtwa7); it amends the way RR23 of specs/replay-rhythm and
     decision 0087 end the loading skeleton (decision 0286). -->

# The replay's video card shows it is loading (VL)

Dec 5, 2026 · the owner

The owner's words (/investigate, Dec 3): "When loading videos on the replay screen, sometimes it takes a bit to load up and it
shows a blank photo. We should instead have at least a skeleton loader field so that the user is aware that the media is being
loaded." The brief is `docs/research/replay-video-loading.md` (what the card draws, the timeline of one video's load, why it reads
wrong, the options and the owner's three calls); this slice builds G24's eight criteria and no more. Decision 0286 records the
amendment.

## What this slice answers, and what it does not

- **It answers a blank slab.** A moment's video is a white card whose picture area is the flat ground `#e3e0da` for as long as the
  video takes to show its first frame, up to 3.8 s of a 4 s late load in the brief's measurement. Two causes, each enough on its own:
  the skeleton leaves at the `play` event, which on the web build is the `play()` call, before any data (WebKit loads nothing before
  it); and the skeleton is `theme.line` pulsing over `theme.line`, so its pulse was never seen. After this slice the card holds the
  video's own still (a quiet field where it has none) from its first drawn frame to the video's first picture, and says in words
  when the stage has stopped waiting for a video that showed none.
- **It amends RR23 and 0087, on purpose.** RR23 ("it goes as soon as the medium plays, or when the stage stops waiting for it") now
  reads: it stays until the first picture is on screen; when the stage stops waiting for a video that has shown none, plain words
  stand instead. The mirror of `specs/replay-rhythm/spec.md` is the owner's doc and is not edited here (decision 0286); this spec
  is where the amended line lives. The keep-awake half of 0087 is untouched.
- **It is not the whole-picture slice.** Whether a card's picture is whole or cropped is G25's, built after this one; both edit
  `Cards.tsx`. The placeholder is `absoluteFill` of the media frame, so it takes whatever box G25 gives it, and the still takes the
  same fit as the player from one constant (`VIDEO_FIT`), which G25 changes in one place.
- **The memo's waveform is untouched.** `Skeleton` is shared; the visible field is a variant the card asks for, and the bubble's
  waveform skeleton (on white, where its pulse is already seen) keeps its look (VL5).
- **Never seen on a phone, or in WebKit.** The e2e runs Chromium. `onFirstFrameRender` on iOS and Android, the still under
  Android's ExoPlayer shutter, the still under the player on iOS, a video's real time to its first picture, and Safari's blink after
  `load()` are `docs/NATIVE_UNVERIFIED.md` items.

## Vision

```
Idea: "When loading videos on the replay screen, sometimes it takes a bit to load up and it shows a blank photo. We should instead have at least a skeleton loader field so that the user is aware that the media is being loaded." (shaped as answered: the video's own still, a quiet field where it has none, held until the first picture is on screen; plain words for a video that fails)
Verb: return (the replay gives a moment back; its card is the moment, or a plain sign that it is coming, never a blank)
Touches: Always, "Restraint in motion, colour and copy: the content is the novelty, not the chrome" (no spinner, no bar, no count, no accent; one soft pulse on the field only, still with reduce motion); Always, "The lows stay in" (a video that cannot be played is said plainly, not covered by a still that pretends); Always, "A moment carries its context" (the still stands in the card with its caption strip, never as a bare thumbnail); Never, "Simulated or sample data" (not touched: the still is the video's own frame and the field a plain ground); Never, "Celebration" and "Tallies" (kept); decisions 0087 (the owner's own call: its "goes as soon as the medium plays" is amended by 0286), 0139 (media bare tiles), 0203 and 0085 (the clock waits for media: kept). "This video has not loaded" (the words as amended by the owner, 2026-12-05; the entry said "This video could not be played"): plain, no apology, no cheer, no digit, no accent.
Verdict: aligned (the owner's own shipped call, made to do what it says)
Shape: the placeholder holds from the card's first drawn frame to the video's first picture; the video's own still stands there where it has one (it never pulses), a field visibly lighter than the card's ground where it has none, with 0087's soft pulse; the first-picture signal is the player's (native `onFirstFrameRender`; on the web the first frame), never `play`; with the stage no longer waiting for it, the words replace the placeholder, and a late picture takes them away.
Precedent: Apple HIG Loading (verified): show something, then replace it; MDN video `poster` (verified): the first frame is the poster; WebKit bug 234743 (verified): on iOS the poster vanishes at `play()`, so the still is our own layer; NN/g (verified): a pulse can distract, a blank frame reads as broken; Apple Photos, Google Photos, Instagram show the still with a spinner (from memory, unverified: the spinner is a counter-example here).
Criteria: VL1-VL8, G24's eight.
Open: none (the failed-video words are read by the steward at the plan pause).
```

## Decisions

The owner's calls, in person, 2026-12-03 (`docs/research/replay-video-loading.md`, "The owner's calls"), each "(Recommended)", and decision 0286:

- **What stands in the card until the video's first picture:** "The video's own still, a quiet field if none (Recommended)".
- **When it goes:** "Stay until the first picture is on screen (Recommended)" (amends RR23 and 0087's "goes as soon as the medium plays").
- **A video that never loads:** "Plain words once the stage stops waiting (Recommended)", the words "This video could not be played".
  **Amended by the owner, in person, 2026-12-05, at the plan's review** (the steward's finding: the stage gives up at 2 s, and a slow
  video that would have shown at 4 s was told it "could not be played"): "True for both cases (Recommended)", the option reading: say
  it at the 2 s give-up, in words true whether the video is slow or broken, gone the moment a picture arrives. The words are the
  option's own example, **"This video has not loaded"** (the builder used the example as written; the words are the owner's to
  reword). The trigger is unchanged. Decision 0289 (amends 0286).
- **The shared file:** "Add the optional prop (Recommended)" (the owner, in person, 2026-12-05, the steward's finding 10): an optional
  `onFirstFrame` on `VideoPicture` (`src/components/edit/EditedVideo.tsx`, also the media editor's), additive, the editor's behaviour
  unchanged. The owner's allowed departure from G24's four files: seven source files with it.
- **Build it:** "Proceed with defaults" (the owner, in person, 2026-12-05, after G24 was named as next to build).

Chosen as the build's own (the owner pushes back on the pictures):

- **The field's tone** is `theme.edge` laid over the card's ground `theme.line` and pulsed between `FIELD_PULSE` 0.2 and 0.36 (0.28
  still with reduce motion), so it reads against the card's white frame (`theme.surface`) as well as against its own ground: about
  45 to 70 levels from white, about 18 from the ground, a span of about 14 (the diff review found the first choice, `theme.bg`,
  within 6 to 9 levels of the white frame). A unit test holds the field at 40 levels or more from white at its brightest, 9 or more
  from the ground, and the pulse's span at 12 or more; the journey reads the rendered colours against the frame.
- **A still is drawn over the field only until it has loaded.** The field is the cover for the milliseconds a cached still takes to
  decode, and is removed once the still has loaded, so no pulse ever shows under a still (and none will show in G25's bars).
- **The words stand in a light band over a still** (`theme.glass`, the ink), since muted ink on a dark frame cannot be read; over
  the bare ground (no still) they stand with no band, as the brief's candidate D draws them. The placeholder's field goes while the
  words stand: a card that has stopped waiting does not keep pulsing.
- **The trigger for the words is the stage's own give-up** (`trackWait`'s, core, 2 s: `mediaStartWait`), not the player's `error`
  status: the owner's call is "once the stage stops waiting", and an error status would say it at most 2 s sooner. A refused fetch
  and a slow one are told apart only by whether a picture arrives (VL6).
- **The first picture is `onFirstFrameRender` everywhere it exists**, backed by the web's `canplay` (`readyToPlay`: a frame can be
  drawn) and by the player's time moving past where the kept part starts, so a missed or absent event can never leave a still
  standing over a playing video. The first picture belongs to the view that draws it: an edited video is first drawn by the plain
  view, then (once its size is read) by `VideoPicture`, a new `<video>` tag that is blank until its own load; a picture seen in one
  view is not the other's, and a swap puts the placeholder back until the new view's picture (VL9). `VideoPicture` takes an optional
  `onFirstFrame` for it (the owner's allowed departure).
- **The web's listener keeps its first callback** (`VideoView.web.js`'s effect depends on the ref and the picture-in-picture
  callbacks, not `onFirstFrameRender`): each view's callback closes over a stable setter and a literal view name only, a source scan
  holds it, and `shown` starts from `player.status === 'readyToPlay'` on the web as `ready` does. `moved` is strictly past where the kept
  part starts (a trimmed video's `currentTime` reads its start before any metadata).
  **Changed in the build, from the journey's sampling:** after a swap the web's `ready` and `moved` count for nothing (they are the
  player's, not a view's, and a `canplay` heard a millisecond after the swap, from the tag that had gone, took the placeholder off a
  new tag still blank: 170 frames with neither); there only the new view's own `firstFrame` shows it, and `ended`. A phone's view
  attaches to a player already drawing (Android's first-frame event is the player's, once), so there `moved` still shows it. In
  `firstPicture` (core), with its test; a `docs/NATIVE_UNVERIFIED.md` item.
- **VL7 is carried by the web alone.** A card is one accessible element on a phone, so a screen reader there gets what the steps
  give it (`StepThrough.tsx`); the child names are read on the web. A `docs/NATIVE_UNVERIFIED.md` item.
- **The tones** (VL2): the diff review measured the first field (`theme.bg` over `theme.line`, 0087's opacities) against the card's
  white frame and found it nearly invisible there (9 levels from the ground, a span of 8). The field is now `theme.edge` at
  `FIELD_PULSE`: 40 or more from white, 9 or more from the ground, span 12 or more. The pulse's speed is 0087's; its span is wider
  than the memo and photo cards', which `docs/DEFERRED.md` ("Replay ceremony" pulse) carries as a question for the owner. The
  words are `theme.ink`, not muted, which failed 4.5:1.

## Mock-up

Not needed: a bug that puts back what 0087's approved look already showed (a visible pulse), a restyle within the app's tokens and
one line of plain words (`.claude/skills/mockup.md`, "When one is needed": "a restyle or reworded words"; decision 0259); the still
under an existing picture is no new component. The candidates, drawn from the real card at 390 px, are
`docs/research/replay-video-loading/candidates.png` (today; the field's dim and bright ends; the still; the field with a word, not
chosen; the failed words). The pictures of the built states at 390 and 320 px go in the build's report.

## How adjacent apps do it

The job: show that a moment's video is coming, and say when it cannot (`docs/research/adjacent-apps.md`, "Show something while a
moment's video loads (Return)").

- **Apple, Human Interface Guidelines, Loading**: "Show something as soon as possible ... showing placeholder text, graphics, or
  animations as content loads, replacing these elements as content becomes available." Source:
  https://developer.apple.com/design/human-interface-guidelines/loading.md , read Dec 3, 2026. **Verified**.
- **HTML `<video>`, MDN**: `poster` is an image shown while the video downloads; with none, "nothing is displayed until the first
  frame is available, then the first frame is shown as the poster frame". Source:
  https://developer.mozilla.org/en-US/docs/Web/HTML/Element/video , read Dec 3, 2026. **Verified**.
- **WebKit bug 234743, iOS Safari**: the poster disappears at `play()` and the video does not show frames until enough data has
  loaded, leaving the element blank, so a `poster` attribute alone does not fix the iPhone and the still must be our own layer,
  removed at the first frame. Source: https://bugs.webkit.org/show_bug.cgi?id=234743 , read Dec 3, 2026. **Verified** (an open
  report, not a specification).
- **Nielsen Norman Group, skeleton screens**: a pulse "can potentially be distracting, annoying, or even create accessibility
  problems"; a bare frame risks "the page isn't working because the screen is mostly blank". Source:
  https://www.nngroup.com/articles/skeleton-screens/ , read Dec 3, 2026. **Verified** (a page's load, not one video's).
- **Apple Photos, Google Photos, Instagram** show the still frame, often with a small spinner, until it plays; **Day One** shows the
  thumbnail under a play mark. From memory. **Unverified** (the spinner is a counter-example here).

Where this departs: none shows a spinner or a bar here (VISION: restraint); a video that has not loaded is said in words, for which
none found is recorded (the apps above show the still or a spinner and no words: from memory, unverified). The spinner claim for Apple
Photos, Google Photos and Instagram is from memory and unverified, as the brief says.

## Every surface (decision 0167)

From the code (`grep -rn "<Skeleton\|media-skeleton\|CardVideo\|useMediaWait\|VideoView" src scripts`):

- **The day's replay** (`src/app/day/[key].tsx`, which draws the same `Stage` and `Cards`): the same components, so the same
  behaviour; no journey draws a video's card there (the `days` journey holds none), so the `replay` journey's checks carry it.
- **A video's own card** (`CardVideo` in `Cards.tsx`, drawn by `MomentCard` for a moment whose capture is a video): VL1-VL3, VL6,
  VL7. Plain and edited alike (an edited one in its turned and cropped view, `VideoPicture`, or while its size is read, the plain view).
- **A moment's videos in their turns** (`TurnVideo`, `Turns`, a card with `videos`): each turn is a `CardVideo` of its own, and
  until its file is found a placeholder of its own (VL4).
- **A photo's card** (`MomentCard`, `card-photo`), which shares the skeleton until its picture loads (VL4): the visible field.
- **The memo's bubble** (`Bubbles.tsx`, `memo-skeleton`): the same `Skeleton`, its waveform on white: unchanged (VL5).
- **Not hosts of this:** a stack's grid (`Grid.tsx`, through `MomentPicture`) and the pictures on the map and in the stack
  (`Still.tsx`) draw a video's still and no player; the viewer and the screen reader's steps (`CaptureView`, `StepThrough.tsx`) and
  the editor have players of their own and no replay clock; none is a card.
- **The journeys** that name the skeleton: `replay` (RR23's three checks, which stay and pass: the field has the same test id),
  with VL8's added; `stacks` (videos in turn) must stay green.

## Criteria

G24's eight, in its words, numbered with the slice's prefix. The owner's task is "know the video is coming": there is no control;
the placeholder is found by being there, from the card's first frame.

1. **VL1** A video's card shows a placeholder from the card's first drawn frame until the video's first picture is on screen: not
   until `play()` is asked.
2. **VL2** With a kept still, the placeholder is that still, in the same box and the same fit as the player (one constant), and it
   does not pulse. With none (a video just kept, an older one), it is a field whose tone differs on screen from the card's ground
   `#e3e0da` at both ends of its soft pulse (a unit test on the tokens, the journey reading the rendered colours); with reduce
   motion it stands still at one tone.
3. **VL3** The placeholder goes when the first picture is on screen, decided in core from the player's events (native
   `onFirstFrameRender`; on the web the first frame after the source is set), and never at the `play` event: a unit test per event
   order, and no frame where neither the placeholder nor the picture shows.
4. **VL4** A moment's videos in turn do the same for each turn; a photo's card, which shares the skeleton, shows the same visible
   field until its picture loads.
5. **VL5** The memo bubble's waveform skeleton is unchanged.
6. **VL6** When the stage stops waiting for a video that has shown no picture, plain words ("This video has not loaded", true of a slow video as of a broken one) stand
   over the still or field, in the ink, with no apology, no count and no accent; a picture that arrives afterwards takes them
   away; the card keeps its slot and the clock is not held longer than `mediaStartWait` (kept).
7. **VL7** A screen reader hears "Loading" while the placeholder stands and the words when they stand; the card's name and time are
   as before.
8. **VL8** The `replay` journey's RR23 checks read the placeholder's colour against the ground and that it stands until the first
   picture, with the video's bytes served late (a helper in the journey), and the failure case with a refused fetch, at 390 and
   320 px; no bar, spinner or numeral is drawn (the existing scan).
9. **VL9** (the state VL3 implies, the steward's finding) A video whose view is swapped after its first picture was seen (an edited
   video, drawn by the plain view while its size is read and then by the turned and cropped `VideoPicture`, a new `<video>` tag) shows
   the placeholder again until the new view's own first picture; a picture seen by one view is never taken for the other's, a late
   event from a view that has gone counts for nothing, and at no sampled frame of the swap is there neither the placeholder nor a
   `<video>` with a decoded frame (the journey samples every animation frame across a swap).

Done when (G24's): on the web build at 390 x 844, in the replay of a walk with a video whose bytes are served late, the video's card
shows its own still (a visible field where it has none) from its first frame until the video's first picture, never a flat beige
slab and never going at the play call; with the load refused it says "This video has not loaded" once the stage stops waiting.

## Not in this slice

- **A whole picture** (G25, after this slice), **a long note's pages** (G26): not touched. The still's fit is the one constant.
- **The pulse's cost on an iPhone** (`docs/DEFERRED.md`, "Replay ceremony": about sixty small commits a second through `Animated`
  while a skeleton is up): not changed. With a still the placeholder does not pulse, which is why the still is the main look.
- **Making a still when a video has none** (a video just kept; VS1 makes it after the keep and never holds the capture up): the card
  asks for none (`useStill` with `ask: false`: decoding a video for a still would compete with the player), and shows the field.
- **A spinner, a bar, a count, a "Loading the video" word** (the brief's option 3, not chosen).
- **A held card.** With the replay paused before a video's slot opens, the stage never gives up (its wait does not run while held),
  so a field (a video with no still, or an edited one) pulses for as long as the card is held, and the still stands. It is the
  pulse's own cost (deferred) and the words wait for the give-up.
- **The pulse stops at the give-up.** Nielsen Norman Group's caution on a pulse that goes on is met by the field's pulse stopping when
  the words stand (a card that has stopped waiting does not keep pulsing).
- **The red journeys on main that are not this slice's** (`journal`, `resurface`, `threads`, `chronicle`): left as they are.

## Tests

Unit: `src/lib/__tests__/replay/videoLoading.test.ts` (VL1-VL3, VL6 and VL9 on the core decisions in `lib/ceremony/media.ts`:
`firstPicture` per event order and per view, `videoStand`, `trackWait`'s `gaveUp`, the field's tones; VL6's words in `lib/quietLines.ts`; VL1, VL2,
VL4, VL5 and VL7's wiring read from the syntax trees of `Cards.tsx`, `Skeleton.tsx` and `Bubbles.tsx`). Journeys: `replay` (VL1, VL2,
VL6, VL8 and VL9, in a block with its helper in the journey file: a video whose bytes are held back 4.5 s and then served, with and
without a kept still, an edited one sampled every animation frame across its view swap, and the bytes refused, at 390 and 320 px,
pictured; a late photo is not made late in the page, so VL4's photo half is carried by the wiring test), `launch` as the smoke;
`stacks` (videos in turn) and the media editor's journey stay green.

## Record

2026-12-05 and 06, branch `tend/g24-video-loading-20261205`, from G24 under `/tend inbox G24` (the owner's word, in person: "Proceed with
defaults"). VL1-VL9 built. Unit tests: `src/lib/__tests__/replay/videoLoading.test.ts` (VL1-VL7, VL9, and `video-loading audit 1` to `5`),
each seen failing with its wiring reverted. The `replay` journey holds VL8, VL9, VL2's still and the audits' checks in a block of its own
that stands first, with its helper in the file: the video's bytes held back 4.5 s and then served (with no kept still, with one, with
a kept still whose file is gone, edited and swapped, sampled every animation frame) and refused, at 390 and 320 px, every check ok, no
console error. `stacks` (38), `launch` (76) and `days` (41) green; the media editor's `edit` journey fails the same three checks as
main's own export (`media-editing audit 3`, `ME3, ME4, ME16 viewer`, `ME12, ME15, ME17, ME18 video in the viewer`: a photo's pin and
the viewer's Next, 63 ok each side), its video-editing steps passing; `EditedVideo.tsx` gained one optional prop since. `replay` itself has
18 red checks on main's own export, the same 18 with this change (the whisper and last-view lines, `replay-ceremony ui 1, 3, 5, 10, 12, 13,
14`, RC25, RC26): run with `E2E_SOFT=1`, all else ok (188 ok).

**The diff review** (the auditor and the ux-reviewer; two of the five accepted were high) found, and `video-loading audit 1` to `5` fixed,
each with its test first: a 100 ms timer the card left running after it went (`timeUpdateEventInterval`, measured as one live timer
per card, trimmed or not, on the web: now set only where a trimmed video reads it, and set to 0 as the card goes); the swap's check, which
now asks that the stand is gone and no timer left at the card's end (`last.stand` false); the still's own load and failure
(a still whose file is gone gives the field back); the wiring scans (mutated snippets, so a scan that would pass a wrong card fails);
and the field's tone, which the first choice (`theme.bg`) left 9 levels from the card's white frame: now `theme.edge` at `FIELD_PULSE`,
40 or more from white, span 12 or more. The loop's and the owner's findings are in `docs/DEFERRED.md`; four more device checks in
`docs/NATIVE_UNVERIFIED.md`.

**Not test-first:** VL8's journey checks were written after the code (`check:test-first video-loading`: "VL8 FAILED: its test came with the
code"); the unit tests carry the other eight criteria, committed as todos first. **Not run:** a late photo (the page cannot hold a picture
late: `image/png` blobs are the still and the photo both), so VL4's photo half is the wiring test's; Safari and WebKit (the owner's phone
browser), a phone, VoiceOver and TalkBack: five `docs/NATIVE_UNVERIFIED.md` items.

The owner's two answers at the plan's review: the words "This video has not loaded" (the option's example, theirs to reword; decision
0289) and the optional `onFirstFrame` on `VideoPicture` (the entry's four files became seven source files).
