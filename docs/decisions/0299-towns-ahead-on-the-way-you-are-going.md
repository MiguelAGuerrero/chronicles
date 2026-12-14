# 0299. Towns ahead on the way you are going, opened on a ride; towns on the way chosen by the road

Date: 2026-12-14 · Status: accepted, waits on G38's build · Area: outing, rides, roads · Amends: 0218's reading of DO2, DO8 and DO26, and rides R12, for one page the person opens; un-defers RE14 (road-engine spec) · From: the owner, in person, 2026-12-13 and 2026-12-14 (/investigate towns-ahead)

## Context
The owner asked to "see which towns are on route … if I'm on an interstate or a expressway … based on my heading … project out a list of towns in that direction, so that I don't necessarily have to pivot away from where I'm heading", and to "input a location and see what's on the way". The second half is built as Towns on the way (JP1-JP57) by the straight line; RE14 (towns from the road found) was deferred. The first half meets the owner's safety rule (0218, DO2: "Nothing on a ride asks for a look or a tap") and R12 (Explore names no place on a ride). Brief: `docs/research/towns-ahead.md`.

## Decision
The owner's answers:

- **Open it any time** ("Open it any time (Recommended)"): "The way I'm going" may be opened on a ride. It never appears by itself, never speaks, sounds or alerts, and the ride's own screen is unchanged; DO2 holds because nothing asks, DO8 and DO26 because nothing is added to the ride's screen. R12's "Explore names no place" stays for places; towns on a page the person opened are not Explore naming a place.
- **A straight band along the heading** ("Straight band along heading (Recommended)"): the heading is the course of recent positions, never the compass ("Shown, says it needs you moving (Recommended)": with no heading the row says "Once you're on your way.").
- **Read once** ("Read once, open again to refresh (Recommended)"): the list does not move while it is open.
- **Include RE14 in this entry** ("Include RE14 in this entry"): towns on the way, for a named place, come from the road found, the straight line where none is found. The entry is an L: towns ahead first, then RE14.
- **Words and place**: "The way I'm going" ("(Recommended)"), the first row of Where-to's search ("First row of the search (Recommended)"); the view it opens is headed "Towns ahead".

## Consequences
- G38 builds it (`docs/STATUS.md`, Next evolutions). No town ranked by size or popularity, no count of towns, nothing on the ride's screen.
- The safety rule's text on `docs/VISION.md` (still the owner's edit, 0218) should say that a page the person opens is not a ride asking for a look.
