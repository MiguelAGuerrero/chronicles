# Pins: the plan (PN1-PN26)

Nov 28, 2026. Read against `origin/main` at `6debdf88`. The spec is `specs/pins/spec.md`. This is for the owner to review before any test or code. The `steward` ran on the first version of the spec and this plan (commit `0f289989`): no breach of a Never, seven drifts, two silences, one tone point, five owner questions. Each is triaged below, and the spec and the draft decision are revised to match.

## The base it lands on

`node scripts/tend.js base map storage layers` (decision 0235), copied:

- `lands on a rough base: map (a change since its sweep added a screen or a control (b9fc26b))`
- `storage is unseen: nothing above low open (never swept)`
- `layers is unseen: nothing above low open (never swept)`

A warning, never a block: the slice builds only its own criteria and takes none of the map's open items on.

## Files to touch

**New, core and shell** (`// @layer` on each, `.claude/rules/functional-core.md`):

| File | Layer | Holds |
|---|---|---|
| `src/lib/myPins/core.ts` | core | `StoredPin` (id, lat, lon, set_at, name or null), `newPin`, `pinName` (the 80-character trim, empty to null), `pinSetLine` (within six whole local days the part of the day, `resurface/context` `dayPartLine`; after that the date, "Set 12 Nov", with the year when it is not this one), `groupMyPins` (screen-distance merge, no count, by `metersPerPixel` and `PIN_GROUP_PX`), `pinSpoken` ("Your spot, set Tuesday evening. Open", "Your spots here. Open"), `pinsBox` (the bounds for the far-pin action, clamped to one world view), `pinOffered` (host, zoom, asking, recording, onMark), `pressOnMark` (a press inside a "?"'s drawn head or on a place's dot, from the positions the host draws and the head radius in pixels at the zoom), `pinGo` (the card's way to go per host, on `walkToChoice`), `pinHandoff` (the neutral label), the words (`PIN_THIS_SPOT`, `YOUR_SPOT`, `NOTHING_PINNED`, `SHOW_WHERE_MY_PINS_ARE`, `PINNED_ON`, the failure line), `placeTurnsOn` (PN10) |
| `src/lib/myPins/shell.ts` | shell | a factory over `ports` (`db`, `clock`, `id`): `place`, `rename`, `remove` (through the deletion pill), `list`, a change notice for the hooks; every write one call to the Db |
| `src/lib/myPins/index.ts` | shell | the app instance views call |
| `src/lib/myPins/useMyPins.ts` | view hook | reads `listPins` only while the layer is on (PN24), re-reads on the change notice, hides ids a delete is waiting on (`useDeletions`), hands a map its groups |
| `src/components/MyPinView.tsx` | view | the pin's mark (plain ink, no number), used by both maps as `CapturePinView` is |
| `src/components/PinActions.tsx` | view | the card's body shared by the three hosts: title, set line, the way to go, Open in Maps, Rename (the inline field), Remove, Close, and the failure line with Retry |

**Changed:**

- `src/lib/layers/registry.ts`: a `pins` entry (`name: 'My pins'`, `defaultOn: false`, legend "A spot you pinned", swatch `pin`); `SwatchKey` gains `pin`. `src/components/LayersControl.tsx`: the swatch, and the row's one action (Show where my pins are / "Nothing pinned."). `layers/state.ts` needs no change: a missing key reads as the default (off).
- `src/components/map/types.ts`: props `ownPins?: PinGroup[]`, `onOwnPinPress?`; `WalkMap.web.tsx` (DOM Markers through `react-dom/client`, as `CapturePinView`; a `data-pins` attribute of ids joined with `|`, as `data-past`, with no role or aria) and `WalkMap.native.tsx` (`Marker`, its own `onPress`, as `.claude/rules/pins.md` says); the tap order puts a moment's pin over a pin (PN14).
- The three hosts, from the code (`grep -rn "onLongPress" src --include=*.tsx`): `src/app/walk.tsx` (the `spot` card, around `Route here`, `spot-way-back`, `spot-handoff`: the Pin this spot button and the pin's card), `src/app/(tabs)/explore.tsx` (`atlas-spot`, around `look-here`, `spot-walk-now`, `walk-here`, `spot-maps`; `spotCanOpenInMaps` is the zoom gate PN2 reuses through `pinOffered`; **`SPOT_H` (68) and `SPOT_GO_H` (52) and the back pill's `bottom`, and `mapPad`, follow the card's new height, PN26**), `src/components/walk/useReady.tsx` (the ready map: the pin's card only; its long press stays NV23's destination). Each host passes `pinOffered` the positions of the "?"s and place dots it draws, so a press on one offers no Pin this spot (PN25). Not touched: `src/app/(tabs)/index.tsx` (Chronicle's map, PN2), `OutingPage.tsx`, the replay, a day.
- `src/lib/db/types.ts` (the `Db` interface: `addPin`, `renamePin`, `deletePin`, `listPins`), `src/lib/db/migrations.ts`, `src/lib/db/sqliteStore.ts` (through the single write queue), `src/lib/db/index.web.ts` (IndexedDB), `src/lib/__tests__/fakes/memoryDb.ts`.
- `src/lib/deletion/{core,pending,runner}.ts` and `index.ts`: a `pin` kind (see Data).
- `src/lib/backup/core.ts` (`STORES.pin`, `FILE.pins`, the reader and the version) and `backup/shell.ts` (the writer and the restore).
- `scripts/features.js`: a feature row `my-pins` (sources `src/lib/myPins/**`, `src/components/{MyPinView,PinActions}.tsx`; folder `src/lib/__tests__/my-pins/`; journey `pins`; spec `pins`; its rule `.claude/rules/my-pins.md`, written at build) and `IN_PROGRESS` while building. For this planning commit the spec is claimed under the `map` feature so the map of the tree holds; the build moves it.
- Docs at the end: `docs/PRODUCT.md`, `docs/ARCHITECTURE.md` (data model, codemap), `.claude/rules/map.md` and `backup.md` (a line each), **`.claude/rules/layers.md` (the panel line "holds switches and status lines only" amended for the one action, and My pins named as off by default, placing turns it on)**, **`.claude/rules/deletion.md` (a pin is the walker's own place, not part of a walk: deleting a walk leaves it, and the confirm and pill say nothing of it)**, `docs/DEFERRED.md` and `docs/NATIVE_UNVERIFIED.md` through `npm run records`, the decision record below, and VISION.md's Shapes and Precedents rows, which are the owner's to make.

## Data

**New truth, one table.** A pin is the walker's own record (`docs/VISION.md`, Always: moments and the trace are truth; this is the same), never derived.

- **SQLite migration 32** (the 32nd entry of `MIGRATIONS`; 31 stand today; the build confirms against `PRAGMA user_version`):
  `CREATE TABLE pin (id TEXT PRIMARY KEY, lat REAL NOT NULL, lon REAL NOT NULL, set_at INTEGER NOT NULL, name TEXT);`
  No index (n is tens; the whole table is the read). No existing migration is edited.
- **IndexedDB `VERSION` 24** (23 today, `src/lib/db/index.web.ts`): an `oldVersion < 24` step that creates the `pin` object store (`keyPath: 'id'`), guarded, never an unconditional `createObjectStore`.
- **No walk id** (spec, Open 6). A pin holds its point, its time and a name or none.
- **Db methods, narrow** (`.claude/rules/performance.md`): `addPin(pin)`, `renamePin(id, name | null)`, `deletePin(id)` (a missing id is a no-op), `listPins()`. `listPins` is the whole table by design: the layer draws every pin, and n is tens. No other method reads it. All three writes go through the one queue.
- **The Db contract** (`src/lib/__tests__/dbContract.ts`, held to both stores by `storage/db.contract.test.ts`; the memory fake is a third): add, rename, delete, list; the same row back; delete of a walk leaves pins (PN8).
- **Remove with Undo goes through the existing pill** (decision 0113): `DeleteSpec` gains `{ type: 'pin'; pinId }`, `DeleteKind` gains `'pin'`, `toastText` says "Pin removed", `dismissLabel` says "Close, it stays removed", the runner calls `db.deletePin`, `PendingJob.ids` is `[pinId]` so every map hides it at once, and a relaunch resumes it (`saved.ts`). The alternative, a private Undo in the pin layer, was rejected: one pill for every delete is the app's pattern and starting another delete flushes the last. The cost is that the change reaches `lib/deletion` and its tests. The steward found this part fine.
- **Backup** (`.claude/rules/backup.md`, BK3, BK4, BK14): `STORES.pin = { kept: 'backup', file: 'pins.json', why: 'a pin is the walker's own record' }`; `FILE.pins`; the writer lists pins, the reader reads `pins.json` as none when absent; `withoutPending` drops a pin waiting in Undo. **`BACKUP_VERSION` becomes 2** with `UPGRADES[1]` (reads a v1 file as v2 with `pins: []`) and a frozen v2 sample beside `fixtures/backup-v1.zip`, its sha-256 pinned; the v1 sample still reads. (Spec, Open 13.) A new table fails `npm test` until classified, so this cannot be skipped. Any hand-over or restore word that names pins carries no number (PN7).
- **No new meta key.** The layer is a boolean in `map_layers` (0260), already `backup`; a missing key reads as off.
- **No cache, no derived data**: `SNAP_RULES`, `STREET_CODE`, `LANDING_CODE` and `purgeDerived` are untouched (PN6).

## Tests, by criterion

Folder `src/lib/__tests__/my-pins/` (a new feature, `scripts/features.js`) unless named. Every test is committed as a `todo` first and named by its id.

| Id | File and name |
|---|---|
| PN1 | journey `pins`: "PN1 long press on Explore and on the walk offers Pin this spot, one tap keeps a pin and closes the card"; the finding criterion is a check that reads the card's visible words and glyph, never its test id |
| PN2 | `core.test.ts` "PN2 pinOffered: Explore at zoom 12 and over, not asking; the walk recording; nothing else" and the journey: absent on the ready map's long press (it still sets the destination), on Chronicle's map card, on a town's and a place's card |
| PN3 | journey `pins`: "PN3 the capture stack is visible with every spot-card action shown, at 390 and 320 px, on the screens that have it" |
| PN4 | `core.test.ts` "PN4 a StoredPin has exactly id, lat, lon, set_at, name" (a shape test: the keys) |
| PN5 | `isolation.test.ts` "PN5 no module of presence, explore, outing, landing, areas, atlas, discovery or nav imports myPins; no Chronicle, replay, day or outing component imports the pin hook or view; the pin card's props hold no place"; `navigation/wayBack.test.ts` "PN5 wayBackTarget takes the trace and the hand-set spot and no pin: its parameter type has no pin field" |
| PN6 | `dbContract.ts` "PN6 addPin, renamePin, deletePin, listPins: the same row back, in both stores"; `storage/pinMigration.test.ts` "PN6 migration 32 on a database holding walks and moments; version 24 upgrades from 23 without touching a store"; `core.test.ts` "PN6 a derivation-code bump and purgeDerived do not touch pins" over `DERIVED_STORES` |
| PN7 | `backup/core.test.ts` "PN7 pin is classified backup (BK3)", "PN7 a v1 file reads through UPGRADES[1] with no pins", "PN7 the frozen v2 sample reads its pins"; `backup/shell.test.ts` "PN7 a restore returns pins with their points, names and times", "PN7 a pin waiting in Undo is left out (BK14)" and "PN7 no backup word that names pins holds a digit" |
| PN8 | `dbContract.ts` "PN8 deleteWalk and deleteMoments leave pins, both stores"; `deletion/pins.test.ts` "PN8 a walk's confirm and pill words say nothing of pins" |
| PN9 | `layers/layers.test.ts` "PN9 the registry has pins, off by default, listed on every map, legend in words with no digit"; "PN9 a map_layers saved before it reads pins as off"; `shell.test.ts` "PN9 no read of listPins while the layer is off (PN24)"; journey `layers` (a row in the panel) |
| PN10 | `core.test.ts` "PN10 placeTurnsOn: placing with the layer off turns it on, and only then is Pinned. My pins is on. said, politely, to a screen reader; with it on nothing is said"; journey `pins` |
| PN11 | journey `pins`: reads the mark's colour (not the accent, not the found green), its shape, and that no text is drawn; pictures read at 390 and 320 (the UI review) |
| PN12 | `core.test.ts` "PN12 groupMyPins merges within PIN_GROUP_PX at the zoom, never gives a count, is the same whatever the order"; journey `pins`: a merged pin zooms, a single opens its card |
| PN13 | `isolation.test.ts` "PN13 only Explore's, the ready and the walk map pass ownPins"; journey `pins` reads `data-pins` (ids) on each map's container and finds none on the replay, a day and Chronicle's map; a check that the attribute carries no role or aria |
| PN14 | `map/tapHandlers.test.ts` "PN14 where a moment's pin stands over a pin the moment's pin takes the tap"; journey `pins`: the dot, route and stack are not covered |
| PN15 | `core.test.ts` "PN15 pinSpoken is Your spot or the name, when set and Open; a merged pin says Your spots here with no digit or count word"; "PN15 neither name matches a moment pin's pattern, beside a moment's group" |
| PN16 | `core.test.ts` "PN16 the card has the name or Your spot, a set line (the part of the day within six whole local days, then 12 Nov, with the year when not this one), and nothing of a photo, note, kind, count or Walk back here"; journey `pins` per host |
| PN17 | `core.test.ts` "PN17 pinGo: the walk routes; Explore asks past 2 km or with no fresh fix and starts near; the ready map sets the destination; nothing watches arrival" (over `walkToChoice`) |
| PN18 | `core.test.ts` "PN18 pinHandoff carries the neutral label, never the name" |
| PN19 | `core.test.ts` "PN19 pinName trims, caps at 80, turns empty into none, never invents a name"; journey `pins`: Done keeps, Cancel keeps the old, a 16 px field on the web |
| PN20 | `deletion/pins.test.ts` "PN20 a pin remove hides at once, Undo brings back the same pin, Close stores the delete, a relaunch resumes it"; journey `pins`: the pill and the pin hidden on every map |
| PN21 | `shell.test.ts` "PN21 a failed addPin or renamePin keeps nothing and says Couldn't pin that. Try again.; Retry writes once" over `fakePorts()` with the failable Db |
| PN22 | `core.test.ts` "PN22 pinsBox holds every pin including far ones and never asks for more than one world view; none gives Nothing pinned. and no box"; journey `layers` or `pins`: the action fits the map and changes no layer |
| PN23 | `core.test.ts` "PN23 no pin word holds a digit that counts pins or a count word, or says visited, done, near, passed, left, remaining or yet; a date is allowed" (over every string the module exports and every accessible name); `isolation.test.ts` "PN23 nothing in myPins imports location, notify or the recorder" |
| PN24 | `shell.test.ts` "PN24 listPins is not called while the layer is off; no write but by place, rename, remove"; `check:vision` for no new host |
| PN25 | `core.test.ts` "PN25 canPinFrom accepts only a pressed point (a place, star, town or area card, search result: no)"; "PN25 pressOnMark: a press inside a drawn '?' head or on a place's dot offers no Pin this spot, one a head's width beside it does"; journey `pins`: a long press on a "?" offers Route here and no Pin this spot |
| PN26 | journey `pins`: at 390 and 320 px on Explore, the walk and the ready card with every action shown: no label wraps, the box meets neither the stack, the pills, the back pill nor the Layers button, each button one tap, Pin this spot secondary; with Rename's field focused the card and keyboard clear the stack's reachable row; pictures read; `explore` unit "PN26 the back pill and mapPad follow the card's height" |

No criterion is phone-only, so nothing goes in `UNTESTED` as `device:`. The native paths are listed below.

## The testing's size (decision 0223)

**Flow**: a screen stores and reads back (pins survive a reload), and the wiring spans three screens, the layer and the deletion pill. Nothing is removed or renamed (`grep -ln` of `atlas-spot`, `spot-way-back`, `spot-handoff`, `go-here` and `walk-here` finds `atlas`, `carousel`, `dense`, `drive`, `freelook`, `launch`, `openmaps*`, `qol`, `snap`, `tabs`, `walk`; none holds a changed id), so those are not rerun; Explore's card grows (PN26), so `atlas` is the one neighbour I would add if the pictures show the back pill moving. The set: `pins` (new, run alone until green, then the set; about 3 minutes, inferred from `ready` and `where` at 2), `layers` (about 1, a row added), `reload` (about 1, pins kept across it), `deletion` and `backup` (not in the measured table; inferred 2 each). About 9 minutes in all, a long way inside `check:affected`'s list for `map` (`qol` 11, `palette` 6.5), which 0223 says not to run for wiring a unit test proves. `npm test` runs at every size.

## Cost (`.claude/rules/performance.md`)

- **n:** pins are tens, a hundred at the outside, written only by the walker's tap. One `listPins` when the layer is on and the map mounts, and again on a change notice; never per fix, per frame or per tab focus.
- **Drawn:** DOM Markers on web and `Marker`s on native, like capture pins (tens to hundreds), drawn only inside `pinDrawBox` (`lib/pins.ts`'s cull). Grouping runs on the map's `view`, which updates only when zoom moves 0.05 or latitude 0.01 degrees, so it is not per frame; its cost is n times the groups, at most a few thousand comparisons. `pressOnMark` runs once per long press over the marks the host already holds.
- **The harness:** a `perfCount` key `pins:send` counted under `window.__perf`, and the `walk` journey's render budget (about 2.5 a second in its busy window) must still hold with ten pins. **Native: device only**, listed in `docs/NATIVE_UNVERIFIED.md`.
- No cost already in `docs/DEFERRED.md` is reopened.

## Every control, from the matrix (`docs/research/ui-references.md` section 2)

| Goal | How often, where | Control | Row | Adjacent apps |
|---|---|---|---|---|
| Keep this spot | Occasional, on a map, one hand, often mid-walk | A secondary button on the long press's card: **Pin this spot**, a pin glyph, a word; not offered on a "?" or a place's dot | 4 (a shortcut on an item by touch and hold) | Apple, Google and Organic Maps all keep a point from a long press |
| Open a pin I made | Occasional, on the map | A tap on its mark opens its card in the long press card's place | 4 | Apple and Google open a card from the pin |
| Go there | Occasional | The card's way to go (Route here on the walk; Walk here, then Start now or When I get there, on Explore; the destination on the ready map) | 4 | Apple and Google: Directions |
| Name it | Rare | **Rename**, which swaps the title for a one-line field with Done and Cancel in the card; the keyboard stays clear of the stack (PN26) | 17 (a short text) and 3 (a rare secondary action) | Google: Label; Organic Maps: a name |
| Remove it | Rare | **Remove**, no confirm, the deletion pill's Undo until used or dismissed | 7 and 10 (an undoable delete; a visible Undo) | none records a persistent Undo; recorded counter-example: Apple's "one pin unless saved" |
| See them or hide them | Rare, a setting | A switch row in the Layers panel, off by default; placing a pin turns it on | 14 (a switch in a list row) | Google and Apple show a saved point until it is removed |
| Find a far one | Rare, a trip | **Show where my pins are** in that row: one quiet action; the panel rule is amended for it | 3 | Google's Labeled list; Apple's library: both are lists |
| Hear a failure | Rare | An inline line in the card, with Retry | 21 (a failure inline) | the usual |
| Know there is none | Rare | "Nothing pinned." in the row | 19 (a passive status) | the usual |
| Close the card | Constant | The card's Close | 23 | the usual |

**Against precedent** (decision 0193): every adjacent app keeps pins in a list and most count them. Chronicles keeps none and counts none, for the vision's reasons (Who it is for; Never, tallies, "a card or screen that lists"; Counts are words). A departure with a cost, recorded in the decision: a pin far away, or a stale one, is found only by looking at the map or through the far-pin action. That is why the action is in the plan, and why a list may later be asked for through the gate.

**Where the owner will look first, and the quiet defaults** (`.claude/rules/ui-patterns.md`, "Found before quiet"):

- They know the long press already (Route here, Walk back here), so **Pin this spot** sits on that card, labelled in words with a glyph, a secondary button beside Open in Maps.
- The pin's mark is small and plain ink; its name is on its card only. **Defaults I took that make a control quieter, for the owner to overrule:** no name on the map (spec Open 11); no automatic name ("Your spot"); the layer is off until the first pin turns it on; the far-pin action is a text action beneath the switch, not a button on the map; "Nothing pinned." is a quiet line; placing a pin is not announced on screen (the pin appearing is the result) and the layer turning on is said only to a screen reader.

## Deferred (to `docs/DEFERRED.md` at build, by `npm run records`)

A pin as a stop of the outing journey, which carries the criteria in the spec's PN-D1 (never numbered, ticked or marked passed; ordered only by 0213's rule; no "left" or "done"; read through the gate again, 0161's guard); a pin on Chronicle's map; a pin set from the ready map's destination, or a card on its long press (changes NV23's flow); a list of pins; a note, photo or reminder on a pin; a pin's walk id; a name drawn on the map; sharing a pin; Walk back here on a pin's card; a pin from a place (never: PN25).

## Native paths that will not run on a device (to `docs/NATIVE_UNVERIFIED.md` at build)

The pin's `Marker` and its `onPress` on iOS and Android (including a merged pin's zoom and the redraw when a pin is added or removed); the long press's card with the extra button and Rename's field and keyboard at 320 px; SQLite migration 32 on a real database (the harness runs it on `node:sqlite`); the deletion pill with the new kind; a backup file with `pins.json` through the share sheet; the screen reader's "Pinned. My pins is on." and the pin names. Native has never run on a device.

## The steward's findings, triaged

The steward ran on `0f289989`. I checked each claim against the code, the rules and the history before taking it. **None is rejected.** Where I adapted, it says so.

| # | Finding | Triage |
|---|---|---|
| S1 | The draft amendment is narrower than the record it amends; 0274 and a research page still cite 0121's "no pins that are not moments" | **Accepted, verified.** 0121's Context does say the gate shaped it as "no waypoints (a list to work through, and pins that aren't moments)", so my earlier reading (DW11-scoped only) was incomplete. 0274 line 29 and `outing-arrival-start.md` row F cite it, as the steward says. Who wrote it, from git: commit `b1075e7e` (Claude, Nov 10, "the owner's calls … decision 0109") wrote the Context sentence and the Decision bullet, which sits under "The owner's calls"; the drive-then-walk spec's own list of the owner's calls has no such line; the owner's words that day were "Fix it with waypoints, or with a choice of the walk-back point". The draft quotes the Context sentence, says exactly that, says the owner on Nov 28 reversed it, and adds a bullet for 0274 and row F. Spec Vision, Touches. |
| S2 | "Earn, thinly" does not hold by VISION's own question; a feature serving none is flagged, not dressed up | **Accepted.** Spec `Verb: none`, verdict `out` unless the owner ratifies (the gate's rule: none is grounds for out unless a decision says otherwise); "earn, thinly" removed and not offered as a precedent. Open 1 (Q1); the decision records the exception as the owner's own want, not a precedent. |
| S3 | PN25 lets a long press on a "?" pin the point, a permanent to-do of what is left to find; "carries nothing of the place" passes while the point is the leak | **Accepted** (0237, 0230, 0115 verified). **PN25** now offers no Pin this spot on a press inside a "?"'s drawn head or on a place's dot; PN5 adds that a pin's card and drawing never read what stands under it. **A limit I state, not hide:** the guard is at the gesture; a press a few metres beside a "?" still pins, and nothing reads a pin against places, so nothing depends on it. Open 2 (Q2). |
| S4 | Use 2 overlaps Walk me back and DW7; "target is never a pin" is untestable without a rule | **Accepted, option (b).** A pin's use is going to it; the card has no Walk back here (PN16); PN5 says `wayBackTarget` takes the trace and the DW7 spot and no pin, testable as a parameter type. The case stays as the owner named it, worded as the pin keeping the spot beyond the walk or where no ride was recorded. Open 4, 5 (Q4, Q5). |
| S5 | "Show them all" implies a complete set; "No pins yet" invites the next; the panel rule says switches and status lines only | **Accepted** (the rule line verified in `layers.md`). **PN22**: "Show where my pins are", "Nothing pinned.", no zoom past one world view, no layer changed; `layers.md` amended at build. |
| S6 | With no list and no clear-all, stale pins can only be found by panning; "Set Tuesday evening" is ambiguous for old pins | **Accepted.** **PN16**: past six whole local days the set line is the date ("Set 12 Nov", the year when not this one); **PN23** reads "no digit that counts pins" so a date is allowed; the cost is recorded in the decision and the spec (a list may be asked for later, through the gate). |
| S7 | 320 px and the keyboard are not covered; Explore's back pill is placed from `SPOT_H` and `SPOT_GO_H` | **Accepted** (both constants verified at 68 and 52; the 320 rule at `ui-patterns.md` line 55). **New PN26**; the plan names the geometry change in `explore.tsx`. |
| S8 | "My pins" on by default is a second exception beside Places and redundant, since placing turns it on | **Accepted** (`layers.md` and 0097 verified). **PN9** default off; **PN10** placing turns it on. **Adapted:** the steward asks that the silent switch of a stored setting be said; a visible confirmation for a routine act is what the matrix's row 20 warns against, so it is said once, politely, to a screen reader only. |
| S9 | The outing-journey use is where the list arrives | **Accepted.** The spec's PN-D1 and the deferred list carry the criteria the future entry must meet; until then PN23's "no left, remaining or yet" holds for pins. |
| S10 | A pin outliving a walk's deletion goes into the backup with no word; the vision's silence is used as permission; 0161 covers a mark on a moment, not a free-standing one | **Accepted.** **PN8** says the confirm and pill say nothing of pins; `deletion.md` and the decision say a pin is the walker's own place, not part of a walk; the spec no longer leans on 0161 as permission (it is the precedent for the guard only) and puts the question to the owner (Open 1, 3). |
| S11 | "Pinned spot" is a third name; "Pins here" collides with a moment's pin; `data-pins` is a hidden count; backup words | **Accepted.** An unnamed pin is "Your spot" (PN15, PN16, PN18's neutral label is the same word); a merged pin says "Your spots here", with a test beside a moment's group; `data-pins` holds ids joined as the existing `data-past` does (verified at `WalkMap.web.tsx`), with no role or aria (PN13); backup words name pins with no number (PN7). |

