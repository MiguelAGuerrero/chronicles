# Plan: a moment's place is one tap from the map (WM1-WM8)

From G30, under `/tend inbox G30 yes`; the brief is `docs/research/moment-place-on-map.md`; the owner's calls are decision 0290. Read
by the steward, not held for the owner (slice `--from`). No mock-up: words on an existing dateline and a row in two existing menus
(decision 0259; the spec's "Mock-up").

## What it answers, and what it does not

The owner could not find where a note was made. After this a placed entry's line ends "Show on the map" (the same button it always
was), and the opened moment's More and an own thread's "…" offer Show on the map. It adds no slot to the row, no ring on the arrival
and no map of many moments, and leaves the Reminders list's and the walk screen's viewers as they are.

**The fallback, and why it is the build.** The entry's recommended shape was a sixth Map slot in the row; its criterion 3 sends the
build to B + D "if six slots cannot hold" 44 pt targets at 320 px, the first caption at the entry's edge and "Reaction" whole at
caption scale 1.3. The spec's "Why the fallback" has the measurement: the row has 272 px at 320; the six captions at 1.3 need
298.3 in the font the e2e draws (254.3 for today's five, which fit), and no order or slot width brings the sum down; at the default
size they need 267 and fit. This is a build decision the entry itself delegated (it says the report says so), and it is the first
thing for the steward to rule on: is the arithmetic right, and is the fallback the right outcome? The one way to keep six slots is a
caption that shrinks to its slot on a phone (`adjustsFontSizeToFit`), which no web picture can show; it is filed, not built.

**The size tripwire.** The entry names eight source files and the ring in the two maps (ten). The fallback has no ring, so it
touches seven: `src/components/journal/Entry.tsx`, `src/lib/journal/lines.ts`, `src/components/CaptureView.tsx`,
`src/components/chronicle/MemoriesScreen.tsx`, `src/components/threads/ThreadMomentMenu.tsx`,
`src/components/gallery/MediaScreen.tsx`, `src/app/day/[key].tsx`, and `scripts/features.js` (the spec's place, counted by
`book:files` as the last plans did). Of the entry's list, `actions.ts`, `QuickActions.tsx` and `(tabs)/index.tsx` are not touched.
Had the recommended shape been built, the ring would have needed two more files the entry did not name (the section store's focus
must carry the moment's id, and the map's prop type), twelve in all: that is what is filed for the ring.

## The base it lands on

`node scripts/tend.js base journal threads gallery memories captures`, Dec 7:

- journal, threads and memories are unseen: nothing above low open (never swept)
- lands on a rough base: gallery (one above low open: the latest sweep found three high and three medium, shipped five; the open
  item is a month line's words at 390 and 320 px, waits on the owner: T88)
- lands on a rough base: captures (a change since its sweep added a screen or a control, b97de33, 59f432c)

A warning: the slice builds only WM1-WM8 and takes none of the areas' items on.

## The shape

1. **The dateline's words (WM1).** `Entry.tsx`: for a placed entry that has `onMap` (Chronicle's page, the only host), the dateline's
   text is wrapped in one outer `Text` (the app's muted 13/18, underlined, ink: the existing `linked` style) whose children are the
   dateline's own `Text` (still `testID="entry-dateline"`, still the time and place alone, still underlined itself so SW22's computed
   style check holds) and a second run, `testID="entry-map-words"`, ` · Show on the map`. The words come from one constant in
   `lib/journal/lines.ts` (`// @layer core`, beside `dateline`), `SHOW_ON_MAP`, and a core function `mapWords(placed)`: the words when the entry is placed,
   null otherwise. The viewer's item, the thread row and the button's spoken name (`<line>. Show on the map`) use the same constant, so the
   words, the item and the name cannot drift, and WM1's words are a unit test and an unplaced entry's absence is too. The pin icon, the button, its spoken name
   (`"<line>. Show on the map"`) and its 44 pt height are as they were. The line wraps with the words at 320 px (`flexShrink`).
2. **The viewer's item (WM2-WM4).** `CaptureViewer` takes `onShowOnMap?: (c: Faced) => void` and, in its More menu, for a moment with
   a fix, after Route here and before Save, a `viewer-show-map` row: the `map-outline` glyph, "Show on the map", 44 pt or more, like its
   neighbours. Shown only where a host passes the prop, so the walk screen, the replay, the ready screen, Chronicle's Map's own viewer,
   Memories' reminders and recalled viewers, which pass none, are unchanged by construction (WM6). Pressing it closes the menu and
   calls the host.
3. **The hosts.** `MemoriesScreen` passes it to its main and lens viewers: `chronicleSection.showMoment([lon, lat])` (the one call the
   dateline and the cards' "Show on the map" already make; Memories leaves with the section). `MediaScreen` the same, and closes its
   viewer first (`setViewing(null)`; the section change unmounts the screen anyway). `day/[key].tsx` calls `showMoment` and then
   `router.dismissTo('/')`, which it already uses for "Back to Chronicle": the root layout's `noteRoute('/')` keeps the section
   (`keepsSection`) and Chronicle reads the focus on its next focus (`takeFocus`), so Map comes up framed on the moment (150 m,
   `MOMENT_FOCUS_M`). A day's route is the one host that must go back first (the brief's engineering note).
4. **The own thread's "…" (WM5).** `ThreadMomentMenu` takes `onMap?: () => void` and, when it is given, a `thread-menu-map` row
   ("Show on the map", the hint "Where this moment was made", as `MemoryMenu`'s) between Open the moment and Remove from this thread.
   `MemoriesScreen` passes it for a moment with a fix.

### Defaults taken that make something quieter, named so the owner can overrule them

- The words are small and muted-then-ink like the dateline itself, not a button of their own: the dateline stays one link (the
  owner's call: "the dateline stays a link"), and no new control is added to the row.
- No ring and no pin picked out on arrival: the fallback has none.
- A moment's place in the viewer is a More item, not a visible control: the owner's call 2 ("Show on the map in More").

### Against precedent

All three adjacent apps put the map beside the list and open entries from their pins; none documents a link from an entry to its
place (Day One, Apple Journal, both read Dec 6) or, for the photo apps, an unverified info-panel map. Ours departs because the
owner asked to look on the map from a note; the words and the More item are the thinnest ways, and neither adds chrome to the page.

## Files

Source counted by `book:files`: seven, as above, of about eight allowed. Beside them: the spec and plan, the unit test, the new journey
`placemap` and checks in `reminders`, `tabs` and `threads` (guards), `.claude/rules/journal.md` and `.claude/rules/threads.md` (a line
each), `docs/PRODUCT.md`, `docs/research/moment-place-on-map.md` (its `Status:`), no decision record (the fallback is the entry's own licence; 0290 is the owner's and is not edited), and the record documents through `npm run records`.

## Data

None: no truth, no cache, no migration, no derivation rule, no host, no dependency, no native module.

## Tests per criterion

Unit (`src/lib/__tests__/journal/mapWords.test.ts`, test first, each seen failing with its wiring reverted):

- WM1 `mapWords`: a placed entry says " · Show on the map", an unplaced one nothing; the words carry no digit and no count (WM7).
- WM1 `mapWords: the words are the item's label and the spoken name's tail (one constant)`.
- WM6 `placemap WM6: only Memories' main and lens viewers, the Media gallery and a day pass onShowOnMap` (source-reading, like
  `threadMore.test.ts`: it guards a future host).
- `placemap: the ring and the row are filed as entries of their own` (reads the record's inbox: a G entry naming the ring and one
  naming the Map slot; green once the run's record commit adds them).

Journey `placemap` (new, `scripts/e2e/journeys/placemap.js`; covers `Entry.tsx`, `lines.ts`, `CaptureView.tsx`,
`MemoriesScreen.tsx`, `ThreadMomentMenu.tsx`, `MediaScreen.tsx`, `day/[key].tsx`), seeded through IndexedDB as `stackjoin` is: a
placed note, an unplaced note, a placed photo with a long place line, an own thread holding the placed note:

- WM1: the placed entry's `entry-map-words` reads " · Show on the map" inside `entry-map`, underlined, in the same button as the dateline;
  its click shows Map framed on it (`data-bounds` is 150 m around it); the unplaced entry has no words and no button; the words
  wrap with a long line at 320 px, the button 44 pt or more tall; the entry being written, a long place, 320 px: words and sign do
  not overlap, each 44 pt (`placemap WM1: the entry being written, a long place, 320 px: words and sign do not overlap, each 44 pt`).
- WM2: the placed note's viewer from an entry: More has `viewer-show-map` "Show on the map"; pressing it closes the viewer and lands
  on Map framed on that moment; the unplaced note's viewer has none. The same from a thread and from a lens.
- WM3: the same from the Media gallery's tile.
- WM4: the same from a day's viewer opened mid-telling, the route going back to Chronicle first (`placemap WM4: a day's viewer opened
  mid-telling, Show on the map, lands on Map framed 150 m and the day is not left half-told behind it`).
- WM5: the own thread's "…" has `thread-menu-map` for the placed note, lands on Map framed; none for the unplaced.
- WM6: the Reminders list's viewer (`reminders` journey, beside its RA24 check): More has no `viewer-show-map`; the walk screen's
  viewer (`tabs`, beside NH6): `viewer-handoff` is there and `viewer-show-map` is not. Existing journeys that open a viewer from
  elsewhere do not see the item: the `placemap` journey opens the recalled/Map viewer too.
- WM7: no count is in the words, the item or the row; the arrival frames one moment.
- WM8: each row's box is 44 pt or more tall and named; the pictures (390 and 320) are `shot()`s of the entry's line with a long
  place, the viewer's More and the thread menu.

## The testing's size

Flow (`docs/TESTING.md`, "Size the testing to the change": wiring between screens: a day's route back to Chronicle, the section
store's focus): the new `placemap` journey alone until green, then `journal` (its JN6 reads the dateline's button), `stackjoin`
(SW22 reads the dateline's underline), `threads` (the menu), `reminders` and `tabs` (the guards), and `launch` as the smoke; about
25 minutes. `npm test`, typecheck and lint at the end. `gallery` and `days` are not run (their checks do not name what changes; the
new journey holds the gallery and day hosts); named so the owner can ask.

## What is deferred, and why

- **The Map slot in the row** and **the arrival's ring**: the owner's recommended calls, not built (above). Each is filed as a
  Next-evolutions `G` entry of its own at the close, with the measurement, the twelve-file count and `Open:` lines (Join's case; capping the captions at
  1.05 times; the shrink-to-fit route); decision 0290 is not edited (the owner's record).
- **Today's row of five clips at 1.3 on 320 px**: filed `[phone]` `[loop]` low in DEFERRED with `fix quick-actions-leading audit 5: at 320
  the captions forced to 14.3 px are not cut`, not built.
- **The replay's viewers, Chronicle's Map's viewers, the recalled viewer and the walk's ready screen's viewer** get no item (the spec's table).

## Native paths that will not run on a device

The dateline's new words and its wrap, the viewer's More row and the thread menu's row on a phone (`docs/NATIVE_UNVERIFIED.md`,
through `npm run records`). Nothing native is added; these are the same views the web draws.

## Cost

One more `Text` per placed entry and a menu row each in two menus: no read, no write, nothing per frame, nothing on a focus. n is a
page of entries (the journal draws its latest page). No harness needed.

## The user's action, where it is found, and the matrix

| Goal, when | Control | Matrix row | Adjacent apps |
|---|---|---|---|
| "Where was this?", looking back at an entry | the entry's own line, which now says "Show on the map" | a labelled control (T5); a link in the entry's header | none documents it (Day One, Apple Journal) |
| "Where was this?", with the moment open | More's Show on the map | rare actions in More (`ui-patterns.md`) | Photos' info panel (unverified) |
| "Where was this?", in an own thread | the card's "…", Show on the map | the same menu as the lists' cards | none |

Where the owner will look first: the entry's line, then the opened moment's "…". The defaults that make it quiet are named above.
