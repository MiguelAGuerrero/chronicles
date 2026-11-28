# Stop facets: plan (SHF1-SHF36)

Written 2026-11-28, on resuming the slice, for the owner's review before any code or test. Nothing is built. The steward read the
first version (commit `fe1360af`); its findings S1-S14 are triaged at the end and folded into the spec and this plan. Spec:
`specs/shop-facets/spec.md`; the hand-off with the decisions, the draft lists and the traps: `handoff.md`.

## The idea in one paragraph

The outing page asks "what do you want to see?" through eight curated chips: three shop rows (`wants.ts`) and five attraction rows
(`chips.ts`). Its matching core already knows facets (`candidates.ts`: within a dimension any value, across dimensions all), so
the work is the vocabulary, the data and the page, not the matcher: the chips become the values of a few closed lists drawn from
what OpenStreetMap holds (the kind of place, entered or from outside, and for shops what is sold and how), picks within a list
widen and picks across lists narrow, and nothing in the code names a theme (SHF31): a vintage-style outing is Books with
Second-hand, found by the page, not offered by it. Saved presets are another slice; here a pick is plain data so that slice needs
nothing changed (SHF32).

## The blocker, precisely

**Nothing user-visible can be built until the lists exist, and the lists are drawn from a count that has not (as far as this
session can see) been run.** The owner chose "measure the data first" (0221); this repository cannot do it (OpenStreetMap hosts and
taginfo are blocked from cloud sessions; chronicles-data is not held here).

| Who | Produces | Form | Where |
|---|---|---|---|
| The owner (or a session with Actions write on chronicles-data) | A run of "Manual places build" on `main`, OpenStreetMap ticked, Wikidata unticked (the `/data-build` skill); or Monday's scheduled build, which produces the same | `osmKindCounts` in the run's `report` artifact | chronicles-data, its `docs/shop-counts/spec.md` SK1-SK13 (built on its main, 127 tests) |
| The same artifact, read by an agent | For each value of `shop`, `craft`, `tourism`, `historic`, `leisure`, `amenity` and `information` in the US: how many places carry it; for `shop` and `craft`, the share that say `second_hand`; for every tag, the share carrying `opening_hours` (`withHours`) | counts by key and value | the artifact |
| An agent with the owner | The draft lists redrawn from the numbers: for every value, in scope or out (errands and services), which list it belongs to (SHF3), which kinds of place and which side of "entered" (SHF21a), each with its reason, and the values proposed for `what` and `how` (SHF1, SHF4) | a table shown to the owner before the contract changes (SHF2); the existing draft is `handoff.md`, "The draft lists" | `specs/shop-facets/` |

What the criteria depend on:

