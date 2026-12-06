# 0290. A moment's place is one tap from the map: a Map action in the entry's row, Show on the map in the opened moment's More, and the arrival picks out its pin

Date: 2026-12-06 · Status: accepted, waits on G30's build · Area: journal, chronicle · Amends: [0197](0197-stack-with-previous.md) (the quick-action row's five slots, and "the dateline stays the map button": the row gains a sixth, Map) · From: the owner's `/investigate`, Dec 6, in person · Brief: `docs/research/moment-place-on-map.md`

## Context
The owner, looking at Chronicle: "Currently, there's no ability to jump to the place in the map for which a note was made. So for example, when I'm looking at the
chronicle, I would sometimes wonder where this happened, and it's not clear how to look on the map for it." Today a placed entry's only way to Chronicle's Map is its
dateline (the time, a 13 px muted pin, underlined: SW22), 0197's "the dateline stays the map button"; the row of captioned actions under the entry (Reaction, Respond,
Thread, Edit, Join) has no Map. The opened moment (the full-screen viewer, from Memories, the Media gallery, a day or a thread) has no way at all, nor has an owner's
own thread's "…"; a card's "…" in the slip, Chronicle's threads, a reaction's lens and the Reminders list has Show on the map. On arrival, moments kept at one spot
share one pin with a count and nothing says which is the moment (the journal's audit 19; reminders ui 8).

## Decision
The owner's answers, in person, Dec 6:
- **Entry's map:** "A Map action in the row (Recommended)": a sixth captioned action beside Reaction, Respond and Thread for an entry with a place; the dateline stays
  a link too. An unplaced entry's Map slot is empty, as any slot that does not apply is, and moves no other.
- **Opened moment:** "Show on the map in More (Recommended)": for a placed moment opened from Memories, the Media gallery, a day or a thread, and in an owner's own thread's
  "…"; it closes the viewer and lands on Map framed on that one moment. The walk screen's viewer keeps its Open in Maps.
- **On arrival:** "Its own pin picked out (Recommended)": the map frames the moment with a ring on its pin, parting any pin it shares so it is not hidden in a count.
  A preview opened over the map was offered and not chosen.
- **Reminders:** "Leave reminders' viewer as it is (Recommended)": RA27 stands as shipped; the Reminders list's viewer gets no Show on the map.

What this amends: 0197's row of five fixed slots (it is six, in the same fixed order with Map after Thread) and its sentence that the dateline is the map button (it
is a map button, not the only one). SW19 (no More and no sign on an entry's top line) and SW22 (the dateline underlined) are unchanged. 0230 and 0278 hold: Show on
the map frames exactly one moment, never "all flagged" or a map of many.

## Consequences
- G30 carries it, about eight source files: `src/lib/journal/actions.ts`, `src/components/journal/QuickActions.tsx`, `src/components/chronicle/MemoriesScreen.tsx`,
  `src/components/CaptureView.tsx` (an `onShowOnMap` prop given only by Chronicle's surfaces), `src/components/threads/ThreadMomentMenu.tsx`,
  `src/components/gallery/MediaScreen.tsx`, `src/app/day/[key].tsx` and `src/app/(tabs)/index.tsx`, with the ring on the map's pin in `src/components/map/WalkMap.web.tsx`
  and the native map.
- If six slots do not fit a 320 px phone at 44 pt targets, the fallback is the dateline named in words and Show on the map in the viewer (the brief's B + D, S): that
  is a criterion of the slice, and the owner is told.
- Native unverified: the sixth slot on a phone, the ring on the native map's pin.
