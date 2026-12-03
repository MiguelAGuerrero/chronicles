# A long note on the replay: investigation (2026-12-03)

From: the owner's /investigate, 2026-12-03: "long messages on the replay screen, like really long notes, get truncated. Either we show the entire thing or show an auto-scrolling sort of behavior." Queued as G26. Status: queued.

## What the owner saw

The replay's path beat shows a note as a bubble in the bottom-left corner (`src/components/ceremony/Bubbles.tsx`); the day's replay draws the same bubble. Pictured on the web build (390 and 320 px, default text size, the replay's seeded walk with a 678-character, about 120-word note), measured, not guessed.

| Mark | Where | What it does |
|---|---|---|
| The text stops at the sixth line, mid-word, ending "…", with no sign there is more | `Bubbles.tsx:152` `numberOfLines={6}`; RR9 ("a bubble shows up to six lines"), decision 0085 | Chosen on purpose |
| Where it starts to cut | measured: the text is 232 px wide at 390 and 186 px at 320 (15/20 px type) | six lines hold about 36 words / 181 characters at 390 and about 29 words / 142 characters at 320; a seventh line is cut. The test note needs 23 lines (460 px) at 390 and 29 (580 px) at 320: about 74% and 79% of it is hidden |
| The bubble's box | `Bubbles.tsx:166` column `min(0.66 x width, 320)` wide, `maxHeight cornerHeight`; `layout.ts:171` `bubbleRoom` caps its wrap at 170 px; `room.ts:62` `BUBBLE_ROOM` 160 | a six-line bubble is 137 px (158 with the wrap) |
| Its time on screen | `motionTokens.ts:247` `bubbleLife` 9000; `rhythm.ts:169` `noteRead` (1.5 s + 0.3 s a word, counted over the whole note, inside the 9 s); `rhythm.ts:422-428` the exit | measured 8.7 s fully shown, 9.4 s first seen to gone, at both widths |
| The walker's wait at the note | `rhythm.ts:162-166` `notePause`, RY5 (1.2 s up to six words, 0.25 s a word more, at most 5 s) | the clock keeps running while the bubble stays |
| A tap | `Bubbles.tsx:145-151`: `ctx.open([capture])` holds the replay and opens the note in the viewer; the hint "Opens the note" is for a screen reader only (l.149) | a target that lasts 9 s, with nothing to say it leads to more; the text is not selectable |
| Pause | the replay's Pause (`hold`) | holds the bubble where it is |
| Reduce motion | `layout.ts:171`; RY11 | no height easing; every time the same |
| A memo's transcript | DEFERRED, "Editing, hiding or re-reading a memo's words" | never shown in the replay (a decision), so "long messages" here are notes |

How the same note reads elsewhere (what the replay is the exception to): the viewer (`NoteReader`, `CaptureView.tsx:367-368`) and the card fallback (`:383-384`) show it whole; a thread's bubble (`NoteBubble.tsx`) whole; the journal's entry whole up to `SHEET_CHARS` (1,200 characters) and then "The entry goes on; open it to read the rest" (`journal/blocks.ts:102,133`, `Entry.tsx:183,225`); the screen reader's replay step reads the first 300 characters and then "The note goes on; open it to read the rest" (`StepThrough.tsx:15-17`, NP10, steward S7); smaller previews cut at 5, 3 and 2 lines (`StackGrid`, `Slip`, `MemoryPreview`); the gallery draws no text moment. A note can be 20,000 characters (`NOTE_MAX`, `src/lib/noteEdit.ts:3`; DEFERRED's "An entry is 500 characters" is stale).

At the largest text size (derived, never seen: the web cannot scale text): the six lines grow with the font scale but `bubbleRoom`'s 170 px cap (reduce motion off) does not, so from about 1.1x the time line is clipped, and at 2x the bubble is clipped near four lines with no ellipsis.

Pictures, 390 x 844, device scale 1, in the run's scratchpad (`/tmp/claude-0/-workspace/18c0adbd-a1f3-5a6a-af58-014872f7a509/scratchpad/replay-long-notes/shots/`; not kept in the repo): today (`v390-0-today.png`), the whole text (`v390-1-whole.png`: 477 px tall, over the walker and the pins), a scrolling window (`v390-2*-scroll.png`), pages (`v390-4-page1..4.png`), six lines plus a "goes on" line (`v390-3-goeson.png`), and the same at 320 (`v320-*`). They are the real build with the DOM overridden, drawings of a shape, not built code.

