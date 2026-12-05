# Plan: the Memories pill is the Contents button (CPB1-CPB6)

From G27, under `/tend inbox G27 yes`; the brief is `docs/research/chronicle-contents-strip.md`. Read by the steward, not held for the
owner (slice `--from`). No mock-up: a chevron on an existing pill and a row removed (decision 0259; the spec's "Mock-up").

## What it answers, and what it does not

One row: the word "Contents" alone on a 44 px line under the section bar. After this the row is gone; the selected Memories pill wears a
chevron and opens the same sheet. Not the chapters (0155's cuts 2-3), not a change to the sheet, no count. 0155 is not reversed.

## The base it lands on

`node scripts/tend.js base chronicle journal resurface`, Dec 5:

- lands on a rough base: chronicle (a change since its sweep added a screen or a control (3331723))
- journal is unseen: nothing above low open (never swept)
- resurface is unseen: nothing above low open (never swept)

A warning: the slice builds only CPB1-CPB6 and takes none of the area's items on.

## The shape

`SectionBar` today: five pills in a 60 px bar (8 px of padding above and below, 44 px pills, 4 px gaps, `paddingHorizontal: 6` in each).
`MemoriesScreen` draws above its page a 44 px row holding "Contents" (`ready && !subScreen`), outside the page's scroll.

After:

1. **The row goes** (`MemoriesScreen.tsx`: the `bar` view, `menuBtn`, `menuText`). The page starts at the bar's bottom edge (CPB1).
2. **The decision, in core** (`lib/resurface/section.ts`, which already holds the section decisions): `pillPress(pill, current,
   offered)` answers `'contents'` for the selected Memories pill while Contents is on offer and `'select'` for every other press (an
   unselected pill, a selected Walks, Days, Map or Media pill, which keeps SB2's "the sheet shows the list again", and a selected Memories
   pill while a sub-screen is up); `pillPad(width)` answers 3 below 360 px and 6 from there (the owner's "about 3-4 px"; 4 only if the
   measured spare at 4 px is at least 6 px; its comment says the pill's 44 px `minWidth` clamps the shortest labels: Map is about 40 px on
   its own); `showsChevron(pill, current, offered)`. **One decision**: the bar draws the chevron by `showsChevron` and opens by
   `pillPress === 'contents'`, and `showsChevron` is defined as that same answer for the selected Memories pill, so the two cannot
   disagree. Each with its test first (the threshold under test at 359 and 360).
3. **The store, a shell** (`lib/resurface/contentsStore.ts`, new, `// @layer shell`, `createMemoriesContents()` and the instance
   `memoriesContents`, beside `sectionStore.ts`): `{ offered, open }`. `MemoriesScreen` offers Contents (`offer(ready && !subScreen)`,
   in an effect that also offers nothing on unmount; `MemoriesScreen` has no early `return` before its hooks (the `if (own && ready)` chain
   only assigns `body`), so the effect sits with the hooks beside `subScreen` at ~711, and `subScreen` is not moved) and reads `open` where it read its
   `menuOpen` state (`setMenuOpen` stays as a function, `(on) => on ? memoriesContents.open() : memoriesContents.close()`, so the source scans in
   `reactions/audit.test.ts` and `resurface/contentsSwitch.test.ts` that read `setMenuOpen(false)` still read the screen; grep of `src` and
   `scripts` for `setMenuOpen` finds only those two tests and the screen); `open()` does nothing unless Contents is on offer, and `offer(false)` closes the sheet. Nothing is
   stored on disk. The bar opens the sheet through `open()`; it never sees `MemoriesScreen`.
4. **The bar** (`SectionBar.tsx`, props `contents: { offered: boolean; onOpen: () => void }` beside `section` and `onChange`;
   `index.tsx` wires them from the store): a pill's `onPress` is `pillPress(...)`; the Memories pill, selected and on offer, draws
   `<Icon name="chevron-down" size={14} color={...} />` (Ionicons, the app's icon font; the same family as `PageRow`'s `chevron-forward` and
   the walk screen's `chevron-down`; `Icon` takes its `color`, the label's ink, `theme.bg` selected) after the label in a row (the pill's
   content becomes a row: label and glyph), `marginLeft: 3`. **Its width is reserved on the Memories pill always**: the glyph is drawn
   transparent when Contents is not on offer or the pill is not selected, so the five pills are the same widths before and after it
   appears and the page's read does not shift them. The pill's spoken name is `MEMORIES_PILL_LABEL` ("Memories, opens contents") with
   `accessibilityHint` the list, and on the web `aria-haspopup="menu"` and the hint through a hidden text and `aria-describedby`
   (react-native-web drops `accessibilityHint`: the pattern is `PageRow`'s, into audit 4); `aria-haspopup` is not in React Native's types,
   so it goes in a spread object as `PageRow` does for `aria-describedby`. The chevron's view carries the test id `memories-menu` so the journeys that open the sheet through it still
   do (a click on it reaches the pill's press); `section-memories` stays the pill's. `minWidth: 44` on every pill; `paddingHorizontal`
   from `pillPad(useWindowDimensions().width)`.
5. **The name** (`lib/reminders/lines.ts`): `CONTENTS_LIST` (the words after the colon today, lower case), `CONTENTS_LABEL` unchanged in value,
   and `MEMORIES_PILL_LABEL` = "Memories, opens contents" and `CONTENTS_HINT` = "Threads, reactions, reminders, hidden, bring moments back and your data" (the list, from `CONTENTS_LIST`).
6. **The journeys** that press `section-memories` while Memories is already selected would now open the sheet: a helper
   `toMemoriesPill` presses it only when `aria-selected` is not true; `journal`'s JN23 and ui 6 checks are rewritten (the section bar
   before the open line in the DOM; the pill's name), as are `T53`'s name read and the `journal`'s `contents` open.

## Files

Source counted by `book:files` (`src/` and `scripts/`): `src/components/chronicle/SectionBar.tsx`, `src/app/(tabs)/index.tsx`,
`src/components/chronicle/MemoriesScreen.tsx`, `src/lib/resurface/contentsStore.ts` (new), `src/lib/resurface/section.ts`,
`src/lib/reminders/lines.ts`, `scripts/features.js` (IN_PROGRESS and the spec's place): seven, of about eight allowed. The brief named
five; `section.ts` holds the core decisions it said "a decision in core first if one is needed", and `features.js` is every slice's. Beside
them: the spec and plan, the unit test, the lines and readers tests that pinned the row's label, the journeys, `.claude/rules/journal.md`
(one line), `docs/PRODUCT.md`, `docs/ARCHITECTURE.md` (one row), `docs/research/chronicle-contents-strip.md` (its `Status:`), and the
record documents through `npm run records`.

## Data

None: no truth, no cache, no migration, no derivation rule, no host, no native module (React Native views and the icon font).

## Tests per criterion

| Id | Test |
|---|---|
| CPB1 | `contentsPill.test.ts`: `MemoriesScreen.tsx` draws no row (no `memories-menu`, `menuBtn`, `Contents` text); journey `journal`: the page's top at the section bar's bottom at 390 and 320, the first date at the page's own padding under it (read off the page, so G28's slip and a held date do not matter) |
| CPB2 | unit: `pillPress` over every pill x every current section x offered; `showsChevron`; wiring: `SectionBar` calls `pillPress` and the chevron carries `memories-menu`; journey `journal`: the chevron on the selected Memories pill, a press on the glyph and one on the pill body (`section-memories`) open it; the five pills' widths equal with the chevron on and off; another section up, no chevron and a press selects; the other four never |
| CPB3 | unit: `memoriesContents` over its store (`open()` refused unless offered; `offer(false)` closes it; unmount offers nothing); wiring: `MemoriesScreen` offers `ready && !subScreen`; journey `reactions` (the sub-screen, no chevron, back brings it) and `journal` (not yet read) |
| CPB4 | unit: `pillPad` (359, 360, the clamp), `MEMORIES_PILL_LABEL`, `CONTENTS_HINT`; wiring: `minWidth: 44`, the label from lines; journey `journal`: five labels whole (scrollWidth within clientWidth), every pill 44 x 44, at 390 and 320, the pill before the open line in the DOM, the name on the pill |
| CPB5 | unit and journey: the sheet's items in order (the existing `T53` order check), no digit in the pill or the sheet's words |
| CPB6 | the five journeys; the pictures |
| CPB7 | journey `journal`: words typed in the composer, a press at the pill's point (the composer is a modal sheet over the bar: it reaches the scrim, no Contents opens), Done, the words kept; the recording half (a voice note records with nothing over the bar) is a NATIVE_UNVERIFIED item; unit: `bandFocused` still reads `!menuOpen`, and a press before `ready` opens nothing (`open()` refused) |

**The testing's size** (`docs/TESTING.md`, "Size the testing to the change"): a build. Journeys by grep for `memories-menu` and for a press on
`section-memories`: `journal` (about 14 min), `resurface` (about 6), `reactions`, `reminders`, `backup`, `chronicle`, `tabs`, `barcaptures`,
`videothumbs`, `memories`, `launch`. The ones whose changed checks run before publishing are those that hold one (`journal`, `resurface`,
`reactions`, `reminders`, `backup`, `chronicle`) and `launch` as the smoke; the rest of them wait for CI and the weekly full pass, as the
brief says. Three journeys are red on main for reasons that are not this slice's (`journal` "tend memories T53" Contents order, `resurface`
"audit 12" 836 px card, `threads` "In September"): a journey ends at its first red check, so a check this slice needs after one is run by a
temporary local patch of the stale check, never committed (and said so).

## Goal to control

| Goal | How often, where | Control | Matrix row | Adjacent apps |
|---|---|---|---|---|
| Reach Threads, Reactions, Reminders, Hidden, the switch, Your data | Occasional; on the page the app opens on, standing or walking | The selected Memories pill with a chevron, a menu sheet below it | 15 (a menu from a short list) on 13's segment, an action mixed with a selection (the matrix's "avoid"); the owner's call | Day One and Apple Journal: one control in the bar (verified); Apple's title menu (unverified) |
| Choose Memories, Walks, Days, Map, Media | Constant | The same five pills, as they were | 13 | unchanged |

**Against precedent** (decision 0193): none of the three apps mixes the menu with a selection; ours does, by the owner's call, to give the
page its 44 px and to keep the menu on the page's own control. The chevron and the spoken name tell it (the steward may rule on a better
glyph); the matrix's "avoid" is named in the spec.

**Where the owner will look for it first:** on the Memories pill, where "Contents" was one row below it. What they will see: a small
chevron on the pill, in the pill's ink. **Defaults taken that make a control quieter:** the chevron is small (14 px) and has no word beside
it; the word "Contents" is no longer on the screen, only in the pill's spoken name. Named so the owner can overrule them.

## Cost (`.claude/rules/performance.md`)

One boolean pair in a store; `SectionBar` re-renders when `offered` flips (at the page's read and on entering a sub-screen) and on a
window resize; nothing per frame, per fix or per scroll. n is five pills. The harness: none needed; device only for the touch.

## Deferred, and native

- Deferred: the three red journeys (filed by the run that found them); the items as chapter tabs (0155's cuts 2-3, already on `docs/DEFERRED.md`).
- Native paths that will not run on a device (`docs/NATIVE_UNVERIFIED.md`, items): the pills at 320 and the iOS and Android touch on a
  selected tab; a VoiceOver and TalkBack check that the pill is found before the open line, says "opens contents" with its hint, and that
  a double-tap opens the sheet; the largest text size (`numberOfLines={1}` clips a label at 200%; web cannot picture it); a press on the
  selected pill while a voice note records (the recording goes on and is kept). Nothing has run on a phone.

## The steward's rulings at the plan (the orchestrator's calls within 0157), taken into the plan above

1. The glyph stays Ionicons `chevron-down`, 14 px, in the label ink; the spoken name is "Memories, opens contents" with the list in a hint
   and `aria-haspopup` on the web (the long name is dropped).
2. The test id stays on the chevron's view; the journeys press the pill body (`section-memories`) as well as the glyph.
3. The padding is 3 px below 360 px unless the measured spare at 4 px is at least 6 px, `pillPad`'s threshold under test; the 44 px
   `minWidth` clamp is said in its comment; the real spare at 320 with the actual font is measured and said in the report.
4. The chevron's width is reserved on the Memories pill always, so the five pills do not change width when it appears.
5. Found before quiet: passes conditionally; the `ux-reviewer` judges the 390 and 320 pictures cold at the diff pause (is the chevron found
   by someone not told). The owner's call stands.
6. The state the criteria imply is CPB7: a press on the selected pill never costs the words or the recording (the composer covers the bar on the web, so it is reached only while a voice note records); before
   the page is read it does nothing (CPB3).
7. Expectation lens: no `G` is drafted. The journal workflows lack one line, "a person reaches what Contents holds from the page, cold, in
   ink, with a name": drafted as a proposed line through `npm run expectations -- draft`, for the owner (never ratified here).
