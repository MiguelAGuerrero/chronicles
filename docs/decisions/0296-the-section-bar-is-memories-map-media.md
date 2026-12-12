# 0296. The section bar is Memories, Map, Media; the sheet alone picks Walks or Days

Date: 2026-12-12 · Status: accepted, waits on G36's build · Area: chronicle, tabs · Amends: [0136](0136-the-section-bar-names-what-is-shown.md), [0148](0148-the-empty-peek-one-way-and-a-true-line.md)

## Context
The owner, Dec 12 (`/investigate`): "Days walks and map are redundant chips on the chronicles page". Walks, Days and Map
on Chronicle's section bar all show the same map (`(tabs)/index.tsx`, one `ChronicleMap` for the three since 0136), and
only the sheet's list differs (`sheetForSection`, `lib/resurface/section.ts`). The sheet carries its own Walks | Days
switch and Map button (U8, `HomeSheet.tsx`), which 0136 kept, so two controls name the same lists on one screen (the
deferred U3; NN/g H4). Journal cut 2 (0155) would remove the bar altogether, but is not queued. Brief:
`docs/research/chronicle-chips.md`.

## Decision
The owner's answers, Dec 12:
- **Three pills: Memories, Map, Media** ("Memories, Map, Media (Recommended)"). The bar's Map opens the map with the
  sheet at rest; the sheet's Walks | Days switch, a drag and its Map button pick the list; the bar reads Map whatever
  the sheet lists. 0136's "the bar always names what is shown" holds, as Map; its three pills and the sheet setting
  the bar to Walks or Days do not.
- **With days kept and no walk finished, the empty peek shows Days beside Navigate** ("Days beside Navigate
  (Recommended)"): amends 0148's "Days goes: the section bar holds it", which rested on the bar's Days pill. With a walk
  open and none finished, 0148 stands (no button).

## Consequences
- 0142's zoom-out on a map that mounts on Walks has no pill left to run from; 0141's from the sheet stands.
- A replay or a day opened from a list returns to that list (0098, SB4), with Map selected.
- 0155's cut 2 stays the long plan; this is the smaller step before it.
- Built as G36 (`docs/STATUS.md`, "Next evolutions").
