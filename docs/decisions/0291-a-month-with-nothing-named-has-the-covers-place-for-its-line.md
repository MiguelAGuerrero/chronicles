# 0291. A month or a year with nothing named has the cover's walk, by its time of day, for its line, and a walk's own title may stand beside areas

Date: 2026-12-06 · Status: accepted, built in `tend gallery T74` · Area: gallery · Amends: `specs/media-gallery/spec.md` MG19 ("with nothing to name, 'Not on a walk', never blank or guessed"; the spec's wording is the owner's to change, filed under "Open before the loop") · From: the owner, in person, 2026-12-06 (T74)

## Context
`galleryBlocks` gave a month or a year `line: null` when nothing was named and not every piece was outside a walk: a month whose only pieces came from walks with no title and no area read showed its title and cover with no line, while the block's spoken label said "a morning walk". With a piece kept outside a walk with no street read, ", and outside a walk" was dropped with it. MG19 said "Not on a walk" for this case, which is false of a walk's pieces; MG6 names such a walk "A morning walk". The steward's two questions: may a walk's own title stand beside areas and streets as if it were a place, and should a month of untitled walks with no area read be named by time of day.

## Decision
The owner's answers, in person, 2026-12-06:

- "Yes to the recommended shape (Recommended)": when nothing in a month or a year is named, the line is the cover's place by MG6's rule ("A morning walk"), with ", and outside a walk" when some pieces were kept outside a walk, never blank. (The owner's words say "the cover's place"; as built, that is the cover's walk, or the first walk in the Sort's order when the cover is itself outside a walk.)
- "A walk's title may stand beside areas in the line (Recommended)": "Alfama and An evening along the river" is fine, the title being the walker's own word for the walk; no set-apart treatment. The second question (naming by time of day when every walk of a month is untitled with no area read) is answered by the first line.

Built as: the cover's own walk, named as a day's line names an untitled walk (a capital first, the walker's time of day, no area); when the cover is itself outside a walk with no street read, the first walk in the Sort's order. Only that one walk is named (an untitled walk with no area is left out of a longer list, as MG19 already says). A month with only pieces outside a walk keeps "Not on a walk". Nothing else in a block's line changes.

## Consequences
- `galleryBlocks` (`src/lib/gallery/layout.ts`): `Block.line` is a string, never null; `PeriodBlock` draws it always.
- The block's spoken label (title and the cover's place, MG19) is unchanged. Where the cover is itself outside a walk it still says "not on a walk" while the line names a walk; that is deferred in `docs/DEFERRED.md`, "Media gallery".
- MG19's wording ("with nothing to name, 'Not on a walk', never blank or guessed") stays in the spec until the owner amends it by hand: "Not on a walk" now holds only where no piece is on a walk.
