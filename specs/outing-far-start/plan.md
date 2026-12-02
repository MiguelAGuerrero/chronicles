# Plan: a far outing starts with the drive: Plan an outing offers Start alone (OF1-OF4)

From G18 (decision 0274), under `/tend inbox G18 yes`; the brief is `docs/research/outing-arrival-start.md`. Read by the steward,
not held for the owner (slice `--from`).

## The base it lands on

`node scripts/tend.js base outing explore`, Dec 1:

- outing is unseen: nothing above low open (never swept)
- lands on a rough base: explore (a change since its sweep added a screen or a control (db7c6ba, e51f4e9, d14f6fa))

A warning: the slice builds only OF1-OF4 and takes none of those items on. Its one edit in `app/(tabs)/explore.tsx` removes a prop.

## Files (source: 5)

| File | Change |
|---|---|
| `src/lib/outing/choice.ts` (core) | `startChoice` goes; `startFor({ at, first, named })` takes its place: `'drive'` when the first town is named and there is no fix, or the fix is past `GET_THERE_M` of it (the session records from here with the plan and no way on foot: a near town with no fix takes this path too, steward 3), `'foot'` when a fix is within it, `'none'` when there is no fix and no town to carry (an outing around here: nothing to begin from; the page's position line says why). Positions in, a word out; no clock. |
| `src/lib/outing/useJourney.ts` (view) | `start(now)` asks `startFor` and returns `{ dest: null, plan }` for `'drive'`, `null` for `'none'`, the first chapter on foot as today for `'foot'`; it no longer falls back to the page's own position (WP24: never route from an aged fix). `later()` and the `startChoice` field go. |
| `src/lib/outing/journeyWords.ts` (core) | `LATER_LABEL`, `laterLine` and `TOO_FAR_LINE` go (nothing else reads them; Explore's card spells its own "When I get there"). `startLine(town, position = 'here')` keeps its one-argument form for `TownsOnTheWay.tsx` (which exists only with a position) and says "Start records toward <Town>." for `'none'`; `startNote({ town, position: 'here' \| 'none' \| 'refused', platform })` is what the footer shows: `startLine`, or with `'refused'` the recorder's existing `START_OFF` words (the owner's "Footer says it first", Dec 2; no new copy). |
| `src/components/outing/OutingPage.tsx` (view) | The footer is the line (`outing-start-line`, a named first town, no walk recording) over Start (`outing-start`, "Follow this" while a walk records), alone; `outing-later`, `outing-later-line` and `outing-too-far` go; the line over Start is `startNote` (position from the page's `pos`: a fix is `here`, a refusal `refused`, anything else `none`); `go()` takes no argument and starts whatever `j.start(at)` answers: with the page's position `none` it does not read again (Start begins at once, `at` null); in any other state it asks the page for its fix as today (`startAt`, up to ten seconds), and `at` is null when that read came back with none, which begins a named journey and starts nothing for an outing around here (the page's position line says why); the `onLater` prop goes. |
| `src/app/(tabs)/explore.tsx` | The page's `onLater` goes (the card's, the tiles' and the spot's own `walkStart.later` stay). Fetched before it is edited: another session may touch it. |

Not edited: `components/outing/TownsOnTheWay.tsx` (its `onGo(false)` still type-checks against a `go` with no parameter; a stale
parameter and comment, filed `[loop]` low), `useStartWalk.ts` (`later` stays for the card), `AtlasCard.tsx`.

Docs: this spec and plan; `docs/PRODUCT.md` (the outing paragraph names "When I get there" beside Start); `.claude/rules/outing.md` (the
two lines decision 0274 names: "Far places: `startChoice` mirrors `walkToChoice`" and "Start with a far first town passes
`dest: null` ... "When I get there" keeps only the first chapter", reworded as a trap each: they are lines the build makes untrue, not a
rule the loop writes; read by the owner); `docs/research/outing-arrival-start.md`'s `Status:` (built in outing-far-start);
`docs/NATIVE_UNVERIFIED.md` (the session begun in the car with the screen locked, the bar on arrival: `native item add`);
`docs/DEFERRED.md` (`TownsOnTheWay.tsx`'s stale `later` parameter and comment). "Open before the loop": OJ28's and DO6's wording in the
owner's doc.

## Data

No new truth, no cache, no migration, no derivation rule (`SNAP_RULES`, `STREET_CODE`, `LANDING_CODE` untouched). Start already offers
the plan (`planStore`, meta `outing_journey`, taken up by the session that starts within two minutes) and begins with no destination;
nothing here stores more. The plan's two-minute window against a slow first fix: the session takes the plan at its start, not at its
first fix (`planStore.load`), so a fix that comes later does not lose it; the journey check with no position holds it (OF3).

## Tests per criterion

| Id | Test | Name |
|---|---|---|
| OF1 | unit (words): the module holds no `LATER_LABEL`, `laterLine` or `TOO_FAR_LINE`; `startNote` says "Start records from here, toward <Town>." with a position, "Start records toward <Town>." with none, and `START_OFF`'s words when refused; journey `journey`: far from the first town the footer holds `outing-start` and `outing-start-line` and none of `outing-later`, `outing-later-line`, `outing-too-far` (also in the Towns view's footer); with no position the line says "toward" without "here"; Follow this alone while a walk records; whole and 44 pt at 390 and 320 | `OF1: the footer line says where recording begins, with a position, with none and refused` (unit); `OF1: the removed words are gone` (unit); `OF1: far from the first town, and with no position, the footer is Start alone ...` (journey) |
| OF2 | unit, core: `startFor` far named gives `'drive'`; a test of what exists that the bar's hook (`useJourneyBar.ts`) and `useArrival.ts`-style arrival lines import no `feedback`, notifier or speech but guiding's; journey `journey`: after Start no destination is saved (meta `nav` holds none), the bar names the town and says no minutes, speed or time; in the no-position page, a fix inside the first town makes the bar say "<Town> is here." with `journey-walk` "Show the way", still no `nav`, nothing spoken, no notification, no vibration | `OF2: a named first town past 2 km begins the session with the plan and no way on foot` (unit); `OF2: arrival is a line on the bar and nothing else` (unit); `OF2: Start begins at once, routes nothing, ... "<Town> is here."` (journey) |
| OF3 | unit, core: no fix and a named town gives `'drive'`, a near named town with no fix too; no fix and no town gives `'none'`; a fix within 2 km gives `'foot'`; journey `journey` (a second page with no position at all): the page offers Start with "toward" and no "here", Start begins at once, the bar says "Toward North Scituate." alone, and once the first fix is delivered the distance follows | `OF3: with no fix a named first town still begins, near or far, and an outing around here starts nothing` (unit); `OF3: with no position Start begins ...` (journey) |
| OF4 | unit: `walkToChoice` answers as before (near starts, far asks, past `NAV.maxM` is `far`); journeys `startfar` and `journey`: the card's far footer and the far footer at 390 and 320 | `OF4: Explore's far ask is unchanged ...` (unit); `startfar`'s existing check names OF4 beside DO5, DO6; `journey`: `OF4: ...` |

The tests are written first as todos in their own commit (`check:test-first`), each unit test seen failing, then wired. A unit test
seen failing with its wiring reverted: `startFor`'s branches undone; the page's gate on the fix restored (the journey's OF3).

**The existing tests the decision amends** (their assertions pin the behaviour 0274 removes): `outing-journey audit 9`
(`audit.test.ts`: `startChoice`), `audit 17`'s `TOO_FAR_LINE` line, `audit2`'s `laterLine` lines (`audit2.test.ts`), `journeyWords.test.ts`'s
`LATER_LABEL` entry, and `journey`'s `OJ28: far from the first town ...` checks (they asserted `outing-later` and `outing-later-line`).
Each is rewritten to the new behaviour, not deleted; nothing else is touched.

## The testing's size

**Flow** (`docs/TESTING.md`, "Size the testing to the change"): one control and two lines removed from a footer, and what Start does with
no fix. Journeys: `journey` (edited; the largest of the set, about twelve minutes with the added page), `startfar` (its check named
OF4; about one minute) and `launch` (the smoke). Found by grep for the removed ids and words (`outing-later`, `outing-later-line`,
`outing-too-far`, "When I get there" in `scripts/e2e`): only `journey` names the removed ids; `drive`, `startfar`, `openmaps`,
`reminders`, `freelook`, `carousel` and `qol` name the card's, the viewer's and the spot's own "When I get there", unchanged. `outing`
reaches `go` through Start at a fix (unchanged) and is left to CI and the weekly pass, and said so. After pictures at 390 and 320 px of
the far footer (with a position and with none) and of the session's bar with no fix.

## Cost (`.claude/rules/performance.md`)

Nothing per frame, per fix or on a focus. `startFor` is a distance and two branches at one tap. The page's reads are unchanged, and a
Start with the page's position `none` no longer reads once more (up to ten seconds, the button disabled) for a fix that is not coming:
it begins at once. In any other state the read is the same one as today. No harness: device only for the session's first fix.

## What is deferred, and why

`TownsOnTheWay.tsx`'s stale parameter and comment: not edited here, another slice holds that file (`docs/DEFERRED.md`, `[loop]` low).
Everything the entry's "Not in this slice" lists. No criterion is deferred.

## Native paths that will not run on a device

A session begun in the car with the screen locked, its ride kept (R1), and the bar's "<Town> is here." on arrival; a session begun
with no fix (the recorder's first fix on a phone). `docs/NATIVE_UNVERIFIED.md`, "Plan an outing" (new items, `native item add`). The
web build shows all of them but the lock screen.

## Screens and actions (one line each)

| Goal | How often, where | Control | Matrix row | How adjacent apps do it |
|---|---|---|---|---|
| Begin recording the outing now, the drive included | once per far outing, on the page's footer, before setting out | Start (the primary, full width, the one button) | the matrix's "primary action: one, in the thumb zone" (`docs/research/ui-references.md`, section 2) | Google Maps Timeline records the travel once opted in (verified); Polarsteps' tracker is turned on with a trip (unverified); the counter-example for the arrival rule is Apple Reminders' "when I arrive", which fires on arrival and which 0274 refuses |
| Know where recording begins | once, as the person decides | the line over Start, "Start records from here, toward <Town>." | an explanation beside the control it explains (`.claude/rules/ui-patterns.md`, "Found before quiet") | none says it in words; Timeline's opt-in screen names what it keeps |
| Hold a far place for later | not on this page: Explore's card, tiles and spot | "When I get there" (unchanged there) | unchanged | unchanged |

**Where the owner will look first:** the footer of the opened journey, where Start has always been; the second button that is no longer
there. Nothing quieter is chosen: the line over Start is the one that was already there for a named town, now also with no position.
Defaults taken (the owner may overrule): with no position the line says "Start records toward <Town>." (no "here", the steward's 1); with
location refused it is the recorder's existing words (the owner's "Footer says it first", Dec 2).

## Against precedent (decision 0193)

Our shape follows Timeline and Polarsteps in beginning before the arrival. It departs from Timeline in one place, on purpose: nothing
records until the tap (Never, "All-day tracking"). It departs from none in the button count: one.

## For the steward, besides the spec

Check, against `docs/VISION.md`'s Never lines and the persona, the expectation lines this run tests (none is drafted or amended: the
area's four lines wait for the owner, `npm run expectations -- due outing`): E-outing-1 to E-outing-4, none touched by the footer; and
the spec's words: the one line over Start (unchanged for a named town) and its use with no position, "Start records from here, toward
<Town>." where "here" is not yet known.
