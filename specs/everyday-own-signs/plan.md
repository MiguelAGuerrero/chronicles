# Plan: own signs where Ionicons has no fair glyph (OS1-OS7, G41)

Dec 15, 2026. Built under `/tend inbox G41 yes` (`slice everyday-own-signs --from=G41`), after the look pause's picks (the spec's
"Decisions"). The base: `node scripts/tend.js base explore map` reads "lands on a rough base: explore (a change since its sweep added
a screen or a control (8189026, a661e3e, 323bcea, db7c6ba, e51f4e9, d14f6fa))" and "lands on a rough base: map (a change since its
sweep added a screen or a control (b9fc26b))": resets by new controls, no open medium or high named. The slice builds only its own
criteria.

## Files to touch (seven source files, one new, and `scripts/features.js`)

| File | Layer | What |
|---|---|---|
| `src/lib/presence/ownGlyphs.ts` (new) | core | `OWN_GLYPHS`: the four drawings, each `{ stroke: string[]; fill?: string[] }` of SVG path data on a 512 grid (Ionicons' own), the stroke 32 with round ends and joins (`OWN_STROKE`, `OWN_GRID`); `ownGlyph(icon)` returns the drawing for an icon name `own:<name>`, else `null`; `OWN_WHY`: for each, why Ionicons has none (OS2). Beside `everydayKinds.ts`, its only reader in core. |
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

- The other everyday glyphs the review once flagged but the owner kept (the egg, the drawer, the shopping bag): kept, by the owner's
  rule (Ionicons has a fair one).
- Hiding the base map's labels on a phone: unchanged, already `[phone]` (G34).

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

(Added after the review.)
