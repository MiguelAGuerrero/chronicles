<!-- Repo first: written from the owner's request in a session (Nov 28, 2026), judged at the vision gate the same day. Not a tab of the concept doc (https://claude.ai/artifact/6P9aUdZJAdReBi6yFVtwa7). -->

# Reminders from anywhere: the moments you flagged, when you ask (RA)

Nov 28, 2026 · @Miguel Guerrero

"Remind me here" flags a moment and the next walk that passes within 75 m brings it back (decision 0032). That is the push
half, and it needs you to be there. What is missing is the pull half: a way to see every moment you flagged and to circle
back to one without being next to it. This slice adds that: a list in Memories' contents, opened by the owner, that shows the
flagged moments as the moments they are and reaches the place the way Navigate already does. It reads no location, runs
nothing in the background and sends nothing. A reminder firing outside a walk stays deferred.

## Vision

```
Idea: See and reach the moments flagged "Remind me here" from anywhere, not only when a walk passes within 75 m, so I can come back to a place without being near it (the owner, Nov 28).
Verb: return (it gives a moment back when the owner asks for it). Reaching the place is Navigate's existing "When I get there" (0121), so it borrows earn from there and adds none.
Touches:
  - 0032, "a reminder is set on purpose"; VISION Never, Nagging: "Remind me here, opt-in per capture (0032)". The list is pulled and pushes nothing: no notice, no badge, no dot on the contents row.
  - Never, Scores, streaks, completion, coverage, and Tallies ("12 of 87"); Always, "Counts are words". No "n waiting", no done, overdue, fired or snoozed state, and nothing that says how many.
  - Never, "A card or screen that lists what is left to find (0230)". A list of flagged moments must not read as a collection to finish or a to-do: it is moments you chose to come back to, with no remainder and no progress.
  - Always, "A moment carries its context": a row is the moment's ordinary card (place, time, walk), never a bare pin, title or count.
  - 0121: "The walk starts on your tap, never on arrival", "Nothing watches for arrival". Reaching a moment's place saves it as Navigate's destination and starts nothing.
  - 0036 and Never, All-day tracking: opening the list reads no location. DEFERRED, "Remind me here firing outside a walk; needs background location" stands.
  - Decision 0176 and RX24-RX30, the lens: one list, oldest first, no count, nothing but the lens code gathers moments by the thing it is a lens of.
  - VISION open question 5 ("recall the app volunteers"): this volunteers nothing; the owner asks and it answers.
  - [proposed] VISION, "Browse standard, dwell diegetic": the list is a plain typographic list of moments; opening one puts it back in the viewer as everywhere.
Verdict: aligned if reshaped
Shape: A "Reminders" row in Memories' contents (beside Reactions), opening one list of the moments whose reminder is live, oldest first by when each was kept, each as its ordinary card. A tap opens the moment in the viewer, whose existing menu changes or stops the reminder and, for a located moment with no walk open, offers "When I get there", which keeps the place as Navigate's destination and starts nothing. Empty, failed and one-or-many states are in words. No count, badge, order by distance, due or fired state, and nothing about when a reminder last fired.
Criteria: RA1-RA21 below (the gate's four: no count, badge, overdue or fired marker (RA6, RA7, RA16, RA17, RA19); a row is a moment's ordinary card (RA5); opening reads no location in the background and sends no notice (RA13); a cleared reminder drops out and no history is kept (RA11, RA15)).
Precedent: Google Maps keeps saved places in lists found under its Saved tab, openable from anywhere, with a note on a place (https://support.google.com/maps/answer/7280933; read as a search summary, unverified); Apple Reminders sets a reminder "when I arrive" at a place and keeps it in a list you open at any time (https://support.apple.com/en-kg/guide/iphone/set-location-based-reminders-iphdd13e4266/12.0/ios; summary, unverified). Both keep the list open to you and the trigger separate, which is this shape. Google Maps' "Want to go" is a bucket list; that attitude is the counter-example (VISION, Never; 0230).
Open: where it lives (recommended: Memories' contents, beside Reactions); the order (recommended: oldest first by when kept); what reaching it offers (recommended: "When I get there" only, and none while a walk is open). See "Open for the owner".
```

## How adjacent apps do it

The job: come back to a place you marked, from anywhere, without being near it.

