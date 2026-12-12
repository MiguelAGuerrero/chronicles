# 0298. A place below a town says what kind it is and what holds it, on Explore and in Chronicle

Date: 2026-12-12 · Status: accepted, waits on G37's build · Area: places-and-areas, explore · Amends: 0297's "Placing only: Explore lists towns as before" and "Explore is unchanged" (0297 is not edited) · From: the owner, in person, 2026-12-12 (/investigate place-hierarchy)

## Context
After the fix of 0297 (a walk in Lake Hiawatha titled by it, filed under Parsippany-Troy Hills), the owner asked how the app can show that a place is not quite a neighborhood, "that they're a hamlet versus a village or some other civil distinction … like, hey, this is a village, this is a hamlet, but it's part of something else", and earlier: "we can still display the greater township and the municipality. So you get to see the distinction." Today Explore's area card calls every place below a town "Neighborhood · <town>" (hamlets too), and the map's class (village, hamlet, suburb) is dropped before anything is stored. Brief: `docs/research/place-hierarchy.md`.

## Decision
The owner's answers, in person, 2026-12-12:

- **Both surfaces, one slice** ("Both, one slice (Recommended)"): Explore's card line says the kind and what holds it ("Village · Parsippany-Troy Hills", "Hamlet · …", "Neighborhood · …"); Chronicle's place sheet says it under the name ("A village in Parsippany-Troy Hills, New Jersey · one walk"), and a star's spoken label says the same. Walk titles are unchanged.
- **The map's word** ("The map's word (Recommended)"): Village and Hamlet as mapped; suburb, quarter and neighbourhood all say Neighborhood. The owner accepted that a census-designated place mapped as a village is called a village.
- **A community is listed under its township on Explore** ("Under its township (Recommended)"): a settlement with no border inside a town's border leaves the town row and is listed on its town's page with its kind word, so Explore and Chronicle file it alike. This amends 0297.
- **A cache column** ("Add the cache column (Recommended)"): a nullable `kind` on the cached `Area` and `AtlasArea` rows, by a migration on both platforms; walks, traces and moments are untouched; every walk is placed again once.

## Consequences
- G37 builds it (`docs/STATUS.md`, Next evolutions). No count of kinds walked, no list of a town's communities to work through, no badge or icon per kind (VISION Never: "Scores, streaks, completion, coverage, levels, badges"; "Tallies").
