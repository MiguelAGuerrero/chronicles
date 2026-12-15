<!-- Repo first: from the owner's proposal G41 (docs/STATUS.md, "Next evolutions"; filed 2026-12-14 from G34's look pause), answered
     yes in person 2026-12-15 ("G41 own icons (Recommended)"), built under `/tend inbox G41 yes`. Not a tab of the concept doc
     (https://claude.ai/artifact/6P9aUdZJAdReBi6yFVtwa7). Decision 0306. -->

# Everyday places: own signs where Ionicons has no fair glyph (OS)

Dec 15, 2026 · the owner

G34 shipped Pets as a fish (beside Zoos and aquariums' paw), Florists as a heart (a like), Garden centres as scissors (a hairdresser)
and Bakeries as a pizza, since Ionicons, the app's icon set, has no fair glyph for them; the owner asked to "look into pulling in our
own icons" and kept the four as an item of their own (decision 0302). This slice draws those four ourselves, in the line weight of
every other sign, and leaves every other glyph as it is: "We fill in the gaps, not that we are trying to replace the icon set we're
using" (the owner, Dec 15).

## Vision

```
Idea: own signs for Pets, Florists, Garden centres and Bakeries, where Ionicons has none that reads as the kind.
Verb: Earn (a sign that reads as its kind helps the walker notice what is there; a fish, a heart or scissors tells them something
  else)
Touches: Always "Restraint in motion, colour and copy" (the signs' grey, their size and line weight unchanged); decisions 0294 and
  0302 (each kind a glyph of its own, never a find's); everyday-places audit 5 (the look-alike pairs: the fish, heart, scissors
  and pizza leave its exceptions).
Verdict: aligned
Shape: four drawings of our own on Ionicons' grid and stroke; Ionicons stays the set (decision 0306)
Precedent: OsmAnd draws its POI overlay with an icon set of its own per category (docs.osmand.net point-layers page, read Dec 12:
  verified that categories are drawn as marks; its own icon set not yet recorded); Apple Maps draws cafés and shops with a glyph of
  their kind (unverified).
Criteria: OS1-OS7.
Open: none (the sheet's picks, Dec 15)
```

(The gate is the entry's: G41's verdict and shape, with the owner's rule of Dec 15; it was not run again.)

## Decisions

The owner's answers at the look pause, Dec 15, 2026 (in person, from the sheet at map size: each kind now, A from Material
Community Icons and B drawn by us, each beside its worst case), verbatim; decision 0306:

- **The rule:** "I want to clarify that we should be using our own icons where the icon set doesn't provide a reasonable icon to
  represent a type of interest or store. We fill in the gaps, not that we are trying to replace the icon set we're using." Ionicons
  stays the set; Material Community Icons (A) is out, so no second icon font is loaded (G41's step 4 drops: OS7 says so).
- **Pets:** "B, our dog's head (Recommended)".
- **Bakeries:** "Yes, our scored loaf (Recommended)" (asked: Ionicons has no bread, so is the pizza a gap to fill?).
- **Garden centres:** our plant in a pot (B). Not picked from the card: it follows from the rule, put to the owner as Florists and
  Garden centres being clear gaps, without objection.
- **Florists:** our own drawing, redrawn without the paper cone the sheet showed, so it cannot pass for Ice cream's cone: the
  coordinator's reading of the rule and of the sheet's weak spot, not the owner's pick of a drawing. Pending the look check.

The owner's answers at the plan review, Dec 15 (in person, to the steward's three questions), verbatim; decision 0306:

- **Florists** (the steward's S1: the cone-less draft, three rings on stems tied with a bow, reads as balloons): "Petalled heads;
  heart if it fails (Recommended)". The heads are drawn with petals (three tulip heads on stems tied with a ribbon, in the same line
  weight); if at the look check it still does not read as flowers, Florists keeps the heart and the other three ship.
- **The rule's scope** (S5): "Yes, each on a sheet first (Recommended)": the rule covers any type of interest or store with no fair
  Ionicons glyph, a kind of find included; each such drawing is shown to the owner on a sheet first. Nothing more is built here.
- **Delis' egg and the two bags** (Groceries' bag, Department stores' bag-handle; S4): "File for a later sheet (Recommended)":
  filed, nothing built.

The owner's answers at the look check, Dec 15 (in person, from the built signs at map size and the 13 px side-by-side), and after the
`ux-reviewer`'s cold read (which could not name the dog's head and read the bouquet as a statue), verbatim; decision 0306:

- **Florists:** "Fall back to the heart (Recommended)".
- **The other three:** "All three ship (Recommended)" (given before the cold read came back).
- **Pets, after the cold read:** "Pets keeps the fish for now (Recommended)".
- **The loaf and the pot, each with a second reading** (a dial; a florist): "Ship both (Recommended)".

What ships: Garden centres' plant in a pot and Bakeries' scored loaf. A later look sheet holds Pets (a dog carried in the
silhouette, not the inner dots), Florists, Delis' egg and the two bags, filed in the run's record.

Earlier, at G34's look pause (Dec 14), for these kinds: "let's look into pulling in our own icons", then "Ship now, icons as own item
(Recommended)"; and "Pizza, egg, bag-handle (Recommended)" (Bakeries kept the pizza then). The owner's yes to this slice: "G41 own
icons (Recommended)" (Dec 15).

## Mock-up

Not needed: a glyph swap inside the existing sign, a small element (`.claude/skills/mockup.md`, "When one is needed"); the look
pause's sheet stood for it (`/tend inbox G41`, Dec 15: the four kinds at map size, now, A and B, each beside its worst case, and the
picks on a patch of map beside a "?" and the shipped signs).
Approved: with G41, "B, our dog's head (Recommended)" and "Yes, our scored loaf (Recommended)", and the rule above (the owner,
2026-12-15); the redrawn bouquet is shown at the look check.

