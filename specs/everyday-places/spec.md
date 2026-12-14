<!-- Repo first: from the owner's proposal G34 (docs/STATUS.md, "Next evolutions"; filed 2026-12-12 by /investigate from the owner's
     own ask, brief docs/research/everyday-places.md), answered yes in person 2026-12-13 ("G35 then G34 (Recommended)"), built under
     `/tend inbox G34 yes` after G35. Not a tab of the concept doc (https://claude.ai/artifact/6P9aUdZJAdReBi6yFVtwa7). Decision 0294
     amends 0044 and 0194 for this layer only. -->

# Everyday places: the kinds of shop and food you pick, as quiet unnamed signs on the map (EP)

Dec 14, 2026 · the owner

The owner: "if I'm into cafés or antique shops that should just be shown on the map ... it shouldn't be necessarily a point of
interest ... I don't need to know the name of the shop or anything specific about it. I just need like a little bit of an indication
like hey there's a café over there." Today no shop or café is drawn by the app (0044, 0194): they feed the Storefronts density only,
and the base map's own labels name some of them by the style's rank. This slice adds a layer, "Everyday places": in What I'm into a
person picks the kinds of shop and food they care about (all off at first), and each place of a picked kind is drawn as a small sign
of its kind in the map's quiet ink, under the "?" marks, with no name, never a find. The tap's card is the next slice.

## Vision

```
Idea: show the kinds of shop I'm into on the map, as a plain indication, no name, not a thing to discover.
Verb: Earn ("Help the walker notice ... where there is a lot": it says what is there, not whether it is good; the Earn question,
  "Does it raise what you notice, or only what you are told?", is the risk, so it stays quiet: under the finds, no name, off until
  a kind is picked, and the noticing is left to the walk)
Touches: Never "Ratings, reviews, stars, 'best of'" (no rating, hours or order); Never "Tallies" and Always "Counts are words" (no
  count of cafés anywhere); Never "Popularity" (no "top"; chains neither favoured nor hidden); Always "Restraint in motion, colour and
  copy" (quiet ink, no accent); decisions 0044 and 0194 (amended by 0294 for this layer only; QC31 kept); 0225's "a stop, never a
  find" as its pattern; 0115 "kinds filter what you see, never what exists".
Verdict: aligned if reshaped
Shape: the owner's own reshaping: no name on the map, never a find, off until picked
Precedent: OsmAnd's POI overlay picks categories and shows their places without names by default (docs.osmand.net, verified), the
  model; Google Maps' category buttons drop "top results" pins with ratings and ads (support.google.com, verified), the
  counter-example. Departs from OsmAnd in drawing the sign quietly, under the finds.
Criteria: EP1-EP10.
Open: none
```

(The gate is the entry's: G34's `/vision` block, from the owner's `/investigate` and their answers; it was not run again.)

## Decisions

The owner's calls, Dec 12 (`/investigate`, AskUserQuestion; decision 0294), verbatim, and their yes, Dec 13 ("G35 then G34
(Recommended)"):

- **Which kinds:** "Every shop kind" (over the recommended short list of about eight).
- **A tap on a sign:** "Kind and distance (Recommended)": the tap's card is the next slice; this one draws the signs.
- **Where:** "Layers + What I'm into (Recommended)": the switch in Layers, the kinds in What I'm into.
- **Chains:** "Yes, include chains (Recommended)".
- **The look:** "Approve as drawn (Recommended)" (the mock-up below).

The owner's answers at the plan review, Dec 14 (in person, AskUserQuestion, to the steward's questions), verbatim; decision 0302
amends 0294 for the first and third:

- The base map's own name labels beside a sign (the steward's Silent 1): "Hide them on web (Recommended)".
- Which kinds are listed (Silent 2): "Every kind, as decided (Recommended)".
- The drawing's glyphs that repeat a kind of find's (steward 2: Antiques' and Bakeries' hourglass is Time capsules', Pubs and bars'
  beer is Taverns', Records and music's notes are Concert halls', Florists' flower is Small memorials'): "Own icons for all
  (Recommended)": every everyday kind wears a glyph no kind of find uses, and no two everyday kinds share one, the drawn ones
  included.
- A way from the Explore tab to What I'm into (steward 3): "Later, as its own item (Recommended)": filed in the inbox, not built
  here.

The owner's answers at the diff review, Dec 14 (in person, AskUserQuestion, to the auditor's and the ux-reviewer's findings),
verbatim; in decision 0302 too:

- The glyphs the ux-reviewer flagged (look-alikes, and glyphs that read as something else: its findings 2 and 3): "Show me a sheet
  first (Recommended)": every sign drawn at map size, named, with a replacement beside each flagged glyph, before any is swapped.
- The kind holding OpenStreetMap's `shop=art` and `shop=craft`, drawn as "Art supplies" (the auditor's 8): "Rename it "Art and
  crafts" (Recommended)".

