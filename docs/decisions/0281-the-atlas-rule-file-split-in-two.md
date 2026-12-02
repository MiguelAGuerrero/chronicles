# 0281. The atlas rule file splits in two, by topic

Date: 2026-12-02 · Status: accepted · Area: process · Extends: 0173, 0279 (apply it to the Explore tab's rule file)

## Context
`.claude/rules/explore-atlas.md` grew to 20,828 characters, past the 20,000 warning `check:docs` prints (it fails at 40,000;
0173). The loop only adds to a rule file (0135) and a split is never a `[loop]` item, so `/tend explore` filed it as T84,
"Explore: its atlas rule file is past the warning size and wants splitting by topic". The file loaded for every path of the
tab (the route, `lib/atlas/**`, `components/atlas/**`, the explore tests), so a change to the permission's words read the
carousel's settle rules too, and the reverse.

## Decision
The owner, Dec 2, "Split into two (Recommended)":

- **The split.** The file becomes two, each line moved word for word and in order, each with `paths:` narrowed to its code
  (the tab's route, `explore.tsx`, is in both: one file holds every topic):
  - `explore-find-you.md`: finding you and the permission (the front's read, the one way to find you, the blocked card,
    Open Settings on a phone, the notice and "Card only on Explore"): `atlas/findYou.ts`, `locate/{front,notice,permission*}`
    and `findYou.test.ts`;
  - `explore-atlas.md`: the atlas itself (the tiles, the card, the carousel's rules, the kept long press and the map's
    pins, the journeys): its other `atlas/` files, `components/atlas/**` and `MarkPinView` (a new file in `src/lib/atlas/`
    is named in its `paths:`, as the other Explore rule files do).
- **The feature map names each.** `scripts/features.js`'s feature `explore` has `rule: ['explore-atlas',
  'explore-find-you']`; `arch/features.test.ts` already reads a string or a list (0279). TG8 holds through `explore-atlas.md`'s
  `src/lib/__tests__/explore/**`.
- **No wording changes and no new rule.** `explore-find-you.md` has a title and a one-paragraph opening that say what it holds
  and where the atlas is; `explore-atlas.md` gains a one-paragraph opening that says where finding you is. Its title stays.

## Consequences
- No rule file of the atlas is over 20,000 characters: 18,290 and 3,617 (from 20,828).
- Records, specs and research notes that name `explore-atlas.md` for a line now in `explore-find-you.md` (STATUS's
  records of T78 and T84, `specs/current-position/plan.md`, `docs/research/current-position.md`) keep naming it: the file exists, and
  the line is a `ls .claude/rules/` away (as 0173 and 0279 say). Nothing was reworded.
