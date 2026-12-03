# 0285. The replay's reading beat has its own quiet "Not now", and shows that it is working

Date: 2026-12-03 · Status: accepted, waits on G23's build · Area: replay · Amends: [0053](0053-first-replay-not-now-ends-on-chronicle.md) (the first replay's "Not now" stood on the card alone; it now stands on the reading beat too) · From: the owner's `/investigate`, Dec 3, in person · Brief: `docs/research/reading-streets.md`

## Context
After a walk is stopped, the replay's first beat covers the map with a flat grey ground and one pill, "Reading the streets you walked…", while the
streets are read (the camera steps through the walk's views behind the cover). Nothing on the screen moves and nothing can be touched; the owner's
words: "it looks like the app froze otherwise". The only way out is Android Back or Escape (`backFrom('reading')` leaves). The owner's screenshot
("this is shown while the read is occurring") circled the blank ground.

## Decision
The owner's answers, in person, Dec 3:
- **Look:** "Walk's line, spinner, long-wait line (Recommended)": the walk's own line from the device drawn on the grey ground from the first frame, a
  spinner beside the words that also moves with reduce motion, and one plain line when the read runs long (about 8 s). No bar, no count, no
  numeral: RR19, RC45 and 0203 are kept, not reversed. The streets drawing in on the map, the owner's own wording, was not chosen for this slice; it
  is the later slice built on the overlay and is not queued.
- **Long wait:** "Yes, one plain line (Recommended)".
- **A way out:** "A quiet "Not now" button" (the owner's pick; the recommended option was to leave the screen without one in this slice). The owner
  chose it knowing what it does: it goes to Chronicle and leaves the walk to be read at its next replay, so the first replay's card, Name it and
  the gap question are skipped for that walk. That is the same leaving Back and Escape do today; the button makes it visible.
- **Scope:** "The replay only (Recommended)": Plan an outing's page and the walk planner's drawer keep their plain "Reading the streets…" line.

What this amends: 0053 says the first replay's card has a quiet "Not now" and every way out ends on Chronicle. A "Not now" on the reading beat
extends it to the first beat, ending on Chronicle's Memories on a first replay (NV27, RM3). It breaks no other decision or shipped criterion:
the five beats keep their order (0001: leaving is not reordering), 0087 (no spinner for the media skeleton) is about the skeleton and stands, and 0206's
card arrival (RC24) is untouched. One consequence is recorded, not decided anew: 0185 asks about offered gaps once, at the card, and a re-watch
never asks, so a walk left at its reading beat is never asked "Keep the likely way?"; its offers stay offered and are decided from their cards, as with
Back today. The brief puts it to the owner as an `Open:` line on G23 (recommended: leave it so).

## Consequences
- G23 carries it: `src/app/replay/[id].tsx` (the button and its shared handler with Android Back and Escape), `lib/replay.ts`.
- What the read in flight does when the walk is left (stopped between views, or let to finish and cache) is the builder's, proved by a test: a walk
  left mid-read is never marked read with its streets unread, and its next replay shows the reading beat again if the read did not finish.
- Native unverified: the leave while the native map's camera is mid-read; the spinner; the overlay.
