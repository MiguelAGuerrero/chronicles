# 0303. The journal and note pages: the owner's answers to the four oldest inbox items

Date: 2026-12-14 · Status: accepted; three built (`fix note-escapes`, `fix note-page-serif`, `fix note-page-place`), one kept as it is · Area: journal, note pages, captures · From: the owner's answers in person, 2026-12-13, to the four oldest items of the inbox ("From the journal and note pages `/fix`" and "From the journal's audit", both of 2026-11-12, `specs/chronicle-journal/spec.md`), moved to `docs/DEFERRED.md`'s "From the inbox, unanswered for 30 days" on 2026-12-14

## Context
The journal's line and the note's page write one stored note two ways (decision 0155, JN25-JN27; note pages, 0151).
Their review of Nov 12 (`fix/journal-note-pages`) left four questions for the owner: the page's serializer rewriting
`_` and `*` in what was written (finding 2, with 9), the page's words set in the app's sans while the sheet sets the
same words in the owner's serif (ui 3), a new page opened from the line reading a fix on a walk where the line reads
none (finding 5), and, from the journal's audit, More on every entry (audit 18). They stayed unanswered for thirty
days and were moved out of the inbox (0235).

## Decision
The owner's answers, verbatim (2026-12-13):
- **Note pages rewrite `_` and `*` in what you wrote:** "/fix it beside G35 (Recommended)". Built as `fix note-escapes`:
  the page keeps a web address and a line that looks like a table row as typed.
- **The page's words are sans; the sheet's are serif:** "Serif, at the sheet's size (Recommended)". The page's
  words (the editor and the reader) are set in the owner's serif, `OWNER_FONT`, at an entry's size on the sheet, 19 on
  28; what the app says on the page (its head, a mention's card, a picture's line) stays in its sans, as the journal's
  two voices say (JN4). Built as `fix note-page-serif`.
- **A new page from the line reads a location even on a walk:** "Follow the line's rule (Recommended)". A page opened
  from the journal's line stamps as the line does: on a walk no fix is read, and the walk's own fixes or, at Stop,
  its trace place the entry; off a walk it reads one. One rule in core, `asksForFix` (`lib/pieceStamp.ts`). The pencil
  elsewhere keeps its one read at the tap (NP1, the steward's S9). Built as `fix note-page-place`.
- **More on every entry (audit 18):** "Keep it until cut 3 (Recommended)". The item stays in `docs/DEFERRED.md`, with
  the answer added to it, until cut 3 designs the contents.

The owner then asked (2026-12-14) for the two page answers to be built together in one run: "Note-page yeses, then e2e
(Recommended)".

## Consequences
- `notes/noteSerif.test.ts` reads the page's size from the sheet's own `words` style, so the two stay one size; the
  notepage journey reads the computed family, size and line height.
- `journal/notePagePlace.test.ts` holds the rule and its wiring: the line, the page opened from it, and every other
  host of a new page keeping the pencil's rule.
- Nothing of the page's serif or its stamp has run on a phone (`docs/NATIVE_UNVERIFIED.md`): the family reaches a
  phone's web view as `Georgia` on iOS and `serif` on Android.
