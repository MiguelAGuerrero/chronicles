# 0304. A photo or voice note begun from the journal reads no fix on a walk, as its notes do

Date: 2026-12-14 · Status: accepted, built as `fix journal-capture-place` · Area: journal, captures · Amends: [0303](0303-the-four-oldest-journal-and-note-page-answers.md) ("Follow the line's rule", widened from the note to every capture begun from the journal) · From: the owner's answer in person, 2026-12-14, to the auditor's 4 at `fix note-page-place`'s review

## Context
Decision 0303 had a note begun from the journal, in its line or on a page opened from the line, ask for no location
read on a walk (`asksForFix`, `lib/pieceStamp.ts`). The review of that fix found that a photo or voice note begun from
the journal still read one: the line's camera and mic, and the camera of a page opened from the line, stamped through
`takePhoto` and `startVoice`, which read a one-shot fix when the walk's last one was stale and no line of agreeing
fixes was live yet. The owner's answer had named the note only, so the question went to the owner (0157's class) and
was filed as T92 before the answer came.

## Decision
The owner's answer, verbatim (2026-12-14): "yes, photos and memos follow the line's rule too".

A photo, video or voice note begun from the journal (`useCaptures`' `fromJournal`, which only the journal's line
passes; a page opened from the line takes the line's captures) reads no fix on a walk; the walk's agreeing fixes or, at
Stop, its trace place it. Off a walk it reads one, as before. Every other path (the pencil on Navigate and the walk, the
recording bar, Respond, the planner) keeps its one read at the tap. One rule in core, `asksForFix`, for notes, photos and
voice notes alike.

## Consequences
- `journal/journalCapturePlace.test.ts` holds the wiring (the option, OpenLine alone passing it, the photo's and the
  voice note's stamps); `journal/notePagePlace.test.ts` holds the rule's cases.
- T92 leaves the inbox, built.
- Never run on a phone (`docs/NATIVE_UNVERIFIED.md`, Note pages).
