---
paths:
  - "src/lib/reminders/**"
  - "src/components/reminders/**"
  - "src/lib/__tests__/reminders/**"
---
# Reminders from anywhere

The list of the moments flagged "Remind me here", opened from Memories' contents (`specs/reminders-anywhere`, RA1-RA27; the owner's call, Nov 28, the pull half of decision 0032). The codemap is in `docs/ARCHITECTURE.md`.

- **The pull half only.** A reminder still fires only on a walk (0032, `discovery/recall`); this list reads no location, registers no background task and sends no notice. Firing outside a walk stays deferred.
- **A reminder is read by the moment's own id** (`reminderMoments`, `lib/reminders/lens`), the key the viewer (`recalls.has(current.id)`), the bell (`pinReminded`) and the firing check (`dueRecalls`) use, and `join` refuses an entry that has a reminder, so none sits on a piece's id. A moment is a row exactly when its viewer says "Reminder set" (RA24). Never key the list by a piece.
- **Read when shown, never under the walker** (RA22): the shell reads the reminders whole when the list opens, on Try again and on Back from the viewer; `MemoriesScreen` keeps only the ids, each row the moment's current view, so a delete's Undo window still takes a row out at once (the one exception, deletion's own). Nothing subscribes to `onRecallsChanged`. A row that goes goes with no toast, line or count; Back from the viewer lands on its neighbour (`landing`).
- **The viewer steps through the order and set the list had when its row was opened** (`remindSnap`), with no position (`position={false}`). Its menu line is "When I get there" with a muted second line, "Replaces the place you saved", only when `savedDestination()` says the drawer holds one: read when the menu opens (`onMenu`), and a failed read says nothing (`goNote`). What it keeps and what the place is called is one pure decision, `laterTarget` (core: with no walk open, a fix, the read place or "Your reminder", the owner's name, Dec 1); `walkAllowsLater` gates the item. The save is the shell's `keepPlace`; the viewer stays up until it answers and says `KEEP_FAILED` in a polite ink pill under its top bar (`status`, `viewer-status`, apart from the crowded info line) when it fails, then `showWalk()`. Nothing starts (0121).
- **A row says no place it did not read** (`placedContext`, RA5b): a moment with a fix and no read street shows its time and walk only, aloud as shown; "No place kept" is for a moment with no fix.
- **The list is put away when Memories loses focus** (a `useFocusEffect` cleanup, RA22): coming back shows the journal. No read sits in an effect or a subscription (a syntax-tree scan, `readers.test.ts` audit 3b).
- **A row's "…" is Open and Show on the map** (`remindMenu` in `MemoriesScreen`: `MemoryMenu` shows Show less and Not this one only when given them, RA18b).
- **Show on the map** is the row's "…" (`MemoryMenu`'s `menu-map`, `chronicleSection.showMoment`): one moment, never a map of all the reminded ones.
- **Words** are all in `lines.ts` (a test reads each: no digit, count, history, remainder or to-do word, no imperative in the empty line). The screen sets no list role and no label with a number; the platform's own announcement is a NATIVE_UNVERIFIED item.
- **Who may read it** is `reminders/readers.test.ts` (RA17), as the reactions' `readers.test.ts` does for RX30: a new reader goes through `/vision` and onto its list.
- **E2E** (`reminders`): the journey breaks only the reminders' read (`window.__breakRecalls`, a shim on `IDBObjectStore.getAll` for the `recall` store) and counts location reads (`window.__geo`).
