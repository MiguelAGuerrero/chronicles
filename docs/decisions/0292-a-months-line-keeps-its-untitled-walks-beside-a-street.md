# 0292. A month or a year's line keeps its untitled walks beside a street, the first by its time of day and the rest in words

Date: 2026-12-06 · Status: accepted, built in `tend gallery T87` · Area: gallery · Amends: 0291 (supersedes its sentence "an untitled walk with no area is left out of a longer list, as MG19 already says") and `specs/media-gallery/spec.md` MG19 ("an untitled walk with no area left out of the names"; the spec's wording is the owner's to change, filed under "Open before the loop") · From: the owner, in person, 2026-12-06 (T87)

## Context
0291 gave a month or a year with nothing named the cover's walk for its line and left an untitled walk with no area out of any longer list, as MG19 says. The diff review of that build found two things the owner's yes had not decided: a month read as "A morning walk, and outside a walk" until the cover's street was read, then as "Hope Street" with the walk gone; and one untitled walk named however many a month held, where a day's line says the rest in words (`moreWalks`, MG6).

## Decision
The owner's answer, in person, 2026-12-06 (T87): "Keep the walk beside the street + "another walk" (Recommended)".

- A month's or a year's line keeps an untitled walk with no area beside what is named, by a day's line's own words: "A morning walk and Hope Street" when the cover is the walk, "Hope Street and a morning walk" when the cover is the street. The first such walk in the block, in the cover-first order of the places, is named by its time of day; it stands in the line where it first appears among the places.
- When the block holds more than one untitled walk with no area, the rest are said in words beside the first, "and another walk", "and two other walks" (`moreWalks`), never a digit or a count.
- The line only gains words as a street is read, and no walk leaves it. Past three places the rest stay "other places" as before; the untitled walk is still said.
- The longer lines end in "…" at 320 px at the default text size: "An evening walk, another walk and Mill Lane" (43 characters) and "An evening walk and another walk, and outside a walk" (52) are cut in the `gallery` journey, "An evening walk and another walk" (32) is whole. The owner, in person, after the build showed it: "Ship as built; the cut is the filed limit (Recommended)". The words are whole in the page and in the line's reading; only the drawing ends in "…".
- Nothing else in the line changes: ", and outside a walk" (up to three places), "Not on a walk" where every piece is outside a walk, the block's spoken label (title and the cover's place).

## Consequences
- `galleryBlocks` (`src/lib/gallery/layout.ts`); the test of `tend gallery T74` that pinned the line with the walk left out (the `{ l: 'Hope Street' }` case, and four assertions that named one untitled walk however many there were) pinned the owner's earlier answer and is changed to the new shape, test first.
- 0291's sentence is superseded; its other lines stand. MG19's wording stays in the spec until the owner amends it by hand: "Open before the loop" holds the suggested words.
- The line runs longer (one line, ending in "…" when it does not fit); the cut is the existing limit filed in `docs/DEFERRED.md`, "Fix gallery-header's audit, deferred", which the build showed is not only at larger text sizes.
