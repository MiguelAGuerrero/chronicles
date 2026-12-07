<!-- Repo first: from the owner's proposal G29 (docs/STATUS.md, "Next evolutions"; filed 2026-12-06 by /tend evolve navigation from an
     unmet expectation, E-navigation-5), answered yes in person 2026-12-06 ("Yes, with the recommended answers (Recommended)": the
     switch off until turned on, no row until every walk near the way is read, offered with a chosen destination), built under
     `/tend inbox G29 yes`. Not a tab of the concept doc (https://claude.ai/artifact/6P9aUdZJAdReBi6yFVtwa7). It supersedes the
     sentence of decision 0095 "'Streets new to you' is not offered" (decision 0293); `specs/scenic-routes/spec.md` (SR1-SR15)
     is not edited: its Deferred line (l.63) changes by the owner's hand. -->

# A way that leans toward streets your walks haven't been down (NU)

Dec 7, 2026 · the owner

Go here offers the direct way and one way per leaning switched on (green, sights, storefronts; decision 0095). This slice adds a
fourth leaning, **New to you**: a way that goes down named streets none of the walker's recorded walks has been down, said in
words ("down Hope Street, not on your walks"), never counted, offered beside Direct only when the walker has switched it on.
It is the first leaning steered by the walker's own record and not by the map's open data, which is why it is off until switched
on (the owner's call, below). The persona (`docs/VISION.md`, "Who it is for": they value novelty and exploration) is the ground:
no adjacent app offers it.

## What the entry said and what the build found (the cost, measured)

The entry (G29) costed this at "about nine source files and four test files" and named one narrow call,
`Db.visitedSegmentIds()`, read "over every walk" and matched "by street name". Measured from the code, Dec 7:

- **The read.** `visitedSegmentIds()` returns segment ids only; a street's name is not in it, and a named street's other pieces
  (the same name, other ids, outside the corridor) are exactly what the replay's "first time down" clause counts as walked
  (`finish.ts` `snapWalk`: `streetKeysBefore(walk.started_at)`, keys are `name:<street>` or, unnamed, the segment id). Criterion NU3
  cannot be held by ids. The read that holds it is the replay's own, `Db.streetKeysBefore(Number.MAX_SAFE_INTEGER)`: every
  walk's street keys, one call, existing in both stores. It is not "narrow": SQLite runs `SELECT DISTINCT … JOIN walk`, and the
  web store reads the whole `visited_segment` store and filters it (`index.web.ts`).
- **Its cost** (measured on the app's own SQLite schema in Node, and on real IndexedDB in Chromium; walks x visited rows each;
  `/tmp/…/g29/measure-sqlite.mjs`, `measure-idb.js`, not in the repo):

  | A library | Visited rows | SQLite, keys | SQLite, ids (the entry's) | IndexedDB, keys | IndexedDB, ids (the entry's) |
  |---|---|---|---|---|---|
  | 50 walks x 300 | 14,813 | 15 ms | 5 ms | 92 ms | 35 ms |
  | 200 walks x 400 | 79,331 | 69 ms | 29 ms | 538 ms | 169 ms |
  | 500 walks x 600 | 298,000 | 222 ms | 40 ms | 2,531 ms | 607 ms |

  A phone's SQLite is slower than this desktop's (not measured: `docs/NATIVE_UNVERIFIED.md`). The read runs once per Go here with
  the switch on, beside the corridor's tile read (seconds, cancellable), inside "Finding a route", and is given 5 s of its own: past
  it, no New to you row and the other leanings are untouched (NU3b). With the switch off nothing is read.
- **The files.** Eight source files and `scripts/features.js`, not nine named: `nav/scenic.ts`, `nav/scenicSignals.ts`,
  `nav/scenicRead/shell.ts`, `nav/useNavigation.ts`, `components/RouteLeaningSettings.tsx`, `routeLeanings/shell.ts`,
  `components/RoutePreview.tsx` (a New to you row wraps whole) and `app/walk.tsx` (the map's fit leaves room for a card taller than
  300 px). `nav/types.ts` need not change (`Waypoint.leanings` takes the `Leaning` type), and the drawers' reads are one component
  (`RouteLeaningSettings`, hosted by `walk.tsx:2180` and `StartSettings.tsx:72`; `useReady.tsx` reads no leaning), so neither
  drawer's file changes. The entry named no read for criterion 4: `Db.listWalks()` and, for an unsnapped walk, `Db.getPoints()`
  (at most eight; NU4). Tests: `newToYou.test.ts` (new), `routeLeanings.test.ts`, `scenicRead.test.ts`, `goHere.test.ts`, and the
  `scenic` journey.

## Vision

```
Idea: a way that leans toward streets your walks haven't been down, beside Direct and the three leanings (E-navigation-5; decision 0095's Deferred "Streets new to you"; VISION, "Who it is for").
Verb: Earn (does it raise what you notice, or only what you are told)
Touches: Never "Scores, streaks, completion, coverage, levels, badges, leaderboards" and "Tallies such as '12 of 87' or '40%'" (the row never counts or shares streets; the risk is the mechanism, kept a preference by the 30% detour, the 100 m floor, Direct first and highlighted, and the switch off until turned on); Never "Several ways ranked by minutes" (a distance, no time, as 0095); Always "A route is a suggestion", "Counts are words" and "Moments and the trace are truth" (the walked streets are read from the walker's own recorded walks, a cache, never patched); decisions 0095 (its sentence "'Streets new to you' is not offered" is superseded by the owner's yes: decision 0293), 0052 (the replay's "first time down" clause), 0066 (familiarity is said in words; not a reason to steer by it), 0212.
Verdict: aligned if reshaped
Shape: the entry's, reshaped by the steward (before filing): a fourth switch and a fourth row "New to you", off until turned on; the walked streets read from every walk, matched by street key as the replay matches them; no row until every walk near the way is read; Direct stays first; the notices "No walks of yours near here" and "No new streets on the way"; one row for alike ways.
Precedent: Apple Maps' walking Options avoid "hills, stairs, or busy roads" and none leans toward ground the person has not been on; Apple Maps' Visited Places and Google Maps Timeline read one's own past as data; Fog of World's percentage explored is the counter-example the row never becomes.
Criteria: NU1-NU10.
Open: none (the three Open lines of G29 are the owner's yes: switch off, no row until every walk near the way is read, offered with a chosen destination).
```

(The gate is the entry's: G29's `/vision` block, run by the steward before filing and by the owner's answer; it was not run again.)

## Decisions

The owner's calls, in person, Dec 6 (AskUserQuestion, "Yes, with the recommended answers (Recommended)"), words verbatim:

- **The switch:** "the New to you switch OFF until turned on (for a person who saved their switches and one who never did alike)".
- **Unread walks:** "no row until every walk near the way is read (criterion 4)".
- **When it is offered:** "offered with a chosen destination (the loop with no destination stays a later slice)".
- **0095's sentence** "'Streets new to you' is not offered" is superseded (decision 0293, a new record; 0095 is not edited).
- **The expectation lines E-navigation-1..5** were ratified as drafted the same day; this slice gives E-navigation-5 its check.

Chosen as the build's own (named so the owner can overrule them):

- **The read is `streetKeysBefore`, not `visitedSegmentIds`** (above): the one read that holds NU3; given a 5 s timeout of its own.
- **A street is called unwalked by the nearest unwalked named line within 5 m of the way's own metres** (the route's points lie on
  the street pieces' own geometry, so 5 m only tolerates a junction), not by a wider reach as storefronts use: a walked street
  crossing unwalked ones does not count them (NU2's test).
- **More than eight unsnapped stopped walks** are not looked at one by one (each would read its trace): the row is not offered
  (NU4), the safe side of "nothing is called new".
- **The open walk's own earlier streets** are not read (a walk has no visited rows until it is stopped and snapped): "your walks"
  are the recorded ones, which is also what the replay's "first time down" counts for the walk when it ends.
- **A New to you row wraps whole** (its title and its line have no line limit) where the other rows keep today's limits, so with
  the switch off nothing is drawn differently (NU10); the map's fit leaves room for the taller card only for a preview with a New to
  you row.
- **The row's words:** title "New to you"; the passes line "down Hope Street and Wickenden Street, not on your walks" (up to two
  streets, in the order passed); the notices "No walks of yours near here" and "No new streets on the way".

## Mock-up

Not needed: a fourth switch and a fourth row of the kinds the settings and the preview already draw, small elements on existing
screens, no new screen, sheet, dialog, flow, transition or component and nothing regrouped (`.claude/skills/mockup.md`, "When one is
needed"; decision 0259; the entry's own line). The pictures at 390 and 320 px, and at 320 x 568 with five rows, go in the report.

## How adjacent apps do it

The job: choose a way on foot to a place (`docs/research/adjacent-apps.md`, "Suggest a way on foot (Earn)"; "Where you have been:
visits and history (Return, Earn)").

- **Apple Maps** (iOS 27): touch and hold, then Go or Steps; Options avoid "hills, stairs, or busy roads". No option on the page
  leans toward ground the person has not been on; how several routes are listed is not on the page. Source:
  https://support.apple.com/guide/iphone/get-walking-directions-iph8eae299d1/ios , read Nov 17, 2026. **Verified**.
- **Apple Maps Visited Places**: "helps you keep track of places you've been". The nearest to reading one's own past as data.
  Source: `docs/research/adjacent-apps.md`, "Where you have been: visits and history", read Nov 17, 2026. **Verified**.
- **Google Maps Timeline** (Android): a day kept on the device. Source: https://support.google.com/maps/answer/6258979?hl=en&co=GENIE.Platform%3DAndroid ,
  read Nov 17, 2026. **Verified**.
- **Fog of World**: ground you have been on, as a percentage explored. The counter-example the row never becomes (a tally; VISION Never).
  Source: from memory, unverified. **Unverified**.

Departs: no adjacent app offers a way that favours ground the walker's own walks have not covered (none found among the apps the file
lists; not yet recorded there); their job is the way there, and this person's is to notice. The data is their own recorded walks, on the
device.

## Where it is found (the finding criterion, decision 0167)

A person who was not told where to look finds the switch in the walk settings' Scenic routes, beside Green, Sights and Storefronts,
by its word "New to you" and its note, on the ready bar's settings and the walk's drawer (one component). They find the way where they
find the others: the row "New to you" in Go here's preview, in the places it comes up today. Neither is a control found only by its
test id: the words are on screen.

## Every surface, from the code (decision 0167)

- **The switches** (`RouteLeaningSettings`, `grep -rn "<RouteLeaningSettings" src`): `walk.tsx` (the walk's drawer) and
  `StartSettings.tsx` (the ready bar's): NU1 in both, one component.
- **The preview** (`<RoutePreview`): `walk.tsx` only. Go here's entries are all `useNavigation.goTo`: a long press, a pin's viewer, a
  mark, a place, a place's offer; none changes (NU2). A reload resumes through the same `goTo` with the saved destination (NU7).
- **Not offered, by design:** Walk me back (`kind: 'start'`, SR12), Explore's Walk here (no preview), a suggested kind walk and the
  planner's own way (`dest.suggested`, `dest.path`), the outing's journeys (their own "leanings", `lib/outing/leanings.ts`, a
  different thing).
- **Who reads the leanings:** `walk.tsx:537` and `StartSettings.tsx:53` read only `includes('sights')` (the places on a walk), so the
  fourth leaning changes neither.

## Criteria

- **NU1. The switch.** A fourth switch, "New to you", with the note "Through streets your walks haven't been down", stands after
  Storefronts in the walk settings' Scenic routes, in the ready bar's settings and in the walk's drawer, in the same row form
  (a 44 pt row, a glyph, its word and its note). It is **off until switched on**, for a person who never saved their switches and
  for one who saved them before alike; a saved choice is kept across a reload, and a saved list is read as it was saved (a list of
  the first three does not gain it; an empty list is all four off). The other three keep their defaults (on for a person who never
  saved). The settings' line says "up to four a little longer". Someone who was not told finds it by its word in the walk settings.
- **NU2. The row.** With New to you on, Go here's preview offers a row "New to you" beside Direct and the other leanings, with its
  own distance in words, within the same 30% detour and 5 km reach as the others, only when the way passes down at least 100 m
  more named, unwalked street than Direct does (named streets only; an unnamed piece never counts; a walked street crossing
  unwalked ones counts none of them) and the row names at least one of them, each as "not on your walks". The row says no count, no
  share and no "most", "all" or "first"; Direct stays first and highlighted. When Direct already goes down unwalked streets, no row
  is offered unless the way gains 100 m on it.
- **NU3. Unwalked is the replay's own word.** A street is unwalked when no recorded walk credited it: the walked street keys come
  from one read of every walk (`streetKeysBefore`, no newest-N bound), matched by street key (`name:<street>` where the street has a
  name, the segment id where it has none) as the replay's "first time down" clause matches them, so a street the row calls unwalked
  is never one that clause calls familiar, whichever piece of it a walk was on. The read is for the corridor only and kept by
  nothing (no table, no meta: nothing but the switch is stored); the corridor's streets are never patched with it.
- **NU3b. The read is bounded, and only with the switch on.** With New to you off, no walk, trace or visited row is read for Go
  here. With it on, the read is `streetKeysBefore`, `listWalks` and at most eight `getPoints`, run beside the corridor's tile read; it
  is given 5 s, and past it no New to you row is offered and the other leanings are untouched.
- **NU4. Only when every walk near the way is read.** The row is offered only when every stopped walk with a trace near the way (a
  fix inside the corridor's box) has its visited rows (`snapped_build` set). With one unsnapped walk near the way, or more than
  eight unsnapped walks (not looked at one by one), no row is offered and nothing is called new; an unsnapped walk far from the way
  changes nothing.
- **NU5. Nothing to say, said in words.** With no recorded walk near the way (none of the corridor's streets has been walked), or
  when the way passes down under the floor of new street, no row is offered. When New to you is the only leaning on, the walk goes
  Direct at once with the notice "No walks of yours near here" in the first case and "No new streets on the way" in the second
  (never "Nothing new to you", never a count, never "familiar"); with an unread walk near (NU4) the notice is today's "No scenic way
  nearby". With other leanings on, today's notices are unchanged.
- **NU6. One row for alike ways.** Where New to you and another leaning give nearly the same way (80% shared, SR7), one row says
  both, each in its own words ("Through green, new to you"), with one distance, and that way passes down a named unwalked street;
  otherwise they are two rows.
- **NU7. Off route, reload, Walk me back.** A re-route off a New to you way keeps the leaning (SR10; the direct way when none
  gains); a reload resumes it with the leaning saved in the destination, reading again (SR11); Walk me back never gets it and reads
  no walks (SR12).
- **NU8. Whole at 390 px, 320 px and five rows.** At 390 and 320 px, and at 320 x 568 with five rows (Direct and four), the rows
  and the switch wrap with the longest street name and no word is cut; each target is 44 pt; each row's spoken label says the whole
  row (SR14's form); and the highlighted route stays drawn and in view above the card.
- **NU9. No tally.** `npm run check:vision` stays clean: no digit count of streets, no percent and no "never walked" tally anywhere
  the leaning draws.
- **NU10. Nothing changes with the switch off.** With New to you off (every person's default), Go here's rows, their words, the
  card's look, the map's fit, Walk me back, Explore's Walk here and a scenic re-route are exactly today's: the old and new
  `routeOptions`, `rowWords`, `scenicRouteSource` and the preview's styles agree on every input without the fourth leaning.

## Routes and data

- No new truth, no schema change, no migration, no derivation rule (`SNAP_RULES`, `STREET_CODE`, `LANDING_CODE` unchanged), no new
  host, no dependency, no native module. The fourth leaning is a value of the existing meta `route_leanings` and of the destination's
  `leanings` in meta `nav`; the walked street keys are read for each Go here and kept by nothing.
- Reads truth (walks, visited rows are cache read as the replay reads them), writes none.

## Deferred

- The loop with no destination ("back here in 30 min"): a later slice with its own entry (the owner's call: offered with a chosen
  destination).
- A sixth kind of row, a choice of detour size, and "streets walked once" against "often": not offered (restraint).
- The row's cost on a phone (`docs/NATIVE_UNVERIFIED.md`): the native read of every walk's street keys; never run on a device.

## Record
