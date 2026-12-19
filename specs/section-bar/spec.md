<!-- Repo first: written from the owner's yes to /tend inbox G1 (Nov 11), shaped from T3 and decision 0136; not yet a tab of the concept doc (https://claude.ai/artifact/6P9aUdZJAdReBi6yFVtwa7). -->

# The section bar names what Chronicle shows

Nov 11, 2026 · @Miguel Guerrero

## Vision

Idea: "the section bar says Map while the sheet shows Walks" (`/tend chronicle`, T3, answered yes Nov 11; G1, answered yes Nov 11).
Verb: return (Chronicle's Walks, Days and Map, past Memories)
Touches: decision 0098, "One screen, four sections" and "A replay or a day opened from a section returns to it"; RM2 (each section as it was); NV3 (the map keeps its view); NN/g H4, "Users should not have to wonder whether different words, situations, or actions mean the same thing" (`docs/research/ui-references.md`). No Never or Always line.
Verdict: aligned
Shape: as G1 gives it. The sheet keeps its own switch (decision 0136); the bar follows it, and it follows the bar.
Criteria: SB1-SB5.
Open: none.

## What it is

Chronicle's section bar (Memories | Walks | Days | Map) and the sheet over the map each choose between the walks list, the days list and the map at rest. Changed from the sheet, the bar stayed where it was, so it could say Map while the sheet showed Walks. Now each follows the other, and the map stays up while they do.

## Decisions (the owner's calls, Nov 11)

- **The bar always names what is shown; the sheet keeps its switch** (decision 0136, from T3).
- **Built as G1, without the plan held for review** (decision 0130: a yes to a proposal runs the slice to `main`).

## Criteria

1. **SB1** Whenever the sheet changes what it lists (its Walks | Days switch, its Map button, dragged up from rest or down to rest, or lowered by a long press that offers Walk here), Chronicle's section changes with it: the bar selects Walks for the walks list, Days for the days list and Map for the sheet at rest.
2. **SB2** The bar's Walks, Days and Map change the sheet as before: Walks and Days open it on that list, Map lowers it to rest, from whatever the sheet showed, a place's walks or a day's timeline included, and also when the section pressed is the one already selected. A selected star and a Walk here card go, as with the sheet's own switch. A list opens at the height it was last left, as the sheet's switch already does.
3. **SB3** Moving among Walks, Days and Map, by either control, keeps one map: no new canvas, and the camera where it was. The walks list's zoom-out to every place walked when some are out of view (decision 0054) comes by either Walks, from the sheet at rest, and once as the map mounts on Walks (`tend chronicle T6`, `tend chronicle T7`; decisions 0141, 0142).
4. **SB4** A place's walks and a day's timeline keep the section they were opened from; a replay or a day opened from a section returns to it.
5. **SB5** The `chronicle` journey checks each way, the bar to the sheet and the sheet to the bar, that the two agree and one canvas stands, with a picture of each.

## Record

Built 2026-11-11 from `/tend inbox G1 yes` (decision 0130), tests first (`e75c913`, then `eb40c5c`): SB1, SB2, SB4 in `resurface/section.test.ts`; SB1-SB3, SB5 in the `chronicle` journey (pictures `chronicle-sb-sheet-to-bar`, `chronicle-sb-bar-to-sheet`). The steward's S1, S2, S4 went into SB1 and SB2; S3 (the bar's Walks has no zoom-out, the sheet's has) is kept as before and filed for the owner. No native code; the shared map on MapLibre RN is unverified on a device, as all of it.
