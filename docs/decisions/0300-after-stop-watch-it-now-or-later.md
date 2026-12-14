# 0300. After Stop, the walk asks "Watch it now" or "Later"; a walk put off plays its first replay when first opened

Date: 2026-12-14 · Status: accepted, waits on G39's build · Area: replay, tabs · Amends: [0004](0004-rewatches-advance-by-themselves.md) (only the first replay after a walk waits for taps: now the first replay is a walk's first watch, whenever it comes), NV27 (`specs/navigation-and-tabs`: "Stop opens the replay") · From: the owner, in person, 2026-12-13 (/investigate walk-review-opt-in) · Brief: `docs/research/walk-review-opt-in.md`

## Context
The owner's ask (Dec 12): "Sometimes after I perform a walk, I don't really need to feel the need to review it. So it should be a opt-in when the walk stops, just because sometimes I notice that the walk didn't really fulfill me, but it would kind of be nice just to be able to reference it later, so I wouldn't want to get rid of it." Today both Stops (the walk screen's, `src/app/walk.tsx:1249`, and the recording bar's, `src/components/RecordingBar.tsx:380`) go straight into the walk's first replay; leaving it takes Skip, then Not now (or Back), and every later open is a re-watch, so a walk left early never waits at its moments, never offers Name it and is never asked about its gaps.

## Decision
The owner's answers, in person, Dec 13:

- **Ask first** ("Ask first (Recommended)"): holding Stop ends and keeps the walk as today; before anything plays, one choice, "Watch it now" or "Later". The owner accepted that it costs one tap on every walk.
- **Later lands on Chronicle's Memories** ("Chronicle's Memories (Recommended)"), as every way out of a first replay does (0053, NV27, RM3).
- **A walk put off plays its first replay on its first open** ("Its first replay (Recommended)"): it waits at each moment, ends on Name it with Not now, and asks about offered gaps once (0185); after that it is a re-watch. This amends 0004, whose "the first replay after a walk" now means the walk's first watch.
- **The look** ("Approve as drawn (Recommended)", the mock-up at https://claude.ai/artifact/KgWeer39kJCQHGPKufjYXN, `docs/mockups/watch-now-or-later/`): the ask is on the replay's own screen, so both Stops reach it: the walk's own line on the reading beat's grey ground, a sheet with the walk's title, its distance and time, "Kept in Chronicle either way.", then Later (outlined) and Watch it now (filled). Nothing is read or played until Watch it now.

## Consequences
- G39 builds it (`docs/STATUS.md`, Next evolutions).
- Nothing counts, marks or reminds of walks not watched: no badge, dot, list or notification (VISION Never: "Nagging"; Always: "The lows stay in", the walk kept whole and listed like any other).
- Walks stopped before the build are unchanged: their opens are re-watches.
- Native unverified: the ask's sheet, Android Back at the ask, a killed app with the ask up.
