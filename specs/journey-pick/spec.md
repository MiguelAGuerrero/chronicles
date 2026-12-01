<!-- Pick your own journey (slug journey-pick, prefix JP). Written in the repo first (2026-11-28) from the owner's session of the same day;
     judged at the vision gate the same day; revised the same day after the steward's read (S1-S14, triaged in plan.md) and after the
     owner's rulings of Nov 28 (0230 does not govern the outing; the recommended defaults for the other open decisions). Not a tab of the
     concept doc yet; the doc wins once it exists. It builds on specs/outing-journey (OJ), whose journeys it leaves as they are. The pure
     core is built; the screen waits, before any UI code, on an approved mock-up (decision 0259; see "Mock-up"). -->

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

This slice adds one view to the page that exists: with a destination named, a **Towns** view lists every town on the way as plain lines;
opening a line says what the town holds and offers one control, to take the town along. The towns you take make **Your way**, planned by
the same machine as the proposals and shown in the Towns view itself, never among the proposals. Nothing about a theme is in the code:
what a journey leans toward is the chips that are on and how wide you look.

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
    "Progress: 2 of 5, checkmarks | None: nothing is numbered, counted or marked done". Held: the order is the line's and nothing counts,
    ticks or fills. It has no row for adding a stop; this slice adds one (see "How adjacent apps do it").
  - The owner, Nov 17, "not exactly a trip planner": the control is take or leave a town, never an itinerary editor.
  - Decisions 0209 and 0211, "the underlying machine to produce any route should be the same": Your way is `planJourneys` over fewer
    areas, never a second planner. OJ44, "A town with nothing of what you asked is not a chapter": held (JP14).
  - OJ17 and OJ18, "at most three journeys ... no two cards are compared": held as written; Your way is not a card among the proposals
    (S6, JP37).
  - Never, "A card or screen that lists what is left to find" (0237) and decision 0230, which took the card's kinds-only line about waiting
    places away: the owner ruled on Nov 28 that 0230 does not govern the outing page, which may name the kinds a town's map read shows,
    found or not (D10, decided). Still held: kinds in OJ23's words only, never a place, a count or a quantity word, and the list is of
    towns, never of places, finds or "?".
  - Never, "Tallies" and Always, "Counts are words": no "n towns", no "2 taken", no ordinal, no "n more".
  - Never, "Ratings, reviews, stars, 'best of', rankings of places" and "Popularity": rows are in the order of the line, never by how
    much a town holds; no row is brighter for holding more; a town that holds nothing of the chips is still a row.
  - Who it is for, "not tourists working through a list", and decision 0213's "checkmarks": a taken town is said in words and by the
    faint line through it, never by a check, a tick, a filled circle or a coloured row (JP36).
  - Decision 0121's "No waypoints, pins or lists" and decision 0274's "Not a mark at each stop (0121: no pins that are not moments)":
    this slice does not rely on any amendment of them. Its shape avoids the question: a town is never a plan chapter of one point
    (JP14), and the map's dots are one plain mark, shown only while the Towns view is on, carrying no state (JP41). The owner rules only
    if they want the other shapes (D11).
  - Specs outing-journey OJ25 and OJ23, and decisions 0102 and 0095: no place not yet found is named, drawn or pinned; what a town lacks
    is said by saying nothing, except where JP40 says it after a whole read.
  - Decision 0115, "kinds filter what you see, never what exists": a row never says a town lacks a kind that was not read.
  - Always, "Guidance is structural: where there is a lot, and what makes a place itself"; "A route is a suggestion".
  - Local only (0005), no read before the page opens and reads bounded and stoppable (OJ35, OJ37).
Verdict: aligned if reshaped
Shape:
  - With a destination named, and at least one town besides the destination's in the band, the page offers a row under the journeys,
    "Towns on the way", that opens the Towns view over the sheet with Back, as an opened journey does (the owner's call, 2026-12-01,
    candidate B). The page is otherwise as it is today.
  - Towns lists every town whose point lies near the straight line from you to the destination, in the order of the line, the
    destination's town last. A closed row is a plain line: the town's name and how far away it is. Nothing else, and no control.
  - Opening a row reads that town and says which of the chips that are on it holds, in the chips' own words, shops and attraction kinds
    alike, found or not (none on, no kind), and "New to you." where OJ50 says it. The opened row has the one control: take this town along, or leave it out.
  - A town that is in is said in words ("Your way goes through here.") and by the faint line through it on the map; there is no tick,
    glyph, fill or colour on the row.
  - Your way is the Towns view's own journey: its summary (OJ21's words) and Start sit in that view's footer once the person has taken
    a town. It is never a card in the proposals' row and nothing is compared with it.
  - A taken town that holds nothing of the chips that are on is not a stop of Your way: the line and the road still pass through it and
    the session's bar skips it.
  - How wide to look is a distance setting in steps (km or miles), in the Towns view, not remembered.
  - The map, while Towns is the view, draws the towns as one plain dot each and the band as a faint strip; the line from you passes
    through the taken ones. A tap on a dot opens its row.
  - What it leans toward is the chips that are on; nothing in the code names a theme. No preset ships in this slice.
