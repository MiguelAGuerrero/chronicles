<!-- Repo first: written from the owner's request in a session (Nov 28, 2026), judged at the vision gate the same day. Not a tab of the concept doc (https://claude.ai/artifact/6P9aUdZJAdReBi6yFVtwa7). Read against origin/main at 6debdf88. -->

# Pins: the walker's own marks on the map (PN)

Nov 28, 2026 · @Miguel Guerrero

"There are cases where I would want to pin certain locations on the map." Today a long press picks a spot to go to (Route here, Walk here, When I get there), and nothing keeps it: the spot is gone when the card closes. This slice lets the walker keep a spot of their own on the map: a pin, theirs, local, not a moment. Two uses the owner named: spots along a trip, before it, and where the car was left or the walk began. Coming back to a place from anywhere is another slice (`reminders-anywhere`); the outing journey taking a pin as a stop is a later one.

## Vision

```
Idea: Pin a location on the map as my own mark, to find again and to go to: a spot along a trip before it, or where I parked or got off (the owner, Nov 28).
Verb: earn, thinly and honestly. A pin raises nothing the app tells the walker; it keeps what the walker chose, so Navigate can take them there. The vision names no home for the walker's own marks that are not moments (it is silent on them), so this slice rests on the nearest precedent, 0161: a mark the owner makes, shown to no one and read by no feature about a place, a route or a recommendation.
Touches:
  - 0121, "No waypoints, pins or lists". Read at its source (the drive-then-walk spec, DW11: "No pin, ring, list or saved place marks the walk-back point"), it is scoped to the walk-back point. The Decision line dropped the scope. The owner's call, Nov 28, is that the broad reading was a gate over-generalization: a new decision amends 0121 to its scope. Walk me back's target is still never a saved or drawn pin.
  - Who it is for, "not tourists working through a list". A pin is one point; there is no list of pins, no order, no progress, no "visited".
  - Never, "Tallies" and Always, "Counts are words": no "3 pins", no digit about pins anywhere.
  - Never, "A card or screen that lists what is left to find (0230)": a pin is not a place left to find, and it is never made from one; it is made from a point the walker pressed.
  - Never, "Nagging" and 0121, "Nothing watches for arrival": a pin raises no notification, no reminder, no "near you", and reads no location. Passing or reaching it changes nothing about it.
  - Always, "A moment carries its context": a pin is not a moment. It is in no Chronicle view, no day, no replay, no reel and no thread. Where a moment is made beside a pin, nothing links them.
  - Always, "Moments and the trace are truth; streets, areas and summaries are recomputed": a pin is truth (the walker's own record), never recomputed, never touched by a tile build; deleting a walk leaves it.
  - Always, "Capture is one tap away": the pin action lives on the long press's card, never on the capture stack, and the stack stays visible.
  - Always, "Restraint": plain ink, no name written on the map, no number, no accent.
  - Never, "Data leaving the device without a tap": nothing is sent; no new host.
  - 0161 (a mark on your own note): the guard it carries applies here. No feature about a place, a route or a recommendation reads a pin; any feature that does (the outing journey taking a pin as a stop, the map's "what's here") goes through the gate again.
  - 0234 and 0260: layers are one setting for every map, no modes; a pin layer is a row of the one panel.
  - 0058 and go-here-everywhere audit 2: Open in Maps carries only a neutral label for a point the walker made.
Verdict: aligned if reshaped
Shape: A pin is a point the walker presses and keeps, named only in the walker's own words, drawn plainly on the maps that have a Layers panel, and opened as the long press's own card (where it can go, Open in Maps, Rename, Remove with Undo). It is a layer ("My pins"), on by default. There is no list of pins, no count and no name on the map; a quiet "Show them all" in the layer's row brings far pins into view. It is made only from a pressed point, never from a place, a "?" or a town's card.
Criteria: PN1-PN25 below. The gate's: no list, count, progress or "visited" (PN23); not a moment and not read by any feature about places or routes (PN5, PN8); Walk me back's target is never a pin (PN5); nothing watches, notifies or reads location (PN23, PN24); made only from a pressed point (PN25); a name is only the walker's (PN19).
Precedent: Apple Maps, Google Maps and Organic Maps all let a long press keep a point; each keeps them in a list, and Apple marks a parked car by watching the phone (https://support.apple.com/en-bw/guide/iphone/iphfa7286b57/ios, https://support.google.com/maps/answer/6257830; read as search summaries, unverified).
Open: whether a pin may carry a walk's id (recommended: no); the layer's default (recommended: on, and placing a pin turns it on); where it is offered (recommended: Explore's card and the walk's card only); "Show them all" (recommended: keep); a list of pins (recommended: none in this slice). See "Open for the owner".
```

