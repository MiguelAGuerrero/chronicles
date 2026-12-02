# A capture placed where the walker never was: investigation (2026-12-01)

From: the owner's /investigate, 2026-12-01: "There is a bug here. Notice where the note was placed, and notice where I was. It placed it on the other side of the river rather than my current location. I was never on that side, so something got out of sync." Queued as G20. Status: built in capture-placed-from-agreeing-fixes (AF1-AF9, decision 0280).

## What the owner saw

A phone screenshot of the walk screen, walking, 4:07, "1 h 18 min · 1.2 mi", a voice memo recording (orange mic in the island). Marks, one row each (files are where the code draws or decides it; rows from a rule file are marked so, and none of it has been seen on a phone by this run):

| Mark | What it is | Code |
|---|---|---|
| Navy dot with a grey cone, west bank | the walker's live dot and its heading cone | `lib/liveDot.ts` (`DotStore`), the cone in `.claude/rules/navigation.md` |
| Green line ending at the dot | the walked trace, `liveRuns` | `lib/rides.ts` `liveRuns` |
| Grey dotted line from the top-left cluster down to the green line | a gap: a stretch with no fixes, drawn as grey dots | `gaps/draw.ts` `gapLinks`, `GAP_LINK_DASH` (`.claude/rules/gaps.md`, "Drawing a gap's way") |
| Pencil pin on the east bank, about 200 m from the dot | the note's pin, a capture's place | `lib/pins.ts` (a pin per placed capture), `lib/useCaptures.ts` (where `lat`/`lon` come from) |
| Grouped pin (pencil, camera) at the top | two captures within 44 px at this zoom share one pin | `useZoomPins` (`.claude/rules/walk-screen.md`) |
| Brown line along the river, grey band "Lehigh River" | the base map's water and a path or rail along it | the base style, not the app's |
| Green ring and pink line at the bottom | the walk's hollow start (T16) and a way drawn in pink | `.claude/rules/map.md` (not read again for this brief) |
| Compass, undo-arrow, Locate on the right | the edge buttons: compass, Walk me back, Recenter | `.claude/rules/walk-screen.md`, "One geometry" |
| Note, mic, camera column | the capture stack (the mic is recording) | `components/walk/CaptureStack.tsx` |
| Strip: time and distance, "…", Pause | the thin strip, its settings button and Pause | `components/walk/ReadyBar.tsx` |

The picture shows no trace on the east bank and no fix there: the pin is the only mark across the river. That rules out the walker having walked there, and a note placed by time along the line (the dotted gap passes about 150 m west of it).

## Why it reads wrong

Ranked, most to least likely. The owner says the note was started "right as the line came back" after the dotted stretch, which fits 1 and 2 and not a long steady walk.

1. **A capture takes the first fix back after a gap, and the trace then throws that fix away; nothing reconciles the two.** (`file:line`, all read this run.)
   - `readTrace` splits the gated fixes at every gap over 60 s and runs a fresh filter per stretch (`lib/rides.ts:218-233`). The first fix of a stretch is accepted whatever its distance from the last one, because there is no earlier fix to compare with (`lib/geo.ts:149`, `!prev ||`). The only gate it passes is accuracy 50 m or better (`geo.ts:145`, `MAX_ACCURACY_M` 50).
   - The live screen takes `here` from the last kept fix (`lib/useLiveTrace.ts:174`). A capture stamps it if it is under 15 s old (`lib/pieceStamp.ts:21`, `FRESH_FIX_MS` 15 000; `lib/useCaptures.ts:204`) and stores it as the capture's place (`useCaptures.ts` `keepCapture`).
   - The next fixes agree with each other and not with the first: each is judged a jump from it (faster than 7 m/s). On the third that agree (`REANCHOR_AFTER` 3, `geo.ts:117`), the filter pops the lone first fix and re-anchors (`geo.ts:158-167`). The trace and the dot go to the walker; the capture keeps the dropped fix.
   - Reproduced on the real functions with a scratch script (not committed): 120 s walking south at 1 fix a second, a 300 s gap, a first fix back 200 m east at accuracy 35 m, then fixes at the walker's true place, every second. `here` is the outlier at +0 s, +1 s and +2 s after the gap and the walker at +3 s; a note begun in the first three seconds is stamped 200 m east; at +3 s the trace has dropped that fix (19 kept fixes become 20, the outlier gone). The recorder delivers a fix a second (`recorder/index.native.ts:109-112`, `timeInterval: 1000`), so the window is about three seconds; a phone that delivers more slowly after a lock has a longer one.