## How adjacent apps do it

The job: show the kinds of everyday place you care about on the map, unnamed (`docs/research/adjacent-apps.md`, "Show the kinds of
everyday place you care about on the map, unnamed (Earn)"), here: a glyph for each kind that reads as the kind.

- **OsmAnd**: the POI overlay draws each category's places with an icon of its category, from an icon set of its own. Source:
  https://docs.osmand.net/docs/user/map/point-layers-on-map (read Dec 12; that categories are drawn as marks is verified there, its
  own icon set not yet recorded). **Verified**.
- **Apple Maps**: cafés and shops on the base map with a glyph of their kind and a name. Source: from memory, unverified.
  **Unverified**.

Against them: like both, a kind wears a glyph of its kind; unlike OsmAnd, the app keeps one icon set (Ionicons) and draws only the
gaps (the owner's rule), and the glyph stays in the signs' grey with no name.

## Where it is found (the finding criterion, decision 0167)

- **The signs:** where every everyday sign is: on Navigate's map (ready and walking) and the Explore tab's, from zoom 14, a white
  disc with a grey glyph; nothing new to find.
- **The kinds:** What I'm into, "Everyday places", the rows Pets, Florists and Garden centres under Shops and Bakeries under Food and
  drink, each with the same drawing beside its switch.

## Every surface, from the code (decision 0167)

Where an everyday kind's glyph is drawn (`grep -rn "kind.icon\|sign.icon\|s.icon" src`):

| Surface | Criterion |
|---|---|
| The web map's sign (`WalkMap.web.tsx`, `signImages`): Navigate ready and walking, the raised Explore sheet, the Explore tab | OS1, OS3, OS7 |
| The phone's sign (`WalkMap.native.tsx`, `EverydayMarkers`) | OS6 |
| What I'm into's row (`IntoPage.tsx` → `SwitchRow`'s icon), web and phone | OS5, OS6 |
| The Layers row "Everyday places" (its cup) | none: not a kind's glyph, unchanged |

## Criteria

- **OS1. Signs that read as their kinds.** With Garden centres and Bakeries picked, the web map draws each as the 22 px sign every
  everyday kind wears, its glyph our own drawing: a plant in a pot for Garden centres, a scored loaf for Bakeries; at the glyph's size
  and in the signs' grey, never a blank disc, and never waiting on a font. Pets keeps the fish and Florists the heart, by the owner's
  fallbacks at the look check (their drawings, a dog's head and a bouquet, did not read). Found where every sign is (the map from
  zoom 14) and beside the kind's switch in What I'm into (OS5). The cold read (the steward's S2): from the 390 px map shot with no
  labels, the `ux-reviewer` names each sign's kind and any find or other everyday kind each could be taken for; a sign it misreads
  fails OS1.
- **OS2. Ionicons stays the set.** An everyday kind wears an Ionicons glyph wherever one fairly represents it, and an own drawing
  only where none does: these four, each named with why Ionicons has none. Every other kind's glyph is as it was.
- **OS3. In the signs' line weight.** Each drawing is on Ionicons' 512 grid with its outline stroke (32), round ends and joins,
  unfilled but for small dots (eyes, a nose), so at 13 px it weighs as the other signs do.
- **OS4. No look-alike.** No drawing is a kind of find's glyph, a map screen's button's or another everyday kind's, and the two
  leave `everyday-places audit 5`'s exceptions (the scissors and the pizza are no longer worn; the fish and the heart stay, by the
  owner's fallbacks). Each drawing is shown at 13 px beside its nearest find glyph (Parks' leaf, Community gardens' carrot; Fast
  food, Delis' egg) and seen by the owner at the look check.
- **OS5. The page shows the same.** What I'm into's rows of the two kinds show the same drawing beside the switch, at the row's
  icon size and in the row's ink; at large text the page drops row icons for these as for every row (WI21).
- **OS6. The phone draws the same.** The native map's signs and the page's rows draw the same paths (unverified on a device:
  `docs/NATIVE_UNVERIFIED.md`).
- **OS7. No second icon font.** Nothing loads Material Community Icons or any icon font beyond Ionicons; the drawings are paths, and a
  sign of these kinds never waits on a font (OS1 holds what a person sees of it) (G41's step 4, "a second icon font loaded before a sign is drawn", drops with the
  owner's rule).

## Routes and data

No route, no stored field, no migration: the picked kinds' ids are unchanged, only the glyph each kind wears.

## Record

Built Dec 15, 2026 under `/tend inbox G41 yes` (branch `tend/inbox-20261215-1621`), web verified by the e2e; native never run on
a phone (`docs/NATIVE_UNVERIFIED.md`, "Everyday places").

- **OS1-OS7:** passed: `src/lib/__tests__/explore/ownSigns.test.ts` (7 tests) and the `everyday` journey (the two kinds' rows each
  showing the drawing, with a shot of each; the two signs drawn at zoom 17, each glyph inked and apart; shots at 390 and 320 px); each
  criterion's todo came first (`check:test-first everyday-own-signs`: 7 of 7). `everyday.test.ts`'s EP2 glyph test takes an own
  drawing, and audit 5 loses the scissors and pizza exceptions, keeping the fish and the heart by the owner's words.
- **The look check and the diff review (Dec 15):** the owner's answers above. The `ux-reviewer` (cold read, then the review): U1
  high, the dog's head unnamed at map size, resolved by the owner's fallback (no drawing ships, so no test); U2 low rejected (its own
  text needs nothing); U3 and U4 low deferred (`[loop]`, and the later sheet); O1 and O2 medium, outside this diff, filed in their
  areas. The `auditor`: F1 low accepted, `everyday-own-signs audit 1` (an own sign drawn before the icon font is awaited, the
  journey stubbing a font that never loads); F2-F4 low deferred `[loop]`; F5 rejected as moot (the bouquet's paths are gone); F6
  accepted (a shot of the Bakeries row).
- **The plan review (the steward, Dec 15):** accepted 6, deferred 0, rejected 0 (the plan's "The steward's review"); the owner's three
  answers are under "Decisions".
- **Found at the build:** the drawings live in explore's core (`explore/ownGlyphs.ts`), since the owner's rule covers a type of
  interest too; What I'm into's file needed no change (`SwitchRow` takes the wider name).
- **Deferred:** Delis' egg and the two bags, for a later sheet (the owner's answer); a find's own drawing, each on a sheet first.
