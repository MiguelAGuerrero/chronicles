# Plan: the brought-back moment wears its own date (BD1-BD5)

From G28, under `/tend inbox G28 yes`; the brief is `docs/research/feed-surface.md`. Read by the steward, not held for the owner
(slice `--from`). No mock-up: a heading and a reason line on the existing slip (decision 0259; the spec's "Mock-up").

## What it answers, and what it does not

One reading: a moment from another day, under today's date, reads as written today. After this the slip names its own day in a
small sans heading with the reason under it; the words stay in the owner's serif. It does not change what is brought back, how
many (one), their order, eligibility, Another in More, the slip's place or where the page rests (JN20, JN31-JN33, RM8, 0098).

## The base it lands on

`node scripts/tend.js base chronicle journal resurface`, Dec 5:

- lands on a rough base: chronicle (a change since its sweep added a screen or a control (3331723))
- journal is unseen: nothing above low open (never swept)
- resurface is unseen: nothing above low open (never swept)

A warning: the slice builds only BD1-BD5 and takes none of the area's items on.

## The shape

The slip (`Slip.tsx`) today, top to bottom: the reason (13/18 muted), the words in the serif (picture 56 square beside them), the
context line (13/18 muted), between two hairlines, with More (a 44 square target) at the right. After:

1. **The date** (new, `resurfaced-date`): the moment's own day in the day heading's words, `dayHeading(m.t, now)` ("Friday, November 7";
   a past year adds the year: "Wednesday, September 24, 2025"), in the app's sans, `theme.ink`, 15/20, weight 500 (600 only if the 390 picture shows 500 no heavier than the serif words; both are pictured and the report says which shipped), wrapping to a second
   line when the longest date meets 320 px. Not a control: it is inside the slip's one open button. `accessibilityRole` is left off it:
   a header role inside a button is not reached by a screen reader.
2. **The reason** (`resurfaced-label`, unchanged words and style): beneath the date, muted 13/18.
3. The words, the picture and the context line, as they are.
4. The hairlines, the 14 px above, 4 below, More and the target: as they are; a 6 px gap between the date and the reason.

The head's text is a core line, `slipHead(t, now)`, and the spoken name another, `slipSpoken(head, label, line)`, both in `lib/journal/lines.ts`
(`// @layer core`, beside `dayHeading` which `slipHead` reuses; the steward's finding 4: `lib/resurface/lines.ts` says no digit ever
reaches the screen from it and RM22 reads it, so a date does not go there). `slipSpoken` takes the reason as an argument and returns
"<date>. <reason>. <the moment's own line>. Open" (today's name with the date first), so BD4 is a unit test and not a guess about the view.

`JournalPage.tsx` is not changed: the slip's row after today's heading, its `onLayout` and the held date's edge are as they were, and
the 14 px the slip stands clear of the date is `chronicle-journal ui 10`'s check. If the pictures show the date over the held date's
edge badly, the finding is this plan's to take; nothing is changed pre-emptively.

### Defaults taken that make something quieter, named so the owner can overrule them

- The date is the page's ink but 15/20 at weight 500, not the day's 22/28 at 600: a small heading, not a second day (the steward's
  ruling at the plan pause; a second ink date in the held date's column amends JN4, which the spec proposes in words, `Open before the loop`).
- The hairlines stay (no card, no ground: the journal's rule, `.claude/rules/journal.md`).
- The reason stays muted and small, as the owner's call has it ("the reason beneath in muted grey").
- Nothing says "Brought back": the date over the reason is the whole telling.

### Against precedent

All three adjacent apps set the resurfaced past apart in a view or a carousel of its own; none puts it in the day's column. Ours
cannot (the journal is one sheet, decision 0155, and the owner kept the place, call 4), so the slip carries its own head: the day it
is from. A reason a person reads as a date ("Four weeks ago") does not by itself say "brought back"; the heading naming a day that
is not today is the telling.

### The judgment call, ruled (the steward, the plan pause)

For a reason that is the moment's day in words (`whenLine`: "Yesterday", a weekday, "Last week", "Three weeks ago", and "<Month>,
two years ago" for a moment two or more years back) the reason, the context line's day part (`dayPartLine`, the arrival line every
card draws) and now the date say the same day; the spoken name says it three times. Ruling: leave both lines this slice (the owner's call
keeps the reason's words, and the context line is shared with the moment cards). A `[owner]` item in `docs/DEFERRED.md` names every
case and the proposed shape (drop the reason when it restates the date); BD2's unit test pins today's repeat as known, so the day
it changes the test says so. A second question for the owner, a moment already on the page being brought back, is filed the same way.

## Files

Source counted by `book:files` (`src/` and `scripts/`): `src/components/journal/Slip.tsx`, `src/lib/journal/lines.ts`,
`scripts/features.js` (IN_PROGRESS and the spec's place): three, of about eight allowed. Beside them: the spec and plan, the unit test,
the journeys `journal`, `resurface` and `threads`, `.claude/rules/journal.md` (one line), `docs/PRODUCT.md`,
`docs/research/feed-surface.md` (its `Status:`), and the record documents through `npm run records`. `JournalPage.tsx` is named by the entry and
is not changed.

## Data

None: no truth, no cache, no migration, no derivation rule, no host, no native module.

## Tests per criterion

| Id | Test | Name |
|---|---|---|
| BD1 | unit, `src/lib/__tests__/journal/slipHead.test.ts`: `slipHead` is the day heading's words for the moment's day, the year added for a past year and not for this year's, the longest date whole. Journey `resurface`: the slip holds `resurfaced-date` with that date, above the reason and the words, under today's date, in the sans, smaller than the day's heading, not a `day-heading` (JN2's count is unchanged) and `resurfaced-label` the reason alone; every position is measured from the held date above the slip, not the screen's top; at 320 px the longest date is whole (a second journey seed: a moment of Wednesday, September 24, 2025) | `BD1: ...` |
| BD2 | unit: `labelFor`'s four reasons unchanged and digit-free (RM6, RM22 beside it); the head's only digits are the date's. Journey: the reason is beneath the date, muted, 13 px; the words are in the serif (the `italicOk` check is kept) | `BD2: ...` |
| BD3 | unit (source-read): `Slip.tsx` draws two `Pressable`s and the date is a plain `Text` of the open button. Journey `resurface`: one `resurfaced`, two buttons (JN20's check), Another in More, the head changes with the moment after Another. Journey `journal`: with the longest date and a three-line moment at 320 px the empty page (JN31) takes at least a third of the room above the toolbar (`lib/journal/rest.ts` `blankHeight`); the page rests on the last entry (JN1, JN31-JN33's checks stay green) | `BD3: ...` |
| BD4 | unit: `slipSpoken` puts the date first, then the reason, then the moment's line, and ends "Open". Journey: the slip's button is named with the date and a click on it opens the moment; JN23's order check stays green | `BD4: ...` |
| BD5 | journeys `journal`, `resurface`, `threads` green; pictures `shot()` at 390 and at 320 (`setViewportSize`, as `atlas` does): the year-ago slip, a past year's date, the longest date, a thread reason, today with an entry (the page at rest) and without one | `BD5: ...` |

Each unit test is seen failing with its wiring reverted (the head not drawn, the date out of the name). The journey checks go in as
`check.todo(` first, then real. Tests first, committed as todos before the code.

## The testing's size (`docs/TESTING.md`, "Size the testing to the change")

**Small**: one screen's look (a heading and a reason order on a slip, one new test id). The journeys: `resurface` and `journal` (they
hold the new checks and read `resurfaced`, `resurfaced-label`, `resurfaced-context`), `threads` (it reads `resurfaced`: run, no new
check but its slip read), and `launch` as the smoke. Found by grep: `resurfaced-label` in `journal.js` (l.614) and `resurface.js` (l.316);
nothing is removed or renamed. `npm test` alone and once; the export once per pause after the last code change.

## Cost (`.claude/rules/performance.md`)

One more `Text` of one line in a slip drawn once; `slipHead` is a date format of one moment, computed per render of one slip. Nothing
per frame, per fix or on a focus; nothing scales with the library. Device only; no harness.

## Surfaces

Listed in the spec ("Every surface"): the slip is drawn by one host, `MemoriesScreen`; the moment cards and the other screens keep their lines.

## For the one screen it changes

| Goal | How often, where | Control | Matrix row | Adjacent apps |
|---|---|---|---|---|
| Tell a moment the app brought back from an entry written today | every visit to Memories with a slip, on the page under today's date | none: a heading, not a control (the slip's tap and its More are as they were) | none (no control added) | all three set it apart by its own view; ours by its own head |

Where the owner will look for it first: the slip under today's date. What they see there: a small bold date, the reason muted under it, then the words.

## Deferred

The repeat of a reason and the context line's day, in every `whenLine` case, and a moment already on the page being brought back (each
filed `[owner]` in `docs/DEFERRED.md`: wording and a product question); a visible Another and a short run of slips (the owner's calls 3, brief options 4, 5).

## Native paths that will not run on a device

The serif (`Georgia` on iOS) and the heading, at 320 pt and at the largest text size; the heading's wrap on a phone. One item in
`docs/NATIVE_UNVERIFIED.md`, "Chronicle", through `npm run records`. Nothing here has run on a phone.

## Lens 0 (the expectation, decision 0236)

`npm run expectations -- due journal` names the area with no line. Five lines, drafted with the steward's rewordings (its report: 1 without the open-line clause, serving Return; 2 reworded about the date said in
full once against the slip's own date; 3 "name its own day, so it is not taken for something written today", the check pending until BD1's;
4 serving Return, not Honour; 5 kept). Proposed, used provisionally, put to the owner; never ratified by the run.
