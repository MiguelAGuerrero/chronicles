# 0313. Three unbuilt specs wait, and leave the in-progress list

Date: 2027-01-02 · Status: accepted · Area: process · Follows: [0277](0277-the-tooling-takes-the-nov-28-insights.md) and [0295](0295-the-in-progress-dates-of-journey-pick-and-offline-shell-renewed.md) (an `IN_PROGRESS` entry fails the docs check from day 11)

## Context
The owner asked to deploy the opening page (0312). `main` was red with no commit: drive-in-the-outing, journey-pick, shop-facets and
town-fixtures had been in `IN_PROGRESS` since Dec 19. Nobody was building them. Journey-pick is built and on `main` with a test for
every criterion. The drive's part 1 is on `main` and its parts 2 to 4 are not built; shop facets has nothing built (the owner deferred it
on Nov 18); town fixtures has its data adapter on `main` and no screen.

## Decision
The owner, asked "Settle the unfinished specs so the deploy can go through?", chose "Mark them as waiting, then deploy" over renewing the
dates for 10 days and over holding the deploy. Each untested criterion of the drive, shop facets and town fixtures is recorded in `UNTESTED`
(`scripts/features.js`) as deferred, with its reason. Journey-pick leaves the list as built.

## Consequences
- Nothing is dropped: the specs stand, and a slice that begins puts its spec back in `IN_PROGRESS` and takes its `UNTESTED` rows out.
- The gate no longer names these criteria until then. The drive's standing rules (DO1-DO4) have no test of their own, and their rows say so.
- G19 (the drive in the replay, DO18-DO23) keeps its place in "Next evolutions".
- Nothing a person sees or does in the app changes.