## Why it reads wrong

1. **A silent six-line clamp** (`Bubbles.tsx:152`): the sixth line ends in "…" and says nothing of what is hidden. On purpose (RR9, 0085).
2. **A nine-second life whatever the length** (`motionTokens.ts:247`, `rhythm.ts:169,428`). On purpose (RR9; RY7, 0203). The dwell counts every word of the note, where RY7 says "of the lines it shows", so a long note always takes the whole nine seconds. A reader at about 240 words a minute reads about 36 words in 9 s: the cut and the time agree, and both hide the rest.
3. **The walker waits at most 5 s** (`rhythm.ts:162-166`, RY5). On purpose (0203). The bubble outlives the wait, which is how a short note is read.
4. **The corner is built for six lines** (`layout.ts:171`, `room.ts:62`, `cardFloor`): a taller bubble covers the walker and the pins (picture) and moves where a card may rest.
5. **The only way to the rest is a tap** on a bubble that is up for nine seconds, with a hint a screen reader alone hears (`Bubbles.tsx:149-150`).
6. Derived, never pictured: the 170 px cap at large text sizes.

The owner's calls this revisits: decision 0085 (RR9: "up to six lines", "each leaves after 9 s"), 0203 (RY7: "never taken away before it could be read", and its dwell). RY5 (the walker's wait) is kept. 0264 ("Whole, as built": a long clip holds its card for its whole length) is the in-app precedent for giving a long thing its time.

## How adjacent apps do it

From `docs/research/adjacent-apps.md`, "Read a long note while the replay plays":
- W3C WCAG 2.2.2 (Verified): moving or scrolling text that starts by itself and lasts over 5 s beside other content needs a way to pause, stop or hide it. The replay's Pause is that.
- W3C technique SCR36 (Verified): "Scrolling the text in a small text window makes the content available for users who can read quickly enough"; the remedy is the whole text made static.
- Netflix English timed text (Verified): up to 20 characters a second, 42 a line, two lines: timed words are cut to a few lines and shown in turns at a reading rate.
- Apple Journal (Verified for the tap only): nothing happens when an entry is tapped; its items open full screen. A counter-example to a note that opens on a tap.
- Google Photos (Verified): a hold pauses a timed telling.
- Instagram (Unverified, search summaries): long Story text is split across Stories or shown longer; feed captions are cut with "more". Day One (from memory, Unverified).
- In-app: 0264's whole long clip; the journal's and NP10's "goes on; open it to read the rest".

## Options

| # | Shape | Causes | Vision risk | Cost |
|---|---|---|---|---|
| A | Leave it | none | a long note is silently cut and its nine seconds wasted | 0 |
| B | Six lines, and say it goes on (the existing words); the tap opens the viewer | 1, 5 | low; it does not tell the rest | S |
| C | The whole text in a taller bubble | 1 | medium: covers the walker and the pins (picture); cannot hold 20,000 characters, so a ceiling cuts anyway; changes `BUBBLE_ROOM` and the card's floor | M |
| D | Auto-scroll through the six-line window at reading pace | 1, 2 | medium: 30 s or more of moving text, needs Pause to freeze it (WCAG 2.2.2), SCR36 warns it serves fast readers; its reduce-motion fallback is pages anyway | M |
| E | Pages: six lines at a time, each its reading time, by the bubble's own fade | 1, 2, 5 | low: no count, no colour, no control; the bubble's own motion | M |
| F | Scale the text to fit | 1 | not workable (23 lines into six is about 4 px type) | none |
| G | A longer dwell only | 2 | pointless over text that stays hidden | S |
| H | Pause grows the bubble to the whole text, scrolling | 1, 5 | low, but it tells the story only to a reader who pauses; the viewer already does it | M |

## The owner's calls

