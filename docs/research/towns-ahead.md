# Towns ahead, and towns by the road: investigation (2026-12-13)

From: the owner's /investigate, 2026-12-13: "I want to be able to see which towns are on route. So effectively, if I'm on an interstate or a expressway, or really long stretches of road that cuts between town borders, based on my heading, you should be able to project out a list of towns in that direction, so that I don't necessarily have to pivot away from where I'm heading. Also, the caveat to that is I should be able to input a location and see what's on the way." Queued as G38 (an L, queued as its first M slice). Status: queued.

## What the owner saw

No picture; the ask is about two situations. What each shows today:

| Situation | What the app does today | Code |
|---|---|---|
| Driving a long road with no destination, wanting the towns ahead | Nothing: Plan an outing with no place proposes around where you stand ("How far to look", rings of towns, `areasAround`), in every direction; on a ride Explore names nothing (R12) | `src/lib/outing/areas.ts:61` `areasAround`; `src/lib/rides.ts:486` `ridingAt`; specs/rides R12 |
| A place typed in "Where to?", wanting what's on the way | **Built**: "Towns on the way" (JP1-JP57) lists every town near the straight line from you to the place, in order, with "How wide to look" (8, 15, 40 km), "Take this town along" and Start | `src/lib/outing/areas.ts:106` `townsAlong`; `src/lib/outing/useJourney.ts:156`; `src/components/outing/OutingPage.tsx` |
| The road to that place | Found by the road engine and drawn, but the towns are still those near the straight line, not the road (RE14 deferred) | `.claude/rules/roads.md`, "RE14 … is deferred"; `docs/DEFERRED.md`, the road engine step 2 |

## Why it reads wrong

1. **The outing has no notion of a direction without a place.** `areasAround` is a ring, `townsAlong` needs a `to`; nothing turns the way you are moving into a line (`src/lib/outing/areas.ts:61,106`). A heading exists only on the live dot (`src/lib/liveDot.ts:246`, the bearing between the last two positions while moving), never handed to the outing.
2. **On a curving road the straight line misses towns the road passes** and lists towns the road never meets: `townsAlong` measures off the straight segment (`areas.ts:111-117`); RE14, towns from the road found, was deferred when the road engine's step 2 shipped (`specs/road-engine/spec.md:125,237`).
3. **A ride is quiet on purpose.** DO2 (the owner's safety rule, decision 0218: "Nothing on a ride asks for a look or a tap"), DO8 and DO26 (nothing added to a ride's screen) and R12 (Explore names no place on a ride) were chosen; a list opened on a ride is the owner's call, answered below (decision 0299).
4. **Long ways hit the road engine's tile cap.** `tilesMax` is 60 z12 tiles (`src/lib/roads/rules.ts:34`), about a 150 km corridor at 4 km padding: past it the way is `long` and nothing is read, so RE14 must keep the straight line as its fallback.

Nothing here has run on a phone: the live dot's heading, the outing page and the road engine are web-verified only.

## How adjacent apps do it

Recorded in `docs/research/adjacent-apps.md`, a new job "See the towns ahead on the road you're driving (Earn)":

- **Garmin Drive** (Drive 52 manual): "While you are traveling on a highway or navigating a route that includes a highway, the Cities Ahead tool provides information about upcoming cities along the highway"; each city "the distance to the highway exit and the services available". https://www8.garmin.com/manuals/webhelp/drive52/EN-US/GUID-346636C4-D7A6-41F3-92F1-C9218CA3A685.html, read Dec 13. **Verified**. No route needed.
- **Garmin DriveTrack 71**: "From the map, select Map tools > Up Ahead"; road signs "available only while you are traveling on a highway or when your route includes a highway". https://www8.garmin.com/manuals/webhelp/garmindrivetrack71/EN-US/GUID-033B9E44-1B66-4923-9E36-F2DB57CA85A4.html, read Dec 13. **Verified**. Opened by the user, never pushed.
- **iExit** (iOS): "It figures out where you are on the Interstate, and shows you what's ahead"; US limited-access highways only; no destination. https://apps.apple.com/us/app/iexit-interstate-exit-guide/id401746066, read Dec 13. **Verified** (marketing copy). The model for no destination; a counter-example in part (cheapest gas ranks).
- **Apple Maps** (iPadOS 16): stops along the route only "while following a route": Add Stop on the route card. https://support.apple.com/guide/ipad/find-stops-along-your-route-ipad590dd01f/16.0/ipados, read Dec 13 through a fetcher's summary. **Partly verified**. Needs a destination: the counter-model for the first half.
- **Roadtrippers**: places within a distance of the route (already in the file, partly verified): the model JP already follows for the second half.

## Options

