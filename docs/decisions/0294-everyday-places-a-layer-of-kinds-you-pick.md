# 0294. Everyday places: the kinds of shop and food you pick, as quiet signs on the map, never a find

Date: 2026-12-12 · Status: accepted, waits on G34's build · Area: explore, map layers, what I'm into · Amends: [0044](0044-a-mark-is-for-an-attraction.md) ("Food, shops and nightlife stay in the place cache only to feed the landing's density") and [0194](0194-shops-are-presence-the-outing-and-its-stores-pack.md) ("Shops are presence, not points of interest") for this layer only · Builds on: [0225](0225-a-towns-fixtures-are-a-layer.md) (a layer known ahead and never found), [0230](0230-places-are-a-layer-not-a-list.md) · From: the owner's `/investigate`, 2026-12-12 (`docs/research/everyday-places.md`)

## Context
The owner: "I would want certain types of shop to be pinned on the map so for example, if I'm into cafés or antique shops
that should just be shown on the map ... it shouldn't be necessarily a point of interest ... I don't need to know the name
of the shop or anything specific about it. I just need like a little bit of an indication like hey there's a café over
there."

Today no shop or café is ever drawn by the app: 0044 keeps food and shops out of marks (they feed the Storefronts density
only), and 0194 keeps the stores pack inside the outing and never makes a store a mark (QC31). The base map's own labels
name some shops, by the style's ranking, for every kind alike.

## Decision
The owner's answers, 2026-12-12, in the `/investigate` run:
- **A layer, "Everyday places"**, in the map's Layers panel, beside Storefronts, on every map that has the panel ("Layers +
  What I'm into (Recommended)").
- **Every shop and food kind** can be picked, in a new last section of the What I'm into page, "Everyday places", under
  "Food and drink" and "Shops", all off at first ("Every shop kind", over the recommended short list).
- **A sign, never a find.** A place of a picked kind is a small glyph of its kind in the map's quiet ink, under the "?"
  marks, with no name on the map. It is never a "?", never marked found, never on an area's card, the landing or the atlas,
  and never counted.
- **A tap says the kind and the distance in words**, with Walk here and Open in Maps, and nothing else: no name, hours,
  rating or count ("Kind and distance (Recommended)").
- **Chains are included** ("Yes, include chains (Recommended)"): a chain café is a café nearby; it is still never a mark.
- **The look as drawn**: https://claude.ai/artifact/J8ZKFWvfWDivrBrNpnjr87 (`docs/mockups/everyday-places/`), "Approve
  as drawn (Recommended)".

## Consequences
- 0044's and 0194's rules hold for marks, finds, the archive, the atlas and the stores pack: this layer is a fourth
  thing beside marks, presence and the outing's stores, read from the tiles' `poi` layer the app already fetches, through
  the presence system's classes (0140). QC31 is unchanged: the stores pack stays the outing's.
- Presence weights, Storefronts, `PRESENCE_CODE` and `ATLAS_CODE` do not change.
- The work is G34 (`docs/STATUS.md`); its first slice draws the signs, the second the tap's card.
