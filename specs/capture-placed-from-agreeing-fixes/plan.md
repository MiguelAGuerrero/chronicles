# Plan: a capture is placed from fixes that agree (AF1-AF7)

From G20 (the owner's yes, with both `Open:` lines answered in person, 2026-12-02), under `/tend inbox G20 yes`; the brief is
`docs/research/capture-off-the-walker.md`. Read by the steward, not held for the owner (slice `--from`). The spec's "Decisions" says how
"uncorroborated" is read: that is the first thing for the steward to rule on.

## The base it lands on

`node scripts/tend.js base walk-screen captures recording rides`, Dec 2:

- walk-screen lands on a rough base: two above low open (the latest sweep found no high and one medium, shipped no; DEFERRED: "At 320 px the
  'Add to this moment' pill's five buttons wrap three and two" (`components/MomentBar.tsx`), and "A photo whose save fails while a memo
  records is held for Retry apart from the memo"); it waits on the owner (an "Open before the loop" line about `specs/v0.5-places` N11; a fix
  the loop may not make about a count in a label); two unrated `[loop]` items; its latest sweep was not whole.
- captures lands on a rough base (a change since its sweep added a screen or a control: b97de33, 59f432c).
- recording and rides are unseen: nothing above low open (never swept).

A warning: the slice builds only AF1-AF7 and takes none of those on. It adds no screen, control, `onPress`, `Pressable`, `Switch` or
`TextInput`.

## Files (source: 8)

The entry names six source files; the seventh, `RecordingBar.tsx`, is the brief's own ("the recording bar's callers ... pass the new
argument"), and the eighth, `components/journal/OpenLine.tsx`, is the steward's 1 (accepted by the coordinator): the same walk's captures made
from another tab or the journal's line take the same stamp, so a capture there would still land across the river. Eight is not more than about
eight; a ninth (a new file) stops the run.

| File | Layer | Change |
|---|---|---|
| `src/lib/geo.ts` | core | `FixFilter` keeps `sure`, the times of the accepted fixes that belong to a run of `REANCHOR_AFTER` or more (`runLength`): a fix is flagged when its run reaches three (all three together, the run's two earlier fixes included), and each fix after it on arrival; the re-anchor flags the three it adds. The popped outlier is never in it. A third constructor parameter lets the reader share one set across its filters. Nothing accepted or dropped changes. |
| `src/lib/rides.ts` | core | `readTrace` collects each filter's `sure` into `ReadTrace.sure` (a `ReadonlySet<number>` of fix times; the same walked and ridden fixes, so no `SNAP_RULES` bump). New: `interface Line { sure: { at, t } \| null; paused: boolean; seen: boolean; placeAt(t): LngLat \| null }` (`seen`: the walk has kept a fix; with none, nothing is held and today's read stays, the owner's "Keep one read when no fix has ever arrived") and `lineOf(tr, kept, paused)`: `sure` is the newest corroborated kept fix (a scan back from the newest, normally one step); `placeAt(t)` is the corroborated kept fix nearest `t`, and null until a corroborated fix newer than `t` exists (the capture's stretch has agreed). |
| `src/lib/pieceStamp.ts` | core | `stampFor`'s `pos` takes an optional `line: { sure, paused, seen }`. Without it, paused, with no fix seen, or with a `place` (a place's card), exactly as today. With it, a fix seen, no place and not paused: a corroborated fix under 15 s old is the stamp's `at` (`locate: false`); none gives `at: null`, `locate: false` and `held: true`. New: `knownPlace(pos, held)`, the pin shown meanwhile (the last corroborated position when held, else `here` as today); `placedNow(held, placeAt)`, the held captures the line now places (each once, taken out of the registry as it is chosen). `held` is on the stamp only when true, so every old shape is the same value. |
| `src/lib/useLiveTrace.ts` | view | `LiveTrace.line: Line`, made at each publish from the trace as read (`lineOf(tr, kept, paused)`, `paused` from the walk's open pause), beside `here` and `lastFixAt`, which are unchanged: the dot, the line, the streets and every other reader of `here` see what they saw. |
| `src/lib/useCaptures.ts` | view | `opts.line` and `opts.onPlaced`; `onKept` gains a fourth argument, `held`; the stamp carries `held`; a held capture is kept with no place and registered in the walk's registry (a module-level map in this file, walk id to id to time, shared by every screen's hook, so a hook unmounted loses nothing: steward 3; `dropLine` takes an entry out); its pin meanwhile is `knownPlace`; it starts no one-shot read (`startLocating` returns on `held`, so the photo's own call after the permission is covered); when the line changes (an effect, through a ref) `placedNow` places each: `db.updateMoment`, the screen's own captures, `captureBus.patch`, once, and it leaves the registry. Any mounted hook with a line places the walk's held captures; one placed tells `onPlaced` (the walk screen's offer, AF8). A moment dropped meanwhile (`dropped`) is not placed; the app killed loses the registry and Stop's trace places it. Without `opts.line`, or without a walk, nothing here runs. |
| `src/app/walk.tsx` | view | passes `line: live.line` to `useCaptures`; `onKept`'s new `held` keeps `offerAfter` from being called for a held capture, and `onPlaced` calls it once the capture is placed (AF8). |
| `src/components/RecordingBar.tsx` | view | passes `line: live.line` to `useCaptures`. |
| `src/components/journal/OpenLine.tsx` | view | `WalkLine`'s walk object carries `line: open.live.line` into `useCaptures`. |

