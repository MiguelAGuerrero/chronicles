<!-- Repo first: from the owner's proposal G20 (docs/STATUS.md, "Next evolutions"; filed 2026-12-01 from the owner's /investigate), answered
     yes in person (investigate, 2026-12-01: "Right as the line came back", "Hold the pin until the fixes agree", "Queue it for a /tend inbox
     build (Recommended)"; and, 2026-12-02, its two Open lines: "Yes, once (Recommended)", "Yes, hold the read too (Recommended)"), built
     under `/tend inbox G20 yes`. Not a tab of the concept doc: it holds a moment's place to MS3 (set once, late) in the one case the build
     breaks it. -->

# A capture is placed from fixes that agree (AF)

Dec 2, 2026 · the owner

The owner, Dec 1 (/investigate): "There is a bug here. Notice where the note was placed, and notice where I was. It placed it on the other
side of the river rather than my current location. I was never on that side, so something got out of sync." The note was begun "right as
the line came back" after a gap.

The brief is `docs/research/capture-off-the-walker.md` (what the owner saw, the four causes ranked, the code's `file:line`s, the calls);
this slice builds G20's seven criteria and no more. A note, photo or memo made on a walk is stamped with the newest kept fix when that fix
is under 15 s old, and the trace then throws that fix away when three later fixes agree with each other and not with it; or, with no fresh
fix, it asks for a position of its own and writes it over its place with no check against the line. Here a capture is placed only from a
fix the trace has corroborated: three fixes that agree (`REANCHOR_AFTER`).

Nothing new for a person to do: no control, no screen, no setting and no word. A pin that sat where the walker never was sits where they
were, or waits a few seconds and moves once.

## Vision

```
Idea: A note, photo or memo made on the walk screen in the first seconds after recording resumes from a gap is not stamped with the first fix back. It is placed once three fixes agree, at the corroborated fix nearest its time, and the pin never stays at a fix the trace later drops.
Verb: honour. A moment arrives whole with its place, and a pin that sits where the walker never was is a moment without its true context.
Touches: Always "A moment carries its context"; Always "Moments and the trace are truth"; decision 0036 (no new reading, no tracking); MS3 (a moment's place never moves: set once, late). No Never line touched.
Verdict: aligned
Shape: as asked, with one limit: placed late, never moved after it is placed. Until the fixes agree the pin shows at the last corroborated position; if none ever agrees it stays unplaced, as a capture with no fix is today, for the trace to place by time.
Precedent: AllTrails and Strava place from the photo's own geotag (unverified); COROS, GPSTuner and Lightroom place by timestamp along the track (unverified); none checks a bad first fix.
Criteria: see below.
Open: none (both answered by the owner, in person, 2026-12-02: "Yes, once (Recommended)" and "Yes, hold the read too (Recommended)").
```

## Decisions

The owner's calls, in order (decision 0280, `docs/decisions/`):

- **"Right as the line came back"** (the owner, 2026-12-01): when they began the note, which fits causes 1 and 2 of the brief and not a long
  steady walk.
- **"Hold the pin until the fixes agree"** (the owner, 2026-12-01; the run had recommended "the line wins"): a capture made before its
  stretch holds three agreeing fixes is not stamped with the first fix back; it is placed once they agree, at the corroborated fix nearest its
  time.
- **"Queue it for a /tend inbox build (Recommended)"** (the owner, 2026-12-01).
- **"Yes, once (Recommended)"** (the owner, in person, 2026-12-02), the first `Open:` line: may the pin settle. A capture made in the first
  seconds is drawn at the last corroborated position and moves once, to its place, a few seconds on; never again (AF2, AF3).
- **"Yes, hold the read too (Recommended)"** (the owner, in person, 2026-12-02), the second `Open:` line: no one-shot read while the stretch
  is uncorroborated, the late placement from the line instead (AF1).
- No decision is amended: no location read is added and nothing is tracked (0036), and MS3 holds, since a place is set once and late.

The owner's three answers at the plan's review (in person, 2026-12-02; the steward's "Silent" questions):

- **"Leave Stop's rule (Recommended)"**: a capture made mid-gap is placed live at the corroborated fix nearest its time (one end of the
  gap), and a capture still unplaced at Stop is placed by the trace at its time as today (`moment.ts`, `placeAt`, the line interpolated).
  Stop's placement is outside the slice.
- **"Keep one read when no fix has ever arrived (Recommended)"**: a walk that has recorded no fix at all has no line to wait on, so its
  captures keep today's one read (AF6).
- **"Placed after Resume, else at Stop (Recommended)"**: a capture held when Pause is tapped stays held; the first corroborated fix newer
  than it, after Resume, places it, else Stop's trace does (AF3).

- **"A: rewrite the step (Recommended)"** (the owner, in person, 2026-12-02, at the diff's review): the build moved one shipped check, the
  `unsaved` journey's "tend replay T51" ("Place it by its time", Nov 20), whose first clause said a memo begun in a gap is stored with no place;
  the step is rewritten to the new behaviour (placed live at the corroborated fix nearest its start, still not at the path's end), and the
  stored-with-no-place case is held by a unit test of a stretch that never agrees (AF6).

How the build reads "uncorroborated" (the steward ruled it a reading inside the owner's second answer): a capture on a recording walk is
placed at once only by a corroborated kept fix under 15 s old (`FRESH_FIX_MS`, unchanged); with none, once the walk has recorded a fix, and
not paused, it is held, wherever the stretch stands (a first fix back, two fixes, a gap with no fix yet, the first seconds after a first
fix). Carve-outs, named: a **paused** walk keeps today's way (no recorder is running to agree with, and a capture made on a café table is
placed by where the phone is), so a capture made while paused within 15 s of a first fix back is stamped from the pause's last corroborated
fix as today, and a read made while paused is unchecked against the line, both as before; a capture begun on a **place's card** keeps the
stamp's place exactly as before and is never held (CA2-CA4); a piece added to an open moment takes no fix (MS3).

## Mock-up

Not needed: nothing new is drawn (decision 0259, `.claude/skills/mockup.md`, "When one is needed": no new screen, sheet, dialog, flow,
transition or component, no regrouping; G20 filed "Mock-up: not needed"). The one thing a person can see differently is where a pin sits
for a few seconds, and that is a position on the map the app already draws.

## How adjacent apps do it

The job: a photo, memo or note taken on a recording sits where the walker was, and never off the line. As
`docs/research/adjacent-apps.md`, "A capture's place against the recorded line", records them (Dec 1, all unverified: the help pages
answered 403).

- **AllTrails**: a photo taken with the phone's own camera is placed from its embedded location ("If your phone's camera app saves location
  data with those photos, their locations can appear on your activity map as red dots"); nothing found says it is matched against the
  recorded line by time. Source: observed Dec 1, 2026, in a search summary of support.alltrails.com, "How to take photos while navigating" (the page answered 403).
  **Unverified**.
- **Strava**: a photo is placed from its geotag, not its timestamp; users report a photo "from somewhere I wasn't" when the tag is wrong,
  and ask for timestamp matching. Source: observed Dec 1, 2026, in user reports found by search (a cyclechat.net thread, a Reddit thread, dcrainmaker.com);
  no Strava page read. **Unverified**.
- **COROS, GPSTuner and Lightroom Classic with a GPX file**: place a photo by its timestamp along the recorded track, the fix people use for
  a wrong geotag. Source: observed Dec 1, 2026, in search summaries (support.coros.com answered 403). **Unverified**.

None is recorded as checking a bad first fix after a gap. This shape applies the timestamp apps' rule live (place from the recorded line,
at the corroborated fix nearest the capture's time) and departs from the apps found in holding the pin until the line is sure; the departure
is the owner's choice ("Hold the pin until the fixes agree") and costs nothing on screen. The counter-example is the first family: the
geotag, here the first fix, which is the bug.

## Every surface (decision 0167)

From the code (`grep -rn "useCaptures(" src`, `grep -rn "stampFor\|pos.current.here" src`):

- **The walk screen** (`app/walk.tsx`, `useCaptures` with the keeper's `live`): the camera, the mic and the pencil of the stack, the
  note page, a photo's editor and every capture's pin on the walk's map: AF1-AF7.
- **The recording bar** (`components/RecordingBar.tsx`, `useCaptures` with the same keeper's `live`, on every other tab): the same
  captures by the same walk, placed by the same rule: AF1-AF7.
- **The journal's open line** (`components/journal/OpenLine.tsx`, `WalkLine`'s walk object from the keeper's `live`): the same stamp, the
  same defect; wired like the bar (eight source files in all, inside the tripwire): AF1-AF7.
- **Explore's place offer** (`lib/explore/useExplore.ts`, `offerAfter`, fed by `walk.tsx`'s `onKept`): reads a moment's place once at
  keep time and offers the places within 30 m of it, so a held pin must not feed it: AF8.
- **The planner's and the outing page's capture** (`components/planner/PlannerCapture.tsx`): a position the page reads for itself, no
  live line: unchanged.
- **Respond** (`components/threads/ReplyDock.tsx`, no position) and **the ready screen's moment bar** (`components/MomentBar.tsx`, no walk):
  unchanged, each makes its own one-shot read as today.
- **The walk's other views of a held capture** (`lib/captureBus`): told of the place when it is made, as the one-shot read tells them
  today (NV9).
- **After Stop** (`lib/finish.ts`, `placeMoments`; `lib/moment.ts`, `placeAt`): a capture still unplaced is placed by the trace at its time
  as today; one placed is left as it is (MS3).

## Criteria

G20's seven, in its words with the owner's answers to its two `Open:` lines built in, numbered with the slice's prefix. A capture's
"stretch" is the unbroken run of kept fixes it falls in (a gap over a minute, a pause or a ride ends one); a fix is **corroborated** when it
belongs to a run of at least three that agree (`REANCHOR_AFTER`, the filter's own rule), which is when the filter would keep it whatever
comes next.

1. **AF1** A capture on a recording walk that has recorded a fix, made while no corroborated kept fix under 15 s old is at hand (the first
   fix back after a gap, two fixes in, a gap with no fix yet), is stamped with no fix and asks for no one-shot read (`locateOnce`),
   whatever kind it is (a photo, a video, a memo, a note, a line begun in the journal's band). A paused walk is as today: its capture
   takes a corroborated fix under 15 s old, else its own one read; so does a capture begun on a place's card (AF7).
2. **AF2** Until its place is made, its pin shows at the last corroborated position, or none when the walk has no corroborated fix yet:
   never at a fix the trace has not corroborated; the held pin does not move until it is released (AF3), however many fixes arrive.
3. **AF3** When a corroborated kept fix newer than the capture arrives (the third that agrees), it is placed once, at the corroborated
   kept fix nearest its time, written to its row and told to the walk's other views; the pin moves once, there, and its place never
   moves after. A capture held when Pause is tapped stays held: the first corroborated fix newer than it after Resume places it, else
   Stop's trace does.
4. **AF4** A fix the trace drops by re-anchoring is never any capture's place. A unit replay of the gap (a walker at one fix a second for
   two minutes, five minutes with no fix, a first fix back 200 m to one side at 35 m accuracy, then fixes at the walker's true place, one
   a second) places a capture begun at +0 s, +1 s, +2 s or +3 s after the first fix back at a fix of the walker's own line (within 30 m
   of where the walker was) once the fixes agree, and one begun during the gap at the corroborated fix nearest its time, one end of the
   gap; on the base it fails, for each begun in the first three seconds, because they are stamped with the dropped fix. On the web
   build at 390 x 844 with the harness's mock GPS the same sequence shows a note begun in the first two seconds with its pin at the last
   corroborated position, or none, never 200 m to the side, and its stored row with no place; three fixes later its pin is at the
   corroborated fix nearest its time, within 30 m of the walker's dot and on its side, and its row holds that same place; and after
   Stop the replay draws the note on the walked line.
5. **AF5** A capture made when a corroborated kept fix under 15 s old is at hand (a walk going on with fixes coming) is placed at once at
   it, as today: the save never waits on GPS.
6. **AF6** A capture whose stretch never agrees (no corroborated fix newer than it ever arrives: a stretch of one or two fixes, fixes that
   jump, a recorder that does not come back) stays unplaced, pinned at the last corroborated position or none, and is placed by the trace
   at Stop as a capture with no fix is today (MT5). A walk that has recorded no fix at all keeps today's way for its captures: each reads
   its one position (the owner: "Keep one read when no fix has ever arrived").
7. **AF7** Its time, kind, content, walk, thread and reply are unchanged; the stamp of a capture with a corroborated fix, of a piece
   added to an open moment, of one begun on a place's card (never held: it keeps the stamp's place as before), and of a capture on a path
   with no live line (a moment outside a walk, Respond, the planner) is exactly as before; and nothing is said, set or counted that was
   not: no new word, control, setting or count.
8. **AF8** Explore's place offer ("did you find ...", after a moment kept near a place) is never made from a held pin: a held capture is
   offered once it is placed, from its place, or not at all.
9. **AF9** A held capture outlives the screen that kept it: the walk's held captures are the walk's, not one screen's, so a note held when
   the walk is minimized, or kept from the bar, is placed when the line agrees whichever of the walk screen, the bar or the journal's line
   is on screen then (a screen gone places nothing and loses nothing).

Done when (G20), on the web build at 390 x 844 with the harness's mock GPS (a test harness only): the walker walks, the fixes stop for
five minutes, the first fix back is 200 m to one side at 35 m accuracy and the fixes after it are at the walker's true place: a note begun
in the first two seconds shows its pin at the last corroborated position, or none, never 200 m to the side; three fixes later the pin is at
the corroborated fix nearest its time, within 30 m of the walker's dot and on its side; after Stop the replay draws the note on the walked
line. AF4's journey is this, and its unit replay holds it without the browser.

## Amends

- Nothing in `specs/` or `docs/decisions/`. MS3 ("a moment's place never moves: set once, late", `specs/moment-stacks`) holds: the place is
  set once, late. What changes is what a held pin shows meanwhile, which the stored row never held (the row has no place until it is made).
- `.claude/rules/captures-and-media.md` gains one line (this run's, a rule the build makes true).

## Not in this slice

- The planner's and the outing page's capture (`PlannerCapture.tsx`), which read a position of their own and no live line.
- Stop's placement (the owner, "Leave Stop's rule (Recommended)"): two notes made in one gap can sit one on the walked line (placed live at
  a gap's end) and one on the dotted link (placed at Stop by the trace at its time).
- A coarse one-shot read checked against the line (the brief's option for cause 2 without holding the read): the owner chose to hold it.
- Any change to what `readTrace` keeps, to `REANCHOR_AFTER`, the 60 s gap or the speed gate: a derivation change, not asked, no `SNAP_RULES`
  bump (`readTrace`'s walked and ridden fixes are the same).
- The first seconds on a phone: what an iPhone or an Android phone delivers after a lock has never been seen (`docs/NATIVE_UNVERIFIED.md`).

## Tests

Unit, in `src/lib/__tests__/walk-screen/agreeingFixes.test.ts` (feature `walk-screen`; the recording and rides features' own tests stay
as they are): AF4's replay of the gap through the live hook's own reading (`readTrace`, `keptFixes`, `lineOf`, `stampFor`, `placedNow`),
AF1 (`stampFor` on a recording walk with no corroborated fix, paused or not, with a place), AF2 (`knownPlace`), AF3 (`placedNow`,
once, across a Pause), AF5, AF6 (the walk with no fix ever reads once) and AF7 (`stampFor`'s old shapes by deepEqual), AF8 and AF9 (the
walk's registry, `heldFor`, shared by the screens; a source scan that every `useCaptures(` on a walk path passes `line`, shown to fail
on a mutation). Journey `capplace` (new, `scripts/e2e/journeys/capplace.js`): AF1-AF4 in
the browser, with the page's clock moved on with the fixes as `hidden` does. The `walk` journey (E-walk-screen-2 to -4) and `launch` run
as the plan says.

## Record

Built 2026-12-02 under `/tend inbox G20 yes`, tests first by history (`check:test-first`: 9 of 9). Eight source files: `geo.ts` (`FixFilter.sure`),
`rides.ts` (`ReadTrace.sure`, `Line`, `lineOf`), `pieceStamp.ts` (`stampFor`'s line, `knownPlace`, `HeldBook`, `holdIn`, `forgetIn`, `placedNow`),
`useLiveTrace.ts` (`LiveTrace.line`), `useCaptures.ts` (the stamp's `held`, the walk's `heldBook`, `placeLate`, `onPlaced`),
`app/walk.tsx`, `components/RecordingBar.tsx`, `components/journal/OpenLine.tsx` (each passes `line`; the walk screen also holds the place offer
back until `onPlaced`). No dependency, native code, migration or derivation bump (`readTrace` returns the same walked and ridden fixes).

Tests: `src/lib/__tests__/walk-screen/agreeingFixes.test.ts` (12: the replay of the gap at +0 to +3 s and during the gap, AF1, AF2, AF3 once
and across a Pause, AF5, AF6, AF7, AF8 and AF9 by source scan and registry; each seen failing with its wiring undone: the filter's `sure`
emptied, the line left out of `stampFor`, `line:` taken out of the bar) and the `capplace` journey (10 checks on the web build: a note made
mid-walk is placed at once; a note begun as the line comes back, after five minutes with no fix and a first fix 200 m to the side at 35 m,
is kept with no place and asks for no `watchPosition`, no pin is at the dropped fix; three fixes later its row holds a place within 30 m
of the walker, on its side, and its pin is within 30 m of the dot; the place never moves; a second note held across a Minimize is placed
with the bar in front; after Stop the replay opens and the place is unchanged). With `line:` taken out of the walk screen the journey
fails at its second check (the note stored at the dropped fix, 200 m east); pictures `capplace-held-390`, `capplace-placed-390`,
`capplace-placed-320`.

What the build found, as a person meets it on the web: a held note's pin shows at the last place the line was sure of, grouped with the
pin made there before the gap, and moves once, to the walker's dot, about four seconds after the first fix back; nothing is said or drawn
that was not. `scripts/perf-walk.js`, three minutes, before and after: heap 25.4 to 29.2 MB and 25.5 to 29.4 MB, nodes 272 to 385 both,
`render:walk` 0.87 and 0.97 a second, `render:map` 0.80 and 0.77: no change.

Tests since the review: `agreeingFixes.test.ts` has 14 (the T51 case and the scan's mutation test added); `capplace` has 13 checks (a photo
begun as the line comes back: kept with no place, no `watchPosition`, placed once; with `|| s.held` taken out of `startLocating` it fails, the
photo stamped at the dropped fix); `unsaved` ran alone to its end (47 checks, both T51 checks green, the second 18.3 px from the end); under
`-j 2` it failed once at UN11 (a race, it passed alone). `npm test`: 4429 of 4430 (one todo, TF27 not mine). The held state at 320 x 640
(`capplace-held-320`): the grouped pin at the line's old end peeks out from behind the Minimize chevron at the top left, and the "Add to this
moment" pill wraps three and two (already in `docs/DEFERRED.md`); no control is covered by a pin.

## The diff's review (2026-12-02)

The auditor (conditional) and the ux-reviewer (no high or medium), one round: 2 accepted, 9 deferred, 0 rejected.

- audit 1 (the auditor's 1; Regression: e1c52cbe the memo of T51 was stored with no place; the owner's "A: rewrite the step (Recommended)",
  decision 0280): the `unsaved` step rewritten to the placed memo, and a unit test of a stretch that never agrees reaching Stop unplaced.
- audit 2 (the auditor's 2 and 3, one test-hardening fix): the walk screen's source scan matched the word in a comment (now the property on the
  call with its comments stripped, shown to fail on the screen without it and on snippets); a photo made as the line comes back goes through
  `capplace` (the journey fails with `|| s.held` removed).
- Deferred, `docs/DEFERRED.md` (`[loop]` low unless said): the second walk's line not reset (auditor 4), a paused walk's capture stamped from the
  newest fix (5), a lone jump `settleJitter` drops (6), a failed late write not retried and Stop's `placeMoments` overwriting one (7, narrow),
  the four-hour cost unmeasured (8), the journey's AF2 positive half and the bar's and journal's held captures (9), Route here and Open in Maps on
  a held note's provisional pin (ux 1), a held pin lost to a remount (ux 3), and the toast "Note saved here" (ux 2, `[owner]`: the words are theirs).
- Lens 0: E-walk-screen-2 met by `walk`'s N12; E-walk-screen-3 and -4 not met (their checks cannot fail: the strip's distance alone; a
  `check(true)` after the wait, already in `docs/DEFERRED.md`); E-walk-screen-5 not judged. Nothing drafted or amended.
