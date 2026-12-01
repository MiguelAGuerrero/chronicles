# Reminders from anywhere: the plan

For `specs/reminders-anywhere/spec.md` (RA1-RA26), the gate's verdict aligned if reshaped. The owner reviews this before any
code. Nothing here is built, and no test is written. Revised Nov 28 for the steward's findings (below).

## For the owner: the calls the criteria assume

Each has a recommended answer; the spec is written to it (its "Open for the owner" has the reasons).

1. **Where it lives.** Memories' contents, as **Reminders**, between Reactions and Hidden. Not a map layer, not Explore, not
   Navigate.
2. **The order.** Oldest first by when each moment was kept; the order cannot depend on when it was flagged (a reminder
   records no such date), nor on distance or fired state.
3. **What reaching offers.** "When I get there" only (the place kept as Navigate's destination, nothing started), not while a
   walk is open.
4. **Replace or refuse a saved destination** (S5): replace as Explore's does, and say so in the menu before the tap.
5. **The row's name** (S6): keep "Reminders" (the app's own word for the thing); the empty line only states.
6. **The unread-place destination name** (S3): "Your reminder" (the owner, Dec 1; it was "Your flagged moment").
7. **Show on the map** (RA27, not yet a criterion): recommended yes, one moment at a time, never "all flagged".
8. **A viewer fix** (S4): **superseded by spec RA24.** The owner approved it on condition the bell's keying was checked first; it was checked, the viewer, the bell and the firing check all key a reminder by the moment's own id and a stack join refuses an entry with a reminder, so no viewer fix was made.
9. **Quiet by default**: named under Controls below.

## The look (the brief, if the owner wants a drawing)

Draw one thing only, at 390 and 320 px, with the app's tokens and the real words: Memories' contents with the new row
between Reactions and Hidden; the list with three rows (a photo, a note, a voice memo, each with its dateline); the empty
line ("No moment has a reminder."); the failed read with Retry; the viewer's menu with "When I get there", and with
"When I get there: replaces the place you saved". Nothing else changes. The spec's Mock-up section says `Not needed` and
why; it is the builder's call and the owner can replace it.

## Data

- **New truth:** none. **New cache:** none. **Meta key:** none. **Migration:** none (SQLite and IndexedDB stay as they are).
- **Reads:** `db.listRecalls()` (via `readRecalls`, as the bell reads reminders), whole, each time the list is put in front of
  the walker (RA22), newest read wins. The moments come from the resurface state (the same `MomentView`s Hidden resolves its
  ids from, already kept in step with deletes and Undo, RM19), so the list reads no moment from the db itself. When I get
  there's menu reads `loadPendingDest` once as the menu opens, to say it replaces a saved destination (RA25).
