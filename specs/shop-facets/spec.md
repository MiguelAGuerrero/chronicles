<!-- Shop facets (slug shop-facets, prefix SHF). Written in the repo first (2026-11-18) from the owner's session; not a tab of the
     concept doc yet, and the doc wins once it exists. Deferred by the owner the same day; RESUMED 2026-11-28 (the owner took it
     out of its deferral) and refreshed against main at 6debdf88: see "Resumed" and "What changed on main". Nothing here is built.
     It amends specs/quick-circuit (QC2, QC4, QC14) and specs/outing-journey (OJ11-OJ15, OJ18) when it lands, and needs a new
     version of chronicles-data's stores contract. It also amends OJ22's "offers nothing else" (SHF11) and, only if the owner
     approves, QC18, QC20, QC34, OJ27 and the banned lists for one hours line (SHF29). -->

# Stop facets: every stop of an outing by the same facets; shops by what they sell and how (SHF)

Nov 18, 2026 · resumed Nov 28, 2026 · @Miguel Guerrero

The owner: "I want to ensure that we're comprehensive in our shop listing, because thrifting, antiques, and books are very
specific. And so we need to ensure that refinement makes sense there rather than it being ad hoc, because each thing you would like
to see is a facet of our data." Asked three things, they chose: **shops worth browsing**; **two facets that narrow**; and **measure
the data first** (decision 0221).

**Widened the same day.** The owner: "shops are one type of store, but attractions and galleries and other sorts of stops,
museums, things you can enter are also under consideration." Asked three more things, they chose: **one model for every stop**
(a single "kind of place" facet; shop-only refinements appear once shops are picked; today's five attraction chips are replaced);
**"go inside" as its own facet**; and **widen the count** to every kind of stop. The slug stays `shop-facets`; SHF19 on are the
widening.

**Resumed, Nov 28.** The owner took this out of its deferral: shown that main already has the destination-first outing page and
a curated list of eight chips, they chose, among the gaps, "Replace the chips with facets (un-defer shop-facets)". Their calls
the same day:

- **A "vintage run" is an example, never a feature.** "It was a suggestion, not necessarily something to code for. That should be
  emergent from the capabilities they have to present types and settings for the user. So you wouldn't explicitly see that as a
  affordance." So nothing in the code names a theme (SHF31), and a vintage-style outing is simply the picks the facets allow.
- **At most a preset, and generic.** "At best, it could be a preset based on what settings the user provides, but it shouldn't be
  directly coded for." Presets are the user's own settings under the user's own name, in another slice; here only the shape of a
  pick is held so that slice needs nothing from this one (SHF32).
- **Town fixtures stay deferred** (decision 0225, `specs/town-fixtures/`): the owner un-deferred this slice only.

## What changed on main since the deferral (read at 6debdf88, 2026-11-28)

- **The chips are as this spec describes them.** `wants.ts` holds three shop rows (Antiques, Books, Thrifting; Thrifting matches
  `second_hand`, `antiques` and `vintage` and carries the aliases "vintage", "goodwill" and "resale"); `chips.ts` holds five
  attraction rows over the atlas's `kind` (Art, Culture, Green, History, Views & oddities), their labels read with `categoryOf`
  (decisions 0239, 0264). The page's picks are not remembered: they start from "What I'm into" (`defaultChips`, OJ12).
- **A leaning was renamed.** The leaning over parks and viewpoints is "Through green and views" (the owner, Nov 25, `tend outing`
  T64; `leanings.ts`). SHF27 says so. `docs/STATUS.md` already files OJ18 and the old SHF27 as the specs still saying the old name.
- **"What I'm into" grew.** Its kinds are now the parents and their subtypes (decisions 0183, 0191; clock towers apart from water
  towers, 0254), under the categories of `categories.ts`, whose names are the one table's (0239, 0264). The "57 kinds in five
  groups" this spec carried is no longer a figure to hold; the first step of SHF20 reads `KINDS` again at the build. A card can
  hide its own kind (0254): one more way a kind reaches the same switch the outing reads.
- **Places are a layer (0230, 0234).** The Explore map's "Places" switch is a layer; the outing's attraction source
  (`sources.ts`, `placeCandidates`) reads the kinds switched on, not the layer, and this slice does not change that.
- **The Never list gained a line** (0230, 0237): "A card or screen that lists what is left to find". The chips are kinds and
  never places; SHF34 holds the page to it.
- **The session is an outing (0209), carried by a journey (0213), with the drive in it (0218, 0274).** Facets change only what a
  stop may be; the leanings, chapters and the session's bar are untouched.
- **Real towns cost.** A route over a real city costs 40 to 80 ms and a failed one most; a town of shops is a walk, and a shop no
  street reaches is kept out (outing-journey audits 61, 62; `docs/DEFERRED.md`). More kinds mean more candidates: the plan carries a
  cost line.
- **The branch.** `claude/determined-wright-yg1fq9`, which held this spec's records, is merged: it has no commit main lacks. The
  `IN_PROGRESS` entry for this slice now names the branch this refresh is on.
- **Not checked from here:** whether chronicles-data's kind counts have run, and its current contract version (the app still
  pins version 3, taken 2026-11-17; the hand-off put the data side at version 8 on Nov 18). This session does not hold that
  repository.

