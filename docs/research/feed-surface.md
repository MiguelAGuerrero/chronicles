# The brought-back moment reads as an entry: investigation (2026-12-05)

From: the owner's /investigate, 2026-12-05: "the feed looks like an entry not a feed". Queued as G28. Status: built in `specs/brought-back-date` (BD1-BD5), 2026-12-05; the owner dropped the mock-up (call 5).

The owner attached an iPhone screenshot of the web app (Chronicle > Memories, today's date, one slip). "The feed" is the owner's word for the resurfaced block (decision 0098: "The front door is the feed ... brings back one moment each time it opens"; decision 0197: "developed in mind for a feed, and I'm not consuming the app as a feed"). It is also on VISION.md's Never list in its social sense ("A feed, followers, likes, public profiles"), so the owner's answer to which meaning was asked first (below).

## What the owner saw

Pictures from the web build at 390 px (deviceScaleFactor 1): a one-moment library, and a nine-moment library with one entry kept today; kept in the run's scratchpad, not in the repo. The owner's crop shows today's date over the slip and the empty page; in the 390 px build the moment's own entry also stands above, under its own date, so the slip repeats it.

| Mark | Code |
|---|---|
| Light warm-grey page, 24 px side padding | `theme.bg` #f4f2ee, `src/components/ui.tsx:12`; `src/components/journal/JournalPage.tsx:319` |
| "Saturday, December 5" (22/28, 600, ink), held at the top on its own ground | `JournalPage.tsx:241`, `:322`, `:321`; text from `dayHeading`, `src/lib/journal/lines.ts:35`; its four-band edge, `:244-246` |
| The slip sits right under today's heading | `src/lib/journal/page.ts:35-38` (the slip row after today's heading, JN20); drawn at `JournalPage.tsx:251` |
| Top hairline | `src/components/journal/Slip.tsx:43` (`borderTopWidth` hairline, `theme.edge` #8a857d, `marginTop` 14) |
| "You keep coming back to man" (13/18, muted #596273) | `Slip.tsx:24`, style `:47`; `labelFor`, `src/lib/resurface/lines.ts:73` (the thread case) |
| "..." at the right | `Slip.tsx:35-37`: an 18 px muted `ellipsis-horizontal` in a 44 x 44 target (`:50`); opens More (Relive it, Another, Show less like this, Not this one, Open the moment), `MemoriesScreen.tsx:736`, `MemoryMenu.tsx:48` |
| "Man caught me grubbing hard on the burger." (italic serif 17/25, three lines at most) | `Slip.tsx:27-28`, style `:48`; `OWNER_FONT`, `src/components/journal/type.ts:6` |
| "Paterson · Four weeks ago, night · Three hours and fifty-seven minutes in, after a note" | `Slip.tsx:33`; `contextText`, `src/components/chronicle/MomentCard.tsx:20`; built at `src/lib/resurface/context.ts:178` (place, `dayPartLine`, `into`); the entry dateline's own 13/18 muted |
| Closing hairline | `Slip.tsx:43` (`borderBottomWidth`, `marginBottom` 4) |
| Empty page below | `JournalPage.tsx:278-295` (`empty-page`, `line-write` under it) |

What is shown, and why one: `pick = feed.order[index % length]` (`MemoriesScreen.tsx:314`). Eligible: any moment older than a day with its media or words and not hidden (`src/lib/resurface/pick.ts`, RM7, RM8, RM10), ordered anniversary, live thread, same month of an earlier year, any older, by a per-open seed. Another (`src/lib/resurface/shell.ts:230`) steps the index modulo the list and sits only in the slip's More. One is the design: decision 0098, RM8, JN20 (the slip never leads or nags and keeps its place), VISION's Always "Restraint". The page rests on the last entry (`src/lib/journal/rest.ts:39-59`), so once anything is kept today the slip is above the fold.

## Why it reads wrong

1. It sits under today's date (`page.ts:35-38`, JN20, a chosen call): a Nov 7 moment in Dec 5's column reads as written today.
2. It speaks in the entry's voices: the owner's serif words (`Slip.tsx:48`) and two app lines in the same 13/18 muted as an entry's dateline, from the same builder (`context.ts:178`; `Entry.tsx` `styles.app`). Only italic (17) against upright (19) differs. JN4's two voices, by design.
3. Two hairlines and no container (`Slip.tsx:43`); the journal's rule is no card or costume around an entry (`.claude/rules/journal.md`).
4. The one mark that says "brought back" is quiet and, for a moment under 35 days old, says only a date ("Four weeks ago", `lines.ts:76-78`), which reads as a dateline. A thread name such as "man" reads oddly.
5. The slip copies an entry that is on the same page at its own date.
6. One item and no sense of more: Another is in More, behind a muted 18 px glyph (decision 0167's "found before quiet" would put it in ink). The owner kept this (Q3).
7. At rest the slip is above the fold once today has an entry. The owner kept this (Q4).

Chosen on purpose, the owner's to revisit: 0098, 0155, 0197, JN4, JN20. Nothing here has been seen on a phone; the pictures are the web build.

## How adjacent apps do it

Recorded in `docs/research/adjacent-apps.md`, "A feed, resurfacing, 'a year ago today' (Return)" (read Dec 5, 2026, all **Verified**):

- Day One: On This Day is a view of its own ("surfaces more of your past moments in a cleaner, more immersive layout"), reached from More, the Sidebar or the Journal pane and at the foot of the Today view; a per-journal "Show in On This Day" switch. https://dayoneapp.com/guides/tips-and-tutorials/on-this-day-view/ (the page does not say how entries are listed).
- Google Photos: "a single featured memories carousel at the top of the Photos view", "above the photo grid"; "Swipe up or down" to another memory; no count stated. https://support.google.com/photos/answer/9454489?hl=en&co=GENIE.Platform%3DAndroid
- Apple Photos: Memories from the For You tab, "See All" shows all of them; no count or layout stated. https://support.apple.com/en-kg/guide/iphone/view-memories-iphd4f70e68f/14.0/ios

All three set the resurfaced past apart from what the person wrote; none puts a brought-back item inline in the day's own column. Departs: ours stays inline on the page (the journal is one sheet, decision 0155), so it is set apart by its own head, not by its own view.

## Options

| # | Shape | Answers | Vision risk | Cost |
|---|---|---|---|---|
| 0 | Leave it | none | none | The complaint stands |
| 1 | A page from then: the slip gets its own date as a small sans heading with the reason beneath in muted grey; words stay in the serif; still one slip | 1, 2, 4 | low | `Slip.tsx`, `JournalPage.tsx`, `lines.ts`; no data or native code |
| 2 | A quiet ground: the slip on the toolbar's pale grey, full width | 2, 3 | medium: edges toward a card | `Slip.tsx` |
| 3 | Words only: "Brought back: ..." always says why | 4 | low | `lines.ts` and tests; weakest |
| 4 | A short run: up to a few slips, no Another | the several reading | medium to high: nearest to a feed; reverses RM8 and 0098; VISION silent on how many | M |
| 5 | A visible Another | 6 | medium: next-next, and the owner said they did not use these (0197) | S |
| 6 | Move it off today's column | 1, 5 | medium: amends JN20, needs a decision | M |

## The owner's calls

Asked in person, 2026-12-05; all four took the recommended option, in the dialog's words (a fifth, below, was asked later the same day):

1. Which "feed": "It should read as the app's (Recommended)": the brought-back slip should read as the app's, not as an entry the owner wrote. The alternatives were several brought-back moments, the whole page showing more at rest, and leave it.
2. How it is told apart: "A page from then (Recommended)": its own date as a small sans heading, the reason beneath in muted grey, the words stay in the serif, still one slip. The alternatives were a quiet ground, words only, and moving it off today's column.
3. How many and how to reach more: "One, Another stays in More (Recommended)": as today, no visible Another. The alternatives were a plain-word Another, and up to three in a row.
4. When today has an entry: "Stay (Recommended)": the page keeps resting on the last entry and the slip never leads. The alternatives were showing it at rest after writing, and only on an empty day.
5. Whether it needs a mock-up (2026-12-05, later the same day, through the dialog). The question: "G28 (the brought-back moment wears its own date) is held on a mock-up. A mock-up here is a private Design canvas ... What would you like to do?" The answer: "Drop the mock-up, build it (Recommended)". The option read: "Decision 0259 says a small element or label on an existing screen needs no mock-up: 'when in doubt, build and show'. A heading and a reason line on the existing slip is that kind of change; the pictures at 390 and 320 px go in the report and you push back if it's wrong." So the entry is built without a mock-up, and the pictures at 390 and 320 px go in the build's report.

No decision record: nothing is reversed (JN20, 0098, RM8 and JN31-JN33 stand; JN20 already says the slip carries "the moment's own date and place").

## The recommendation

Option 1, with the owner's answers: the slip wears its own date as a small sans heading, with the reason beneath in muted grey; one slip; Another in More; the page at rest unchanged.

Vision (`docs/VISION.md` applied by hand, `/vision` returned its instructions and ran no gate; not the steward's verdict):
- Verb: Return.
- Touches: Always, "Restraint in motion, colour and copy: the content is the novelty, not the chrome" (no colour, motion or count added); "A moment carries its context" (the date joins the place and the walk); Never, "A feed, followers, likes, public profiles" (not touched: the shape moves the slip away from reading as a feed item, and adds nothing to consume); counts and Nagging (none added). Open question 5 ("Nothing is ever calculated for you" against what the app volunteers): the shape volunteers no more than today.
- Verdict: aligned. Shape: as recommended.
- Precedent: Day One, Google Photos and Apple Photos set the resurfaced past apart (verified).

Size: **S**, about four criteria over about three source files (`src/components/journal/Slip.tsx`, `src/components/journal/JournalPage.tsx`, `src/lib/resurface/lines.ts` or a small core line beside it); no data, derivation or storage change, no new host, no native code beyond React Native views; not architectural.

## Done when

On Chronicle's Memories page at 390 x 844 and 320 x 844, with a moment brought back from an earlier day: the slip under today's date wears that moment's own date as a small heading in the app's sans, with the reason beneath it in muted grey, so a person looking at only the slip can tell it was brought back and was not written today; its words are still in the owner's serif; there is still one slip, with Another in More; and the page still rests on the last entry.

## What the slice will touch

- Files: `src/components/journal/Slip.tsx`, `src/components/journal/JournalPage.tsx` (the slip's row), `src/lib/resurface/lines.ts` (the head's text, reusing `dayHeading` from `src/lib/journal/lines.ts:35` with the moment's time) with its tests; `specs/chronicle-journal/spec.md` JN20 (wording), `.claude/rules/journal.md` (the slip's line).
- Journeys: `journal` and `resurface` (both read `resurfaced`, `resurfaced-label`, `resurfaced-context`), and `threads` (it reads `resurfaced`). Pictures at 390 and 320, the longest date ("Wednesday, September 30, 2025": a past year adds the year) and a three-line moment.
- Overlap with G27 (the Memories pill becomes Contents): different files, no duplicate. G27 removes the Contents row and moves the page up 44 px; both touch the `journal` and `resurface` journeys, so the pictures differ by 44 px depending on which lands first.
- Checks to run first: `npm run check:affected`; `npm run check:e2e`.

## Open for the owner

- Answered, 2026-12-05 (call 5): not needed under decision 0259; "Drop the mock-up, build it (Recommended)". Was: mock-up of "a page from then" (the slip's own sans date heading and reason line), the owner's to draw and approve (decisions 0252, 0259): the heading's size and weight against a day heading, the hairlines kept or not, and where the reason sits. The builder now decides those, and shows them in the pictures at 390 and 320 px; the owner pushes back if it is wrong.

## Engineering unknowns

- Whether the reason line and the existing meta line ("Four weeks ago, night") repeat each other once the heading carries the date: the builder reads both against the mock-up.
- A spoken name for the slip that includes the date (`Slip.tsx:23`'s `accessibilityLabel`), checked against JN23's order for a screen reader.
- Never seen on a phone: the serif (`Georgia` on iOS) and the heading on a device; the web build is the only look so far.
