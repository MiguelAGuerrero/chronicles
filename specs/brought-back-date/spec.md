<!-- Repo first: from the owner's proposal G28 (docs/STATUS.md, "Next evolutions"; filed 2026-12-05 from the owner's
     /investigate, "the feed looks like an entry not a feed"), answered yes in person 2026-12-05 (five calls, each the
     recommended one), built under `/tend inbox G28 yes`. Not a tab of the concept doc (https://claude.ai/artifact/6P9aUdZJAdReBi6yFVtwa7);
     it amends the way JN20 (specs/chronicle-journal) draws the slip. -->

# The brought-back moment wears its own date (BD)

Dec 5, 2026 · the owner

The owner's words (/investigate, Dec 5): "the feed looks like an entry not a feed", with a screenshot of the web build on an
iPhone: Chronicle, Memories, today's date, one slip under it. The brief is `docs/research/feed-surface.md` (what the screen
draws, why it reads wrong, the options and the owner's five calls); this slice builds G28's five criteria and no more.

## What this slice answers, and what it does not

- **It answers one reading.** The slip (JN20) sits under today's date, so a moment from November 7 in December 5's column
  reads as written today, in the same two voices as an entry. After this slice the slip names its own day as a small
  heading in the app's sans, with the reason beneath it in the muted app voice; its words stay in the owner's serif.
- **It amends two lines of the journal spec, in its own words.** JN4 says "the day's heading in the ink, as drawn, and the rest in
  the muted ink"; the slip's own date is a second ink date in the held date's column. JN20 says the slip carries "the reason in
  the app's voice with the moment's own date and place". The loop proposes, for the owner's doc (the repo's mirror
  `specs/chronicle-journal/spec.md` is the owner's and is not edited here; `docs/STATUS.md`, "Open before the loop"): JN4,
  "the day's heading and a brought-back slip's own date in the ink, and the rest in the muted ink"; JN20, "the slip's head is the
  moment's own date, in the day heading's words, a small heading in the app's sans, with the reason beneath it". The journal
  rule's "Two voices" line is reworded in this slice to say the same.
- **It is not "the app's voice".** The slip is still the owner's own words, in their serif, set under an app-voiced head; the
  owner's call 1 ("It should read as the app's") is answered by what the head tells, the day, and not by the words, which stay the
  owner's. A person looking at only the slip can tell it is from another day; they are not told it was brought back in words.
- **A moment already on the page shows twice.** The slip repeats an entry the page holds at its own date (the brief's reason 5):
  the date is now said in full twice for such a moment (the day heading above its entry, and the slip's head), and the journal's
  "the date in full once" (JN2; expectation E-journal-2) is not true for it. The owner's call 4 kept the slip; whether a moment
  already on the page is still brought back is the owner's (`docs/DEFERRED.md`); this slice does not change it.
- **It does not change what is brought back.** One slip, the same pick, the same order, the same eligibility, Another in More,
  and the page resting on the last entry: JN20, JN31-JN33, RM8 and decision 0098 stand. No count, no new control, no new
  colour and no motion.
- **It does not touch the reason or the line under the words** (`contextText`: place, the day's part, how far into the walk).
  That line is the shared arrival line every moment card draws (`lib/resurface/context.ts`). Whenever the reason is the moment's day
  in words (`whenLine`: "Yesterday", a weekday, "Last week", "Three weeks ago", and for a moment two or more years back, "<Month>,
  two years ago"), the reason, the context line's day part and now the date say the same day, and the slip's spoken name says it
  three times. The owner's call kept the reason's words; the repeat is pinned as known in BD2's unit test and filed for the owner
  (`docs/DEFERRED.md`), with its proposed shape: drop the reason when it restates the date.
- **Never seen on a phone:** the serif (`Georgia` on iOS) and the heading on a device. The web build is the only look so far
  (`docs/NATIVE_UNVERIFIED.md`).

## Vision

```
Idea: A moment the app brings back wears its own date as a small sans heading, with the reason beneath it, so it reads as brought back and not as an entry written today.
Verb: Return (a moment given back at the right time, truthfully: it says which day it is from).
Touches: Always, "Restraint in motion, colour and copy: the content is the novelty, not the chrome" (no colour, motion or count added) and "A moment carries its context" (the date joins the place and the walk); Never, "A feed, followers, likes, public profiles" (not touched: the shape moves the slip away from reading as a feed item and adds nothing to consume), counts and nagging (none added); decisions 0098, 0155, 0197; JN4, JN20, JN23, RM8.
Verdict: aligned
Shape: as filed: option 1 of the brief, "a page from then", with the owner's answers (one slip, Another in More, the page at rest unchanged).
Precedent: Day One gives On This Day a view of its own, not a row among the entries; Google Photos sets its memories in a carousel above the photo grid, one at a time; Apple Photos opens Memories from For You with See All (all verified, Dec 5, 2026). Departs: unverified. None of the sources shows an inline placement or how a resurfaced item names its day; ours stays inline on the one sheet (decision 0155), set apart by its own head.
Criteria: BD1-BD5: G28's five.
Open: none.
```

## Decisions

The owner's calls, in person, 2026-12-05 (`docs/research/feed-surface.md`, "The owner's calls"), words verbatim:

- **Which "feed":** "It should read as the app's (Recommended)".
- **How it is told apart:** "A page from then (Recommended)": its own date as a small sans heading, the reason beneath in muted grey, the words stay in the serif, still one slip.
- **How many and how to reach more:** "One, Another stays in More (Recommended)".
- **When today has an entry:** "Stay (Recommended)": the page keeps resting on the last entry and the slip never leads.
- **Whether it needs a mock-up:** "Drop the mock-up, build it (Recommended)" (decision 0259).

Chosen as the build's own (the owner pushes back on the pictures): the heading is `theme.ink`, 15/20, weight 500 (the steward's
ruling at the plan pause: 600 only if the 390 picture shows 500 no heavier than the serif words), a 6 px gap to the reason, so it
is heavier than the muted lines and lighter than the day's 22/28; the two hairlines stay; the heading sits above the reason; the
reason, the words and the context line keep their sizes. The owner saw both pictures (500, `bd-05`; 600, `bd-05b`) and chose "500, the lighter (Recommended)" (Dec 5): 500 shipped.

## Mock-up

Not needed: a date heading and a reason line on the existing slip, a small element on an existing screen, no new screen, sheet,
dialog, flow, transition or component and nothing regrouped (`.claude/skills/mockup.md`, "When one is needed"; decision 0259;
the owner, 2026-12-05, "Drop the mock-up, build it (Recommended)"). The pictures at 390 and 320 px go in the build's report.

## How adjacent apps do it

The job: bring a moment from the past back, without it passing for what the person wrote today (`docs/research/adjacent-apps.md`,
"A feed, resurfacing, 'a year ago today' (Return)").

- **Day One**: On This Day is a view of its own ("surfaces more of your past moments in a cleaner, more immersive layout"),
  reached from More, the Sidebar or the Journal pane and at the foot of the Today view; a per-journal "Show in On This Day"
  switch. Source: https://dayoneapp.com/guides/tips-and-tutorials/on-this-day-view/ , read Dec 5, 2026. **Verified**.
- **Google Photos**: "a single featured memories carousel at the top of the Photos view", "above the photo grid"; "Swipe up or
  down" to another memory. Source: https://support.google.com/photos/answer/9454489?hl=en&co=GENIE.Platform%3DAndroid , read
  Dec 5, 2026. **Verified**.
- **Apple Photos**: Memories from the For You tab, "See All" shows all of them. Source:
  https://support.apple.com/en-kg/guide/iphone/view-memories-iphd4f70e68f/14.0/ios , read Dec 5, 2026. **Verified**.

Where this departs: all three set the resurfaced past apart from what the person wrote, in a view or a carousel of its own.
**Unverified**: none of the sources shows an inline placement in the day's own column, or how a resurfaced item names its day. Ours
stays inline (the journal is one sheet, decision 0155), so it is set apart by its own head, the day it is from.

## Every surface (decision 0167)

From the code (`grep -rn "<Slip\|labelFor\|resurfaced-label\|resurfaced-context" src scripts`):

- **The slip** (`src/components/journal/Slip.tsx`), drawn once, by `MemoriesScreen` (`slip=` of `JournalPage`) under today's date
  on the journal page. It is the only host: no other screen draws it. Thread, Hidden and the threads screen have no slip.
- **The label's words** (`labelFor`, `lib/resurface/lines.ts`) are drawn by the slip alone; unchanged.
- **The slip's spoken name** (`accessibilityLabel` of `resurfaced-open`) gains the date.
- **The day headings** (`day-heading`, which JN2 counts): not changed. The slip's date is `resurfaced-date`, never a `day-heading`.
- **The moment cards** (Lately, a thread, Hidden) keep their own lines and are not changed: a card is not brought back.
- **The page** (`JournalPage.tsx`, the slip's row) is unchanged: the slip row's place after today's heading (`lib/journal/page.ts`)
  and the rest are JN20's.

## Criteria

G28's five, in its words, numbered with the slice's prefix. The owner's task, "the brought-back moment should read as the
app's, not as something I wrote", has no new control, so nothing is found: no finding criterion; what a person tells at a
glance is BD1's picture.

1. **BD1** A slip brought back from an earlier day shows that moment's own date as a small heading in the app's sans, under
   today's date and above the slip's words, at 390 and 320 px and with a long date (a past year adds the year). The date is
   the day heading's own words ("Friday, November 7"; "Wednesday, September 24, 2025"), the heading is smaller than the
   day's, and the longest date stays whole at 320 px (it wraps rather than being cut). It is not a `day-heading` (the page's
   dates stay one per day, JN2), and `resurfaced-label` stays the reason alone.
2. **BD2** The reason ("You keep coming back to man", "A year ago today", "Four weeks ago") stays beneath it in the muted app
   voice, its words from `lib/resurface/lines.ts` unchanged and no digit in it beyond the date; the words stay in the owner's
   serif.
3. **BD3** Still one slip: the count, the order, who is eligible, Another in More and the page's resting place are unchanged; no
   count and no new control is added (the slip keeps its two buttons, the heading is not one). With the longest date and a
   three-line moment at 320 px, the empty page (JN31) still takes at least a third of the room above the toolbar (JN31's "a third of
   the screen" is `blankHeight`'s: a third of the sheet's room, never under 160 px).
4. **BD4** The slip's spoken name carries the date and still opens the moment (JN23's order for a screen reader: contents, the
   toolbar, the slip, the entries).
5. **BD5** The `journal`, `resurface` and `threads` journeys pass and their pictures at 390 and 320 px show the heading (a past
   year's date adding the year; the longest date; a thread reason; "A year ago today"; today without an entry, and with one: the page at rest on it, `bd-07` and `bd-08`, and the slip scrolled into view above it, `bd-09` at 390 and `bd-10` at 320). The
   geometry checks are relative to the held date above the slip, not to the screen's top (G27 will move the page 44 px).

Done when (G28's, with one word changed, as the steward found it promises more than a date can: "so it names its own day and is not
taken for something written today" in place of the entry's "so it reads as brought back and not written today"): on Chronicle's
Memories page at 390 x 844 and 320 x 844, with a moment brought back from an earlier day, the slip under today's date wears that
moment's own date as a small heading with the reason beneath in muted grey, so it names its own day and is not taken for something
written today; its words are still in the serif; there is still one slip with Another in More; the page still rests on the last
entry. The entry's own words (the owner's) are left as filed.

## Not in this slice

- **A visible Another, a short run of slips, a quiet ground under the slip, a "Brought back" label alone** (the brief's options
  2-6): not chosen. The slip's place under today's date is JN20's and stays.
- **The reason that restates the date**, and **a moment already on the page being brought back**: left as they are (see above);
  each filed `[owner]` in `docs/DEFERRED.md`. The orchestrator asked the owner in person; their answers come as a message.
- The entry G27 (the Memories pill becomes the Contents button): queued, not this slice. It overlaps only in the `journal` and
  `resurface` journeys and a 44 px shift of the page.

## Tests

Unit: `src/lib/__tests__/journal/slipHead.test.ts` (BD1's head, `slipHead` in `lib/journal/lines.ts`, over the day heading's words and the
year; BD2's reason words and digits, and the repeat pinned as known; BD4's spoken name, `slipSpoken`, which takes the reason as an
argument; BD3's and BD4's wiring read from `Slip.tsx`: two buttons, the heading drawn from the core line, the name built by the
core function). Journeys: `resurface` (BD1-BD4 at the seeded year-ago moment and the harbor thread, the pictures at 390
and 320), `journal` (the slip over a long journal and today with and without an entry, at 390 and 320; the longest date), `threads`
(run, with its slip read). `launch` is the smoke.

## Record

Planned.