## How adjacent apps do it

The job: keep a point of your own on a map, find it again, go to it.

- **Apple Maps** (iOS): touch and hold the map to drop a pin; "Mark My Location" from the Maps icon's quick actions drops one at your position; only one dropped pin shows at a time unless it is saved to your library. Separately, with "Show Parked Location" on, Maps marks the car by itself when the phone leaves the car's Bluetooth or CarPlay, found by searching "Parked Car", with Directions. Source: https://support.apple.com/en-bw/guide/iphone/iphfa7286b57/ios and https://support.apple.com/en-qa/101587 (search summaries of Apple's guides; the pages were not opened). **Unverified**.
- **Google Maps** (Android and iOS): touch and hold to drop a pin, tap the place's name at the bottom and choose Label for a private label; a labelled place shows on your map and in search suggestions, and saved places live in lists (500 entries a list) under You, then Labeled. Source: https://support.google.com/maps/answer/6257830 and https://support.google.com/maps/answer/7280933 (search summaries). **Unverified**.
- **Organic Maps** (iOS, Android; no account): a long tap on an empty part of the map creates a bookmark there; bookmarks sit in lists, and a setting can show their names on the map. Source: organicmaps.app's FAQ and release notes (search summary; the pages were not opened). **Unverified**.
- **Counter-examples, not models:** Apple's automatic parked-car marker watches the phone and Google's labels need Web and App Activity on, both against "nothing watches" and "local only"; every list, with a count of entries, reads as a collection to work through (VISION, "A card or screen that lists what is left to find"; Who it is for).
- **What the shape rests on:** the app's own pins and layers: the Layers panel's one setting for every map (0260), the long press's card (DW7, Route here), the deletion pill's Undo (0113) and 0161's guard for a mark of your own. The three lines above are unverified and only show that a long press is how every app keeps a point.

What differs and why: the apps keep a point in a list and sync it; here there is no list, no count and no name drawn on the map, and nothing watches for the car. The reason is the vision's: a list of pins would be a list to work through, and a point you made is yours, on the device.

## Decisions (the owner's calls)

- **Pins are the walker's own marks** (the owner, Nov 28): local, not moments, their own record with a migration. The record, not a moment, because "a plan isn't something that happened"; a Chronicle stays moments.
- **The cases** (the owner, Nov 28): spots along a trip before it, and where I parked or got off. Coming back to a place from anywhere is the reminders slice, not this one.
- **0121's "no waypoints, pins or lists" is read as the walk-back point's** (the owner, Nov 28, after an audit of its source): a new decision amends it; nothing here changes Walk me back.
- **The gate's verdict** (Nov 28): aligned if reshaped, as above.
- **Recommended, awaiting the owner** (the criteria are written to these; see "Open for the owner"): no walk id on a pin; "My pins" on by default; offered on Explore's and the walk's long press card only; "Show them all" kept; no list of pins; no name written on the map; a pin has no automatic name.

## Criteria

### The task, and where it is

1. **PN1 · Pin a spot.** The card a long press opens on Explore's map and on the walk's map (a walk recording) has **Pin this spot**, with a pin glyph, beside that card's other actions. One tap keeps a pin at the pressed point, closes the card, and the pin is there on the map. *Finding criterion:* someone shown a map and told only "keep this spot for later" long-presses it and names Pin this spot on the card that opens.
2. **PN2 · Every host, from the code.** Pin this spot is on Explore's spot card (`atlas-spot`, where Walk here is offered: zoom 12 and over, and not while its far question is open) and on the walk's spot card (`spot` in `walk.tsx`, a recording walk). It is not on Navigate's ready map, where a long press is the destination (NV23) and opens no card; not on Chronicle's map (`index.tsx`), which has no Layers panel to show the pin; not on the outing page's map; not on a tile, a town's card or a place's card. Each absence is a test.
3. **PN3 · Capture stays one tap away.** With the spot card open and every action shown, at 390 and 320 px wide, the capture stack (Camera, Voice, Note) stays visible and one tap each, where it was.

