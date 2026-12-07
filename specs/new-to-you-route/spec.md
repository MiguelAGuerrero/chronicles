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
  `/tmp/claude-0/s/052761076741/scratchpad/g29/measure-sqlite.mjs` and `measure-idb.js`, scratch files, not in the repo):

  | A library | Visited rows | SQLite, keys | SQLite, ids (the entry's) | IndexedDB, keys | IndexedDB, ids (the entry's) |
  |---|---|---|---|---|---|
  | 50 walks x 300 | 14,813 | 15 ms | 5 ms | 92 ms | 35 ms |
  | 200 walks x 400 | 79,331 | 69 ms | 29 ms | 538 ms | 169 ms |
  | 500 walks x 600 | 298,000 | 222 ms | 40 ms | 2,531 ms | 607 ms |

  A phone's SQLite is slower than this desktop's (not measured: `docs/NATIVE_UNVERIFIED.md`). The read runs once per Go here with
  the switch on, beside the corridor's tile read (seconds, cancellable), inside "Finding a route", and is given 5 s of its own: past
  it, no New to you row and the other leanings are untouched (NU3b). With the switch off, and no way chosen as New to you, nothing
  is read. A timed-out IndexedDB `getAll` cannot be cancelled and keeps running: repeated timeouts stack reads (2.5 s measured at
  300k rows against the 5 s race: the margin is real, the stacking is filed, `docs/NATIVE_UNVERIFIED.md` and `docs/DEFERRED.md`).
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
Touches: Never "Scores, streaks, completion, coverage, levels, badges, leaderboards" and "Tallies such as '12 of 87' or '40%'" (the row never counts or shares streets; the risk is the mechanism, kept a preference by the 30% detour, the 100 m floor, Direct first and highlighted, and the switch off until turned on); Never "Several ways ranked by minutes" (a distance, no time, as 0095); Always "A route is a suggestion", "Counts are words" and "Moments and the trace are truth" (the walked streets are read from the walker's own recorded walks, a cache, never patched); decisions 0095 (its sentence "'Streets new to you' is not offered" is superseded by the owner's yes: decision 0293), 0052 (the replay's "first time down" clause), 0066 (familiarity is said in words; not a reason to steer by it), 0212, 0222 (the owner removed the bold, counted unwalked-streets emphasis on Nov 18: see "Against 0222").
Verdict: aligned if reshaped
Shape: the entry's, reshaped by the steward (before filing): a fourth switch and a fourth row "New to you", off until turned on; the walked streets read from every walk, matched by street key as the replay matches them; no row until every walk near the way is read; Direct stays first; the notices "No walks of yours near here" and "No new streets on the way"; one row for alike ways.
Precedent: Apple Maps' walking Options avoid "hills, stairs, or busy roads" and none on the page read leans toward ground the person has not been on; Apple Maps' Visited Places "helps you keep track of places you've been" and Google Maps Timeline keeps a day on the device (both read one's own past as data); Fog of World's percentage explored, Google Maps' "minutes rank the stops" and Roadtrippers' itinerary list are the counter-examples the row never becomes.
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
- **A street is called unwalked by an unwalked named line within 5 m of the way's own metres** (the route's points lie on the street
  pieces' own geometry), not by a wider reach as storefronts use, and never with a walked named line within the same 5 m (below).
- **More than eight unsnapped stopped walks** are not looked at one by one (each would read its trace): the row is not offered
  (NU4), the safe side of "nothing is called new", stricter than the owner's "every walk near the way": nine unsnapped walks far
  from the way also give no row. **A rules change** (`SNAP_RULES`, `ensureTileBuild` calls `clearSnappedBuilds()`) leaves every walk
  unsnapped until its replay next opens, so for a library of more than eight walks the row is absent after a bump, with the generic
  "No scenic way nearby", until walks are read again. Re-reading walks in the background is a slice of its own (filed for the
  owner; the steward's Silent 2). Written into decision 0293.
- **A New to you row wraps whole** (its title and its line have no line limit) where the other rows keep today's limits, so with
  the switch off nothing is drawn differently (NU10); the map's fit leaves room for the taller card only for a preview with a New to
  you row.
- **The row's words:** title "New to you"; the passes line "down Hope Street and Wickenden Street, not on your walks" (up to two
  streets, in the order passed); the notice "No walks of yours near here" (the entry's, kept for the case of no recorded walk near the
  way). **The entry's second notice, "No new streets on the way", is not built** (the steward's plan review, ruled by the
  orchestrator): it is false when Direct itself goes down unwalked streets, or when unwalked streets lie beyond the detour, and
  heard often it reads as "you have walked it all" (a completion message). Where a walk is near and nothing gains 100 m, the
  notice is today's "No scenic way nearby", true in every case. The words the entry named stand otherwise; a better pair is filed
  (`docs/DEFERRED.md`).
- **The streets the open walk has been down are not "not on your walks".** A walk has no visited rows until it is stopped, so the
  read drops every corridor piece within 20 m of the open walk's own trace (the fog's own rule: `streets-fog-snapping.md`), from the
  points `goTo` already holds; no extra read. This is the conservative reading of what the owner asked; whether such a street is
  "not on your walks" is put to the owner (the steward's Silent 4).
- **A sample is unwalked only if no walked named street lies within 5 m of it** (not only the nearest unwalked line): a bridge, a
  service road or a crossing that shares the way's metres with a walked street counts none of them (the steward's finding 5). A
  junction costs at most a few metres of a way's tally.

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
- **Google Maps** (stops along a route) and **Roadtrippers**: minutes rank the stops; an itinerary is a list. Counter-examples in part
  (`docs/research/adjacent-apps.md`, "Suggest a way on foot"): the row shows a distance and no minutes, and no list of what is left.
  Source: from memory, unverified. **Unverified**.

