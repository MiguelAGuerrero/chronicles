# 0279. The walk screen's rule file splits in three, by topic

Date: 2026-12-01 · Status: accepted · Area: process · Extends: 0173 (applies it to the walk screen's rule file)

## Context
`.claude/rules/walk-screen.md` grew to 21,102 characters, past the 20,000 warning `check:docs` prints (it fails at 40,000;
0173). The loop only adds to a rule file (0135) and a split is never a `[loop]` item, so `/tend walk-screen` filed it as T81,
"Walk screen: its rule file is past the warning size and wants splitting by topic". The file loaded for every path of the
screen (the route, `components/walk/**`, `MomentBar`, `useCaptures` and the rest), so a change to the ready bar's grip read the
memo's pills and the navigation bar's two rows too.

## Decision
The owner, Dec 1, "Split into three (Recommended)":

- **The split.** The file becomes three, each line moved word for word and in order, each with `paths:` narrowed to its code
  (the walk screen's route, `walk.tsx`, is in all three: one file holds every topic):
  - `walk-screen.md`: the ready bar and its drawer (one screen in two states, its geometry, the Layers corner and the scale
    bar's inset, the settings, the bar's pull-up, the grip, Done);
  - `walk-capture-stack.md`: the capture stack and the memo (the stack, why it sits low at the right edge, the pins, the
    memo's controls, the pills, Add to this moment, the discarded memo's pill and the lines that amend it);
  - `walk-strip-and-nav.md`: Stop, the strip and the navigation bar (the strip's actions, what Stop asks and waits for, the
    notices, the chip, the recorder's retry, the navigation bar).
- **The feature map names each.** `scripts/features.js`'s feature `walk-screen` has `rule: ['walk-screen',
  'walk-capture-stack', 'walk-strip-and-nav']`; a feature with one rule file keeps a string. `arch/features.test.ts` reads
  either (TG1: each file exists; TG8: one of them loads for the feature's test folder, which `walk-screen.md`'s
  `src/lib/__tests__/walk-screen/**` does). 0173 left its split features naming the first file only; this one names all.
- **No wording changes and no new rule.** Each file has a new title and a one-paragraph opening that says what it holds and
  where the other two are. The "this line, not the one above" lines (T44, T48, T60, T61) sit together in
  `walk-capture-stack.md` with the lines they point at.

## Consequences
- No rule file is over 20,000 characters: 8,928, 6,850 and 6,842 (from 21,102).
- Records, specs and research notes that name `walk-screen.md` for a line now in one of the other two (the memo's save in
  `specs/unsaved-captures/plan.md`, `useZoomPins` in `docs/research/capture-off-the-walker.md`) keep naming it: the file
  exists, and the line is a `ls .claude/rules/` away (as 0173's consequences say). Nothing was reworded.