**Checked by the steward and fine:** Remove through the deletion pill with a persistent Undo (0113, matrix rows 7 and 10); Open in Maps with the neutral label (0058); the backup (`pins.json` leaves only by the share tap; the v2 bump with a refusal in words on older apps).

## The 0121-amending decision (draft; written only when the owner approves this plan)

> **# 0277. A pin is the walker's own mark; 0121's "no waypoints, pins or lists" does not stand against it**
>
> Date: 2026-11-28 · Status: accepted · Area: map, layers, navigation, vision · Amends [0121](0121-drive-there-walk-back.md) (its "No waypoints, pins or lists") and [0274](0274-a-far-outing-starts-with-the-drive.md) (its citation "0121: no pins that are not moments")
>
> (The number is the next free one when the owner approves; a parallel slice may take 0277, as 0231 and 0234 did.)
>
> ## Context
> 0121's Context says of Nov 10: "They proposed waypoints, or a choice of the walk-back point. The vision gate judged it **aligned if reshaped**: no waypoints (a list to work through, and pins that aren't moments), and the walk-back point found from the trace". So the line was the gate's reshaping, partly against "pins that aren't moments", and the owner chose the second option. The record carried it as a bullet, "No waypoints, pins or lists", under "The owner's calls", though the drive-then-walk spec's list of the owner's calls has no such line and the owner's own words that day proposed waypoints; the spec's DW11 scoped it to the walk-back point ("No pin, ring, list or saved place marks the walk-back point"). Commit `b1075e7e` (an agent, Nov 10) wrote the record. The line is not in `docs/VISION.md`. 0209 (Nov 17) amended other parts of 0121; 0274 (Nov 27) and `docs/research/outing-arrival-start.md` (row F) cited it as "no pins that are not moments". The owner, Nov 28, after an audit of where it came from: "there are cases where I would want to pin certain locations on the map … a waypoint has been misinterpreted." **The owner on Nov 28 reversed it for the walker's own pins.**
>
> ## Decision
> The owner's calls, Nov 28:
> - **A pin the walker makes is allowed** (`specs/pins`, PN1-PN26): a point they press and keep, local, theirs, not a moment, drawn as a layer, off like the others until the first pin turns it on, with no list, count, progress, "visited" or watching, named only in their own words ("Your spot" until then), made only from a pressed point and never on a "?" or a place's dot.
> - **0121's DW11 stands for the walk-back point**: Walk me back's target is never a saved or drawn pin, no list marks it, and `wayBackTarget` takes no pin as input. No pin is made by the walk-back point.
> - **0274's "Not a mark at each stop" stands for the replay's drive**: no mark of its own on the dashed ride. Its citation of 0121 is read as this record. A pin is a mark the walker makes, never one the replay or the outing draws.
> - **Nothing about a place, a route or a recommendation reads a pin** (0161's guard); any feature that does, the outing journey taking a pin as a stop first, goes through the gate again and carries `specs/pins`' PN-D1.
> - **A pin is the walker's own place, not part of a walk**: deleting a walk, its media or a moment leaves it, and the delete says nothing of it (`.claude/rules/deletion.md`).
> - **A feature of none of the three verbs, ratified as an exception** (if the owner so rules, Q1): a pin raises nothing the app tells the walker and brings no moment back; it is the owner's own want, the where-to-go half of Navigate. Not a precedent for other features that serve none.
> - **No list of pins, no automatic end, and the cost accepted**: with no list and no clear-all, a stale pin is found on the map or through "Show where my pins are". The owner may later ask for a list, through the gate.
>
> ## Consequences
> - Migration 32, IndexedDB 24, a `pin` table in the backup (format 2), a `pin` kind in the deletion pill, a "My pins" layer (off by default), the panel's one action row (`layers.md` amended), the long press card's Pin this spot on Explore and the walk.
> - VISION.md (the owner's to edit): a Shapes row, "A pin you place on the map | aligned if reshaped, as the owner's recorded exception | a point of your own, a layer, no list or count, not a moment, never on a '?', not read about a place (0161)"; a Precedents row for this record.
> - Native: nothing here has run on a device.

## Owner decisions needed

Fifteen, each recommended in the spec's "Open for the owner" and written into the criteria as recommended. The steward's five first:

1. **Q1, a feature of none of the three verbs:** ratify as a recorded exception, not a precedent (recommended), or drop it.
2. **Q2, a pin on a "?":** no (recommended).
3. **Q3, a pin outliving its walk:** yes, said in the decision and `deletion.md` (recommended).
4. **Q4, an end for a car-park pin, and Walk back here on a pin's card:** neither (recommended); Remove is the end.
5. **Q5, where I parked:** served first by Walk me back's trace read, the pin keeping it beyond the walk or where no ride was recorded (recommended).

Then, updated: no walk id (6); the layer **off** by default, placing turns it on (7, changed from on); offered on Explore's and the walk's cards only (8); "Show where my pins are" kept (9); no list (10); no name on the map (11); an unnamed pin is "Your spot" (12, changed from "Pinned spot"); backup version 2 (13); the mock-up `Not needed` (14); the deferred set with PN-D1 (15). Beyond those: the decision's number and wording above, and VISION.md's rows, which only the owner makes.