Departs: no adjacent app offers a way that favours ground the walker's own walks have not covered (none found among the apps the file
lists; not yet recorded there); their job is the way there, and this person's is to notice. The data is their own recorded walks, on the
device.

## Against 0222

Decision 0222 (Nov 18) removed the walk screen's unwalked-streets button, its bold fog and its pill "N unwalked nearby" in digits:
the trace already says where you have been, and a count of what is left is a debt against "Counts are words". This row does not bring
them back: it draws no emphasis on any street (the route is the route, drawn as every other), says no count and no "left to walk", names
at most two streets of its own way and never the streets it did not take, and only when the walker has switched it on. Its reason for
steering is a preference with Green's shape (a way that leans toward what you are into), not a measure of what remains. Where it
departs from 0222's reason ("the trace already provides that information"): the trace shows where you have been, not where a way
to a place could go that you have not.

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
  nothing (no table, no meta: nothing but the switch is stored); the corridor's streets are never patched with it. The open walk has no
  visited rows yet, so the corridor's pieces within 20 m of its own trace are dropped from the unwalked streets: a street the walker
  has just been down is never offered as "not on your walks". The keys the snap writes (`snapWalk`) are the keys the row reads.
- **NU3b. The read is bounded, and only with the switch on.** With New to you off, and no way chosen as New to you in use (a reload
  of such a way reads once, SR11), no walk, trace or visited row is read for Go here. With it on, the read is `streetKeysBefore`,
  `listWalks` and at most eight `getPoints`, run beside the corridor's tile read; it is given 5 s, and past it no New to you row is
  offered and the other leanings are untouched.
- **NU4. Only when every walk near the way is read.** The row is offered only when every stopped walk with a trace near the way (a
  fix inside the corridor's box) has its visited rows (`snapped_build` set). With one unsnapped walk near the way, no row is offered
  and nothing is called new; an unsnapped walk far from the way changes nothing **while there are eight or fewer**. With more than
  eight unsnapped stopped walks none is looked at (each would read its trace) and no row is offered: after a rules change
  (`clearSnappedBuilds`) every walk is unsnapped until its replay next opens, so for a library of more than eight walks the row is
  absent until then. This is stricter than "near the way", on purpose (decision 0293).
- **NU5. Nothing to say, said in words.** With no recorded walk near the way (none of the corridor's streets has been walked), or
  when the way passes down under the floor of new street, no row is offered. When New to you is the only leaning on, the walk goes
  Direct at once: with the notice "No walks of yours near here" when no recorded walk is near the way, and with today's "No scenic way
  nearby" when a walk is near and nothing gains the floor, or an unread walk is near (NU4). Never "Nothing new to you", never "No new
  streets on the way" (false when Direct itself goes down unwalked streets, or the unwalked lie beyond the detour), never a count,
  never "familiar". With other leanings on, today's notices are unchanged.
- **NU6. One row for alike ways.** Where New to you and another leaning give nearly the same way (80% shared, SR7), one row says
  both, each in its own words ("Through green, new to you"), with one distance, and that way passes down a named unwalked street;
  otherwise they are two rows.
- **NU7. Off route, reload, Walk me back.** A re-route off a New to you way keeps the leaning (SR10; the direct way when none
  gains); a reload resumes it with the leaning saved in the destination, reading again (SR11); Walk me back never gets it and reads
  no walks (SR12).
- **NU8. Whole at 390 px, 320 px and five rows.** At 390 and 320 px, and with five rows (Direct and four), the rows and the switch
  wrap with the longest street name and no word is cut; each target is 44 pt; each row's spoken label says the whole row (SR14's
  form); and the highlighted route stays drawn and in view above the card, with **at least 160 px of map above the card at 390 x 844
  with five rows** (the fit padding never exceeds the canvas: it is clamped). **At 320 x 568 with five rows the floor cannot hold**:
  the card is about 400 px and the screen 568, so the card covers the routes there. This clause is a **recorded limit**, measured and
  said in the report; the card's scroll ceiling is a new look (decision 0252) and is filed for the owner (a `G` entry, with a
  mock-up), not built. The New to you row is the last row, so it is the one a scroll would hide.