2. **A capture with no fresh fix reads one position of its own and never checks it against the line.** After a gap there is no fix under 15 s old until the recorder is back, so `stampFor` asks for one (`pieceStamp.ts:22`, `locate: !at`; `useCaptures.ts:217-223`, `locateOnce`). `locateOnce` takes the first fix of accuracy 50 m or better and not older than 15 s (`locate/index.native.ts:46-49`, `lib/locate/types.ts:30-34`), and `placeMoment` then writes it over the capture's place and tells the walk's other views (`useCaptures.ts:306-321`, `db.updateMoment`, `captureBus.patch`). Nothing compares it with the corroborated line. A coarse first read near a river bank (a cell or Wi-Fi fix) can pass at 50 m.
3. **The pin shown while the capture waits is the same unverified fix.** With no place stored, "pinned meanwhile at the last known position" is `pos.current.here` (`useCaptures.ts:276-278`), the fix of cause 1.
4. **Nothing later reconciles a stamped place with the trace.** The trace places a capture at stop only when it has no place (`useCaptures.ts` comment at 275-276); a grep of `lib/pins.ts` and `lib/places.ts` found no reader that compares a capture's `lat`/`lon` with the kept fix nearest its time. A place stamped once stays stamped (MS3, "the moment's place never moves"). The two truths, a moment's place and the trace (`docs/VISION.md`, Always: "Moments and the trace are truth"), can disagree for good.

Chosen on purpose, so the owner's to revisit and not a bug: a fix under 15 s old places a capture at once so the save never waits on GPS (decision 0036, `FRESH_FIX_MS`); the re-anchor after three agreeing fixes (decision of the filter, `geo.ts:117`); a moment's place is set once (MS3).

Never seen on a phone: what an iPhone delivers in the first seconds after a lock or a background gap (whether its first fix is a stale or coarse one, how many it sends a second), and whether the note on the screenshot was stamped by cause 1 or 2. The route here is reasoned from the code and one replay of it, not from the phone's own fixes. The raw fixes of that walk are in the app (the walk's "Share GPS log", `.claude/rules/recording-and-traces.md`), and would settle which cause it was.

## How adjacent apps do it

`docs/research/adjacent-apps.md`, "A capture's place against the recorded line", added this run. All unverified: the AllTrails and COROS help pages answered 403 to the fetch, so the lines rest on search summaries and user reports.

- AllTrails and Strava place a photo from its own geotag, not its time against the recorded line, and users report photos "from somewhere I wasn't" when the tag is wrong: the bug in this brief, in an app that records. Strava users ask for timestamp matching.
- COROS, GPSTuner and Lightroom with a GPX place a photo by its timestamp along the recorded track, the fix people use for a wrong tag.
- None is recorded as checking a bad first fix after a gap. The shape the owner chose (below) places a capture from the corroborated line, which is the timestamp apps' rule applied live. Precedent informs how, never what.

## Options

| # | Shape | Answers | Vision risk | Cost |
|---|---|---|---|---|
| A | Leave it | none | a pin across a river is a moment without its true context (Always, "A moment carries its context") | none; it stays possible after every gap |
| B | The line wins: when the trace drops a fix a capture was stamped with, move the capture to the kept fix nearest its time | 1, 4 | none; but the pin visibly jumps, and a capture's place then moves after being stamped (MS3) | `geo.ts` and `rides.ts` report dropped fixes; a reconciliation pass in `useCaptures` or `useLiveTrace` |
| C | **Hold the pin until the fixes agree** (chosen): a capture made before its stretch holds three agreeing fixes is stamped with no fix and placed once they agree, at the corroborated fix nearest its time; the pin shows at the last corroborated position meanwhile | 1, 3, and 2 if the one-shot read is held the same way | none: nothing new on screen, and the place is set once, never moved | `geo.ts` (the filter says whether the newest fix is corroborated), `rides.ts` (carried on `ReadTrace`), `useLiveTrace.ts` (a `hereSure` beside `here`), `pieceStamp.ts` (`stampFor` takes it), `useCaptures.ts` (the held capture, its late placement), `app/walk.tsx` (passes it); no native code |
| D | Gate the first fix after a gap harder (accuracy 20 m, or a speed check against the pre-gap position) | 1 | none | `geo.ts` only; but a real walk after a long gap (a bus, a walk in a car park) would be refused its first fix, and the dot lags |

Leaving it costs an occasional pin on the wrong side of whatever the walker has just come back beside; after a gap the three-second window and the one-shot read are both open every time.

## The owner's calls

Asked in this run (the owner present), with `AskUserQuestion`:

1. **When did you start the note?** Options: "Right as the line came back" / "Well after, walking normally" / "Not sure". Answer: "Right as the line came back". It fits causes 1 and 2.
2. **When the pin and the line disagree, which wins?** Options: "The line wins (Recommended)" / "Hold the pin until the fixes agree" / "Leave it". Answer: "Hold the pin until the fixes agree". (The run recommended B, the line wins; the owner chose C.)
3. **How should this go forward?** Options: "Queue it for a /tend inbox build (Recommended)" / "Run it as a /fix now" / "Just the brief, no entry". Answer: "Queue it for a /tend inbox build (Recommended)".

