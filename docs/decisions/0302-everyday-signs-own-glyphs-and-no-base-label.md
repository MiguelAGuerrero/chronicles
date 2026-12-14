# 0302. Everyday places: every kind wears a glyph of its own, and on the web the base map's label beside a sign is hidden

Date: 2026-12-14 · Status: accepted, built in everyday-places · Area: explore, map layers, what I'm into · Amends: [0294](0294-everyday-places-a-layer-of-kinds-you-pick.md) ("The look as drawn", for the glyphs; "A sign, never a find", for the base map's own labels) · From: the owner's answers in person at G34's plan review, 2026-12-14 (`specs/everyday-places/spec.md`, Decisions)

## Context
G34's plan review (the steward, Dec 14) found that four of the drawing's glyphs repeat a kind of find's on the same page of What
I'm into: the hourglass of Antiques and Bakeries is Time capsules', the beer of Pubs and bars is Taverns', the notes of Records and
music are Concert halls', the flower of Florists is Small memorials'. A sign wearing a find's glyph blurs the line 0294 draws. It also
asked (its Silent 1) whether the base map's own named label for a picked kind should stay beside the sign, which would undo "no name"
wherever the style labels a shop.

## Decision
The owner's answers, verbatim:
- **The glyphs:** "Own icons for all (Recommended)". Every everyday kind wears an Ionicons glyph that no kind of find uses, and no
  two everyday kinds share one, the drawn kinds included. The rest of the drawing stands.
- **The base map's labels:** "Hide them on web (Recommended)". While Everyday places is on, the web map hides the base style's own
  name label of a place of a picked kind; the other labels stay. A phone's map cannot read the style, so it keeps them, filed for a
  device.
- **Which kinds:** "Every kind, as decided (Recommended)" (0294 stands).
- **A way from the Explore tab to What I'm into:** "Later, as its own item (Recommended)": not built in G34; an inbox entry.

At the diff review (2026-12-14, in person), verbatim:
- **The glyphs the ux-reviewer flagged** (look-alike pairs, and glyphs that read as an action or as something else): "Show me a
  sheet first (Recommended)". Every sign is drawn at map size, named, with a replacement beside each flagged glyph, and none is
  swapped before the owner picks.
- **The picks from the sheet (the look pause):** "Take all seven (Recommended)" (Antiques archive, Second-hand and thrift repeat,
  Art and crafts shapes, Pubs and bars pint, Photo and cameras film, Stationery attach, Chemists bandage); "Pizza, egg, bag-handle
  (Recommended)"; "Drawer (Recommended)" for Home and furniture; for Pets, Florists and Garden centres "let's look into pulling in
  our own icons", then "Ship now, icons as own item (Recommended)": the fish, the heart and the scissors stay for now, and own
  icons (Material Community Icons or drawn) are an item of their own.
- **The kind holding `shop=art` and `shop=craft`:** "Rename it "Art and crafts" (Recommended)", over the drawing's "Art supplies".

## Consequences
- `src/lib/presence/everydayKinds.ts` holds each kind's glyph; a test holds them apart from every kind of find's and from each other,
  and `everyday-places audit 5` from the map screens' buttons and from the look-alike pairs, the owner's kept ones named.
- The web map joins a filter to each of the base style's `poi` symbol layers while the layer is on, and restores it when off; QC24's
  hiding of every shop label on an outing is unchanged.