- **NU9. No tally.** `npm run check:vision` stays clean: no digit count of streets, no percent and no "never walked" tally anywhere
  the leaning draws.
- **NU10. Nothing changes with the switch off.** With New to you off (every person's default) and no way chosen as New to you in use, Go here's rows, their words, the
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

Built NU1-NU10 and NU3b on the web (Dec 7, `/tend inbox G29`); native never run on a device (`docs/NATIVE_UNVERIFIED.md`: the read's cost on a real library, 320 pt and the largest text size).

- **Unit** (`src/lib/__tests__/navigation/`): `newToYou.test.ts` (NU1 the four leanings and the three defaults, NU2 the row and its words, NU3 and NU3b's constants, NU5 the notice, NU6 near-alike rows, NU7 re-route, NU8 `previewFitBottom`, NU9 no tally in any words, NU10 the new code with and without a New to you signal over twelve seeded ladders: the old-code agreement was run in the review's scratch differential, not committed), `scenicRead.test.ts` (NU3, NU3b the bounded read, NU4 the unread cases: a near walk, the cap of eight, the open walk, a fix after a walk's end), `routeLeanings.test.ts` (NU1 saved and unsaved switches), `goHere.test.ts` (NU3b, NU5, NU7 through the hook). Mutations were run against the walked-near probe, the open trace, the cap, the near-walk unread, the open-walk skip, the time-out and the end cut: each failed its test. The merge guard in `routeOptions` (a New to you way merges into another row only when that row's path names an unwalked street) is tested by `new-to-you-route audit 4` on a ladder where Green's and New to you's ways share 82% and fail without the guard.
- **After the review (audit 1-4):** a tap on a row keeps the card's measured height (`previewCardHeight`), the open walk's trace goes in as its walked runs (`readTrace`, `liveRuns`: no pause, ride or bad fix, no chord across a break), Cancel ends the read of the walks at once, and the merge guard is tested.
- **E2E:** `E2E_ONLY=scenic` (NU1, NU2 with both halves of E-navigation-5, NU4, NU8, NU10). The grid has no street beyond four named ones, so the scene stands the walker mid-block and walks Transit Street; Direct is Transit at 300 m and the row names Arnold Street. NU8's five rows are a row cloned into the open card (the world cannot hold five real ways); the 390 x 844 floor holds (card top 160 px or more, both ends in view above it); at 320 x 568 it cannot: **a recorded limit**, the card is 465 px of 568 and covers the way's ends; its scroll ceiling is filed for the owner as G33 (a new look, decision 0252).
- **NU9** was never a todo first: it is a guard that held from the start (`check:vision` is clean and no words of the leaning carry a number but the way's metres); its test came with the code.
- **Measured** (the spec's cost section): `streetKeysBefore` over 500 walks is 222 ms in SQLite on Node and 2,531 ms in IndexedDB in Chromium; the 5 s race and the cap of eight unread walks bound it, and the timed-out `getAll` is not cancelled (DEFERRED, `[kept]`).
- **Changed on the way:** the open walk's own trace hides the streets it has just been down (steward ruling), so the row cannot name a street the walker stands on; "No new streets on the way" was not built.
- **Met only for a person who switched it on:** E-navigation-5's check runs with the switch on; the switch is off for everyone until turned on (decision 0293).
- **Deferred:** see `docs/DEFERRED.md` (Navigation and routes) and the Deferred list above.
