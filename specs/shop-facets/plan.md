# Stop facets: plan (SHF1-SHF34)

Written 2026-11-28, on resuming the slice, for the owner's review before any code or test. Nothing is built. The steward has not
read this yet (`/slice` step 3: it runs on the spec and this plan; findings are triaged below once it has). Spec:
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

The second column is not permission to build early: the first column fixes the data those rules run over, and the owner asked for
the lists to be drawn, not guessed. Unchecked from here, and worth a line from the owner: whether the count has run since Nov 18,
and the data repository's current contract version (the app pins version 3; the hand-off put the data side at 8).

## Stages (each ends shippable; the owner's to reorder)

| Stage | After it you can | Criteria | Needs |
|---|---|---|---|
| 0. The count and the lists | Read the lists and the entered table, and approve or edit them | SHF2, SHF3, SHF20 (its count), SHF21a (the table) | the run above; a table for the owner |
| 1. Shop facets | Ask for Books with Second-hand; Thrifting and Antiques are values, not chips | SHF1, SHF4-SHF13, SHF15-SHF18, SHF31, SHF32, SHF34 | chronicles-data contract version N (`what` redrawn, `how` emitted); the app's pin updated; the composer's form chosen (SHF14a) |
| 2. Every stop | One "kind of place" list for shops, galleries, museums, gardens, monuments; "to go into" or "from outside"; the five attraction chips become groups | SHF19-SHF27, SHF33 | the places pack carrying the kind and the entered signals (`fee`, `reservation`, `barrier`, `access`); SHF30 is the data repository's own slice |
| 3. Hours | A stop says its hours where its source states them | SHF28, SHF29 | the parser (a library: the owner's call, AGENTS.md); coverage from `withHours` |

Stages 1 and 2 may share one contract version if the data repository prefers. Stage 3 can be dropped to `docs/DEFERRED.md` without
touching the rest.

## Files to touch (app side)

`src/lib/outing/` (each starts with `// @layer`; the core knows no kind of place, QC37, and the presence guard reads comments:
words that are kinds of place may not appear outside the presence modules):

| File | Layer | Change |
|---|---|---|
| `facets.ts` (new) | core | the one dimension table: each list (`kind`, `entered`, `what`, `how`), its values as the contract names them, each with its words, its synonyms (each belongs to one value, SHF31), its group and, for kinds, its side of entered and the reason (SHF21a). Shared by the pack reader, the tile fallback (SHF15) and the chips |
| `wants.ts` | core | its three literal rows go; what remains is the search over values' words and synonyms (`matchWants`, QC2) |
| `chips.ts` | core | `CHIPS` built from `facets.ts` and the groups of `categories.ts` (labels from `categoryOf`, never literals, 0239, 0264); `defaultChips` (SHF26); `chipWord` |
| `candidates.ts` | core | picks grouped by list: within a list `matchesAny`, across lists `matches` (SHF8, SHF9, SHF22, SHF25); a candidate holds several kinds (SHF19) |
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
| `src/lib/__tests__/outing/facets.test.ts` (new) | SHF1, SHF3 (every kind in scope has a side and a reason), SHF4, SHF5, SHF6 (no value or word is a measure), SHF15 (tiles and pack read through one table), SHF21a (a place's own fee, reservation or barrier overrides its kind's side; never a name), SHF27, SHF31 (no row holds values of one list under a bundle, no alias belongs to two values, no theme word in the vocabulary or the leanings), SHF32 (picks round-trip as plain JSON) |
| `src/lib/__tests__/outing/candidates.test.ts` | SHF8, SHF9, SHF22, SHF25 |
| `src/lib/__tests__/outing/chips.test.ts` | SHF7, SHF10, SHF12, SHF20 (the kinds are `KINDS` plus the additions), SHF24, SHF26 |
| `src/lib/__tests__/outing/words.test.ts` | SHF11, SHF13, SHF34 |
| `src/lib/__tests__/outing/storesPack.test.ts` | SHF16, SHF17 (no host beyond the pack's reads), SHF18 (chains, QC13, QC41), SHF5 (an old pack reads) |
| `src/lib/__tests__/explore/` (the kinds' test file; confirm at build) | SHF33 |
| `scripts/e2e/journeys/outing.js` (and `journey.js` where it taps a chip) | SHF14 (two rows at most, 320 px, nothing clipped), SHF23 (a shop pick's lists appear only when Shops is among the kinds, and a pick made there is kept if Shops is picked again), SHF34 (what the page says), SHF14a's chosen form |
| Recorded reasons in `UNTESTED` (`scripts/features.js`) | SHF2 (the lists shown to the owner: a decision, kept in `handoff.md`), SHF14a (a decision from mocks), SHF19 and SHF20a (a decision recorded kind by kind, SHF3's table holds each reason), SHF28-SHF30 (the data repository's tests; stage 3 is deferred if not built) |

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
390 and 320 px, the recommended first, kept in `docs/mockups/shop-facets/`. The spec has no `## Mock-up` section yet because
`shop-facets` is on `scripts/mockup.js`'s `LEGACY_SPECS`: when the owner approves the drawing, the section is added with its
`Drawing:` and `Approved:` lines and the slug leaves that list in the same commit.

## For every screen action: goal, control, matrix row, adjacent apps

One screen changes: the outing page's chip area. Rows are the matrix of `docs/research/ui-references.md`, section 2.

| Goal | How often, where | Control | Matrix row | Adjacent apps |
|---|---|---|---|---|
| Say what kind of stop I want, several | Each outing, on the page that proposes as it opens (SHF26) | A chip per value of a list, tapped on or off; the journeys change as it is tapped | 14 (a toggle, effective at once) by analogy; no row names multi-select chips (flag for the `ux-reviewer`) | Apple Maps (one chip at a time, the counter-example), Google Maps (chips beside a rating filter, the counter-example), Etsy (independent lists that narrow across), Baymard's filter guidance |
| Narrow to used books, or to a place I can enter | Some outings | Picks across lists narrow; "To go into" and "From outside" are two chips of one list (SHF22) | 13 (two to five related views, by analogy) | Etsy; Komoot asks the sport first (steps) |
| See what is applied and drop one | Each outing | Applied picks stay in view as chips; the empty line names the pick to drop first (SHF11, SHF14a) | 10 (undo by the visible state), by analogy | Baymard: the applied ones left visible outside the sheet |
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

- **Opening hours' use on the page** (SHF29) and the parser (a library: the owner's): after Stage 2, if coverage warrants.
- **Galleries and museums in the places pack** (SHF30): the data repository's slice.
- **Saved presets**: another slice (the owner, Nov 28); only SHF32's plain picks are held for it.
- **Town fixtures** (0225, `specs/town-fixtures/`): stays deferred, as the owner left it.
- **The "candidate facets"** of the hand-off (admission, indoors or outdoors, step-free access): not decided; none is in a criterion.

Native: nothing here has run on a phone, and no new native path is planned; the pack is read as today.

## Open for the owner (with a recommendation)

1. **Start Stage 0**: start "Manual places build" (OpenStreetMap only) or confirm a run already reported `osmKindCounts`. Recommended: yes, now; everything else waits on it.
2. **Staging**: shop facets first, then every stop, then hours. Recommended as drawn.
3. **The composer's form** (SHF14a): after the lists, from three drawings. No recommendation until the sizes are known.
4. **The arguable kinds and the entered table** (handoff, "What the owner has NOT decided"): from the count, kind by kind.
5. **The hours parser** (a library) when Stage 3 comes.
6. **Contract versions**: one for Stages 1 and 2 together, or one each. Recommended: one each, so the app can ship Stage 1 alone.

## The steward's findings

Not yet run (a fork cannot spawn it). To be triaged here once it has: accepted into a criterion, or rejected with the reason.
