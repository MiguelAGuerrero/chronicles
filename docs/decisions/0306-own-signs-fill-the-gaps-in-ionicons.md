# 0306. Own signs fill the gaps in Ionicons; they never replace it

Date: 2026-12-15 · Status: accepted, built in everyday-own-signs (Garden centres and Bakeries; Pets and Florists fell back) · Area: explore, map layers, what I'm into · Amends: [0302](0302-everyday-signs-own-glyphs-and-no-base-label.md) (the fish, the heart, the scissors and the pizza kept "for now") · From: the owner's answers in person at G41's look pause, 2026-12-15 (`specs/everyday-own-signs/spec.md`, Decisions)

## Context
G34 shipped four everyday kinds with glyphs that read as something else, since Ionicons has no fair one for them: Pets a fish
(beside Zoos and aquariums' paw, a find), Florists a heart (a like), Garden centres scissors (a hairdresser), Bakeries a pizza. At
G34's look pause (2026-12-14) the owner said, of Pets, Florists and Garden centres, "let's look into pulling in our own icons",
then "Ship now, icons as own item (Recommended)"; Bakeries kept the pizza then ("Pizza, egg, bag-handle (Recommended)"). G41 drew a
sheet at map size: each of the four now, A from Material Community Icons (installed with `@expo/vector-icons`, a second font of
1.3 MB) and B drawn by us in Ionicons' outline weight, each beside its worst case. The owner's yes to G41 as the next run (after
the full e2e pass, 2026-12-15): "G41 own icons (Recommended)".

## Decision
The owner's answers at G41's look pause, verbatim:
- **The rule:** "I want to clarify that we should be using our own icons where the icon set doesn't provide a reasonable icon to
  represent a type of interest or store. We fill in the gaps, not that we are trying to replace the icon set we're using." Its scope
  is the owner's: "a type of interest or store". A kind wears an Ionicons glyph wherever one fairly represents it; an own drawing only
  where none does, on Ionicons' grid
  and in its outline weight. Material Community Icons is not used, so no second icon font is loaded.
- **Pets:** "B, our dog's head (Recommended)".
- **Bakeries:** "Yes, our scored loaf (Recommended)" (asked whether the pizza is a gap to fill, Ionicons having no bread).
- **Garden centres:** our plant in a pot, following from the rule (put to the owner as a clear gap, without objection; not a pick
  from the card).
- **Florists:** our own drawing, without the paper cone the sheet showed, so it cannot pass for Ice cream's cone (the coordinator's
  reading of the rule and of the sheet's weak spot). Pending the look check before publishing.

At the plan review (2026-12-15, in person, to the steward's questions), verbatim:
- **Florists:** "Petalled heads; heart if it fails (Recommended)": the heads drawn with petals; if the look check finds it still
  does not read as flowers, Florists keeps the heart and the other three ship.
- **Scope:** "Yes, each on a sheet first (Recommended)": a kind of find with no fair Ionicons glyph may take a drawing of our own
  too, each shown to the owner on a sheet first.
- **Delis' egg and the two bags (Groceries, Department stores):** "File for a later sheet (Recommended)".

At the look check (2026-12-15, in person, from the built signs at map size), and after the ux-reviewer's cold read, which could not
name the dog's head and read the bouquet as a statue, verbatim:
- **Florists:** "Fall back to the heart (Recommended)".
- **The other three:** "All three ship (Recommended)" (before the cold read).
- **Pets:** "Pets keeps the fish for now (Recommended)".
- **The loaf and the pot, each with a second reading:** "Ship both (Recommended)".

So Garden centres' plant in a pot and Bakeries' scored loaf ship; Pets keeps the fish and Florists the heart. A later look sheet
holds Pets, Florists, Delis' egg and the two bags.

## Consequences
- `src/lib/explore/ownGlyphs.ts` holds the two drawings that shipped as path data; `everydayKinds.ts` names them `own:<name>`. The web map
  draws them on the sign's canvas, the phone and What I'm into's rows with `react-native-svg` (installed); no dependency.
- `everyday-places audit 5`'s exceptions for the scissors and the pizza are gone (the fish and the heart stay, by the owner's fallbacks); a test holds every other
  kind's Ionicons glyph as it was, and the four apart from every find's, button's and other kind's glyph.
- A later kind with no fair Ionicons glyph is drawn the same way; a kind with one keeps it.
- Native has never run on a device: `docs/NATIVE_UNVERIFIED.md`, "Everyday places".
