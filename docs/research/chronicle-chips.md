# Chronicle's section bar: investigation (2026-12-12)

From: the owner's /investigate, 2026-12-12: "Days walks and map are redundant chips on the chronicles page". Queued as
G36. Status: queued.

## What the owner saw

No picture came with the ask. Pictures of the web build at 390 x 844 (the `chronicle` journey, `E2E_SHOTS`):
`10-home-walks` (the bar on Walks, the sheet raised on its walks list) and `chronicle-sb-sheet-to-bar` (the bar on Map,
the sheet at rest).

| Mark | What it is | Drawn by |
|---|---|---|
| Five pills along the top: Memories, Walks, Days, Map, Media | Chronicle's section bar; the selected one filled in ink | `components/chronicle/SectionBar.tsx:8-14` (`SECTIONS`), styles l.79-83 |
| The map under the bar, the same on Walks, Days and Map | One `ChronicleMap` for the three sections; only the sheet's list changes | `app/(tabs)/index.tsx:562-570`; `sheetForSection`, `lib/resurface/section.ts` |
| Walks \| Days in the sheet's header (list and calendar glyphs) | The sheet's own switch, shown at every height once a walk is finished (U8) | `components/HomeSheet.tsx:338-360` |
| Map at the sheet's right, while it is raised | Back to the sheet at rest, which the bar calls Map | `HomeSheet.tsx:377-388` |
| (Nothing walked) the line and Navigate, no Days | The empty peek; Days is left to the bar (0148) | `HomeSheet.tsx:389-398`, `emptyPeek` in `lib/quietLines` |

In `10-home-walks` the word Walks is on screen twice and Days twice: the bar's pills and the sheet's switch name the
same two lists.

## Why it reads wrong

1. **Three pills for one screen.** Walks, Days and Map open the same map; the pill picks only which list the sheet
   shows (`sheetForSection`, `section.ts`). A section bar promises different places; three of its five slots lead to
   one (`(tabs)/index.tsx:570`).
2. **Two controls for one choice, on purpose.** Decision 0136 made the bar follow the sheet and kept the sheet's
   switch ("nothing is removed"), so the bar and the sheet name the same lists at once. Flagged and deferred as U3
   (NN/g H4, ui-references 1.12; `docs/DEFERRED.md`, "Chronicle shows two controls for the same choice").
3. **Five pills are tight.** At 320 px they stand 4 px apart, Map 45 px wide, and under Material's 48 dp on Android
   (`docs/DEFERRED.md`, both measured Nov 20). Three pills leave room for both.
4. **The plan to remove the bar is parked.** 0155's cut 2 (walks as chapters, day pages, "the section bar goes") is
   decided but not queued (`docs/DEFERRED.md`, "Chronicle journal, cut 1"). The redundancy is what cut 2 would have
   ended.

Chosen on purpose, the owner's calls: 0098 (one map across the three), 0136 (the bar names what is shown; the sheet
keeps its switch), 0148 (the empty peek leaves Days to the bar). Never seen on a phone: the bar's Android targets.

## How adjacent apps do it

From `docs/research/adjacent-apps.md`, "Choose among a journal's views" (added by this run):

- **Day One**: List, Calendar, Media and Map along the top, "each one a tap away"; one control per view.
  https://dayoneapp.com/guides/tips-and-tutorials/journal-views-in-day-one-for-ios/ . **Verified**.
- **Journey**: Journey, Calendar, Media and Atlas views. https://support.journey.cloud/en/categories/app-interface-functionalities/articles/timeline-interface-in-journey .
  **Verified**, names only (how one switches is not said).

Neither repeats a view's choice in a second control on the same screen. Both keep a calendar as its own view; ours
Days is a list on the map's sheet, not a calendar, so it belongs with the map.

## Options

