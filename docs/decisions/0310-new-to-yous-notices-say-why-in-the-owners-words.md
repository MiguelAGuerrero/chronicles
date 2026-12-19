# 0310. New to you's notices say why in the owner's words: walks not read yet, a first walk, and the plain none

Date: 2026-12-19 · Status: accepted, built in `tend navigation T90` · Area: navigation · Amends: 0293 (supersedes its sentences "The notice "No walks of yours near here" is said only when New to you is the only leaning on, only Direct came back and no street of the corridor has been walked" for its words, and, for an unread walk near the way, "the notice is today's "No scenic way nearby"") and `specs/new-to-you-route/spec.md` NU5 (its notice words; the spec's wording is the owner's to change, filed under "Open before the loop") · From: the owner, in person, 2026-12-19 (T90)

## Context
0293 built one notice for New to you alone with only Direct back: "No walks of yours near here" when no street of the corridor had been walked, and today's "No scenic way nearby" when the walks near the way were not read. The diff reviews of `tend inbox G29` and the steward's plan review found four cases (T90): the walks not read yet, where "No scenic way nearby" is untrue and not about scenic; the first walk, where the walk under way is near; a walk near the way that credited no street; and the voice of the plain none beside the switch's note and the row's line.

## Decision
The owner's answer, in person, 2026-12-19 (T90): "Fix 1-3; plain: 'None of your walks are near here' (Recommended)". With only New to you on and only Direct back, the walk goes Direct at once, as before, with:

- **The walks not read yet** (a rules change, more than eight unsnapped walks, one unsnapped near the way, or a read of the walks that failed or ran out of time): "Your walks aren’t read yet".
- **No stopped walk at all**, so the walk under way is the first (its streets are not credited until it stops): "None of your walks went down streets here".
- **Stopped walks, none crediting a street of the corridor** (the plain none): "None of your walks are near here".
- **A stopped walk near the way that credited no street** (a ride-only walk, one under a block of each street) cannot be told from the plain none by what the read holds (both are ground `none`; nothing records where a stopped walk passed without crediting): it says the plain none's words until a read of where stopped walks went near the way exists, filed for the owner.
- Nothing else changes: with a walk near and nothing gaining, with another leaning on, or with a row offered, the notices are as before; the curly apostrophe is the switch note's ("haven’t").

## Consequences
- `newToYouNotice` (`src/lib/nav/scenic.ts`), a `first` mark on ground `none` (`src/lib/nav/scenicSignals.ts`), read from the list of walks the read already makes (`src/lib/nav/scenicRead/shell.ts`); the NU5 tests that pinned 0293's words move to the owner's, beside `tend navigation T90`; the `scenic` journey's NU2 and NU10 checks read the new words and a check of the two other cases is added.
- 0293's two sentences are superseded for these words; its other lines stand. NU5's wording stays in the spec until the owner amends it by hand: "Open before the loop" holds the suggested words.