### What a pin is

4. **PN4 · What it holds.** A pin holds its point (latitude, longitude), when it was set (milliseconds) and a name that is the walker's, null until given. Nothing else: no kind, category, place name, source or walk id.
5. **PN5 · Not a moment, never read about a place.** A pin is in no Chronicle view (Memories, journal, gallery, threads, reactions, hidden, search), no day, no replay, no reel and no backup of a walk. No module of presence, explore, outing, landing, areas or nav imports pins, so no place card line, no atlas grading, no outing candidate, no route and no recommendation reads one, and Walk me back's target is never a pin. A test over the import graph holds it.
6. **PN6 · Kept on the device, as truth.** A pin is kept in SQLite (a `pin` table, migration 32) and IndexedDB (a `pin` store, version 24), through `addPin`, `renamePin`, `deletePin` and `listPins`, held to both stores by the Db contract. It survives a reload and a relaunch. A tile build, a re-derivation, `purgeDerived` and a bump of `SNAP_RULES`, `STREET_CODE` or `LANDING_CODE` never move, change or drop one.
7. **PN7 · Backed up.** A backup carries pins (`pins.json`), classified as backed up in `STORES` (BK3), and a restore returns them with their points, names and times. A pin waiting in Undo is left out (BK14). The format's version moves as its rule says (BK4): a v2, an upgrade step from v1 that reads none, and a frozen v2 sample; the v1 sample still reads.
8. **PN8 · A deleted walk or moment leaves pins.** Deleting a walk, its media or a moment never deletes, moves or renames a pin, in either store.

### On the map

9. **PN9 · A layer: My pins.** The one Layers panel (Explore, Navigate ready, the walk) has a **My pins** row with a switch, on by default, one setting for every map (`map_layers`, 0260), with a legend row in words ("A spot you pinned", no number). With it off, no pin is drawn and no pin is read for drawing. A setting stored before this slice reads as on.
10. **PN10 · Placing one shows it.** With My pins off, placing a pin keeps it and turns the layer on, so the pin just made is there to see; nothing says so in words.
11. **PN11 · Drawn plain and apart.** A pin is its own mark, in plain ink, never the accent, never the found green, distinct in shape from a moment's pin, a "?" or a place's pin, a star, the destination's mark and the reminder bell. It carries no number and no name on the map; its name is on its card.
12. **PN12 · Close pins merge.** Pins closer than the pin group distance on screen draw as one pin with no count. A tap on a merged pin zooms toward it; a tap on a single pin opens its card.
13. **PN13 · Where it is drawn.** Explore's main map, Navigate's ready map and the live walk's map only. Never a tile, an area's ring, Chronicle's map, the replay, a day or the outing page's map.
14. **PN14 · Under what you are doing.** A pin never covers the walker's dot, the route, the capture stack or another control; where a moment's pin stands over a pin, the moment's pin keeps its tap.
15. **PN15 · Spoken.** A pin's accessible name is its name, or "Pinned spot", with when it was set in words and ". Open"; a merged pin's says "Pins here" and no number or count word.

### Using a pin

16. **PN16 · Its card.** A tap on a pin opens its card in the place a long press's card sits on that map (Explore's, the walk's, the ready map's). It has the name, or "Pinned spot", and when it was set in words ("Set Tuesday evening"), with a way to go, Open in Maps, Rename and Remove, and Close. No photo, caption, note, kind or count.
17. **PN17 · Going there is as it is.** On the walk, the card's way to go is Route here (goTo, as the spot card). On Explore it is Walk here as the long press's: near and with a fresh fix it starts, past 2 km or with no fresh fix it asks "Start now" or "When I get there" (0121, 0218, `walkToChoice`). On the ready map it saves the pin as the destination, as its long press does. Nothing starts on arrival, nothing is sent, nothing watches (0121 DW4).
18. **PN18 · Open in Maps is neutral.** Open in Maps hands the pin's point with the neutral label ("Your spot"), never its name (0058; go-here-everywhere audit 2).
19. **PN19 · Rename is the walker's words.** Rename opens a one-line field in the card, 16 px or more on the web, with the card's Done and Cancel. Done keeps the words as typed (at most 80 characters, trimmed); Cancel keeps the old; empty returns the pin to no name. The app never suggests, fills or writes a name.
20. **PN20 · Remove, with Undo.** Remove asks nothing: the pin hides at once on every map, and the deletion pill's Undo stays until used or dismissed (0113), bringing back the same pin (its point, name and time). After Close, or a relaunch, it is gone. Nothing keeps it: no history, no Hidden, no count.
21. **PN21 · A failed save says so.** When a pin or a rename cannot be kept, the card says so in words ("Couldn't pin that. Try again.") with Retry; nothing is drawn that is not stored, and a half-written pin is never left.