Criteria: JP1-JP57 (JP16 withdrawn; JP42-JP57 came from the reviews of the built view). The tooling reads an id as a prefix and digits only, so the steward's suffix ids became numbers:
  its 1b is JP34, 4b JP35, 12b JP36, 13b JP37, 13c JP38, 14b JP39, 14c JP40, 19b JP41; its 8b is dropped by the owner's ruling on 0230.
Open: the owner's decisions are taken (Nov 28), see "Decisions"; none remains but the mock-up.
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

**The owner's calls of 2026-12-01, on the drawing (`## Mock-up`):** candidate B (a "Towns on the way" row that opens its own view);
C1 (a taken town is not marked in the closed list; the faint map line says it); the proposed words as drawn.

**The owner's answers of 2026-12-01, after the three reviews of the built view** (verbatim, and decided):
- The entry row: "Conform to the drawing: directly under the card at 390 px; at 320 as drawn (Recommended)". At 390 px the "Towns on the way"
  row sits in the pinned footer directly under the journey card, one line of about 48 px; at 320 px as the drawing has it, below the first
  look; never at the end of the scroll (JP47).
- The taken state: "Keep C1; draw the faint line only once a town is taken (Recommended)": with nothing taken the Towns view draws the band
  and the dots alone and no line; once a town is taken the line passes through it, a town gone through included (JP45).
- Long ways: "No dots where they would overlap; keep you, the destination as today's mark, and the line (Recommended)": no dot is drawn where it
  would overlap another on screen; the walker, the destination (its own mark, never a town dot) and the line stay; a press on a dot still
  opens its row where dots are separate, and the list is the way to every town (JP46).

The owner's rulings of Nov 28 (this session): **decision 0230 does not govern the outing page** (D10), and **the recommended defaults stand
for every other open decision** below, D1-D9 and D11-D13. They were recommendations; they are now the working calls, the owner's to overrule:

- **Call D1: Reopening 0210, and where Your way lives.** With picks the person chooses the towns; the proposals still choose by variety.
  *Recommended:* both, and Your way is the Towns view's own journey, reached and started there; it is not a card in the proposals' row
  (S6: a first position reads as a rank, which OJ18 forbids, and OJ17's dedupe would have to choose a name). The alternative, a card among
  the proposals, reopens OJ17 and OJ18 and is the owner's to rule.
- **Call D2: Which towns are "on the way".** *Recommended:* the gazetteer's towns whose point lies in the band, as the machine already does
  (`areasToward`); not town borders (outlines would add a tile read along the whole line). Two towns within 2 km are one row (JP34).
- **Call D3: The band's width.** *Recommended:* three steps, the first today's rule (a fifth of the way, between 3 and 10 km), then 15 km
  (10 mi) and 40 km (25 mi); the page's memory like the reach, not remembered (OJ41).
- **Call D4: When a town's offers are read.** *Recommended:* when its row is opened, when it is taken, and for the towns the proposals read
  (as now); never every row at once. The alternative, reading every town in the band as the list opens, is a tile read per town for a
  long way and changes OJ37's bound.
- **Call D5: The order.** *Recommended:* the line's, with no way to reorder (0213: "The order is the lie of the land").
- **Call D6: A taken town that holds nothing of the chips.** *Recommended (revised, S4, S5):* it is not a chapter (OJ44 holds): it is not in
  the session's plan, the bar skips it, and its row says in words that Your way goes through it; the line and the road pass through it.
  The other shape, a chapter of one point that the bar leads to ("Toward <town>", "<town> is here.", "Show the way"), makes a town a
  waypoint with nothing in it and reopens decision 0121's "No waypoints"; the owner rules that only if they want it (D11).
- **Call D7: "Start from this"** on a proposal. *Recommended (revised, S6):* withdrawn from this slice (JP16). It would seed Your way with a
  machine's towns and call them the person's own. A person tweaks a proposal with "Leave this town out" and "Swap" as today. If the
  owner wants it, it must show the seeded towns as taken, in words, and the owner rules whether that still reads as their own choice.
- **Call D8: The map.** *Recommended:* one plain dot per town in the Towns view only, the band as a faint strip, the faint line through the
  taken towns; a mark per kind and town outlines on the page's map stay owed (decision 0211 listed them), as a slice of their own.
- **Call D9: The way in.** **The owner chose B, 2026-12-01:** a "Towns on the way" row under the journeys, shown with a destination only
  when at least one town besides the destination's lies in the band (S12a), opens the Towns view over the sheet with Back. (The
  recommended switch inside the sheet, candidate A, was not chosen.)
