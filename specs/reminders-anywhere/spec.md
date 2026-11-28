<!-- Repo first: written from the owner's request in a session (Nov 28, 2026), judged at the vision gate the same day. Not a tab of the concept doc (https://claude.ai/artifact/6P9aUdZJAdReBi6yFVtwa7). Revised the same day for the steward's findings S1-S8 (plan, "The steward's findings"). -->

# Reminders from anywhere: the moments you flagged, when you ask (RA)

Nov 28, 2026 · @Miguel Guerrero

"Remind me here" flags a moment and the next walk that passes within 75 m brings it back (decision 0032). That is the push
half, and it needs you to be there. What is missing is the pull half: a way to see every moment you flagged and to circle
back to one without being next to it. This slice adds that: a list in Memories' contents, opened by the owner, that shows the
flagged moments as the moments they are and reaches the place the way Navigate already does. Opening it reads no location,
runs nothing in the background and sends nothing. A reminder firing outside a walk stays deferred.

## Vision

```
Idea: See and reach the moments flagged "Remind me here" from anywhere, not only when a walk passes within 75 m, so I can come back to a place without being near it (the owner, Nov 28).
Verb: return (it gives a moment back when the owner asks for it). Reaching the place is Navigate's existing "When I get there" (0121), so it borrows earn from there and adds none.
Touches:
  - 0032, "a reminder is set on purpose"; VISION Never, Nagging: "Remind me here, opt-in per capture (0032)". The list is pulled and pushes nothing: no notice, no badge, no dot on the contents row.
  - Never, Scores, streaks, completion, coverage, and Tallies ("12 of 87"); Always, "Counts are words". No "n waiting", no done, overdue, fired or snoozed state, nothing that says how many, and no row that leaves in a way that reads as a task completed (the steward's S1).
  - Never, "A card or screen that lists what is left to find (0230)". A list of flagged moments must not read as a collection to finish or a to-do: it is moments you chose to come back to, with no remainder, no progress and no draining queue.
  - Always, "A moment carries its context": a row is the moment's ordinary card (place, time, walk), never a bare pin, title or count.
  - 0121: "The walk starts on your tap, never on arrival", "Nothing watches for arrival". Reaching a moment's place saves it as Navigate's destination and starts nothing.
  - 0036 and Never, All-day tracking: opening the list, a moment, and choosing When I get there read no location. DEFERRED, "Remind me here firing outside a walk; needs background location" stands.
  - Decision 0176 and RX24-RX30, the lens: one list, oldest first, no count, nothing but the lens code gathers moments by the thing it is a lens of.
  - VISION open question 5 ("recall the app volunteers"): this volunteers nothing; the owner asks and it answers.
  - [proposed] VISION, "Browse standard, dwell diegetic": the list is a plain typographic list of moments; opening one puts it back in the viewer as everywhere.
Verdict: aligned if reshaped
Shape: A "Reminders" row in Memories' contents (beside Reactions), opening one list of the moments whose reminder is live, oldest first by when each was kept, each as its ordinary card. The list is read when it is put in front of the walker and never changes under them; a row that leaves leaves quietly. A tap opens the moment in the viewer, whose existing menu changes or stops the reminder and, for a moment with a fix and no walk open, offers "When I get there", which keeps the place as Navigate's destination (replacing a saved one, said in words) and starts nothing. Empty, failed and one-or-many states are in words that state and never instruct. No count, badge, order by distance, due or fired state, and nothing about when a reminder last fired.
Criteria: RA1-RA27 below (the gate's four: no count, badge, overdue or fired marker (RA6, RA7, RA16, RA17, RA19, RA22, RA23); a row is a moment's ordinary card (RA5); opening reads no location in the background and sends no notice (RA13); a cleared reminder drops out and no history is kept (RA11, RA15, RA22)).
Precedent: Google Maps keeps saved places in lists found under its Saved tab, openable from anywhere, with a note on a place (https://support.google.com/maps/answer/7280933; read as a search summary, unverified); Apple Reminders sets a reminder "when I arrive" at a place and keeps it in a list you open at any time (https://support.apple.com/en-kg/guide/iphone/set-location-based-reminders-iphdd13e4266/12.0/ios; summary, unverified). Both keep the list open to you and the trigger separate, which is this shape. Google Maps' "Want to go" is a bucket list; that attitude is the counter-example (VISION, Never; 0230).
Open: where it lives (recommended: Memories' contents, beside Reactions); the order (recommended: oldest first by when kept); what reaching it offers (recommended: "When I get there" only, none while a walk is open, replacing a saved destination and saying so); the row's name (recommended: "Reminders"). See "Open for the owner".
```