### Far pins

22. **PN22 · Show them all.** With My pins on, its row has one quiet action, **Show them all**, which fits the map to every pin (far ones included) and changes no layer. With none, the row says "No pins yet" in words and does nothing. No count anywhere.

### Restraint and truth

23. **PN23 · No list, count, progress or watching.** No screen lists pins and none orders them. No copy about a pin holds a digit or a count word ("1 pin", "pins: 3"), or says visited, done, near, passed, left or remaining. Reaching or passing a pin changes nothing about it. A pin makes no notification, reminder or alert, and reads no location.
24. **PN24 · Local, and nothing before it is asked.** Nothing is sent and no host is added. A map reads pins only while My pins is on; nothing is written but by the walker's tap.
25. **PN25 · Made only from a pressed point.** A pin is never made from a place, a "?" or a star, a town's or an area's card, or a search result, so it never names or reveals a place (0095, 0230). A long press on a "?" pins the point pressed and carries nothing of the place.

## Mock-up

Not needed: the pin is a small mark, the card is the long press's existing card (same slot, same buttons, plus a title, Rename and Remove), and the layer is one row beside the existing ones; no new screen, sheet or dialog, flow or component, nothing regrouped. It is the builder's judgement (decision 0259), the owner's to overrule. The two least certain, Rename's inline field and the "Show them all" action in the layer's row, are built and shown as pictures at 390 and 320 px in the report.

## Open for the owner

Each is recommended and written into the criteria as recommended; each is the owner's to overrule.

1. **A walk id on a pin.** Recommended: none (PN4). Nothing in this slice reads it, it would couple a pin to `deleteWalk` in both stores and the backup, and a later slice can add the column. The cost of omitting it: a pin cannot say which outing it was made in.
2. **The layer's default.** Recommended: on, and placing a pin turns it on (PN9, PN10). A pin you made that is invisible by default reads as lost. The other layers start off (the owner, Nov 5), Places on (0230). The default makes the panel's first row louder than its peers.
3. **Where it is offered.** Recommended: Explore's long press card and the walk's (PN2). Navigate's ready map has no card to put it on, since its long press sets the destination (NV23); adding one changes that flow, so it is deferred. Chronicle's map has no Layers panel, so a pin made there could not be seen.
4. **"Show them all"** (PN22). Recommended: keep. A trip pin is far from home by definition, and with no list nothing else brings it into view. Strike it and a pin 80 km away is found only by panning.
5. **A list of pins.** Recommended: none in this slice. VISION's Never lists no such thing (0230 is about places left to find), so a list is not forbidden; the recommendation is the owner's own concern (Who it is for) and that the way-there view is where picking among pins belongs.
6. **A name on the map.** Recommended: none (PN11); the card carries it. A named pin ("Car park B") may want its name drawn; names crowd and overlap (`lib/markNames` exists for marks).
7. **An automatic name.** Recommended: none; the card says "Pinned spot" until the walker names it (PN16, PN19). The app already names a moment's street from tiles it reads; a pin has no such read, and a name the app wrote would be writing the walker's words.
8. **The backup's version.** Recommended: BACKUP_VERSION 2 with an upgrade step and a frozen sample (PN7), since v1 is released and an older app reading a v2 file is refused in words rather than dropping pins silently.
9. **The mock-up.** `Not needed` (above) is a builder's call.
10. **Deferred:** the outing journey taking a pin as a stop (it reads pins, so it passes the gate again, 0161's guard); a pin on Chronicle's map; a pin made from the ready map's destination; a list; a note or photo on a pin; a pin's walk id; a name on the map; sharing a pin (the share sheet exists for outings).
