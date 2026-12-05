# 0289. The replay's video card says "This video has not loaded", true of a slow video as of a broken one

Date: 2026-12-05 · Status: accepted, built in video-loading · Area: replay · Amends: [0286](0286-the-replay-video-card-shows-it-is-loading.md) (the words "This video could not be played" for a video the stage has stopped waiting for) · From: the owner, in person, at G24's plan review, Dec 5 · Slice: `specs/video-loading/spec.md` (VL6)

## Context
0286 gave a video that never loads plain words "once the stage stops waiting", "This video could not be played". The stage gives up on a video after 2 s of no picture (`mediaStartWait`), but a video that is only slow can still arrive: in the brief's 4 s late load the words would have said a video "could not be played" for about two seconds and then shown it. The steward's finding at the plan pause: the words are untrue of a slow video, and the player's `error` status is no help, since a refused fetch and a slow one differ only in whether a picture comes.

## Decision
The owner's answer, in person, Dec 5: "True for both cases (Recommended)": say it at the 2 s give-up, in words true whether the video is slow or broken, gone the moment a picture arrives. The words are the option's own example, **"This video has not loaded"**; the builder used them as written, and they are the owner's to reword. The trigger is unchanged (the stage's give-up; no player `error` status). Everything else in 0286 stands: the video's own still or a quiet field until the first picture, plain words in the muted ink, no apology, cheer, count or accent, the card keeps its slot and the clock is held no longer than `mediaStartWait`.

The brief `docs/research/replay-video-loading.md` still carries the old words (the loop never edits `docs/research/`); this record and the spec's VL6 are the source.

## Consequences
- `src/lib/quietLines.ts` says `VIDEO_NOT_LOADED`; the spec's VL6, VL7 and the journey's checks read the new words.
- The same answer's companion, the optional `onFirstFrame` on `VideoPicture` (`src/components/edit/EditedVideo.tsx`), is the owner's allowed departure from G24's four files (recorded in the spec).
