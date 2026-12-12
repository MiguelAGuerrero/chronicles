# 0295. The in-progress dates of journey-pick and offline-shell are renewed to Dec 12

Date: 2026-12-12 · Status: accepted · Area: process · Follows: [0277](0277-the-tooling-takes-the-nov-28-insights.md) (an `IN_PROGRESS` entry fails the docs check from day 11; the owner renews its date)

## Context
On Dec 12 `main` was red with no commit: `specs/journey-pick` had been in `IN_PROGRESS` (`scripts/features.js`) since
Nov 28, past the 10 days, so `npm test` (TG20) and `npm run check:docs` failed. Its built screen sits on the unmerged
branch `worktree-agent-a9353ee2f06b7fda6-rebased` (last commit Dec 1); `main` holds its core and spec. `specs/offline-shell`
(since Dec 3, branch `tend/offline-shell-20261203`) would fail the same way from Dec 14. Found by the owner's
`/investigate` of the selection relative to you (G34), which could not publish on a red `main`.

## Decision
The owner, asked "How should I settle it?", chose "Renew both dates (Recommended)" over renewing journey-pick only and
closing journey-pick on `main` with a recorded reason per untested criterion. Both entries' `since` is 2026-12-12.

## Consequences
- `main` is green on TG20 and the docs check again; neither slice's branch is touched. Journey-pick's renewal also landed from another session's `/investigate` the same day (`903b6f0b`, the owner's "Renew journey-pick's date (Recommended)"); this record adds offline-shell's.
- Both warn from Dec 20 and fail from Dec 23 unless finished, taken out of `IN_PROGRESS`, or renewed again by the owner.
- Nothing a person sees or does in the app changes; `docs/VISION.md` is untouched.
