# Reminders from anywhere: the plan

For `specs/reminders-anywhere/spec.md` (RA1-RA21), the gate's verdict aligned if reshaped. The owner reviews this before any
code. Nothing here is built, and no test is written.

## For the owner: the calls the criteria assume

Each has a recommended answer; the spec is written to it (its "Open for the owner" has the reasons).

1. **Where it lives.** Memories' contents, as **Reminders**, between Reactions and Hidden. Not a map layer, not Explore, not
   Navigate.
2. **The order.** Oldest first by when each moment was kept; never by distance, by when set, or by what fired.
3. **What reaching offers.** "When I get there" only (the place kept as Navigate's destination, nothing started), and not
   while a walk is open.
4. **Quiet by default.** No badge or dot on the contents row, no line about the reminder on a row, and "When I get there"
   behind the viewer's More (named below as defaults the owner can overrule).
5. **Show on the map** (RA22, not yet a criterion): recommended yes, one existing call. Waits on the owner.

## The look (the brief, if the owner wants a drawing)

Draw one thing only, at 390 and 320 px, with the app's tokens and the real words: Memories' contents with the new row
between Reactions and Hidden; the list with three rows (a photo, a note, a voice memo, each with its dateline); the empty
line; the failed read with Retry; the viewer's menu with "When I get there". Nothing else changes. The spec's Mock-up
section says `Not needed` and why; it is the builder's call and the owner can replace it.

## Data

- **New truth:** none. **New cache:** none. **Meta key:** none. **Migration:** none (SQLite and IndexedDB stay as they are).
- **Reads:** `db.listRecalls()` (via `readRecalls`, as the bell reads reminders), whole, once each time the list is shown,
  newest read wins. The moments come from the resurface state (the same `MomentView`s Hidden resolves its ids from, already
  kept in step with deletes and Undo, RM19), so the list reads no moment from the db itself.
- **A reminder is kept on a piece's id** (`sqliteStore.referencesTo`: "every piece of the moment counts"), so a pure function
  maps a piece id to its moment (`MomentView.capture.pieces`). **First step of the build:** confirm the resurface state holds
  every kept moment, not only the page's latest. If it does not, the one new read is `getMomentsByIds`, which exists
  (`db/types.ts:82`), after a piece-to-moment lookup; a new Db method would be needed only if neither serves, and that goes to
  the owner first (the contract, both stores, the fake).
- Truth vs cache: the reminders are truth and are never written here; the list is derived each time (RA15).

## Files

New
- `src/lib/reminders/lens.ts` (`@layer core`): `reminderMoments(recalls, moments, hidden, now)`: live reminders only
  (`liveRecalls`, RB3), piece to moment, one row per moment, oldest first by `t` then id (RA3, RA4). Takes no location and no
  clock but `now`. The only code that gathers moments by reminder (RA17).
- `src/lib/reminders/lines.ts` (`@layer core`): every sentence the screen and the contents row write: the hint, the empty
  line, the failed line, Retry's name, the destination's fallback name (RA7, RA8, RA10, RA12, RA21). No digit.
- `src/lib/reminders/shell.ts` (`@layer shell`): `createReminders(ports)`: `read()` returns the live reminders or rejects; a
  read a newer one overtook writes nothing (RA10, RA15); `index.ts` the app instance. It touches only `db.listRecalls`.
- `src/components/reminders/RemindersScreen.tsx`: Back (chevron and "Journal", as `LensScreen`), the title "Reminders",
  the rows as `MomentCard`s, the empty and failed lines. A thin screen, not a generalized `LensScreen`: that one takes a
  `ReactionInfo` (a glyph and a lens name), and bending it to take a reminder would put reminders in the reactions code
  (RX30 keeps the two apart).
- `.claude/rules/reminders.md` and a `reminders` row in `scripts/features.js` when the code lands (a feature owns its
  folder, tests, journey and rule): `src/lib/reminders/**`, `src/components/reminders/**`, journey `reminders`, spec
  `reminders-anywhere`. Until then the spec is listed under `notify`.

Edited
- `src/components/chronicle/MemoriesMenu.tsx`: the row `menu-reminders` and `onReminders`, between `menu-reactions` and
  `menu-hidden`, in the same item style; its hint from `lines.ts`.
- `src/components/chronicle/MemoriesScreen.tsx`: the sub-screen's state (`remindersOpen`, the rows, `remindAt`), the read when
  it opens and again when shown, a `CaptureViewer` for the list (steps through the list's order, no position; Back returns to
  the list), the Contents leaving while it is up (as Reactions, reactions audit 4), and `useStartWalk().later` for When I
  get there, offered only for a located moment and with no walk open (the signal the journal already uses for an open walk).
- `src/components/CaptureView.tsx`: `onGoHere`'s menu text is `goLabel ?? 'Route here'`, an additive prop, so the walk
  screen is unchanged.
- `docs/PRODUCT.md`, `docs/ARCHITECTURE.md` (the new folder), `docs/STATUS.md` and `docs/NATIVE_UNVERIFIED.md` (the last two
  through `npm run records`), at the end of the build.

## Tests, per criterion

New feature folder `src/lib/__tests__/reminders/`, each test named by its id and written first as a todo
(`check:test-first`).

| Criterion | Test |
|---|---|
| RA1, RA2 | journey `reminders`: the row sits between Reactions and Hidden with no badge in either state; the list has a title, a Back that returns to the journal (Back, Escape), no map, filter or grouping |
| RA3 | `lens.test.ts`: live only; a past-until reminder out; a moment once however many pieces carry one; a moment in Undo out and back with Undo; Not this one still in |
| RA4 | `lens.test.ts`: oldest first by `t`, ties by id; the function takes no location; the same list whatever the reminders' frequency, `last_fired_at` or `fired_count` |
| RA5 | `lens.test.ts`: each row is the moment's own view, unchanged; journey: a card shows its context line and a pending place makes no claim |
| RA6, RA7 | `lines.test.ts`: no digit, no count word, no history word in any line; journey: the list's text holds no digit beyond the cards' dates |
| RA8 | `lines.test.ts`: the empty line verbatim; journey: an empty profile shows that line and nothing else, the contents row still there |
| RA9 | journey: one and several seeded reminders give the same title and the same rows |
| RA10 | `shell.test.ts` over `fakePorts()`: a rejected read says so and never an empty list; Retry reads again; the newest read wins; a stale read writes nothing |
| RA11 | journey: open a row, step with no position, Back returns to the same moment; Stop in the viewer, the moment is gone when the list is next shown; a deleted moment and its Undo |
| RA12 | journey: a located moment's menu says "When I get there"; it opens Navigate ready with the place named and no walk started; `shell.test.ts`: it writes only the saved destination |
| RA13 | `shell.test.ts`: opening the list and the viewer touch neither the location task nor the notifier, and write nothing; journey: no walk is started and no prompt appears at the place |
| RA14 | journey: with a walk open the control is absent and the rest is the same; a moment with no place is listed and its menu has no When I get there |
| RA15 | `shell.test.ts`: nothing written, no meta key, no store; the meta keys test is unchanged |
| RA16 | the existing `recall` and `notify` unit tests stay green unchanged; `readers.test.ts`: no change to `RECALL_RULES`, `dueRecalls`, `afterFire`; the journey `notifications` is not rerun (nothing it covers changes) |
| RA17 | `readers.test.ts`: the files that may mention the reminders list are listed, and none of the slip, resurfaced card, Lately, threads, replay, day or map code is among them |
| RA18 | journey: the list has no control but Back, the rows and their "…" menus; the viewer's change-or-stop is the only writer |
| RA19 | `npm run check:vision` (no new host, dependency or send) |
| RA20 | journey at 390 and 320 px: nothing cut, targets of 44 px or more, a name on Back and each row, the capture row where Threads, Reactions and Hidden keep it |
| RA21 | `lines.test.ts`: no to-do or urging word in any line; the title is the noun |

## Testing's size (decision 0223)

**Flow**: a new sub-screen of Memories and a saved destination written from it, over an existing viewer. `npm test` runs.
Journeys: the new `reminders`, alone until green and its pictures read, then once with `reactions` (which shares
`MemoriesScreen`'s viewer wiring and the contents). A grep for `menu-reactions`, `memories-menu`, `menu-hidden` and
`menu-threads` finds `backup`, `journal`, `reactions` and `resurface`, and the change only adds a row, so none of the others
names a removed or renamed id. `viewer-go` is named by `edit` and `walk`: `goLabel` is additive, so they do not run. About 2
to 3 minutes for each of the two (`walk` is 2 to 5 in the table); the full flow only if the owner asks.

## Cost (`.claude/rules/performance.md`)

- **Reads:** one `getAll` of the `recall` store (tens of rows) each time the list is shown, never per frame, per fix or on a
  tab's focus. The moments are the resurface state's, which Chronicle already holds ("Chronicle and the gallery reading every
  moment" is a recorded trade-off in `docs/DEFERRED.md`); this list adds no read of them.
- **Work:** one pass to index pieces to moments (n = a few thousand pieces) and one sort of the rows (n = tens): O(n), with a
  unit test at 5,000 moments under a second, as RM24 does. Nothing runs between openings. **Writes:** none, except When I
  get there's one saved destination.
- Harness: the unit test; device only for the viewer's feel on a phone.

## Against precedent (decision 0193)

- **Apple Reminders** (unverified): its list carries completion ticks and due dates. We depart: a tick is completion and a
  due date is overdue (VISION, Never: "Scores, streaks, completion"; "Nagging"), so the list has neither (RA6, RA18).
- **Google Maps** (unverified): lists show how many places they hold and are for sharing; "Want to go" is a bucket list. We
  depart: no count (RA7), nothing shared, and no list of "what is left" (0230).
- **Day One** (verified): its map view puts entries on pins. We offer no map in the list (RA2), as the Reactions lens does
  (RX24), because the bells already show on every map (RB6); the owner may want "Show on the map" (Open 7), which is its own
  call.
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
| Reach the place later (occasional) | **When I get there**, in the viewer's More | 3 | In the viewer's More beside Remind me here; the place is kept and Navigate opens ready |
| Learn the list is empty or failed (rare) | An inline muted line; for a failure, Retry beside it | 19 (status needing no action) and 21 (a failure the person should know about) | Under the title, where the rows would be |

**Defaults that make a control quieter** (decision 0167, "Found before quiet"; the owner may overrule each):
1. No badge or dot on the contents row, so nothing says a reminder is set. Overrule by: a plain dot, which is a badge and a
   nag, so not recommended.
2. A row says nothing of its reminder (RA6); the viewer's menu does.
3. "When I get there" sits behind the viewer's More, not as a visible button on the row or in the toolbar. Overrule by: a
   labelled button in the viewer's toolbar (matrix row 1) if the owner finds themselves wanting it often.
4. The empty state is one muted line with no action (RA8).

## Deferred, and why

Recorded with `npm run records` at the end of the build: firing outside a walk (stands; needs background location);
distance on a row and an order by distance (would read a location); paging a very long list (the lens does not page);
a reminder offered from a reaction (its own gated slice, Reactions' deferral); showing a reminder's settings on a row.

## Native paths that will not run on a device

None of this slice's views is native code, and none has run on a phone. The one native path touched is Navigate's saved
destination from When I get there (`saveForLater`, then `showWalk()`), and the viewer's menu in a Modal on iOS (the list is a
screen, not a sheet, so the viewer is not opened over another Modal). Each goes into `docs/NATIVE_UNVERIFIED.md` as
`**Do:** … **Expect:** …` (RA11, RA12), through `npm run records` at the end.

## The steward's pass (Nov 28)

By hand: this was written inside a fork, which cannot start the `steward` subagent, so I read the spec and this plan against
`docs/VISION.md` as `.claude/agents/steward.md` says. The real steward should still run before the owner reviews. Inputs:
VISION.md, the spec, this plan, the gate's verdict (aligned if reshaped). No screen exists yet to look at. **No breach, three
drifts, two silent.**

| Finding | Triage |
|---|---|
| S1 drift: the list's very nature, flagged moments you "should" come back to, can read as a to-do list; the owner's own word for them was "outstanding" | accepted: RA21 now bans "outstanding", "pending", "to do", "left", "waiting", "unread", "overdue", "due"; RA6, RA7, RA18 already refuse state, count and triage |
| S2 drift: oldest first puts the stalest flagged moment on top, which reads as overdue (Never: Nagging) | not changed: it is the order the journal and the lens use, and every other order is worse (nearest reads a location and is a proximity nudge; by when set says how long it has waited). Put to the owner in Open 2 with the risk named; RA6 and RA21 keep the words from saying it |
| S3 drift: When I get there keeps a place as Navigate's destination, which stands until Start, a new one or a clear (0121, silent 1), so a flagged moment can sit on Navigate's bar for days | accepted in RA12: "It stands until Start, a new destination or a clear … and nothing reminds you of it"; no expiry, no nudge, as 0121 decided |
| Silent 1: the empty line names the action ("Moments you flag with Remind me here gather here.") | the Reactions lens does the same ("When you react to a moment, it gathers here."); kept, RA8 allows no button or prompt; if the owner reads it as a nudge, the line is a copy change |
| Silent 2: a "Show on the map" would help circle back, but a map of flagged places is the Explore-shaped list-of-places the vision avoids (NV14, 0230) | put to the owner as Open 7; the Chronicle map already shows the bell on the pin (RB6), and this would only frame one moment there |
| Precedent: the two adjacent-app lines are unverified (search summaries) | accepted: the spec says so and says the shape rests on the Reactions lens, verified in the code |
| Exceptions: no `vision-ok:` and no `scripts/vision.allow.json` entry is added or needed | none to review |