Asked in person, 2026-12-03, from drafted questions (logged as the owner's):
- **Q1 How a long note is told: "In pages (Recommended)."** (Over scrolling, a taller whole bubble, and six lines with a "goes on" line.)
- **Q2 The wait: not one of the options offered; the owner's own words (other):** "For longer notes, we can just keep resuming the walk and just have the notes just push up as normal so it provided enough time as the pass for enough of the content of the note to be presented so think about like a live feed." Read as: the walker does not stand and the replay keeps its length; the note's pages run beside the walk like a live feed, the bubble staying up long enough to show them, other bubbles pushing it up as they do today. The reading was the coordinator's and mine; it went to the owner as an `Open:` line (recommended: confirm), and is answered below.
- **Answered, in person, 2026-12-03 (the reading of Q2): "Yes, that is what I meant (Recommended)."** The walker does not stand, the replay keeps its length, the pages run beside the walk like a live feed.
- **Answered, in person, 2026-12-03 (what a note on its pages yields to): "Finish its page, then say it goes on (Recommended)."** Option A of "Open for the owner" 2: a page up is never cut short; the note ends after the page in view, on "The note goes on; open it to read the rest", when a fourth bubble would push it out or the last view begins; a break does not end it.
- **Q3 The ceiling: "Four pages, then 'The note goes on' (Recommended)."** The words are the existing NP10 and journal words, "The note goes on; open it to read the rest".
- Q4, the look: not asked. A transition between states of the bubble needs a drawn page (`mockup.md`, "When one is needed"); it is not drawn in this run and stays an `Open:` on the entry.

Decision written: 0288 (amends 0085's RR9; amends 0203's RY7 for a long note; keeps RY5).

## The recommendation

**Pages, beside the walk, four at most.** The bubble keeps its size, place and look and its six lines. A note that needs more than six lines is shown in order, a page of whole lines at a time. A page stays for its characters at the reading rate (20 a second; today's nine seconds is one page of about 180 characters at 390). The pages turn by the bubble's own fade (a step with reduce motion). Nothing marks the pages: no number, dots or bar. After the fourth page the note ends on "The note goes on; open it to read the rest". The walker's wait stays as RY5 has it; the replay does not lengthen; the bubble stays up for its pages' time, over a card or a break as a short note's does today (RY7), and newer bubbles push it up as today. Pause and an open viewer hold the page, and a tap opens the whole note in the viewer as today.

Size **M**: about nine criteria, no architectural decision. Source files: `src/lib/ceremony/rhythm.ts` (the bubble's life by reading time, core, test first), `src/lib/ceremony/types.ts` (a bubble's reading progress), `src/lib/motionTokens.ts` (the reading rate and the ceiling), `src/components/ceremony/Bubbles.tsx` (the page window), `src/components/ceremony/layout.ts` (the page's pose); tests `replay/ceremony.test.ts` (RR9) and `replay/pace.test.ts` (RY7) change; the `replay` journey gets a seeded long note. The bubble stays six lines high, so `BUBBLE_ROOM` and `cardFloor` do not change and it does not collide with the card slices (G24 and the whole-picture slice edit `Cards.tsx` and `room.ts`'s card size).

### What the walk going on does (found, not invented)

The owner chose that the walker does not stand. What that does, in the code:
- **The walker's wait (RY5, `notePause`) is unchanged**, at most 5 s. A note of 120 words is about four pages: the walker leaves after 5 s and about 30 s of pages are read while the replay moves on. The replay's length does not change.
- **A card or a break that opens while the note pages.** Today `exitAt = max(min(ta + 9 s, pushed, max(beat, read)), ta + len)` (`rhythm.ts:428`): a note outlives the next card or break by its read time, over the card ("RY7: a note's bubble is never taken away before it could be read ... over the card"). The bubble is six lines high however many pages it has, so the card's floor (`cardFloor`, 160 px) is unchanged and a card still rests above it. What changes is how long: a photo card holds 4.5 s (`photoHold`), so a long note's pages can run through two or three cards. The eye is on the card or the note, not both; the pages keep their time while the eye is elsewhere, as a live feed does. Pause holds everything, and a tap opens the whole note.
- **"A fourth bubble pushes the note out"** (`rhythm.ts:423`, `R.bubbles` = 3: the bubble three arrivals later ends it). Today a note is out at the latest at nine seconds, so being pushed costs at most a few seconds. A note that lives 36 s meets this much more often: three more notes or memos inside its life, and its remaining pages vanish with only the bubble's 420 ms fade, a silent cut of the kind the owner asked to end.
- **The last view** (`closeClear`, RC24): a bubble goes a little into the pull-back. Today's read time can run at most 9 s into the close; 36 s would run a note through the last view, where the passed places and the date are named. A note late in the walk gets only as many pages as the replay has left after it: a long note at a walk's end is told less fully than one in the middle, because the replay keeps its length.
- **The corner's room.** Up to three bubbles of six lines are 474 px; on a 320 x 568 phone the column's `maxHeight` is 460 (`cornerHeight`), so the top bubble is already clipped when three stack (DEFERRED, "Two or three bubbles stacked"). A bubble that lives four times longer makes three at once more common; this is not made worse in kind, only in how often.
- **The ceiling is four pages as measured on the screen**, so it is about 720 characters at 390 and about 570 at 320 (181 and 142 characters a page). The 678-character, 120-word test note is four pages at 390 (23 lines) and five at 320 (29 lines): at 320 it ends on its fourth page and "The note goes on", where a 500-character note is whole.

None of this was the owner's to decide by me. The rule for a newer bubble, a break or the last view meeting a note that is still on its pages was theirs: they chose option A on 2026-12-03 ("Open for the owner", below).

The `/vision` block (re-run on the shape as answered):

```
## Vision
Idea: "Long messages on the replay screen, like really long notes, get truncated. Either we show the entire thing or show an auto-scrolling sort of behavior."
Verb: return (the replay brings a moment back worth having, truthfully) and honour (the moment arrives whole).
Touches: Always, "The lows stay in; a chronicle that flatters is not one you trust" (a silent cut is not an edit of the lows, but it chooses what is read; nearest Never row, "Editing out the lows"). Always, "Restraint in motion, colour and copy: the content is the novelty, not the chrome" (pages use the bubble's own fade; no scroll, no page marks; the replay keeps its length). Never, "Scores, streaks, completion, coverage" and "Tallies" (no "2 of 4", no dots counting pages; RR19, no progress bar). Never, "Writing the owner's words for them" (no summary or shortening by the app: the words shown are the owner's, in order). Decisions 0085 and RR9 (six lines, tap opens, nine seconds: amended), 0203 with RY7 (a note is never taken away before it could be read: amended for a long note) and RY5 (the walker's wait: kept), 0264 (a long clip holds its card whole: the precedent for giving a long thing its time), 0001 (the five beats in a fixed order: none added), 0169 and the memo-transcript call (not shown in the replay: unchanged), NP10 (a note reads as its words). The vision is silent on what a note still on its pages yields to a newer bubble, a break or the last view: put to the owner.
Verdict: aligned if reshaped
Shape: The bubble keeps its size, place, look and six lines. A note longer than six lines is shown in order in pages of whole lines of its own words, each for its reading time (20 characters a second), turning by the bubble's own fade (a step with reduce motion), four pages at most, then "The note goes on; open it to read the rest". The walker's wait and the replay's length are as today; the pages run beside the walk like a live feed and newer bubbles push the note up as they do now. Not the shape: the whole text at once (at 390 px the 120-word note is 477 px tall over the walker and the pins, and 20,000 characters cannot fit); a continuous scroll (30 s or more of moving text that needs Pause under WCAG 2.2.2 and falls back to pages with reduce motion anyway); the walker standing (the owner chose the walk goes on).
Precedent: Netflix timed text, 20 characters a second, at most two lines, in turns (verified, partnerhelp.netflixstudios.com). WCAG technique SCR36, a scrolling window serves only fast readers, the whole text made static is the remedy (verified, w3.org). Instagram Stories, long text split across stories or shown longer (unverified).
Criteria: 1. A note that needs more than six lines at the bubble's width is shown in order in pages of whole lines of its own words, no word dropped, up to four pages; a note of six lines or fewer shows exactly as today. 2. A page stays its characters at the reading rate, and a long note's bubble stays up for its pages' time, never less than today's; a page already up is never cut short, and the pages shown are fitted to the time the note has. 3. The walker's wait is RY5's and the replay's length is unchanged by a long note. 4. The bubble's size, place and look are unchanged, newer bubbles push it up as today, and no page mark, number or dot shows. 5. A note past four pages ends on "The note goes on; open it to read the rest", and so does a note a fourth bubble would push out or the last view would begin on before its pages are done: it ends after the page in view, a page up never cut short, and a break does not end it (the owner's call, 2026-12-03); never a bare "…". 6. Pause and an open viewer hold the page; Next and Skip behave as before; a tap opens the whole note in the viewer. 7. With reduce motion the pages change as a step, with the same times. 8. A frame is a function of its time (core, no timer); no screen imports `REPLAY_RHYTHM`. 9. The walk's replay and the day's show it alike, pictured at 390 and 320 px.
Open: the drawn page of the pages (a transition: mock-up needed). (What a note on its pages yields to, and the reading of "keep resuming the walk", were answered by the owner on 2026-12-03: option A, and yes.)
```

## Done when

The same screen, the same question: on the web build at 390 x 844, in the replay of a walk whose note is the 120-word, 678-character one, the note's whole text can be read as pages in order with no word dropped (four pages), the walker moving on after its wait and the replay no longer than before; at 320 px the same note reads through its fourth page and ends on "The note goes on; open it to read the rest", and a 500-character note reads whole; a note of one line shows as it does today.

## What the slice will touch

Files: `src/lib/ceremony/rhythm.ts`, `src/lib/ceremony/types.ts`, `src/lib/motionTokens.ts`, `src/components/ceremony/Bubbles.tsx`, `src/components/ceremony/layout.ts`; tests `src/lib/__tests__/replay/ceremony.test.ts`, `pace.test.ts` (changed), a new core test for the pages; the `replay` journey and `scripts/e2e/replayWalk.js` (a seeded long note). Layers: the bubble's life and reading progress are core (a function of time); the page window is a view. Native paths: the page's pose through `useLiveStyle` (`liveStyle.ts`, `setNativeProps`, untried), the measure of the line count, the largest text size. Checks first: `npm run check:affected`, `npm test`, the `replay` and `walk` journeys at 390 and 320 with `E2E_SHOTS`. G24 (the video card) and the whole-picture slice edit `Cards.tsx` and `room.ts`'s card size; this slice does not touch them as long as the bubble stays six lines high.

## Open for the owner

One call is open; the other two are answered (2026-12-03, in person).

1. **Open.** The drawn page of the pages (`mockup.md`: a transition between states of the bubble), approved before the build: today's bubble beside the pages (page 1, a middle page, the last page, the "goes on" ending at the ceiling, with reduce motion, at 390 and 320). Real-build pictures of today exist (above); the pages were pictured by overriding the DOM and are not the owner's drawing.
2. **Answered 2026-12-03: "Finish its page, then say it goes on (Recommended)" (A).** What a note still on its pages yields to: a newer bubble (the fourth), a break, or the last view. The options, recommended first:
   - **A (Recommended): fit the pages to the time the note has.** A page already up is never cut short; the note ends after the page in view when a fourth bubble would push it out, or the last view begins, and that last page carries "The note goes on; open it to read the rest" (the ceiling's own words, one rule for every end). A break does not end it (it outlives a break as a note does today). The newer bubble keeps its normal time. The note is told as far as its time goes and never silently cut. Cost: the plan counts pages in core by the time left (an estimate of characters a page, since core cannot measure text, as `said.ts` does).
   - **B: a note on its pages is never pushed out.** It holds its place to its last page; a fourth bubble stands as a fourth in the corner (the column grows; the card's floor and a short phone's room, DEFERRED, change). Cost: room on a small phone, the reserve under a card.
   - **C: the newer bubble waits** until the page turns. A memo's start is its walker's stop and its sound, so this holds a memo's own time back. The most invasive.
   - **D: today's rule, plain.** The fourth bubble ends the note at once, mid-page, with the words on the page it was on. Smallest, and the note's tail is lost to a stranger's arrival.
3. **Answered 2026-12-03: "Yes, that is what I meant (Recommended)".** The owner's reading of Q2, to confirm (recommended: confirm): the walker does not stand; the replay keeps its length; the pages run beside the walk like a live feed; the bubble stays up by its reading time up to four pages, other bubbles pushing it up as they do today.

## Engineering unknowns

- Core cannot measure text. The bubble's life must be planned from characters (a page of about 160 characters is midway between 142 at 320 and 181 at 390); the view measures the real line count and maps the bubble's reading progress to a page (`floor(progress x measured pages)`, at most four), so a page's time is about the reading rate within a fifth. How the two meet is the builder's, with a test at both widths.
- A frame is a function of its time (RC7): the page is read from the frame's reading progress, never from a view timer, so Pause, Next, a rebuilt telling and the screen reader's steps keep their places. A Next press that lands during a long note's pages shows the page its time says.
- The screen reader's step cuts a note at 300 characters (`StepThrough.tsx:15-17`, NP10, steward S7), the same truncation. Builder's note, not an owner call (S7 is the steward's, not the owner's): the step reads the whole note, since the person sets the pace by Continue; the replay's pages are not used there.
- RY7's spec text says the dwell counts the words "of the lines it shows"; the code counts every word (`rhythm.ts:169`). The slice writes it as the pages' time.
- Never run on a phone: all of the above on native, the page's pose by `useLiveStyle`'s native `setNativeProps`, the line-count measure, the largest text size (the 170 px cap is derived arithmetic).
