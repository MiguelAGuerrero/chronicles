<!-- Repo first: from the owner's proposal G27 (docs/STATUS.md, "Next evolutions"; filed 2026-12-03 from the owner's
     /investigate, "the contents panel on the chronicles page seems to be occupying a whole line to itself
     unnecessarily"), answered yes in person 2026-12-05 ("Build G27 (Recommended)"), built under `/tend inbox G27 yes`.
     Not a tab of the concept doc (https://claude.ai/artifact/6P9aUdZJAdReBi6yFVtwa7); it amends the way JN21 and JN23
     (specs/chronicle-journal) place the contents button. -->

# The Memories pill is the Contents button (CPB)

Dec 5, 2026 · the owner

The owner's words (/investigate, Dec 3): "the contents panel on the chronicles page seems to be occupying a whole line to itself
unnecessarily. It might be better to inline its menu items as like, I don't know, bookmarks, or like chapters, or whatever makes
sense to describe the media content in terms of I guess slices. But in the contents menu, it's just occupying a whole line for
itself unnecessarily." The brief is `docs/research/chronicle-contents-strip.md` (what the screen draws, why it reads wrong, the
options and the owner's four calls); this slice builds G27's six criteria and the one state they imply (CPB7), and no more.

## What this slice answers, and what it does not

- **It answers one row.** On Memories the word "Contents" sits alone on a 44 px row between the section bar and the page
  (`MemoriesScreen.tsx`, `styles.bar`), about 5% of an 844 px screen on every visit to the page the app opens on. After this slice the
  row is gone and the selected Memories pill is the control: it wears a chevron and opens the same sheet.
- **It is not the chapters.** The owner's "bookmarks" and "chapters" are decision 0155's own words for cuts 2-3 (the items as
  tabs), still on `docs/DEFERRED.md`. Their call 3 kept the items behind one control: 0155 is not reversed and the sheet, its
  rows, order and words are not touched.
- **The reliance that is unverified.** That a chevron on a title tells a person it opens a menu rests on Apple's title menu, which the
  precedent file marks unverified (a search result; whether it wears a chevron is not confirmed). The owner's call stands; the
  `ux-reviewer` judges the pictures cold at the diff (is the chevron found, by someone not told).
- **A press on the selected pill now does something.** Until now a press on the selected Memories pill did nothing; it opens
  Contents, and the chevron says so. A pill that is a tab and also opens a menu is a second meaning: the matrix's row 13 says
  to avoid "mixing actions with selection". It is the owner's call (the Memories pill, not a row, not an icon in the foot
  toolbar), made with that in front of them in the brief, and the pill's spoken name says both (CPB4).
- **The chevron is only there when there is something to open.** Not before the page is read, and not while a sub-screen is up
  (reactions audit 4); the selected pill is then an ordinary selected tab.
- **The 320 px fit is the pills' side padding, as the owner chose.** The five labels are 215 px at 320 and the row has 304: a
  chevron needs about 17 px. The side padding goes from 6 px to 3 px below 360 px wide (4 px only if the measured spare at 4 px is at least 6 px: the
  owner's "about 3-4 px"); the 14 px labels are kept, and a pill is at least 44 px wide as well as tall (the shortest label's pill, Map,
  is about 40 px wide on its own).
- **Never seen on a phone:** the pills at 320 and at the largest text size (a one-line label is clipped at 200%: a [phone] item, web cannot picture it) and the touch on a selected tab on iOS and Android. The web build is the only look so far
  (`docs/NATIVE_UNVERIFIED.md`).

## Vision

```
Idea: The Memories pill is the Contents button, with a chevron, and the row of its own goes.
Verb: Return (Chronicle's menu to threads, reactions, reminders, hidden); it also gives 44 px back to the page where capture happens (Honour).
Touches: Always, "Restraint in motion, colour and copy: the content is the novelty, not the chrome" (supported); Never, "A capture behind a menu, a drawer or an extra tap" (not touched: Contents holds no capture) and tallies (none added); decisions 0155 ("behind a contents button": kept), JN21, JN23, ui 6 of the journal spec (the word is now the chevron's spoken name), reactions audit 4.
Verdict: aligned
Shape: as filed: the selected Memories pill wears a chevron and opens the unchanged Contents sheet; the row goes; the pills' side padding tightens at narrow widths.
Precedent: Day One keeps its views and drawer behind one top-bar icon (the wording verified, dayoneapp.com; that "no row of its own" is not verified: the pages do not say whether the views share a row with other buttons); Apple Journal's Search and More are buttons of its bar, the filter in the top-right corner (verified, support.apple.com and macrumors.com); Apple's title menu opens a menu from the navigation title (unverified, a search result; whether it wears a chevron is not confirmed), the one precedent for a menu on a title that is not a button of its own. Departs: yes, from matrix row 13 ("avoid mixing actions with selection": the selected pill is a selection and now opens a menu), by the owner's call; none of the three apps puts a menu on a selected peer.
Criteria: CPB1-CPB6: G27's six, and CPB7, the state they imply (a press while writing).
Open: none.
```

