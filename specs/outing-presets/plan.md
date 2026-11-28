# Outing presets and the town card: the plan

For `specs/outing-presets/spec.md` (OPT1-OPT33): the gate's verdicts are aligned (saved settings) and aligned if reshaped (the town card,
with one question for the owner that the gate and the steward read differently: Open 1). The owner reviews this before any code. Nothing
here is built and no test is written. The steward ran on commit `c2695de1`; its findings S1-S14 are triaged at the end, and the spec and
this plan were revised for them.

## For the owner: the calls the criteria assume

Each has a recommended answer; the spec is written to it (its "Open for the owner" has the reasons, and is numbered the same).

1. **Is the town card an exception to 0230's kinds-only line?** (the steward's S1) Recommended yes: it names the kinds the map shows,
   found or not. The steward reads that as a breach; the spec carries the replacement criterion if you agree with it.
2. **Explore's Places layer does not govern the card**, as it does not govern the journeys' stops (OPT28).
3. **Applying a set writes nothing**, not even the remembered "Include chains" (OPT8).
4. **A restore merges the sets by name** when it is built (a handoff, below).
5. **A set says in one line when its kinds are no longer offered** (OPT10).
6. **A name already taken replaces the set, with Undo** (OPT4).
7. **The town card is an in-place disclosure drawn from the page's own read**, not Explore's area card. The code does not allow the
   latter cleanly: `AtlasCard` takes an `AtlasArea` row (the atlas lists towns only to about 12 km), says "some", "plenty" and "lots"
   (OJ21 bans quantity words on this page), lists finds and storefront streets, and its Walk to starts a walk beside the journey's own
   Start.
8. **Applying a set has no Undo** (OPT8): the chips are visible and flip back as easily; nothing saved is lost.
9. **A kind on the card does not switch its chip on** (deferred): a change of chips calls `fresh()`, which closes the card and returns the
   row to its first journey; it belongs with `journey-pick`'s flow.
10. **A bound of 20 sets** (OPT6), with Save hidden at it.
11. **The block sits in the settings view under "Include chains"**, not while a journey is opened.
12. **Mock-up: not needed** (decision 0259; the builder's call).

## The look (the brief, if the owner wants a drawing)

At 390 and 320 px, with the app's tokens and the real words, draw: the settings view with no saved sets (the "Save these settings"
button under "Include chains"); the field open (label, empty, Save, Cancel; the empty-name line); three saved sets in alphabetical order
with their Remove (one 40-character name wrapping at 320 px); the "Replaced <name>." and "Removed <name>." lines with Undo and Dismiss; the
"Couldn't keep that.", at-the-bound and newer-Chronicles lines in place of the button; an opened journey with one town's card open and one
closed, under the label "What the map shows here". Nothing else changes.

## Data

- **No table, no migration, no new `Db` method.** One meta key, `outing_presets`, in `META` (`owner: 'outing'`, a `json` codec validated by
  `isPresets`), classed `backup` in `backup/core.ts` (`META_KEYS`; a test already fails on an unclassified key). Value:
  `{ v: 1, sets: [{ id, name, chips: string[], reach: 0 | 1 | 2 | 3, chains: boolean }] }`. A set holds only what it holds: an applied set
  changes those settings and no others, so a setting added later is added to the record and an older set leaves it alone (OPT2).
- The shell reads and writes with `p.db.getMeta` / `p.db.setMeta` directly, as `outing/prefs.ts` does, because FC8's scan reads those calls.
- **Reading is per row** (OPT5, OPT29): `readPresets(raw)` returns `{ sets, newer }`: an unparsable value is no sets; a row that fails its
  check is skipped alone and the rest kept; a `v` above this build's is `newer: true`, listed as none, and the shell never writes the key
  while it is set (Save is not shown and the one line says why). The writer keeps the stored string for a newer value untouched.
