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
- **The viewer steps through the order and set the list had when its row was opened** (`remindSnap`), with no position (`position={false}`). Its menu line is `goLabel(saved)`: "When I get there", or "When I get there: replaces the place you saved" when `savedDestination()` says the drawer holds one. It is offered only for a moment with a fix and no walk open (`canGoLater`, once the keeper knows) and calls `useStartWalk().later`: Navigate's destination is replaced as Explore's When I get there replaces it, and nothing starts (0121).
- **Show on the map** is the row's "…" (`MemoryMenu`'s `menu-map`, `chronicleSection.showMoment`): one moment, never a map of all the reminded ones.
- **Words** are all in `lines.ts` (a test reads each: no digit, count, history, remainder or to-do word, no imperative in the empty line). The screen sets no list role and no label with a number; the platform's own announcement is a NATIVE_UNVERIFIED item.
- **Who may read it** is `reminders/readers.test.ts` (RA17), as the reactions' `readers.test.ts` does for RX30: a new reader goes through `/vision` and onto its list.
- **E2E** (`reminders`): the journey breaks only the reminders' read (`window.__breakRecalls`, a shim on `IDBObjectStore.getAll` for the `recall` store) and counts location reads (`window.__geo`).
