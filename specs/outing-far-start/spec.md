<!-- Repo first: from the owner's proposal G18 (docs/STATUS.md, "Next evolutions"; filed 2026-11-27 from the owner's /investigate), answered
     yes in person 2026-11-27 (decision 0274: "Record from the start, my tap (Recommended)", "Start alone, outing page (Recommended)",
     "Start, waits for a fix (Recommended)", "As today, then DO18-DO23 (Recommended)"), built under `/tend inbox G18 yes`. Not a tab of the
     concept doc: it amends OJ28 and DO6 for the outing page, whose wording in the owner's doc is theirs to change (see "Amends"). -->

# A far outing starts with the drive: Plan an outing offers Start alone (OF)

Dec 1, 2026 · the owner

The owner, Nov 27 (/investigate): "When planning an outing and I select start when I get there, the outing is lost it assumes that
nothing happened. I at least expected [a map] of all the stops on the way and the walk or the session starts when I get to my
destination." Asked what they missed: "Nothing of the drive kept"; what they meant by the stops on the way: "A map of the drive's stops".

The brief is `docs/research/outing-arrival-start.md` (what the owner saw, why it reads wrong, the code's `file:line`s, the owner's six
calls); this slice builds G18's four criteria and no more. On Plan an outing a far journey offers "Start" beside "When I get there", and
"When I get there" records nothing: the drive and its stops are never in a session. The page's Start already does what the owner
expected (OJ28, OJ48, DO7): it records from where you are, the drive as a ride inside the outing, every town carried by the session's
bar. So the page loses the second button and its two lines, and Start no longer needs a position to begin.

## Vision

```
Idea: on Plan an outing, a far journey offers Start alone: the session records from your tap, the drive as a ride (a stop on it is the walker standing still on the dashed line), every town carried, and on arrival the way begins only on your tap
Verb: honour (the drive is what came before the outing's moments) and return (the drive is there to replay)
Touches: Never "All-day tracking" (0036: nothing records before the tap), "Nagging" (nothing on arrival); Always "A route is a suggestion"; decisions 0121 (its tap kept, its far ask amended on this page by 0274), 0209, 0213, 0218 (DO1, DO2, DO6 amended here, DO7)
Verdict: aligned
Shape: as asked
Precedent: Google Maps Timeline keeps visits and routes together once on (verified); Polarsteps turns tracking on when a trip is made and keeps the route between places (unverified); neither waits for the arrival to begin
Criteria: nothing starts, offers or sounds on arrival beyond the bar's "<Town> is here." and "Show the way" (a line on the session's own bar, in a session you began: no haptic, speech, notification or screen-reader announcement, nothing opens); no speed or driving time (DO3); Start begins at once with no position, and with location refused the footer says what the recorder says
Open: none
```

## Decisions

The owner's four answers, in person, Nov 27 (decision 0274, amending 0121's far ask on this page and 0218's DO6 there):

- **"Record from the start, my tap (Recommended)".** One session records from the moment you leave, the drive and then the walk; on
  arrival the bar offers the way and it begins on your tap. 0121's "never on arrival" is kept: nothing starts, asks or notifies on
  arrival.
- **"Start alone, outing page (Recommended)".** The far journey's footer offers Start alone; "When I get there" and its line leave that
  page. Explore's area card, tiles and pressed spot keep their ask (DW3, DO6).
- **"Start, waits for a fix (Recommended)".** With no position yet, Start begins the outing anyway and the session records from its
  first fix, the plan carried. Not a disabled Start.
- **"As today, then DO18-DO23 (Recommended)".** A stop on the way stays the walker standing on the dashed ride in the replay, with no
  mark of its own; the drive in the replay is G19, its own entry. The owner's "a map of the drive's stops" is G19's, not this
  slice's: this slice keeps the ride.