The owner's answers at the look pause, Dec 14 (in person, AskUserQuestion, from the sheet of every sign at map size with each
flagged glyph's replacements beside its worst case), verbatim; in decision 0302 too:

- Antiques archive, Second-hand and thrift repeat, Art and crafts shapes, Pubs and bars pint, Photo and cameras film, Stationery
  attach, Chemists bandage: "Take all seven (Recommended)".
- Bakeries, Delis, Department stores: "Pizza, egg, bag-handle (Recommended)": Bakeries keep the pizza, Delis the egg, Department
  stores take the shopping bag.
- Home and furniture: "Drawer (Recommended)" (`file-tray-full`).
- Pets, Florists, Garden centres, which have no fair glyph in Ionicons: "let's look into pulling in our own icons", then "Ship now,
  icons as own item (Recommended)": they ship with the fish, the heart and the scissors; own icons for them and Bakeries are an
  inbox entry.

Chosen as the build's own (named so the owner can overrule them; see the plan):

- **The kinds and their glyphs:** the drawing's sixteen in its words, and the other food and shop kinds the tiles' `poi` layer
  carries under the same two headings ("… and every other kind of shop OpenStreetMap knows, under the same headings", the drawing's
  note), each with an Ionicons outline glyph of its own (the owner's "Own icons for all"); the drawn glyphs kept where no kind of
  find wears them (the cup, the ice cream, the restaurant, the wine glass, the book, the price tag, the shirt, the gift, the glasses,
  the bicycle).
- **The signs start at zoom 14** (the tiles' `poi` layer is whole only at z14; below it the tiles hold a ranked few): a zoomed-out map
  shows none, so a town seen whole is not peppered with signs.
- **Signs make room for each other**: two that would overlap draw one, chosen by place alone (its key), never by the tiles' rank, a
  name or a brand (on a phone the nearest forty to the map's centre). Thinned in core at the settled zoom's half step, a sign's box
  apart, and again at each step (everyday-places audit 1: MapLibre never thins signs that ignore placement, which they must, so
  street names stay).
- **The Layers line** names up to three picked kinds in the page's order ("Cafés and Antiques. Set in What I’m into."); with more,
  the first two and "and others"; with none, "Pick the kinds in Walk settings, What I’m into." (everyday-places audit 4: the page is reached through Walk
  settings). On the Explore tab, which has no way to the page
  yet, the line names the kinds alone, or says "No kinds picked yet." (steward 3).
- **The Layers row is last in the panel**, as drawn (the entry and 0294 say "beside Storefronts"; the drawing, which the owner
  approved, puts it last).
- **Picking the first kind turns the layer on**, as the drawing's legend says ("on as soon as one kind is picked"; steward 7).

## Mock-up

Drawing: https://claude.ai/artifact/J8ZKFWvfWDivrBrNpnjr87 (`docs/mockups/everyday-places/`): Navigate's Layers today and with
Everyday places, the signs on the map with a café tapped (the card is the next slice), What I'm into's end today and with the new
section at 390 px, and the longest row at 320 px.
Approved: with G34, "Approve as drawn (Recommended)" (the owner, 2026-12-12).

## How adjacent apps do it

The job: show the kinds of everyday place you care about on the map, unnamed (`docs/research/adjacent-apps.md`, "Show the kinds of
everyday place you care about on the map, unnamed (Earn)").

- **OsmAnd**: "Menu → Configure map → POI overlay…" picks one or more categories; every place of them is shown on the map; "By
  default, Favorites and points of interest (POI) are displayed without names"; a tap opens the place's context menu. Source:
  https://docs.osmand.net/docs/user/map/point-layers-on-map (read Dec 12). **Verified**. The model.
- **Google Maps**: category buttons by the search bar; "red mini-pins or red dots, where mini-pins show the top results. The square
  pins are ads"; ratings in a pin's details. Source: https://support.google.com/maps/answer/3092445 (read Dec 12). **Verified**. A
  counter-example (ratings, "top results", a search rather than a layer).
- **Apple Maps**: cafés and shops on the base map with their glyph and name, no switch. Source: from memory, unverified.
  **Unverified**.

Against them: the kinds are picked as OsmAnd's are, and drawn without names as OsmAnd's are by default; unlike OsmAnd's orange
circles, the sign is quiet ink on white, under the "?" marks (Always "Restraint"; the finds stay the map's first voice); unlike
Google's, nothing is ranked, rated or searched.

## Where it is found (the finding criterion, decision 0167)

- **The kinds:** What I'm into, its last section, "Everyday places", under its muted line, with "Food and drink" and "Shops" over
  their rows: a switch per kind with its glyph and name, as every other row of the page. Reached as the page is today
  (its row in the walk's settings and on the ready screen, a place's card).
- **The switch:** the map's Layers panel, a row "Everyday places" with a cup glyph, its line under it naming the kinds picked, or
  saying to pick them in What I'm into (on Navigate, where its row is).
- **The way to the page:** What I'm into's row in Navigate's settings shows with Places, Sights or Everyday places on (steward 4).
- **The signs:** on the map around you, a white disc with a grey glyph, smaller than a "?" and under it.

## Every surface, from the code (decision 0167)

The maps with a Layers panel (`grep -rn "<LayersControl" src`) and the other maps (`grep -rn "<WalkMap" src`):

| Surface | Signs | Criterion |
|---|---|---|
| Navigate, ready (`components/walk/useReady.tsx`, `ready.mapProps` in `app/walk.tsx`), its Layers | yes, and the Layers row | EP1, EP8 |
| Navigate, walking (`app/walk.tsx`, the walk's map), its Layers | yes, and the Layers row | EP1, EP8 |
| Navigate's raised Explore sheet (the same two maps) | yes: the sheet draws on the screen's map | EP8 |
| The Explore tab (`app/(tabs)/explore.tsx`), its Layers | yes, and the Layers row | EP1, EP8 |
| Chronicle's Map, a day, a walk's replay, the outing page, a moment's map, the walk planner (`WalkMap` without a Layers panel) | no: no panel, no layer (EP8) | EP8 |
| What I'm into (`components/IntoPage.tsx`, from its row in the walk's settings and on the ready screen, and a place's card; the Explore tab has no way to it, filed for later by the owner's answer) | the section | EP1, EP2, EP9 |
| An area's card, the landing, the atlas, Storefronts, the outing's stores | no: never a find (EP5) | EP5 |

## Criteria

- **EP1. Everyday places in Layers.** The Layers panel of Navigate (ready and walking) and of the Explore tab lists "Everyday
  places", its glyph a cup, last in the panel as drawn, on at first and remembered with the other layers (one setting for every map,
  ML7); picking the first kind turns it on. While it is on, its line under it names the picked kinds in words, in the page's order,
  whatever the map shows ("Cafés and Antiques. Set in What I’m into."), or, with none picked, says to pick them ("Pick the kinds in
  Walk settings, What I’m into."). No number. The line is true wherever it shows: a map whose line names What I'm into has a way to it, so the
  Explore tab's line names the kinds alone ("Cafés and Antiques.") or says "No kinds picked yet.". What I'm into's row in
  Navigate's settings shows while Places, Sights or Everyday places is on.
- **EP2. The kinds in What I'm into.** The page gains a last section, "Everyday places", its muted line "On the map as a small sign,
  never as a place to find. Off until you pick one.", then "Food and drink" and "Shops" over their rows: every food and shop kind
  the tiles' `poi` layer carries (the drawing's sixteen and the rest), each a switch with its glyph, all off at first, each saved as
  it changes (no Save) and heard at once by an open map. No everyday glyph is one a kind of find wears, and no two everyday kinds
  share one (the owner's "Own icons for all").
- **EP3. A quiet sign.** A place of a picked kind is drawn as its kind's glyph in the map's muted ink on a white disc with a grey
  edge, smaller than a "?", under the "?" marks and the waiting dots, never in the accent, with no name at any zoom. On the web the
  base map's own name label of a place of a picked kind is hidden while the layer is on (the owner's "Hide them on web").
- **EP4. Chains are signs.** A chain's café is a café: a place is a sign by its kind alone, whatever its name or brand. Where two
  signs would overlap, the one drawn is chosen by place alone (its key), never by the tiles' rank, a name or a brand.
- **EP5. Never a find.** No sign is a "?", is marked found, or reaches an area's card, the landing, the atlas or `isMarkable`; a tap
  on a sign opens nothing in this slice. No sign starts the pocket alert or a haptic, bends a suggested way or the Sights leaning,
  reaches a walk's record, replay or Chronicle, or changes its look once passed. Presence, Storefronts, `PRESENCE_CODE` and
  `ATLAS_CODE` are unchanged.
- **EP6. Nothing counts them.** No screen counts the signs or the kinds picked, in digits or in words.
- **EP7. Read from the tiles the map already reads.** The signs come from the `poi` layer of the tiles the map itself has loaded
  for what is on screen; no new host, no new fetch, nothing stored.
- **EP8. On the maps with the panel.** Drawn on Navigate's map ready and walking (the raised Explore sheet included) and on the
  Explore tab, while the layer is on and a kind is picked; the layer off, or every kind off, takes them away; no other map draws
  them.
- **EP9. Whole at 320 px.** At 320 px no row of the section wraps, and the heading and its line show whole.
- **EP10. The phone draws the same.** The native map draws the same signs from its own tiles (unverified on a device:
  `docs/NATIVE_UNVERIFIED.md`, with whether the sign reads on the real base map at zoom 14-16; hiding the base map's labels of a
  picked kind is not done on a phone, which cannot read the style: filed `[phone]`).

## Routes and data

No route. One stored setting: the picked kinds, a list of kind ids in meta `everyday_kinds` (backed up with the other settings), read
with What I'm into's settings; an unknown id is dropped. No truth, no cache, no migration, no IndexedDB version. The signs are read
from the map's loaded tiles each time the map settles and never stored.

## Record

Built Dec 14, 2026 under `/tend inbox G34 yes` (branch `tend/inbox-20261214-0327`), web verified by the e2e; native never run on a
phone (`docs/NATIVE_UNVERIFIED.md`, "Everyday places", one item).

- **EP1-EP9:** passed: `src/lib/__tests__/explore/everyday.test.ts` (22 tests) and the `everyday` journey (Navigate ready at 390 and
  320, the Explore tab; a chain's café, a crowd of cafés 10 m apart, an antiques shop on a café's own point, zoom 13.5); each
  criterion's todo came first (`check:test-first everyday-places`: 9 of 9). The `into` journey reads the page's new last section and
  the row Everyday places keeps; the layer tests take the new layer, on at first.
- **EP10:** a device's check (`UNTESTED`, the native item).
- **The plan review (the steward, Dec 14; rulings Dec 14):** accepted 7, deferred 0, rejected 0 (the plan's "The steward's review");
  the owner's four answers of Dec 14 are under "Decisions" above and in decision 0302.
- **Found at the build:** the base style's `poi` label filter must be joined in the syntax the layer's own filter is written in
  (MapLibre reads a tree mixing the old syntax and expressions as old, and fails); the Layers registry asks every layer for a
  legend row, so Everyday places' key is a note; an optional chain in StartSettings' JSX test made the React Compiler skip it (read
  before the JSX).
- **Deferred:** the tap's card (the next slice); a way from the Explore tab to What I'm into (the owner's "Later", an inbox entry);
  hiding the base map's labels of a picked kind on a phone (`[phone]`); the signs on real tiles (Zurich's test data) were not
  pictured: their legibility is in the native item.
