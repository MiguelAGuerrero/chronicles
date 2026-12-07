<!-- Repo first: from the owner's proposal G30 (docs/STATUS.md, "Next evolutions"; filed 2026-12-06 from the owner's
     /investigate, "there's no ability to jump to the place in the map for which a note was made"), answered yes in person
     2026-12-06 ("Yes, build G30 (Recommended)"), built under `/tend inbox G30 yes`. Not a tab of the concept doc
     (https://claude.ai/artifact/6P9aUdZJAdReBi6yFVtwa7). The brief is `docs/research/moment-place-on-map.md`; the owner's calls
     are decision 0290 (amends 0197). Built as the entry's own fallback (B + D), for the reason in "Why the fallback". -->

# A moment's place is one tap from the map (WM)

Dec 7, 2026 · the owner

The owner's words (/investigate, Dec 6): "Currently, there's no ability to jump to the place in the map for which a note was made.
So for example, when I'm looking at the chronicle, I would sometimes wonder where this happened, and it's not clear how to look on
the map for it." The brief says what each surface lets a person do about a moment's place today and why it reads wrong; this
slice builds the entry's fallback shape, **B + D**: the dateline named in words, and Show on the map in the opened moment's More
and in an own thread's "…".

## Why the fallback (the entry's criterion 3, measured)

G30's recommended shape was a sixth captioned action, Map, in the entry's row. Its criterion 3 reads: six slots are 44 pt targets
at 320 px at the default text size, the first caption still starts at the entry's edge and "Reaction" is whole at caption scale
1.3; "if six slots cannot do this, B + D is built instead (the dateline named in words, Show on the map in the viewer: S) and the
report says so". They cannot, by measurement.

The page is 320 px wide with 24 px of padding each side (`JournalPage.tsx`, `page`), so the row has 272 px, the first caption
standing at the entry's edge. The captions in the font the e2e's browser draws (Inter; measured with Playwright, the row's
11 px and its 1.3 cap, 14.3 px), each slot at least 44 wide (the target):

| Caption | 11 px | 14.3 px (1.3) | Slot needed at 1.3 |
|---|---|---|---|
| Reaction | 45.3 | 58.8 | 58.8 |
| Respond | 45.7 | 59.4 | 59.4 |
| Thread | 37.0 | 48.1 | 48.1 |
| Map | 22.9 | 29.7 | 44 |
| Edit | 19.6 | 25.5 | 44 |
| Join | 22.0 | 28.7 | 44 |
| **Row of six** | | | **298.3** |

At the default size six slots need 45.3 + 45.7 + 4 x 44 = 267 px and fit 272; at caption scale 1.3 they need 298.3 and do not, by
26 px, and no order or unequal slot width shortens the sum (each caption must sit whole in its own slot, and the two longest are
neighbours). The row of five (today's) needs 254.3 at 1.3 and fits; six also pushes the 270 px check of `fix quick-actions-leading
audit 4` (five slots stay inside the entry) past what 270 px holds (6 x 44 = 264 against 222). A phone's font is narrower than
Inter's, but the caption's measure on the phone (San Francisco 11 pt, about 44) at 1.3 is 57, so the same sum holds. The one
mechanism that would keep six slots whole at 1.3 is a caption that shrinks to its slot (`adjustsFontSizeToFit`), which the web
build cannot draw or check (the largest text size is a [phone] entry), so it is not built here: it is filed with the entry.

So the row stays five slots (0197 stands as written; decision 0290's amendment of it is not applied) and G30 is built as its
fallback, whose first half, the dateline named in words, answers the brief's reason 1 (the one route reads as a time) without a
slot, and whose second half, the viewer's More and the own thread's "…", answers reasons 2 and 3. The fallback has **no ring**
(the entry's "Instead" line); the arrival's own pin picked out (the brief's E, G30's criterion 8) is filed, with the files it
needs (the section store's focus carrying the moment's id, the map's props and both maps), as the entry's remainder.

## What this slice answers, and what it does not

- **It answers three readings** of the owner's ask: the placed entry's one route to the map is a dateline that reads as a time;
  the opened moment has no way to its place; an own thread's "…" has none.
- **It adds no slot, no ring, no map of many.** The row of five, the arrival's framing (150 m around the one moment, JN6) and
  the map's pins are as they were. Show on the map frames exactly one moment, never "all flagged" (decisions 0230, 0278).
- **It leaves the Reminders list's viewer as it is** (RA27, the owner's call of Dec 6) and the walk screen's viewer, which keeps
  Open in Maps (NH6) and gains no Chronicle-map item; the replay's, the walk's ready screen's and Chronicle's Map's own viewers
  are not Chronicle's lists and are left too.
- **Never seen on a phone:** the dateline's new words, the More item, the thread menu's row (`docs/NATIVE_UNVERIFIED.md`).

## Vision

```
Idea: "there's no ability to jump to the place in the map for which a note was made ... it's not clear how to look on the map for it."
Verb: Return (honour as well: the moment's place is its context)
Touches: Always "A moment carries its context: place, time, its walk, what came just before"; "the map is one view of it, not its home" (VISION, What it is); no Never line; decisions 0230 and 0278 ("Show on the map frames exactly one moment", never "all flagged"), 0197 and SW19 (no More on an entry: unchanged; the row of five: unchanged), SW22 (the dateline underlined: unchanged), RA27 (the Reminders list's viewer left without it: kept).
Verdict: aligned
Shape: B + D of the brief: the dateline named in words and Show on the map in the opened moment's More and an own thread's "…", never a map of many moments, no count, no sixth slot, no ring.
Precedent: Day One's Map view opens entries from their pins and its guide documents no link from an entry to its place; Apple Journal reaches its map only through Places; Apple and Google Photos' info panel shows where a photo was taken with a map to open (from memory, unverified).
Criteria: one moment is framed and no other is named; no count; an unplaced moment offers nothing; the walk screen's viewer still says Open in Maps.
Open: none.
```

(The gate is the entry's: G30's `/vision` block, run on the owner's shape; the fallback is a part of it, so it was not run again.)

## Decisions

The owner's calls, in person, Dec 6 (decision 0290; the brief's "The owner's calls"), words verbatim:

- **Entry's map:** "A Map action in the row (Recommended)". Not built here: the entry's own fallback applies (above).
- **Opened moment:** "Show on the map in More (Recommended)": built (WM2-WM5).
- **On arrival:** "Its own pin picked out (Recommended)". Not built here: the fallback has no ring (above), filed.
- **Reminders:** "Leave reminders' viewer as it is (Recommended)": kept (WM6).
- **G30:** "Yes, build G30 (Recommended)", with its fallback "only if six slots cannot hold criterion 3".

Chosen as the build's own (named so the owner can overrule them):

- **The words are "on the map"**, the brief's own example, after the place, in the same underlined ink as the dateline and inside
  its one button, so a tap anywhere on the line is the map. They are a separate run of text beside the dateline's (its test id
  `entry-dateline` still holds the time and place alone, which the journeys and the spoken name read).
- **The viewer's item reads "Show on the map"**, the words the lists' cards already use (`MemoryMenu`), with the same glyph family
  as its neighbours.
- **A moment opened from the Memories lens (a reaction's list)** gets the item with the rest of Memories' viewers; the Reminders
  list's and the recalled-on-arrival viewer do not.

## Mock-up

Not needed: a run of words on an existing dateline and a row in two existing menus, small elements on existing screens, no new
screen, sheet, dialog, flow, transition or component and nothing regrouped (`.claude/skills/mockup.md`, "When one is needed";
decision 0259; the entry's own line). The pictures at 390 and 320 px go in the build's report.

## How adjacent apps do it

The job: go from one moment to its place on the map (`docs/research/adjacent-apps.md`, "Go from one moment to its place on the map
(Return)").

- **Day One**: a Map view; "Tap on the pins to view the entries associated with those locations". Map to entry only; its guide
  documents no link from an entry to its place. Source: https://dayoneapp.com/guides/day-one-ios/journal-views-in-day-one-for-ios/ ,
  read Dec 6, 2026. **Verified**.
- **Apple Journal**: Places in the sidebar, "You can see your entries based on their location with the map view"; no jump from one
  entry documented. Source: https://support.apple.com/guide/iphone/view-and-search-journal-entries-iph6257be047/ios , "View entries
  by location", read Dec 6, 2026. **Verified**.
- **Apple Photos and Google Photos**: the info panel (swipe up) shows where a photo was taken, with a small map that opens the
  place. Source: from memory, unverified (Google's help page read says only "swipe up to open the photo's info panel").
  **Unverified**.

Departs: a placed moment is one tap from its place, named in words on the entry and in the opened moment's More, where the verified
apps have only the map beside the list; the owner asked to look on the map from a note. The photo apps put the place in the item's
details, which is the lead for the viewer's item (unverified).

## Where it is found (the finding criterion, decision 0167)

A person who was not told where to look finds the map from a note on the screen they would look on: the entry's own line, which
says where and when and now says "on the map" at its end, and, in the opened moment, the "…" they already open for its other
actions. Neither is a control found only by its test id: the words are on screen.

## Every surface, from the code (decision 0167)

Hosts of the dateline (`Entry`): Chronicle's journal page, the only one (`grep -rn "<Entry" src`): WM1. Hosts of `CaptureViewer`
(`grep -rn "<CaptureViewer" src`) and what each does:

| Host | The item | Criterion |
|---|---|---|
| Memories' viewer (an entry, the slip, a thread, Hidden) | yes | WM2 |
| Memories' lens viewer (a reaction's moments) | yes | WM2 |
| The Media gallery's viewer | yes | WM3 |
| A day's viewer (`day/[key].tsx`) | yes, going back to Chronicle first | WM4 |
| An owner's own thread's "…" (`ThreadMomentMenu`) | yes | WM5 |
| Memories' Reminders-list viewer | no (RA27) | WM6 |
| Memories' recalled-on-arrival viewer | no (a reminder fired, not a list) | WM6 |
| Chronicle's Map's own viewer (a pin, a timeline row) | no: the person is on the map | WM6 |
| The replay's viewer (`replay/[id].tsx`) | no: the replay is itself the map | WM6 |
| The walk screen's viewer | no: Open in Maps stays | WM6 |
| The walk's ready screen's viewer (`useReady`) | no | WM6 |

## Criteria

- **WM1. The dateline says where it leads.** A placed entry on Chronicle's page ends its dateline with "on the map", inside the
  same underlined button as the time and place, so a tap on any of it shows the moment on Chronicle's Map, framed 150 m around it,
  as the dateline did; the button's spoken name still says "Show on the map"; an unplaced entry has no such words and is not a
  button. The words are a part of the button's 44 pt target and wrap with the line at 320 px.
- **WM2. Show on the map in More, from Memories.** The opened moment's More, from an entry, the slip, a thread, Hidden or a
  reaction's lens, offers Show on the map for a moment with a fix; it closes the viewer and lands on Map framed on that moment, 150
  m around it.
- **WM3. From the Media gallery.** The same item, the same landing, from a tile's opened moment.
- **WM4. From a day.** The same item from a day's opened moment; the day's route goes back to Chronicle first, then Map framed on
  that moment.
- **WM5. From an own thread's "…".** An owner's own thread's card "…" offers Show on the map for a moment with a fix, as the lists'
  cards do, with the same landing.
- **WM6. Where it is not.** A moment with no fix offers none of it (no words, no item). The Reminders list's viewer has no Show on
  the map (RA27); the walk screen's viewer keeps Open in Maps and gains no Chronicle-map item; no other viewer (the recalled one,
  Chronicle's Map's, the replay's, the ready screen's) gains it.
- **WM7. One moment, no count.** The words, the item and the arrival show no count and offer no map of many moments: the one
  moment's frame is the only thing asked for.
- **WM8. Named and reachable.** The viewer's More item and the thread menu's row are buttons named "Show on the map", at least 44
  pt tall; the dateline's button keeps its 44 pt height and its name; the pictures of the entry's line, the viewer's More and the
  thread menu at 390 and at 320 px go in the report.

## G30's ten criteria, and what became of each

1-2 (the sixth slot, the empty slot): not built, the fallback. 3 (the six slots measured): the measurement above, which is why. 4
(Map does what the dateline does): the dateline, named, does (WM1). 5 (the opened moment's More): WM2-WM4. 6 (an own thread's "…"):
WM5. 7 (the Reminders list's and the walk screen's viewers): WM6. 8 (the ring): not built, the fallback has no ring; filed. 9 (no
count, no map of many): WM7. 10 (names, targets, pictures): WM8.

## Record

(Written at the close: what passed, what was deferred, the base the slice left each area on.)