| # | Shape | Causes | Vision risk | Cost |
|---|---|---|---|---|
| A | **Leave it** | none | none | The interstate case stays unserved: the owner must name a place to see what is on the way, and the list keeps missing towns where the road bends |
| B | **"The way I'm going"** in Where-to's search: a heading turned into a far point, the existing Towns on the way view along it | 1 | Low: opened by a tap, read once (DO2 kept) | M: `areas.ts`, a heading core, `useJourney`, the search row, words; no native |
| C | **Towns from the road** (RE14): `townsAlong` measured off the road found, the straight line as fallback | 2, 4 | Low | M: `areas.ts`, `useJourney`, `roads/service`; a second set of reads when the road lands |
| D | **Follow the road you're on** ahead with no place (road engine forward from the fix, staying on the motorway) | 1, 2 | Low | L: a junction rule with no destination, tile reads ahead, names thin at z12 |
| E | A live list on the ride screen, rolling as you drive (iExit's way) | 1 | High: DO2, DO8, DO26 | M, and against the owner's safety rule |

## The owner's calls

Asked in person, 2026-12-13 and 12-14:

1. On a ride: "Open it any time (Recommended)" over a one-time passenger note or "Only when stopped". It never appears by itself, never speaks, never alerts. Decision 0299 records how this reads against DO2 and R12.
2. Ahead by: "Straight band along heading (Recommended)" over "Follow the road you're on" (D).
3. As you drive: "Read once, open again to refresh (Recommended)" over "Follows you" (E).
4. The destination half: "Include RE14 in this entry" over "Leave it as built for now (Recommended)" and "File RE14 as a separate entry now". This makes the entry an **L**: B first, C second.
5. Words: "\"The way I'm going\" (Recommended)"; the view it opens is headed "Towns ahead".
6. Not moving: "Shown, says it needs you moving (Recommended)": the row stays, dimmed, "Once you're on your way."; no compass.
7. Placement: "First row of the search (Recommended)", above what you type; the page is unchanged.

Engineering choices made here: the heading is the course over the last ~50 m within ~30 s of fixes (`liveDot`'s rule, read from the position the page already holds, or the open session's trace); "ahead" is a far point on that bearing at the band's length, so the whole Towns on the way machine (JP1-JP57, one function `townsAlong`) serves it unchanged.

## The recommendation

**L**, queued as its first slice **B (M)**, then **C (M)** in the same entry.

```
## Vision
Idea: "based on my heading, project out a list of towns in that direction … and I should be able to input a location and see what's on the way"
Verb: earn (where the towns are along the way you are already going; feeds the outing)
Touches: Always "A route is a suggestion; drifting is never nagged"; Always "Restraint"; Never "Nagging: off-route alarms"; Never "Tallies"; Never "A card or screen that lists what is left to find" (0230); decision 0218 DO2 "Nothing on a ride asks for a look or a tap", DO8, DO26; rides R12; JP1-JP57; RE14
Verdict: aligned if reshaped
Shape: opened only by a tap in Where-to's search, read once from where you are, never on the ride's screen, never spoken; towns in order along the way with "away" distances, no size, rank or count; the rest is Towns on the way as built
Precedent: Garmin Cities Ahead / Up Ahead (verified), iExit (verified), Apple Maps stops along a route (partly verified)
Criteria: nothing appears, sounds or alerts by itself on a ride; the list does not move while open; no town is ranked by size or popularity; no count of towns; no compass heading
Open: none
```

## Done when

On the web build, with the mocked GPS driving straight at 25 m/s on Plan an outing: tapping "Where to?" shows "The way I'm going" first; tapping it opens "Towns ahead" listing, in order, the seeded towns in the band ahead and none behind, each with how far away; standing still the row says "Once you're on your way." and does nothing. Then, with a place named whose road bends, Towns on the way lists the towns near the road found, not near the straight line.

## What the slice will touch

- Slice 1 (B): `src/lib/outing/areas.ts` (a far point on a bearing, core), a new core `src/lib/outing/heading.ts` (course from recent fixes), `src/lib/outing/useJourney.ts` (an `ahead` destination kind, read once), `src/lib/outing/journeyWords.ts`, the search sheet the field opens (`OutingPage.tsx`, the place search), the `journey` e2e journey. No native module, no storage, no new host.
- Slice 2 (C): `townsAlong` given a path (the way's thinned points) as well as a segment; `useJourney` re-reads the list when the road lands; `roads/service` untouched beyond `way`'s result; the fallback when `long`, `none` or `failed`.
- Checks first: `npm run test:feature outing`, `E2E_ONLY=journey`, `npm run check:affected`.

## Open for the owner

None: the look is a row in an existing search list and a heading over an existing view (mockup.md, "Not needed": a row of an existing kind; build and show at 390 and 320 px).

## Engineering unknowns

- The live dot's heading is from the screen's position, which lags a drive by ~20 s (`.claude/rules/roads.md`): good enough for a bearing, never for which carriageway.
- How the band reads on a long straight projection over 100 km where the road curves: the 40 km width absorbs most; C is the real answer.
- RE14 past `tilesMax`: the straight line stays, said by the page's existing straight-line line.
- Never run on a phone: the heading on native, the page, the road engine.