| | The change | Causes | Vision risk | Cost |
|---|---|---|---|---|
| A | **Memories, Map, Media**: one Map pill; the sheet's switch picks the list; the bar reads Map | 1, 2, 3 | none (removes chrome) | M: ~6 source files, ~10 journeys |
| B | **Memories, Walks, Days, Media**: drop Map and the sheet's switch | 2, partly 3 | none | M; reverses 0136's "the sheet keeps its switch"; four pills still tight |
| C | **Journal cut 2** (0155): walks as chapters, day pages, no bar | 1-4 | larger: the whole tab changes | L; never queued whole |
| D | **Leave it** | none | none | the double naming stays, five pills stay cramped at 320 px and under 48 dp on Android |

Recommendation: **A**, size **M** (eight criteria over about six source files, no native-only code).

## The owner's calls

1. "What should the bar become?" Offered: Memories, Map, Media (Recommended); Memories, Walks, Days, Media; Journal cut
   2 now; Leave it. **Answer: "Memories, Map, Media (Recommended)".**
2. "With nothing walked, how should someone reach days kept before any walk, once the Days pill goes?" Offered: Days
   beside Navigate (Recommended); Drag up only; Show the switch early. **Answer: "Days beside Navigate
   (Recommended)".**

Written: decision 0296 (amends 0136 and 0148).

## The recommendation

Shape A with the owner's second answer.

```
## Vision
Idea: Days, Walks and Map are redundant chips on the Chronicle page.
Verb: return (one name for one place: the walks and days lists are found from the map they sit on, without two controls disagreeing)
Touches: VISION.md Always "Restraint in motion, colour and copy: the content is the novelty, not the chrome" (fewer pills); decisions 0098, 0136, 0141, 0142, 0148, 0155, 0167
Verdict: aligned
Shape: as asked: three pills, Memories, Map, Media; the sheet's Walks | Days switch, a drag and its Map button pick the list; the bar reads Map; the empty peek keeps a visible way to the days (0167)
Precedent: Day One (List, Calendar, Media, Map, one tap each; verified); Journey (Journey, Calendar, Media, Atlas; verified, names only)
Criteria: no pill reads Walks or Days; the bar reads Map whatever the sheet lists; every list reached today is reached from the sheet; with days kept and no walk finished, a Days button is drawn on the empty peek
Open: none (answered in this run)
```

Size **M**: the eight criteria are G36's in `docs/STATUS.md`.

## Done when

On the web build at 390 x 844, Chronicle's bar shows Memories, Map and Media; on Map, the sheet's Walks | Days switch is
the only control naming the walks and days lists, the bar still reading Map; and with a day kept before any walk, the
empty peek's Days opens it.

## What the slice will touch

- `components/chronicle/SectionBar.tsx` (view): three pills; wider padding and an 8 px gap; 48 dp on Android.
- `lib/resurface/section.ts` (core): `Section` keeps `walks` and `days` or folds them into `map`; `sectionOfSheet` returns
  `map` for every map list; `sheetForSection` loses its list arguments. Tests in `src/lib/__tests__/resurface/`.
- `lib/resurface/sectionStore.ts` (shell): a stored `walks` or `days` section reads as `map`.
- `app/(tabs)/index.tsx` (view): `ChronicleMap` mounts on Map only; 0142's mount zoom-out has no caller.
- `components/HomeSheet.tsx` (view) and `emptyPeek` in `lib/quietLines` (core): Days beside Navigate when days are kept
  and no walk is finished.
- Journeys pressing `section-walks` or `section-days`: barcaptures, chronicle, days, journal, memories, placemap,
  reactions, reminders, resurface, tabs. Run `npm run check:affected` first; `E2E_ONLY=chronicle` passes on `main` apart
  from its known flake ("the card keeps the place passed as a low").
- `.claude/rules/tabs-and-home.md` and `motion-polish.md` name the bar's Walks and Days: update with the slice.

## Open for the owner

None.

## Engineering unknowns

- Whether `Section` keeps `walks` and `days` internally (to return a replay to its list) or the sheet's mode carries
  that alone: the builder's choice, checked by criterion 4.
- What `chronicleSection` restores after an update for a session left on Walks or Days.
- Never run on a phone: the pills at 48 dp on Android, the sheet's switch as the only way to the lists on iOS.