- **Google Maps** (Android and iOS): a place saved to a list (Favorites, Want to go, Starred places) is found again under the Saved tab and can carry a note; the lists open from anywhere, not only near the places. Source: https://support.google.com/maps/answer/7280933 (from a search summary of Google's help pages; the page itself was not opened). **Unverified**.
- **Apple Reminders** (iOS): a reminder can be set to fire "when I arrive" at, or leave, a place, and it sits in a list you can open at any time; Location Services must be on for it to fire. Source: https://support.apple.com/en-kg/guide/iphone/set-location-based-reminders-iphdd13e4266/12.0/ios (from a search summary of Apple's guide; the page itself was not opened). **Unverified**.
- **Day One** (iOS): a Map view where "Tap on the pins to view the entries associated with those locations". Source: https://dayoneapp.com/guides/day-one-ios/journal-views-in-day-one-for-ios/ (recorded in `docs/research/adjacent-apps.md`). **Verified**.
- **Counter-example, not a model:** Google Maps' "Want to go" and any list that counts what is left read as a collection to finish (VISION, Never; decision 0230); Apple Reminders' list carries completion ticks and due dates (RA6, RA18 refuse both). The reminders list says nothing of how many or how long.
- **What the shape rests on:** the Reactions lens in this repo (verified in the code and its spec), not on the two unverified lines above, which only show that apps keep the list open to you and the trigger separate.
- **Our own precedent:** the Reactions lens (RX22-RX27, decision 0176): one list of moments chosen by the owner's own mark, oldest first, each in its context, with no count, in the journal's contents.

What differs and why: the apps add a count or a due state to their lists; here a moment is flagged on purpose and the list is just the moments, in the order they were kept. Precedent informs how, never what: an app doing a thing is no reason to build it.

## Decisions (the owner's calls)

- **The pull half only** (the owner, Nov 28): seeing and reaching flagged moments from anywhere. The owner's use: "come back to a place without having to be next to it". A note with an alert already covers the push.
- **No background location** (the owner, Nov 28): nothing here reads a location in the background; "firing outside a walk" stays deferred (`docs/DEFERRED.md`).
- **Reaching a moment's place uses what exists** (the owner, Nov 28): Go here and "When I get there" (decision 0121); no new routing.
- **The gate's verdict** (Nov 28): aligned if reshaped, as above.
- **Recommended, awaiting the owner** (the criteria are written to these; see "Open for the owner"): it lives in Memories' contents beside Reactions; it is ordered oldest first by when each moment was kept; reaching it offers "When I get there" only, and not while a walk is open.

## Criteria

### Where it is, and what it holds