## Vision

```
Idea: The outing's curated chips (three shop rows and five attraction rows) become facets of the data: the kind of place, whether
  it is entered, and for shops what is sold and how it is sold, each a closed list drawn from what OpenStreetMap holds; picks within
  a facet widen and picks across facets narrow; nothing in the code names a theme such as a vintage run, which is only what the
  picks make possible (the owner, Nov 18 and Nov 28)
Verb: earn (the stops worth a wander, asked for in the terms the data really has); it serves the outing (0209), not the walk alone
Touches (re-read against docs/VISION.md and the Never list as it stands on 2026-11-28):
  - Never "Ratings, reviews, stars, 'best of', rankings", "Popularity, trending, foot traffic", "Tallies such as '12 of 87'",
    and "A feed": a count decides which kinds are worth a value and is never shown, ordered or weighed (SHF6, SHF10).
  - Never "A card or screen that lists what is left to find" (0230, added 0237): a chip is a kind, never a place or a number
    of places (SHF34).
  - OJ13, OJ15, OJ22 and QC5, QC18, QC20, QC34 (the banned words, the chips' fixed order, the empty line, hours): the facets
    meet them in SHF4, SHF11, SHF29, SHF35 and SHF36, and say where they amend one (OJ22 by SHF11; the hours lines by SHF29,
    only with the owner's approval).
  - Always "A gate of kinds, never a measure", "Guidance is structural", "Counts are words", "Restraint".
  - 0103 (a structured type decides, never a count), 0115 (kinds filter what you see, never what exists), 0194 (shops are presence,
    never marks or finds, QC31), 0196 and 0211 (the vocabulary, one machine), 0209 (the session is an outing), 0239 and 0264 (one
    table of names), 0254 (a card hides its kind), the stores contract (dimensions by version; a client ignores what it does
    not know).
  - The owner's Nov 28 call: no theme is coded; a preset, if any, is generic (SHF31, SHF32).
Verdict: aligned if reshaped (as on Nov 18; nothing since reverses it)
Shape: a count decides which kinds are worth a value and never orders, weights or ranks anything a person sees; no chip says how
  many places it holds; errands and services are out by kind, not by popularity; a chain stays behind "Include chains"; no chip,
  alias, leaning or default bundles values under a name for a purpose; what a person asks for is the picks, and the outing is
  what those picks find
Precedent: see "How adjacent apps do it"
Criteria: SHF1-SHF36 below, with SHF14a, SHF20a and SHF21a
Open: the lists themselves, after the count; the composer's form; the opening-hours amendment and parser (the owner's); the
  arguable kinds' side; whether the leanings stay the one named bundle (the steward's S1-S14 are triaged in `plan.md`)
```

## How adjacent apps do it