- **Call D10: Does decision 0230 govern the outing?** (S1) **Ruled by the owner, Nov 28: no.** The outing may name the kinds a town's map read
  shows, found or not, in OJ23's words: no place names, no counts, no quantity words. The steward's gate on Explore's Places layer
  (the old JP8b) is dropped; a row says what a chapter line says.
- **Call D11: Waypoints and dots.** (S3, S4) The recommended shape stands: no plan chapter of one point, one plain dot per town and only while
  the Towns view is on, no per-dot state. This slice relies on no amendment of decision 0121 (the pins slice's draft is not approved).
- **Call D12: With Explore's Places layer off.** **Decided with D10:** the Towns view does not read the layer at all: rows, dots, band and an
  opened row's kinds are the same with it on or off (JP33).
- **Call D13: Are the existing leaning names a theme in code?** (S14) "Among the shops", "Past old places" and "Through green and views" live in
  `leanings.ts`, a data table the planner is handed. *Recommended:* no, as `wants.ts` and `chips.ts` are data; JP25 does not reach them.

## Mock-up

Needed (decision 0259: a new sheet view, a new flow and a new kind of row). **Approved by the owner, 2026-12-01: candidate B, choice C1,
and the words as drawn.** The screen is built to the drawing and departs from it only by redrawing and asking again.

Drawing: docs/mockups/journey-pick/ (`candidate-b.html`, with a PNG at 390 and 320 px: `candidate-b-390.png`, `candidate-b-320.png`;
candidate A, `candidate-a.html` and its PNGs, was drawn beside it and not chosen)
Approved: "B: a “Towns on the way” row that opens its own view (Recommended); C1: plain, as the spec says; the faint map line says it (Recommended); Accept the words as drawn (Recommended)" (the owner, 2026-12-01)

The owner's answers were three: (1) B, (2) C1, (3) "Accept the words as drawn (Recommended)". The straight double quotes inside the first
answer are written as curly quotes only because the gate's pattern forbids a straight one inside an approval; the words are the owner's.

**What the approved drawing is (candidate B):** under the journeys, a row "Towns on the way" opens a view over the sheet: the bar with Back
and the title, "How wide to look" (a segment of three steps named by distance: "8 km", "15 km", "40 km"; the first is today's rule drawn at
this way's length), the list of closed rows (a name and "<distance> away", a chevron, no control), and the pinned footer. An opened row
says what the town reads, "New to you." there only, and has the one control, "Take this town along" / "Leave this town out"; a taken
town is said in words on its opened row, "Your way goes through here." The destination's row opens to "Where it ends." The footer says
"Open a town to take it along." until a town is taken, then Your way's summary, the line "Start records from here, toward <town>." and
Start. "Looking." while a town reads; "No stop is planned here." as JP40 says. The map, while the view is open, draws one plain dot per
town, the faint band and the line through the taken towns; with it closed, none of them.

**The proposed words, accepted:** "Towns on the way", "How wide to look" with steps named by distance, "Take this town along" and "Leave
this town out" (one label that follows the action), "Your way goes through here.", "Looking.", "No stop is planned here.", "Where it
ends." and "Open a town to take it along.". The town line and "New to you." are the live words (`townLine`, OJ50). "Leave this town out"
is OJ26's live label.

**What the drawing assumes of the data:** a row has a name and a straight-line distance, and no region line (`ClosedRow` holds none; "its
place" in JP4 is the town's position). The towns, distances and the walker's place in the drawing are illustrative.

**Worst cases drawn at 390 and 320 px, each beside its best case:** a destination about 38 km away; sixty rows scrolled into the longest
names (a 41-character stress string) with the longest offers line opened; the tallest Your way footer, which at 320 px takes a quarter of
the sheet; "Looking."; "No stop is planned here."; no town besides the destination (no entry row); the capture stack on every board
but the best case.

## Acceptance criteria

### The towns on the way (the list)

- **JP1 · Every town in the band.** With a destination named and the list of towns read, the page lists every town whose point lies
  within the band along the straight line from where you stand to the destination, none behind you or beyond it, the destination's town
  last. There is no cap on how many, and no town is left out for holding nothing of what the chips ask. (Today's `areasToward` keeps
  at most seven spread along the way, OJ37: that bound is on what is read, not on the list.)
- **JP34 · (the steward's JP1b) Close towns are one row.** Two towns within 2 km of each other are one row, as `distinct` makes them today: the one nearer you
  along the line, by a rule that does not depend on what either holds, whether either is new, or its name. The row carries that one name,
  and the other cannot be taken separately. (S9: JP1's "every town" is read with this.)
- **JP2 · One band.** The list and the proposals take their towns from one function. `areasToward` is that function's list spread to
  its reading bound; at the default width its result is exactly what it is today for the same towns.
- **JP3 · In the order of the line.** Rows are in order along the line from you, never by what a town holds, how far off the line it
  lies, whether it is new, or its name. The same inputs give the same rows (OJ19).
- **JP4 · A closed row is a plain line.** It says the town's name and its straight-line distance "away" (OJ9's words), and nothing else:
  no control, no glyph, no "New to you.", no digit but the distance, no ordinal, no count word (few, many, several, a number), no time
  and no figure for the road.
- **JP35 · (the steward's JP4b) "New to you." is said on an opened row only,** where OJ50 says it and only when there are recorded outings to read it from; a
  closed row never says it, so the list is never a map of where you have been.
- **JP5 · How wide to look.** A setting, "How wide to look", chooses the band's width in steps in the units setting (km or miles), the
  first being today's rule. It is in the Towns view; it changes the list and the proposals together, is not remembered, and a change of
  it starts the look again (the taken towns go, as the reach's change takes the left-out ones, OJ41). Its steps are named by distance. A step
  is how far off the straight line a town may lie, on each side: "5 km" is a band 5 km either side of the way, about 10 km across, and the
  band drawn on the map is that width. No words on screen say so.
- **JP6 · The list reads nothing of a town.** To show the list, nothing is read of any town's map, shops or places, and no trace is read
  for it: the rows come from the towns' list, which is read, with the list of the towns of recorded outings that OJ42 and OJ50 already
  read beside it (derived outlines, never a trace), only when a destination or a reach asks (OJ35). A row is there before anything of its
  town is read.
- **JP7 · No town, one, many, a failure.** With no town but the destination's in the band the Towns view is not offered (JP29) and the
  page proposes as it does now; with one there is one row; with many the sheet scrolls and the pinned parts (the footer, the primary)
  stay (OJ audit 14, 15). When the list of towns cannot be read, the page says "Couldn't read the list of towns." with Try again, as it
  does today (audit 8). With no position the list is empty and the page says it needs one (OJ10).

### What a town holds

- **JP8 · An opened row says what the town holds, by kind.** Opening a row reads that town once (the existing read) and says which of the
  chips that are on the town holds, shop chips and attraction chips alike, found or not, in the chips' own words as OJ23's town line says
  them ("Books and second-hand here."). It says nothing of how many, how good or how close; a town that holds none of the chips on says
  nothing (D10; JP42 narrows it to the chips on, as a chapter's line does).
- **JP9 · Read when asked, and stoppable.** A town's map is read when its row is opened, when it is taken, and for the towns the
  proposals read; never all rows at once. Reads are one after another and are stopped when the destination, the band's width or the page
  changes (OJ37). While a read runs the row says "Looking." (so an opened row of a town with nothing is never mistaken for one not yet
  read); a failed read says "Couldn't read the map there." on that row alone, with Try again. **A read that never returns** (a stalled
  network, not a failure) leaves "Looking." until it lands or fails: nothing times it out today, and Back is the way out of the view (it
  lets go of the rows' reads). A timeout that turns a stall into a failure with Try again is deferred (DEFERRED), not built.
- **JP10 · Kinds, never places.** A row names no place. An attraction not found yet is not named, drawn or hinted (OJ25, 0102); a
  shop is named only on a tap in a journey's own stop, never on a town's row. A row's line has no word the planner's banned words list
  holds (QC25, OJ13).
- **JP11 · The list is of towns, never of places.** The page lists towns and never the places, finds or "?" still to find. A row says
  kinds only as JP8 allows. Nothing marks a town as seen, visited, passed, done or remaining; "New to you." on an opened row is the
  only thing said of a town's history (OJ50).

### Taking towns along

- **JP12 · Take a town along, leave it out.** Only an opened row has a control, one, that takes the town along or leaves it out, at
  once. The destination's town is always in and its row has no control. There is no Undo: leaving it out is taking it back (S10).
- **JP36 · (the steward's JP12b) Words, not ticks.** No closed row carries a control. No glyph in the Towns view is a check, a tick or a filled circle, and no
  row is filled or coloured for being in. A town that is in differs from one that is not by words on its opened row ("Your way goes
  through here.") and by the faint line through it on the map. The control's visible label is its spoken name and carries the town's name
  (WCAG 2.5.3), flips with the action, and announces no second pressed or selected state.
- **JP13 · Your way is the Towns view's own journey.** Once the person has tapped a town themselves, the Towns view's footer carries Your
  way's summary (OJ21's words: the towns that are stops, in order by name, what it includes by kind, the distance on foot, the distance
  by road where whole; where a taken town lies off the road network the road is not whole and no road distance is said) and Start. Your way is planned by the same machine as the proposals (`planJourneys` handed one leaning holding
  every chip that is on, over the taken towns and the destination's, in the line's order). It is not named better, ranked or compared.
  With none taken the footer says in one line how to take a town and offers no Start. With towns taken and no stop to plan in any (OJ22),
  it says why in one line and offers no Start.
- **JP37 · (the steward's JP13b) Never among the proposals.** Your way is never a card in the journeys' swipe row, and the row is the same whether or
  not Your way would equal one of its journeys; no proposal is dropped or renamed because of Your way.
- **JP38 · (the steward's JP13c) The outing spec's rules hold as written.** OJ17 ("at most three journeys are offered") and OJ18 ("named for its leaning")
  stand unamended, because Your way is not a proposal; OJ44 stands. No edit of the owner's doc is needed for them.
- **JP14 · A taken town with nothing is not a stop.** A taken town that holds none of the chips that are on is not a chapter of Your way
  (OJ44), so it is not in the plan the session carries and the bar skips it. It stays in Your way as a place the line and the road pass
  through (JP19, JP23). The destination's town, with none of the chips, is as OJ44 leaves it today.
- **JP39 · (the steward's JP14b) Nothing is said on arriving.** On reaching a town that Your way goes through and is not a stop, the bar says nothing and offers
  no way on foot ("<Town> is here." and "Show the way" are for a chapter, OJ30, OJ49).
- **JP40 · (the steward's JP14c) What is lacking is said only after a whole read.** An opened row of a taken town says "No stop is planned here." only when its
  read finished and at least one chip is on and none matched. With no chip on, a read still running or a failed read, it says only the
  read's state (JP9) or nothing; it never says what the town lacks (decision 0115).
- **JP15 · The order is the line's.** Taken towns are in the order along the line. There is no control to reorder, taking a town never
  moves the others, and no word of "optimise", "shortest" or "fastest" is on the page (decision 0213).
- **JP16 · Withdrawn** (S6, D7): "Start from this". The id is not reused.
- **JP17 · The page's other controls hold with Your way.** Swap works within a chapter of Your way as it does in a proposal; leaving a
  town out is JP12's; Your way offers no "Another like this".
- **JP18 · The picks are the page's memory.** What is taken is kept nowhere: not stored, not in meta, not between visits. Closing the
  page, a new destination or a new band width drops it (OJ34); a change of the chips or of "Include chains" keeps the towns and plans
  their stops again, as `left` does today (the plan notes that `fresh()` must not clear it). A town the session leaves behind leaves the
  plan as OJ31 and OJ49 say, and nothing says it was ever taken.

### The map

- **JP19 · The towns and the band on the page's map.** With a destination, while Towns is the view, the map draws the band as a faint
  strip of its width, no darker where there is more, and the list's towns as dots; once a town is taken the faint line from you passes
  through the taken towns (OJ51; the road where it is found, RE1), and with none taken there is no line (JP45). It draws no label, kind or
  count of its own and no pin for a place (QC24: the map is given no field for a name or a kind).
- **JP41 · (the steward's JP19b) One mark, no state.** The dots are drawn only while Towns is the view, all one shape, size and ink, unmarked at rest;
  `OutingMap.towns` carries positions and nothing else. A town that is in is shown by the faint line passing through it, never by a second
  dot shape. The destination is drawn as it is today.
- **JP20 · A dot opens its row.** A tap on a town's dot brings its row into view and opens it, as a tap on the row does; it takes
  nothing along by itself. With the sheet folded to "Show the map" the dots stay readable.
- **JP21 · The frame.** The map frames you, the taken towns and the destination between the field and the sheet (`outingFrame`), and
  with none taken, you and the destination. It never frames the whole of a long way because a town was listed.

### Starting

- **JP22 · Start carries Your way.** Start on Your way begins a session with the plan of its chapters in order (each town's name, its
  point and its stops' positions, nothing else: OJ48), and the bar between towns says "Toward <town>" as for any journey (OJ29-OJ31,
  OJ49). The plan says nothing of which towns were taken or gone through; the far start is G18's, unchanged.
- **JP23 · Its road.** Your way asks for its road as a proposal does, once the page is not reading, by its points (you, then every taken
  town in the line's order, chapter or not, then the destination); its summary says the distance "by road" where the road is whole,
  and never a time (RE1, RE8, RE17).
- **JP24 · Nothing counts.** Nothing on the page or in the plan says how many towns there are, are taken or remain: no "2 of 5", no
  ordinal, no checkmark, no progress.

### Settings, not themes

- **JP25 · Nothing here knows a theme.** In the string literals of the files this slice adds or changes, whole words only, none of
  "vintage", "antique", "antiques", "thrift", "thrifting", "road trip", "scenic" (a test greps them; "run" is not on the list). The
  existing data tables `wants.ts`, `chips.ts` and `leanings.ts` are out of its reach (D13). What a journey leans toward is the chips
  that are on and the band, and no preset ships.
- **JP26 · Local.** No new host is asked, nothing is recorded or sent, and nothing is read before the page opens beyond what OJ35
  allows. The list's data is the bundled gazetteer.

### Restraint and the page's states

- **JP27 · Capture stays one tap away.** While a session records on the page, the Towns view and its rows stay left of the capture stack
  (OJ39, `styles.beside`) at 320 px wide, and the camera, mic and note buttons stay where they were, one tap each.
- **JP28 · Words.** Every new line is in words, passes the banned-word grep and carries no digit but a distance and its unit; every
  control has a spoken name that carries the town's name.
- **JP29 · The entry row.** The "Towns on the way" row under the journeys is shown only with a destination and at least one town besides
  the destination's in the band; with none the page is as it is today (JP47 says where it sits). Opening the view and coming Back keep the
  taken towns and the opened row, and take nothing back.
- **JP30 · Nothing changes for a page with no destination.** Around here and a reach (OJ41-OJ46) behave exactly as before: no new
  control, line or read, and the existing unit tests and the `outing`, `journey` and `startfar` journeys are unchanged by this slice.
- **JP31 · Which setting shows where.** "How far to look" (the reach) shows only with no destination, as today; "How wide to look" shows
  only with a destination, in the Towns view; the page, apart from the entry row (JP29), gets neither new control.
- **JP32 · No count read aloud.** The Towns list has no accessibility role that announces a number of items ("list, 14 items"); each
  row's name carries the town. (A point for the ux-reviewer on the web and on a phone.)
- **JP33 · Nothing here reads Explore's Places layer.** The rows, the dots, the band and an opened row's kinds are the same with the layer
  on or off (D10, D12).

- **JP42 · (the steward's JP8b) Only the chips that are on.** An opened row names the chips that are on and the town holds, found or not, in
  the chips' own words, as a chapter's line does; with no chip on it names no kind; turning a chip off removes its kind from every opened
  row. A town that holds none of the chips on says nothing of itself. (This narrows JP8 and answers the steward's S1; the owner's ruling
  that 0230 does not govern the outing stands for the chips the person has on.)
- **JP43 · (the steward's JP9b) Reads follow the asking.** Closing the Towns view drops the rows opened there from what is wanted read and lets
  go of the reads held only for them; the reads held are bounded; a press on the map opens a row only within a dot's own radius and none
  where no dot is drawn.
- **JP44 · (the steward's JP13b) Your way's footer says what is true.** Start is offered only when every taken town and the destination's have
  been read. With the taken towns read and nothing to plan, the footer says "No stop is planned here."; while a taken town or the
  destination is read it says "Looking." in muted ink and offers no Start; after a failed read it says "Couldn't read the map there." with
  Try again. With no chip on and nothing taken it keeps its hint. **With a town taken and no chip on** the footer never says "Open a town
  to take it along."; it says in one line that a chip is needed ("Switch on a chip.", the idiom of OJ22's next-move line), offers no
  Start, and reads the same at 320 px. It never says "Open a town to take it along." once a town is taken, and never a quantity word or
  the destination's name as a verdict on the picks. "No stop is planned here." is on the row and, once a town is taken, in the footer: the
  same line in two places, the footer's never naming the destination.
- **JP45 · (the steward's JP19b) No line until a town is taken.** With none taken the Towns view draws the band and the dots alone and no
  line; once a town is taken the line passes through it, a town gone through included. Leaving the last taken town out takes the line
  away at once.
- **JP46 · (the steward's JP41b) Separate dots, and the destination's own mark.** `OutingMap.towns` leaves out the destination, which is drawn
  as it is today, its own mark. No dot is drawn where it would overlap another on screen; the walker, the destination and the line stay. The
  faint line is at line weight in the page's route colour (OJ51), not a thick white-edged ribbon; the band is lighter. **No dot is
  dropped, kept or ordered by what its town holds, by "New to you.", by whether it is taken, or by whether it was read:** which dots are
  drawn depends on positions and the framing alone, so a later "keep the interesting ones" cannot arrive unseen.
- **JP47 · The entry row in sight (ux 1).** At 390 px wide the "Towns on the way" row is in the page's pinned footer directly under the
  journey card (and its dots), one line of about 48 px, above "See this journey": in view at first look with a destination set and a
  town besides the destination in the band. Below 360 px it is in the page's scroll under the chips, as the drawing has it, below the first
  look; at no width is it at the end of a scroll that has more under it.
- **JP48 · Try again is the row's own (auditor 1, 7).** A failed row's Try again asks that town again and only that town; the row leaves
  "Looking." with its read, and the list of towns has its own Try again. The footer's Try again (a taken town or the destination failed)
  asks those towns and the destination only, never another row's read.
- **JP49 · Reads are never discarded for asking (auditor 2).** One read runs at a time; opening or closing another row never discards the
  read in flight; a town already read is not read again when its row is opened again, and a read already held or in flight is never
  started a second time (a chip tapped as a read lands does not read it twice). Opening a row never cancels or restarts Your way's road: the
  towns the road waits for are the taken ones and the destination, not the rows opened.
- **JP50 · Plans are kept (auditor 3).** A chapter's plan is kept for its town, the chips, the ceiling and the chains: taking a town plans
  only that town, and a read that lands replans no proposal.
- **JP51 · A taken town gone from the list is dropped (auditor 9).** A town taken whose row the list no longer has (a new position or list)
  is not in the footer, the line or the road, and is dropped for good: a position that moves back does not take it again, and taking another
  town does not keep it.
- **JP52 · Targets (ux 13).** The opened row's control and the width steps are 48 px high and Back has a 48 px target.
- **JP53 · Rows are memoized (auditor 5).** Opening a row re-renders no other row; the rows' views are not built while the view is closed,
  and offers are worked out only for rows opened and read.
- **JP54 · A repeated press scrolls again (auditor 10).** A press on the same dot again brings its row into view again. A press reaches a dot by its own size on screen, never by a distance in metres; where no dot is near, it
  opens nothing.
- **JP55 · The sheet holds its height (ux 15).** In the Towns view the sheet has one height, so opening a row never changes it and the map is
  not framed again; the towns' list scrolls inside it.

- **JP56 · A row opened comes into view whole (ux U1).** When a row is opened the list scrolls so the whole opened row, its control
  included, is above the footer: at 320 px with a town taken (the tallest footer) the control is inside the list window, not under the
  footer.
- **JP57 · A failed read leads with Try again (ux U2).** A row whose read failed says so and leads with Try again; "Take this town along" is
  not offered beside it until the town is read (a town already taken keeps "Leave this town out"). A taken town whose read failed makes the
  footer say "Couldn't read the map there." with its own Try again, at 390 and 320 px, never "Looking." for good.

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
| Add a stop: search a place, browse a category, or pick from saved favourites; an itinerary of stops in order | Take a town along: a town on the way, opened from a list of every one, never a place; it joins Your way in the order of the line; leaving it out is its undo |

## Out (deferred)

A mark per kind and town outlines on the page's map (decision 0211's owed part); reordering a journey by hand; "Start from this" (D7);
saved or named presets (another slice); a fuller card for a town and the owner's "interim town card" beyond the row (another slice);
chips as facets (shop-facets, SHF); a journey kept between visits (OJ34); reading every town of a long band at once (D4); more than one
destination; towns by their borders (D2); a taken town as a plan stop of one point (D6, D11); pins of the walker's own (another slice).

## Record

Specced 2026-11-28 in a worktree, against `origin/main` at `6debdf88`; revised the same day after the steward's read (the triage is in
`plan.md`) and the owner's rulings.

**The pure core built 2026-11-28; the screen built 2026-12-01** (branch `worktree-agent-a9353ee2f06b7fda6`): the core is `areas.ts`, `journeys.ts`
(`keep`, `through`), `journeyPick.ts`, `readQueue.ts`, `map.ts`; the screen is `TownsOnTheWay.tsx`, the entry row in `OutingPage.tsx`, the
state in `useJourney.ts`, `service.yours`, the words in `journeyWords.ts` and the map's `townDots` and `townBand` (web and native), built to
candidate B as the owner approved it. Every live criterion is tested (`check:test-first` reads 40 of 40; JP16 is retired): the unit tests are
`along`, `journeyPick`, `readQueue`, `townsMap`, `pickWords`, `pickSource` and `pickTheme` under `src/lib/__tests__/outing/`; the `journey`
journey carries the Towns view end to end. Judgment calls: the Towns footer is Start alone as drawn (no "When I get there"); a press on the map
is the nearest town within 300 m or the map's own press radius; Swap in Your way (JP17) is the planner's behaviour, tested, with no chapter
list on screen in B; the empty state (no town besides the destination) is covered by `townsOffered` and `townsAlong` and was not seen in the
e2e world, where every nearby destination has a town between. Native paths never run on a device are in `docs/NATIVE_UNVERIFIED.md`; what is
deferred is in `docs/DEFERRED.md`.

**After the three reviews (2026-12-01).** Accepted: the steward's S1-S6, the ux-reviewer's 1-3, 5-8, 13, 15 and 20, the auditor's 1-7, 9
and 10 (the tests are named `journey-pick audit N` and `journey-pick ui N`; the criteria are JP42-JP55). Deferred, in
`docs/DEFERRED.md`: the auditor's 8 and its Stop/Follow note, ux 9, 10, 12, 14, 18. Not taken, with the reason:
- ux 4's C2: the owner chose C1; the cost (a taken town is not marked in the closed list) is now answered by JP45's line and the opened row.
- ux 11: the "away" distances are not monotone because the rows are in the line's order (D5, JP3), as a walker meets the towns.
- ux 16 (opinion): the vision guard holds; the narrowest width step is the only shortener of a long list, and no counts are shown.
- ux 17: the drawing's capture stack order (camera, mic, note) differs from the app's; the build matches the app, and the approved drawing is
  not edited.
- ux 10: the approved drawing's caption says the width setting is pinned and its picture shows it scrolling; the build matches the picture.
- The steward's S7 is noted: `data-town-*` are test hooks and are kept out of any accessible name (JP32's scan checks it).

**What was measured for the reviews (2026-12-01).** Plan cost, on the planner's 12 x 12 grid (a route on real streets is 40 to 80 ms, inferred
from outing.md): ten takes in a row planned 65 chapters, 845 routes, 230 ms before and 11 chapters, 74 ms after (2 chapters when the
proposals had planned the same towns first); a read that lands replanned 24 chapters (304 routes, 241 ms) before and none after. The 545-row
way (Philadelphia, widest band): opening a row draws 2 rows and paints in about 91 ms on desktop Chromium, Playwright's click included, 3,800
nodes in the list; before the fix every tap rebuilt every row (the counter was added with the fix, so that is inferred, not measured). Not
virtualized on that evidence; a phone's cost is a native check. Red before green: the journey's checks for JP44, JP45, JP46, JP47, JP48, JP52,
JP53, JP55 and JP42 were `not ok` on the old build; JP49, JP44, JP47 and JP48 were turned red again by putting each bug back (a read discarded
when the wanted set changes, a plan over the reads there are, the entry row in the scroll, a Try again that does nothing).

**After the re-check (2026-12-01).** The owner's Claude Doc for this spec needs the same edits as this mirror (the Shape and JP8 now say "of
the chips that are on"; the criteria run JP1-JP57); the doc wins and is not touched from here. New words, for the owner: "Switch on a chip."
(JP44). Accepted: the ux-reviewer's U1 and U2, the steward's S1, S3 and the additions to JP44-JP46, the auditor's F2-F5 and its test
findings (the tests are `journey-pick audit 12`-`18`). Deferred, in DEFERRED: the auditor's F1 (wanted sessions are unbounded: the cap is the
owner's call) and F6's spacing, the ux-reviewer's U3-U9, the scroll cue at 320 and the stalled read's timeout. S2 (the same line twice) is
kept as built. Reads can stall: with no timeout a read that never returns leaves "Looking." until Back (JP9).
