---
paths:
  - "src/lib/deletion/**"
  - "src/components/{WalkActions,UndoToast}.tsx"
  - "src/lib/__tests__/deletion/**"
---
# Clearing walks and moments

Deleting a walk, its media, or a moment (`lib/deletion`): what goes, Undo, and what every list must filter. The codemap is in `docs/ARCHITECTURE.md`; the decisions and their history are in `docs/decisions/`.

- **Three deletes, to free storage** (the owner's calls, Nov 1): a whole walk,
  a walk's photos, videos and memos (the walk stays), or one moment. A walk's
  actions are its More (⋯) button on its home-sheet row (walks list and a
  day's timeline) and on its replay card (`WalkActions`). A moment's is Delete
  in the capture viewer's More (⋯) menu, wherever the viewer opens. No
  Storage screen.
- **As if it never happened:** a deleted walk takes its trace, pauses,
  captures and files, summary, visited and area rows (areas no walk uses go),
  finds, reminders, marks and `explored:<walk>`; later walks' new streets are
  recounted (`recountNewStreets`). A deleted moment takes its reminder and its
  find. Removing a walk's media keeps its finds (`keepFinds`). Offered places,
  checklists and storefront areas never move.
- **A pin is the walker's own place, not part of a walk** (decision 0277, PN8): `deleteWalk`, `deleteMoments` and `purgeDerived` never touch a pin, and a walk's confirm and pill say nothing of it. Removing a pin is its own kind (`DeleteSpec` `{ type: 'pin' }`, toast "Pin removed") through this same Undo window.
- **Threads follow the moments** (decision 0104): `deleteMoments` and `deleteWalk` also delete the memberships and reply links of the moments they delete and dissolve a thread left with fewer than two, in the same transaction. Deleting a thread (`threads.deleteThread`) uses this same Undo window and deletes no moment.
- **Storage:** `db.deleteWalk` and `db.deleteMoments` (a moment with every piece; decision 0123), one transaction each
  (web: any error aborts it, `atomically`). Rows go first, then files
  (`removeMedia`: each ref, plus a whole walk's `walks/<id>/` folder; never
  `walks/moments/`). A file that fails to delete is left behind, never a row
  without its file. `filesOf` skips `THUMB.none` and `data:` refs.
- **Undo waits for the owner** (`deletion/pending.ts`, pure; `deletion/runner.ts` stores; `deletion/index.ts`
  wires them; UC1-UC6, UC13, decision 0113). A delete hides its ids at once and is stored only when the pill's
  Close is tapped (`dismiss`), another delete starts, a thread write begins, or the owner leaves the screen (`flush` on every route change in `_layout.tsx`, the owner's call in the audit); never on a timer, never on going to the background. A stored removal unhides its key, and meta holds the list of jobs not yet stored. The
  waiting delete is data (`DeleteSpec`), kept in meta `pending_delete`, so a killed app stores it at the next launch
  (`resume`, no pill). A moment, a thread and a removal from a thread act with no confirm; a walk and a walk's
  media still ask (`ConfirmCard`, D4). A removal hides `thread/moment` (`membershipKey`). Ids stay hidden after they went, so a screen's stale
  list never shows them. A failure unhides them and says "Couldn't delete."
  - Every screen that lists walks or captures filters by `useHidden` /
    `useVisible`: the home (walks, rows, summaries, capture rows), the walk
    screen (its captures, which also feed Explore, and memory pins), the
    replay (captures and the card's counts via `summaryLess`), the day screen
    (pins) and the viewer itself.
  - `UndoToast` renders in each screen and in the viewer; only the newest
    mounted one shows (a phone's Modal hides what the screen draws).
  - The home reads again when a delete reached storage (`useOnDeleted`).
- **An empty walk is dropped at Stop** (EW1-EW12, decision 0187): both stop paths call `session.endWalk`, which stops the walk and asks `emptyWalk/shell` whether it holds nothing (core `isEmptyWalk`: no moment, pause, still or gap, read fixes all within 15 m; no read fix means kept; the pause still open at Stop is not counted, `pausesKept`, decision 0220). A drop skips the replay and is a `volatile` delete: Undo waits as in 0113, but it is never saved to `pending_delete`, so a kill restores the walk, and the route change Stop causes does not flush it (`holdNextFlush`, once). The pill says "Walk not kept.".
- **Never dropped mid-save** (`tend tabs T35`, decision 0227, the owner: "Shape + never drop mid-save"): `dropEmpty` keeps the walk, and the replay plays, whenever `memoGate.underWay()` (a memo recording or being saved, a photo or video being kept, a Stop pinned through a save by `stopEnd`) or `unsaved.retrying()` (a held capture's Retry) holds before the walk's rows are read or after; uncertain means kept (EW6). What lands after the stop has its walk. **A walk's delete waits for its saves** (`tend tabs audit 49`, decision 0227, the owner: "Becomes a loose moment"): the runner waits up to `WALK_SAVES_WAIT_MS` (10 s) for the memo saves and kept photos under way into the walk (`memoGate.savesOf`, each save naming its walk); those that end in time go with it, and one that lands after is moved to a loose moment (`walk_id` null). A kill between that late row and its move leaves a row of a deleted walk: the owner's accepted gap.
- **After the audit (Nov 1):** 13 findings, 8 fixed.
  - The recount counts named streets only (`isNamedStreet`, shared with
    `finish.ts`).
  - `saveSnap` writes nothing for a deleted walk, and takes its counts from
    the capture rows inside its transaction (`countsOf`), as `deleteMoments`
    does. A delete overlapping a snap can't leave a count off.
  - Explore re-reads finds after a delete.
  - Memory cards and "What happened here" skip what waits in Undo.
  - The viewer's Save and Delete share one More (⋯) menu, so its row fits
    320 px.
  - The pill names the kind ("Photo deleted"), shows an earlier delete's
    failure beside a newer Undo, and is announced on iOS. On the walk screen
    it sits at the top, clear of the voice memo's Undo.
  - Walk actions close on Escape on the web (react-native-web's Modal doesn't
    send it). Cancel shows in every state, and More is disabled while old
    walks are being placed.
  - Regression tests: `deletion.test.ts` (audit 1, 3, 10). The snap guard,
    moment finds, Explore and memory filtering are covered only by the e2e's
    flow and typecheck.
- **Deferred:**
  - A phone's leftover files after a failed delete (no sweep yet).
  - A thumbnail finishing after its moment went leaves its file.
  - A reminder check already running can write a recall back for a capture
    deleted mid-check, and a moment waiting in Undo can still fire.
  - A day replay's "Watch again" still stops at a moment deleted during it.
  - The replay card and the home's finds and checklist counts lag a delete
    until read again.
  - Native legacy `file://` refs from an old container leak on moment and
    media deletes (a walk delete removes its folder).
  - The home's reload after a delete reruns its whole load.
  - A notification already shown for a deleted moment opens nothing.
- **The confirm's two actions stack below 340 px** (tend deletion 1, `confirmActions` in `deletion/core.ts`): a row
  holds "Delete walk" on one line only from about 340 px, so narrower the confirm goes on top and Cancel beneath, as
  iOS alerts ("Cancel buttons are typically on the leading side of a row or at the bottom of a stack") and Material
  dialogs ("Confirming actions appear above dismissive actions") stack theirs. The `deletion` journey checks it at 390
  and 320.
- The stacked order's sources, both read: `docs/research/ui-references.md` A2 (HIG Alerts, read Nov 18; Material dialogs).
- **Native** (unverified on a device): the SQLite deletes, file and folder
  removal, `Directory.size`, the Undo pill over the viewer's Modal, the
  background commit, and `router.dismissTo` right after the actions Modal
  closes (iOS can drop a navigation during a Modal's dismissal).
