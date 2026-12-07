# A moment's place on the map: investigation (2026-12-06)

From: the owner's /investigate, 2026-12-06: "Currently, there's no ability to jump to the place in the map for which a note was made. So for example, when I'm looking at the chronicle, I would sometimes wonder where this happened, and it's not clear how to look on the map for it." Queued as G30. Status: built as the entry's fallback (B + D) on 2026-12-07 (specs/moment-place-on-map); the Map slot is filed as G31 and the arrival's ring as G32.

## What the owner saw

No picture came with the ask. The surfaces that show a moment in Chronicle, and what each lets a person do about its place today (code read on `origin/main` 7544733; the one picture is `stackjoin-01-row` from the `stackjoin` journey, web, 390 px, with no place name read, so the dateline there is the time alone):

| Surface | What a person can do to see the moment on the map | Drawn by |
|---|---|---|
| Memories, a placed entry | Tap its **dateline**: the time and place words underlined in ink with a 13 px muted pin before them (SW22). The only route from an entry; Map comes up framed 150 m around the moment (JN6, `MOMENT_FOCUS_M`). An unplaced entry says "No location" and offers nothing (right: it has no place). | `src/components/journal/Entry.tsx:91-103,248`, `src/components/chronicle/MemoriesScreen.tsx:527`, `src/lib/resurface/sectionStore.ts:38`, `src/app/(tabs)/index.tsx:232-236` |
| Memories, the row of captioned actions under an entry | **Nothing.** Reaction, Respond, Thread, Edit, Join: five fixed slots (decision 0197). The old More on an entry was removed (SW19, the owner: "never used"). | `src/lib/journal/actions.ts:19-27`, `src/components/journal/QuickActions.tsx` |
| The brought-back slip, Chronicle's threads, a reaction's lens, the Reminders list: a card's "…" | **Show on the map** ("Where this moment was made"), the same frame. | `src/components/chronicle/MemoryMenu.tsx:51`, `MemoriesScreen.tsx:583,648,707,744,831` |
| The opened moment (the full-screen viewer) from Memories, the Media gallery, a day or a thread | **Nothing.** More has Reaction, Remind me here, Route here (reminders only), Save or Download and the rest; the place is words in the info line. | `src/components/CaptureView.tsx:1019-1130`; Memories passes only `onGoHere` (`MemoriesScreen.tsx:875-960`) |
| The viewer on the walk screen | **Open in Maps** (hands the place to the phone's maps app, NH6) and Route here; not Chronicle's Map. | `src/app/walk.tsx:2424-2428`, `CaptureView.tsx:1115` |
| The owner's own threads | A card's "…" has Open the moment and Remove from this thread. | `src/components/threads/ThreadMomentMenu.tsx:18-19` |
| The Media gallery | A tile is bare (the gate: no place on a tile); it opens the viewer, which has nothing. | `.claude/rules/gallery.md`, `src/components/gallery/MediaScreen.tsx:266` |
| Days and a replay | The replay is itself the map. The viewer opened from it has nothing. | `src/app/day/[key].tsx:358`, `src/app/replay/[id].tsx:699` |
| Chronicle's Map, the other direction | Tap a pin and the moment's viewer opens (pins from zoom 11; moments at one spot share one pin with a count). | `src/app/(tabs)/index.tsx:483-484` |

A person can go from a journal entry's dateline, or from a card's "…" in the lists above, to Map framed on that moment. They cannot from the row of actions, from the opened moment, from an own thread or from the gallery, and on arrival nothing says which pin is the moment.

## Why it reads wrong

Ranked, most to least:

1. **The one route from a Memories entry reads as a time.** The pin is 13 px and muted (`Entry.tsx:91-99`) and nothing in the captioned row, where a person looks for what they can do, says Map (`actions.ts:19-27`). The owner's own cold find (SW22) placed the un-underlined dateline 35% of the time; the underlined one was never cold-tested (the `stackjoin` check reads only the computed underline).
2. **The opened moment has no way at all** (`CaptureView.tsx:1019-1130`). Opening an entry to look properly is the likeliest moment of "where was this?". `onOpenInMaps` is passed only by the walk screen; the reminders slice left Show on the map out of the viewer on purpose (DEFERRED, the [owner] item; RA27).
3. **An own thread and the gallery have none** (`ThreadMomentMenu.tsx:18-19`; the gallery reaches only the viewer).
4. **The arrival does not show which pin** (`index.tsx:236`, `MOMENT_FOCUS_M`; `sectionStore.ts:38`): moments kept at one spot share one counted pin and none is selected (the journal's audit 19 in STATUS; DEFERRED, reminders ui 8).
5. Not a defect: an unplaced entry offers nothing, because it has no place.

Chosen on purpose, so the owner's calls to revisit, not bugs: 0197 and SW19 ("the dateline stays the map button", no More on an entry), SW22 (the underline), RA27 (the viewer of the Reminders list left without it), and the gallery's gate (no place on a tile). Never seen on a phone: the dateline's pin and underline, the frame on arrival, the native map's pins.

## How adjacent apps do it

Recorded in `docs/research/adjacent-apps.md`, "Go from one moment to its place on the map (Return)":

- **Day One**: a Map view; "Tap on the pins to view the entries associated with those locations". Map to entry only; the page says nothing of an entry to its place. https://dayoneapp.com/guides/day-one-ios/journal-views-in-day-one-for-ios/ . **Verified** (read Dec 6, 2026).
- **Apple Journal**: Places in the sidebar, "You can see your entries based on their location with the map view"; no jump from one entry documented. https://support.apple.com/guide/iphone/view-and-search-journal-entries-iph6257be047/ios , "View entries by location". **Verified** (read Dec 6, 2026).
- **Apple Photos and Google Photos**: the info panel (swipe up) shows where a photo was taken, with a small map that opens the place. From memory, **unverified** (Google's help page read says only "swipe up to open the photo's info panel").

The verified apps put the map beside the list and open an entry from its pin; neither documents a link from an entry to its place, so our dateline is already ahead of them. The photo apps put the place in the item's details, which is the lead for the viewer's item (unverified). Precedent informs how, never what.

## Options

| # | Shape | Answers | Vision risk | Cost |
|---|---|---|---|---|
| A | **Leave it**: the dateline is the map (0197, SW22) | none | none | Nothing built; the owner's question stays and the opened moment stays a dead end |
| B | Make the dateline plainly the map (words such as "on the map", a bigger or inked pin) | 1 | none | `Entry.tsx`, `src/lib/journal/lines.ts`; words and a restyle; still one route, still absent in the viewer |
| C | A **Map** action in the row under each placed entry, captioned, beside Reaction, Respond and Thread (six slots); the dateline stays | 1 | none | `actions.ts`, `QuickActions.tsx`, `MemoriesScreen.tsx`; amends 0197; six slots must fit at 320 px |
| D | **Show on the map** in the viewer's More for a placed moment opened from Memories, Gallery, Days and threads (not the walk screen); an own thread's "…" the same | 2, 3 | none | `CaptureView.tsx` (one prop), `MemoriesScreen.tsx`, `MediaScreen.tsx`, `day/[key].tsx`, `(tabs)/index.tsx`, `ThreadMomentMenu.tsx`; off-Chronicle routes need `router.navigate('/')` |
| E | The arrival picks out the moment's pin (a ring) and parts any shared pin | 4 | none | `(tabs)/index.tsx`, `WalkMap.web.tsx`, a native map path |
| F | The arrival opens the moment's preview over the map (audit 19's recommendation) | 4 | none | viewer to map to viewer; wide |

## The owner's calls

Asked in this run (AskUserQuestion, 2026-12-06); each answered with the recommended option.

1. **Entry's map.** Asked: where the way to the map should be on a placed Memories entry. Options: "A Map action in the row (Recommended)"; "Name the dateline"; "Leave the page as it is"; "Leave it all". Answer: **"A Map action in the row (Recommended)"**: a sixth captioned action beside Reaction, Respond and Thread for entries with a place; the dateline stays a link too. Amends decision 0197's five slots ("the dateline stays the map button"): decision 0290.
2. **Opened moment.** Asked: whether a moment opened full screen should offer its place on Chronicle's map. Options: "Show on the map in More (Recommended)"; "Only on the info line"; "Not in the opened moment". Answer: **"Show on the map in More (Recommended)"**: for a placed moment opened from Memories, Gallery, Days and threads; an own thread's "…" gets the same item; the walk screen keeps its Open in Maps.
3. **On arrival.** Asked: what a person sees when Map opens on the moment. Options: "Its own pin picked out (Recommended)"; "Its preview opens over the map"; "As today". Answer: **"Its own pin picked out (Recommended)"**: the map frames the moment with a ring on its pin, parting any shared pin so it is not hidden in a count.
4. **Reminders.** Asked: whether the Reminders list's own viewer gets Show on the map too. Options: "Leave reminders' viewer as it is (Recommended)"; "The same item there too". Answer: **"Leave reminders' viewer as it is (Recommended)"**: RA27 kept as shipped.

Decision written: 0290 (`Amends: 0197`; status accepted, waits on G30's build).

## The recommendation

**M = C + D + E**, in that order, with the fallback below. The shape did not change from the one `/vision` judged, so the gate was not run again.

```
## Vision
Idea: "there's no ability to jump to the place in the map for which a note was made ... it's not clear how to look on the map for it."
Verb: return (honour as well: the moment's place is its context)
Touches: Always "A moment carries its context: place, time, its walk, what came just before"; "the map is one view of it, not its home" (VISION, What it is); no Never line; decisions 0230 (no map of "all flagged") and 0278 ("Show on the map frames exactly one moment"); 0197 and SW19 (the dateline is the map button; no More on an entry; amended by 0290), SW22; RA27 (kept).
Verdict: aligned
Shape: as asked: Map in the row, Show on the map in the viewer and an own thread's "…", the arrival showing the one moment; never a map of many moments, no count.
Precedent: Day One's Map: pins open entries (Verified); Apple Journal's Places map (Verified); Apple and Google Photos' info-panel place (from memory, unverified).
Criteria: one moment is framed and no other is named; no count; an unplaced moment offers nothing; the walk screen's viewer still says Open in Maps.
Open: none beyond the looks below.
```

Size **M**: ten criteria, about eight source files, no data model, no dependency, no host, no derivation change, one native map path (the ring).

Fallback, a criterion of the slice and not an open question: if six slots do not fit at 320 px with 44 pt targets, build B + D (the dateline named in words and Show on the map in the viewer, S) and say so in the slice's report.

## Done when

On the web build at 390 x 844 and 320 x 568: an entry with a place has a Map action in its row that frames Chronicle's Map on that moment, ring on its pin, with nothing hidden in a count; the same moment opened full screen from Memories, the Media gallery, a day or a thread offers Show on the map in More and lands the same way; an own thread's "…" offers it; an entry with no place offers neither; the walk screen's viewer still says Open in Maps; the Reminders list's viewer has no Show on the map. The owner's question, "where did this happen?" asked of a note in Chronicle, is answered in one tap from the row and from the opened moment.

## What the slice will touch

- **Source (about 8):** `src/lib/journal/actions.ts` (core: a `map` slot, available when the entry is placed, after `thread`), `src/components/journal/QuickActions.tsx` (a glyph and the six-slot width), `src/components/chronicle/MemoriesScreen.tsx` (the slot's action, the viewer's prop), `src/components/CaptureView.tsx` (an `onShowOnMap` prop, one More item for a moment with a fix, shown only where given), `src/components/threads/ThreadMomentMenu.tsx` (an item), `src/components/gallery/MediaScreen.tsx` and `src/app/day/[key].tsx` (the prop; the day route also needs `router.navigate('/')`, since `chronicleSection.showMoment` only changes the section), `src/app/(tabs)/index.tsx` (the arrival's ring).
- **The ring:** `src/components/map/WalkMap.web.tsx` and the native map (a native path: never run on a phone, to `docs/NATIVE_UNVERIFIED.md` through `npm run records`).
- **Layers:** `actions.ts` stays core; `sectionStore.ts` is a shell and is reached by views as today; nothing new imports `ports`.
- **Tests first, one per criterion:** `src/lib/__tests__/journal/` (the row's slots), the viewer and thread menus, a `reminders` check that the Reminders list's viewer still has no item, and a `walk` check that the walk screen's viewer keeps Open in Maps. Existing checks that count five slots change with the sixth (SW1, SW18, `quick-actions-leading`).
- **Journeys to run at the end:** `journal`, `stackjoin`, `chronicle`, `threads`, `gallery`, `days`, `edit` (the viewer's More), `reminders` (unchanged), `walk` (unchanged); pictures at 390 and 320 px of the row with six slots and of the arrival (0259: "when in doubt, build and show").
- **First, in the worktree:** `npm run check:affected`, and read `.claude/rules/journal.md`, `.claude/rules/map.md` and `.claude/rules/moments-and-days.md`.
- **Mock-up:** not needed (a control within the row, a menu row, a small element: 0259).

## Open for the owner

None that holds the build. The looks the builder pictures and shows in the slice's pictures: the Map slot's icon and its place in the row at 320 px, and the ring's look on the pin. They carry no `Open:` line, since the owner left both to the build and 0259 has the builder show the pictures.

## Engineering unknowns

- Whether six slots at 44 pt fit 320 px with "Reaction" at 11 pt at the largest caption scale of 1.3 (`QuickActions.tsx`, `CAPTION_MAX_SCALE`); the fallback above covers it.
- How to part a shared pin on arrival: the ring must sit on the moment's own pin, so the map either draws the moment's pin apart from its cluster at that zoom or frames tightly enough that the pins separate; the cluster logic is the map's (`WalkMap.web.tsx`, `CapturePinView.tsx`).
- `chronicleSection.showMoment` sets a focus the map takes once on its read (`takeFocus`); the ring needs the moment's id as well as its point, and a moment deleted or edited before the read.
- A held note's provisional pin (DEFERRED, the viewer's "Route here and Open in Maps act on a held note's provisional pin"): the new item frames the same shown place and is no worse.
- Never run on a phone: the sixth slot, the ring on the native map's pin, and the dateline's pin and underline that this builds beside.
