---
paths:
  - "src/lib/__tests__/walk-screen/{addPill,discardStays}.test.ts"
  - "src/app/walk.tsx"
  - "src/components/walk/{CaptureStack,AddToMomentPill,PlaceCaptureRow}.tsx"
  - "src/components/{MomentBar,MemoryPreview}.tsx"
  - "src/lib/{useCaptures,memoGate}.ts"
---
# Walk screen: the capture stack and the memo

The walk screen's capture stack, its pills, the Add to this moment pill and the voice memo, with the discarded memo's pill. The ready bar and its drawer are in `walk-screen.md`; Stop, the strip and the navigation bar are in `walk-strip-and-nav.md`. The codemap is in `docs/ARCHITECTURE.md`; the decisions and their history are in `docs/decisions/`.

- Capture controls are one component, `CaptureStack` (`components/walk/CaptureStack.tsx`), given ids
  and handlers: `moment-*` on the ready screen (moments, `MomentBar`), `cap-*` on the walk. Time,
  distance, Pause and hold-to-stop stay in the thin strip at the very bottom, at its right end.
- Why low and at the right edge: Hoober's touch research puts the most accurate taps near the centre
  and the least at the edges and corners, which is why the row was centred (0008). The owner chose
  AllTrails' look instead (Nov 3, 0076): AllTrails floats its map controls at the right edge, as Google
  Maps does at the bottom right. The stack keeps them low, above the strip, out of the corners.
- Captures are pins on the map, on the walk screen and on the replay card. The map
  groups them itself by screen distance (`useZoomPins`: pins within 44 px at the
  current zoom share one, showing the count), so they never pile up when zoomed out.
  Pins are anchored at their stem's foot, so the walker's dot stays visible. Tapping
  a pin opens its captures in `CaptureViewer`.
- While a voice memo records, Stop & save takes the mic's own slot. Discard is
  smaller (48) and in the camera's slot, and it is undoable for 5 s. The pulsing timer sits beside the
  mic's slot, left of the stack (`voice-timer`). A memo under 1 s of wall-clock time is dropped with a
  "Too short, not kept" toast. A memo that fails to save offers Retry. Leaving the screen mid-memo
  saves it: the walk's Minimize is disabled mid-memo, the ready screen's chevron closes and the memo is
  finished as `useCaptures` unmounts.
- Pills (voice Undo, Retry, a moment's toast) sit left of the stack, just above the
  strip (`at.pills`), right-aligned, so the stack never moves under the thumb. Zooming keeps following;
  only a pan or a turn stops it (web; native can't tell zoom from pan yet).
- **The Add to this moment pill** (moment stacks MS1-MS6, decision 0123): `components/walk/AddToMomentPill`,
  in the pills on both states, shown while `momentPill` (`lib/momentPill`, the reducer `lib/openMoment`) has a
  moment open. Two screens wire it: the ready screen's `CaptureRow` (`MomentBar`) and the walking `walk.tsx`;
  each passes `onKept` to `useCaptures` (a new moment opens it, a piece keeps it) and `into` to its camera, memo
  and note. Never pass a press handler straight as `onPhoto={photo}`: the event would arrive as `into`. The
  walked trace feeds `momentPill.walked` from `live.here`; a walk's id changing, blur and unmount close it. The
  viewer's Add to this moment is `momentPill.ask(kind)`, run by the screen beneath (it holds the camera).
- **Mid-memo the camera keeps its slot** (`tend walk-screen T44`, decision 0233, "Camera stays", amending NR10; this line, not the one on Discard "in the camera's slot" above, says what ships): Stop & save in the mic's slot, the camera in its own (spoken "Add a photo to this memo"; photos only, since a video would want the microphone the memo holds), the note's slot empty (the owner's "Stays empty", decision 0261), and Discard (48) then the timer in one row beside Save, left of the stack, Discard the farther from Save. A photo taken then follows the memo, never the camera's own target (`photoMidMemo`, `memoJoins` in `lib/pieceStamp`; audit 22): into the moment the memo was begun for, or kept as the moment, finding the memo's place, that the memo joins through MS2's `into` when saved. The moment's time and place are the photo's, the memo a piece with its own earlier time, sorted first (the owner's "Keep the photo's", 0261), so a moment's anchor is the piece holding its id, never `pieces[0]` (Split out, audit 21). Save, Discard, Stop and Pause stop the recorder at the tap; keeping the memo then waits for a photo still being kept at most `PHOTO_JOIN_WAIT_MS`, matched by the memo's start time (audit 24), so they are never split, except a photo whose save fails, held for Retry (kept as its own moment when retried). While a memo records the photo's editor (0240) waits until the memo is saved or discarded (the owner's "Editor waits", 0261; audit 20), and on Navigate's ready screen the toast and the held captures' pills are held back, as the walk holds its pills back (audit 23). The recording bar's own memo (BC2) still puts Discard in its camera's place (a `T` entry with the owner's yes).
- **A discarded memo's pill stays, with Undo and Close** (`tend walk-screen T48`, the owner's "Undo + Close, stays", decision 0233, amending 0008; this line, not "undoable for 5 s" above, says what ships): on the ready screen (`moment-voice-undo`, `moment-voice-close`) and the walk (`voice-undo`, `voice-close`), "Voice memo discarded" has Undo and a 44 pt Close (the delete pill's close glyph, spoken "Close, it stays discarded", `DISCARD_CLOSE_LABEL`), and stays until Undo, Close, the next capture kept on that screen (`add`, `addPiece`, once stored) or memo recording, never one only begun (a camera cancelled or refused, a note page closed empty; `tend walk-screen audit 29`), or the screen going; the memo set aside is let go then (`setAside` in `lib/media/memoSave`, no clock; `useCaptures`' `discardStays`). The recording bar, the journal's band and the planner draw no Close and keep `UNDO_MS`; every path lets the memo go as its screen goes. An e2e step that waited for the pill to leave by itself now taps Close. Not run on a device.
- **The recording bar's memo keeps its camera too** (`tend tabs T60`, decision 0261; this line, not "The recording bar's own memo (BC2) still puts Discard in its camera's place" in the T44 line above, says what ships): mid-memo the bar's camera stays where it is and Discard sits on the line before the memo's time, as `.claude/rules/recording-bar.md` says; BC2's own words are the owner's to change ("Open before the loop").
- **The recording bar and the journal's band now keep their discarded memo too** (`tend tabs T61`; this line, not "The recording bar, the journal's band and the planner draw no Close and keep `UNDO_MS`" in the T48 line above, says what ships): both pass `discardStays: true` and draw the Close. The planner's stack draws no discarded pill, so it keeps `UNDO_MS`.