- **A reminder can sit on a piece's id** (`sqliteStore.referencesTo`: "every piece of the moment counts"), while the viewer
  looks a reminder up by the moment's id (`recalls.has(current.id)`; `facedAt` keeps the moment's id on every piece). So a
  pure function maps a piece id to its moment (`MomentView.capture.pieces`) and returns the piece that carries it (RA24).
  **First step of the build:** confirm the resurface state holds every kept moment, not only the page's latest, and read how
  `useReminded` and `pinReminded` key a reminder, to see whether a stack merged after a reminder was set strands it on a piece
  id today (the same inconsistency would then be the bell's too, and goes to the owner). If the state does not hold every
  moment, the one new read is `getMomentsByIds`, which exists (`db/types.ts:82`), after a piece-to-moment lookup; a new Db
  method would be needed only if neither serves, and that goes to the owner first (the contract, both stores, the fake).
- Truth vs cache: the reminders are truth and are never written here; the list is derived each time (RA15).

## Files

New
- `src/lib/reminders/lens.ts` (`@layer core`): `reminderMoments(recalls, moments, hidden, now)`: live reminders only
  (`liveRecalls`, RB3), piece to moment, one row per moment with the piece that carries the reminder (the earliest by position
  where several do), oldest first by `t` then id (RA3, RA4, RA24); `landing(rows, leftId)`: the row beside one that left
  (RA11). Takes no location and no clock but `now`. The only code that gathers moments by reminder (RA17).
- `src/lib/reminders/lines.ts` (`@layer core`): every sentence and label the screen and the contents row write: the hint, the
  empty line "No moment has a reminder.", the failed line, Retry's name, the destination's names ("Your reminder"), the
  menu's "When I get there" and "When I get there: replaces the place you saved" (RA7, RA8, RA10, RA12, RA21, RA25). No digit.
- `src/lib/reminders/shell.ts` (`@layer shell`): `createReminders(ports)`: `read()` returns the live reminders or rejects; a
  read a newer one overtook writes nothing (RA10, RA15); `savedDestination()` reads `loadPendingDest` for RA25;
  `index.ts` the app instance. It touches only `db.listRecalls` and the meta read.
- `src/components/reminders/RemindersScreen.tsx`: Back (chevron and "Journal", as `LensScreen`), the title "Reminders",
  the rows as `MomentCard`s, the empty and failed lines; no list role and no label with a number (RA20). A thin screen, not a
  generalized `LensScreen`: that one takes a `ReactionInfo` (a glyph and a lens name), and bending it to take a reminder would
  put reminders in the reactions code (RX30 keeps the two apart).
- `.claude/rules/reminders.md` and a `reminders` row in `scripts/features.js` when the code lands (a feature owns its
  folder, tests, journey and rule): `src/lib/reminders/**`, `src/components/reminders/**`, journey `reminders`, spec
  `reminders-anywhere`. Until then the spec is listed under `notify`.

Edited
- `src/components/chronicle/MemoriesMenu.tsx`: the row `menu-reminders` and `onReminders`, between `menu-reactions` and
  `menu-hidden`, in the same item style; its hint from `lines.ts`.
- `src/components/chronicle/MemoriesScreen.tsx`: the sub-screen's state (`remindersOpen`, the rows as read, `remindAt`), the
  read when it opens, on Retry and on Back from the viewer (never while it is in front, RA22); a `CaptureViewer` for the
  list, given the snapshot taken when the row was opened (its order and set do not change under the viewer, RA11), opened at
  the carrying piece (RA24); on Back the row beside a vanished one (RA11); the Contents leaving while it is up (as
  Reactions, reactions audit 4); and `useStartWalk().later` for When I get there, offered for a moment with a fix and no walk
  open (the signal the journal already uses for an open walk).
- `src/components/CaptureView.tsx`: additive props only: `goLabel` (the menu line's words), `goNote` (a second muted line), `onMenu` (told when the menu opens) and `status` (a polite ink pill under the top bar, the save failure's own style). **Superseded:** the reminder lookups (`recalls.has(current.id)`) were not edited (spec RA24); the earlier plan said they would be.
- `docs/PRODUCT.md`, `docs/ARCHITECTURE.md` (the new folder), `docs/STATUS.md` and `docs/NATIVE_UNVERIFIED.md` (the last two
  through `npm run records`), at the end of the build.

## Tests, per criterion

New feature folder `src/lib/__tests__/reminders/`, each test named by its id and written first as a todo
(`check:test-first`).

| Criterion | Test |
|---|---|
| RA1, RA2 | journey `reminders`: the row sits between Reactions and Hidden with no badge in either state; the list has a title, a Back that returns to the journal (Back, Escape), no map, filter or grouping |
| RA3 | `lens.test.ts`: live only; a past-until reminder out; a moment once however many pieces carry one; a moment in Undo out and back with Undo; Not this one still in |
| RA4 | `lens.test.ts`: oldest first by `t`, ties by id; the function takes no location; a moment kept years ago and flagged today is first; the same list whatever the reminders' frequency, `until`, `last_fired_at` or `fired_count` |
| RA5 | `lens.test.ts`: each row is the moment's own view, unchanged; journey: a card shows its context line and an unread place makes no claim |
| RA6, RA7 | `lines.test.ts`: no digit, no count word, no history word in any line; journey: the list's text holds no digit beyond the cards' dates |
| RA8 | `lines.test.ts`: the empty line verbatim, no imperative and none of "flag", "set", "add", "tap", "remind me"; journey: an empty profile shows that line and nothing else, the contents row still there |
| RA9 | journey: one and several seeded reminders give the same title and the same rows |
| RA10 | `shell.test.ts` over `fakePorts()`: a rejected read says so and never an empty list; Retry reads again; the newest read wins; a stale read writes nothing |
| RA11 | `lens.test.ts`: `landing` gives the next row, the previous when it was last, none when it was the only one; journey: open a row, step with no position, stop the reminder in the viewer, Back: the row is gone, the neighbour is where the walker lands, nothing is said; a deleted moment and its Undo |
| RA12 | journey: a moment's menu says "When I get there"; it opens Navigate ready with the place named (or "Your reminder") and no walk started; `shell.test.ts`: it writes only the saved destination |
| RA13 | `shell.test.ts`: opening the list, the viewer and choosing When I get there touch neither the location task nor the notifier and write only the destination; journey: no walk is started and no prompt appears at the place |
| RA14 | journey: with a walk open the control is absent and the rest is the same; a moment with an unread place name is listed with no claim and still offers When I get there |
| RA15 | `shell.test.ts`: nothing written, no meta key, no store; the meta keys test is unchanged |
| RA16 | the existing `recall` and `notify` unit tests stay green unchanged; `readers.test.ts`: no change to `RECALL_RULES`, `dueRecalls`, `afterFire`; the journey `notifications` is not rerun (nothing it covers changes) |
| RA17 | `readers.test.ts`: the files that may mention the reminders list are listed, and none of the slip, resurfaced card, Lately, threads, replay, day or map code is among them |
| RA18 | journey: the list has no control but Back, the rows and their "…" menus; the viewer's change-or-stop is the only writer |
| RA19 | `npm run check:vision` (no new host, dependency or send) |
| RA20 | journey at 390 and 320 px: nothing cut, targets of 44 px or more, a name on Back and each row, the capture row where Threads, Reactions and Hidden keep it; a text assertion that no accessibility label or role on the page, a row or the contents row holds a number or a list role |
| RA21 | `lines.test.ts`: no to-do, remainder or urging word in any line or label (the list in RA21); the title is the noun |
| RA22 | journey: stop a reminder from another route with the list up and nothing changes until it is next shown; a row gone leaves with no toast or line; `lines.test.ts`: no "cleared", "done", "removed" line exists |
| RA23 | `lines.test.ts`: no "next", "up next", "first" label; journey: no row is marked |
| RA24 | `lens.test.ts`: a stack whose reminder is on its later piece is listed once and carries that piece; journey: that row opens on that piece and its info line and menu say the reminder is set; the existing viewer reminder checks stay green |
| RA25 | `shell.test.ts`: with a destination saved the menu line says it replaces it, with none it adds nothing; the write replaces the slot as Explore's does |
| RA26 | journey: the list opens at its top every time, also after scrolling and reopening; Back from the viewer lands on the viewed row |

## Testing's size (decision 0223)

**Flow**: a new sub-screen of Memories and a saved destination written from it, over an existing viewer that is also edited.
`npm test` runs. Journeys: the new `reminders`, alone until green and its pictures read, then once with `reactions` (which
shares `MemoriesScreen`'s viewer wiring and the contents). A grep for `menu-reactions`, `memories-menu`, `menu-hidden` and
`menu-threads` finds `backup`, `journal`, `reactions` and `resurface`, and the change only adds a row, so none of the others
names a removed or renamed id. `viewer-go` is named by `edit` and `walk`: `goLabel` and `goNote` are additive, but the
reminder lookups in `CaptureView` (RA24) are read by the viewer everywhere, so `walk` runs once as well (its reminder card
and "Remind me here" step). About 2 to 3 minutes for each of the three (`walk` is 2 to 5 in the table); the full flow only if
the owner asks.

## Cost (`.claude/rules/performance.md`)

- **Reads:** one `getAll` of the `recall` store (tens of rows) each time the list is put in front of the walker (from the
  contents, Retry, Back from the viewer), never per frame, per fix or on a tab's focus; one meta read as the viewer's menu
  opens. The moments are the resurface state's, which Chronicle already holds ("Chronicle and the gallery reading every
  moment" is a recorded trade-off in `docs/DEFERRED.md`); this list adds no read of them.
- **Work:** one pass to index pieces to moments (n = a few thousand pieces) and one sort of the rows (n = tens): O(n), with a
  unit test at 5,000 moments under a second, as RM24 does. Nothing runs between showings: no live update (RA22). **Writes:**
  none, except When I get there's one saved destination.
- Harness: the unit test; device only for the viewer's feel on a phone.

## Against precedent (decision 0193)

- **Apple Reminders** (unverified): its list carries completion ticks and due dates, and a reminder that fires or is ticked
  leaves it. We depart: a tick is completion, a due date is overdue and a draining list is a to-do queue (VISION, Never:
  "Scores, streaks, completion"; "Nagging"; 0230), so the list has none of them and a row that goes goes quietly
  (RA6, RA18, RA22).
- **Google Maps** (unverified): lists show how many places they hold and are for sharing; "Want to go" is a bucket list. We
  depart: no count (RA7), nothing shared, and no list of "what is left" (0230).
- **Day One** (verified): its map view puts entries on pins. We offer no map in the list (RA2), as the Reactions lens does
  (RX24), because the bells already show on every map (RB6); the owner may want "Show on the map" (Open 7), one moment at a
  time.
- No departure rests on the person on the move: the list is opened in Memories, not on a walk.

## Controls: goal, matrix row, where the owner will look first

Matrix rows are in `docs/research/ui-references.md`, section 2. Every one is an existing control.

| Goal (how often, when) | Control | Matrix row | Where first, and what they see |
|---|---|---|---|
| See the flagged moments (occasional, in Memories) | The contents row **Reminders** | 11, navigate to a related item: a row that pushes with the standard Back | Memories' contents, top right of the journal, between Reactions and Hidden: the word and one muted hint line, as its peers |
| Come back out (occasional) | Back, a chevron with the word "Journal" | 23, dismiss or go back | Top left of the list, where `LensScreen` has it |
| Open a flagged moment (occasional) | The row, a `MomentCard` | 11 | The card, as in Reactions' lens |
| A rare action on a row (occasional) | The card's "…" menu | 3, rare secondary action in More | On the card, as everywhere |
| Change or stop a reminder (rare) | The viewer's "Reminder set: change or stop" | 3 | In the viewer's More, as today |
| Reach the place later (occasional) | **When I get there**, in the viewer's More, with "replaces the place you saved" when one is | 3 | In the viewer's More beside Remind me here; the place is kept and Navigate opens ready |
| Learn the list is empty or failed (rare) | An inline muted line ("No moment has a reminder."); for a failure, Retry beside it | 19 (status needing no action) and 21 (a failure the person should know about) | Under the title, where the rows would be |

**Defaults that make a control quieter** (decision 0167, "Found before quiet"; the owner may overrule each):
1. No badge or dot on the contents row, so nothing says a reminder is set. Overrule by: a plain dot, which is a badge and a
   nag, so not recommended.
2. A row says nothing of its reminder (RA6); the viewer's menu does.
3. "When I get there" sits behind the viewer's More, not as a visible button on the row or in the toolbar. Overrule by: a
   labelled button in the viewer's toolbar (matrix row 1) if the owner finds themselves wanting it often.
4. The empty state is one muted line with no action (RA8).
5. A row that goes goes with nothing said (RA22). Overrule by: a toast, which is the "cleared" line the steward refuses.

## Deferred, and why

Recorded with `npm run records` at the end of the build: firing outside a walk (stands; needs background location);
distance on a row and an order by distance (would read a location); paging a very long list (the lens does not page; the
steward accepted this); a reminder offered from a reaction (its own gated slice, Reactions' deferral); showing a reminder's
settings on a row; a live-updating list (RA22 forbids it).

## Native paths that will not run on a device

None of this slice's views is native code, and none has run on a phone. The native paths touched: Navigate's saved
destination from When I get there (`saveForLater`, then `showWalk()`); the viewer's menu in a Modal on iOS (the list is a
screen, not a sheet, so the viewer is not opened over another Modal); and what VoiceOver and TalkBack announce for the page,
which sets no list role and no count (RA20) so any "N items" would be the platform's own. Each goes into
`docs/NATIVE_UNVERIFIED.md` as `**Do:** … **Expect:** …` (RA11, RA12, RA20), through `npm run records` at the end.

## The steward's findings (Nov 28), triaged

The `steward` subagent ran on commit `086de344`: no breach, four drifts (S1, S2, S5, S6), four silent (S3, S4, S7, S8). They
are data, weighed one by one. An earlier by-hand pass in this file (written before the subagent ran) is replaced by this
section; what it found, the list reading as a to-do, the ban on to-do words, the saved destination standing for days and the
unverified precedent, is carried below (S1, RA21, RA12, the spec's precedent lines).

| Finding | Triage |
|---|---|
| **S1 drift**: a row that vanishes when you pass the place, press Stop or an end date arrives makes the list a draining to-do queue (0230, "completion") | **accepted**: RA22 (a row that leaves leaves with no transition, toast, "cleared" line, count or change elsewhere; the list is read when put in front of the walker and never while it is in front; a delete from a row's "…" is the deletion's own, as everywhere) and RA23 (never worded, sorted or marked as what remains). RA21's word test gains "back to", "still", "remain", "yet", "next". A reminder passing the place changes nothing here at all: it fires only on a walk, and the list is not re-read until shown |
| **S2 drift**: the order is by the moment's `t`, not when flagged, so "the stalest moment" was a misdescription | **accepted**: the spec's Open 2 is rewritten (and the plan's call 2): the order is when the moment was kept, and a reminder records no flag date at all (`Recall` has `capture_id`, `frequency`, `until`, `last_fired_at`, `fired_count`, `last_walk_id`), so it cannot order the list. Oldest first stays. RA4 and the plan's test add: a moment kept years ago and flagged today is first, and the order is identical whatever the reminders' fields |
| **S3 silent**: "a moment with no place" is unreachable (Remind me here and `viewer-go` both need `current.lat != null`, `CaptureView.tsx` 1046 and 1061, confirmed) | **accepted**: RA14 reworded: the reachable case is an unread or failed place *name* (MC17), which is listed with no claim and still offers When I get there from its fix; a moment with no fix is expected not to exist and, if a data edit leaves one, is listed with no When I get there. Open 6 (no place) is dropped as moot and replaced by the destination's fallback name: "Your flagged moment" (the resting bar reads "To Your flagged moment · 120 m away", beside "To Your spot"), the owner's copy call (Open 6) |
| **S4 silent**: a multi-piece moment lists once but the viewer opens on piece 0, so a reminder on piece 2 reads "Remind me here" (not set) in the menu while the info line says "Reminder set" | **accepted in aim, changed in method**: RA24 (the list and the viewer agree; a row opens at the piece carrying the reminder, the earliest by position). Opening the piece alone is not enough: the viewer looks a reminder up by `current.id`, which `facedAt` keeps as the moment's id on every piece, so the menu and the info line (`CaptureView.tsx` 771, 1057) would still miss a piece-keyed reminder. The build therefore also makes those lookups consult the shown piece (Open 8; the bell may share the inconsistency, a first-step check) |
| **S5 drift**: RA13's "read no location" is false once Navigate opens (NR8's resting bar reads its own fix), and `saveForLater` writes the one slot unconditionally, so a saved destination is silently replaced | **accepted**: RA13 is scoped to opening the list, opening a moment and choosing When I get there; Navigate behaves as always (its own foreground fix, NR8) with no read, watch or task added here. RA25: a saved destination is replaced exactly as Explore's does, and the menu says so in words before the tap. **Refuse or replace is the owner's call** (Open 4); recommended replace, for one behaviour in both places |
| **S6 drift**: "Reminders" is Apple's to-do word; the empty line names the action, which RA8 forbids elsewhere as a prompt | **accepted in part**: the empty line is now only a statement, "No moment has a reminder." (RA8, with a test for no imperative and none of "flag", "set", "add", "tap", "remind me"). **The row's name stays "Reminders"** as the recommendation (Open 5): the app already calls the thing a reminder everywhere (the viewer's "Reminder set", the bell, Settings' "Remind me here" and "Pause reminder"), so another name is a second vocabulary; the alternatives "Remind me here" and "Flagged" go to the owner. The Reactions lens's empty line ("When you react to a moment, it gathers here.") is the same kind of sentence and is not changed here |
| **S7 silent**: a list role makes VoiceOver and TalkBack say "list, N items", a count the screen did not write; the Reactions lens has the same exposure | **accepted for this screen, not for Reactions**: RA20 sets no list role and bars any label or role carrying a number (a text assertion); the platform's own announcement is a NATIVE_UNVERIFIED item. The Reactions claim does not hold in the code: `LensScreen` sets no list role (only `ThreadsRail`, which names itself a list for RM25, and `MediaScreen` do), so no owner decision is needed on it (Open 9) |
| **S8 silent**: Stop inside the viewer contradicts RA11, the stepping set changes mid-view | **accepted**: RA11 rewritten: the viewer steps through the order and set the list had when the row was opened; on Back the list is read again, the stopped moment's row is gone and the walker lands on its neighbour (the previous if it was last), nothing said (RA22). RA26 keeps the list opening at its top otherwise |
| Note (a): "Show on the map" must frame exactly one moment, never "all flagged" | **accepted**: written into Open 7 and its RA27 |
| Note (b): the Google and Apple lines go in `docs/research/adjacent-apps.md`, marked unverified | **already done** (commit `086de344`), both marked **Unverified** with the summary-only source stated |
| Note (c): the list never scrolls to a remembered position or "latest" | **accepted**: RA26 |
| Note (d): no paging is acceptable | **accepted**: stays Deferred |
| Exceptions: no `vision-ok:` and no `scripts/vision.allow.json` entry is added or needed | none to review |

## The review round (Dec 1): the steward, the ux-reviewer, the auditor on 209fe826

Each claim was checked against the code before it was acted on. Tests are named `reminders audit N` (behaviour) or
`reminders ui N` (a screen), written first and committed as todos (`ac107d87`), then fixed (`0a630b43`).

| Finding | Decision | Test |
|---|---|---|
| steward S1, ux 1: a placed moment's row reads "No place kept" | **accepted**: RA5b; `placedContext` strips it for a moment with a fix, said as shown | `reminders ui 1 (RA5b)`, unit and journey |
| auditor 1: When I get there can fail silently | **accepted**: the shell's `keepPlace` returns whether the write answered; the viewer stays up and says "Couldn’t keep the place." in its info line; the viewer no longer resets to its first moment on this path | `reminders audit 1`, shell test |
| auditor 2: the guard and the label are not tested | **accepted**: `walkAllowsLater` and `laterTarget` in core; mutation of the walk guard shown red; journey step with a seeded open walk (minimized) | `reminders audit 2`, unit and journey |
| auditor 3: RA11/RA22 cannot fail | **accepted**: the journey checks the list behind the viewer after Stop, and steps to the neighbour; a syntax-tree scan that no read of the reminders sits in an effect or a subscription, shown red on a snippet and on a mutation of `MemoriesScreen` | `reminders audit 3` (journey), `audit 3b` (scan) |
| steward S3: the open list persists when leaving Memories | **accepted**: put away on blur (`useFocusEffect` cleanup); a journey step through another tab | `reminders audit 5` |
| ux 2, auditor 8: the saved-destination state | **accepted**: two lines in one item ("When I get there", muted "Replaces the place you saved"), read when the menu opens, nothing said when the read fails; pictures at 390 and 320 | `reminders ui 2`, journey |
| steward S6: a row's menu | **accepted**: Open and Show on the map only (RA18b); `MemoryMenu` offers Show less and Not this one only when given them. The Reactions lens offers the fuller menu, as every list does; it is unchanged | `reminders ui 3`, scan and journey |
| steward S2: landing | **accepted**: RA23b, landing marks nothing | `reminders ui 4` (RA23b), scan and journey |
| auditor 5: two hollow tests | **accepted**: the label scan reads the screen's own syntax tree and the contents row, shown red on a snippet; the RA16 test now runs `dueRecalls` and `afterFire` | `reminders audit 6` |
| auditor 4: Escape and hardware Back | **accepted as an amendment**: RA2 now says only that Back returns to the journal; the Reactions lens has neither either; deferred for both, with the Android `backBehavior: 'initialRoute'` fact | no code |
| steward S4, auditor 9: the plan's call 8 and the CaptureView entry are stale | **accepted**: marked superseded above | none (docs) |
| auditor 6: RA24 inside RA22's window | **accepted**: RA24 holds "as of the read" | none (spec wording) |
| ux 8: When I get there only from this list | **accepted**: RA12 says why | none (spec wording) |
| steward S7: the native item's "no location prompt" | **accepted**: the item is noted (Navigate may ask as it always does), and items are added for Show on the map from a row, the viewer's stepping and hardware Back | records |
| steward S5: a decision record | **accepted**: 0278, "A list is asked for, never a to-do" | none |
| auditor 7 (landing edge cases, `remindIds` not cleared on close) | **deferred**, `[loop]` low, with its test name | `reminders audit 7` (named, not built) |
| ux 4 (the dateline breaks mid-clause at 320 in the shared card) | **deferred**, `[loop]` low | none |
| ux 9 (the viewer's bottom line wraps) | **deferred**, `[loop]` low: seen at 390 and 320, two lines beside the arrows, nothing cut | none |
| auditor 9 (`sqliteStore.referencesTo` says "on a piece's id") | **deferred**, `[loop]` low: a one-line comment correction for a later run | none |
| ux 5 (the empty line gives no orientation) | **rejected**: RA8 deliberately refuses an instruction; the owner's call | none |
| ux 7 (oldest first primes a to-do reading) | **rejected**: the owner chose it; watch on a phone | none |
| ux 3 (a card names the first piece, the viewer opens another) | **rejected**: the viewer was not changed, so a row opens it as everywhere and the reminder shows on every piece (RA24) | none |
| ux 6 (the destination's name) | **put to the owner, answered Dec 1**: "Your reminder" | the journey, unit and lines tests |

## The ux re-check (Dec 1) of the pictures after the review round

| Finding | Decision | Test |
|---|---|---|
| ux 1 [major]: the failed When I get there is not pictured and its line sits small and muted far from the control | **accepted**: the failure is drawn as its own polite ink pill under the top bar (the same pill a save's failure uses), not a clause of the info line, so it is white on ink, near the tapped control and never crowded; pictured at 390 and 320 on a stack piece | `reminders ui 5 (RA12)`, scan and journey (a meta write failed on cue) |
| ux 4: no picture of a moment with no fix or with a read place | **accepted**: the journey seeds one of each and checks the text and the spoken label; pictured at 390 and 320 | `reminders ui 6 (RA5b)`, journey |
| ux 2 (the viewer's line is four lines and mixes AM and am) | **deferred**, `[loop]` low: existing viewer chrome; one time formatter, "Added later" on its own line | `reminders ui 7` named |
| ux 3 (Show on the map lands on the empty-map panel) | **deferred**, `[loop]` low: the shared Chronicle map's panel, not this slice's | `reminders ui 8` named |
| ux 6 (two near-identical arrow pairs) | **deferred**, `[loop]` low: existing chrome | `reminders ui 9` named |
| ux 5 (list Open the moment before Show on the map in the row sheet) | **rejected**: opinion; the row sheet keeps the Reactions lens's order for parity | none |