- **Apple Maps**: a search within "Shopping" offers categories as chips (clothing, books, and so on); one is picked at a time and nothing combines. Source: from memory, unverified.
- **Etsy**: results are narrowed by independent facets in a filter panel (item type, vintage or handmade), each a closed list, combining across facets. Source: from memory, unverified. The model for two facets that narrow; its counts beside each facet value are what this product leaves out.
- **Roadtrippers Autopilot**: a start and a destination, then a few questions in steps (who travels, interests, the vehicle), and a plan that can be edited after. Source: support.roadtrippers.com and roadtrippers.com/autopilot, by search summary, Nov 18, 2026 (partly verified). The precedent for steps: a plan of days, made rarely.
- **Komoot**: the sport is asked before the destination because it changes which paths can be routed. Source: third-party guides, by search summary (partly verified). Steps where one answer changes the next question.
- **Baymard's mobile filtering guidance**: independent facets in one sheet with a sticky Apply, the applied ones left visible outside it. Source: baymard.com, by search summary (partly verified).
- **Google Maps**: category chips with "Open now" and a rating filter beside them. Source: from memory, unverified. The counter-example: a rating as a filter.
- **Roadtrippers (the planner)**: categories of place are opened on a route, up to three at a time, and shown within a detour
  radius drawn as a shaded band along the route; a stop is added by search, by category or from saved favourites. Source:
  support.roadtrippers.com help articles and its media-center release on detours, by search summary, Nov 28, 2026. **Partly
  verified.** The precedent that the user's levers are types and a reach, not a made-up theme; what this product leaves out is
  the curated "must-see" recommendations (Autopilot) and the route ordered by efficiency.

## Criteria

The facets:

- **SHF1.** A shop has two facets: **what** it sells and **how** it sells it. Each is a closed list in the stores contract; a shop
  may hold several values of each.
