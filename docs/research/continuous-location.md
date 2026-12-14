# A live position between walks: investigation (2026-12-14)

From: the owner's /investigate, 2026-12-14: "Allow continuous location services. Only log gps when in a session". Queued as G40. Status: queued.

## What the owner saw

No picture. Asked what they ran into, the owner named four things (all of them). Each one, and the code behind it:

| What the owner meets | Where it comes from |
|---|---|
| The dot is stale, or muted with "From where you were five minutes ago." | One fix per front, then a timer ages it: `src/lib/locate/front.ts` (`HERE_FOR_MS`, `POSITION_AGE_TICK_MS`), decision 0275 |
| A wait for a fix at Start, Locate or a capture | Each reads afresh and waits up to 10 s for ≤ 50 m: `locateOnce`, `src/lib/locate/index.native.ts:10`; `src/lib/useLocate.ts:45`; `src/components/walk/useReady.tsx:113` |
| A plan from a place already left | A planning page reads once as it opens and on the app's return: `src/lib/locate/usePagePosition.ts`; Explore keeps one fix in memory, `src/lib/lastFix.ts` |
| "Remind me here" never fires between walks | The check runs only on a walk's fixes: `checkRecalls(walkId, path)`, `src/lib/discovery/recallCheck.ts:130`; deferred in decision 0032 and `docs/DEFERRED.md`, "Reminders and notifications" |

"Only log GPS when in a session" is already true: only a walk's recorder (`src/lib/recorder/index.native.ts:109`, the
background task) keeps readings; `src/lib/gpsLog.ts` is a walk's own readings for the share sheet.

## Why it reads wrong

1. **Nothing watches between reads, on purpose** (decision 0273, "Not a watch while Explore or Navigate is on screen";
   NV17, "Nothing tracks while you stay on the tab"; 0036). The dot moves only when a screen comes to the front again.
   This was the owner's call on Nov 27, not a bug.
2. **A read waits for a good fix** (`LOCATE_MAX_ACCURACY_M` 50 m, `LOCATE_TIMEOUT_MS` 10 s,
   `src/lib/locate/types.ts`): each Start, Locate or capture outside a walk starts a cold read.
3. **The age rules show the cost of 1**: with no new read, a fix is muted at five minutes and dropped at thirty (0275).
4. **Reminders hang on a walk id** (`checkRecalls(walkId, …)`, `afterFire`): with no walk there is no check.

Never seen on a phone: every location read outside a walk (all of `lib/locate` native is in `docs/NATIVE_UNVERIFIED.md`).

## How adjacent apps do it

`docs/research/adjacent-apps.md`, "Keep your position live while the app is open, keeping nothing until a recording
starts" (new, Dec 14), and "Know where you are when a screen lists or plans from it":

- Apple: "When In Use: Your app can use all location services and receive events while the app is in use"; "Whenever
  possible, request only When In Use"; Always is for apps that record "numerous locations throughout the day".
  **Verified** (developer.apple.com).
- Android: "Allow only while using the app: The app can use your location only when you're using that app."
  **Verified** (support.google.com).
