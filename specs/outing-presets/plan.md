# Outing presets and the town card: the plan

For `specs/outing-presets/spec.md` (OPT1-OPT27): the gate's verdicts are aligned (saved settings) and aligned if reshaped (the town card).
The owner reviews this before any code. Nothing here is built, no test is written, and the steward has not been run on it (a fork
cannot spawn one): its findings are to be triaged below before the owner reads.

## For the owner: the calls the criteria assume

Each has a recommended answer; the spec is written to it (its "Open for the owner" has the reasons).

1. **The town card is an in-place disclosure drawn from the page's own read**, not Explore's area card. The code does not allow the
   latter cleanly: `AtlasCard` takes an `AtlasArea` row (the atlas lists towns only to about 12 km), says "some", "plenty" and "lots"
   (OJ21 bans quantity words on this page), lists finds and storefront streets, and its Walk to starts a walk beside the journey's own
   Start.
2. **A name already taken replaces the set, with Undo** (OPT4).
3. **Applying a set has no Undo** (OPT8): the chips are visible and flip back as easily; nothing saved is lost.
4. **A kind on the card does not switch its chip on** (deferred): a change of chips calls `fresh()`, which closes the card and returns the
   row to its first journey; it belongs with `journey-pick`'s flow.
5. **A bound of 20 sets** (OPT6).
6. **The block sits in the settings view under "Include chains"**, not while a journey is opened.
7. **Mock-up: not needed** (decision 0259; the builder's call).

## The look (the brief, if the owner wants a drawing)

At 390 and 320 px, with the app's tokens and the real words, draw: the settings view with no saved sets (the "Save these settings"
button under "Include chains"); the field open (label, empty, Save, Cancel; the empty-name line); three saved sets in alphabetical order
with their Remove; the "Replaced <name>." and "Removed <name>." lines with Undo and Dismiss; an opened journey with one town's card open
and one closed. Nothing else changes.

## Data

- **No table, no migration, no new `Db` method.** One meta key, `outing_presets`, in `META` (`owner: 'outing'`, a `json` codec validated by
  `isPresets`), classed `backup` in `backup/core.ts` (`META_KEYS`; a test already fails on an unclassified key). Value:
  `{ v: 1, sets: [{ id, name, chips: string[], reach: 0 | 1 | 2 | 3, chains: boolean }] }`. A set holds only what it holds: an applied set
  changes those settings and no others, so a setting added later is added to the record and an older set leaves it alone (OPT2).
- The shell reads and writes with `p.db.getMeta` / `p.db.setMeta` directly, as `outing/prefs.ts` does, because FC8's scan reads those calls.
- **Truth vs cache:** the sets are the owner's choices (like `outing_chains`), recomputed from nothing, never patched by a tile build. No
  `SNAP_RULES`, `STREET_CODE` or `LANDING_CODE` bump.
- The card keeps nothing and writes nothing.
- **`outing_chains` is persisted today**, so applying a set that turns chains on or off changes the remembered switch too, exactly as
  tapping it would (OPT8). Said here so the owner is not surprised.

## Files

New:

| File | Layer | Holds |
|---|---|---|
| `src/lib/outing/presets.ts` | core | `MAX_SETS` (20), `NAME_MAX` (40), `cleanName`, `sameName`, `sorted` (case-insensitive by name), `saveSet` (adds, or replaces on a same name), `removeSet`, `restoreSet`, `settingsOf(set, { known, named })` (what applying changes: the known chips, the chains, the reach only when `named` is false), `isPresets`, `parsePresets` (unreadable is none). A chip is an opaque string: no word of a kind, shop or theme (OPT13) |
| `src/lib/outing/presetsStore.ts` | shell | `createOutingPresets(ports)`: a `Store` of `{ sets, said, undo, failed }`; `load()`, `save(name, settings)`, `remove(id)`, `undo()`, `dismiss()`. The store changes first so the page redraws at once, then the write; a failed write sets `failed` and says one line (OPT15) |
| `src/lib/outing/townKinds.ts` | core | `townKinds(cands, wants)`: the wants at least one candidate matches (`matches`), in the wants' own order, which the caller passes alphabetical (`CHIPS`). Holds no word of a kind (OPT18, OPT19) |
| `src/components/outing/SavedSettings.tsx` | view | the block: the button, the inline field, the rows, the Replaced / Removed / Couldn't-keep line with Undo and Dismiss. A new component on purpose: `OutingPage.tsx` is 486 lines and `journey-pick` edits it, so the block stays a few lines in the page |

Changed:

| File | Change |
|---|---|
| `src/lib/meta.ts` | the key `outing_presets` |
| `src/lib/backup/core.ts` | `outing_presets: 'backup'` |
| `src/lib/outing/app.ts` | `export const outingPresets = createOutingPresets(ports)` (one line, beside `outingPrefs`) |
| `src/lib/outing/useJourney.ts` | returns `settings` (chip ids, reach step, chains) for saving; `applySet(set)` (one `fresh()`, then the same setters a hand change calls, the reach only with no destination, unknown chips dropped against `CHIPS`); `holds(area)` (the card's kinds from `reads[areaKey(area)]` through `outingService.candidates(session, chains)`, null when there is no read or no kind); a `townKey(area)` for the page's single `open` slot |
| `src/lib/outing/words.ts` | the labels and lines of the block, and the card's label ("What's here"), held to the banned-word grep |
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

## Tests, per criterion

Core and shell in `src/lib/__tests__/outing/` (the `outing` feature's folder): `presets.test.ts`, `presetsStore.test.ts`,
`townKinds.test.ts`. Screens as checks in the existing `journey` journey (`scripts/e2e/journeys/journey.js`), named by id.

| Criterion | Test |
|---|---|
| OPT1 | `presetsStore.test.ts`: a new store and `load()` over an empty meta hold no set and write nothing; journey: the sheet has the one button and no list, heading or line |
| OPT2 | `presets.test.ts`: `settingsOf` returns chips, reach step and chains and nothing about a destination, towns left out, swaps or position; a set missing a field leaves that setting as it is; the reach is a step, so a units change gives the same set |
| OPT3 | `presets.test.ts`: `cleanName` trims, collapses spaces, cuts at 40, rejects empty; journey: the button shows only with a chip on, the field is labelled and empty with no example, an empty Save says so in words and saves nothing, Cancel, Back and Escape save nothing |
| OPT4 | `presets.test.ts`: `saveSet` on a name equal ignoring case and spacing replaces in place and never makes a second; `presetsStore.test.ts`: the line says "Replaced" and Undo restores the earlier settings |
| OPT5 | `presetsStore.test.ts` over `fakePorts()`: sets survive a new store and `load()`; an unreadable stored value is none and the next save works; nothing but `getMeta` / `setMeta` is called; `backup` unit test: the key is classed `backup`; the meta test (FC8): declared and used |
| OPT6 | `presets.test.ts`: the 21st is refused and nothing changes; journey: the line at the bound, with no digit on the page |
| OPT7 | `presets.test.ts`: `sorted` is case-insensitive by name whatever the order saved or applied; journey: rows hold the name and Remove only, no date, count or mark |
| OPT8 | `presets.test.ts`: `settingsOf` for the chips, chains and (unnamed) reach; journey: tapping a set turns its chips on, sets the reach and the switch and the journeys plan again; a changed reach forgets a town left out, as by hand |
| OPT9 | `presets.test.ts`: `settingsOf(set, { named: true })` has no reach; journey: with a place named the reach is untouched and the set keeps it |
| OPT10 | `presets.test.ts`: unknown chip ids are dropped from what applies and kept in the stored set, and a set is never removed for it; journey: a set whose chips are all unknown leaves the page's "pick something" line showing |
| OPT11 | `presetsStore.test.ts`: `load()` applies nothing and the store has no "applied" field; journey: reopen the page with sets saved, the chips and reach are as OJ12 and OJ41 say, and no line says a set is on |
| OPT12 | `presets.test.ts`: `removeSet`, `restoreSet` put it back in name order; `presetsStore.test.ts`: remove writes at once, no timer, Undo and Dismiss stay until used, a second removal replaces the Undo; journey: no confirmation, "Removed <name>." with Undo, restored in place |
| OPT13 | `presets.test.ts`: a grep of `presets.ts` and `presetsStore.ts` for every chip id, label and alias of `CHIPS`, and for the words of a theme, finds none; the lines of `words.ts` for this slice name no kind or example set |
| OPT14, OPT27 | `presets.test.ts` and `townKinds.test.ts`: every label and line passes the page's banned-word grep (the lists in `chips.test.ts` and `journeyWords.test.ts`), holds no digit, and is no to-do or urging |
| OPT15 | `presetsStore.test.ts`: a rejected `setMeta` leaves the change in the store and sets the one line; nothing is retried |
| OPT16, OPT26 | journey at 390 and 320 px with a session recording: the block, its field and an open card sit left of the capture stack and clear of the pinned footer |
| OPT17 | journey: the town name is a button with `aria-expanded`, a tap opens "What's here" under the line, a second closes it, a stop's card or another town's closes it; no route, drawer or Modal appears; "Around here" opens one |
| OPT18, OPT20 | `townKinds.test.ts`: the kinds are those wants a candidate matches, alphabetical by label as passed, each in `chipWord`; none named when none match; the line repeats nothing of the chapter's own and marks no chip as on |
| OPT19 | `townKinds.test.ts`: an unfound, a found, a `seen` and a swapped-away place count the same; no name, distance, pin or "waiting" in the output; chains off leaves chain shops out |
| OPT21 | `townKinds.test.ts`: the function takes the read's candidates and nothing else; journey: opening a card makes no network request (the harness counts) and a town with a failed read has plain text and the page's Retry |
| OPT22 | journey: a change of chips, "Include chains", reach, destination, "Another like this" or Leave out closes the open card |
| OPT23 | journey: "Open in Maps" and "Leave this town out" are on the row, work with the card open and closed, and the destination's town has a card and no Leave out |
| OPT24, OPT25 | journey: no motion beyond `motionTokens` (the reduced-motion run shows none), a card line that wraps at 320 px, the expanded state on the control and the text after the chapter's line in reading order, not a live region |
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
slice replaces the vocabulary.

## Native (unverified on a device), to add to `docs/NATIVE_UNVERIFIED.md` at the build

The name field's keyboard inside the scrolling sheet on iOS and Android, with the capture stack on screen; the disclosure's accessibility
announcement under VoiceOver and TalkBack. Nothing here has run on a device.

## Docs to touch at the build

`docs/PRODUCT.md` (the Plan an outing entry), `.claude/rules/outing.md` (the rules: a set holds settings only; the card draws from the
read; neither names a theme), a decision record (the next number, probably 0277, written when the owner approves this plan), the
spec's record section, and `docs/STATUS.md` through `npm run records`. No VISION.md edit: nothing here changes a rule.

## The steward's findings

Not run (a fork cannot spawn the subagent). To be run by the parent on `spec.md` and this plan, then triaged here before the owner
reads: accept into a criterion, or reject with the reason.
