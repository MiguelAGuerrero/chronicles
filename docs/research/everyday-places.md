# Everyday places: investigation (2026-12-12)

From: the owner's /investigate, 2026-12-12: "I would want certain types of shop to be pinned on the map so for example, if
I'm into cafés or antique shops that should just be shown on the map right it shouldn't be necessarily a point of interest
… To promote natural curiosity exploration but if I'm into those things, I wouldn't necessarily need that to be something
to be discovered per se, but available to me … I don't need to know the name of the shop or anything specific about it. I
just need like a little bit of an indication like hey there's a café over there." Queued as G34. Status: queued.

## What the owner saw

No picture came with the ask. The screens it is about, on the web build (the e2e's fake street grid; the real base map's
tiles cannot be loaded from a cloud session, so its own labels are not in the pictures):

| Mark | What it is | Drawn by |
|---|---|---|
| "?" and found pins | places worth the stop (art, history, parks, culture, viewpoints), DOM markers | `src/components/map/WalkMap.web.tsx:1533` (`markMarkers`), from `explore.pins` (`app/walk.tsx`) and `areaMarks` (`app/(tabs)/explore.tsx`) |
| Waiting dots | where a "?" would crowd | `WalkMap.web.tsx` layer `waiting-dots` |
| Storefronts | pockets and strips where there is a lot to walk into, with names | `lib/layers/useStorefrontsLayer.ts`; layers `pockets`, `strips`, `storefront-names` |
| The base map's own POI labels | some shops and cafés by name, ranked by the Positron style, every kind alike; hidden only while an outing is followed (QC24) | the style's `poi` symbol layers; `WalkMap.web.tsx:1709-1714`, `map/types.ts:704-712` |
| The Layers panel | Walkability, Storefronts, Town borders, Where I've been, Places | `lib/layers/registry.ts:58-105`, `components/LayersControl.tsx` |
| What I'm into | the kinds of place worth the stop, their subtypes, Complexes; no food or shop | `components/IntoPage.tsx`, `KINDS` in `lib/explore/explore.ts:86` |

Pictures: `docs/mockups/everyday-places/layers-navigate.png`, `into-page-end.png` (390 px, from the `layers` and `into`
journeys).

## Why it reads wrong

Ranked, most to least:

1. **No layer draws a kind of shop or food, on purpose.** Decision 0044 ("A mark is for an attraction … Food, shops and
   nightlife stay in the place cache only to feed the landing's density") and 0194 ("Shops are presence, not points of
   interest"; the stores layer "never makes a store a mark", QC31 in `specs/quick-circuit/spec.md:200`). The tiles' cafés
   and antique shops reach presence (`presence/presence.ts:231` `cafe` → `eatery`; `:239` `antiques` → `boutique`, and the
   `antiques` class at `:78`) and end as Storefronts density only. Owner's calls, now amended by 0294.
2. **What I'm into has no switch for a shop or food kind** (`KINDS`, `explore/explore.ts:86-118`; saved in `explore_hidden`,
   `explore/settings.ts`), since its kinds are kinds of mark.
3. **The base map's own labels are the only shops on screen, and they are the opposite of the ask**: named, chosen by the
   style's rank rather than the walker's interest, every kind alike, so a café may or may not show at walking zoom.
   Never seen at walking zoom from this session (`tiles.openfreemap.org` is blocked here); never on a phone.
4. **The quiet-sign look the ask needs exists only on paper**: the town fixtures' glyphs in "the map's quiet ink, under the
   marks" (TF11, `specs/town-fixtures/spec.md:69`) are specified, not built (`:161`).

## How adjacent apps do it

From `docs/research/adjacent-apps.md`, "Show the kinds of everyday place you care about on the map, unnamed" (new, Dec 12):

- **OsmAnd**: Configure map → POI overlay picks categories, one or several; their places show "without names" by default;
  a tap opens details. https://docs.osmand.net/docs/user/map/point-layers-on-map. **Verified**. The model.
- **Google Maps**: category buttons by the search bar; "red mini-pins or red dots, where mini-pins show the top results";
  ratings in a pin's details; ads as square pins. https://support.google.com/maps/answer/3092445. **Verified**. A
  counter-example (ratings, "top results"), and a search, not a layer.
- **Apple Maps**: cafés and shops on the base map with their glyph and name, no switch. From memory. **Unverified**.

## Options

| | The change | Answers | Vision risk | Cost |
|---|---|---|---|---|
| A | **Leave it.** The base map's labels stay the only shops on screen. | none | none | none; the ask stays unmet, and a café shows only when the style ranks it in |
| B | **An "Everyday places" layer from the tiles' `poi`**: kinds picked in What I'm into, a quiet glyph each, no name; a tap says kind and distance | 1, 2, 3, 4 | low if never a find, a name or a count | M-L: a kinds table (core), the layer on web and native, the page's section, the switch; no new host, no new data |
| C | B, read from the stores pack instead | 1, 2, 4 | as B, and QC31 reversed | the pack is unpublished and holds no cafés (`outing/stores.ts:18-20`); waits on chronicles-data |
| D | Filter the base style's own `poi` labels to the picked kinds | 1, 3 | names stay on the map (against the ask) | S on web; native cannot read the style (`map/types.ts:703-706`), so web-only and style-bound |
| E | A search button, "Cafés near me", that drops pins until dismissed | 1 | low | S; but a search each time, not "just shown on the map" |

## The owner's calls

Asked in this run (2026-12-12), each with its options:

1. **Which kinds can you pick?** Short list of about eight everyday kinds (recommended) · every shop kind · cafés and
   antiques only. **Answer: "Every shop kind".**
