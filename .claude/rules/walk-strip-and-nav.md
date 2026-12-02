---
paths:
  - "src/lib/__tests__/walk-screen/{pauseReminder,stopCleanup,stopRetry,walkScreenError}.test.ts"
  - "src/app/walk.tsx"
  - "src/components/{Ticking,ConfirmCard}.tsx"
  - "src/lib/{useCaptures,memoGate,useLiveTrace,walkEvents,recordingBar,walkMotion}.ts"
---
# Walk screen: Stop, the strip and the navigation bar

The walk screen's strip and its actions (Pause, Resume, Stop), what Stop asks and waits for, the notices, the chip, the recorder's retry and the navigation bar. The ready bar and its drawer are in `walk-screen.md`; the capture stack and the voice memo are in `walk-capture-stack.md`. The codemap is in `docs/ARCHITECTURE.md`; the decisions and their history are in `docs/decisions/`.

- **Pause alone, then Resume or Stop** (decision 0220, AllTrails' pattern; fix walk-strip-buttons): the strip's actions
  (`walk-actions`, `flex: 1`) fill what the numbers leave. Walking: `strip-more` (a round 48 "…", "Walk settings" /
  "Lower the walk settings", `aria-expanded` for the web, which calls `raiseOptions` as the drag and a tap on the numbers
  do; never `walk-more`, a finished walk's More in Chronicle's list) and a wide `pause-walk`; paused: `resume-walk` (solid
  accent) and the held `stop`, half each, words only, Resume on the left. No … while paused (it does not fit at 320).
  Pills with no outline, 48 high (taller would move the row's middle off Start's, NR5), 4 px at the sides; below 360 the
  words are 14 px (`narrow`). Stop's busy state is the spinner alone (`quietWhilePending`, at every width; the recording bar's
  Stop too), "Stopping…" its spoken name. The walk journey measures an
  hour-long walk's numbers at 320 by writing them into the page and putting them back in the same task (React would not
  redraw them while paused). The recording bar keeps its own held Stop with no Pause (0048). The e2e reaches Stop with
  the harness's `toStop(pg)`, which pauses first; wait for `walk-actions`, never `stop`, to know the walk screen is up.
- Text is kept to a minimum. There is no header or "Recording" label, because the
  growing trace shows a walk is on. A status chip appears only when something is
  wrong: waiting for GPS, weak GPS, or not recording.
- **Stop asks the one holder** (unsaved captures UN5, UN13): `stop()` reads `unsaved.heldFor(walk.id)` when held,
  never `cap.held` from a render, warns while it holds an id not warned of (`stopWarns`, `stopWarning`), and the
  second hold calls `unsaved.letGo` (files removed, UN8) before `endWalk`. A memo lost at Stop (`lost`) is said
  first (`lostAtStop`). The memo pill is `held-memo` / `held-memo-retry` on both states; a held capture of the
  ready screen shows on the walk after Start and is kept as its own moment (UN4).
- **Stop waits as the bar's does** (unsaved-captures audit 2-4): `memoGate.kept()` and `unsaved.settled()`, at most
  `STOP_WAIT_MS`, before `heldFor`; `unsaved.ended` after `endWalk`. `memory` and `memoryView` are declared before
  `useCaptures`, whose `sayHeld` is off behind a viewer or a memory's card (audit 9).
- **The notice follows the walk's arrival** (capture-from-chronicle audit 1): Walk here and Start can
  show the screen before the keeper reads the new walk, so `WalkScreen` sets `arrivalNotice(params)`
  (`lib/readyNav`) when the walk first appears, not only as it mounts.
- A quick tap on Stop shows "Hold to stop the walk". Its word is "Stop"; its spoken name "Hold to stop".
- **The walk's notice sits in the minimize button's row** (the owner, Nov 4), level with it at the top
  edge, so the button doesn't move when one appears (NR6). The web's "keep this page open" is said once, on
  the ready screen's first launch (NR13), never as a walk's notice or by `startNotice`.
- **The chevron and the street chip are pinned to the top row** (Nov 5, the owner): the Minimize row is the
  first child of the top column and the "On <street>" chip is centred in it (`chipCell`, absolute, 44 pt),
  so a banner or an off-route chip below never pushes them down. **The navigation bar shares that row** (the owner, Nov 6: it kept drifting down; this supersedes "Minimize above the bar"): Minimize at the left, the bar filling the rest of the row, so the bar's top is the row's top. With the bar up, the street chip and any notice sit just under it. `launch` checks the bar level with Minimize; don't put anything above the bar. A notice takes the
  chip's place in the row, so the chip hides while one shows. Not run on a device.
- **The navigation bar is two rows inside the one blue bar** (`tend walk-screen T42`, decision 0233, "Two rows inside"): the arrow and the line, full width, up to two lines; under them "Open in Maps" (an outline, in words, not the `open-outline` icon) and "End" (the white pill), 44 pt, 12 apart, at the bar's end; the row wraps, so at a larger text size End drops under Open in Maps rather than pushing it out of the bar (`tend walk-screen audit 17`; the line keeps its two-line cap, the approved shape). About 104 px tall, so while navigating the Undo pill on this screen sits under the whole top column (its measured `topColH`, never above `NAV_BAR_H` before the first measure; `tend walk-screen audit 18`), not at the fixed `insets.top + 64`, and the Layers corner panel's ceiling grows with the bar (`walkClearTop` in `lib/layers/layout.ts`, audit 19). `walk`'s T42 check measures it at 390 and 320 with a long place's line. NH3's wording ("a 44 pt `open-outline` button") is the owner's to change. Not run on a device: larger and the largest text sizes are in `docs/NATIVE_UNVERIFIED.md`.
- **"Not recording" is a button** (QL19, Nov 3): while the recorder's status is an
  error, the chip (`status-chip`, "Not recording. Why?") re-raises the recorder's
  sticky notice (Open Settings on a phone; the web's message says where to allow
  it). The other chip states stay plain text.
- **A return to the front retries the recorder** (QL20): once per `resumed` change,
  with the status in error and the walk not paused (`retryRecorder`, pure), the screen
  calls `restartRecording(walkId)` (session.ts, the same `recorder.start` Resume uses,
  so location is asked again). The status listener raises the error notice only when
  the message differs from the last one raised (`raisedError`), so a failed retry's
  error → waiting → error keeps the chip quietly; the chip's tap bypasses the guard.
  Native's own AppState listener in the recorder may run on the same return;
  `startUpdates` is idempotent. Unverified on a device.
- **Time left in the navigation bar** (QL17, QL18): `timeLeftMs` from `lib/nav/eta.ts`
  with `live.distanceM` over the walk's moving time (as `WalkStats` counts it),
  refreshed by the screen's 5 s `now`; "< 1 min" under a minute. Every distance on the
  screen follows the units setting (`useUnits()` at the top, QL16).
