<!-- Repo first: from the owner's project thread of 2027-01-01 ("Investigate ways to improve the data layer on chronicles"; "Data quality and
     usefulness for exploration"). The draft the owner approved is a Claude Docs doc (https://claude.ai/artifact/3La6h3jpZhFCNNbBfdp8ob), same
     numbers; the doc wins. Not a tab of the concept doc. PD10-PD13, PD15-PD19 and PD21 are built and tested in chronicles-data. -->

# Place details, and a cleaner places pack (PD)

Jan 1, 2027 · the owner

When you reach a statue, sculpture or mural, its card says who made it and when: “By Frank Boyden, 2002”. The same weekly build stops carrying border markers, splash pads, crowded aircraft displays and double entries. The look is drawn in the [mock-up](https://claude.ai/artifact/14hzxGzq4FcY8ahMBSBuHp).

## Vision

```
Idea: A place's card says who made it and when, and the places pack drops what is only noise.
Verb: Earn (it tells you something about the thing you are standing in front of, once you are there)
Touches: Never, "Ratings, reviews, stars, 'best of', rankings of places" and "A capture behind a menu, a drawer or an extra tap" (the row stays on the card); Always, "The lows stay in" (PD22), "Guidance is structural: where there is a lot, and what makes a place itself, never whether it is good" and "Restraint in motion, colour and copy"; decisions 0115 (kinds filter what you see, never what exists: bent by PD18, the owner's call; no description on the out-of-town card: kept), 0167 (found before quiet: PD7's icons are symbols people know), 0224 and 0247 (the row's words and line: amended).
Verdict: aligned if reshaped
Shape: maker and year as plain facts, only once the card names the place. No description, importance or link, and nothing on a "?".
Precedent: Public Art PDX, Historical Markers and Street Art Cities (below); all three say more.
Criteria: PD1-PD22.
Open: none.
```

## Mock-up

Drawing: https://claude.ai/artifact/14hzxGzq4FcY8ahMBSBuHp (docs/mockups/place-details/)
Approved: "Approve as drawn" (the owner, 2027-01-01)

The owner then asked, the same day: "Remove the “capture” note and just have icons instead of words". The drawing was redone to that (PD7).
"Words" on the canvas is the shape not chosen (B, the inscription).

## Decisions

| # | Question | Recommended | Otherwise |
| --- | --- | --- | --- |
| 1 | What should the line say? | Maker and year only (A in the mock-up) | Add the inscription as a quote (B) |
| 2 | What happens where old machines crowd together? | Keep one per 250 m | Keep them all, as today |
| 3 | What happens to US-Canada border markers? | Drop them | Move them to Survey marks |
| 4 | May the published format gain two text fields? | Yes: maker and year | No: then part 1 cannot be built |

On 1: inscriptions are rarer than I first suggested. Only 411 statues, sculptures and murals in the raw data have one. Many are shouted in capitals, cut short, or dedicate the work to a private person. They suit plaques better, and plaques are off by default.

On 2: this removes real aircraft from the map. The Pima air museum area alone shows 232 of them. Your rule that kinds filter what you see, never what exists (0115) points the other way, so it is your call.

**Decided, Jan 1:** the owner approved the spec and mock-up as drawn, which takes the recommended answer to all four. The owner then asked: “Remove the ‘capture’ note and just have icons instead of words”. That changes PD7 and the mock-up.

## Part 1: who made it

**What it reaches.** OpenStreetMap supplies 27,471 statues, sculptures and murals in today’s pack. 10,209 of them (37%) would get a line, and 2,835 of those would also have a year. 915 have no name of their own, so today they say only “Public art” or “A statue”.

**On the card**

- **PD1** Once the card names a place, and the data has its maker, one line under the kind reads “By Frank Boyden, 2002”, or “By Harry Bertoia” when there is no year.
- **PD2** A place with no known maker shows no line, no gap and no “unknown”. A year alone shows nothing.
- **PD3** A “?” card never shows the line and never hints that one exists, on screen or to a screen reader.
- **PD4** A found place keeps the line under its name, for as long as the pack has its maker.
- **PD5** The line is plain ink text with no icon, link, button or colour. A long one wraps and is never cut, at 320 px and at large text sizes, and the card’s name and capture row stay on screen.
- **PD6** A screen reader says the line after the name and kind.
- **PD7** The capture row stays on the card, one tap away, in the same order, as icons only: camera, microphone and note, each at least 44 points. A screen reader still says each one’s name. No card says what the buttons do: the line “Camera, Voice or Note keeps the moment with …” is gone. The distance stays, and a “?” still says “Walk within 60 m to see what it is.”
- **PD8** If the maker’s whole name is already in the place’s name, whatever the case or accents (115 places today), the line is left out.
- **PD9** Only the card on a walk changes. Explore’s lists, pins, routes, out-of-town card and moments stay as they are, and nothing sorts or filters by maker.

**In the data**

- **PD10** The pack’s feature gains two optional text fields, `by` and `year`, as contract version 10. Nothing else is added, and numbers stay limited to a position.
- **PD11** `by` comes only from OpenStreetMap’s artist tag, on places OpenStreetMap located. Two makers are joined with “and”. Three or more, or over 40 characters, gives no line.
- **PD12** A value with a web address or an @ handle, or one that means unknown, various or anonymous, is dropped whole, never repaired. So is one that starts with “by”.
- **PD13** `year` is four digits, from 1500 to the year of the build, read only from a plain date in OpenStreetMap’s `start_date`, which means when the work was finished or opened. “Circa 1913” and ranges are dropped.
- **PD14** The app in use today reads a version 10 pack exactly as it reads version 9.
- **PD15** Each build reports how many places gained or lost a maker since the last one.

## Part 2: the cleanup

| Kind | Today | After |
| --- | --- | --- |
| Old machines, crowded (on by default) | 2,267 places with four or more others within 250 m | 205 |
| Border markers (off by default) | At least 4,411 of 6,603 old stones | 0 |
| Splash pads, nozzles, pond aerators (off by default) | 658 in the raw data | 0 |
| Art listed twice under near-same names | 64 pairs | One place each |

- **PD16** A boundary stone whose operator is the International Boundary Commission makes no place. Other boundary stones and milestones stay.
- **PD17** A fountain tagged as a splash pad, nozzle or pond aerator makes no place, unless it has a name of its own ("Tanner Fountain", not "Splash Pad"; the owner, Jan 2, 2027). Jets of water stay: some are real fountains, such as Fountain of the Continents.
- **PD18** Where an old machine has four or more others within 250 m, one is kept per 250 m: the one kept last time while it is still in the data, else a named one. Machines standing apart are untouched.
- **PD19** Two statues, sculptures or murals within 50 m are one place when their names match after removing “the”, “statue of”, “bust of”, “statue”, “sculpture” or “mural”. No other kind is merged this way.
- **PD20** A place you already found stays found when the pack drops it or joins it to another: its pin stays on the map and its card still opens, with its name and moments. Joined names match a find only between two statues, sculptures or murals.
- **PD21** Before publishing, a build lists how many places each rule removed, with 20 examples for each, for you to strike.
- **PD22** A walk finished before a place left the pack still names it in its replay (“Passed … without stopping”). Nothing else shows a dropped place you never found.

**A correction on duplicates.** My first report counted about 870 close pairs. Most turn out to be separate things: two little libraries on one street, neighbouring waterfalls, or a church and its historical marker. Only the 64 art pairs are safe to merge by rule.

## How adjacent apps do it

- **Public Art PDX** (iOS): tapping a pin shows a picture, details of the artwork and a description or artist’s statement, and you can search by artist. Source: https://apps.apple.com/us/app/id416967691, read 2027-01-02, not the app. **Verified**.
- **Historical Markers** (iOS): shows the full plaque text and photos. Source: https://apps.apple.com/us/app/historical-markers/id355474646, read 2027-01-02, not the app. **Verified**.
- **Street Art Cities** (iOS): artwork information and artist backgrounds, plus badges, streaks and pieces marked as seen. The badges and streaks are a counter-example for Chronicles. Source: https://apps.apple.com/app/street-art-cities/id1161541872, read 2027-01-02, not the app. **Verified**.

Ours says less than all three on purpose: you are on foot, and the thing itself is in front of you.

## Left out for now

- **Inscriptions and mappers’ descriptions**, for the reasons in call 1. Descriptions are also often opinion (“Bosch whimsy”).
- **Makers for Wikidata’s places.** The build takes each place whole from one source and never blends two. Changing that is a separate decision.
- **Year alone** on mills, lighthouses and memorials: fewer than 300 places.
- **Skipped downloads** passing unnoticed: a small fix of its own in the data build.

## Basis and limits

Counts come from the US packs of Dec 28, 2026 and the raw OpenStreetMap data behind them, last refreshed Dec 21. I ran draft versions of these rules over that data; the real build may differ slightly. The names and years in the examples are OpenStreetMap’s, and I have not checked them against another source.
