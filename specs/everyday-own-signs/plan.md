# Plan: own signs where Ionicons has no fair glyph (OS1-OS7, G41)

Dec 15, 2026. Built under `/tend inbox G41 yes` (`slice everyday-own-signs --from=G41`), after the look pause's picks (the spec's
"Decisions"). The base: `node scripts/tend.js base explore map` reads "lands on a rough base: explore (a change since its sweep added
a screen or a control (8189026, a661e3e, 323bcea, db7c6ba, e51f4e9, d14f6fa))" and "lands on a rough base: map (a change since its
sweep added a screen or a control (b9fc26b))": resets by new controls, no open medium or high named. The slice builds only its own
criteria.

## Files to touch (seven source files, one new, and `scripts/features.js`)

| File | Layer | What |
|---|---|---|
| `src/lib/explore/ownGlyphs.ts` (new) | core | `OWN_GLYPHS`: the four drawings, each `{ stroke: string[]; fill?: string[] }` of SVG path data on a 512 grid (Ionicons' own), the stroke 32 with round ends and joins (`OWN_STROKE`, `OWN_GRID`); `ownGlyph(icon)` returns the drawing for an icon name `own:<name>`, else `null`; `OWN_WHY`: for each, why Ionicons has none (OS2). In explore's core, beside the finds' kinds, since the owner's rule covers a type of interest as well as a store (S5, answer 2); `everydayKinds.ts` names its drawings by string and imports nothing new. |
| `src/lib/presence/everydayKinds.ts` | core | Pets `own:pets`, Florists `own:florists`, Garden centres `own:garden`, Bakeries `own:bakeries` in place of `fish-outline`, `heart-outline`, `cut-outline`, `pizza-outline`; the `icon` doc says an Ionicons name, or `own:<name>` only where Ionicons has no fair glyph (OS2, decision 0306). |
| `src/components/icons.tsx` | view | `Glyph({ name, size, color })`: an Ionicons `Icon` for an Ionicons name, else the own drawing as `react-native-svg` paths (`Svg viewBox="0 0 512 512"`, `Path` per stroke with `strokeWidth={32}`, round caps and joins, `fill="none"`, and a `Path` per dot filled), the same box as an Icon of that size (OS5, OS6). `react-native-svg` 15.16.0 is installed and already drawn on web and phone (`MiniMap`, `HatchSwatch`). |
| `src/components/SwitchRow.tsx` | view | its `icon` drawn with `Glyph` (type `IconName \| OwnGlyphName`), so What I'm into's everyday rows show the drawing; every other row's Ionicons name draws as before (OS5). |
| `src/components/map/WalkMap.web.tsx` | view | `signImages`: an `own:` icon is drawn on the sign's canvas from its paths (`Path2D`, scaled 13/512 at the pixel ratio, the same centre as the font's glyph, `lineWidth` 32 in grid units, round caps and joins, in `theme.muted`), with no font to wait on; an Ionicons icon as before. A test hook `window.__everydayInk(icon)` gives the count of glyph-ink pixels in the drawn image (OS1: never blank), beside the existing `__everydayDrawn`. |
| `src/components/map/WalkMap.native.tsx` | view | `EverydayMarkers` draws `Glyph` in place of `Icon` (OS6; unverified on a device). |
| `src/components/IntoPage.tsx` | view | the everyday row's `icon` cast widened to the new type (a type only; no change to what it draws for other rows). If the type passes without it, this file is not touched. |
| `scripts/features.js` | | the spec under `explore`'s `specs`, `IN_PROGRESS` while built. |

`npm run book:files -- HEAD --max-src 8` before each commit. No dependency, no host, no migration, no stored field, no derivation
code; the kinds' ids, the label filter and the thinning are untouched.

## Data

None: the picked kinds' ids are unchanged; only the glyph a kind wears changes. Nothing is stored or migrated.

## Tests per criterion

