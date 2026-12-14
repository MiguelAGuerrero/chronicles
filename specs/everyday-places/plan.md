# Plan: Everyday places, quiet unnamed signs of the kinds you pick (EP1-EP10, G34)

Dec 14, 2026. Built under `/tend inbox G34 yes` (`slice everyday-places --from=G34`). The base: `node scripts/tend.js base explore map`
reads "lands on a rough base: explore (a change since its sweep added a screen or a control (a661e3e, 323bcea, db7c6ba, e51f4e9,
d14f6fa))" and "lands on a rough base: map (a change since its sweep added a screen or a control (b9fc26b))": resets by new controls,
no open medium or high named. The slice builds only its own criteria.

## Files to touch (fifteen source files, one new, and `scripts/features.js`; after the steward's review)

| File | Layer | What |
|---|---|---|
| `src/lib/presence/everydayKinds.ts` (new) | core | The vocabulary, in presence (PS7: no module outside presence spells a source's class): `EVERYDAY_KINDS`, each `{ id, label, section: 'food' \| 'shops', icon, rules }`, the rules OpenMapTiles `poi` `class`/`subclass` pairs; `everydayKindOf(cls, sub)` (EP2, EP4: by kind alone, the name never read); `parsePicked(raw)` / `pickedToMeta` (unknown ids dropped); `everydaySigns(features, picked)` → `{ id, at, kind, icon }[]` with no name, one per place (EP3, EP7); `nearestSigns(signs, centre, max)` (the phone's forty); `everydayLine(picked)` (EP1, EP6); `EVERYDAY_HEADING`, `EVERYDAY_LINE`, `EVERYDAY_MIN_ZOOM = 14`. Presence's classes, weights, `PRESENCE_CODE` and curation never read it (EP5). |
| `src/lib/meta.ts` | core | `everyday_kinds: { owner: 'explore', codec: json<string[]>(isStrings) }` |
| `src/lib/backup/core.ts` | core | `everyday_kinds: 'backup'` (a choice, as `explore_hidden`) |
| `src/lib/explore/settings.ts` | shell | `ExploreSettings.everyday: ReadonlySet<string>` read and saved with the rest; `DEFAULT_SETTINGS.everyday` empty, so every open map hears a change at once through `onSettings` (EP2) |
| `src/lib/explore/intoPage.ts` | core | `intoChildren(sections, complexes, everyday)`: after Complexes, a pinned heading "Everyday places" (`id: 'everyday'`), its muted `line`, a `subhead` per section ("Food and drink", "Shops") and an `everyday` child per kind `{ id, label, icon, on }` (EP2) |
| `src/components/IntoPage.tsx` | view | draws the `subhead` and `everyday` children (a `SwitchRow` with the kind's glyph, `testID="everyday-kind-<id>"`), a tap saving `{ ...settings, everyday }` through `saveSettings` (EP2, EP9) |
| `src/lib/layers/registry.ts` | core | `{ id: 'everyday', name: 'Everyday places', icon: 'cafe-outline', defaultOn: true, legend: [] }`, last, as drawn (EP1) |
| `src/components/map/types.ts` | core (view folder) | `WalkMapProps.everyday?: readonly string[] \| null`: the picked kinds to draw, `null` or absent for none (EP8) |
| `src/components/map/WalkMap.web.tsx` | view | with `everyday` set: on load and on each `moveend` at zoom 14 or more, `querySourceFeatures(BASE_VECTOR_SOURCE, { sourceLayer: 'poi' })` → `everydaySigns` → a GeoJSON source `everyday`, drawn by one symbol layer placed under `waiting-dots` (the "?" marks are DOM markers, above every GL layer): `icon-image` per glyph, each image drawn once on a canvas (a 22 px white disc, a 1 px `theme.edge` ring, the Ionicons glyph at 13 px in `theme.muted`, at the device's pixel ratio), `icon-allow-overlap: false`, `icon-ignore-placement: true`, `minzoom: 14`, no `text-field`. `data-everyday` on the map's box holds the drawn kinds (no names) for the journey. Off: the source emptied (EP3, EP7, EP8) |
| `src/components/map/WalkMap.native.tsx` | view | with `everyday` set: on each region change at zoom 14 or more, `queryRef.current.querySourceFeatures({ sourceLayer: 'poi' })` (the existing `omt-query` source of the same tiles) → `everydaySigns` → `nearestSigns(…, 40)` → a `Marker` per sign (the same disc and glyph as a View and `Icon`), mounted before the "?" marks so they stand under them; `pointerEvents="none"` (EP5, EP10; unverified on a device) |
| `src/components/walk/useReady.tsx` | view | `mapProps.everyday = layers.on.everyday ? [...settings.everyday] : null`; the Layers notes gain `everyday: everydayLine(settings.everyday)` (EP1, EP8) |
| `src/app/walk.tsx` | view | the walk's map: the same prop from its own `settings` and `layers`; its Layers notes the same (EP1, EP8) |
| `src/app/(tabs)/explore.tsx` | view | reads the explore settings (`loadSettings`, `onSettings`, as `useAtlas` does), passes the prop and the note (EP1, EP8) |
| `src/lib/explore/explore.ts` | core | `intoRowShown({ places, sights, everyday })`: the row shows with any of the three on (EP1, steward 4) |
| `src/components/StartSettings.tsx` | view | passes `everyday: layers.on.everyday` to `intoRowShown` (EP1) |
| `scripts/features.js` | | the spec under `explore`, `IN_PROGRESS`; the new journey under `explore` |

`npm run book:files -- HEAD --max-src 16` before each commit: the orchestrator's ruling at the plan pause (Dec 14) set the cap at the
fifteen source files above and `scripts/features.js`, no file beyond them; any further file is a stop. The thinner shapes the
plan considered and refused, each a bend to a count (the steward agreed): the prop outside `WalkMapProps`; the kinds kept as layer
switches in `map_layers`; the section drawn by `IntoPage.tsx` alone, outside `intoPin`. No dependency, no host, no migration, no
derivation code; nothing `PRESENCE_CODE`, `ATLAS_CODE`, Storefronts or `isMarkable` read moves.

Also in the web map: the base style's `poi` symbol layers (`poiLabelLayers`) get a filter that leaves out a picked kind's places
while the layer is on (`everydayLabelFilter(picked)` from the core, joined to each layer's own filter, restored when off; the
owner's "Hide them on web", EP3). `data-label-filter` on the map's box names the layers filtered, for the journey. The phone cannot
read the style: filed `[phone]`.

## Data

One setting, `everyday_kinds` (a JSON list of kind ids), in meta, backed up. No truth, no cache, no migration, no IndexedDB version:
the signs are read from the map's loaded tiles each time the map settles and never stored. Presence, the atlas and the landing read
nothing new.

## Tests per criterion

The explore feature's folder: `src/lib/__tests__/explore/everyday.test.ts` (new); a new journey `scripts/e2e/journeys/everyday.js`
under `explore` in `scripts/features.js`. The journey uses the start's café (Coffee Exchange, `harness.js`) and adds one antiques
shop and one chain café beside it (`features.push`, as `atlas` does, so `harness.js` is not touched).

| Id | Unit (`everyday.test.ts`) | Journey (`everyday`) |
|---|---|---|
| EP1 | `EP1: the line names kinds in the page's order, whatever the map shows`; `EP1: every map whose Layers line names What I'm into has a way to it` (the Explore tab's line never names the page); `EP1: picking the first kind turns Everyday places on` (`firstPick`); `EP1: with Places and Sights off and Everyday places on, the walk's settings show What I'm into` (`intoRowShown`); `EP1: Everyday places is in the registry, last, on at first, with a cup`; `EP1: the line names up to three kinds, then "and others", and says to pick one with none; no digit` | `EP1: Navigate's Layers lists Everyday places last, on, its line naming Cafés and Antiques`; the same on the walk and on the Explore tab; `EP1: with no kind picked, the line says to pick them in What I’m into` |
| EP2 | `EP2: no everyday glyph is a kind of place worth the stop's, and no two everyday kinds share one`; `EP2: every kind is food or shops, with a label and a glyph the font has, no id twice`; `EP2: the drawing's sixteen are there in its words`; `EP2: the section follows Complexes: a pinned heading, its line, Food and drink, then Shops, every row off at first`; `EP2: picked kinds are read back, an unknown id dropped` | `EP2: the page ends with Everyday places, its line, Food and drink and Shops, every kind off`; `EP2: a switch saves as it changes and the map hears it` (the sign appears with the page closed, without a reload) |
| EP3 | `EP3: a sign carries its kind and glyph and no name`; `EP3: the label filter hides a picked kind's base labels and keeps the rest` (evaluated with the style spec's `featureFilter`) | `EP3: the café and the antiques shop show as their signs, under the "?" layer` (`__renderedIn` holds `everyday:cafes` and `everyday:antiques`; the layer stands under `waiting-dots`); `EP3: the sign's look: no name drawn, never the accent` (the layer's paint and layout, read in the page); `EP3: on the web the base map's label layer is filtered while the layer is on, and not when off` (`data-label-filter`, a `poi` label layer the journey adds to the served style) |
| EP4 | `EP4: a chain's café is a café, whatever its name or brand`; `EP4: overlapping signs are thinned by key, never by rank or name` (the order and the sort key read no `rank` or name) | `EP4: the chain café shows as a café sign` |
| EP5 | `EP5: no sign is markable: presence and curation unchanged` (`isMarkFor` over every kind's classes is as before; `PRESENCE_CODE` is `p12`; `ATLAS_CODE` unchanged); `EP5: presence, curation and the atlas never import the everyday table`; `EP5: a sign never alerts, never bends a route, never changes once passed` (only the two maps and the page's core read `everydayKinds`; the pocket alert, the route leanings, the recorder and the replay never import it; the sign's paint reads no state) | `EP5: a tap on a sign opens nothing`; `EP5: after the walker passes a sign it looks the same` |
| EP6 | `EP6: no word of the layer or the section counts` (every string of `everydayKinds.ts` and the line for 0-40 kinds: no digit, no number word) | `EP6: no digit in the Layers line or the section` |
| EP7 | `EP7: signs come only from poi points of a picked kind, one per place` (an unpicked kind, a line, a duplicate across two tiles) | `EP7: no request leaves for a host the map did not already use` (`h.nothingLeaves`, and no new tile URL after the signs draw) |
| EP8 | `EP8: the maps with a Layers panel pass the kinds; no other WalkMap does` (reads the source: the three hosts pass `everyday=`, no other `<WalkMap` host does) | `EP8: the layer off takes the signs away; on again they return`; `EP8: every kind off takes them away`; `EP8: on the walk and on the Explore tab the signs show` |
| EP9 | `EP9: the longest label fits a 320 px row` (`intoMeasures` at 320 and the label's width at 15 px, as `intoHeadingH` measures) | `EP9: at 320 px no row of the section wraps, the heading and its line whole` (each row 48 px or less, `scrollWidth <= clientWidth`) |
| EP10 | `device: the native map's signs` in `UNTESTED`, and a `docs/NATIVE_UNVERIFIED.md` item | none (web build) |

## The testing's size

Build (`docs/TESTING.md`, "Size the testing to the change"): a new journey `everyday` (about 4 minutes), and the journeys whose checks
read what this changes: `into` (the page's last heading and its pinning; about 3 minutes), `layers` (the panel's rows; about 3
minutes), and `launch` (the smoke). `grep` for what is renamed or removed: nothing is.

## Deferred

- The tap's card ("A café", the distance, Walk here, Open in Maps): the next slice, as the entry says.
- A way from the Explore tab to What I'm into: the owner's "Later, as its own item (Recommended)", an inbox entry.
- Hiding the base map's labels of a picked kind on a phone: filed `[phone]`.

## Native paths that will not run on a device

`WalkMap.native.tsx`: the `poi` query on `omt-query` at zoom 14, the forty `Marker`s, their order under the "?" marks and their
`pointerEvents`. One `docs/NATIVE_UNVERIFIED.md` item, `device:` in `UNTESTED` for EP10.

## Cost (`.claude/rules/performance.md`)

- Read: `querySourceFeatures` on the tiles already loaded, once per settle (never per frame or per fix), at zoom 14 or more only; n is
  the `poi` points of the loaded tiles (a dense downtown: a few thousand), one pass, a Map by key: O(n).
- Draw: on the web one GeoJSON source and one symbol layer, the map's own collision thinning them; each glyph's image drawn once. On a
  phone at most forty `Marker`s.
- State: the signs never reach React state on the web (`setData` through the one gate, RC4); on a phone the forty are state, set only
  when the set changes (a key of ids).
- Harness: `scripts/perf-explore.js` reads Explore's renders; the signs add no state to the screens. Run before the first code commit
  and at step 9.

## The screens, one line per action

| Goal | How often, where | Control | Matrix row (`ui-references.md` §2) | Adjacent apps |
|---|---|---|---|---|
| Pick a kind I care about | rarely, at home, settings | a switch row per kind, with its glyph, under two plain headings | "Turn one option on or off: a switch" | OsmAnd's POI overlay list of categories (checkboxes) |
| Turn the signs off and on | now and then, on a walk | the Layers row's switch | "Turn one option on or off: a switch" | OsmAnd's Configure map toggles |
| See there is a café over there | every walk, a glance | the sign on the map (no control) | none: a map mark, no control | OsmAnd's unnamed POI icons |

**Against precedent:** quieter than OsmAnd's orange circles (Always "Restraint"; the "?" marks stay the map's first voice); unlike
Google's, no ranking, no rating, no search.

**Where the owner will look first:** for the kinds, What I'm into (where the other kinds are), and they will find "Everyday places" at
its end, under its muted line; for the switch, the map's Layers button, its last row. **Defaults that make a control quieter**, each
named so the owner can overrule it: the signs are muted ink, not each kind's colour (the drawing's, the owner's pick over "signs in
each kind's colour"); smaller than a "?"; none below zoom 14; no name; the section is the page's last.

## The steward's review (Dec 14) and the rulings

The steward: aligned, no breach, seven drifts, one tone. Accepted 7, deferred 0, rejected 0; three to the owner, answered.

- steward 1 (EP5 gaps): accepted, its sentence in EP5 with its test.
- steward 2 (glyphs that repeat a kind of find's): accepted; the owner, "Own icons for all (Recommended)": every everyday kind a glyph
  no kind of find uses and no two alike, the drawn kinds included (decision 0302); the What I'm into section and a map of signs
  pictured at the diff for the owner.
- steward 3 (the Explore tab's line): accepted in part: the spec's line 107 corrected, EP1's line true wherever it shows; the way in
  from the Explore tab is the owner's "Later, as its own item (Recommended)", filed in the inbox.
- steward 4 (`intoRowShown`): accepted inside the slice, `places || sights || everyday` (`explore.ts`, `StartSettings.tsx`).
- steward 5, 6, 7: accepted as criteria lines with their tests (thinned by key; the page's order; the first pick turns the layer
  on, the row last as drawn).
- steward 8 (tone of the section's line): no change; the words are the drawing's.
- Silent 1: the owner, "Hide them on web (Recommended)": EP3, on the web; the phone filed `[phone]`.
- Silent 2: the owner, "Every kind, as decided (Recommended)": no change.
- Silent 5 (legibility on real tiles): pictured on real tiles at the diff if they can be served; otherwise in EP10's native item.
- Judgment calls 1-5: the file count (the orchestrator: fifteen and `scripts/features.js`); Bakeries `pizza-outline`; "Art supplies"
  kept; zoom 14 and forty kept; What I'm into's row inside the slice.
- The steward's expectation line, drafted (`npm run expectations -- draft explore`, Serves: Earn), for the owner.

The plan's original judgment calls, kept for the record:

1. The file count (above).
2. The drawing gives Bakeries the same hourglass as Antiques (`hourglass-outline`, both rows): built as drawn, or a glyph of its own
   for Bakeries (Ionicons has no bread; `pizza-outline` or `nutrition-outline`)? Recommended: as drawn is a duplicate on the map
   (a bakery sign reads as antiques), so a glyph of its own, a small element (0259), named to the owner at the review.
3. "Art supplies" (the drawing's word) for OpenStreetMap's `shop=art` and `shop=craft`: `shop=art` sells art, not supplies.
   Recommended: the drawing's word, both tags under it.
4. The zoom floor of 14 and the phone's forty.
5. What I'm into's row with Places and Sights off (Deferred, above).
