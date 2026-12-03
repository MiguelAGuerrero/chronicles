# The replay's video card while the video loads: investigation (2026-12-03)

From: the owner's /investigate, 2026-12-03: "When loading videos on the replay screen, sometimes it takes a bit to load up and it shows a blank photo. We should instead have at least a skeleton loader field so that the user is aware that the media is being loaded." Queued as G24. Status: queued.

This is the owner's own ask of Nov 4 again: decision 0087 and criterion RR23 gave the replay a skeleton while a memo or video loads, and it was built. It does not work, for two separate reasons, one of which is the criterion's own wording. The owner runs the replay as the web build on an iPhone (STATUS: "built; web only"), so what matters is Safari's `<video>`, which the e2e has never run (WebKit is not run).

## What the owner saw

The replay's path beat: a moment's video is a white card that grows from its pin. Its picture area is a flat beige slab, `#e3e0da`, for as long as the video takes to show its first frame. The pictures (390 x 844, web build, the e2e's walk; the video's bytes served late through a route, so only its first byte was late) are in `docs/research/replay-video-loading/`: `today-blank-390.png` (2 s into a 4 s late load) and `today-arrived-390.png` (the frame arriving). Today's blank is the first panel of `candidates.png`.

| Mark / state | What it is | Code |
|---|---|---|
| The card's picture frame | `styles.media`: ground `theme.line` (`#e3e0da`), height `imgH` = the card's width x `CARD_ASPECT` 1.15; not the video's own ratio, and no media size is stored | `src/components/ceremony/Cards.tsx:255,296`; `src/lib/ceremony/room.ts:58,130` |
| The player | `useVideoPlayer(uri)` made once `useMediaUri` has resolved the file; `VideoView contentFit="cover"`; transparent before its first frame (measured `rgba(0, 0, 0, 0)`); no poster, `onFirstFrameRender` unused | `Cards.tsx:63,157`; `src/lib/useMediaUri.ts` |
| The skeleton | A `theme.line` layer pulsing its opacity 0.55 to 1 (`MOTION.pulse` 500 ms), still at 0.75 with reduce motion; label "Loading", `busy` | `Cards.tsx:161`; `src/components/ceremony/Skeleton.tsx:21-27,35` |
| When it shows | `!started && !ended && (inSlot \|\| waited)`; `inSlot` is false for the card's first 550 ms (`R.grow`) | `Cards.tsx:161`; `src/lib/ceremony/rhythm.ts:785`; `src/lib/motionTokens.ts:205` |
| What "started" is | The player's `playingChange`. On the web build it is the `<video>`'s `play` event, fired when `play()` is called, before any data; on native it is real playback (iOS `timeControlStatus == .playing`, ExoPlayer `isPlaying`) | `Cards.tsx:81-84`; `node_modules/expo-video/build/VideoPlayer.web.js:336` |
| When `play()` is asked | As soon as the slot opens, on the web (`canPlay = ready \|\| web`: fix ios-video 1, Nov 5) | `Cards.tsx:130-148` |
| The same skeleton elsewhere | A photo's card until its picture loads; a moment's video in its turn on `styles.turn` (`theme.line` again); both invisible. The memo bubble's skeleton sits on white, so its pulse can be seen | `Cards.tsx:196,271,298`; `src/components/ceremony/Bubbles.tsx:106-108` |
| The clock during the load | The stage's clock waits while a started video is more than `mediaLag` (400 ms) behind its slot, and stops waiting when its position has not moved for `mediaStartWait` (2 s) | `src/components/ceremony/useMediaWait.ts`; `src/lib/ceremony/media.ts:19-39`; `Cards.tsx:109` |
| A failed load | Only `readyToPlay` is handled; no `error`, no words | `Cards.tsx:114-119` |
| The video's still | The frame where its kept part starts (VS1, `lib/thumbPlan.ts` `frameAt`): the first frame. The stack and the pictures standing on the map draw it (`Still.tsx`); the card does not | `src/components/ceremony/Still.tsx`; `specs/video-thumbnails/spec.md` |

The timeline of one video's load, from the code and the measurement (Chromium, a 5 s webm, times in ms from the card's first draw; `probe.js` and the timelines are in the session's scratchpad, not committed):

| Event | First byte on time | 1.5 s late | 4 s late |
|---|---|---|---|
| Card drawn (opacity 0.27 to 0.45, growing) | 0 | 0 | 0 |
| Skeleton shows while the file is resolved (`!uri`) | 0 to ~100 | 0 to ~100 | 0 to ~100 |
| Video mounted, nothing shows (not in its slot, `readyState` 0) | ~100 | ~100 | ~100 |
| Slot opens, `play()` asked, skeleton shows | ~486 | ~486 | ~502 |
| `play` event: `started` true, skeleton removed | ~583 | ~583 | ~588 |
| First data (`readyState` 4) | ~295 | ~1612 | ~4410 |
| Blank slab, no skeleton | none | ~1.0 s of the wait | ~3.8 s of the wait |
| Card's life (7.0 s for a 5 s video) | 7.0 s | 8.1 s | 10.85 s |