- Apple Maps and Google Maps keep the dot live while open; Strava and AllTrails show you on the map and keep a track only
  after Start. From memory, **unverified** (AllTrails' help page refused automated reading).

## Options

| # | Shape | Answers | Vision risk | Cost |
|---|---|---|---|---|
| A | A live watch while the app is in front, stopped in the back, nothing kept between walks; screens, captures and plans read it | 1, 2, 3 | Amends 0273 and NV17; keeps 0036 and the Never line | M: `lib/locate` (native and web), a new core module, Explore, Navigate's ready map, the planning pages, captures; native unverified |
| B | A as an opt-in switch, off by default | 1-3 for those who turn it on | As A | A plus a setting |
| C | Always-on, the app closed too ("Always", a background task between walks; readings thrown away unless a walk is open) | 1-4, reminders with the app closed | Out: reverses 0036 and VISION.md Never "All-day tracking" | L, native only |
| D | A, and reminders checked from the same watch between walks with the app open | 1-4 (4 in front only) | As A; a reminder is opt-in per capture (0032) | A plus S: `discovery/recallCheck`, `ReminderCard` over any tab |
| E | Leave it | none | none | The owner keeps meeting all four |

## The owner's calls

Asked in person, Dec 14 (decision 0301):

1. How far "continuous" goes: **"Live while app is open (Recommended)"**. Offered: an opt-in switch; all the time, the
   app closed too.
2. What they ran into: **all four** (the dot stale or muted, a wait for a fix, a plan from an old place, reminders
   between walks).
3. Reminders between walks: **"Yes, while app is open"** (the recommended option was "Later, its own entry"). Offered
   also: reopen background for it.
4. Where it shows: **"Same card, any tab (Recommended)"**. Offered: a system banner; a quiet line on the map tabs.
5. How often between walks: **"Once a day per place (Recommended)"**. Offered: again after you leave (200 m); once
   until the next walk.

## The recommendation

D, built as an **L** in two slices: first **the live position (M)**, then **reminders between walks with the app open
(S)**, which reads the first's watch.

```
## Vision
Idea: Allow continuous location services; only log GPS when in a session.
Verb: earn (where you are is current when you explore, plan and set off), honour (a capture placed at once), return (a reminder comes back at its place)
Touches: VISION.md Never "All-day tracking | One fix per moment (0036) | A walk you start; a moment's one fix"; Never "Nagging" (a reminder is opt-in per capture, 0032); Never "Data leaving the device"; decisions 0036, 0273, 0275, NV17, 0032.
Verdict: aligned if reshaped
Shape: foreground only: one watch while Chronicles is in front, stopped in the back, "While Using" only, nothing stored between walks; a reminder between walks only with the app open, once a day. The app-closed shape (Always, a background task) is out unless 0036 is reversed.
Precedent: Apple's When In Use guidance and Android's "only while using the app" (verified); Apple and Google Maps' live dot, Strava's and AllTrails' track kept only after Start (unverified).
Criteria: below.
Open: none (asked in person).
```

**Slice 1, the live position (M, about 9 criteria):**

1. Between walks, while the app is in front and location is allowed, one watch runs; the walker dot on Explore, Navigate's
   ready map, Plan an outing and the walk planner follows each fix.
2. The watch stops when the app goes to the back (`background`, the web's hidden page) and starts again at the front; a
   passing `inactive` neither stops nor reads (0273's `appReturn`).
3. While a walk is open the recorder's fixes feed the same position and the between-walks watch does not run (one
   source at a time).
4. Nothing is stored between walks: no TracePoint, visited row, GPS-log line or meta written by a fix (a test counts writes).
5. The permission asked stays "While Using" / foreground; nothing between walks asks for background or Always.
6. While fixes come, the dot is full and "You're here" (no "From where you were …"); when they stop coming (indoors), the
   fix ages as 0275 says.
7. Start, Locate and a capture outside a walk use the watch's fix when it is fresh and good enough (≤ 50 m, ≤ 15 s), with
   no new wait; otherwise they read as today.
8. A planning page's "Around here" follows the live fix; a move does not reframe a map or drop a pick except as 0275's
   "Keep the pick" says.
9. Location refused or off: as today, the notice and no dot; no watch starts.

**Slice 2, reminders between walks (S, about 4 criteria):** 10. With the app in front between walks, a reminder whose
place is within `reachM` of a live fix fires. 11. It shows as the walk's own reminder card over whatever tab or page is
in front, no notification. 12. Between walks each reminder fires at most once a calendar day; a "once" reminder ends at
its first fire; on a walk, once a walk as today. 13. With the app in the back nothing fires between walks.

## Done when

On the web build at 390 x 844 with mocked GPS, between walks, Explore's dot follows a moving position without leaving the
tab, never reads "From where you were …" while fixes come, Locate and a capture place at once, the planner's "Around
here" is the new place, the walk store holds no new readings; and (slice 2) coming within reach of a reminded moment shows
its card over Explore, once that day. On a phone, the same with the screen on.

## What the slice will touch

- `src/lib/locate/` (`index.native.ts`, `index.web.ts`: a `watchHere` beside `locateOnce`; `front.ts`, `pagePosition.ts`;
  a new core module for "which source, is it fresh"), `src/lib/lastFix.ts`, `src/lib/useLocate.ts`,
  `src/components/walk/useReady.tsx`, `src/app/(tabs)/explore.tsx`, `src/lib/locate/usePagePosition.ts`,
  `src/lib/useCaptures.ts`; slice 2: `src/lib/discovery/recallCheck.ts`, `recall.ts`, `src/components/ReminderCard.tsx`,
  the root layout that hosts the card.
- Layers: the decisions in core with tests first; the watch an adapter; one shell owning its lifecycle.
- Journeys: `explore`, `tabs`, `reminders`, `launch`; the e2e's `window.__geo` counter becomes a watch check.
- Specs reworded in the owner's doc: NV17, current-position (YH*), reminders-anywhere's "fires only on a walk".
- Checks first: `npm run check:affected`; read `.claude/rules/explore-find-you.md`, `reminders.md`, `recording-and-traces.md`.

## Open for the owner

None: every call above was answered in person.

## Engineering unknowns

- Accuracy and interval of the between-walks watch (High at 1 s drains the battery with the app open; Balanced or a
  distance filter of a few metres is the builder's call, measured).
- Where the one watch lives (a shell owned by the root layout, started and stopped by `AppState`), and how it hands over
  to the recorder at Start without a gap or two watches.
- The day for "once a day" kept without a schema change (a meta key per reminder), so no migration.
- Never run on a phone: the watch, its stop in the back, its battery cost, iOS with Precise Location off, the card over a
  tab; each goes into `docs/NATIVE_UNVERIFIED.md` with the build.
