# A place that is not quite a neighborhood: investigation (2026-12-12)

From: the owner's /investigate, 2026-12-12: "investigate the how the app can surface that a place is not quite a neighborhood, that they're a hamlet versus a village or some other civil distinction that traditionally wouldn't call a neighborhood, but that you can at least show in the app, like, hey, this is a village, this is a hamlet, but it's part of something else. So that hierarchy." And, just before: "we can still display the greater township and the municipality. So you get to see the distinction." Queued as G37. Status: queued.

It follows the fix community-in-township (decision 0297): a walk in Lake Hiawatha, NJ (a census-designated place mapped as a village, no border, inside Parsippany-Troy Hills' border) was titled by the township; it is now titled by Lake Hiawatha and filed under the township, placing only.

## What the owner saw

The screenshot (Explore, near you, Lake Hiawatha) and every surface that names a place below a town:

| Mark | What draws it | What it says of kind and parent |
|---|---|---|
| "Lake Hiawatha" town card in the row near you | `townCandidates` (`src/lib/atlas/atlas.ts:497`), a village label kept as a town; `AtlasTile.tsx:66` | A town of its own; no kind, no parent |
| "Lake Hiawatha" twice on the map (the base map's label and the app's town label) | The base map; `areaPins` (`atlas.ts:803`) | Name only |
| The card's eyebrow on an open area | `AtlasCard.tsx:212` maps `level` to "Neighborhood" or "Town"; `:243` "Neighborhood · <parent>" | Every place below a town is "Neighborhood", hamlets too; the parent is the open town page or the town you stand in (`explore.tsx:1184`, `useExploreSheet.ts:151`), not a stored one |
| Chronicle's place sheet (a star tapped) | `placeWalks` (`src/lib/places.ts:179-192`), `HomeSheet.tsx:324,326`, `placeSheetLine` (`quietLines.ts:100`) | The parent chain from `Area.parent_key` ("Parsippany-Troy Hills, New Jersey · one walk"); no kind |
| A star's spoken label | `starSpoken` (`quietLines.ts:110`) | Name only |
| Walk titles, days, gallery, resurface, export | `Walk.area`, a bare string (`walkTitle.ts:15`, `days.ts:189`, `gallery/layout.ts:82`, `resurface/context.ts:49`) | Name only (unchanged by this work, the owner's call) |

## Why it reads wrong

1. **The kind is dropped before anything is stored.** `placesFromTiles` folds the map's classes into two levels (`src/lib/areas/tilePlaces.ts:17-28`); `PlaceCandidate.kind` lives only while placing; `Area` (`areas/types.ts:78-87`) and `AtlasArea` (`atlas.ts:209-226`) have no field for it, so no screen can say village or hamlet.
2. **Explore's card hard-codes "Neighborhood"** for every area below a town (`AtlasCard.tsx:212`), so a hamlet on a town's page is called a neighborhood: the word the owner does not want for these places.
3. **Explore and placing disagree on a community.** Placing makes a borderless settlement inside a town's border a community of that town (`withCommunities`, `areas/outlines.ts`, 0297); Explore's town read does not (`townCandidates` and `townHoods`, `atlas/hoods.ts:51`), so Lake Hiawatha is a town card on Explore and under the township in Chronicle. Chosen on purpose in 0297 (the owner's scope then), amended by 0298.
4. **Overture's own class and parent are read only as filters.** `divisionTiles.ts:28,67` tests `class` and `population` to keep a nested settlement and drops `hierarchies` and `local_type`; the map tiles' class carries the same word for the places the app lists, so the slice needs no new source.

Nothing here has run on a phone; the screens are the same on native and web.

## How adjacent apps do it

From `docs/research/adjacent-apps.md`, "Say what kind of place an area is, and what it is part of (Earn, Return)":

- **Wikipedia**: "Lake Hiawatha is an unincorporated community and census-designated place (CDP) located within Parsippany–Troy Hills Township in Morris County"; infobox "Census-designated place in New Jersey, United States", County "Morris", Township "Parsippany-Troy Hills" (https://en.wikipedia.org/wiki/Lake_Hiawatha,_New_Jersey , read Dec 12: **Verified**).
- **Overture Maps**: a locality's class `megacity`, `city`, `town`, `village`, `hamlet`, each defined by size (https://docs.overturemaps.org/schema/reference/divisions/types/division_class/ , read Dec 12: **Verified**).
- **Nominatim**: a point's parents by kind, most specific first ("Wylde Green", "Sutton Coldfield", "City of Birmingham", …), `addresstype` the result's own kind (https://nominatim.org/release-docs/latest/api/Reverse/ , read Dec 12: **Verified**).
- **Apple Maps**: a place card's subtitle "Neighborhood · Brooklyn" (from memory, **Unverified**; the MapKit page rendered no text).

What they share: a short kind word beside the name, the parent after it; never a badge.

## Options

| # | Shape | Causes | Vision risk | Rough cost |
|---|---|---|---|---|
| A | Leave it | none | none | Explore keeps calling hamlets neighborhoods; Lake Hiawatha is a town on Explore and a community in Chronicle |
| B | Explore only: the card says the map's kind; communities listed under their township | 1, 2, 3 | low | `AtlasArea.kind` (migration), atlas read and card; S-M |
| C | Chronicle only: the place sheet and the spoken star say the kind | 1 | low | `Area.kind` (migration), `places.ts`, `quietLines.ts`, `HomeSheet.tsx`; S |
| D | B and C in one slice | 1, 2, 3 | low (no tallies, no badges) | both columns, about 14 files; M |
| E | A new level between town and neighborhood everywhere | 1, 2, 3 | medium (levels on the home map) | data model, every screen with levels; L |

## The owner's calls

1. Where first? Offered: both in one slice (recommended); Chronicle only; Explore only; also in walk titles. **Answer: "Both, one slice (Recommended)".**
2. Which word? Offered: the map's word, suburb, quarter and neighbourhood saying Neighborhood (recommended); "Community" for a borderless one; the map's word with "part of". **Answer: "The map's word (Recommended)".** A census-designated place mapped as a village is called a village.
3. Explore's listing of a community? Offered: under its township (recommended); keep its own card with a kind line. **Answer: "Under its township (Recommended)".** Amends 0297: decision 0298.
4. Storage? Offered: a cache column on Area and AtlasArea (recommended); Area only; decide later. **Answer: "Add the cache column (Recommended)".**

Decision written: 0298.

## The recommendation

Shape D, as answered.

```
## Vision
Idea: show that a place below a town is a village, a hamlet or a neighborhood, and what it is part of
Verb: earn (what makes a place itself, said structurally), return (the place sheet says truthfully where a walk was)
Touches: Always "Guidance is structural: where there is a lot, and what makes a place itself"; Always "Restraint in
  motion, colour and copy"; Never "Scores, streaks, completion, coverage, levels, badges, leaderboards"; Never "Tallies
  such as '12 of 87'"; Shapes "Badges for neighbourhoods explored: out"; decisions 0297, 0298, 0132 (hamlets in a town)
Verdict: aligned
Shape: as asked: a kind word and the parent in the lines that already name a place; no icon, badge or colour per kind
Precedent: Wikipedia's lead and infobox (verified); Overture's class (verified); Nominatim's address parts (verified);
  Apple Maps' "Neighborhood · Brooklyn" (unverified)
Criteria: No screen counts kinds walked or lists a town's communities as left to walk; a kind is a word, never an icon,
  badge or colour; a place whose kind is unknown says today's words
Open: none
```

Size: **M**, one slice, about ten criteria:

1. Placing keeps a sub-town place's kind (village, hamlet, neighborhood, community) on its `Area` row; suburb, quarter and neighbourhood are Neighborhood. `AREA_RULES` 7.
2. Explore's town read keeps each listed area's kind on its `AtlasArea` row; `ATLAS_CODE` bumped.
3. A borderless settlement inside a town's border is no town card; it is listed on that town's page (`townHoods`) as placing files it (`withCommunities`).
4. Explore's card eyebrow says the kind: "Village · Parsippany-Troy Hills", "Hamlet · …", "Neighborhood · …"; never "Neighborhood" for a village or a hamlet.
5. Chronicle's place sheet says "A village in Parsippany-Troy Hills, New Jersey · one walk" (a hamlet, a neighborhood alike); a town's sheet is unchanged.
6. A star's spoken label says the kind and parent ("Lake Hiawatha, a village in Parsippany-Troy Hills, one walk. Open").
7. A row stored before (no kind) reads back and shows today's words until re-placed or read again.
8. The migrations: SQLite `ALTER TABLE area ADD COLUMN kind`, `atlas_area` the same; IndexedDB keeps rows whole (no store change); a contract case.
9. No count, tally, icon, badge or colour per kind on any screen (a source scan).
10. The `atlas` and `chronicle` journeys picture Lake Hiawatha-like fixtures at 390 and 320 px.

## Done when

On the web build, Explore near a village inside a township (a seeded Lake Hiawatha) shows the township as the town and, on its page, a card whose line says "Village · Parsippany-Troy Hills"; a hamlet's says "Hamlet · …"; and Chronicle's place sheet for a walk there says "A village in Parsippany-Troy Hills, New Jersey · one walk".

## What the slice will touch

- Core: `src/lib/areas/tilePlaces.ts` (keep the class), `areas/outlines.ts`, `areas/assign.ts` (kind onto `Area`), `areas/types.ts`, `areas/rules.ts`; `src/lib/atlas/atlas.ts` (`townCandidates`), `atlas/hoods.ts` (`townHoods`), `atlas/readShell.ts`; `src/lib/places.ts` (`placeWalks`), `src/lib/quietLines.ts` (`placeSheetLine`, `starSpoken`, a kind word).
- Storage: `src/lib/db/migrations.ts`, `db/sqliteStore.ts`, `db/index.web.ts`, the contract suite (`dbContract.ts`).
- Views: `src/components/atlas/AtlasCard.tsx`, `src/components/HomeSheet.tsx`, `src/lib/atlas/useExploreSheet.ts`.
- Journeys: `atlas`, `carousel`, `chronicle` (`docs/TESTING.md`); tests in `src/lib/__tests__/places/` and `explore/`.
- Run first: `npm run check:affected`, the `atlas` journey.

## Open for the owner

None.

## Engineering unknowns

- The z10 place read (`PLACES_ZOOM`) and the z14 read can carry different classes for one name; the builder picks the finer read's.
- `AtlasArea` rows are keyed by level and name: a community moving from the town row to a town's page changes its key, so its old row lingers until the build changes (an `ATLAS_CODE` bump handles it).
- Native: the card and the sheet are shared React Native views; never run on a phone (`docs/NATIVE_UNVERIFIED.md`).
