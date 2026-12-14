# Watching a walk is opt-in when it stops: investigation (2026-12-13)

From: the owner's /investigate, 2026-12-12: "Sometimes after I perform a walk, I don't really need to feel the need to review it. So it should be a opt-in when the walk stops, just because sometimes I notice that the walk didn't really fulfill me, but it would kind of be nice just to be able to reference it later, so I wouldn't want to get rid of it." Queued as G39. Status: queued.

## What the owner saw

No picture; the flow, from the code (before pictures in `docs/mockups/watch-now-or-later/`, from the forgotten-stop run of Dec 6):

| Step | What draws or decides it | What it does today |
|---|---|---|
| Holding Stop on the paused walk | `stop()` in `src/app/walk.tsx:1201-1263` | Ends the walk (`stopEnd`, `endWalk`), then `router.replace('/replay/<id>')` (`:1249`); an empty walk is dropped with Undo instead (EW1) |
| Holding Stop on the recording bar | `endWalk` in `src/components/RecordingBar.tsx:343-383` | The same end, then `router.push('/replay/<id>')` (`:380`) |
| The replay opening | `src/app/replay/[id].tsx` | A first replay (no `ceremony` param): the reading beat (the streets read, `snapWalk`, `:121`, `:355`), the beats, waits at each moment (0004), the card |
| Leaving while it plays | `Skip` (`[id].tsx:768`) goes to the card, not out; Android Back and Escape leave (`stepBack`, `:248`) | Two taps out: Skip, then Not now |
| The card's way out | `not-now` (`[id].tsx:604-611`), `leaveCard` (`:259`) | "Not now": the walk kept unnamed, to Chronicle's Memories (0053, NV27, RM3) |
| Opening the walk later | `MemoriesScreen.tsx:399,532,563,586,651,710`, `HomeSheet.tsx:527,576`: `/replay/<id>?ceremony=0` | Always a re-watch (`rewatch`, `[id].tsx:202`): advances by itself, Done, no Name it, no gap question (0185) |

## Why it reads wrong

