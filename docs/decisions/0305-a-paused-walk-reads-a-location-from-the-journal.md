# 0305. While a walk is paused, a capture from the journal reads a location at the tap

Date: 2026-12-14 · Status: accepted, built as `fix journal-capture-place audit 3` · Area: journal, captures · Amends: [0303](0303-the-four-oldest-journal-and-note-page-answers.md) and [0304](0304-journal-photos-and-memos-follow-the-lines-rule.md) ("Follow the line's rule": a paused walk is not a live one) · From: the owner's answer in person, 2026-12-14, to the auditor's 5 at `fix journal-capture-place`'s review

## Context
Decisions 0303 and 0304 had a note, photo or voice note begun from the journal read no location on a walk: the walk's
agreeing fixes or, at Stop, its trace place it. A pause stops the recorder, so a capture made during one is placed at
the pause's start: on a bus 3 km on, a photo from the journal would sit where the pause began. The pencil elsewhere reads
one fix at its tap during a pause, as it always has. The question put to the owner: should a paused walk count as off
the walk for the line's rule?

## Decision
The owner's answer, verbatim (2026-12-14): "Paused reads a location (Recommended)".

While the walk is paused, a note, photo or voice note begun from the journal (its line, a page opened from it, their
cameras and the mic) reads one location at the tap; on a live walk it follows the line's rule and reads none. One rule
in core: `asksForFix(walk, fromJournal, paused)` (`lib/pieceStamp.ts`), told by the hook whether the walk's live line
is paused.

## Consequences
- `journal/notePagePlace.test.ts` ("fix journal-capture-place audit 3") holds the paused cases and that every journal
  stamp is told whether the walk is paused.
- With 0304, a journal memo on a live walk has no read, so one saved through the recording bar's Stop after the walk's
  snap depends on the walk being snapped again: a capture kept into an ended walk now marks it unsnapped, and its next
  replay places it (`keptAfterEnd`, `fix journal-capture-place audit 1`). A capture whose row lands while the snap is
  still running is not caught (docs/DEFERRED.md, "A capture that lands in a walk after its replay snapped it").
- Never run on a phone (`docs/NATIVE_UNVERIFIED.md`, Note pages).
