# 0280. A capture is placed from fixes that agree: held, never stamped with a fix the trace may drop

Date: 2026-12-02 · Status: accepted, built in `specs/capture-placed-from-agreeing-fixes` (G20) · Area: the walk screen, captures, the trace · Keeps: decision 0036 (no new reading, no tracking), MS3 (a moment's place is set once, late) · From: the owner's /investigate, Dec 1 (`docs/research/capture-off-the-walker.md`), and in person, Dec 2

## Context
The owner, Dec 1: "Notice where the note was placed, and notice where I was. It placed it on the other side of the river rather than my
current location. I was never on that side, so something got out of sync." The note was begun "right as the line came back" after a
gap. The first fix back after a gap is accepted whatever its distance (the filter has nothing to compare it with); a capture made in
the next seconds is stamped with it, and the trace then drops it when three later fixes agree with each other and not with it. A
capture with no fresh fix asked for a one-shot read and wrote it over its place with no check against the line.

## Decision
The owner's answers: investigate, Dec 1: "Right as the line came back", "Hold the pin until the fixes agree", "Queue it for a /tend inbox build (Recommended)"; in person, Dec 2: "Yes, once (Recommended)", "Yes, hold the read too (Recommended)"; and at the plan's review, Dec 2: "Leave Stop's rule (Recommended)", "Keep one read when no fix has ever arrived (Recommended)", "Placed after Resume, else at Stop (Recommended)"; and at the diff's review, Dec 2, on the one shipped check the build moved: "A: rewrite the step (Recommended)".
- A capture on a recording walk is placed at once only by a corroborated kept fix under 15 s old (a fix in a run of three that agree, the filter's own `REANCHOR_AFTER`). With none, it is **held**: kept with no place, no one-shot read, its pin at the last corroborated position or none, placed once, when a corroborated fix newer than it arrives, at the corroborated fix nearest its time. Its place is set once, late, and never moves after (MS3).
- A paused walk, a walk that has recorded no fix at all, and a capture begun on a place's card keep today's way. A capture held when Pause is tapped stays held, placed by the first corroborated fix after Resume, else at Stop.
- Stop's placement is unchanged: a capture still unplaced is placed by the trace at its time (`moment.ts`, `placeAt`).
- The `unsaved` journey's step "tend replay T51" (the owner's "Place it by its time", Nov 20) is rewritten ("A: rewrite the step (Recommended)"): a memo begun in a gap whose line then agrees is placed live at the corroborated fix nearest its start and still not at the path's end; a capture whose stretch never agrees reaches Stop with no place and Stop places it by its time, which a unit test holds.
- No place offer is made from a held pin; a held capture is offered once it is placed.

## Consequences
- `readTrace` returns the same walked and ridden fixes with a set of the corroborated ones beside them: no derivation change, no `SNAP_RULES` bump, no migration.
- A recorder that never comes back leaves a capture unplaced until Stop's trace places it (where today it would have read one fix).
- Two notes made in one gap can sit one on the walked line and one on the dotted link (live at a gap's end, at Stop by interpolation).
- Native, never run on a phone: what the first seconds after a lock deliver; whether a slow stretch ever reaches three fixes.