The clock does wait for the load: the card stays about as long as the delay. A refused fetch shows the same slab for the slot, no words and no error mark, and a life of 8.7 s: a failed video looks exactly like a slow one, and then the card tucks away.

## Why it reads wrong

1. **The skeleton leaves at the `play` event, which on the web build is the `play()` call, before any data.** (`Cards.tsx:82-83,161`; `VideoPlayer.web.js:336`.) WebKit starts loading media data only at `play()` (WebKit bug 234743: "we don't even begin loading media data until play() is called"), so on the owner's iPhone the whole load happens with no skeleton: 95 ms of skeleton, then blank. RR23 says it "goes as soon as the medium plays", so the code does what the criterion says; this is the criterion's gap. Native is not affected: there `started` is real playback (never seen on a phone).
2. **The skeleton cannot be seen.** (`Skeleton.tsx:35` over `Cards.tsx:296`.) `theme.line` pulsing over `theme.line`: measured rgb 227, 224, 218 on rgb 227, 224, 218. The `replay` journey passes anyway: it checks that a `media-skeleton` element stands beside a `<video>` (`scripts/e2e/journeys/replay.js:521,667`), never its colour. This also affects a photo's card, a video in its turn, and native. Causes 1 and 2 each suffice for the blank; both must go.
3. For the card's first 550 ms (the grow) a loading video has no skeleton at all (`Cards.tsx:161` gates on `inSlot \|\| waited`). Minor: the card is still fading in.
4. Under the player there is no picture, though the video's own still is kept and is the same frame as its first (`Still.tsx` is used by the stack, not the card); `onFirstFrameRender` is unused.
5. A failed or stalled video is the same slab (`Cards.tsx:114` ignores `error`).

Chosen on purpose, the owner's calls to revisit: 0087 / RR23 ("a skeletal loader … a soft pulse, still with reduce motion, no spinner, no count"; its "goes as soon as the medium plays" is the line amended here, decision 0286); the pictures take no transition (`Picture.tsx`, expo-image EI4); "media lead, the clock waits" (`replay.md`, audits 20, 23: kept). Known cost: the pulse still runs through `Animated` and renders about 60 small commits a second on the web while it is up (DEFERRED, "Replay ceremony"); a visible pulse that now lasts the whole load competes with the decoder on an iPhone, which is why the still, which does not pulse, is the main look.

Never seen: WebKit and an iPhone (the e2e does not run WebKit); real first-frame times on a phone; native `onFirstFrameRender`. The web measurement is Chromium with a late first byte, not buffering.

## How adjacent apps do it

Each line is in `docs/research/adjacent-apps.md`, "Show something while a moment's video loads (Return)".

- Apple, Human Interface Guidelines, Loading (read Dec 3): "Show something as soon as possible … showing placeholder text, graphics, or animations as content loads, replacing these elements as content becomes available." **Verified.**
- MDN, `<video>` (read Dec 3): `poster` is an image shown while the video downloads; with none, "nothing is displayed until the first frame is available, then the first frame is shown as the poster frame". **Verified.**
- Nielsen Norman Group, skeleton screens (read Dec 3): a pulse "can potentially be distracting, annoying, or even create accessibility problems"; a bare frame risks "the page isn't working because the screen is mostly blank". About page loads, not one video. **Verified.**
- WebKit bug 234743 (read Dec 3), iOS Safari: the poster disappears at `play()` and the video "doesn't show frames until enough data has loaded", leaving the element blank; an open report, not a specification. So a `poster` attribute alone does not fix the iPhone: the still must be our own layer under the player, removed at the first frame. **Verified.**
- Apple Photos, Google Photos, Instagram: the still frame, often with a small spinner, until it plays; Day One: the thumbnail under a play mark. From memory, **unverified**.

Departs: none shows a spinner or a bar here (VISION: restraint); a failed video is said in words, which the apps above mostly do not do.

## Options