1. **RA1 · The contents has Reminders.** Memories' contents (`memories-menu`) lists **Reminders** between Reactions and Hidden, with one hint line in words ("Moments you asked to be reminded of"). The row is always there, a fixed slot: it carries no badge, dot, count or change of colour, whether a reminder is set or not.
2. **RA2 · One list.** Reminders opens one list titled "Reminders", with Back to the journal. It is one list: no map, no grouping or heading by place, street, area or period, no filter or sort control and no scrubber. Back, Escape and the Back button return to the journal as they do from Reactions.
3. **RA3 · What it holds.** Every kept moment with at least one piece whose reminder is live: one whose end (its until-date) has not passed (`liveRecalls`, RB3). A moment appears once however many of its pieces carry a reminder (a reminder is kept on a piece's id). A moment waiting in Undo, or deleted, is not in it; Undo brings it back. A moment set aside with Not this one is still in it: a list is asked for, not brought back (as RX24).
4. **RA4 · The order.** Oldest first by the moment's own time (its `t`), ties by id: the lens's and the journal's order (RX24, MC13). Never by distance, by when the reminder was set, by how often it fires or fired, or by frequency. Ordering reads no location.
5. **RA5 · A row is a moment in its context.** Each row is the moment's ordinary card as a lens draws it: its picture or kind, its words, its date, place and walk in words (MC1-MC5), and its "…" menu. Never a bare pin, title, glyph or count. A moment whose place is not yet read, or failed, makes no place claim (as MC17).
6. **RA6 · Nothing of the reminder's history.** The list and its rows never say or show how many times a reminder fired, when it last fired, that one is overdue, due, missed, waiting or snoozed, or any number about reminders. A row says nothing about its reminder at all; the viewer's menu already says "Reminder set: change or stop".
7. **RA7 · Nothing says how many.** No count, number, percentage or share anywhere on the contents row or the list; no phrase that implies a quantity ("a few", "several", "none left", "all"); the singular and the plural read the same. Every line the screen writes itself is in `lib/reminders/lines` and holds no digit (a test, as RM22).

### The states

8. **RA8 · Empty.** With no live reminder the list shows one muted line in words, "Moments you flag with Remind me here gather here.", and nothing else: no illustration, button, tip or prompt to set one. The contents row is still there (RA1).
9. **RA9 · One, many.** With one or many reminders the same rows and the same title are shown; nothing reads differently for a single one. The list is a plain scrolling page, the lens's.
10. **RA10 · A failed read.** When reading the reminders or the moments fails, the screen says so in words ("Couldn't read your reminders.") with Retry, shows no partial list, and never says the list is empty for a failed read. Retry reads again; the newest read wins.

### Opening, changing, reaching

11. **RA11 · Open, change, stop.** A tap on a row opens the moment in the viewer, which steps through the list's moments in the list's order with no "i of n"; Back returns to the list at the same moment (as RX25). In the viewer, "Reminder set: change or stop" works as it does everywhere. A reminder stopped, a "once" reminder that fired and cleared, one whose end passed, a moment deleted: it leaves the list when the list is next shown, with no mark left; Undo of a delete brings it back (as RX26). No history of reminders is kept.
12. **RA12 · When I get there.** For a moment with a place, and with no walk open, the viewer's menu offers **When I get there**: it keeps the moment's place as Navigate's destination (named by its place in words, or "A moment you flagged" with none), opens Navigate ready, and starts nothing (0121, DW3). It stands until Start, a new destination or a clear, as any saved destination does (NV23), and nothing reminds you of it. It is the existing `viewer-go` control (its words given by the list, "When I get there" where the walk screen says "Route here") and `useStartWalk().later`, wired from this list; no new route, screen or router.
13. **RA13 · Nothing watches, nothing is sent.** Opening the list, opening a moment and When I get there read no location, start no background task and no watch, schedule and send no notification, and write nothing but what When I get there writes (Navigate's saved destination). Being at the place afterwards starts, offers and says nothing (DW4). A test checks the location task and the notifier are untouched.
14. **RA14 · A walk open, a moment with no place.** While a walk is open When I get there is not offered (a walk's destination is the walk's, NV23); the list, the rows and the viewer are otherwise the same. A moment with no place is listed as any other, is shown with no place claim, and its viewer offers no When I get there.

### Truth, restraint, privacy

15. **RA15 · Derived, never stored.** The list is derived from the reminders (`recall`) and the moments each time it is shown: no new table, store, meta key, cache or migration, and nothing written by opening it. A reminder is read whole, as the bell reads reminders; a read that a newer one overtook writes nothing.
16. **RA16 · No push.** The list adds no notification kind, reminder, nudge or badge (not on the contents row, the Memories tab or the app), and does not change when, whether or how a reminder fires (R2-R9, 0032): `dueRecalls`, `afterFire` and `RECALL_RULES` are as they were.
17. **RA17 · Pulled, found nowhere else.** A reminder shows only in this list, as the bell on its pin (RB1) and when it fires. It does not choose, weight, order, resurface or hide any moment anywhere else: not the slip, the resurfaced card, Lately, threads, the replay, a day or the map. The reminders code is the only code that gathers moments by reminder; a test lists the files that may (as RX30).
18. **RA18 · No completion, no triage.** The list has no done, tick, clear-all, mark-as-seen, snooze, "due", reorder or filter. The only change it can make is the viewer's existing change-or-stop, one moment at a time.
19. **RA19 · Local only.** Nothing leaves the device; no new host, dependency or permission.
20. **RA20 · Capture stays one tap away, and it reads.** With the list up, the journal's capture (the line, camera and mic at rest) stays where Threads, Reactions and Hidden keep it (HC7). At 320 px wide nothing is cut and every target is 44 px or more; a screen reader hears a name on Back and each row as its moment, and the list as a list; motion follows the reduce-motion setting.
21. **RA21 · The restraint of the words.** The screen's words are plain and quiet: no urging, selling or congratulating ("Don't forget", "You have", "Catch up"), and none of a to-do list's: "outstanding", "pending", "to do", "left", "waiting", "unread", "overdue", "due" (a test over every line the screen writes). The title is the noun "Reminders", never a question or a number.

## Mock-up

Not needed: it adds no new component, flow or transition. The contents gains one row of the kind it already has (Threads, Reactions, Hidden are its peers), and the row opens a list drawn with the Reactions lens's own layout (`MomentCard` rows under a Back and a title), with new words and nothing regrouped (decisions 0259, 0252). This is a builder's call; if the owner wants a drawing, replace this line with `Drawing:` and `Approved:` (`.claude/skills/mockup.md`) and the plan's "The look" section is its brief.

## Routes and data

- No new route. Reminders is a sub-screen of Memories, as Threads, Reactions and Hidden are: `MemoriesScreen` holds it, `MemoriesMenu` opens it.
- **New truth:** none. **New cache:** none. **New meta key:** none. **Migration:** none (SQLite and IndexedDB both stay).
- Read: `db.listRecalls()` (through `readRecalls`) and the kept moments (the resurface state's, or `getMomentsByIds`); a reminder is keyed by a piece's id, so the list maps piece to moment in a pure function. If no existing read gives a moment from a piece id, the plan names the one added read.

## Tests

- Unit, new feature folder `src/lib/__tests__/reminders/` (RA3, RA4, RA5's rows, RA7, RA11, RA14, RA17): `lens.test.ts` (the pure list), `lines.test.ts` (no digit, no count words), `shell.test.ts` over `fakePorts()` (RA10, RA13, RA15), `readers.test.ts` (RA17: which files may mention reminders in a list).
- E2E journey `reminders` (decision 0074): the contents row and the list on a seeded profile (RA1, RA2, RA5, RA8-RA10, RA12, RA14, RA20), with `E2E_SHOTS` for the UI review.
- The existing `notifications` and `qol` journeys stay green (RA16: the firing rules are untouched).

## Deferred

- A reminder firing outside a walk (needs background location): stands in `docs/DEFERRED.md`.
- Distance in words on a row ("a short way from here") and an order by distance: would read a location; the owner would have to ask.
- Paging a very long list (the lens does not page).
- A reminder offered from a reaction ("Emphasis offering a reminder", "a Question asking again when you are back": `docs/DEFERRED.md`, Reactions): its own gated slice.
- Showing the reminder's own settings (how often, until) on a row.

## Native (unverified on a device)

Views are React Native components only; no native module. Everything runs on the web build and has never run on a phone. The one native path this slice touches is Navigate's saved destination from When I get there (`docs/NATIVE_UNVERIFIED.md`).

## Open for the owner

Each has the recommended answer the criteria assume.

1. **Where it lives.** Recommended: Memories' contents, as **Reminders** beside Reactions. Chronicle comes first and moments are its spine (VISION, "What it is"); the list is a lens over moments, and the Reactions lens is the precedent. A map layer already shows the bells, but a map shows only the part you are looking at and has no list; a list of flagged places on Explore would break "no counts" and "a screen that lists what is left to find" (NV14, 0230); on Navigate it would read as a to-do list for a trip and it is the "during" screen, not "return".
2. **The order.** Recommended: oldest first by when each moment was kept, as the journal and the lens are. The risk (the steward's S2): the stalest moment sits at the top and can read as overdue; RA6 and RA21 keep the words from saying so, and the owner may prefer newest first. Nearest first needs a fix to sort by, turns the list into "what is near me to do", and is a proximity nudge by another door; by when you set the reminder says how long a moment has waited, which reads as overdue.
3. **What reaching offers.** Recommended: "When I get there" only (the place kept as Navigate's destination, nothing started), and not while a walk is open. A one-tap "Walk here" from a list would start a walk the owner did not choose that moment (0021, 0121); with a walk open, Go here belongs to the walk screen.
4. **Whether a row says anything about its reminder.** Recommended: no (RA6); the viewer's menu says it.
5. **Whether the contents row ever shows that a reminder is set.** Recommended: no (RA1); a dot is a badge and a badge is a nag.
6. **Whether a moment with no place is listed.** Recommended: yes (RA14); it is a flagged moment even if its reminder can never fire.
7. **Whether the viewer also offers "Show on the map"** (the existing `chronicleSection.showMoment`, which frames the moment on Chronicle's map where its bell already shows, RB6). Recommended: yes, a second way to circle back that reads no location, added as RA22 if the owner agrees; it is left out of the criteria until then so the list stays one list (RA2, as RX24).
