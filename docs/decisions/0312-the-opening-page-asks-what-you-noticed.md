# 0312. The opening page asks what you noticed, and an empty journal points outward

Date: 2027-01-01 · Status: accepted · Area: memories · Amends: 0171 (the placeholder's words) and 0155 (through JN2 and JN10: a journal with nothing kept is the date alone) · From: the owner, in the project thread

## Context
Decision 0311 made Chronicles a field journal for explorers, but the first screen was any diary's: a date, an empty page and "What’s
on your mind?" (0171). The owner had kept the empty page bare on purpose (0155: no prompt, no invitation).

## Decision
The owner, 2027-01-01, asked to approve the new opening page with pictures of it: "Build both".

- **The field reads "What did you notice?"** wherever it read "What’s on your mind?". Nothing else about it changes.
- **A journal with nothing kept carries one link under today's date, "See what’s around you"**, which shows Explore. It is not there
  while anything is kept (hidden moments count), with a walk open, while the page loads or when its read failed.

0112 stands: the app opens on Memories and reads no location. The link is the one exception to "nothing on the page invites".

## Consequences
- `LINE_PLACEHOLDER`, `WAY_OUT` (`src/lib/journal/lines.ts`), `offersWayOut` (`src/lib/journal/page.ts`), `components/journal/WayOut.tsx`.
- The criteria are FJ1-FJ14 (`specs/opening-page/spec.md`). When 0258 folds Explore into the outdoor screen, the link follows it.