1. **Stop has one destination.** Both Stops route to the replay unconditionally (`walk.tsx:1249`, `RecordingBar.tsx:380`); there is no point between ending and watching where the walker chooses. Chosen on purpose (NV27, "Stop opens the replay"), so it is the owner's call to revisit, made in this run.
2. **Getting out costs two taps or a hidden gesture.** Skip goes to the card (`[id].tsx:768`), and only the card has Not now; G23 (queued) adds Not now to the reading beat only (decision 0285).
3. **"First replay" is decided by the route, not the walk.** Every list passes `ceremony=0`, so a walk left early is never watched as a first replay: no waits, no Name it, no gap question (0185's "a re-watch never asks"). A walk put off loses its ceremony for good.

Nothing here has run on a phone.

## How adjacent apps do it

From `docs/research/adjacent-apps.md`, "See a recording now, or later, as it ends" (added by this run):

- **Apple Watch**: End shows the summary at once, Done dismisses it, and the fuller review waits in the Fitness app. https://support.apple.com/en-asia/guide/watch/apd91635a9e6/7.0 . **Verified**.
- **Strava**: Finish opens a save step (Save, or Discard with a confirm) before the activity is posted; details are looked at later. https://support.strava.com/hc/en-us/articles/216917397-Recording-an-Activity . **Verified**.
- **Relive**: the video is made from an activity on request; the after-recording flow was not shown. **Unverified**.
- **AllTrails**: Finish saves; the activity is found later in the profile. Search summary only (403). **Unverified**.

None asks "now or later" in those words: Apple's is closest (shown, one tap away), Strava's is a step between ending and the record.

## Options

| Shape | Answers | Vision risk | Cost |
|---|---|---|---|
| A. Ask first: after Stop, "Watch it now" or "Later" on the replay's screen; Later to Memories, the first replay saved for the walk's first open | 1, 2, 3 | Low, if Later is never counted or chased | M: `replay/[id].tsx`, a core decision, `meta.ts`, e2e's Stop helper; no native module |
| B. The replay as today, with a quiet "Later" in its top row from the first frame | 2 (3 if paired with the saved first replay) | Low | S-M: `replay/[id].tsx`, `components/ceremony/layout.ts` (the top row at 320 px) |
| C. A switch in the walk's drawer, "Play the replay when it ends", on by default | 1 | Low; a setting decided before you know | M: `StartSettings`, both Stops, a per-walk meta |
| D. Leave it | none | none | Costs the walker the replay's opening on every walk they don't want to watch, and the walk's first replay if they leave |

## The owner's calls

Asked in person, Dec 13 (decision 0300):

1. "What should come after Stop?" Offered: Ask first (Recommended), Replay with Later, A switch mid-walk, Leave it. **Answer: Ask first (Recommended).**
2. "Where should the app land after Later?" Offered: Chronicle's Memories (Recommended), The tab you were on. **Answer: Chronicle's Memories (Recommended).**
3. "For a walk put off with Later, what should its first open be?" Offered: Its first replay (Recommended), A re-watch, as today. **Answer: Its first replay (Recommended).** Amends 0004.
4. The mock-up (https://claude.ai/artifact/KgWeer39kJCQHGPKufjYXN, `docs/mockups/watch-now-or-later/`). Offered: Approve as drawn (Recommended), Asked on the walk screen, Redraw. **Answer: "Approve as drawn (Recommended)"** (Dec 14).

## The recommendation

Shape A, as approved. **Size M**: about nine criteria over four or five source files, no architectural decision (a meta family, not a schema change), no native module.

```
## Vision
Idea: Reviewing a walk should be opt-in when it stops: some walks don't fulfil you, but you still want them kept to look at later.
Verb: return (giving a walk back "at the right time": now, or when you choose to open it).
Touches: Always, "The lows stay in" (a walk not watched is still kept whole and listed like any other, never hidden or deleted); Never, "Nagging … re-engagement pushes" (nothing may chase a walk left for later); Always, "Restraint … in copy" (the ask judges nothing). Decisions 0004, 0053 and NV27, 0185, 0285.
Verdict: aligned
Shape: as asked, if Later stays quiet: no badge, dot, count or reminder of walks not watched; the ask's words judge nothing.
Precedent: Strava's Finish opens a save step (Verified); Apple Watch shows the summary at once with Done, the fuller review later in Fitness (Verified); Relive makes the video on request (Unverified).
Criteria: Holding Stop ends and keeps the walk whatever is answered, or if nothing is. Later lands on Chronicle's Memories with the walk listed like any other. Nothing anywhere counts, marks or reminds of walks not watched. The ask's words name no judgement of the walk.
Open: none (answered: its first replay on its first open).
```

The slice's criteria:

1. A held Stop, on the walk screen or the recording bar, of a walk that is not dropped, opens the replay on the ask: the walk's own line on the reading ground, its title, distance and time, "Kept in Chronicle either way.", Later (outlined) and Watch it now (filled), as drawn. Nothing is read and nothing plays.
2. Watch it now plays the first replay exactly as today: the reading beat, the beats, the waits, the card with Name it and Not now, the gap question once.
3. Later goes to Chronicle's Memories; the walk is in Walks and its moments in Lately (NV27, RM3).
4. Android Back, Escape, the browser's Back, a reload or a closed app at the ask count as Later: the walk is kept and put off.
5. A walk put off plays its first replay the first time it is opened from anywhere (Memories, Walks, Days, the place sheet, a card), with no ask; it is a re-watch after that.
6. A walk stopped before the build, or watched once, opens as a re-watch, as today.
7. Nothing counts, marks or reminds of walks not watched: no badge, dot, list, line or notification (a source scan of the slice's files).
8. At 320 px the sheet's words and buttons fit, a title over two lines wrapping without pushing the buttons off the screen; the buttons are 48 high.
9. A screen reader lands on the sheet's title, hears the line, then Later and Watch it now by their words.

## Done when

On the web build, a walk with one photo: hold Stop, and the replay's screen shows the walk's line with "Later" and "Watch it now", nothing moving. Tap Later: Chronicle's Memories, the photo in Lately, the walk in Walks. Open the walk from Walks: it plays its first replay, waits at the photo, ends with Name it and Not now. Open it again: it plays through with Done.

## What the slice will touch

- `src/app/replay/[id].tsx`: the ask as the first replay's opening, before `reading`; `rewatch` decided by the walk's flag as well as `ceremony`; the leave handlers (Back, Escape) at the ask.
- A core module beside the replay's (`lib/replay/` or `lib/ceremony/`): which way a replay opens (ask, first, re-watch) from the route's param and the walk's flag; test-first.
- `src/lib/meta.ts`: a `META_FAMILIES` entry (a per-walk flag, as `day_watched` and `gaps_asked`), stored when the ask shows and cleared when the first replay begins; no migration.
- The words in `lib/quietLines` or beside the ask.
- e2e: the harness's Stop helpers (`holdStop`, `toStop` and the waits for `/replay/`) tap Watch it now, so every journey that stops a walk keeps its path; the `replay` and `tabs` journeys add the ask's checks and pictures at 390 and 320 px; `qol`'s held Stop (DEFERRED's race) is touched by the same helper.
- Checks to run first: `npm run check:affected`, the `replay`, `tabs` and `qol` journeys.

## Open for the owner

None.

## Engineering unknowns

- The title before the streets are read: the walk's area is placed later, so `suggestTitle` may read "Thursday evening walk" on the ask where the card later says "… in Fox Point". The drawing shows the card's title; the builder shows what is known and says so in the review.
- The distance before the read: the card's distance comes from the summary (`[id].tsx`, `s?.distance_m`); the ask needs one from the trace as recorded, or the line without it.
- G23 (queued) draws the walk's own line on the reading ground; whichever lands second reuses the other's line.
- Never run on a phone: the sheet, Android Back at the ask, a killed app with the ask up, VoiceOver's order.