2. **A tap on a sign:** kind and distance, with Walk here or Open in Maps (recommended) · nothing · kind, name and the way
   (TF13). **Answer: "Kind and distance (Recommended)".**
3. **Where:** a switch in Layers and the kinds on What I'm into (recommended) · the Layers panel only. **Answer: "Layers +
   What I'm into (Recommended)".**
4. **Chains:** included (recommended) · left out · a setting, off at first. **Answer: "Yes, include chains
   (Recommended)".**
5. **The mock-up** (https://claude.ai/artifact/J8ZKFWvfWDivrBrNpnjr87, `docs/mockups/everyday-places/`): approve as drawn
   (recommended) · signs in each kind's colour · redraw. **Answer: "Approve as drawn (Recommended)".**

Written: decision 0294 (amends 0044 and 0194 for this layer only).

## The recommendation

**B**, as answered. The `/vision` block, run on it:

- **Restated:** show the kinds of shop I'm into on the map, as a plain indication, no name, not a thing to discover.
- **Verb:** Earn: "Help the walker notice … where there is a lot". It says what is there, not whether it is good. The
  Earn question ("Does it raise what you notice, or only what you are told?") is the risk: it tells, so it stays quiet
  (under the finds, no name, off until a kind is picked) and leaves the noticing to the walk.
- **Rules touched:** Never "Ratings, reviews, stars, 'best of'" (no rating, hours or order); Never "Tallies" and Always
  "Counts are words" (no count of cafés anywhere); Never "Popularity" (no "top", chains neither favoured nor hidden);
  "Restraint in motion, colour and copy" (quiet ink, no accent); 0044 and 0194 (amended by 0294 for this layer only);
  0225's "a stop, never a find" as its pattern; 0115 "kinds filter what you see, never what exists".
- **Verdict:** aligned if reshaped. The reshaping is the owner's own: no name on the map, never a find, off until picked.
- **Precedent:** OsmAnd's POI overlay (verified) is the model; Google Maps' category pins (verified) the counter-example.
- **Criteria the spec carries:** no sign is ever a "?", found, on an area's card, the landing or the atlas; no screen
  counts them in digits or words; no name, rating, hours or order on the map or the card; presence and Storefronts unchanged.

**Size: L**, by files (about eleven source files, two native paths), so queued as its first slice:

- **G34, M: the signs.** 1. Layers gains "Everyday places", beside Storefronts, on at first and remembered as the others
   are; its line names the picked kinds in words, or says to pick them in What I'm into. 2. What I'm into gains a last
   section, "Everyday places", every food and shop kind the tiles' `poi` layer carries, under "Food and drink" and "Shops",
   all off at first, saved as each changes. 3. A place of a picked kind is a small sign, its kind's glyph in quiet ink on a
   white disc, under the "?" marks, never in the accent; no name at any zoom. 4. Chains are signs like any other. 5. Never a
   find: no sign is a "?", is marked found, or reaches an area's card, the landing, the atlas or `isMarkable`; presence,
   Storefronts, `PRESENCE_CODE` and `ATLAS_CODE` unchanged. 6. Nothing counts them, in digits or words (`check:vision`).
   7. Read from the tiles the map already reads (`fetchTileBodies`), for what is on screen only; no new host. 8. Drawn on
   Navigate (ready and walking) and Explore, wherever the panel is. 9. At 320 px no row of the section wraps.
   10. The native map draws the same layer (unverified on a device).
- **Then, S: the tap's card.** A tap on a sign opens a small card, "A café", the distance in words, Walk here within
  walking reach and Open in Maps; no name, hours, rating or count.

## Done when

On the web build, with Cafés and Antiques picked in What I'm into and "Everyday places" on in Layers, Navigate's map over a
street with a café and an antiques shop shows a grey cup sign and a grey antiques sign, with no name, under any "?"; turning
the layer off, or the kinds off, takes them away; nothing about them is counted or listed anywhere. After the second slice,
a tap on the cup says "A café" and how far, in words.

## What the slice will touch

- Core: a new kinds table and classifier beside presence (`src/lib/everyday/` or `presence/`), from the tiles' `poi`
  `class` and `subclass` (`discovery/tilePois.ts:47`); test-first.
- Settings: the picked kinds as a meta key (`lib/meta.ts` `META`), beside `explore_hidden` (`explore/settings.ts`).
- Views: `lib/layers/registry.ts` (the layer), `components/IntoPage.tsx` (the section), `components/map/WalkMap.web.tsx`
  and `WalkMap.native.tsx` (a symbol or circle layer under the marks), `app/walk.tsx`, `components/walk/useReady.tsx`,
  `app/(tabs)/explore.tsx` (the data passed in), a hook beside `useStorefrontsLayer.ts`.
- Journeys: `layers` and `into` gain checks and shots; a sign checked in `marks` to be under the "?".
- Checks first: `npm run check:affected`, `check:vision`, the `layers`, `into` and `marks` journeys.

## Open for the owner

None: every call was answered in this run.

## Engineering unknowns

- Which food and shop `subclass` values OpenMapTiles' `poi` layer actually carries (it keeps a mapped set, not every OSM
  `shop=*`): "every kind" means every kind the tiles carry, measured on the Zurich `test_data.zip` at the build, with the
  glyph table drawn from it. The shop-facets count (`specs/shop-facets/handoff.md`) would widen it later.
- How many signs a dense downtown makes at walking zoom (a busy street can hold dozens of cafés): a declutter like the
  marks', or a zoom floor, measured with `scripts/perf-explore.js`.
- The `poi` layer is z14 in OpenMapTiles; whether it carries these places below z14 decides the zoom the signs start at.
- The native layer: never run on a device (add to `docs/NATIVE_UNVERIFIED.md` at the build).