## How adjacent apps do it

The job: come back to a place you marked, from anywhere, without being near it.

- **Google Maps** (Android and iOS): a place saved to a list (Favorites, Want to go, Starred places) is found again under the Saved tab and can carry a note; the lists open from anywhere, not only near the places. Source: https://support.google.com/maps/answer/7280933 (from a search summary of Google's help pages; the page itself was not opened). **Unverified**.
- **Apple Reminders** (iOS): a reminder can be set to fire "when I arrive" at, or leave, a place, and it sits in a list you can open at any time; Location Services must be on for it to fire. Source: https://support.apple.com/en-kg/guide/iphone/set-location-based-reminders-iphdd13e4266/12.0/ios (from a search summary of Apple's guide; the page itself was not opened). **Unverified**.
- **Day One** (iOS): a Map view where "Tap on the pins to view the entries associated with those locations". Source: https://dayoneapp.com/guides/day-one-ios/journal-views-in-day-one-for-ios/ (recorded in `docs/research/adjacent-apps.md`). **Verified**.
- **Counter-example, not a model:** Google Maps' "Want to go" and any list that counts what is left read as a collection to finish (VISION, Never; decision 0230); Apple Reminders' list carries completion ticks and due dates, and a reminder that fires or is ticked leaves the list (RA6, RA18 and RA22 refuse all three). The reminders list says nothing of how many or how long, and a row that leaves says nothing.
- **What the shape rests on:** the Reactions lens in this repo (verified in the code and its spec), not on the two unverified lines above, which only show that apps keep the list open to you and the trigger separate.
- **Our own precedent:** the Reactions lens (RX22-RX27, decision 0176): one list of moments chosen by the owner's own mark, oldest first, each in its context, with no count, in the journal's contents.

What differs and why: the apps add a count or a due state to their lists; here a moment is flagged on purpose and the list is just the moments, in the order they were kept. Precedent informs how, never what: an app doing a thing is no reason to build it.

## Decisions (the owner's calls)

- **The pull half only** (the owner, Nov 28): seeing and reaching flagged moments from anywhere. The owner's use: "come back to a place without having to be next to it". A note with an alert already covers the push.
- **No background location** (the owner, Nov 28): nothing here reads a location in the background; "firing outside a walk" stays deferred (`docs/DEFERRED.md`).
- **Reaching a moment's place uses what exists** (the owner, Nov 28): Go here and "When I get there" (decision 0121); no new routing.
- **The gate's verdict** (Nov 28): aligned if reshaped, as above.
- **The steward's findings** (Nov 28): S1-S8 and the smaller notes are triaged in the plan; the criteria below carry the accepted ones (RA4, RA8, RA11-RA14, RA20-RA26).
- **The owner approved the plan** (Nov 28, their answers this session): it lives in Memories' contents as "Reminders", beside Reactions; it is ordered oldest first by when each moment was kept; reaching it offers "When I get there" only, not while a walk is open; a saved destination is replaced as Explore's When I get there replaces it, and the menu says so in words before the tap (RA25); the row keeps the name "Reminders"; "Show on the map" is added as RA27, framing exactly one moment; the mock-up stays "Not needed". 0230 is ruled not to govern the outing, which does not affect this slice.
- **The viewer fix for S4 was approved on condition the bell's keying was checked first** (Nov 28). Checked at the build: the viewer (`recalls.has(current.id)`), the bell (`pinReminded`) and the firing check (`dueRecalls`) all key a reminder by the moment's own id, a reminder is set on that id, and `join` refuses an entry that has a reminder (`referencesTo`), so no reminder is stranded on a piece id. The fix is therefore not made (RA24).