- **"Footer says it first (Recommended)"** (the owner, in person, 2026-12-02, at this plan's review): with location refused, the line
  over Start is the recorder's existing words (`START_OFF`, "Location is off ... to record a walk.") in place of "Start records
  toward <Town>."; Start stays; no new copy (OF1, OF3).
- Within the approved criteria, no change (the coordinator, at this plan's review): on arrival "the bar offers the way and it begins
  on your tap" (decision 0274, the first answer), on the session's own bar and for a session the person began; and "A stop on the way
  stays the walker standing on the dashed ride ... no mark of its own" (decision 0274, the fourth) is enough to count a stop as kept
  for this slice.

## Mock-up

Not needed: a button and its line removed from an existing footer, and one line (the far footer's) said where it was said before
(decision 0259, `.claude/skills/mockup.md`, "When one is needed": no new screen, sheet, dialog, flow, transition or component, no
regrouping; G18 filed "Mock-up: not needed").

## How adjacent apps do it

The job: keep the drive to a far place as part of the day, when the person plans an outing and sets out.

- **Google Maps Timeline** (Android, iOS): "off by default for your Google Account and can only be turned on if you opt in"; once on, it
  works by "automatically saving your visits and routes", so the drive and the places stopped at along it are kept together. Source:
  https://support.google.com/maps/answer/6258979 , read Nov 27, 2026. **Verified**. The model for the drive kept with its stops; the
  counter-example stays its recording unasked once opted in: here nothing records before the person's tap (Never, "All-day tracking").
- **Polarsteps** (Android, iOS): the Travel Tracker is turned on when a trip is created and keeps the route between places; it does not
  start by itself. Source: a search result's summary, Nov 27, 2026; the support pages returned 403. **Unverified**.
- **Apple Voice Memos** (the Action button): starts a recording, saved with the name of its location, with the screen off. Source: as
  read for decision 0218 (Nov 18, 2026), support.apple.com. **Verified there, not re-read here**. The model for a capture begun
  without the screen.

All three in `docs/research/adjacent-apps.md`, "Keep a drive as part of the day" (which holds two Timeline lines: one says it records
unasked, one, read Nov 27, that it is off until opted in; the second is the one relied on). The one verified precedent is Timeline:
it keeps the travel because recording begins before the arrival. This shape follows it in that and departs from it in one place, on
purpose: nothing records until the person's tap (Never, "All-day tracking"; 0036). Polarsteps is unverified and Voice Memos is no
travel app: neither carries weight here. The counter-example for the arrival rule is Apple Reminders' "when I arrive" (recorded in
the same file): an action that fires on arrival, which decision 0274 and 0121 refuse; here the bar only says the town is here, on the
session's own bar, with no sound, and begins nothing until a tap.

## Every surface (decision 0167)

From the code (`grep -rn "outing-later\|startChoice\|TOO_FAR_LINE\|LATER_LABEL\|laterLine\|onLater" src scripts`):

- **Plan an outing, the journeys view's footer** (`components/outing/OutingPage.tsx`): Start alone, its line over it; the
  "When I get there" button and its two lines go. OF1.
- **Plan an outing, the scrolled sheet** (`OutingPage.tsx`): the "waits in Navigate until you are there" line at the end of the list
  (`outing-too-far`) goes. OF1.
- **Plan an outing, the Towns view's footer** (`components/outing/TownsOnTheWay.tsx`, Your way): its Start already stands alone and
  calls the page's one `go`, so it begins with no position too (OF3); its footer is not changed, and the file is not edited here
  (another slice edits it: `docs/DEFERRED.md` holds the stale `later` parameter and comment).
- **Plan an outing, a walk recording** (`OutingPage.tsx`, the primary says "Follow this"): alone as before; no "When I get there"
  beside it. OF1.
- **Explore's area card, the tiles and the pressed spot** (`components/atlas/AtlasCard.tsx`, `app/(tabs)/explore.tsx`): unchanged,
  they keep their ask (DW3, DO6). OF4.
- **The walk screen's bar** (`lib/outing/useJourneyBar.ts`, `app/walk.tsx`): unchanged; it carries the plan Start offers. OF2.
- **The replay of the outing** (`app/replay/[id].tsx`): unchanged; the ride is drawn dashed as DO7 has it. The drive's share and
  its distance in words are G19.
- **The reminders' viewer and Memories' "When I get there"** (RA12): another job on another screen, unchanged.
- **Words that name the page's old footer**: `docs/PRODUCT.md`, `.claude/rules/outing.md` ("Far places", "Start with a far first
  town"), `specs/outing-journey` OJ28 and `specs/drive-in-the-outing` DO6 (see "Amends").

## Criteria

G18's four, in its words, numbered with the slice's prefix. The first carries the owner's task and its finding criterion (decision
0167).

1. **OF1** The owner's task: "start the outing when I leave and keep the drive". On Plan an outing, with a destination named whose
   first town is past 2 km, or with no position yet, the footer holds Start alone, with a line over it that says where recording
   begins: with a position, "Start records from here, toward <Town>."; with none yet (not found, or still finding), "Start records
   toward <Town>." (no "here"); with location refused, the recorder's own words (`START_OFF`, "Location is off ... to record a
   walk.") in place of both, Start staying. The page shows no "When I get there", no `"When I get there" keeps <Town> only.` and no
   "With no position yet, it waits in Navigate until you are there." (0274; OJ28 and DO6 amended for this page). A first town within
   2 km, an outing around here, and a walk already recording ("Follow this", no line over it) are as they were. At 390 and 320 px
   the line is whole and the button whole and 44 pt at least. **Finding:** someone who was not told how to keep the drive finds it
   in the one button the footer has and the line over it that says where recording begins.
2. **OF2** That Start begins the session at once with the whole journey as its plan and no way on foot: the ride is recorded inside
   the session and every town is carried by the session's bar ("Toward <Town>. <distance> away."); reaching the first town the bar
   says "<Town> is here." with "Show the way"; nothing routes, starts, sounds or notifies until that tap: no haptic (`feedback()`),
   no speech, no notification, no screen-reader announcement of its own, nothing opens, and no destination is saved (0121, DO1, DO2,
   DO7, OJ28, OJ30; the arrival line is `useJourneyBar`'s, with `useArrival.ts` the precedent of a line that is on screen and
   nothing else). No minutes, speed or driving time is on the bar or the footer (DO3).
3. **OF3** With no position yet (the page has read none, or the fix it had is aged out), Start begins the session at once, without a
   read of its own to wait on: it records from its first fix, the plan carried, and its bar says "Toward <Town>." alone (OJ29), the
   distance following the first fix. Any other state of the page's position still makes the one read Start makes today (up to ten
   seconds); when that read comes back with no fix, Start begins in the same way. A first town within 2 km takes this path too when
   there is no fix: the session records with no way on foot, and the way is offered on arrival (a route is a suggestion). With
   location refused the footer's line is the recorder's own (OF1), and Start starts nothing: the page stays open with its journey as it
   was, Start ready again, and the recorder's own refusal is said over it in place (the footer's words; any other refusal replaces the
   line over Start with its own words); the page closes only once a start has happened (outing-far-start audit 1). A journey around here with no town to carry and no fix starts nothing, and the
   page's position line says why (no new words). The Towns view (which exists only with a position) has Start alone already; its
   Start calls the page's one `go` and takes the same paths, and its footer holds no "When I get there" either (OF1).