- **SHF2.** The lists are drawn from the count of every `shop` and `craft` value in the US (chronicles-data's shop counts), shown to
  the owner with the kinds proposed for each value and the kinds left out, before the contract changes. The count establishes
  that a value exists (a source names it); it never decides a value's size, order or place on a screen, and the measurements
  (the shares, the `withHours` coverage) live in the record only and reach no label, line, hint or mock (SHF36).
- **SHF3.** A kind is in scope when it is a shop worth browsing on an outing; errands and services are out. Which side a kind falls
  on is decided kind by kind and recorded, never by how many there are: there is no minimum count, a value with few places
  is in on its scope and source like any other, and each exclusion's reason is written in the table beside it.
- **SHF4.** `how` holds the values a source states: second-hand (thrift and charity), vintage, antique, handmade (sold by its
  maker), and `new` only where a source says so. Where the source does not say, a shop has no `how`, and is never guessed to be
  new; a `how` pick therefore excludes a shop with none. `new` is a value of the list and **not a chip**: OJ13 holds a label to
  QC5's banned words, which include "new" (read as recency beside "New to you."), and wanting only new goods is not a thing the
  page asks for. The labels are stated: "Second-hand", "Vintage", "Antique", "Handmade"; each is tested against both banned-word
  lists (SHF36).
- **SHF5.** Every value of today's `what` keeps a home: antiques and second-hand move to `how`; books, records, maps, art supplies
  and crafts stay in `what`. A pack of the old contract still reads.
- **SHF6.** No value of either facet is a measure: nothing in a list, a label or a rule says how many shops there are, how good,
  how popular or how often visited.

On the page:

- **SHF7.** The shop chips (today Antiques, Books and Thrifting, `wants.ts`) are the values of the two facets, each facet's chips
  together and in alphabetical order, the facets told apart in words; until SHF19-SHF24 land, the five attraction chips are
  unchanged.
- **SHF8.** Picks within a facet widen (Books or Music); picks across the two narrow (Books and Second-hand: used bookshops). With
  picks in one facet only, the other does not narrow. `what` and `how` belong to shops, so they narrow only stops that are shops
  and leave every other stop as it was: Garden with Shops, Books and Second-hand still admits a garden (a garden has no `what`).
- **SHF9.** A shop pick and an attraction pick widen, as today (OJ14): a journey may hold a bookshop and a garden.
- **SHF10.** A chip is offered for a value of the contract version of the pack in use (what that version's lists contain), never
  for what the area or the pack happens to hold: a chip whose data does not cover the towns read is still shown and says nothing
  (OJ14), and no chip says how many it would find.
- **SHF11.** A combination that finds nothing says so in one line in OJ22's form ("Little of that between here and Kutztown."),
  and may name only the facet of the pick made last, the picks being held in the order they were tapped (SHF32). It never says
  what dropping a pick would find, ranks picks by what they would free, names a place or a number, or offers a "popular"
  alternative. SHF11 amends OJ22's "offers nothing else" to that one name.
- **SHF12.** "Thrifting" is no longer a chip of its own: it is Second-hand in `how`. Typing "thrift", "charity shop" or "second
  hand" finds it, as a plain-word synonym of that one value (SHF31); the old chip matched three values (`second_hand`,
  `antiques`, `vintage`), so the synonym matches exactly one, and typing "thrifting" itself finds nothing unless the owner says
  otherwise (Open 8).
- **SHF13.** A stop's own line names it by both facets where both are known ("A used bookshop"), and by the one known otherwise.
  Its words are tested against the sentence banned-word lists (`words.test.ts` and `journeyWords.test.ts` ban, among others,
  "second", "first", "left", "more", "hours" and every digit): "second-hand" is matched by `\bsecond\b` across its hyphen, so the
  sentence word for Second-hand is "used" (and the chip label, held to the chips' own list, stays "Second-hand").
- **SHF14.** The chips fit a phone: the chip area is two rows at most before a fold, at 320 px, with nothing clipped, and every
  value is one fixed route away (SHF35).
- **SHF35.** (the steward's S1) What a person sees before a tap is never chosen by a count, a share, a recency or a find (OJ15,
  Never "Popularity"): each list has one fixed order that says nothing (alphabetical by label within a group, the groups
  alphabetical by their label, the group table's order never the agent's own), and every value is reachable by one fixed route,
  its group's fold or the search (QC2). A test builds the lists from two packs with opposite counts and gets the same order and
  the same visibility. The composer's drawings (SHF14a) are made without counts.
- **SHF14a.** (the owner, Nov 18: "If the composer gets a bit too detailed, we might opt to using a step form like a wizard, but
  that decision depends on how other apps handle this") The form of the composer is decided from precedent, with a mock of each
  candidate, before the chips are built: one page as today, a sheet for refining with what is applied left in view on the page, or
  steps. Whichever is chosen, the journeys stay in view or one tap away while choosing, and no step is added before a first
  proposal: the page still proposes as it opens.

Every stop (the widening):

- **SHF19.** Every stop of an outing, a shop, a gallery, a museum, a garden, a monument, a view, is described by one facet, the
  **kind of place**, a closed list shared by the places pack, the stores pack and the map's own places. One place may hold
  several kinds (a gallery that sells is a gallery and a shop) and is one stop.
- **SHF20.** The kinds are the kinds "What I'm into" already switches (`explore.ts`'s `KINDS`: the parents and their subtypes, 0183,
  0191, 0254, under the categories of `categories.ts`; the count is read again at the build, the "57 in five groups" of Nov 18
  being stale), with the kinds missing from them added from the count: a gallery is none of them today. One list serves both
  screens: a kind added here is a switch there (SHF33).
- **SHF20a.** (the owner, Nov 18: "some other shops consider things like farmers markets, boutiques, gift shops, visitor centers,
  and other I guess stops that aren't quite stores, for example, but are well-known attractions") The kinds are not held to what
  a shop or a monument is: a farmers' market, a boutique, a gift shop, a visitor centre and an attraction a source names as one
  are kinds too, each under the group it sits nearest. A kind earns its place by being somewhere a person would stop on an
  outing and by a source naming it as that kind of place (a market, a visitor centre, an attraction): the count shows that it
  exists, never how much, and never by being popular. No kind is "well-known" by a rating, a ranking, a number of visits or a
  minimum number of places; "simply known" is not a kind, only a source's own type is.
- **SHF21.** A second facet says **whether a place is entered**. The owner's rule (Nov 18): "any sort of fenced off or bordered
  area that must be entered, especially with admission gating or some sort of visitation registration, should be entered. But
  things that can be appreciated from the outside, like a monument or a sculpture, would be outside." So **entered** is a
  bounded place you go into to have it: a museum, a gallery, a shop, a garden behind a wall, a zoo, a fort, a reserve with a
  gate; **from outside** is what is had from where you stand: a monument, a sculpture, a mural, a marker, a bridge, a view.
  Being indoors is not the test; being bounded is.
- **SHF21a.** Each kind is assigned a side by a table in the code, kind by kind, with its reason: entered, from outside, or either
  (the recommendation for the arguable kinds, a park, church, cemetery, pier or ruin, where the kind itself varies: a filter that
  never excludes a place on a guess; Open 7). Where the source says a place charges admission, asks for a booking or is fenced
  (OpenStreetMap's `fee`, `reservation`, `barrier` and `access`; a perimeter where one is known, the drive spec's DO12a, read from
  the places pack, SHF17), that place is entered whatever its kind's default. A place is never assigned by its name or by
  anything a crowd says. The side is the table's and the source's, never a claim about the place: where the source is silent the
  kind's side stands only as a filter.
- **SHF22.** The page offers that facet as its own choice of two beside the kinds: with "To go into" picked, every stop proposed
  is a place that is entered, whatever else is picked; with "From outside", none is. With neither picked it does not narrow, and
  with both picked it is the same as neither. No stop's line, card or notice ever says "entered" or "from outside": the facet is a
  filter and nothing is said about a place by it.
- **SHF23.** `what` and `how` (SHF1-SHF5) belong to shops alone: their chips appear when Shops is among the kinds picked, or when
  no kind is picked, and are gone otherwise; a pick made in them is kept if Shops is picked again, and narrows nothing while its
  chips are gone. (Stage 1 ships before SHF23 can: see `plan.md`.)
- **SHF24.** Today's five attraction chips (Art, Culture, Green, History, Views & oddities: ids `art`, `culture`, `parks`,
  `history`, `viewpoints`, labels read with `categoryOf`, 0239, 0264) become the groups the kinds sit under, not values of their
  own. Picks hold kinds only (SHF32): a group chip is a view that sets or clears its kinds and holds no state of its own, shows as
  on when all its kinds are on, and a kind added to it (SHF33) is on when the group's other kinds are; its kinds can be opened and
  picked one by one. A group's name is the one table's (`categoryOf`), never a literal.
- **SHF25.** Across facets picks narrow, within a facet they widen, among the lists a stop has (SHF8 holds: `what` and `how` narrow
  shops only). A bookshop and a garden in one journey are two kinds, so they widen. "To go into" with Green is possible (a walled
  garden); a pick that finds nothing says so as SHF11 says, and never says which place was left out.
- **SHF26.** The page's first proposal still follows "What I'm into" (OJ12): the kinds switched on there are the kinds picked as
  it opens, and no step stands before it.
- **SHF27.** The journeys' leanings ("Among the shops", "Past old places", "Through green and views", "A bit of each"; the third
  renamed by the owner, Nov 25, T64) are drawn from the groups of kinds, by the same table, not from a list of chips kept beside
  it (today `leanings.ts` names chip ids, among them `thrifting`). A leaning's name stays a phrase about what you pass. The
  leanings are the one standing exception to SHF31's "no bundle under a name" (OJ17, OJ18, 0211): fixed, in the app's words,
  not composed or saved by a person, and drawn from the groups, never from a purpose (Open 9).
- **SHF28.** (the owner, Nov 18: "there has to be some consideration on operational hours as well") Opening hours are carried
  with a place where its source states them, in the source's own form, in both packs (the stores contract's reserved `hours`
  becomes a field; the places pack gains one). A place with none stated says nothing: it is never guessed open or closed.
- **SHF29.** (reshaped by the steward's S9; Stage 3, conditional on the owner approving the amendment below) **Hours never remove
  a stop.** A stop shows its source's hours in the source's own words, on its opened card, or nothing; nothing is derived from
  them (OpenStreetMap's `opening_hours` has seasons, holidays and "off", so a parser's open or closed would be derived data
  presented as truth). No "open", "closed" or "late" word, countdown, ordering or prompt to hurry appears, and "Opening hours
  aren't known here." stays once per proposal, as now. This amends QC18 ("The card says nothing of hours"), QC20 and QC34 (the
  line's wording and its "no slot or card says open or closed"), OJ27 and QC5's and the sentence lists' bans on "hours" and
  digits for that one line; the owner approves those amendments before any hours line is built, and a parser, being a
  dependency, meets AGENTS.md's library rule and `check:vision`'s data-sending dependencies (Open 6). Without that approval Stage
  3 is not built and hours stay deferred.
- **SHF30.** Galleries and museums join the places pack from OpenStreetMap as kinds of their own (the owner, Nov 18: "galleries
  and museums should join the pack"), beside Wikidata's; one place found in both is one place. A kind is a source's own type
  (SHF20a), so a gallery or museum enters by what a source says it is, never by being known.

Added on resuming (2026-11-28; the owner's calls, the Never list as it stands and the steward's findings):

- **SHF31.** (the owner, Nov 28: "a suggestion, not necessarily something to code for … emergent from the capabilities they have to
  present types and settings") **Nothing in the code names a theme.** No chip, alias, leaning, default or preset bundles values
  of a facet, or kinds, under a name for what an outing is for (a vintage run, an antique run, thrifting, a bookshop crawl). The
  only names are the contract's values, each kind's own label (`categoryOf`) and the groups of kinds the app already has; the
  leanings are the one standing exception (SHF27). An alias is a plain-word synonym of exactly one value ("thrift", "charity
  shop", "second hand" for Second-hand): no activity word, no brand or chain's name ("goodwill" goes), no word for a purpose. A
  used-bookshop or vintage-style outing is the picks Books with Second-hand (and Vintage or Antique) in `what` and `how`. Today's
  Thrifting chip, whose match joins `second_hand`, `antiques` and `vintage`, and its aliases "vintage", "goodwill" and "resale",
  are what this replaces. A test enumerates every alias and label against a list of theme and brand words that lives in the test
  only (the app's code holds none). *Finding criterion, a recorded usability check and not a unit test:* someone asked to plan
  "a vintage run" finds how without the page having a word for it.
- **SHF32.** A pick is plain: the page's picks are one list of ids in the order they were tapped (the contract's values and the
  kinds; a group chip is a view, SHF24, and a facet is read from the table, never stored), with no name the app invented and no
  other state, and that list is what a saved pick would hold. Saved presets are a slice of their own (the owner: generic
  settings under the user's own name); this slice builds no preset, key, store or list for one, and its picks round-trip through
  plain JSON so that slice needs nothing changed here. The picks stay unremembered between openings, as now (they start from
  "What I'm into", SHF26); `fresh()` clears journey state, never the picks.
- **SHF33.** A kind added from the count is a switch in "What I'm into" (SHF20), under its group's heading, on unless the owner
  had switched its whole group off; no existing switch changes meaning or state (as 0254's clock and water towers kept both off
  for a reader who had the shared one off). The outing's attraction source keeps reading only kinds that are on
  (`placeCandidates`'s `hidden` set); a card's Hide (0254) still reaches the same switch.
- **SHF34.** No chip, row, line or notice lists, counts or names what a pick would find that is not yet found (0230, 0237; QC17,
  OJ25): a chip is a kind or a value, never a place or a number of places; the empty line (SHF11) names at most a facet and never
  what was there or what a drop would find; a stop not yet found stays "Named when you reach it."
- **SHF36.** (the steward's S10, S3) No share, count or proportion from the measurement, and no number of kinds or picks, appears
  in any label, line, hint, `testID` or accessibility string (`accessibilityLabel`, `accessibilityHint`, `accessibilityValue`) of
  the page; no digit sits on a "Refine" entry or an "Apply (n)" button. Every label, synonym and sentence word the facets add is
  tested against both banned-word lists (`chips.test.ts`'s, which bans among others "new", "open", "hours" and "late", and the
  sentence lists', which ban among others "first", "second", "left", "more", "few" and every digit), so SHF4's "New" and a
  sentence's "second-hand" are not offered.

The data:

- **SHF15.** The shops of the map's own tiles serve both facets where their classes say (the fallback, QC14), by one table shared
  with the pack's values.
- **SHF16.** The app pins the new contract; its reader ignores a dimension or value it does not know, and a pack of a later version
  never breaks it (QC40).
- **SHF17.** Nothing leaves the device beyond the pack's byte-range reads, as today, and those are by tile or range only: never
  keyed by kind, facet or value, so a request never reveals a pick (a pack partitioned by kind or facet is not used). A
  perimeter, if read (SHF21a), is read from the places pack. No host is added (`check:vision`'s hosts).
- **SHF18.** Chains stay behind "Include chains", off by default (QC13, QC41).

## Surfaces (from the code, checked 2026-11-28 at 6debdf88)

Every host of the vocabulary (`grep -rn "CHIPS\|matchWants\|WANTS\|defaultChips\|chipWord\|LEANINGS" src`, outside `nav/scenic.ts`,
whose `LEANINGS` is the scenic routes' other table and stays):

- `src/components/outing/OutingPage.tsx` (the chip row, `outing-want-<id>`; the journeys' and towns' lines through `chipWord`): the
  only screen with chips. No other screen holds a chip, so the facets add no second host.
- `src/lib/outing/useJourney.ts`: `CHIPS`, `defaultChips(KINDS, hidden)` (OJ12), the picked set (`pickedIds`, `fresh()` clears
  per-journey state: a new piece of pick state goes there too, `.claude/rules/outing.md`).
- `src/lib/outing/journeyWords.ts`: the card summary and a town's line, each chip's word for a sentence (`chipWord`, 0264).
- `src/lib/outing/service.ts`, `journeys.ts`: `LEANINGS` and `MIXED`, the leanings (SHF27).
- `src/lib/outing/wants.ts`, `chips.ts`, `leanings.ts`: the vocabulary and what a journey leans toward.
- `src/lib/explore/explore.ts` (`KINDS`) and `src/lib/discovery/categories.ts`: the kinds and the one table of names (SHF20, SHF24, SHF33).
- `scripts/e2e/journeys/outing.js`, `journey.js`: the journeys that tap chips by test id.
- The tests naming the vocabulary: `src/lib/__tests__/outing/` `chips`, `wants`, `candidates`, `journeys`, `service`, `sources`,
  `words`, `visited`, `audit`.
- `src/lib/outing/candidates.ts`: `matches` already means "within a dimension any value, across dimensions all"; `matchesAny` is
  what widens across picks (SHF8, SHF9).
- `src/lib/outing/stores.ts`, `storesMerge.ts`, `storesRead.ts`, the pinned contract under `__tests__/outing/contract/`.
- `src/components/outing/OutingPage.tsx`: the chips (SHF7, SHF14).
- chronicles-data: `src/stores/dimensions.ts`, `osmShops.ts`, `contract/stores.schema.json`.

## What is known before the count

One city's map tiles (Zurich, the test set) hold about 11,400 shops in well over forty kinds. The largest are errands and services
(convenience, beauty, kiosk, optician, travel agency), which SHF3 leaves out; among shops worth browsing it holds florists,
jewellery, shoes, furniture, interior decoration, second-hand (269), books (256), gifts, art (150), stationery, toys, and antiques
(64). That is a European city and a map's own selection, so it shows the shape of the list, not its numbers.

## The composer's form: what precedent says (for SHF14a)

Recorded in `docs/research/adjacent-apps.md`, "Compose a plan from several choices". Steps are used where one answer changes the
next question (Komoot asks the sport first because it changes the routing) or where the plan is large and made rarely (a road
trip of days). Independent filters sit together, on the page or in one sheet, with what is applied left in view.

Read against this product, after the widening: the facets now depend on one another (what a shop sells is asked only once
shops are among the kinds, SHF23), which is the case where the recorded apps use steps or reveal the next choice only when it
applies. Against steps: an outing is planned often and in a minute, and the page's strength is that journeys appear as it opens
(SHF26) and change as a chip is tapped. So three candidates are mocked with the real lists before any is built: the page as it
is with the dependent chips appearing in place; the page with one "Refine" sheet holding the facets, the picks left on the page
as removable chips; and two stages (the kind of place, then what applies to it). No recommendation is made until the lists'
sizes are known; the owner chooses from the mocks.

## Open

1. **The lists** (SHF2, SHF20, SHF20a): **the blocker.** They wait on chronicles-data's `osmKindCounts` (every value of `shop`,
   `craft`, `tourism`, `historic`, `leisure`, `amenity` and `information` in the US; a farmers' market is `amenity=marketplace`, a
   visitor centre `information=visitor_centre`), in the `report` artifact of an OpenStreetMap run of "Manual places build" on
   `main` (the `/data-build` skill: OpenStreetMap ticked, Wikidata unticked); Monday's scheduled build produces the same. As of
   the hand-off no run had reported it, and a cloud session could not start the workflow (403). Whether one has since run is
   not checked from here. What the build needs from it, and what the app's criteria depend on, is in `plan.md`, "The blocker".
2. **Whether clothes, shoes and jewellery sold new are "worth browsing"** or errands: the owner's, kind by kind. Recommended: in
   scope, because scope is by what a place is, never by how many there are (SHF3), and a long list is answered by folding
   (SHF35), not by leaving kinds out.
3. **The table of which kinds are entered** (SHF21a), by the owner's rule: drafted with the lists and shown to the owner. By that
   rule a park with no fence is arguable, as are a cemetery and a church; the draft will say which way each went and why (7).
4. **The composer's form** (SHF14a), now with facets that depend on one another.
5. **Galleries and museums in the pack** (SHF30): decided; a slice of its own in chronicles-data (a contract version), after the
   count says how many there are and how many Wikidata already holds.
6. **Hours** (SHF29; the steward's S9): is dropping "leave out a place its source says is closed today" acceptable, hours being
   shown in the source's words or not at all and never removing a stop? Recommended: yes. And does the owner approve the
   amendments to QC18, QC20, QC34, OJ27 and the banned lists for that one line? Reading the source's hours text is a parser, a
   library choice that is the owner's (`package.json` holds none today). Without approval Stage 3 is not built.
7. **A kind whose source is silent on entry** (SHF21a, SHF22; S6): should an arguable kind (a park, church, cemetery, pier,
   ruin) pass either side of "entered" rather than be put on one by the table? Recommended: yes, either side: a filter never
   excludes a place on a guess.
8. **Typing "thrifting"** (SHF12; S8): the synonyms are plain words ("thrift", "charity shop", "second hand"), no activity word,
   so "thrifting" itself finds nothing. Recommended: accept; the owner may add it as a synonym of Second-hand alone.
9. **Do the leanings stay the one named bundle** (SHF27; S7)? Recommended: yes, fixed in the app's words and drawn from the
   groups, never composed by a person.
10. **A ceiling on the chips offered** (S14d): about fifty `what` values and well over fifty kinds are in the draft. Recommended:
    no ceiling (a ceiling is a chooser, SHF35), the groups folded and the search reaching every value; the mock shows the
    folded form.
11. **Staging** (new, 2026-11-28; `plan.md`): the shop facets first (SHF1-SHF18, SHF31-SHF32, SHF34-SHF36), then the kind of
    place and entered or from outside (SHF19-SHF27, SHF33), then hours (SHF28, SHF29); galleries and museums in the pack (SHF30)
    is the data repository's own slice. No screen changes before the owner approves the drawing that covers the stage's screen
    (`plan.md`, "Mock-up"). Recommended; the owner's to change.

## Record

**Deferred by the owner, 2026-11-18** ("Defer for now and keep references of your work and insight so that a future agent may
review and pick up when I'm ready"). **Resumed 2026-11-28**: the owner chose "Replace the chips with facets (un-defer
shop-facets)". This refresh brought the spec up to main (6debdf88) and added SHF31-SHF36; nothing was renumbered (no test
exists yet) and `plan.md` was written. The hand-off (`handoff.md`) still holds the decisions, the draft lists, what was measured
and the traps; its town-fixtures half stays deferred.

**The steward read this refresh** (fe1360af) and raised S1-S14; their triage is in `plan.md`, "The steward's findings". They
changed SHF2, SHF3, SHF4, SHF8, SHF10-SHF14, SHF17, SHF20a, SHF21a-SHF25, SHF27-SHF32 and SHF34, and added SHF35 and SHF36.

Nothing is built in the app. Decision 0221, widened the same day. chronicles-data: the counts of every kind of stop are built on
its main since Nov 18 (SK1-SK12, 127 tests: every value of six keys, the second-hand among shops, and how many of each kind
state opening hours); no OpenStreetMap run had reported them at the hand-off.
