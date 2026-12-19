# 0309. A month or a year's line says the rest of its untitled walks last, and its first untitled walk is one of three names

Date: 2026-12-19 · Status: accepted, built in `tend gallery T88` · Area: gallery · Amends: 0292 (supersedes its sentences "it stands in the line where it first appears among the places", "the rest are said in words beside the first" and "Past three places the rest stay "other places" as before") and `specs/media-gallery/spec.md` MG19 ("after three names, the rest as "and another place" or "and other places""; the spec's wording is the owner's to change, filed under "Open before the loop") · From: the owner, in person, 2026-12-19 (T88)

## Context
0292 kept a month's untitled walks in its line: the first by its time of day, where it first appears among the places, and the rest in words straight after it. The diff review of that build found two things the owner's words had not decided: a month of two untitled walks and an area read "An evening walk, another walk and Mill Lane", cut at "Mill L…" at 320 px where the line before was "Mill Lane" whole, while a day's line (`dayLine`) and `morePlaces` end their lists with the rest in words; and the untitled walk was not counted among the three names, so "Baixa, Hope Street, Graça, a morning walk and other places" held four, past MG19's cap.

## Decision
The owner's answer, in person, 2026-12-19 (T88): "Rest last, three names in all (Recommended)".

- The rest of a block's untitled walks with no area, "another walk" or "two other walks" (`moreWalks`), come after the last name, as a day's line ends: "An evening walk, Mill Lane and another walk". The line is as long as before and still ends in "…" at 320 px when it does not fit (the filed limit, 0292), but the place's name is in front of the cut.
- The first untitled walk with no area is one of the three names: beside it, two places at most, in first-seen order, and the rest "another place" or "other places". It stands among the names where it first appears, never past the second place, so it never leaves the line; a place first seen after it is the first to give way.
- With both in words, the walks come before the places: "D, C, a morning walk, another walk and other places".
- ", and outside a walk" is still added only when every place is named (MG19's "up to three names"), now counting the walk among them.
- Nothing else changes: a month with nothing named but untitled walks ("A morning walk and another walk"), "Not on a walk", the block's spoken label, a day's line.

## Consequences
- `galleryBlocks` (`src/lib/gallery/layout.ts`); the tests of MG19, `tend gallery T87` and `tend gallery audit 5` that pinned 0292's order and its four names pinned the owner's earlier answer and are changed to the new shape, beside `tend gallery T88`; the `gallery` journey's year and March checks move with them.
- 0292's three sentences are superseded; its other lines stand. MG19's wording stays in the spec until the owner amends it by hand: "Open before the loop" holds the suggested words.
