# The Contents row on Memories: investigation (2026-12-03)

From: the owner's /investigate, 2026-12-03: "the contents panel on the chronicles page seems to be occupying a whole line to itself unnecessarily. It might be better to inline its menu items as like, I don't know, bookmarks, or like chapters, or whatever makes sense to describe the media content in terms of I guess slices. But in the contents menu, it's just occupying a whole line for itself unnecessarily." Queued as G27. Status: built in contents-pill (Dec 5, `specs/contents-pill/`).

## What the owner saw

Pictures from the web build at 390 and 320 px (deviceScaleFactor 1), a journal of nine seeded notes; kept in the run's scratchpad, not in the repo.

| Mark | Code | Measured |
|---|---|---|
| Five section pills (Memories, Walks, Days, Map, Media) | `src/components/chronicle/SectionBar.tsx` (`bar`, `tab`), placed at `src/app/(tabs)/index.tsx:549-552` | The bar is 60 px tall. At 390 the pills are 97, 70, 63, 59 and 71 wide and fill the row. At 320 the labels sum to 215 px; with 14 px a pill (padding and border) and four 4 px gaps the natural width is 301 of 304: 3 px spare |
| The word "Contents", right-aligned, alone on its row | `src/components/chronicle/MemoriesScreen.tsx:743-749` (`styles.bar`, justify flex-end, :976; `menuBtn` 44 x 44 minimum, :977; `menuText` 15 px 600 ink, :978) | Box x 292-374, y 60-104 at 390 (x 222-304 at 320): one word on a 44 px row, about 5% of an 844 px screen |
| The page's top | `JournalPage` (`journal-page`) | Starts at y 104; the first date ("Thursday, December 3", 22 px, 242 px wide) sits at about y 133, so about 29 px of page padding follows the row |
| The sheet behind the word | `MemoriesMenu.tsx`, opened by `setMenuOpen(true)` (`MemoriesScreen.tsx:746`) | Threads, Reactions, Reminders, Hidden, the Bring moments back switch, Your data, Forget my choices, Close; no title; each row two lines |
| Contents exists on Memories only | `ready && !subScreen` (`MemoriesScreen.tsx:742`; `subScreen` :711, reactions audit 4) | Walks, Days, Map and Media have none; their sheet header is the title at the left and a "Map" button at the right, on one line |

The owner meant the row (their Q1 answer); the sheet is not the complaint.

## Why it reads wrong

1. Contents is its own flex row, outside the page's scroll (`MemoriesScreen.tsx:743`), fixed at 44 px (:977): one short word spends a full row.
2. The section row above is full, so nothing can share it: 3 px spare at 320, and at 390 not room for a 44 px control.
3. The date's line is not free either. At 22 px "Wednesday, September 30" is 288 px, "Thursday, December 3" 242, "Friday, May 1" 138; beside an 82 px Contents the heading has 252 px at 390 and 182 at 320, so a long date wraps at 390 and most wrap at 320, and a wrapped held date covers 28 px more of the page while it is held.
4. Chosen on purpose, the owner's to revisit: decision 0155 ("Threads, Your threads, Hidden and the resurfacing options go behind a contents button"); JN21 and JN23 (the button is labelled Contents and a screen reader meets it first); ui 6 (the word in ink instead of a small muted icon); reactions audit 4 (Contents leaves while a sub-screen is up).
5. The owner's "chapters" and "bookmarks" are 0155's own words for cuts 2-3 ("walks as chapters ... and the section bar goes"; "Media, Threads, Hidden, the bookmark and jump to a date"), unbuilt, `docs/DEFERRED.md:971`.

Nothing of this has been seen on a phone; the pictures are the web build.

## How adjacent apps do it

Recorded in `docs/research/adjacent-apps.md`, "Reach a page's menu without a row of its own (Return)":

- Day One (iOS): "The view options are along the top of the app. Each one is a tap away"; the drawer opens from "the hamburger menu ... in the top-left corner". One icon in the top bar, no row of its own. dayoneapp.com, read 2026-12-03. **Verified** (the wording; not whether the views share a row).
- Apple Journal (iOS 26): Search and More are buttons of the bar; the filter button is "in the top-right corner". support.apple.com and MacRumors, read 2026-12-03. **Verified** (wording and corner).
- Apple's title menu (iOS 16 and later): the navigation title opens a menu. A search result quoting SwiftUI's `ToolbarTitleMenu`, page not read; a chevron is not confirmed. **Unverified**.
- Apple Notes: More (three dots) at the top right of a folder. Search results, page not read. **Unverified**.
- Our own Walks sheet header: title left, button right (the code and the picture; verified).

The recommendation rests on the two verified lines (one control in the top bar, no row of its own) and the unverified title-menu idea for the chevron.

## Options

| # | Shape | Answers causes | Vision risk | Cost |
|---|---|---|---|---|
| 0 | Leave it | none | none | 44 px of dead row on every Memories visit; the owner's complaint stands |
| 1 | The Memories pill is the contents: the selected pill wears a small chevron and opens the same sheet; the row goes | 1, 2 | low | At 320 the chevron needs about 17 px and the row has 3, so the pills tighten. A press on the selected pill now does something; the chevron says so. `SectionBar.tsx`, `index.tsx`, `MemoriesScreen.tsx`, a small store; six journeys keep `memories-menu` |
| 2 | Contents on the date's line, date left, Contents right | 1 | low | Long dates wrap at both widths (cause 3); changes `JournalPage`'s held-date geometry (`lib/journal/rest.ts`, JN31-JN33) |
| 3 | A sixth icon in the pill row | 1 | low | Needs 48 px, the row has 3 at 320; hidden or opening from other sections. Rejected |
| 4 | An icon in the foot toolbar beside the camera and mic | 1 | medium: crowds the capture toolbar (JN41, decisions 0178, 0179) | `OpenLine`; field narrower at 320; hidden while typing |
| 5 | Chapters as tabs: Threads, Reactions, Reminders, Hidden become more section tabs (0155 cuts 2-3) | 1, and the owner's "inline" | medium: reverses 0155's "behind a contents button"; changes what the section bar means (SB1-SB5) | L: navigation flow; the switch, Your data and Forget need a new home |