## Criteria

### Where it is, and what it holds

1. **RA1 · The contents has Reminders.** Memories' contents (`memories-menu`) lists **Reminders** between Reactions and Hidden, with one hint line in words ("Moments you asked to be reminded of"). The row is always there, a fixed slot: it carries no badge, dot, count or change of colour, whether a reminder is set or not.
2. **RA2 · One list.** Reminders opens one list titled "Reminders", with Back to the journal. It is one list: no map, no grouping or heading by place, street, area or period, no filter or sort control and no scrubber. Back, Escape and the Back button return to the journal as they do from Reactions.
3. **RA3 · What it holds.** Every kept moment whose reminder is live: one whose end (its until-date) has not passed (`liveRecalls`, RB3), by the same key the viewer and the bell read it (RA24). A moment appears once however many of its pieces carry a reminder. A moment waiting in Undo, or deleted, is not in it; Undo brings it back. A moment set aside with Not this one is still in it: a list is asked for, not brought back (as RX24).
4. **RA4 · The order.** Oldest first by the moment's own time (its `t`, when it was kept), ties by id: the lens's and the journal's order (RX24, MC13). Never by distance, by how often a reminder fires or fired, or by anything about the reminder: a reminder records no date it was flagged, so none can order it. A moment kept years ago and flagged today is listed first; the order is the same whatever the reminders' frequency, end or fired fields. Ordering reads no location.
5. **RA5 · A row is a moment in its context.** Each row is the moment's ordinary card as a lens draws it: its picture or kind, its words, its date, place and walk in words (MC1-MC5), and its "…" menu. Never a bare pin, title, glyph or count. A moment whose place name is not yet read, or failed, makes no place claim (as MC17).
6. **RA6 · Nothing of the reminder's history.** The list and its rows never say or show how many times a reminder fired, when it last fired, that one is overdue, due, missed, waiting or snoozed, or any number about reminders. A row says nothing about its reminder at all; the viewer's menu already says "Reminder set: change or stop".
7. **RA7 · Nothing says how many.** No count, number, percentage or share anywhere on the contents row or the list; no phrase that implies a quantity ("a few", "several", "none left", "all"); the singular and the plural read the same. Every line the screen writes itself is in `lib/reminders/lines` and holds no digit (a test, as RM22).

### The states

8. **RA8 · Empty.** With no live reminder the list shows one muted line that states and does not instruct: "No moment has a reminder." Nothing else: no illustration, button, tip, prompt or verb for setting one (no imperative; none of "flag", "set", "add", "tap" or "remind me" in it). The contents row is still there (RA1).
9. **RA9 · One, many.** With one or many reminders the same rows and the same title are shown; nothing reads differently for a single one. The list is a plain scrolling page, the lens's.
10. **RA10 · A failed read.** When reading the reminders fails, the screen says so in words ("Couldn't read your reminders.") with a Try again button (Retry), shows no partial list, and never says the list is empty for a failed read. Retry reads again; the newest read wins.

### Opening, changing, reaching