Not edited: `PlannerCapture.tsx`, `ReplyDock.tsx`, `MomentBar.tsx`, `lib/finish.ts`, `lib/moment.ts` (Stop's placement is as it was).

Docs: this spec and plan; decision 0280 (the owner's calls above); `.claude/rules/captures-and-media.md` (one line: a capture on a walk is
placed from corroborated fixes); `docs/PRODUCT.md` (the capture paragraph); `docs/research/capture-off-the-walker.md`'s `Status:` (built in
capture-placed-from-agreeing-fixes); `docs/NATIVE_UNVERIFIED.md` (the first seconds after a lock on a phone; a stretch that never agrees);
the spec's record. "Last tend" carries the steward's notes for the owner (E-walk-screen-3's words, E-captures-1's `Serves:`, a proposed E-walk-screen-6).

## Data

No new truth, no cache, no migration, no derivation rule (`SNAP_RULES`, `STREET_CODE`, `LANDING_CODE` untouched: `readTrace` returns the
same walked and ridden fixes, with a set beside them). A capture's place is still the moment's `lat` and `lon`, written once; the row has
no `held` column: held is a flag on the in-memory stamp, and a held capture is the stored moment with no place that the screen remembers
until the line agrees (the entry's engineering unknown: a flag on the stamp, not a column). A capture held when the screen goes is left
unplaced for Stop's trace placement, as a capture with no fix is today.

## Tests per criterion

| Id | Test | Name |
|---|---|---|
| AF1 | unit, core: `stampFor` with a line, a fix seen and no corroborated fix under 15 s old (the first fix back, two fixes in, a gap with no fix yet) gives `at: null`, `locate: false`, `held: true`, for every kind's stamp (the stamp has no kind: the hook's one `stampNow`); paused, or with a place: today's answer (`locate: true`); journey `capplace` asserts `locateOnce` (the page's geolocation read) is never called for the held note | `AF1: a capture with no corroborated fix at hand is held and reads no one-shot` |
| AF2 | unit, core: `knownPlace` is the last corroborated position when held, none when the walk has none, `here` when not held | `AF2: a held capture's pin is the last corroborated position, or none` |
| AF3 | unit, core: `placedNow` places a held capture once a corroborated fix newer than it exists, at the one nearest its time, and the second call places nothing; `placeAt` returns null until then; a capture held at Pause is placed by the first corroborated fix newer than it after Resume | `AF3: a held capture is placed once, at the corroborated fix nearest its time` |
| AF4 | unit, core: the replay of the gap through `readTrace`, `keptFixes`, `lineOf`, `stampFor` and `placedNow`, a capture at +0, +1, +2, +3 and during the gap: each ends within 30 m of the walker's true place, none at the outlier; the same replay on the base (the test file run against the base's `stampFor` with no line) stamps the outlier for +0 to +2. Journey `capplace`: the browser's sequence, the stored row, the shown pin, the dot's side, and the replay after Stop | `AF4: the replay of a gap ... never at the dropped fix` (unit); `AF1-AF4: ...` (journey `capplace`) |
| AF5 | unit, core: a corroborated fix under 15 s old stamps at once, `locate: false`, no `held`; the journey's walk before the gap places a note made mid-walk at once | `AF5: a capture with a corroborated fix at hand is placed at once` |
| AF6 | unit, core: a walk with no fix ever (`seen` false) stamps as today and reads once; a stretch of two fixes, then fixes that jump: `placeAt` stays null, `placedNow` places nothing, the capture is not in the stamp's place; `finish.ts`'s `placeAt` (`moment.ts`) places it by its time as today (`moment.test.ts`'s existing case holds) | `AF6: a capture whose stretch never agrees stays unplaced for Stop's trace` |
| AF8 | unit, core and a source scan: `onKept` is told `held`; `walk.tsx` calls `offerAfter` only for a capture that is not held and from `onPlaced` | `AF8: no place offer is made from a held pin; it is offered once placed` |
| AF9 | unit, core: the registry is the walk's, taken from by any hook (a capture added by one, placed by another, once); a source scan that each `useCaptures(` on a walk path (`walk.tsx`, `RecordingBar.tsx`, `OpenLine.tsx`) passes `line` and the three that have no line (`PlannerCapture.tsx`, `ReplyDock.tsx`, `MomentBar.tsx`) do not, shown to fail when one is removed (performance.md, "Testing a cost": it fails when it finds nothing); journey `capplace`: a note held on the walk screen is placed with the bar on screen (Minimize, then back) | `AF9: a held capture is the walk's ...` |
| AF7 | unit, core: `stampFor`'s old cases by `deepEqual` (existing tests in `captures/pieceStamp.test.ts`, `explore/captureAtPlace.test.ts`, `explore/tapToCapture.test.ts` pass unedited), with a corroborated line the stamp's keys are `t, at, locate, into, place`; a piece (`into`) takes no fix and no `held`; `place` is kept and never held | `AF7: the stamp of a capture with a fix, a piece or a place is as before` |

Each unit test is first a todo in its own commit (`check:test-first`), seen failing for the right reason on the base (the replay: the
outlier stamped; the rest: a missing export, as `pieceStamp.test.ts` loads its module), then wired; with its wiring reverted (the filter's
`sure` left empty, the line left out of `stampFor`, `placedNow` left uncalled) the replay and the journey fail again.

## The testing's size

**Flow** (`docs/TESTING.md`, "Size the testing to the change"): what a capture stores (its place) and the recorder's trace as a screen
reads it. Journeys: `capplace` (new, alone until green), `walk` (the long one: its captures are made on a moving mock walk, and E-walk-screen-2
to -4 are met by its checks), `launch` (the smoke), and each journey the grep below finds making a capture on a walk whose placement it
reads. Found by grep for `cap-note|cap-photo|cap-mic|bar-photo|bar-note|bar-mic` in `scripts/e2e/journeys/*.js` after the code, since
a mock GPS that moves no further than a fix or two (as the harness's static `geolocation` does) now leaves a capture held where it used to
read one fix: a journey that reads a pin on such a walk is made to push the fixes a walker would, never loosened. After pictures at 320 and
390 px of the capture's pin held and placed (the pin is on the map the screen already draws).

## Cost (`.claude/rules/performance.md`)

`readTrace` runs every two seconds over the walk's whole raw trace (n fixes: a four-hour walk is about 14,000). It gains one `Set` insert
per kept fix in a run of three or more (about n) per read: well under a millisecond at n = 14,000, against the read's sort and filters. No
whole-table read, nothing per frame. `lineOf` scans back from the newest kept fix to the first corroborated one (one step in a going walk,
at most the length of a gap's short stretch otherwise), once per publish; `placeAt` is a scan over kept fixes, run only for a held capture
when the line changes (seconds), never otherwise. `LiveTrace` gains one object per publish, which already makes a new state. `perfCount`:
nothing new; `scripts/perf-walk.js` is run before the first code commit and after the last, and its renders are reported (device only for
the phone). Other readers of `readTrace` (finish, replay, the gaps and the past lines) pay the same set once per read: the replay's read of a
long walk is run once in `scripts/perf-replay.js`.

## What is deferred, and why

Stop's placement (the owner's "Leave Stop's rule"). Everything in the spec's "Not in this
slice". No criterion is deferred.

## Native paths that will not run on a device

What a phone delivers in the first seconds after a lock (whether the first fix is a stale or a coarse one, how many it sends a second);
whether a stretch of fixes on a phone that sends slowly ever reaches three, leaving a capture unplaced until Stop. `docs/NATIVE_UNVERIFIED.md`
(`native item add`, under the walk screen's section). The web build shows both of them but the phone's own delivery.

## Screens and actions (one line each)

No screen or control is added or changed, and no word. The one thing seen differently is a pin's place for a few seconds, on the map the
screen already draws.

| Goal | How often, where | Control | Matrix row | How adjacent apps do the same action |
|---|---|---|---|---|
| Keep a moment where I was | every capture, the stack's camera, mic and pencil on the walk, the same three on the bar | unchanged | unchanged | AllTrails and Strava place from the geotag (unverified); COROS, GPSTuner and Lightroom by timestamp along the track (unverified); none checks a bad first fix |

**Where the owner will look first:** at the pin on the walk's map after a note made as the line came back: where they stood. Nothing is made
quieter; nothing is hidden. The default taken: a held capture's pin shows at the last corroborated position (the owner's "Yes, once"), or no
pin when the walk has none, never a loading mark.

## Against precedent (decision 0193)

The shape applies the timestamp apps' rule live and departs from the apps found (no app found checks a bad first fix or holds a pin until the line is sure). The reason is the
owner's ("Hold the pin until the fixes agree") and the Always line "A moment carries its context": an app that records places by a
geotag the line never confirmed; this one confirms it.

## The steward's review and the owner's answers (2026-12-02)

No breach (0 high, 4 medium, 6 low, 3 silent questions). Accepted into the spec and plan: 1 (OpenLine built: eight files), 2 (AF8), 3
(AF9, the walk's registry), 4 (the source scan, `capplace`'s `locateOnce` count, a bar case, the bus patch), 5 (AF4 and AF2 reworded), 7
(the carve-outs named), 8 (`seen`), 9 (the stored row in the journey), 10 (precedent wording); 6 by the owner's answer. The owner's three:
"Leave Stop's rule (Recommended)", "Keep one read when no fix has ever arrived (Recommended)", "Placed after Resume, else at Stop
(Recommended)". The steward's notes on lens 0 go to the owner in "Last tend": E-walk-screen-3's words ("no trace"), E-captures-1's `Serves:`
(none of Honour's question), and a proposed E-walk-screen-6 ("A person who goes out to notice, using the walk screen, would reasonably
expect a photo, a voice memo or a note made on the walk to be kept where they were standing, never at a position the line they walked does
not pass", check `capplace` within 30 m, Serves Honour), not drafted here (the cap of five lines is full).