No decision is amended: the shape adds no location read and no tracking (0036), and MS3 holds (the place is set once, late). No decision record was written.

## The recommendation

Shape C (the owner's), sized **M**: one slice, about seven criteria, six source files, no native code, no derivation change (`readTrace`'s output is the same; one flag is added). It touches truth (a capture's place) and not cache.

`/vision` (run as a called skill):

```
## Vision
Idea: A note, photo or memo made on the walk screen in the first seconds after recording resumes from a gap is not stamped with the first fix back. It is placed once three fixes agree, at the corroborated fix nearest its time, and the pin never stays at a fix the trace later drops.
Verb: honour. A moment arrives whole with its place, and a pin that sits where the walker never was is a moment without its true context.
Touches: Always "A moment carries its context"; Always "Moments and the trace are truth"; decision 0036 (no new reading, no tracking); MS3 (a moment's place never moves: set once, late). No Never line touched.
Verdict: aligned
Shape: as asked, with one limit: placed late, never moved after it is placed. Until the fixes agree the pin shows at the last corroborated position; if none ever agrees it stays unplaced, as a capture with no fix is today, for the trace to place by time.
Precedent: AllTrails and Strava place from the photo's own geotag (unverified); COROS, GPSTuner and Lightroom place by timestamp along the track (unverified); none checks a bad first fix.
Criteria: see "Done when" and the entry.
Open: see below.
```

## Done when

The owner's observation restated as a check, on the same screen and the same question: on the web build at 390 x 844, with the harness's mock GPS (a test harness only): the walker walks, the fixes stop for five minutes, the first fix back is 200 m off to one side at 35 m accuracy and the fixes after it are at the walker's true place. A note begun in the first two seconds after the gap shows its pin at the last corroborated position, or none, and never 200 m to the side; three fixes later the pin is at the corroborated fix nearest its time, within 30 m of the walker's dot, on the walker's side; and after Stop the replay draws the note on the walked line. A unit replay of the same sequence (the scratch script of cause 1, made a test) holds it without the browser.

## What the slice will touch

- `src/lib/geo.ts`: `FixFilter` says whether its newest accepted fix is corroborated (its run holds `REANCHOR_AFTER` fixes). A new test in `src/lib/__tests__/` for the gap, the outlier and the three agreeing fixes.
- `src/lib/rides.ts`: `ReadTrace` carries the flag, and the kept fixes nearest a time (`nearestKept`, core) for the late placement.
- `src/lib/useLiveTrace.ts`: publishes `hereSure` beside `here`; `here` itself is unchanged for the dot.
- `src/lib/pieceStamp.ts`: `stampFor` takes `hereSure` and stamps no fix (`locate: false`, so no one-shot read either, the open question below) while the last fix is uncorroborated.
- `src/lib/useCaptures.ts`: the capture kept with no place, pinned at the last corroborated position, placed when `hereSure` turns true (`db.updateMoment`, `captureBus.patch`).
- `src/app/walk.tsx` (and the ready screen's and the recording bar's `useCaptures` callers, which pass `here`): pass the new argument.
- Journeys: `walk` (a step with the harness's mock GPS; `docs/TESTING.md`, "a mocked walk's steps go at a walker's pace"), `ready` is read-only for this. Checks to run first: `npm run test:feature walk-screen`, `npm run check:affected`.
- Layers: `geo.ts` and `pieceStamp.ts` are core, `useLiveTrace.ts` and `useCaptures.ts` views: no new import of `ports`, the db or the recorder from a view (FC5). No `SNAP_RULES` bump: nothing derived changes.
- Native, never run on a device (add to `docs/NATIVE_UNVERIFIED.md`): the first seconds after a lock on an iPhone and an Android phone; whether `hereSure` ever stays false for a whole stretch (a phone that sends fixes slowly), which would leave a capture unplaced until stop.

## Open for the owner

- **May the pin settle?** A capture made in the first seconds is drawn at the last corroborated position, then moves once, to its place, a few seconds on. Recommended: yes, once; the alternative is no pin until placed. The builder does not choose this.
- **The one-shot read.** A capture with no recent fix asks `locateOnce` for its own position (cause 2) and today writes it over the place. Recommended: this slice holds that read the same way (no read while the stretch is uncorroborated; the late placement from the line instead), because the owner's rule is that a pin never sits where the line does not. The alternative is the first-fix case alone, leaving cause 2 for a later entry.

## Engineering unknowns

The builder's to settle, with what has never run on a phone: how a held capture is told apart from a stored one with no place at all (a flag on the stamp, not a new column; a schema change would be architecture); that `hereSure` is false for the whole of a stretch shorter than three fixes (it then waits for the next stretch or for stop); that the late placement uses the kept fix nearest the capture's time and never the live dot (the dot is the Kalman filter's, `lib/liveDot.ts`); the three-fix rule is `REANCHOR_AFTER`, not a new constant. None of it has run on a phone, nor has the raw fix sequence of the owner's walk been read.