| Waits on the count and the owner's reading of it | Does not wait |
|---|---|
| SHF1-SHF6 (the two shop lists, what stays, the old pack still reading), SHF15 (the tile fallback's one table), SHF19-SHF21a (the kind list, the entered table), SHF30 (galleries and museums: how many there are and how many Wikidata already holds), SHF28-SHF29 (`withHours` by kind decides what the page does with hours); the composer's mock (SHF14a) needs the lists' real sizes | SHF31, SHF32, SHF34 (rules about names and pick state), SHF8, SHF9, SHF25 (the matcher already narrows across lists; only the grouping of picks is new), SHF16-SHF18 (reader tolerance, local-only, chains), SHF26 (first proposal still follows "What I'm into"), SHF33's rule (new kinds are switches on) |

**What the count is for** (the steward's S2): it establishes that a value exists (a source names it), so a list is drawn from what
OpenStreetMap really holds. It never decides a value's size, order or place on a screen, and it sets no minimum: a value with
two places (the hand-off's `maps`, 2, and `art_supplies`, 12) is in or out by its scope and source, with the reason written in
SHF3's table, never by how few it has. If the owner wants a threshold, that is a decision brought to them, not a default. Its
measurements (shares, `withHours`) live in the record only (SHF36).

The second column is not permission to build early: the first column fixes the data those rules run over, and the owner asked for
the lists to be drawn, not guessed. Non-screen work (the tables, the reader) may start once Stage 0's lists are approved; nothing
that changes a screen starts before its drawing is approved (see "Mock-up"). Unchecked from here, and worth a line from the owner: whether the count has run since Nov 18,
and the data repository's current contract version (the app pins version 3; the hand-off put the data side at 8).

## Stages (each ends shippable; the owner's to reorder)

| Stage | After it you can | Criteria | Needs |
|---|---|---|---|
| 0. The count and the lists | Read the lists and the entered table, and approve or edit them | SHF2, SHF3, SHF20 (its count), SHF21a (the table) | the run above; a table for the owner |
| 1. Shop facets | Ask for Books with Second-hand; Thrifting and Antiques are values, not chips | SHF1, SHF4-SHF14, SHF15-SHF18, SHF31, SHF32, SHF34-SHF36 (SHF23 is not live yet: both shop lists show, beside the five attraction chips as today) | chronicles-data contract version N (`what` redrawn, `how` emitted); the app's pin updated; **the owner's approved drawing of the composer, and of Stage 1's intermediate screen if it ships alone** (SHF14a) |
| 2. Every stop | One "kind of place" list for shops, galleries, museums, gardens, monuments; "to go into" or "from outside"; the five attraction chips become groups | SHF19-SHF27, SHF33 (SHF23 goes live) | the places pack carrying the kind and the entered signals (`fee`, `reservation`, `barrier`, `access`; read by tile or range only, SHF17); the approved drawing of the end state; SHF30 is the data repository's own slice |
| 3. Hours | A stop shows its source's hours in the source's words, or nothing | SHF28, SHF29 | **the owner's approval of the amendments to QC18, QC20, QC34, OJ27 and the banned lists first** (SHF29); the parser (a library: the owner's call, AGENTS.md; `check:vision`'s data-sending deps); coverage from `withHours` |

Stages 1 and 2 may share one contract version if the data repository prefers. Stage 3 can be dropped to `docs/DEFERRED.md` without
touching the rest, and is not built without the approval above.

## Files to touch (app side)

`src/lib/outing/` (each starts with `// @layer`; the core knows no kind of place, QC37, and the presence guard reads comments:
words that are kinds of place may not appear outside the presence modules):

| File | Layer | Change |
|---|---|---|
| `facets.ts` (new) | core | the one dimension table: each list (`kind`, `entered`, `what`, `how`), its values as the contract names them, each with its words, its synonyms (each belongs to one value, SHF31), its group and, for kinds, its side of entered and the reason (SHF21a). Shared by the pack reader, the tile fallback (SHF15) and the chips |
| `wants.ts` | core | its three literal rows go; what remains is the search over values' words and synonyms (`matchWants`, QC2) |
| `chips.ts` | core | `CHIPS` built from `facets.ts` and the groups of `categories.ts` (labels from `categoryOf`, never literals, 0239, 0264), in one fixed order that says nothing, the groups alphabetical by label, every value reachable by its group's fold or the search (SHF35); a group chip is a view over its kinds and holds no state (SHF24); `defaultChips` (SHF26); `chipWord` (sentence words tested against both banned lists, SHF13, SHF36) |
| `candidates.ts` | core | picks grouped by list, read from the table: within a list `matchesAny`; across lists narrow **only among the lists a candidate has**, so `what` and `how` narrow shops and leave a garden as it was, and a shop with no `how` is excluded by a `how` pick (SHF8, SHF9, SHF22, SHF25). Today's `matches` is an AND over every dimension of a want, so a naive merge of Garden, Shops and Books would drop every garden: this function is new, not a merge (`mergeFacets` stays out of it, `.claude/rules/outing.md`); both "entered" values are the same as neither (SHF22); a candidate holds several kinds (SHF19) |
| `leanings.ts`, `journeys.ts` | core | leanings drawn from the groups by the table (SHF27); the names stay phrases about what you pass |
| `stores.ts`, `storesRead.ts`, `storesPack.ts`, `storesMerge.ts` | core and shell | the new contract read; a dimension or value not known is dropped, never an error (SHF16, QC40); an old pack still reads (SHF5) |
| `sources.ts` | core | attractions carry `kind` and `entered` by the table, and by the source's fee, reservation, barrier and access where stated (SHF21a) |
| `journeyWords.ts`, `words.ts` | core | a stop's line by both lists where known ("A used bookshop", SHF13); the empty line (SHF11); the banned-word grep still holds |
| `useJourney.ts` | shell | the picks as plain sets of ids per list (SHF32); `fresh()` clears any new per-journey state (rule: `.claude/rules/outing.md`) |
| `src/components/outing/OutingPage.tsx` | view | the composer in the form the owner chooses (SHF7, SHF14, SHF14a, SHF23) |
| `src/lib/explore/explore.ts` | core | kinds added from the count (SHF20), each a switch, on (SHF33) |
| `src/lib/__tests__/outing/contract/` | tests | the new pinned contract and example (`README.md` says how to take one) |

Docs: `.claude/rules/outing.md`, `docs/PRODUCT.md` (the chips paragraph), `docs/ARCHITECTURE.md` (the dimension table), the one
shared table's note in `docs/research/adjacent-apps.md`, `docs/NATIVE_UNVERIFIED.md` only if a native path is touched (none is
planned: the pack is read by the same byte-range reads).

## Data

- **No new truth, no migration.** No SQLite migration and no IndexedDB version: the picks are not remembered (they start from
  "What I'm into", SHF26) and a preset is another slice. No new meta key (the FC8 scan would otherwise need one).
- **The pack is a cache of chronicles-data's**, read by byte range; the app pins a copy of the contract
  (`__tests__/outing/contract/`) and ignores what it does not know (SHF16).
- **chronicles-data's side, not this repository's:** the stores contract version (`what` redrawn, `how` emitted, `hours` carried),
  the places pack's `kind`, `entered` signals and `hours`, galleries and museums from OpenStreetMap beside Wikidata's (SHF30).
  Each is that repository's slice, with its own spec there. This plan only states what the app reads.
- **No dataset is hard-coded** (AGENTS.md): `facets.ts` holds the words and the table of sides, and the lists' values are the
  contract's; tests run against in-memory packs.

## Tests, one per criterion, first as todos (`{ todo: 'test first' }` on the test's own line, `check:test-first`)

The feature `outing` already owns the folder and lists this spec (`scripts/features.js`); no new feature row. Names are the
criterion ids.

| File | Criteria |
|---|---|
| `src/lib/__tests__/outing/facets.test.ts` (new) | SHF1, SHF3 (every kind in scope has a side and a reason, and no exclusion rests on a count), SHF4 (`new` has no chip; a `how` pick excludes a shop with none), SHF5, SHF6 (no value or word is a measure), SHF15 (tiles and pack read through one table), SHF21a (a place's own fee, reservation or barrier overrides its kind's side; the table has entered, outside and either; never a name), SHF27, SHF31 (no row holds values of one list under a bundle, no alias belongs to two values or is an activity or a brand word: **the theme and brand word list lives in the test only**), SHF32 (picks round-trip as an ordered plain-JSON list; a facet is read from the table, never stored) |
| `src/lib/__tests__/outing/candidates.test.ts` | SHF8 (Garden with Shops, Books and Second-hand still admits a garden), SHF9, SHF22 (both entered values are neither; a stop's line never says entered or from outside), SHF25 |
| `src/lib/__tests__/outing/chips.test.ts` | SHF7, SHF10 (offered by the contract version of the pack in use, never by the pack's or the area's data), SHF12, SHF20 (the kinds are `KINDS` plus the additions), SHF24 (a group chip holds no state; on when all its kinds are), SHF26, SHF35 (two packs with opposite counts give the same order and the same visibility), SHF36 (every label and synonym against `chips.test.ts`'s banned list, so "New" is not a chip) |
| `src/lib/__tests__/outing/words.test.ts` | SHF11 (one line in OJ22's form, naming at most the facet of the pick made last, never what a drop would find), SHF13 (sentence words against `words.test.ts`'s and `journeyWords.test.ts`'s lists: "used", never "second-hand"), SHF34, SHF36 (no digit, share or count in any label, line, hint, `testID` or accessibility string) |
| `src/lib/__tests__/outing/storesPack.test.ts` | SHF16, SHF17 (no host beyond the pack's reads; a read is by tile or range, never keyed by kind, facet or value; a perimeter comes from the places pack), SHF18 (chains, QC13, QC41), SHF5 (an old pack reads) |
| `src/lib/__tests__/explore/` (the kinds' test file; confirm at build) | SHF33 |
| `scripts/e2e/journeys/outing.js` (and `journey.js` where it taps a chip) | SHF14 (two rows at most, 320 px, nothing clipped), SHF23 (a shop pick's lists appear only when Shops is among the kinds, and a pick made there is kept if Shops is picked again), SHF34 (what the page says), SHF14a's chosen form |
| Recorded reasons in `UNTESTED` (`scripts/features.js`) | SHF2 (the lists shown to the owner: a decision, kept in `handoff.md`), SHF14a (a decision from mocks), SHF19 and SHF20a (a decision recorded kind by kind, SHF3's table holds each reason), SHF28-SHF30 (the data repository's tests; stage 3 is deferred if not built), SHF31's finding criterion (a usability check run once on the built page with someone who was not told the answer: recorded in the spec's record, never a unit test) |

Also: the existing `chips`, `wants`, `service`, `journeys` and `audit` tests that name the three shop rows are rewritten with their
criteria, never edited to pass; the `thrifting` references in `leanings.ts` and its tests go with SHF27.

## The testing's size (decision 0223)

Stage 1 is **flow**: one screen's chips regroup, and what the page reads back (picks, the pack) changes. Journeys, found by grep
(`grep -ln "outing-want-" scripts/e2e/journeys`): `outing` and `journey` (the feature's own; `startfar` does not tap a chip, so it
is not called for unless the grep says so). Their minutes are not in 0223's table; they are measured when the first runs, alone,
before it joins a batch. `npm test` runs at every size. Stage 2 adds the one journey check for the group chips; Stage 3 none.

## Cost (`.claude/rules/performance.md`)

- **Per tap:** matching is O(candidates × picks); a dense read holds about 16k features and about 5k places, so a pick regroups
  thousands of candidates, not millions. No per-frame work and no per-fix work.
- **The real cost is routing, and facets raise it indirectly.** On Providence's real streets a route costs 40 to 80 ms and a failed
  one most; a town's chapter asks for 15 to 17 routes (0.6 to 1.0 s) and a journey plans up to eight towns for four cards on the
  page's own thread (`docs/DEFERRED.md`, "Planning a journey on real streets"; outing-journey audits 61, 62). More kinds mean
  more candidates per town. A criterion's test must not add a route per candidate; the plan keeps `planChapter`'s bound and
  measures before widening it. Unmeasured on a phone ("device only").
- **Reads:** the pack's byte-range reads are unchanged; a new contract may add properties to each feature (a few bytes), no new host.

## Mock-up (decisions 0252, 0259): owed, not drawn

The composer is a regrouped control set and a possible new flow, so it is a "big look": it needs an approved drawing before any
test or code. It cannot be drawn honestly yet, because SHF14a asks for three shapes at the lists' real sizes: the page as it is
with the dependent chips appearing in place; one "Refine" sheet with what is applied left on the page as removable chips; and two
stages. The drawing is made after Stage 0, from the lists, on a private Artifact page with today's screen beside the shapes, at
390 and 320 px, the recommended first, kept in `docs/mockups/shop-facets/`. **It is drawn without counts** (SHF35, SHF36): the
lists in their fixed order, folded by group, no number on any entry, no "Apply (n)". The spec has no `## Mock-up` section yet
because `shop-facets` is on `scripts/mockup.js`'s `LEGACY_SPECS`, which means the check does not enforce 0252 and 0259 here; the
plan does, by hand (the steward's S13):

- **No Stage 1 or Stage 2 test or code that changes a screen precedes the `Approved:` line.** Non-screen work (the tables, the
  pack reader) may start once Stage 0's lists are approved.
- **The drawing covers the Stage 2 end state** and, if Stage 1 ships alone, **the intermediate screen** (the shop lists beside
  the five unchanged attraction chips, SHF23 not yet live) as a separate drawing, since that hybrid is a screen no one has drawn.
- **When the owner approves, the `## Mock-up` section is added** with its `Drawing:` and `Approved:` lines and `shop-facets` leaves
  `LEGACY_SPECS` in the same commit, so the check holds the slice from then on.

## For every screen action: goal, control, matrix row, adjacent apps

One screen changes: the outing page's chip area. Rows are the matrix of `docs/research/ui-references.md`, section 2.

| Goal | How often, where | Control | Matrix row | Adjacent apps |
|---|---|---|---|---|
| Say what kind of stop I want, several | Each outing, on the page that proposes as it opens (SHF26) | A chip per value of a list, tapped on or off; the journeys change as it is tapped | 14 (a toggle, effective at once) by analogy; no row names multi-select chips (flag for the `ux-reviewer`) | Apple Maps (one chip at a time, the counter-example), Google Maps (chips beside a rating filter, the counter-example), Etsy (independent lists that narrow across), Baymard's filter guidance |
| Narrow to used books, or to a place I can enter | Some outings | Picks across lists narrow; "To go into" and "From outside" are two chips of one list (SHF22) | 13 (two to five related views, by analogy) | Etsy; Komoot asks the sport first (steps) |
| See what is applied and drop one | Each outing | Applied picks stay in view as chips; an empty result says so in OJ22's one line and names at most the facet of the pick made last, never what a drop would find (SHF11, SHF14a) | 10 (undo by the visible state), by analogy | Baymard: the applied ones left visible outside the sheet |
| Find a value by typing | Occasional | The search over values' words and synonyms (QC2) | 17 (short text) | Google Maps search |

## Against precedent (decision 0193)

Where the plan departs from every app in the spec's "How adjacent apps do it", and why: no count beside a value (Etsy shows one;
Never "Tallies", SHF6); no rating or "open now" ranking beside the chips (Google Maps; Never "Ratings", "Popularity"; hours, if
built, are a statement about a place, SHF29); no curated "must-see" or efficiency ordering (Roadtrippers' Autopilot and route
ordering; "the interesting way, not the fastest", 0020); no theme preset shipped (the owner, Nov 28). None of these departures is
for taste; each cites its Never line.

## Where the owner will look first, and the quieter defaults

First: the chip area of the outing page's sheet, where the eight chips are today. Defaults that make a control quieter, named as
questions for the owner: the shop lists (`what`, `how`) appear only when Shops is among the kinds picked, or none is (SHF23), so
a person who has picked only Green never sees them; and the groups' kinds are folded under their group (SHF24). Not a quiet
default, stated so the owner can overrule it: "To go into" and "From outside" sit with the kinds from the start (SHF22), not
behind a tap.

## Deferred, and why

- **Opening hours' use on the page** (SHF29) and the parser (a library: the owner's): after Stage 2, and only once the owner has
  approved the amendments to QC18, QC20, QC34, OJ27 and the banned lists; without that, hours stay deferred.
- **Galleries and museums in the places pack** (SHF30): the data repository's slice.
- **Saved presets**: another slice (the owner, Nov 28); only SHF32's plain picks are held for it.
- **Town fixtures** (0225, `specs/town-fixtures/`): stays deferred, as the owner left it.
- **The "candidate facets"** of the hand-off (admission, indoors or outdoors, step-free access): not decided; none is in a criterion.

Native: nothing here has run on a phone, and no new native path is planned; the pack is read as today.

## Open for the owner (with a recommendation)

1. **Start Stage 0**: start "Manual places build" (OpenStreetMap only) or confirm a run already reported `osmKindCounts`. Recommended: yes, now; everything else waits on it.
2. **Staging**: shop facets first, then every stop, then hours; no screen change before its drawing is approved. Recommended as drawn.
3. **The composer's form** (SHF14a): after the lists, from drawings made without counts. No recommendation until the sizes are known.
4. **Clothes, shoes and jewellery sold new**: in scope or errands? Recommended: in scope (SHF3, scope by what a place is, never how many); a long list is folded, not cut.
5. **Hours** (S9): is dropping "leave out the places stated closed" acceptable (hours never remove a stop)? Recommended: yes. Do you approve the amendments to QC18, QC20, QC34, OJ27 and the banned lists for one line, and the parser as a dependency? Without approval Stage 3 is not built.
6. **The arguable kinds' side** (S6): should a park, church, cemetery, pier or ruin whose source is silent pass either side of "entered"? Recommended: yes. And the full entered table, kind by kind, after the count.
7. **A ceiling on the chips offered** (S14d): recommended none (a ceiling is a chooser), the groups folded and the search reaching every value.
8. **Do the leanings stay the one named bundle** (S7)? Recommended: yes.
9. **Typing "thrifting"** finds nothing under SHF12's plain-word synonyms (S8): accept, or add it as a synonym of Second-hand alone.
10. **Contract versions**: one for Stages 1 and 2 together, or one each. Recommended: one each, so the app can ship Stage 1 alone.
11. **A threshold on the count** (S2): none is built; if the owner wants a minimum for a value to be offered, it is theirs to set.

## The steward's findings (S1-S14, on commit `fe1360af`), triaged

Claims about the code and the banned-word tests were checked first: S3 (both banned lists include "new", "open", "hours", "late",
"first", "second", "left", "more", "few", and the sentence lists a digit; `\bsecond\b` matches across the hyphen), S5 (`matches` is
an AND over every dimension of a want; a candidate without a dimension fails it) and S11 (OJ14 says a chip whose data does not
cover the towns is still shown) are as stated; S13 (`shop-facets` is on `LEGACY_SPECS`) is as stated. S14(a) is partly wrong:
`fresh()` clears journey state (salts, swaps, undo) and never the picks. The draft `what` list counts 51 values (the steward said
about 70); the kinds are well over fifty.

| # | Finding | Triage | Where ("Open n" is this plan's list above; the spec's own Open list numbers differently) |
|---|---|---|---|
| S1 | A count must not choose what is visible first | **Accepted.** One fixed order that says nothing (alphabetical within groups, groups alphabetical by label); every value one fixed route away (fold or search); a test with two packs of opposite counts; the drawings made without counts | SHF14 reworded, SHF35 new; plan "Mock-up", `chips.ts` row |
| S2 | The count decides existence only, never magnitude; no minimum | **Accepted.** A threshold is the owner's decision, not built | SHF2, SHF3, SHF20a; plan "The blocker"; Open 11 |
| S3 | Banned words: "New", "second-hand", "drop first", "Open 10 to 5", "curated" | **Accepted, with a correction:** the steward's suggested "Sold new" still contains "new", which `chips.test.ts` bans, so `new` is a value with no chip. Labels stated ("Second-hand", "Vintage", "Antique", "Handmade"); the sentence word is "used"; "curated" is gone from SHF4; the hours lines are an amendment for the owner | SHF4, SHF13, SHF36, SHF29; tests |
| S4 | "Drop X first" ranks picks and blames | **Accepted.** One line in OJ22's form naming at most the facet of the pick made last, by the order tapped, never what a drop would find; SHF11 amends OJ22 and says so | SHF11, SHF25, SHF32 (an ordered list), SHF34 |
| S5 | Across facets as an AND drops gardens; SHF23 against SHF25 | **Accepted** (verified). `what` and `how` narrow only shops; a garden stays; a shop with no `how` is excluded by a `how` pick; SHF25 no longer says "for every stop" | SHF8, SHF23, SHF25; `candidates.ts` row; tests |
| S6 | Both entered chips undefined; the side from the kind where the source is silent | **Accepted.** Both on is neither; no line ever says "entered" or "from outside"; the side is only a filter. The arguable kinds passing either side is the recommendation, put to the owner | SHF21a, SHF22; Open 6 |
| S7 | Group chip against "plain picks" and "no bundle under a name" | **Accepted.** Picks hold kinds only; a group chip is a view with no state; the leanings are the one named exception (OJ17, OJ18), put to the owner | SHF24, SHF27, SHF31, SHF32; Open 8 |
| S8 | A "thrifting" synonym is a theme and narrows quietly; "goodwill" is a brand | **Accepted** (verified: the old chip matched three values). Synonyms are plain words of exactly one value, no activity or brand word; the theme and brand list lives in the test only | SHF12, SHF31; Open 9 |
| S9 | Hours as an invisible narrowing and derived data | **Accepted.** Hours never remove a stop; shown in the source's words or not at all; amendments to QC18, QC20, QC34, OJ27 and the banned lists named and the owner's to approve first; the parser meets the library rule and `check:vision`. The `opening_hours` seasons and holidays claim is the steward's, consistent with the format, not checked in this repository | SHF29; plan Stage 3; Open 5 |
| S10 | Measurements reaching copy, accessibility strings, an "Apply (n)" | **Accepted** | SHF2, SHF36; plan "Mock-up" |
| S11 | "A pack can hold" read as "has" | **Accepted** (verified against OJ14): decided by the contract version, never the data | SHF10 |
| S12 | A request that reveals a pick; a perimeter from another host | **Accepted.** Reads by tile or range only, never keyed by kind, facet or value; a perimeter from the places pack; no host added | SHF17 |
| S13 | Unapproved screens shipped by staging; `LEGACY_SPECS` does not enforce | **Accepted** (verified). No screen change before `Approved:`; the drawing covers the Stage 2 end state and Stage 1's intermediate screen if it ships alone; the slug leaves `LEGACY_SPECS` with the approved drawing; non-screen work may start after the lists are approved. I did not add a `## Mock-up` section now: an unapproved drawing would fail `mockup.js` | plan "Stages", "Mock-up" |
| S14a | Hidden picks and `fresh()` | **Accepted in part:** hidden picks narrow nothing while hidden and are kept (SHF23). **Rejected in part:** `fresh()` does not clear picks (checked in `useJourney.ts`); SHF32 says so | SHF23, SHF32 |
| S14b | "A place simply known" is a soft edge | **Accepted:** a kind is a source's own type only | SHF20a, SHF30 |
| S14c | SHF31's finding criterion is a usability trial | **Accepted:** a recorded check, not a unit test | SHF31; plan "Tests" |
| S14d | About two hundred chips against "raise what you notice" | **Accepted as a question**, not a criterion: no ceiling recommended, the groups folded, the mock shows the folded form | SHF14, SHF35; Open 7 |