## The owner's calls

Asked in person, 2026-12-03; all four took the recommended option.

1. Which Contents: "The row (Recommended)".
2. Where it goes: "The Memories pill (Recommended)".
3. Whether the items are on the page: "Keep behind one control (Recommended)". The alternative, the items as chapter tabs in the section row (0155's cuts 2-3), is not queued; it stays on `docs/DEFERRED.md:971` as the owner's own later cut.
4. The 320 px fit: "Tighten padding (Recommended)": the pills' side padding goes from 6 px to about 3-4 px at narrow widths, the 14 px labels kept whole.

No decision record: 0155 is not reversed. No mock-up (decision 0259: a chevron on a pill; the owner did not ask for one); the pictures at 390 and 320 go in the build's report.

## The recommendation

Option 1: the selected Memories pill is the Contents control.

Vision (`docs/VISION.md` applied by hand, `/vision` returned its instructions and ran no gate; not the steward's verdict):
- Verb: Return (Chronicle's menu to threads, reactions, reminders, hidden); it also gives 44 px back to the page where capture happens (Honour).
- Touches: Always, "Restraint in motion, colour and copy: the content is the novelty, not the chrome" (supported). Never, "A capture behind a menu, a drawer or an extra tap" (Contents holds no capture: not touched); tallies and counts (none added). Decision 0155 stands.
- Verdict: aligned. Shape: as recommended.
- Precedent: Day One and Apple Journal keep one control in the top bar, no row of its own (verified); Apple's title menu (unverified).

Size: **M** (small): about six criteria over about five source files (`src/components/chronicle/SectionBar.tsx`, `src/app/(tabs)/index.tsx`, `src/components/chronicle/MemoriesScreen.tsx`, a small store beside `src/lib/resurface/sectionStore.ts`, `src/lib/reminders/lines.ts` for the label); no data, derivation or storage change, no new host, no native code beyond React Native views; not architectural, the navigation flow is unchanged and Contents opens the same sheet.

## Done when

On Chronicle's Memories page at 390 x 844 and at 320 x 844: there is no Contents row, the date's page starts directly under the section bar, the selected Memories pill wears a chevron, and a tap on it opens the same sheet with the same rows as today; all five pill labels are whole.

## What the slice will touch

- Files: `src/components/chronicle/SectionBar.tsx`, `src/app/(tabs)/index.tsx`, `src/components/chronicle/MemoriesScreen.tsx` (the `bar` row at :743-749 and its styles at :976-978 go), a small store so the bar can open the sheet and know when a sub-screen hides the chevron (`src/lib/resurface/`, `@layer shell`; a decision in core first if one is needed), `src/lib/reminders/lines.ts` (`CONTENTS_LABEL`, its tests `reminders/lines.test.ts` and `readers.test.ts`).
- Journeys: `journal`, `resurface`, `reactions`, `reminders` and `backup` (each clicks `memories-menu`; `scripts/e2e/harness.js`'s `toThreads` does too), `chronicle` and `launch` (the section bar). Pictures at 390 and 320 after; before pictures exist in this run's scratchpad.
- Rules: `.claude/rules/journal.md` ("The contents" line), `ui-patterns.md`, the section bar's SB1-SB5 (`specs/section-bar`), DEFERRED :495 and :498 (the cramped pills at 320 get this change's padding).
- Criteria to carry: 1. On Memories the page starts directly under the section bar, with no Contents row, at 390 and 320 px. 2. The selected Memories pill shows a chevron and opens the unchanged Contents sheet; an unselected Memories pill only selects it; Walks, Days, Map and Media show no chevron. 3. While a sub-screen is up (Threads, Reactions, Reminders, Hidden, a thread or a lens) there is no chevron (reactions audit 4). 4. The five labels are whole at 320 px and a target is at least 44 pt; a screen reader reaches the pill before the open line (JN23) with the contents as its name or hint. 5. The sheet's rows, order and words are unchanged and no count is added. 6. The six journeys that click `memories-menu` pass.
- Checks to run first: `npm run check:affected`; `npm run check:e2e` for the journeys above.

## Open for the owner

None. The chevron glyph is the app's own `Icon` set (a chevron down, in the pill's label ink), inside the owner's answer; the builder picks it and shows it in the pictures.

## Engineering unknowns

- The 320 px fit: the chevron needs about 17 px and the row has 3 spare. The owner chose tighter padding (6 to about 3-4 px); the builder measures the labels whole and the 44 pt targets kept, and puts the 320 and 390 pictures in the report.
- How the bar opens a sheet that `MemoriesScreen` owns (`menuOpen`, :746): a small store or a callback; and the chevron's hiding while a sub-screen is up (`subScreen`, :711).
- The pill is a tab (`accessibilityRole="tab"`): a press on the selected one opening a menu is a second meaning; its spoken name and hint are the builder's, checked against JN23.
- Never seen on a phone: the pills at 320 and the iOS touch on a selected tab; the web build is the only look so far.