The explore feature's folder: `src/lib/__tests__/explore/ownSigns.test.ts` (new); the `everyday` journey gains a pet shop, a florist,
a garden centre and a bakery near the start (`features.push`, as it adds its others) and the checks below, with shots at 390 and 320
px. `everyday.test.ts`'s EP2 glyph test and audit 5's tables are amended in the same commits as the code (the Ionicons-only check
becomes "an Ionicons glyph, or an own drawing", and the fish, heart, scissors and pizza leave `KEPT_BY_OWNER`).

| Id | Unit (`ownSigns.test.ts`) | Journey (`everyday`) |
|---|---|---|
| OS1 | `OS1: Pets, Florists, Garden centres and Bakeries wear our own drawings` | `OS1: the four picked kinds are drawn as signs, each glyph inked, none blank` (`__everydayInk` over each of the four images above a floor, and each image unlike the others); shots `everyday-own-390`, `everyday-own-320` |
| OS2 | `OS2: an own drawing only where Ionicons has none: the four, each with why; every other kind's glyph as it was` (the other 28 against the table at the base, listed in the test) | |
| OS3 | `OS3: each drawing is on Ionicons' grid and stroke, unfilled but for dots` (paths parse inside 0-512; the dots' boxes under 80 units) | |
| OS4 | `OS4: no drawing is a find's, a button's or another kind's, and the four leave audit 5's exceptions` | |
| OS5 | `OS5: SwitchRow draws an own glyph with the drawing and an Ionicons name as before` (source read: `Glyph` in `SwitchRow`, `ownGlyph` in `Glyph`) | `OS5: What I'm into's Pets, Florists, Garden centres and Bakeries rows show the drawing beside the switch` (an `svg` with paths in each row); shot `everyday-into-own` |
| OS6 | `OS6: the phone's sign draws Glyph, the same paths` (source read) | device: `UNTESTED` with a NATIVE_UNVERIFIED item |
| OS7 | `OS7: nothing loads a second icon font` (no `MaterialCommunityIcons` or other `@expo/vector-icons/<set>` import but Ionicons in `src`; `signImages` draws an own icon without `document.fonts`) | |

Each todo is committed before its code (`check:test-first everyday-own-signs`).

## The testing's size

Small to flow (`docs/TESTING.md`, "Size the testing to the change"): a glyph inside existing components, no control added, moved or
renamed (grep: no journey names a glyph). Journeys: `everyday` (about 3 min, its new checks), `into` (the page's rows, about 4 min)
and `launch` (the smoke, about 6 min); `layers` once, since `SwitchRow` draws the Layers panel's rows (about 3 min). `npm test`
(about 14 min).

## Deferred

- Delis' egg, and Groceries' bag beside Department stores' bag-handle: kept at G34's look pause; put to the owner under 0306's rule
  on 2026-12-15: "File for a later sheet (Recommended)". Filed in the run's record, nothing built.
- A kind of find with no fair Ionicons glyph: the rule covers it ("Yes, each on a sheet first"), each drawn on a sheet for the
  owner first; none is built here.
- Hiding the base map's labels on a phone: unchanged, already `[phone]` (G34).

## If the bouquet fails the look check

The owner's fallback ("Petalled heads; heart if it fails"): Florists keeps `heart-outline` (its G34 glyph, by the owner's keep),
`own:florists` is dropped from the table and `OWN_GLYPHS`, audit 5's `KEPT_BY_OWNER` keeps the heart, and Pets, Garden centres and
Bakeries ship.

## Native paths that will not run on a device

`Glyph`'s own drawing on the phone (`react-native-svg` inside a MapLibre `Marker` and inside a `SwitchRow`): a NATIVE_UNVERIFIED item
under "Everyday places", **Do:** pick Pets, Florists, Garden centres and Bakeries and walk near one of each at zoom 15; **Expect:** each
sign shows its drawing whole, centred, the same grey and weight as a café's, and What I'm into's four rows show it beside the switch.

## Cost

Four more images, each drawn once per map on first need (as each Ionicons glyph is now); four small `Svg`s on What I'm into. Nothing
per frame, per fix or per tab focus changes; no harness needed. The phone's forty markers draw a `Svg` where they drew a font glyph:
device only.

## Screens and actions (goal to control)

No action is added or changed: the person's goal (see what kind a sign is, at a glance, on the move) is met by the glyph itself; the
matrix row is the map's passive mark (`docs/research/ui-references.md`, section 2: status shown, no control). The switch rows of What
I'm into keep their control.

## Against precedent

OsmAnd draws every category from an icon set of its own; we keep Ionicons and draw only the four it lacks (the owner's rule, decision
0306): one weight and style across the app's icons matters more than a set made for maps.

## Where the owner will look first

On Navigate's map near a pet shop, a florist, a garden centre or a bakery once picked, and on What I'm into's four rows. Defaults that
make it quieter: none new (the sign's size, grey and place are G34's).

## Lens 0 (decision 0236)

`npm run expectations -- due explore`: "awaiting the owner" (E-explore-1 to 4 proposed). No line is drafted (expectations.md, step 3);
the slice is judged against them provisionally: E-explore-4 ("the kinds of shop and food they picked to show, unnamed, on the map they
walk with") is the line it serves; its check (`everyday:"everyday-places audit 2: the base map draws no name of a picked kind ("`) runs
in the `everyday` journey. `node scripts/walks.js lens explore` lists no walk note. Nothing amended (a proposed line takes no amendment).

## The steward's review

The steward, Dec 15, on bca790de8 (`reviews/tend-inbox-20261215-1621-plan-steward.md` in the run's scratchpad): no breach; five
drifts (three medium, two low), one tone (low). Rulings (the coordinator's, with the owner's three answers): accepted 6, deferred 0,
rejected 0.

- **S1 (medium), the cone-less bouquet reads as balloons:** accepted. Redrawn with petalled heads (three tulip heads; the owner's
  "Petalled heads; heart if it fails"); the look check shows it beside Ice cream's cone, Small memorials' flower and Giants and
  follies' balloon; the fallback is above.
- **S2 (medium), OS1 and OS4 can pass while the signs fail:** accepted. OS1 carries the ux-reviewer's cold read of the 390 px map
  shot; OS4 the 13 px side-by-side with each kind's nearest find glyph, seen by the owner at the look check.
- **S3 (medium), a drawing the owner has not seen in a criterion:** accepted. OS1 says "as the owner approves it at the look
  check"; 0306 marks Florists pending; Garden centres is recorded as following from the rule.
- **S4 (low), the plan gave the owner a reason they never gave:** accepted. The Deferred line says what was asked and answered.
- **S5 (low), 0306 narrowed the owner's words:** accepted. 0306 quotes "a type of interest or store" and the owner's answer on
  scope; the drawings live in explore's core (`explore/ownGlyphs.ts`), not presence, at no extra file.
- **S6 (low, tone), the dog's face:** accepted as no change: the cold read (S2) judges it.
- **Lens 0:** no line drafted (explore's lines await the owner); the steward's candidate ("each sign to read as its kind at a glance,
  never as another kind, a find or an action") is named in the run's report for when they are ratified.

## After the look check (Dec 15)

The plan above was written for four drawings. At the look check the owner kept the heart for Florists ("Fall back to the heart
(Recommended)") and, after the cold read could not name the dog's head, the fish for Pets ("Pets keeps the fish for now
(Recommended)"); the loaf and the pot shipped ("Ship both (Recommended)"). The dog's head and the bouquet left `ownGlyphs.ts`
(their paths are kept outside the repository for the later sheet); the tests and the journey hold the two that ship. The diff review
added one fix, `everyday-own-signs audit 1`: `signImages` draws the own drawings before it awaits the icon font, since every real
batch now mixes them with Ionicons glyphs.