4. **OF4** Explore's area card, tiles and pressed spot still ask "Walk now" / "Start now" or "When I get there" as today (DW3, DO6);
   the `drive` and `startfar` journeys pass unchanged, and the `journey` journey shows the far footer at 390 and 320 px.

Done when (G18): on the web build at 390 x 844, Plan an outing toward a town past 2 km shows Start alone; tapped, a drive to the town
is recorded as a ride in the session, the bar says "<Town> is here." with "Show the way" and routes nothing until tapped, and after
Stop the replay draws the dashed drive and the walk after it. The first three of these are checked by the journey (OF1, OF2, and the
arrival in OF2's step); the last, the replay of a ride begun through this page, is not exercised through the page by a test: DO7's own
tests hold the ride recorded in a session and drawn dashed, and this slice changes nothing there.

## Amends

- specs/outing-journey OJ28 ("Start the outing begins a recorded session at once, wherever you are, with the journey as its
  plan") stands; its audit 9 reading ("far, Start with When I get there beside it"; with no position "When I get there" alone) is
  amended by decision 0274 to OF1 and OF3. `outing-journey audit 9`'s test names the old behaviour and is replaced by OF2's and
  OF3's (`outing/farStart.test.ts`); its old assertions are the ones the decision removes.
- specs/drive-in-the-outing DO6 ("A place further than a walk to its start asks Start now or When I get there, at every
  distance"): amended by decision 0274 for Plan an outing only; Explore's area card, tiles and pressed spot keep it (OF4).
- The owner's concept doc holds OJ28 and DO6 (these mirrors were last exported in November); their wording there is the owner's to
  change: "Open before the loop" (this run's record) carries the exact wording.

## Not in this slice

- A mark at each stop on the way, and the drive's share of the replay by its length, drawn along the road, its distance in words:
  G19 (DO18-DO23), which waits for its own mock-up.
- "Start alone" on Explore's card, tiles and pressed spot ("Start alone, outing page", the owner): the question stays there.
- A later Start far from the saved place: Navigate's "Too far to walk from here" still forgets a destination there
  (`nav/useNavigation.ts`, the brief's cause 5); the button that led to it is gone from the outing page, and Explore's card keeps it.
- `TownsOnTheWay.tsx`'s `onGo: (later: boolean)` and its comment ("the far-start question is the outing page's own"): stale after this,
  not edited here, filed `[loop]` low in `docs/DEFERRED.md`.

## Tests

Unit, in `src/lib/__tests__/outing/farStart.test.ts` (feature `outing`): OF2 and OF3 (`startFor`, the one decision Start makes
about its first town: on foot, or recorded with the plan and no way on foot, or nothing; a near named town with no fix gives the
drive path; no fix and no town gives nothing), OF1's words (`startNote`: with a position, with none, refused; the three removed
words are gone from the module) and OF4's ask (`walkToChoice`'s answers unchanged). OF2's "nothing sounds" is pinned as a test of
what exists (the bar's hook imports no `feedback`, speech other than guiding's, or notifier). The journey `journey` (feature
`outing`): OF1 and OF4 at 390 and 320 px; OF2 after Start (no destination saved, the bar names the town, no minutes); and a second
page with no position at all for OF3 (Start begins at once; the line says "toward" without "here"; the bar says the town alone; the
first fix brings its distance; a fix inside the town makes the bar say "<Town> is here." with "Show the way", saves no destination
and speaks or notifies nothing); and the Towns view's footer in the main page holds Start and no `outing-later`. The journey `startfar`: OF4's ask, named in its check.

## Record

Built 2026-12-02 under `/tend inbox G18 yes`, tests first (`check:test-first`: 4 of 4). OF1-OF4 in
`src/lib/__tests__/outing/farStart.test.ts` (seven tests: the footer's three lines, the removed words and the page without
`outing-later`, `startFor` far and with no fix, the arrival as a line and nothing else, `startReads`, Explore's ask unchanged) and in the
`journey` journey (115 checks green on the web build, pictures `02-far-footer`, `02-nofix-footer-hang`, `02-nofix-footer-refused`,
each at 390 and 320 px, `03-nofix-bar`, `03-nofix-here`); `startfar` (10 checks, its far-ask check names OF4) and `launch` (59) also
green. The unit suite: 4400 of 4401 (one todo elsewhere), typecheck clean. `outing-journey` audit 9, audit 17, audit 47-48 and
`journey`'s OJ28 check were rewritten to the new behaviour (their old assertions are the ones decision 0274 removes).

What the build found, as a person meets it on the web: with no position at all Start opens the session at once (the page makes no read
of its own: two location watches, the recorder's and the screen's, none for the page); the bar says "Toward <Town>." alone, then the
distance once the first fix comes, and "<Town> is here." with "Show the way" 2 km short of the town, with nothing spoken, felt, sent
or routed. With location refused the footer line is the recorder's `START_OFF`; Start starts nothing on the web and the page stays open
with its journey (outing-far-start audit 1, below). The page's own position line sits above it in that state, so the same "Location is off" words appear twice
(once for seeing where you are, once for recording a walk): left as the owner chose ("Footer says it first"); the review's to weigh.
Not exercised through the page by a test: the replay of a ride begun here ("Done when", last clause): DO7's own tests hold the ride and
its dashed drawing, and this slice changes nothing there. The web recorder itself waits up to ten seconds for a first fix before the
session screen shows (`recorder/index.web.ts`, existing): on a phone nothing waits (NV28).

Deferred: `TownsOnTheWay.tsx`'s stale `onGo(later: boolean)` and comment (`docs/DEFERRED.md`, "Plan an outing", `[loop]` low). Open for the
owner: OJ28's and DO6's wording in the concept doc ("Open before the loop"). Native has never run on a device
(`docs/NATIVE_UNVERIFIED.md`, "Plan an outing": the session begun in the car with the screen locked, and one begun with no fix).
Left explore no rougher (`node scripts/tend.js base --here outing explore`: explore still reads rough for the changes before this slice,
db7c6ba, e51f4e9, d14f6fa; outing unseen).

## The diff's review (2026-12-02)

The auditor (ship after auditor 1) and the ux-reviewer (changes requested, the same finding), one round: 1 accepted (as `outing-far-start
audit 1`, a regression of `98559114`, with the refused check and the corrected comment folded in), 7 deferred (`docs/DEFERRED.md`,
`[loop]` low, and one native item), 0 rejected.

- audit 1 (auditor 1, ux 1, ux 5; Regression: 98559114 a refused Start started nothing and the page stayed): with location refused Start
  closed the page and lost the journey while the recorder refused. Explore now closes the page only after the start has happened;
  a start that did not happen answers with the recorder's own words, said over Start on the page, and the plan offered is withdrawn;
  Start is busy until the answer (the web recorder's ten-second first-fix wait shows as a busy Start, not a closed page). The Towns
  view has no refused state (it exists only with a position), so the journey's check is the page's Start. The comment in
  `useJourney.ts` now says an earlier fix (up to 30 minutes old) still routes, decision 0273.