| # | Shape | Answers causes | Vision risk | Cost |
|---|---|---|---|---|
| 0 | **Leave it** | none | none | Free; the blank stays for the whole load, and 0087's promise stays unmet |
| 1 | Make the skeleton visible (a field lighter than the ground, the pulse kept) and keep it to the first picture | 1, 2, 3 | Low; the pulse costs the iPhone web build commits while it decodes | 2 source files |
| 2 | The video's own still under the player until its first picture; a quiet field (option 1) where it has none | 1, 2, 3, 4 | Low; it is the moment's own frame | 3 to 4 files |
| 3 | A field with the words "Loading the video" | 1, 2 | Adds copy | 2 files |
| 4 | Words for a failed video once the stage stops waiting | 5 | Low; the lows stay in | +1 criterion |

## The owner's calls

Asked in person, Dec 3. The owner's words, verbatim:

1. **What stands in the card until the video's first picture** (the video's own still with a quiet field where it has none; a visible field with its soft pulse; the field with words; leave it): "The video's own still, a quiet field if none (Recommended)".
2. **When it goes** (RR23's "goes as soon as the medium plays", or stays until the first picture): "Stay until the first picture is on screen (Recommended)".
3. **A video that never loads** (plain words once the stage stops waiting; the placeholder to the card's end with no words; its still alone): "Plain words once the stage stops waiting (Recommended)", the words offered being "This video could not be played".

One slice or two with the owner's other ask of the day ("the pictures are cropped") was not put to the owner: an engineering call, two slices, this one first, because both edit `Cards.tsx`. The owner has since answered the crop ask in another investigation: whole pictures everywhere the replay draws a photo, whole in today's frame with bars in the ground `#e3e0da`, the grid and the video whole too.

Decision written: 0286 (`Amends: 0087`, "accepted, waits on G24's build"): RR23's "goes as soon as the medium plays" becomes "stays until the first picture is on screen", and a failed video is said in words.

## The recommendation

Option 2 with option 4 and the amendment: a video's card shows its own kept still under the player from the card's first frame, and a quiet field where it has none; whichever it is, it stays until the video's first picture is on screen (never merely until `play()`); the field is visibly not the card's ground; a video the stage has stopped waiting for says "This video could not be played". The skeleton component is shared, so a photo's card and a moment's video in its turn get the visible field too. No spinner, no count, no bar.

Both this slice and the replay pictures slice edit `Cards.tsx`; this one builds first. The `Cards.tsx` placeholder is `absoluteFill` of the media frame, so it takes whatever box the whole-picture slice gives it. Two things follow for that slice, named so it does not undo this one: the still under the player takes the same `contentFit` as the player (one constant) so a whole video and its whole still never jump when the first picture arrives; and the bars it adds are `#e3e0da`, the very ground the old skeleton could not be told from, so this slice's field must differ from that ground (VL2).

The `/vision` block, re-run on the shape as answered:

```
## Vision
Idea: "When loading videos on the replay screen, sometimes it takes a bit to load up and it shows a blank photo. We should instead have at least a skeleton loader field so that the user is aware that the media is being loaded." (shaped as answered: the video's own still, a quiet field where it has none, held until the first picture is on screen; plain words for a video that fails)
Verb: return (the replay gives a moment back; its card is the moment, or a plain sign that it is coming, never a blank)
Touches: Always, "Restraint in motion, colour and copy: the content is the novelty, not the chrome" (no spinner, no bar, no count, no accent; one soft pulse on the field only, still with reduce motion); Always, "The lows stay in" (a video that cannot be played is said plainly, not covered by a still that pretends); Always, "A moment carries its context" (the still stands in the card with its caption strip, never as a bare thumbnail); Never, "Simulated or sample data" (not touched: the still is the video's own frame and the field a plain ground); Never, "Celebration" and "Tallies" (kept); decisions 0087 (the owner's own call: its "goes as soon as the medium plays" is amended by 0286), 0139 (media bare tiles), 0203 and 0085 (the clock waits for media: kept). "This video could not be played": plain, no apology, no cheer, no digit, no accent; the replay's words are the steward's to read at the build's plan pause (the steward cannot run in this skill).
Verdict: aligned (the owner's own shipped call, made to do what it says)
Shape: the placeholder holds from the card's first drawn frame to the video's first picture; the video's own still stands there where it has one (it never pulses), a field visibly lighter than the card's ground where it has none, with 0087's soft pulse; the first-picture signal is the player's (native `onFirstFrameRender`; on the web the first frame), never `play`; with the stage no longer waiting for it, the words replace the placeholder, and a late picture takes them away.
Precedent: Apple HIG Loading (verified): show something, then replace it; MDN video `poster` (verified): the first frame is the poster; WebKit bug 234743 (verified): on iOS the poster vanishes at `play()`, so the still is our own layer; NN/g (verified): a pulse can distract, a blank frame reads as broken; Apple Photos, Google Photos, Instagram show the still with a spinner (from memory, unverified: the spinner is a counter-example here).
Criteria: VL1-VL8 below.
Open: none (the failed-video words are read by the steward at the plan pause).
```

Criteria:

- **VL1** A video's card shows a placeholder from the card's first drawn frame until the video's first picture is on screen: not until `play()` is asked.
- **VL2** With a kept still, the placeholder is that still, in the same box and the same fit as the player, and it does not pulse. With none (a video just kept, an older one), it is a field whose tone differs on screen from the card's ground `#e3e0da` at both ends of its soft pulse (a unit test on the tokens, the journey reading the rendered colours); with reduce motion it stands still at one tone.
- **VL3** The placeholder goes when the first picture is on screen, decided in core from the player's events (native `onFirstFrameRender`; on the web the first frame after the source is set), and never at the `play` event: a unit test per event order, and no frame where neither the placeholder nor the picture shows.
- **VL4** A moment's videos in turn do the same for each turn; a photo's card, which shares the skeleton, shows the same visible field until its picture loads.
- **VL5** The memo bubble's waveform skeleton is unchanged.
- **VL6** When the stage stops waiting for a video that has shown no picture, plain words ("This video could not be played") stand over the still or field, in the muted ink, with no apology, no count and no accent; a picture that arrives afterwards takes them away; the card keeps its slot and the clock is not held longer than `mediaStartWait` (kept).
- **VL7** A screen reader hears "Loading" while the placeholder stands and the words when they stand; the card's name and time are as before.
- **VL8** The `replay` journey's RR23 checks read the placeholder's colour against the ground and that it stands until the first picture, with the video's bytes served late (a harness helper), and the failure case with a refused fetch, at 390 and 320 px; no bar, spinner or numeral is drawn (the existing scan).

Size: **M** (small): eight criteria, four source files (`src/components/ceremony/Cards.tsx`, `src/components/ceremony/Skeleton.tsx`, `src/lib/ceremony/media.ts` for the first-picture decision, `src/lib/quietLines.ts` or the replay's words file for the failed line), the unit tests, the `replay` journey and a harness helper for a late video (`scripts/e2e/`). No data model, no derivation change, no new dependency or host. Native path: the existing expo-video's `onFirstFrameRender` and `statusChange` `error` (iOS `VideoView.swift:191`, Android `VideoView.kt:54`).

Mock-up: not needed (`mockup.md`: a bug that puts back what an approved look already showed, 0087's visible pulse, and a restyle within the app's tokens; a still under an existing picture is not a new component). The candidates were drawn from the real card at 390 px: `candidates.png` (today; the field's dim and bright ends; the still; the field with a word, not chosen; the failed words).

## Done when

The replay of a walk with a video, on the web build at 390 x 844 with the video's bytes served late: the video's card shows its own still (or a visible field where there is none) from its first frame until the video's first picture, never a flat beige slab and never going at the `play` call; with the load refused it says "This video could not be played" once the stage stops waiting.

## What the slice will touch

- Files: above. Layers: the first-picture decision is core (no clock, events in, a boolean out); `Cards.tsx` and `Skeleton.tsx` are views; the replay's words are `quietLines` or its sibling. Tests under `src/lib/__tests__/replay/`.
- Journeys: `replay` (RR23's checks, VL8); `stacks` (videos in turn) must stay green; the whole-picture slice comes after.
- Check first: `npm run check:affected`; `npm run check:e2e` for the `replay` journey with a late video.
- Native paths, never run on a phone (for `docs/NATIVE_UNVERIFIED.md` when built): `onFirstFrameRender` on iOS and Android against the real first picture; the Android ExoPlayer shutter (`useExoShutter`, default false) against a still under the player; the still under the player on iOS; how long a video takes to its first picture on a phone.

## Open for the owner

None. The failed-video words are the owner's choice as offered; the steward reads them at the plan pause.

## Engineering unknowns

- Which web signal is "the first picture is on screen" in WebKit: `loadeddata` (expo-video web's `onFirstFrameRender`), `readyState >= 2`, or `requestVideoFrameCallback`; the e2e has never run WebKit. WebKit's own report says reporters still saw a blink after `load()` and `canplaythrough`, so the swap must be tested on a phone.
- Whether a freshly kept video's still exists when the replay opens: it is made after the video is kept and never holds the capture up (VS1), so right after Stop the card may show the field.
- Whether the web's `Animated` pulse on the field, up for the whole load, is an unacceptable cost on an iPhone (DEFERRED notes about sixty commits a second); the builder may drive the field's two tones with a token and no loop if it is.
- The failed-video trigger: the stage's 2 s `mediaStartWait` and/or the player's `error` status: the builder's call, said in the report.
- What has never run on a phone: all of the above, and the measurement itself (Chromium, a late first byte).