- **The backup needs no version bump** (the steward's S5, checked in `backup/core.ts`): the meta file carries `keys[k]` as each key's stored
  string (`shell.ts` writes `rows.meta.keys[k] = v`), a key missing from an older backup reads as null, and `BACKUP_VERSION` is still 1 after
  many keys were added; a bump and a frozen sample (BK4) are for a change to the file's format. The `v` inside the value is the key's own.
- **Truth vs cache:** the sets are the owner's choices (like `outing_chains`), recomputed from nothing, never patched by a tile build. No
  `SNAP_RULES`, `STREET_CODE` or `LANDING_CODE` bump.
- The card keeps nothing and writes nothing.
- **Applying a set writes nothing** (the steward's S6, OPT8). `outing_chains` is persisted and read at load, so a set that wrote it would
  turn "Include chains" on at the next opening with no cause. `useJourney` holds the applied chains as a look-only override beside the
  stored value (`chainsLook: boolean | null`, cleared when the page closes, and by a hand tap, which persists as today).

## Files

New:

| File | Layer | Holds |
|---|---|---|
| `src/lib/outing/presets.ts` | core | `MAX_SETS` (20), `NAME_MAX` (40, in code points), `FORMAT` (1), `trimEnds` (the name as typed, ends only), `limitName` (the field's 40-code-point limit), `matchKey` (case- and spacing-blind, for matching only), `sorted` (by lowercase name, then stored name, then id), `saveSet` (adds, or replaces on a matching name with the new spelling), `removeSet`, `restoreSet` (refuses past the bound or on a name collision), `settingsOf(set, { known, named })` (what applying changes: the known chips and only those, the chains, the reach only when `named` is false; also what it dropped), `readPresets` (per row; `newer`), `encodePresets`. A chip is an opaque string: no word of a kind, shop or theme (OPT13) |
| `src/lib/outing/presetsStore.ts` | shell | `createOutingPresets(ports)`: a `Store` of `{ sets, newer, said, undo, failed }`; `load()`, `save(name, settings)`, `remove(id)`, `undo()`, `dismiss()`, `forget()` (the line, Undo and Dismiss, on the sheet closing or a journey opening). The store changes first so the page redraws at once, then the write; a failed write sets `failed`, says one line and offers no Undo (OPT15). Never writes while `newer` (OPT29) |
| `src/lib/outing/townKinds.ts` | core | `townKinds(cands, wants)`: every want at least one candidate matches (`matches`), on or off, in the wants' own order, which the caller passes alphabetical (`CHIPS`). Takes the read's candidates and nothing else; holds no word of a kind (OPT18-OPT20) |
| `src/components/outing/SavedSettings.tsx` | view | the block: the button (or the one line at the bound or for a newer record), the inline field (labelled, no placeholder, `autoComplete` off, `autoCorrect` false, `spellCheck` false, 16 px, stops at 40 code points), the rows (name, then Remove), the Replaced / Removed / Couldn't-keep / kinds-gone line with Undo and Dismiss. A new component on purpose: `OutingPage.tsx` is 486 lines and `journey-pick` edits it, so the block stays a few lines in the page |

Changed:

| File | Change |
|---|---|
| `src/lib/meta.ts` | the key `outing_presets` |
| `src/lib/backup/core.ts` | `outing_presets: 'backup'` |
| `src/lib/outing/app.ts` | `export const outingPresets = createOutingPresets(ports)` (one line, beside `outingPrefs`) |
| `src/lib/outing/useJourney.ts` | returns `settings` (chip ids, reach step, chains) for saving; `applySet(set)` (one `fresh()`, then the same setters a hand change calls, except that the chains are the look-only override `chainsLook` and nothing is written; exactly the set's known chips on and every other off; the reach only with no destination; unknown chips dropped against `CHIPS`, and what dropped returned so the block can say so); `holds(area)` (the card's kinds from `reads[areaKey(area)]` through `outingService.candidates(session, chains)`, null when there is no read; no kind is held back for being on or off); a `townKey(area)` for the page's single `open` slot |
| `src/lib/outing/words.ts` | the labels and lines of the block, and the card's label ("What the map shows here"), held to the banned-word grep and, for this slice's lines, to OPT13's grep |
| `src/components/outing/OutingPage.tsx` | `<SavedSettings />` under "Include chains" in the unopened view; the chapter header becomes the disclosure control (as `outing-slot-open` is for a stop) with the card under the chapter's line |
| `scripts/features.js` | `outing-presets` added to the `outing` feature's `specs`; the `IN_PROGRESS` entry (this commit) |
| `.claude/rules/outing.md`, `docs/PRODUCT.md` | a short section each, at the end of the build |

No route, no `ports` change, no new dependency, no new host.

## Sequencing with `journey-pick` (another slice that edits the same page)

Shared, and so the points of conflict: `OutingPage.tsx` (the chapter map and the settings block), `useJourney.ts` (the returned object,
`fresh()`, the `picked`, `reachM` and `left` state), `words.ts`, and `journeys.ts` / `areas.ts` if `journey-pick` changes which towns a
journey holds. Not shared: `presets.ts`, `presetsStore.ts`, `townKinds.ts`, `SavedSettings.tsx`, `meta.ts`, `backup/core.ts`.

Recommended order:

1. **`journey-pick` first.** It reshapes the settings (and the chapter list) these two parts hang on: saved settings should hold whatever
   the page then has, and the card hangs on whichever chapter row survives.
2. **Then this slice**, the two parts in either order. Build the saved settings first if the owner wants them sooner: its core takes
   the settings as one object and leaves out what a set does not hold (OPT2), so `journey-pick` adds its own field with one line.
3. **`shop-facets` (SHF), if un-deferred, after or beside**: it replaces the chip vocabulary. OPT10 keeps a saved set working until a
   one-time id mapping, which is that slice's to write.

If `journey-pick` cannot go first, build `presets.ts`, `presetsStore.ts`, `townKinds.ts` and their tests now (no shared file) and
leave `useJourney.ts` and `OutingPage.tsx` to the slice that lands second, which rebases onto the first and adds nothing to its lines.

**Handoffs this slice leaves to others** (the steward's S4, S5, S12):

- **To `shop-facets` (SHF):** a saved set holds chip ids and the facets slice replaces the vocabulary. A dropped id is said (OPT10), but a
  set whose ids all survive with a new meaning, for example ids that widened today and are two facets that narrow (SHF8), cannot be
  detected from the ids. That slice must map or retire stored sets in the same change that changes the vocabulary, and say so. A
  `vocab` stamp in the set was considered and rejected here: it would be computed from the same ids, so it detects nothing a missing id
  does not, and a version constant is that slice's to introduce.
- **To the backup restore slice (0241's second):** the restore "adds what is missing and never overwrites", which for one key means a
  device with any saved set would lose the restored ones. Merge `outing_presets` by name, per set, up to the bound (OPT6 keeps every set
  of an over-full value). Not built, so no criterion here.
- **To `journey-pick`:** a setting joins a set only by an amendment of the spec the gate has run; a picked town, a destination or a
  journey never does (OPT33).

## Tests, per criterion

Core and shell in `src/lib/__tests__/outing/` (the `outing` feature's folder): `presets.test.ts`, `presetsStore.test.ts`,
`townKinds.test.ts`. Screens as checks in the existing `journey` journey (`scripts/e2e/journeys/journey.js`), named by id.

| Criterion | Test |
|---|---|
| OPT1 | `presetsStore.test.ts`: a new store and `load()` over an empty meta hold no set and write nothing; journey: the sheet has the one button and no list, heading or line |
| OPT2 | `presets.test.ts`: `settingsOf` returns chips, reach step and chains and nothing about a destination, a picked town, towns left out, swaps or position; a set missing a field leaves that setting as it is; the reach is a step, so a units change gives the same set |
| OPT3 | `presets.test.ts`: `trimEnds` removes the ends only and keeps inner spacing and case; `limitName` stops at 40 code points and never splits an emoji; a name of spaces is empty; journey: the button shows only with a chip on and under the bound, the field is labelled, empty, no placeholder, `autoComplete` off, `autoCorrect` false, `spellCheck` false, an empty Save says so in words and saves nothing, Cancel, Back and Escape save nothing |
| OPT4 | `presets.test.ts`: `saveSet` on a name matching ignoring case and all spacing replaces, never makes a second, keeps the new spelling, and the order is the derived one; `presetsStore.test.ts`: the line says "Replaced" and Undo restores the earlier name and settings |
| OPT5 | `presets.test.ts`: `readPresets` skips one bad row and keeps the others, reads an unparsable value as none; `presetsStore.test.ts` over `fakePorts()`: sets survive a new store and `load()`; nothing but `getMeta` / `setMeta` is called; `backup` unit test: the key is classed `backup`; the meta test (FC8): declared and used |
| OPT6 | `presets.test.ts`: the 21st is refused and nothing changes; a value of 25 reads all 25 and refuses only a new save; journey: at the bound the button is gone and one line stands in its place, no digit and no heading; a refusal keeps the typed name; removing needs no save first |
| OPT7 | `presets.test.ts`: `sorted` is case-insensitive by name, ties break on the stored name then the id, whatever the order saved or applied; no field of a set can hold a position or a use; journey: rows hold the name and Remove only, no date, count or mark |
| OPT8 | `presets.test.ts`: `settingsOf` leaves exactly the known chips on and all others off, with the chains and (unnamed) the reach; `presetsStore.test.ts`: applying calls no `setMeta`; journey: tapping a set turns its chips on and the rest off, sets the reach and the switch for this look, plans again, and after closing and reopening the page the switch is as it was stored; a changed reach forgets a town left out, as by hand |
| OPT9 | `presets.test.ts`: `settingsOf(set, { named: true })` has no reach; journey: with a place named the reach is untouched and the set keeps it |
| OPT10 | `presets.test.ts`: unknown chip ids are dropped from what applies, returned as dropped, and kept in the stored set, and a set is never removed for it; journey: a set with a gone chip says the one line, and with all chips gone the page's "pick something" line shows too |
| OPT11 | `presetsStore.test.ts`: `load()` applies nothing and the store has no "applied" field; journey: reopen the page with sets saved, the chips and reach are as OJ12 and OJ41 say, and no line says a set is on |
| OPT12 | `presets.test.ts`: `removeSet`, `restoreSet` put it back by order, and refuse past the bound or on a name collision; `presetsStore.test.ts`: remove writes at once, no timer, Undo and Dismiss stay until used, a second removal or a replacement replaces the Undo, `forget()` clears them, a collision or bound hides the Undo; journey: no confirmation, "Removed <name>." with Undo, restored in place; opening a journey and coming back leaves no line |
| OPT13 | `presets.test.ts`: a grep of `presets.ts`, `presetsStore.ts`, `SavedSettings.tsx`, `townKinds.ts` and this slice's lines of `words.ts` for every chip id, label and alias of `CHIPS` and a fixed list of theme words (the list lives in the test) finds none; `useJourney.ts` holds no literal chip id; journey: the block with no sets has empty placeholder, title and accessibility label beyond the named labels |
| OPT14, OPT27 | `presets.test.ts` and `townKinds.test.ts`: every label and line passes the page's banned-word grep (the lists in `chips.test.ts` and `journeyWords.test.ts`), holds no digit, and is no to-do or urging |
| OPT15 | `presetsStore.test.ts`: a rejected `setMeta` leaves the change in the store, sets the one line, offers no Undo and retries nothing |
| OPT16, OPT26 | journey at 390 and 320 px with a session recording: the block, its field and an open card sit left of the capture stack and clear of the pinned footer |
| OPT17 | journey: the town name is a button with `aria-expanded`, spoken with the town name first, a tap opens the label and line under the chapter's line, a second closes it, a stop's card or another town's closes it; no route, drawer or Modal appears; "Around here" opens one |
| OPT18 | `townKinds.test.ts`: the kinds are the wants a candidate matches, alphabetical by label as passed, each in `chipWord`; none named when none match; journey: the label reads "What the map shows here" and no line says the town holds nothing else |
| OPT19 | `townKinds.test.ts`: an unfound, a found, a `seen` and a swapped-away place count the same; no name, distance, pin or "waiting" in the output; chains off leaves chain shops out. *If the owner chooses the steward's reading, the test becomes: an attraction kind is returned only when a found place of it is in the read.* |
| OPT20 | `townKinds.test.ts`: every matched want is returned, including those the chapter's own line also names, and none is marked or omitted for being on or off |
| OPT21 | `townKinds.test.ts`: the function takes the read's candidates and nothing else; journey: opening a card makes no network request (the harness counts); while reads finish, an existing town row keeps its control, chevron and focus state |
| OPT22 | journey: a change of chips, "Include chains", reach, destination, "Another like this" or Leave out closes the open card |
| OPT23 | journey: "Open in Maps" and "Leave this town out" are on the row, work with the card open and closed, and the destination's town has a card and no Leave out |
| OPT24, OPT25 | journey: no motion beyond `motionTokens` (the reduced-motion run shows none), a card line that wraps at 320 px, the expanded state on the control and the text after the chapter's line in reading order, not a live region |
| OPT28 | `townKinds.test.ts` over a read built by `placeCandidates` with a kind hidden: the hidden kind is never returned; the function reads no layer. *If the owner rules the card follows the Places layer: with it off no attraction kind is returned.* |
| OPT29 | `presets.test.ts`: `readPresets` of a `v` above 1 gives `newer: true` and no sets; `presetsStore.test.ts`: while `newer`, `save`, `remove` and `undo` write nothing and the stored string is unchanged; journey: no button, the one line says a newer Chronicles made them |
| OPT30 | journey: apply with no position, then with a set whose chips are all unknown: the settings change and the page's own line for that state shows, no error |
| OPT31 | journey at 320 px: a 40-character name wraps, is not cut, and its Remove is visible and 44 pt or more |
| OPT32 | journey: the accessible names are the name for the row, "Remove <name>" for the icon, and the town first for the disclosure; a set named "Remove" is a different name from the control |
| OPT33 | `presets.test.ts`: `readPresets` refuses a set with a field outside the record (a destination, a town, a journey); the field list is pinned by the test so an addition fails it until the spec is amended |
| (all) | `npm run check:vision`: no new host, dependency or send |

## Testing's size (decision 0223)

**Flow:** one new block and one disclosure on an existing page, no route. `npm test` runs (three new files). Journeys: `journey` (edited)
alone until green and its pictures read; then `outing` once, because the page file changes and `outing` drives the same sheet (it names
`outing-want-*`, `outing-chains` and `outing-reach-*`, none of which is renamed). `startfar` names `outing-start` and `outing-later`,
untouched, so it does not run. `check:e2e` confirms the list. About 2 to 3 minutes each; the full flow only if the owner asks.

## Cost (`.claude/rules/performance.md`)

- **Reads:** one `getMeta` when the page opens (beside `outingPrefs.load()`), never per frame or per fix. The card reads nothing.
- **Work:** the card: one pass of at most 8 chips over a town's candidates (hundreds), O(chips x candidates), run when a card opens and
  never per render (memoised on the read and the chains switch). The list: at most 20 rows, one sort on change.
- **Writes:** one `setMeta` per save, replace or removal.
- Harness: the unit tests; a 5,000-candidate case in `townKinds.test.ts` under a second.

## Against precedent (decision 0193)

- **Roadtrippers** (`docs/research/adjacent-apps.md`, unverified): categories of place shown within a distance of the route, added one
  by one to an itinerary. We add no itinerary here; the card only says what a town holds, and the choosing stays with the chips and,
  later, `journey-pick`.
- **AllTrails** (same file, unverified): a filter is "for one search, not a lasting preference". We depart on purpose: the owner asked to
  save settings under their own name. The departure rests on a stated choice, not on the person on the move: a set is made and applied
  on the planning page.
- **Baymard's applied filters** (same file, partly verified): applied filters stay visible so they can be removed. Here the settings are
  the page's own chips, reach and switch, always visible, so applying a set marks nothing as "applied" (no "modified" state to keep in
  step, OPT11); the counts beside each value in Baymard's are what this product leaves out.
- **Stop rows on this page** (verified in the code): a stop's row is already a disclosure (`outing-slot-open`, a chevron, an expanded
  state, one open at a time). The town card is the same pattern one level up, which is why it is not a new component.

## Controls: goal, matrix row, where the owner will look first

Rows are `docs/research/ui-references.md`, section 2.

| Goal (how often, when) | Control | Matrix row | Where first, and what they see |
|---|---|---|---|
| Keep these settings to use again (occasional, while shaping) | **Save these settings**, a secondary text button, shown only with a chip on | 17, enter a short text (the button opens it); no row for "save as" | Under "Include chains", below the reach |
| Name them (occasional) | An inline labelled field, empty, 16 px on the web, a Clear, with **Save** (primary in the block) and **Cancel** | 17; 23 for Cancel, Back and Escape | In place under the button; the keyboard never covers the capture stack |
| Use a saved set (a few times while shaping) | A full-width text row with the name, 44 pt or more | 16, pick one from a list; the list is flat and alphabetical | Under the field's place, under the heading "Saved settings", only when one exists |
| Take one away (rare) | A trailing icon button spoken "Remove <name>" | 7, a destructive action that can be undone: act, no alert, a visible Undo that stays; 25 (a swipe would need the same action without the gesture, so none) | At the row's end |
| Undo or dismiss that (just after) | The page's own Undo and Dismiss, in the block | 10, undo the last action, where the person is looking | Under the list, the one line "Removed <name>." or "Replaced <name>." |
| Learn a bound, an empty name or a failed save (rare) | An inline muted line, no alert | 21, a failure the person should know about; 19 | Under the field or the list |
| See what a town holds (occasional, in an opened journey) | The town's name as a disclosure with a chevron and an expanded state | 11, a row that leads deeper shows an indicator (in place, no push); the page's own stop rows are the precedent | The chapter's header; the card under its line |
| Reach the road or drop the town (as today) | "Open in Maps" and "Leave this town out", unchanged on the row | 3, rare secondary actions; unchanged | The row, outside the card |

## Deferred (to file in `docs/DEFERRED.md` at the build, with `npm run records`)

A kind on the card as a switch; "See this town on Explore"; renaming a set; any other order or grouping of sets; sharing or exporting a set
beyond the backup; a set carrying a destination or a journey; a built-in or suggested set; mapping saved chip ids when the facets
slice replaces the vocabulary. Restoring `outing_presets` from a backup by merge (the handoff above).

## Native (unverified on a device), to add to `docs/NATIVE_UNVERIFIED.md` at the build

The name field's keyboard inside the scrolling sheet on iOS and Android, with the capture stack on screen; the disclosure's accessibility
announcement under VoiceOver and TalkBack; the field's `autoComplete` / `autoCorrect` / `spellCheck` taking effect. Nothing here has run on a device.

## Docs to touch at the build

`docs/PRODUCT.md` (the Plan an outing entry), `.claude/rules/outing.md` (the rules: a set holds settings only; the card draws from the
read; neither names a theme), a decision record (the next number, probably 0277, written when the owner approves this plan), the
spec's record section, and `docs/STATUS.md` through `npm run records`. No VISION.md edit: nothing here changes a rule.

## The steward's findings (Nov 28, on `c2695de1`), triaged

Each claim about the code was checked before it was accepted. "Accepted" says where it went; the spec was revised, and no criterion that
had a test was renumbered (none has yet): new ones are OPT29-OPT33.

| Finding | Triage |
|---|---|
| S1 [breach unless the owner overrules] the card is the kinds-only account of what waits that 0230 took off Explore's card; `placeCandidates` marks unfound attractions; the Places layer and "What I'm into" | **Put to the owner (Open 1), with the spec written to the gate's reading and the steward's as a replacement criterion in OPT19.** Verified: `placeCandidates` does mark `unfound` and does honour `settings.hidden` (OPT28, accepted), and the outing code never reads the Places layer (Open 2). Not accepted as a breach outright: 0230's text removes the "Waiting to be found" places and their kinds-only line, and says "the card says only the kinds"; Explore's kind rows (presence by kind) stay; and the chapter lines already name the kinds of unfound stops (OJ23, OJ25). Taking the steward's fix would also blank the card for any town you have not been in (nothing there is found), which defeats the owner's "what it offers". The disagreement is the owner's to rule, so the Vision block states both readings |
| S2 [drift] OPT18/OPT20 "does not repeat the chapter's line" is untestable | **Accepted into OPT20 and OPT18:** the set is stated (every vocabulary kind the read matches, on or off, including those the chapter's line names); the repetition test is dropped; the Vision block says the card is the town's presence and not a "what else to switch on" list |
| S3 [drift] "What's here" claims completeness over a bounded read; a chevron appearing as reads finish | **Accepted:** the label is "What the map shows here" and no line claims no other kind (OPT18, OPT17's spoken name, OPT27). **The chevron half is rejected in its premise and kept as a test (OPT21):** checked in `useJourney`, a chapter exists only from a finished read (`ready` -> `answer`), so every town in an opened journey has a card and a read finishing adds chapters but never turns an existing row into a control |
| S4 [drift] a retired chip id acts silently; a `vocab` stamp | **Partly accepted:** applying a set that dropped any chip says one plain line (OPT10, replacing "no line"). **The stamp is rejected:** it would be computed from the same ids, so it detects nothing a missing id does not, and "apply nothing on a differing stamp" would block sets whose ids all survive. The case it worries about (same ids, new meaning under SHF8) is the facets slice's to map; recorded as a handoff above and in the spec's Deferred |
| S5 [drift] an unreadable value destroys typed names; a newer `v`; a value over 20; restore replace or merge; no `BACKUP_VERSION` bump | **Accepted into OPT5 (a bad row is skipped alone), OPT29 (a newer `v` is neither read as none nor overwritten) and OPT6 (an over-full value keeps every set, refuses new saves).** **Rejected: the version bump and frozen sample.** Checked in `backup/core.ts` and `shell.ts`: the meta file carries each key's stored string, `BACKUP_VERSION` is 1 after many keys were added, and BK4's bump is for a change to the file's format. **Restore replace or merge:** the restore is not built (decision 0241's second slice) and 0241 says it adds what is missing and never overwrites, so no criterion can be tested here; recorded as a handoff and put to the owner (Open 4, recommended merge by name) |
| S6 [drift] applying silently rewrites the remembered `outing_chains`; replace or union | **Accepted, option (a):** applying sets the chains for this look only and writes no meta key (OPT8), by a look-only override in `useJourney`; verified that `setChains` persists and `load()` reads it. Applying leaves exactly the set's known chips on and every other off (OPT8). Put to the owner as Open 3 |
| S7 [drift] the app edits the owner's name | **Accepted into OPT3, OPT4, OPT7:** stored as typed with only the ends trimmed; the field stops at 40 code points rather than cutting after; autoComplete off, autoCorrect false, spellCheck false; "keeping its place" dropped; ties deterministic; no pinned, last-used or recent position. **One part rejected:** "a replace keeps the first spelling": the spelling the owner has just typed is what they meant, and discarding it would be editing their words; Undo restores the earlier name (OPT4, OPT12). "opshop" and "op shop" sorting apart is accepted as is: matching ignores spacing, ordering does not need to |
| S8 [drift] the bound becomes a library to tidy | **Accepted into OPT6:** Save is not shown at the bound, one line says so with no number and never in a heading; a refusal keeps the typed name; removing never needs a save first |
| S9 [drift] the theme grep checks files that are opaque by construction | **Accepted into OPT13:** the grep covers `SavedSettings.tsx`, `townKinds.ts` and this slice's lines of `words.ts` as well; the theme-word list lives in the test only; the block rendered with no sets has empty placeholder, title and accessibility label. `useJourney.ts` may import `CHIPS` and must hold no literal chip id |
| S10 [drift] the Undo's life is unspecified | **Accepted into OPT12 and OPT15:** the line, Undo and Dismiss clear when the sheet closes, when a journey is opened and on a relaunch; an Undo that would exceed the bound or collide with a name is not offered; it restores the earlier name and settings; no Undo after a failed write; one Undo at a time covers a replace followed by a removal |
| S11 [silent] apply with no position or all chips unknown; other states | **Accepted:** OPT30 (apply with nothing to plan from), OPT31 (a 40-character name wraps at 320 px), OPT32 (spoken names, a set named "Remove"), OPT3 (spaces only). No set and one set are OPT1 and OPT7 |
| S12 [silent] `journey-pick` may add picked towns | **Accepted as OPT33** and as a handoff above |
| S13 [tone/accessibility] the disclosure's accessible name differs from the visible one | **Accepted into OPT17 and OPT32:** the accessible name starts with the visible town name; the card's text carries no digit and no quantity word (OPT27) |
| S14 [silent] no precedent for named saved filters; check:vision on the new strings | **Accepted:** the spec's "How adjacent apps do it" now says there is none among the apps checked and that the one entry is a counter-example; `npm run check:vision` is clean |