## Decisions

The owner's calls, in person, 2026-12-03 (`docs/research/chronicle-contents-strip.md`, "The owner's calls"), each "(Recommended)":

- **Which Contents:** "The row (Recommended)".
- **Where it goes:** "The Memories pill (Recommended)".
- **Whether the items are on the page:** "Keep behind one control (Recommended)": the items as chapter tabs (0155's cuts 2-3) stay on `docs/DEFERRED.md` and are not queued.
- **The 320 px fit:** "Tighten padding (Recommended)": the pills' side padding from 6 px to about 3-4 px at narrow widths, the 14 px labels kept.
- **Build it:** "Build G27 (Recommended)" (the owner, in person, 2026-12-05, answering what "Continue" should do).

No decision record: 0155 is not reversed.

Chosen as the build's own (the owner pushes back on the pictures): the glyph is Ionicons' `chevron-down` through the app's `Icon`,
14 px, in the pill's label ink (`theme.bg` on the selected pill), three pixels after the label, its width reserved on the Memories pill always (transparent when Contents is not on offer) so the five pills
do not change width when it appears; below 360 px wide the side padding is 3 px (the plan measures 4 against the spare and says); a pill
is at least 44 px wide; the pill's name is "Memories, opens contents" with the list in its hint (and `aria-haspopup` on the web) while
Contents is on offer.

## Mock-up

Not needed: a chevron on an existing pill and the removal of a row, small elements on an existing screen, no new screen, sheet,
dialog, flow, transition or component and nothing regrouped (`.claude/skills/mockup.md`, "When one is needed": "a chevron, an icon,
a pill"; decision 0259; the owner did not ask for one). The pictures at 390 and 320 px go in the build's report.

## How adjacent apps do it

The job: reach a page's menu without a row of its own (`docs/research/adjacent-apps.md`, "Reach a page's menu without a row of its own (Return)").

- **Day One** (iOS): the view options are "along the top of the app"; the drawer opens from "the hamburger menu ... in the top-left
  corner". One icon in the top bar, no word, no line to itself. Source: https://dayoneapp.com/guides/tips-and-tutorials/journal-views-in-day-one-for-ios/ ,
  read Dec 3, 2026. **Verified** (the wording; not whether the views share a row).
- **Apple Journal** (iOS 26): Search and More are buttons of the bar above the entries; the filter button is "in the top-right corner".
  Source: https://support.apple.com/en-ng/guide/iphone/iph6257be047/26/ios/26 and https://www.macrumors.com/how-to/use-apple-journal-app ,
  read Dec 3, 2026. **Verified** (wording and corner; not a picture of the bar).
- **Apple's title menu** (iOS 16 and later): the screen's own title in the navigation bar can open a menu ("a menu that can be
  presented by tapping the navigation title"). Source: a search result quoting SwiftUI's `ToolbarTitleMenu` documentation, page
  not read, Dec 3, 2026. **Unverified** (whether the title wears a chevron is not confirmed).

Where this departs: none of the three puts a menu on a control that is also a selection among peers. Ours does, by the owner's
call, so the chevron and the spoken name say it (CPB2, CPB4), and it shows only on the selected Memories pill. Counter-example,
named: the matrix's row 13 "mixing actions with selection".

## Every surface (decision 0167)

From the code (`grep -rn "<SectionBar\|memories-menu\|CONTENTS_LABEL\|setMenuOpen" src scripts`):

- **The section bar** (`src/components/chronicle/SectionBar.tsx`), drawn once, by `src/app/(tabs)/index.tsx`, over every section
  (Memories, Walks, Days, Map, Media): the only host of the pills. The chevron is on the Memories pill only.
- **The Contents sheet** (`MemoriesMenu.tsx`), opened by `MemoriesScreen` alone; the open state moves to a small store
  (`lib/resurface/contentsStore.ts`) so the bar can open it. No other screen opens it.
- **The row** (`MemoriesScreen.tsx`, `styles.bar`, `menuBtn`, `menuText`) goes, with `CONTENTS_LABEL`'s use on it (`lib/reminders/lines.ts`
  keeps the line, which the pill's name is built from).
- **The sub-screens** that hid the row (`subScreen`: Reactions, Reminders, a thread, a lens, Threads, Hidden) now hide the chevron.
- **The journeys** that open the sheet through `memories-menu` (`journal`, `resurface`, `reactions`, `reminders`, `backup`, and
  `toThreads` in `scripts/e2e/harness.js`): the chevron carries the test id, so they keep working. The journeys that press
  `section-memories` while Memories is already up (`chronicle`, `tabs`, `barcaptures`, `videothumbs`, `launch`, `memories`, `journal`,
  `reactions`, `reminders`) would now open the sheet: each presses it only when it is not the selected one.
- **Words that name the button:** `.claude/rules/journal.md` ("The contents"), `docs/PRODUCT.md` ("the button at the top right"),
  `docs/ARCHITECTURE.md`'s chronicle row; the owner's `specs/chronicle-journal/spec.md` (JN21, JN23, ui 6) is left as it is and
  the loop proposes its amendments (`docs/STATUS.md`, "Open before the loop").

## Criteria

G27's six, in its words, numbered with the slice's prefix. The owner's task, "reach Contents without a line of its own", has one
control, found by ink and a symbol people know (a chevron on a pill, a menu from a title): CPB2's picture is its finding criterion.

1. **CPB1** On Memories the page starts directly under the section bar: no Contents row, no gap where it was, at 390 and 320 px.
   The page's top sits at the bar's bottom edge, and the first date sits at the page's own padding under it (the journey reads that
   padding off the page and checks the date is exactly that far below the bar), not 44 px lower.
2. **CPB2** The selected Memories pill wears a chevron (a chevron down, in the pill's label ink) and a press on it opens the Contents
   sheet, unchanged, whether the press lands on the glyph or on the pill's body. An unselected Memories pill (another section up) only
   selects Memories and wears no chevron; Walks, Days, Map and Media wear no chevron selected or not, and a press on a selected one does
   what it did. The five pills are the same widths with the chevron on and off (its width is reserved), so nothing shifts when it
   appears.
3. **CPB3** While a sub-screen is up (Threads, Reactions, Reminders, Hidden, a thread or a lens), and while the page is not yet read,
   there is no chevron and the selected Memories pill is an ordinary selected tab (reactions audit 4): a press on it opens nothing; the
   sheet cannot be open then; coming back to the page brings the chevron back.
4. **CPB4** All five labels are whole at 320 px, none cut or wrapped, with the side padding tightened from 6 px to 3 px (4 px if the
   measured spare allows) below 360 px wide and 6 px from 360 up; every pill is at least 44 pt wide and 44 pt tall at 390 and 320; for a
   screen reader the Memories pill comes before the open line (JN23) and, while Contents is on offer, its spoken name is "Memories, opens
   contents", its hint the list ("Threads, reactions, reminders, hidden, bring moments back and your data"), and on the web it says it
   opens a popup (`aria-haspopup`); the chevron itself is not read.
5. **CPB5** The sheet's rows, order and words are unchanged (Threads, Reactions, Reminders, Hidden, the Bring moments back switch,
   Your data, Forget my choices, Close), and no count is added to the pill or the sheet.
6. **CPB6** The `journal`, `resurface`, `reactions`, `reminders` and `backup` journeys, which open the sheet through
   `memories-menu`, pass, and the pictures at 390 and 320 show the bar (the section bar and the page's top before and after; the
   chevron selected and unselected; each section; a sub-screen up; the five labels at 320, with the measured spare said).
7. **CPB7** A press on the selected Memories pill never costs a person what they are writing or recording. While an entry is written the
   composer (JN47) is a modal sheet over the section bar, so a press cannot reach the pill: it lands on the sheet's scrim, which closes the composer as any tap outside does, and no Contents opens and the words are kept; with a
   voice note recording nothing covers the bar, a press opens Contents and the recording goes on and is kept (a phone's check:
   `docs/NATIVE_UNVERIFIED.md`). A press on the selected pill while the page is not yet read does nothing (CPB3).

Done when (G27's): on Chronicle's Memories page at 390 x 844 and 320 x 844 there is no Contents row and the page starts directly
under the section bar; the selected Memories pill wears a chevron and a tap on it opens the same sheet, the same rows as today; all
five pill labels are whole.

## Not in this slice

- **The items as chapter tabs** (0155's cuts 2-3), **Contents on the date's line, an icon in the foot toolbar, a sixth pill**: the
  brief's options 2-5, not chosen.
- **A change to the sheet** (its rows, grouping, words, the switch) and **a count**: none.
- **The three journeys red on main for reasons that are not this slice's** (`journal`'s "tend memories T53" Contents-order check,
  `resurface` "audit 12", `threads` "In September"): left as they are; a check this slice needs is patched locally and never committed.
- **Reading the section the pill selects from the sheet** (the sheet does not name the section it is on): nothing.

## Tests

Unit: `src/lib/__tests__/journal/contentsPill.test.ts` (CPB2's decision, `pillPress` and `showsChevron`, and CPB4's padding, `pillPad`,
its threshold at 359 and 360 and the 44 clamp, in `lib/resurface/section.ts`, core; CPB3's store, `lib/resurface/contentsStore.ts`, a shell that cannot open while Contents is not on
offer; CPB4's name from `lib/reminders/lines.ts`; CPB1-CPB4's wiring read from the syntax of `SectionBar.tsx`, `MemoriesScreen.tsx`
and `index.tsx`), and the lines test and `readers.test.ts` that pinned the row's label. The source scans that read `MemoriesScreen.tsx` for
`setMenuOpen(false)` (`reactions/audit.test.ts` 4, `resurface/contentsSwitch.test.ts` T54) keep passing: the screen keeps `setMenuOpen`
as a function that now closes the store (the grep of `src` and `scripts` for `setMenuOpen` finds only those and the screen). Journeys: `journal` (CPB1-CPB5 and CPB7 at 390 and 320, with the pictures), `resurface`, `reactions`, `reminders` and `backup` (CPB6, through `memories-menu`),
`chronicle` (the bar over every section) and `launch` as the smoke.

## Record

Built 2026-12-05 under `/tend inbox G27 yes`, test first (`check:test-first` 6 of 7: CPB6's journey check, that `memories-menu` opens the sheet as the other journeys use it, was written after the code). Web only: nothing has run on a phone
(`docs/NATIVE_UNVERIFIED.md`, Chronicle's Memories).

- **Shipped:** CPB1-CPB7, with the owner's four calls as filed ("The row", "The Memories pill", "Keep behind one control", "Tighten
  padding", each "(Recommended)"). The row of its own is gone and the page starts directly under the section bar at 390 and 320 px;
  the selected Memories pill wears a 14 px chevron and a press on it opens the unchanged sheet; below 360 px the side padding is 3 px.
- **Measured at 320 (the journal journey's CPB4):** pill widths 95.4, 51.6, 44.6, 44, 52.4, each 44 high, labels whole; room left with
  growth off 8.8 px at 3 px padding and 2.8 px at 4 px (under the 6 px the plan asked for, so 3 px stays). At 390: 110.1, 66.3, 59.3,
  55.2, 67.1. The widths are identical with the chevron on, off and with a sub-screen up (the width is reserved).
- **Reviews:** the steward on the plan (nine rulings accepted into the spec and plan before the code); the diff (one round) by the
  auditor and the ux-reviewer: no high; `contents-pill audit 1` (the chevron's glyph is text on the web: hidden from a screen reader,
  the five pills' text bare words; the gallery journey's MG1 reads it so) and `contents-pill audit 2` (the chevron's box is a fixed
  14 x 14, so the pills do not reflow when the icon font arrives; held by a source scan, no journey holds the font response) fixed; the
  rest filed in `docs/DEFERRED.md` (Chronicle journal, cut 1): the cold find (`[owner]`), text scaling, the popup word, a double tap,
  leftovers, the off-centre label, test gaps.
- **A press on the selected pill while writing** (CPB7): on the web the composer is a modal sheet over the bar, so the press lands on
  its scrim, which closes the composer and keeps the words; no Contents opens. With a voice note recording, a press opens Contents and
  the recording goes on (a phone check).
- **Amends the owner's spec lines** JN21, JN23 and ui 6 of `specs/chronicle-journal/spec.md` (the contents button is now the pill):
  proposed in `docs/STATUS.md`, "Open before the loop"; the mirror is the owner's doc.
- **Stale reds met, not this slice's:** `tend memories T53`'s Contents order (journal), `audit 12`'s 800 px (resurface), the thread
  log's "In September" (threads) and the chronicle card's "passed as a low" (chronicle, red on `main`'s own export too); each patched
  locally to run the rest, never committed.