11. **RA11 · Open, change, stop.** A tap on a row opens the moment in the viewer. The viewer steps through the list's moments in the order and the set the list had when the row was opened, with no "i of n"; change or stop in it works as everywhere and changes nothing about that set while the viewer is up. On Back the list is read again: a reminder that was stopped, a "once" reminder that fired and cleared, one whose end passed, or a moment deleted is no longer a row, and the walker lands on the row beside it (the next, the previous if it was the last), with nothing said (RA22). Undo of a delete brings the row back. No history of reminders is kept.
12. **RA12 · When I get there.** For a moment with a fix, and with no walk open, the viewer's menu offers **When I get there**: it keeps the moment's place as Navigate's destination, named by its place in words, or "Your flagged moment" when the place name is unread or failed, opens Navigate ready, and starts nothing (0121, DW3). It stands until Start, a new destination or a clear, as any saved destination does (NV23), and nothing reminds you of it. It is the existing `viewer-go` control (its words given by the list, "When I get there" where the walk screen says "Route here") and `useStartWalk().later`, wired from this list; no new route, screen or router.
13. **RA13 · Nothing is read, watched or sent from here.** Opening the list, opening a moment and choosing When I get there read no location, start no background task and no watch, schedule and send no notification, and write nothing but what When I get there writes (Navigate's saved destination). Navigate then behaves as it always does when it opens, its resting bar reading its own foreground fix for the distance (NR8); this slice adds no read, watch or task to that. Being at the place afterwards starts, offers and says nothing (DW4). A test checks the location task and the notifier are untouched.
14. **RA14 · A walk open, a place name unread.** While a walk is open When I get there is not offered (a walk's destination is the walk's, NV23); the list, the rows and the viewer are otherwise the same. A moment whose place name is unread or failed is listed with no place claim (RA5) and, having a fix, still offers When I get there from it. A moment with no fix cannot be given a reminder by the app (Remind me here needs a fix), so none is expected; should a data edit leave one, it is listed as any other and its viewer offers no When I get there.

### Truth, restraint, privacy

15. **RA15 · Derived, never stored.** The list is derived from the reminders (`recall`) and the moments each time it is shown: no new table, store, meta key, cache or migration, and nothing written by opening it. A reminder is read whole, as the bell reads reminders; a read that a newer one overtook writes nothing.
16. **RA16 · No push.** The list adds no notification kind, reminder, nudge or badge (not on the contents row, the Memories tab or the app), and does not change when, whether or how a reminder fires (R2-R9, 0032): `dueRecalls`, `afterFire` and `RECALL_RULES` are as they were.
17. **RA17 · Pulled, found nowhere else.** A reminder shows only in this list, as the bell on its pin (RB1) and when it fires. It does not choose, weight, order, resurface or hide any moment anywhere else: not the slip, the resurfaced card, Lately, threads, the replay, a day or the map. The reminders code is the only code that gathers moments by reminder; a test lists the files that may (as RX30).
18. **RA18 · No completion, no triage.** The list has no done, tick, clear-all, mark-as-seen, snooze, "due", reorder or filter. The only change it can make is the viewer's existing change-or-stop, one moment at a time.
19. **RA19 · Local only.** Nothing leaves the device; no new host, dependency or permission.
20. **RA20 · Capture stays one tap away, and it reads.** With the list up, the journal's capture (the line, camera and mic at rest) stays where Threads, Reactions and Hidden keep it (HC7). At 320 px wide nothing is cut and every target is 44 px or more; a screen reader hears a name on Back and on each row as its moment; motion follows the reduce-motion setting. The page sets no list role, and no accessibility label or role on the page, a row or the contents row carries a number of items (a text assertion), so the screen gives a platform nothing to announce as "N items".
21. **RA21 · The restraint of the words.** The screen's words are plain and quiet: no urging, selling or congratulating ("Don't forget", "You have", "Catch up"), and none of a to-do list's or a remainder's: "outstanding", "pending", "to do", "left", "remain", "still", "yet", "waiting", "unread", "overdue", "due", "back to", "next" (a test over every line the screen writes and every label it sets). The title is the noun "Reminders", never a question or a number.
22. **RA22 · A row that leaves leaves quietly.** A row that is gone (a reminder stopped, fired and cleared, ended, or its moment deleted) goes with no transition, toast, "cleared" line, count or change anywhere else, whether the walker is looking at the list or not. The list is read when it is put in front of the walker (from the contents, on Retry, on Back from the viewer) and never while it is in front: a reminder that fires, ends or is stopped meanwhile changes nothing until it is next shown. The one exception is a delete from a row's "…" menu, which is deletion's own (its Undo, as everywhere).
23. **RA23 · Never what remains.** The list is not titled, sorted, labelled, announced or worded as what remains or is to be done; no control says "next" or "up next"; no row is marked as the first to come back to.
24. **RA24 · The list and the viewer agree.** A moment is a row exactly when its viewer says "Reminder set": its info line, its menu ("Reminder set: change or stop", not "Remind me here") and the change-or-stop act on the same reminder, read by the same key the viewer, the bell and the firing check use (the moment's own id). The reminder belongs to the moment, so the viewer says it is set on every piece of a stack. A reminder kept on any other id (a piece's) is not a row, because the viewer would not say it is set. (The steward's S4 proposed opening the piece that carries the reminder; the code shows reminders are keyed by the moment's id everywhere and that Stack with previous refuses an entry that has a reminder, so no piece-keyed reminder arises and the viewer needs no change.)
25. **RA25 · A saved destination is replaced, and said so.** When a destination is already saved, When I get there replaces it exactly as Explore's does (one slot, NV23), and its menu line says so in words before the tap ("When I get there: replaces the place you saved"); with none saved it says nothing extra. The words are `lib/reminders/lines`'. (A refusal instead is the owner's call: see Open 4.)
26. **RA26 · Opens at the top, never remembered.** The list opens at its top, the oldest, every time: never at a remembered position, never at its newest end, never moved to what is waiting. Back from the viewer is the one return to a place in it (the moment just viewed or its neighbour, RA11).

27. **RA27 · Show on the map, one moment.** A row's "…" menu offers **Show on the map** for a moment with a fix (the existing control): it shows Chronicle's Map framed on that one moment, where its bell already shows. Nothing offers a map of all the reminded moments, and the list has no map (RA2).

## Mock-up

Not needed: it adds no new component, flow or transition. The contents gains one row of the kind it already has (Threads, Reactions, Hidden are its peers), and the row opens a list drawn with the Reactions lens's own layout (`MomentCard` rows under a Back and a title), with new words and nothing regrouped (decisions 0259, 0252). This is a builder's call; if the owner wants a drawing, replace this line with `Drawing:` and `Approved:` (`.claude/skills/mockup.md`) and the plan's "The look" section is its brief.

## Routes and data

- No new route. Reminders is a sub-screen of Memories, as Threads, Reactions and Hidden are: `MemoriesScreen` holds it, `MemoriesMenu` opens it.
- **New truth:** none. **New cache:** none. **New meta key:** none. **Migration:** none (SQLite and IndexedDB both stay).
- Read: `db.listRecalls()` (through `readRecalls`) and the kept moments (the resurface state's); a reminder may sit on a piece's id, so the list maps piece to moment in a pure function. When I get there reads the saved destination (`loadPendingDest`) to say it replaces one (RA25). If no existing read gives a moment from a piece id, the plan names the one added read.

## Tests

- Unit, new feature folder `src/lib/__tests__/reminders/` (RA3, RA4, RA5's rows, RA7, RA8, RA10, RA11's landing, RA13-RA21, RA24, RA25): `lens.test.ts` (the pure list), `lines.test.ts` (no digit, no count or remainder word, no imperative in the empty line, the labels), `shell.test.ts` over `fakePorts()` (RA10, RA13, RA15, RA25), `readers.test.ts` (RA17: which files may mention reminders in a list).
- E2E journey `reminders` (decision 0074): the contents row and the list on a seeded profile (RA1, RA2, RA5, RA8-RA13, RA20, RA22, RA24-RA27), with `E2E_SHOTS` for the UI review.
- The existing `notifications` and `qol` journeys stay green (RA16: the firing rules are untouched).

## Deferred

- A reminder firing outside a walk (needs background location): stands in `docs/DEFERRED.md`.
- Distance in words on a row ("a short way from here") and an order by distance: would read a location; the owner would have to ask.
- Paging a very long list (the lens does not page; the steward accepted this).
- A reminder offered from a reaction ("Emphasis offering a reminder", "a Question asking again when you are back": `docs/DEFERRED.md`, Reactions): its own gated slice.
- Showing the reminder's own settings (how often, until) on a row.
- A live-updating list (RA22 forbids it).

## Native (unverified on a device)

Views are React Native components only; no native module. Everything runs on the web build and has never run on a phone. The native paths this slice touches: Navigate's saved destination from When I get there (`docs/NATIVE_UNVERIFIED.md`), and what VoiceOver and TalkBack say for the list: the page sets no list role and no count (RA20), and whether the platform adds its own "N items" announcement is checked on a phone, not assumed.

## The owner's answers (Nov 28)

Each was put with a recommended answer; the owner took the recommended default for all of them. Kept for the reasons.

1. **Where it lives.** Recommended: Memories' contents, as **Reminders** beside Reactions. Chronicle comes first and moments are its spine (VISION, "What it is"); the list is a lens over moments, and the Reactions lens is the precedent. A map layer already shows the bells, but a map shows only the part you are looking at and has no list; a list of flagged places on Explore would break "no counts" and "a screen that lists what is left to find" (NV14, 0230); on Navigate it would read as a to-do list for a trip and it is the "during" screen, not "return".
2. **The order.** Recommended: oldest first by when each moment was **kept** (its own time), as the journal and the lens are. The order does not depend on when a moment was flagged (a reminder records no such date), so nothing ranks a reminder by how long it has waited. The residual risk (the steward's S2): the cards at the top look oldest. Nearest first needs a fix to sort by, turns the list into "what is near me to do", and is a proximity nudge by another door. The owner may prefer newest first.
3. **What reaching offers.** Recommended: "When I get there" only (the place kept as Navigate's destination, nothing started), and not while a walk is open. A one-tap "Walk here" from a list would start a walk the owner did not choose that moment (0021, 0121); with a walk open, Go here belongs to the walk screen.
4. **Replace or refuse a saved destination** (the steward's S5). `saveForLater` writes Navigate's one destination slot unconditionally, so When I get there from this list silently replaces one the owner set from Explore or a long press. Recommended: replace, as Explore's does (one slot, one behaviour), and say so in the menu's words before the tap (RA25). The alternative is to refuse while one is saved and say why, which keeps the saved place but makes the list's control sometimes unavailable.
5. **The row's name** (the steward's S6). "Reminders" is Apple's word for a to-do list. Recommended: keep it, because the app already calls the thing a reminder everywhere ("Reminder set: change or stop", the bell, Settings' "Remind me here" and "Pause reminder"), and a second name for it would be a second vocabulary; the empty line now only states (RA8). The alternatives: "Remind me here", named for the act as Reactions is for reacting, or "Flagged".
6. **The destination's name when the place is unread** (the steward's S3). Recommended: "Your flagged moment", so the resting bar reads "To Your flagged moment · 120 m away", beside its existing default "To Your spot". A copy call.
7. **Whether the viewer also offers "Show on the map"** (the existing `chronicleSection.showMoment`, which frames the moment on Chronicle's map where its bell already shows, RB6). Recommended: yes, as a second way to circle back that reads no location, added as RA27. If added it frames exactly one moment and never offers "all flagged": a map of what is left to go to is the 0230 shape. Decided: yes, RA27, and the list itself stays one list (RA2, as RX24).
8. **A viewer fix** (the steward's S4). Approved on condition the bell's keying was checked first. Checked: the viewer, the bell and the firing check all key a reminder by the moment's own id, and a stack join refuses an entry with a reminder, so the premise (a reminder on a later piece) does not arise. The viewer is left as it is; RA24 states the agreement and a test pins it.
9. **The Reactions lens's screen-reader exposure** (the steward's S7). Not a decision: the lens (`LensScreen`) sets no list role, only the threads rail and the gallery do, so it exposes no count. This screen sets none either (RA20).
