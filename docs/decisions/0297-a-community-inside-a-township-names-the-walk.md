# 0297. A community inside a township names the walk, filed under the township

Date: 2026-12-12 · Status: accepted, built in fix community-in-township · Area: places-and-areas · Amends: 0083's consequence "Census-designated places such as Fullerton have no outline there, so the smallest locality outline over a point is its municipality" (0083 is not edited) · From: the owner, in person, 2026-12-12

## Context
The owner walked North Beverwyck Road in Lake Hiawatha, NJ, and the walk was titled Parsippany-Troy Hills. Explore, meanwhile, listed Lake Hiawatha as a town card of its own. In Overture's divisions (release 2026-11-18.0), Parsippany-Troy Hills is a `locality` with a border (class `town`, population 53,238); Lake Hiawatha is a `locality` with a point and no border (class `village`, population 10,194, its parent the township). It is a census-designated place: no government of its own, every acre inside the township, but a community with its own post office that residents name. Since 0083 a town's border decides before any label, so the township's border took every piece and the village's label never counted; it is mapped as a `village`, not a `hamlet`, so it was no neighborhood candidate either (0132).

## Decision
The owner's answers, in person, 2026-12-12:

- Asked how a village with no border inside a town's border should be treated, the owner chose "Neighborhood of town (Recommended)" and then, after discussing what such a place is (a census-designated place inside a township, neither a neighborhood nor a municipality), "Go with community of the township, never call it a neighborhood".
- Then narrowed the scope: "Let's just have finer grained resolution for when you actually walk these different types of municipalities." Placing walks only; Explore lists towns as before.
- And: "we can still display the greater township and the municipality. So you get to see the distinction." Taken to the investigation of how the app shows the hierarchy (the owner's /investigate of the same day), not built here.

So: **a settlement label with no border of its own, whose tile was read and which lies inside another town's border, is a community of that town when a walk is placed** (`withCommunities`, `areas/outlines.ts`; `AREA_RULES` 6). It is placed below the town as a neighborhood is, at a neighborhood's reach (1 km) and only inside the border that decided the piece's town (`hoodAllowed`, as a hamlet), so a walk there is titled by it ("Saturday afternoon in Lake Hiawatha") and its row is filed under the township's.

Chosen in the build (the owner can overrule them):

- **Reach 1 km**, a neighborhood's and a hamlet's, not a village's 3 km: a community has no border, and a 3 km reach inside a township would take pieces that are its neighbours'. Lake Hiawatha is about 3 km² across, so its label's kilometre holds most of it; a walk past its kilometre is in the township and titled by it.
- **Stored at the neighborhood level** with kind `community`. Area and WalkArea have no level between town and neighborhood and no kind; nothing the app shows today prints a walked area's level, so no screen calls it a neighborhood. Showing what it is (a village, a hamlet, part of the township) is the investigation's.
- **Explore is unchanged**: it still lists Lake Hiawatha as a town card (filed in `docs/DEFERRED.md`).

## Consequences
- `withCommunities` and `COMMUNITY` in `areas/outlines.ts` (core); `assignAreas` calls it after `withOutlines`; `hoodAllowed` takes a community as it takes a hamlet; `AREA_RULES` 6 places every walk again.
- Tests: `src/lib/__tests__/places/communityInTownship.test.ts` (fix community-in-township 1-5), on Overture's real tile under Lake Hiawatha (`communityOutlines.json`, `scripts/fixture-outlines.mjs`).
- `areaFor` (Explore's checklists) does not call it, so for a point in a community, Explore's area and the walk's area differ until Explore takes communities too.
