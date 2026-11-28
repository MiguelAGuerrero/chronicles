<!-- Pick your own journey (slug journey-pick, prefix JP). Written in the repo first (2026-11-28) from the owner's session of the same day;
     judged at the vision gate the same day. Not a tab of the concept doc yet; the doc wins once it exists. It builds on
     specs/outing-journey (OJ), whose journeys it leaves as they are. DRAFT: waits on the owner's answers to D1-D9 and, before any UI code,
     on an approved mock-up (decision 0259; see "Mock-up"). -->

# Every town on the way, and the ones you take along: pick your own journey (JP)

Nov 28, 2026 · @Miguel Guerrero

On Plan an outing, a destination gives up to three journeys, each over towns the machine chose for the variety of kinds they add (OJ20,
decision 0210). You can leave a town out or swap a stop; you cannot see the towns it did not choose, and you cannot add one. The owner,
Nov 28: "note all the cities or towns or whatever are on the way to your destination. Highlight the points of interest along the way and
allow a pick-your-own-adventure type of user flow, instead of a curated set of chips to select from ... each interim town can have its own
card ... and the app suggests what's possible from these interim towns, including your destination." And: the vintage run was "a suggestion,
not necessarily something to code for. That should be emergent from the capabilities they have to present types and settings for the user."

Their own words on the first page, Nov 17, which this finishes: "get an intuition for all the towns, cities, or other divisions I would
pass through ... not exactly a trip planner ... a choose your own adventure sort of feel".

This slice adds one view and one control to the page that exists: with a destination named, **a list of every town on the way**, each saying
by kind what it holds once you ask, and **one control to take a town along**. The towns you take make a journey of your own, "Your way",
planned by the same machine as the proposals. Nothing about a theme is in the code: what a journey leans toward is the chips that are on
and how wide you look.

## Vision

```
Idea: With a destination named, see every town on the way, each saying by kind what it holds, and take the towns you want along into a
  journey of your own, instead of choosing only among the journeys the app proposes (the owner, Nov 28). The theme of an outing (a
  vintage run, a green day) must emerge from the types and settings on offer, never be coded for.
Verb: earn (Explore, the outing page: it raises what the walker can notice along a way before they go, in the kinds the data holds and
  never in what they are told is good). It serves honour only through the outing's own session (OJ28-OJ31), unchanged.
Touches:
  - Decision 0210, "Whichever selection of towns produces the greatest variety of points of interest. Though that could be a setting":
    reopened. The machine still chooses for the proposals; a person may now choose for themselves. The owner decides how far (D1).
  - Decision 0213's table, "Reorder stops, optimise the route | The order is the lie of the land: along the way, or nearest first" and
    "Progress: 2 of 5, checkmarks | None: nothing is numbered, counted or marked done". Held: the order is the line's and nothing counts.
    It has no row for adding a stop; this slice adds one (see Shape).
  - The owner, Nov 17, "not exactly a trip planner": the control is take or leave a town, never an itinerary editor.
  - Decisions 0209 and 0211, "the underlying machine to produce any route should be the same": Your way is `planJourneys` over fewer
    areas, never a second planner.
  - Never, "A card or screen that lists what is left to find" (0237, 0230): the list is of towns, not of places; a row says kinds in words,
    never a place, a count or a "?"; "what's waiting" stays the map's "?".
  - Never, "Tallies" and Always, "Counts are words": no "n towns", no "2 taken", no ordinal, no "n more".
  - Never, "Ratings, reviews, stars, 'best of', rankings of places" and "Popularity": rows are in the order of the line, never by how
    much a town holds; no row is brighter for holding more; a town that holds nothing of the chips is still a row.
  - Who it is for, "not tourists working through a list": a taken town is chosen, never ticked, never "done"; nothing says where you
    are in the list (OJ49).
  - Specs outing-journey OJ25 and OJ23, and decisions 0102 and 0095: no place not yet found is named, drawn or pinned; a town's line is
    from a closed table of words; what a town lacks is said by saying nothing.
  - Decision 0274 and 0121, "Not a mark at each stop (0121: no pins that are not moments)": that was said of the replay's stops. The
    outing page's map already draws stops as plain points and the towns joined by a faint line (OJ51); a small plain dot for a town on
    the way is the same kind of thing, and the steward is asked to rule on it (see Open).
  - Always, "Guidance is structural: where there is a lot, and what makes a place itself"; "A route is a suggestion".
  - Local only (0005), no read before the page opens and reads bounded and stoppable (OJ35, OJ37).
Verdict: aligned if reshaped
Shape:
  - With a destination named, the sheet offers a second view beside the journeys, "Towns", listing every town whose point lies near the
    straight line from you to the destination (the band), in the order of the line, the destination's town last.
  - A row: the town's name, how far away it is in a straight line (distance only), "New to you." where that is said today, and, once the
    row is opened, what the town holds in the chips' own words. It has one control, take this town along / leave this town out.
  - A town with nothing of the chips is still a row and says nothing of itself. No row is marked, shaded or ordered by what it holds.
  - Taking a town adds it to "Your way", a journey card ahead of the proposals, over the taken towns and the destination's, in the
    line's order, planned by the machine as the proposals are. Taking none shows no such card.
  - How wide to look is a distance setting in steps (km or miles), like the reach, not remembered.
  - The map draws the towns of the list as small plain dots and the band as a faint strip of the band's width, with nothing in it for a
    place; a tap on a dot opens its row.
  - What it leans toward is the chips that are on; nothing in the code names a theme. No preset ships in this slice.
Criteria: JP1-JP30.
Open: D1-D9 below, each with a recommendation; and for the steward, whether a town's dot on the page's map is a "pin that is not a
  moment" (0274), and whether "Take this town along" in a row reads as a checklist.
```

