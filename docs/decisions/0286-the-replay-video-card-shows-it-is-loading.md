# 0286. A replay's video card shows it is loading until its first picture, and says when a video cannot be played

Date: 2026-12-03 · Status: accepted, waits on G24's build · Area: replay · Amends: [0087](0087-loading-skeleton-and-keep-awake.md) (RR23's skeleton "goes as soon as the medium plays"; it now stays until the first picture is on screen) · From: the owner's `/investigate`, Dec 3, in person · Brief: `docs/research/replay-video-loading.md`

## Context
0087 (the owner, Nov 4: "we can use a skeletal loader for a video or memo to load") gave the replay a skeleton while a memo or video loads, and RR23 says it "goes as soon as the medium plays". On the owner's phone, which runs the replay as the web build in Safari, a video's card is a flat beige slab, `#e3e0da`, for as long as the video takes to show: the owner's words, "it shows a blank photo". Two causes, measured on the web build with the video's bytes served late: on the web the player's `play` event fires at the `play()` call, before any data, and WebKit loads nothing before `play()`, so the skeleton leaves after about 95 ms; and the skeleton is the same colour as the card's ground (`theme.line` on `theme.line`), so its pulse was never visible. The video's own still, the frame where its kept part starts (VS1), is kept and drawn by the stack but not by the card.

## Decision
The owner's answers, in person, Dec 3:
- **What stands in the card:** "The video's own still, a quiet field if none (Recommended)". The still is the placeholder, in the player's box and fit, and does not pulse; a video with none has a field visibly not the card's ground, with 0087's soft pulse, still with reduce motion. No spinner, no count, no bar.
- **When it goes:** "Stay until the first picture is on screen (Recommended)". This amends RR23: the placeholder stays until the video's first picture is on screen, never merely until `play()` is asked.
- **A video that never loads:** "Plain words once the stage stops waiting (Recommended)", the words "This video could not be played": plain, no apology, no cheer, no count. A picture that arrives afterwards takes them away.

What this amends: 0087's and RR23's "It goes as soon as the medium plays, or when the stage stops waiting for it". Everything else in 0087 stands: a quiet pulse (on the field), still with reduce motion, no count, a screen reader hears "Loading"; the keep-awake half is untouched. "Media lead, the clock waits" (audits 20, 23), 0085 and 0203 are kept: the stage still waits for a video at most as before.

The skeleton component is shared, so a photo's card and a moment's video in its turn take the visible field too; the memo bubble's waveform skeleton, already on a white ground, is unchanged. Whether the card's picture is whole or cropped is the replay pictures slice's, which builds after this one: both edit `Cards.tsx`, and the placeholder is `absoluteFill` of the media frame, so it takes whatever box that slice gives it.

## Consequences
- G24 carries it: `src/components/ceremony/Cards.tsx`, `Skeleton.tsx`, `src/lib/ceremony/media.ts` (the first-picture decision, in core), the replay's words, the `replay` journey. The spec's RR23 is the owner's Claude Docs mirror: the amendment is the builder's to carry into the spec the `/slice` writes.
- Native unverified: `onFirstFrameRender` on iOS and Android, a still under the Android ExoPlayer's shutter, and a video's real time to its first picture on a phone; on the web, WebKit (the e2e runs Chromium only).