## Decisions

The owner's calls already made (they are the starting point; nothing below overrules them):

- **Every town on the way, with what each offers, and a way to choose** (the owner, Nov 17, the first page: "an intuition for all the
  towns, cities, or other divisions I would pass through ... a summary of what's included in each journey, as well as what each town
  offers"; and Nov 28, above).
- **A theme is emergent, never coded** (the owner, Nov 28): "it shouldn't be directly coded for. That should be part of the feature's
  ability to provide types to the user." At best a preset of the settings the user gave, and that is another slice.
- **Nothing is counted, numbered or marked done** (decision 0213, the owner, Nov 17); **distances, never times** (0095, OJ21); **one
  machine** (0211); **the order is the lie of the land** (0213).
- **No cap on towns** (decision 0210, the owner, Nov 17: "Whichever selection of towns produces the greatest variety ... Though that
  could be a setting"): it bounds the proposals' reads (OJ37), never what a journey may hold.

Open for the owner (each is a recommendation, not a call):

- **D1. Reopening 0210.** With picks the person chooses the towns; the proposals still choose by variety. *Recommended:* keep both:
  the proposals are the starting point and Your way is the second path. The alternative, picks replace proposals, loses the first
  page's "swipe through suggestions, pick the one that feels right" (Nov 17).
- **D2. Which towns are "on the way".** *Recommended:* the gazetteer's towns whose point lies in the band, as the machine already does
  (`areasToward`); not town borders (outlines would add a tile read along the whole line). The owner's Nov 28 wording is "cities or
  towns ... on the way".
- **D3. The band's width.** *Recommended:* three steps, the first today's rule (a fifth of the way, between 3 and 10 km), then 15 km
  (10 mi) and 40 km (25 mi); a page's memory like the reach, not remembered (OJ41).
- **D4. When a town's offers are read.** *Recommended:* when its row is opened, when it is taken, and for the towns the proposals read
  (as now); never every row at once. The alternative, reading every town in the band as the list opens, is a tile read per town for a
  long way and changes OJ37's bound.
- **D5. The order.** *Recommended:* the line's, with no way to reorder (0213: "The order is the lie of the land"). A town taken out of
  order would only double the way back.
- **D6. A taken town that holds nothing of the chips.** *Recommended:* it stays in Your way as a chapter that says "Just passing." and
  carries its point alone, as a one-town plan does (`placePlan`); the other choice drops it without a word.
- **D7. "Start from this"** on an opened proposal, which copies its towns into your picks. *Recommended:* in this slice; without it a
  person who wants to tweak a proposal must take every town again.
- **D8. The map.** *Recommended:* the towns of the list as plain dots and the band as a faint strip in this slice; a mark per kind and
  town outlines on the page's map stay owed (decision 0211 listed them), as a slice of their own.
- **D9. The way in.** *Recommended:* a two-way switch under the chips, "Journeys | Towns", shown only with a destination. The mock-up
  decides the look; this is the flow it should draw.

## Mock-up

Needed (decision 0259: a new sheet view, a new flow and a new kind of row). Not drawn, not approved: the owner approves a drawing before
any UI code or test. The drawing should show, at 390 and 320 px: the sheet with a destination and the "Journeys | Towns" switch; the list
with no town, one town and many; a row closed, open and taken; Your way's card and its chapters, one of them "Just passing."; the band
width step; the map with dots and the band; the sheet folded to "Show the map"; and the recording page, where the rows stay left of the
capture stack.

## Acceptance criteria

### The towns on the way (the list)

1. **JP1 · Every town in the band.** With a destination named and the list of towns read, the page lists every town whose point lies
   within the band along the straight line from where you stand to the destination, none behind you or beyond it, the destination's town
   last. There is no cap on how many, and no town is left out for holding nothing of what the chips ask. (Today's `areasToward` keeps
   at most seven spread along the way, OJ37: that bound is on what is read, not on the list.)
2. **JP2 · One band.** The list and the proposals take their towns from one function. `areasToward` is that function's list spread to
   its reading bound; at the default width its result is exactly what it is today for the same towns.
3. **JP3 · In the order of the line.** Rows are in order along the line from you, never by what a town holds, how far off the line it
   lies, whether it is new, or its name. The same inputs give the same rows (OJ19). Two towns within 2 km of each other are one row, as
   `distinct` makes them today.
4. **JP4 · Said in words.** A row says its name, its straight-line distance "away" (OJ9's words), and "New to you." where OJ50 says it.
   It holds no digit but the distance, no ordinal, no count word (few, many, several, a number), no time and no figure for the road.
5. **JP5 · How wide to look.** A setting, "How wide to look", chooses the band's width in steps in the units setting (km or miles), the
   first being today's rule. It changes the list and the proposals together, is not remembered, and a change of it starts the look again
   (the taken towns go, as the reach's change takes the left-out ones, OJ41). Its steps are named by distance.
6. **JP6 · The list reads nothing of a town.** To show the list, nothing is read of any town's map, shops or places: the rows come from
   the towns' list alone, which is read only when a destination or a reach asks (OJ35). A row is there before anything of its town is read.
7. **JP7 · No town, one, many, a failure.** With no town in the band the page says so in one line and proposes as it does now; with one
   there is one row; with many the sheet scrolls and the pinned parts (the footer, the primary) stay (OJ-audit 14, 15). When the list of
   towns cannot be read, the page says "Couldn't read the list of towns." with Try again, as it does today (audit 8). With no position the
   list is empty and the page says it needs one (OJ10).

### What a town holds

8. **JP8 · A row says what the town holds, by kind.** An opened row says which of the chips the town holds, in the chips' own words
   (`chipWord`, "Art, books and views here."), from the one read of the town. It says nothing of how many, how good or how close, and a
   town that holds none says nothing. The chips an attraction kind switched off in What I'm into stands behind are not read (0115:
   kinds filter what you see), and the row never says so.
9. **JP9 · Read when asked, and stoppable.** A town's map is read when its row is opened, when it is taken, and for the towns the
   proposals read; never all rows at once. Reads are one after another, are stopped when the destination, the band's width or the page
   changes (OJ37), and a failed read says "Couldn't read the map there." on that row alone, with Try again.
10. **JP10 · Kinds, never places.** A row names no place. An attraction not found yet is not named, drawn or hinted (OJ25, 0102); a
    shop is named only on a tap in a journey's own stop, never on a town's row. A row's line has no word the planner's banned words list
    holds (QC25, OJ13).
11. **JP11 · Not a list of what is left to find.** The page lists towns and never the places, finds or "?" still to find (decision
    0237). Nothing marks a town as seen, visited, passed, done or remaining; "New to you." is the only thing said of a town's history
    (OJ50, and the trace is read only as OJ47 reads it).

### Taking towns along

12. **JP12 · Take a town along, leave it out.** Each row but the destination's has one control that flips between "Take this town along"
    and "Leave this town out" (OJ26's label), at once, with its state shown by a glyph and a word as well as colour and spoken with the
    town's name. The destination's town is always in and its row has no control. The last take or leave can be taken back with Undo,
    which stays until used or dismissed.
13. **JP13 · Your way.** With one or more towns taken, a journey named "Your way" is the first card, ahead of the proposals: a chapter
    for each taken town and the destination's, in the order of the line, planned by the same machine as the proposals (`planJourneys`
    handed one leaning holding every chip that is on). It is not ranked, compared or called better. With none taken there is no such card
    and nothing mentions one.
14. **JP14 · Just passing.** A taken town that holds none of the chips that are on stays in Your way as a chapter that says "Just
    passing." and carries its point alone (a one-town plan's shape); no stop is invented for it, and it asks for no read to stay.
15. **JP15 · The order is the line's.** Taken towns are in the order along the line. There is no control to reorder, taking a town never
    moves the others, and no word of "optimise", "shortest" or "fastest" is on the page (decision 0213).
16. **JP16 · Start from this.** An opened proposal has "Start from this", which takes its towns (not where you stand) into your picks and
    opens Your way. The proposal is unchanged, and nothing is copied back to it.
17. **JP17 · The page's other controls hold in Your way.** Swap works within a chapter of Your way as it does in a proposal; "Leave this
    town out" is JP12's leave; "Another like this" is offered on the proposals only, and Your way offers none.
18. **JP18 · The picks are the page's memory.** What is taken is kept nowhere: not stored, not in meta, not between visits. Closing the
    page, a new destination or a new band width drops it (OJ34, `fresh()`); a change of the chips or of "Include chains" keeps the towns
    and plans their stops again.

### The map

19. **JP19 · The towns and the band on the page's map.** With a destination, the map draws the list's towns as small plain dots (a taken
    town distinct by shape as well as colour; the destination's as it is today), the faint line from you through the taken towns (OJ51;
    the road where it is found, RE1), and the band as a faint strip of its width, no darker where there is more. It draws no label, kind
    or count of its own and no pin for a place (QC24: the map is given no field for a name or a kind).
20. **JP20 · A dot opens its row.** A tap on a town's dot brings its row into view and opens it, as a tap on the row does; it takes
    nothing along by itself. With the sheet folded to "Show the map" the dots stay readable.
21. **JP21 · The frame.** The map frames you, the taken towns and the destination between the field and the sheet (`outingFrame`), and
    with none taken, you and the destination. It never frames the whole of a long way because a town was listed.

### Starting

22. **JP22 · Start carries Your way.** Start on Your way begins a session with the plan of its towns in order (each town's name, its point
    and its stops' positions; a passing town's one stop is its point), and the bar between towns says "Toward <town>" as for any journey
    (OJ29-OJ31, OJ48, OJ49). The plan says nothing of which towns were taken; the far start is G18's, unchanged.
23. **JP23 · Its road.** Your way asks for its road as a proposal does, once the page is not reading, by its points (you, then its towns);
    its card says the distance "by road" where the road is whole, and never a time (RE1, RE8, RE17).
24. **JP24 · Nothing counts.** Nothing on the page or in the plan says how many towns there are, are taken or remain: no "2 of 5", no
    ordinal, no checkmark, no progress. A card's summary is the towns in order by name and the kinds, in words (OJ21).

### Settings, not themes

25. **JP25 · Nothing here knows a theme.** No file this slice adds or changes names a theme or a kind of place ("vintage", "antique",
    "thrift", "run", "road trip", "scenic") outside `wants.ts`'s existing chip rows; a test greps them. What a journey leans toward is the
    chips that are on and the band, and no preset ships.
26. **JP26 · Local.** No new host is asked, nothing is recorded or sent, and nothing is read before the page opens beyond what OJ35
    allows. The list's data is the bundled gazetteer.

### Restraint

27. **JP27 · Capture stays one tap away.** While a session records on the page, the Towns view and its rows stay left of the capture stack
    (OJ39, `styles.beside`) at 320 px wide, and the camera, mic and note buttons stay where they were, one tap each.
28. **JP28 · Words.** Every new line is in words, passes the banned-word grep and carries no digit but a distance and its unit; every
    control has a spoken name that carries the town's name and its state.
29. **JP29 · The switch.** The "Journeys | Towns" switch is shown only with a destination; with none the page is as it is today. Switching
    keeps the taken towns and the open row, and takes nothing back.
30. **JP30 · Nothing changes for a page with no destination.** Around here and a reach (OJ41-OJ46) behave exactly as before: no new
    control, line or read, and the existing unit tests and the `outing`, `journey` and `startfar` journeys are unchanged by this slice.

## How adjacent apps do it

- **Roadtrippers**: a start and an end, then categories of place shown within a distance of the route, drawn as a shaded area along it
  (5 miles by default on the phone, 30 on the desktop site) and added one by one as stops; a stop can be held as an unrouted "maybe" that
  does not change the route; the planner orders the stops "by what is most efficient"; Autopilot offers curated must-sees. Source:
  support.roadtrippers.com's help centre and its press release, by search summary, Nov 28, 2026 (**partly verified**: the pages were not
  opened). Here: the band is that radius, in this app's terms (a distance, JP5, JP19); the order is never optimised (JP15) and nothing is
  curated; a town is taken, not "added to an itinerary", and nothing is held as a maybe (a taken town is in Your way, a left one is not).
- **Google Maps**: a destination, then "Add stop" and a search along the route by category, results as pins with the minutes each adds.
  Source: from memory, unverified (`docs/research/adjacent-apps.md`). **Unverified**. A counter-example in part: minutes rank the stops;
  here a row is a town, in the line's order, with a distance and no time.

The row for decision 0213's table that this slice adds:

| A trip planner | Here |
|---|---|
| Add a stop: search a place, browse a category, or pick from saved favourites; an itinerary of stops in order | Take a town along: a town on the way, from the list of every one, never a place; it joins Your way in the order of the line; leaving it out is its undo |

## Out (deferred)

A mark per kind and town outlines on the page's map (decision 0211's owed part); reordering a journey by hand; saved or named presets
(another slice); a fuller card for a town and the owner's "interim town card" beyond the row (another slice); chips as facets (shop-facets,
SHF); a journey kept between visits (OJ34); reading every town of a long band at once (D4); more than one destination; towns by their
borders (D2); pins of the walker's own (another slice).

## Record

Specced 2026-11-28 in a worktree, against `origin/main` at `6debdf88`. Not built: no tests, no code. The steward has not read this.
