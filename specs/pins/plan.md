# Pins: the plan (PN1-PN25)

Nov 28, 2026. Read against `origin/main` at `6debdf88`. The spec is `specs/pins/spec.md`. This is for the owner to review before any test or code. **The `steward` was not run**: this was written by a fork, which cannot spawn agents; the parent runs it on the spec and this plan and triages its findings into the "The steward" section below.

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
| `src/lib/myPins/core.ts` | core | `StoredPin` (id, lat, lon, set_at, name or null), `newPin`, `pinName` (the 80-character trim, empty to null), `pinSetLine` ("Set Tuesday evening", from `resurface/context` `dayPartLine`), `groupMyPins` (screen-distance merge, no count, by `metersPerPixel` and `PIN_GROUP_PX`), `pinSpoken` ("Pinned spot, set Tuesday evening. Open", "Pins here"), `pinsBox` (the bounds for Show them all), `pinOffered` (host, zoom, asking, recording), `pinGo` (the card's way to go per host, on `walkToChoice`), `pinHandoff` (the neutral label), the words (`PIN_THIS_SPOT`, `PINNED_SPOT`, `NO_PINS_YET`, `SHOW_THEM_ALL`, the failure line), `placeTurnsOn` (PN10) |
| `src/lib/myPins/shell.ts` | shell | a factory over `ports` (`db`, `clock`, `id`): `place`, `rename`, `remove` (through the deletion pill), `list`, a change notice for the hooks; every write one call to the Db |
| `src/lib/myPins/index.ts` | shell | the app instance views call |
| `src/lib/myPins/useMyPins.ts` | view hook | reads `listPins` only while the layer is on (PN24), re-reads on the change notice, hides ids a delete is waiting on (`useDeletions`), hands a map its groups |
| `src/components/MyPinView.tsx` | view | the pin's mark (plain ink, no number), used by both maps as `CapturePinView` is |
| `src/components/PinActions.tsx` | view | the card's body shared by the three hosts: title, set line, the way to go, Open in Maps, Rename (the inline field), Remove, Close, and the failure line with Retry |

**Changed:**

- `src/lib/layers/registry.ts`: a `pins` entry (`name: 'My pins'`, `defaultOn: true`, legend "A spot you pinned", swatch `pin`); `SwatchKey` gains `pin`. `src/components/LayersControl.tsx`: the swatch, and the row's one action (Show them all / "No pins yet"). `layers/state.ts` needs no change: a missing key reads as the default (on).
- `src/components/map/types.ts`: props `ownPins?: PinGroup[]`, `onOwnPinPress?`; `WalkMap.web.tsx` (DOM Markers through `react-dom/client`, as `CapturePinView`) and `WalkMap.native.tsx` (`Marker`, its own `onPress`, as `.claude/rules/pins.md` says); the tap order puts a moment's pin over a pin (PN14).
- The three hosts, from the code (`grep -rn "onLongPress" src --include=*.tsx`): `src/app/walk.tsx` (the `spot` card, around `Route here`, `spot-way-back`, `spot-handoff`: the Pin this spot button and the pin's card), `src/app/(tabs)/explore.tsx` (`atlas-spot`, around `look-here`, `spot-walk-now`, `walk-here`, `spot-maps`; `spotCanOpenInMaps` is the zoom gate PN2 reuses through `pinOffered`), `src/components/walk/useReady.tsx` (the ready map: the pin's card only; its long press stays NV23's destination). Not touched: `src/app/(tabs)/index.tsx` (Chronicle's map, PN2), `OutingPage.tsx`, the replay, a day.
- `src/lib/db/types.ts` (the `Db` interface: `addPin`, `renamePin`, `deletePin`, `listPins`), `src/lib/db/migrations.ts`, `src/lib/db/sqliteStore.ts` (through the single write queue), `src/lib/db/index.web.ts` (IndexedDB), `src/lib/__tests__/fakes/memoryDb.ts`.
- `src/lib/deletion/{core,pending,runner}.ts` and `index.ts`: a `pin` kind (see Data).
- `src/lib/backup/core.ts` (`STORES.pin`, `FILE.pins`, the reader and the version) and `backup/shell.ts` (the writer and the restore).
- `scripts/features.js`: a feature row `my-pins` (sources `src/lib/myPins/**`, `src/components/{MyPinView,PinActions}.tsx`; folder `src/lib/__tests__/my-pins/`; journey `pins`; spec `pins`; its rule `.claude/rules/my-pins.md`, written at build) and `IN_PROGRESS` while building. For this planning commit the spec is claimed under the `map` feature so the map of the tree holds; the build moves it.
- Docs at the end: `docs/PRODUCT.md`, `docs/ARCHITECTURE.md` (data model, codemap), `.claude/rules/{map,layers,deletion,backup}.md` (a line each), `docs/DEFERRED.md` and `docs/NATIVE_UNVERIFIED.md` through `npm run records`, the decision record below, and VISION.md's Shapes and Precedents rows, which are the owner's to make.

## Data

**New truth, one table.** A pin is the walker's own record (`docs/VISION.md`, Always: moments and the trace are truth; this is the same), never derived.

- **SQLite migration 32** (the 32nd entry of `MIGRATIONS`; 31 stand today; the build confirms against `PRAGMA user_version`):
  `CREATE TABLE pin (id TEXT PRIMARY KEY, lat REAL NOT NULL, lon REAL NOT NULL, set_at INTEGER NOT NULL, name TEXT);`
  No index (n is tens; the whole table is the read). No existing migration is edited.
- **IndexedDB `VERSION` 24** (23 today, `src/lib/db/index.web.ts`): an `oldVersion < 24` step that creates the `pin` object store (`keyPath: 'id'`), guarded, never an unconditional `createObjectStore`.
- **No walk id** (spec, Open 1). A pin holds its point, its time and a name or none.
- **Db methods, narrow** (`.claude/rules/performance.md`): `addPin(pin)`, `renamePin(id, name | null)`, `deletePin(id)` (a missing id is a no-op), `listPins()`. `listPins` is the whole table by design: the layer draws every pin, and n is tens. No other method reads it. All three writes go through the one queue.
- **The Db contract** (`src/lib/__tests__/dbContract.ts`, held to both stores by `storage/db.contract.test.ts`; the memory fake is a third): add, rename, delete, list; the same row back; delete of a walk leaves pins (PN8).
- **Remove with Undo goes through the existing pill** (decision 0113): `DeleteSpec` gains `{ type: 'pin'; pinId }`, `DeleteKind` gains `'pin'`, `toastText` says "Pin removed", `dismissLabel` says "Close, it stays removed", the runner calls `db.deletePin`, `PendingJob.ids` is `[pinId]` so every map hides it at once, and a relaunch resumes it (`saved.ts`). The alternative, a private Undo in the pin layer, was rejected: one pill for every delete is the app's pattern and starting another delete flushes the last. The cost is that the change reaches `lib/deletion` and its tests.
- **Backup** (`.claude/rules/backup.md`, BK3, BK4, BK14): `STORES.pin = { kept: 'backup', file: 'pins.json', why: 'a pin is the walker's own record' }`; `FILE.pins`; the writer lists pins, the reader reads `pins.json` as none when absent; `withoutPending` drops a pin waiting in Undo. **`BACKUP_VERSION` becomes 2** with `UPGRADES[1]` (reads a v1 file as v2 with `pins: []`) and a frozen v2 sample beside `fixtures/backup-v1.zip`, its sha-256 pinned; the v1 sample still reads. (Spec, Open 8.) A new table fails `npm test` until classified, so this cannot be skipped.
- **No new meta key.** The layer is a boolean in `map_layers` (0260), already `backup`.
- **No cache, no derived data**: `SNAP_RULES`, `STREET_CODE`, `LANDING_CODE` and `purgeDerived` are untouched (PN6).

## Tests, by criterion

Folder `src/lib/__tests__/my-pins/` (a new feature, `scripts/features.js`) unless named. Every test is committed as a `todo` first and named by its id.

| Id | File and name |
|---|---|
| PN1 | journey `pins`: "PN1 long press on Explore and on the walk offers Pin this spot, one tap keeps a pin and closes the card"; the finding criterion is a check that reads the card's visible words and glyph, never its test id |
| PN2 | `core.test.ts` "PN2 pinOffered: Explore at zoom 12 and over, not asking; the walk recording; nothing else" and the journey: absent on the ready map's long press (it still sets the destination), on Chronicle's map card, on a town's and a place's card |
| PN3 | journey `pins`: "PN3 the capture stack is visible with every spot-card action shown, at 390 and 320 px" |
| PN4 | `core.test.ts` "PN4 a StoredPin has exactly id, lat, lon, set_at, name" (a shape test: the keys) |
| PN5 | `isolation.test.ts` "PN5 no module of presence, explore, outing, landing, areas, atlas, discovery or nav imports myPins; no Chronicle, replay, day or outing component imports the pin hook or view" (a scan of imports, as the arch tests do); `walkBack.test.ts` "PN5 Walk me back's target is never a pin" over `nav/wayBack` |
| PN6 | `dbContract.ts` "PN6 addPin, renamePin, deletePin, listPins: the same row back, in both stores"; `storage/pinMigration.test.ts` "PN6 migration 32 on a database holding walks and moments; version 24 upgrades from 23 without touching a store"; `core.test.ts` "PN6 a derivation-code bump and purgeDerived do not touch pins" over `DERIVED_STORES` |
| PN7 | `backup/core.test.ts` "PN7 pin is classified backup (BK3)", "PN7 a v1 file reads through UPGRADES[1] with no pins", "PN7 the frozen v2 sample reads its pins"; `backup/shell.test.ts` "PN7 a restore returns pins with their points, names and times" and "PN7 a pin waiting in Undo is left out (BK14)" |
| PN8 | `dbContract.ts` "PN8 deleteWalk and deleteMoments leave pins, both stores" |
| PN9 | `layers/layers.test.ts` "PN9 the registry has pins, on by default, listed on every map, legend in words with no digit"; "PN9 a map_layers saved before it reads pins as on"; `shell.test.ts` "PN9 no read of listPins while the layer is off (PN24)"; journey `layers` (a row in the panel) |
| PN10 | `core.test.ts` "PN10 placeTurnsOn: placing with the layer off turns it on and says nothing"; journey `pins` |
| PN11 | journey `pins`: reads the mark's colour (not the accent, not the found green), its shape, and that no text is drawn; pictures read at 390 and 320 (the UI review) |
| PN12 | `core.test.ts` "PN12 groupMyPins merges within PIN_GROUP_PX at the zoom, never gives a count, is the same whatever the order"; journey `pins`: a merged pin zooms, a single opens its card |
| PN13 | `isolation.test.ts` "PN13 only Explore's, the ready and the walk map pass ownPins"; journey `pins` reads `data-pins` on each map's container and finds none on the replay, a day and Chronicle's map |
| PN14 | `map/tapHandlers.test.ts` "PN14 where a moment's pin stands over a pin the moment's pin takes the tap"; journey `pins`: the dot, route and stack are not covered |
| PN15 | `core.test.ts` "PN15 pinSpoken names the pin or Pinned spot, when it was set and Open; a merged pin says Pins here with no digit or count word" |
| PN16 | `core.test.ts` "PN16 the card has the name or Pinned spot, a set line in words, and nothing of a photo, note, kind or count"; journey `pins` per host |
| PN17 | `core.test.ts` "PN17 pinGo: the walk routes; Explore asks past 2 km or with no fresh fix and starts near; the ready map sets the destination; nothing watches arrival" (over `walkToChoice`) |
| PN18 | `core.test.ts` "PN18 pinHandoff carries the neutral label, never the name" |
| PN19 | `core.test.ts` "PN19 pinName trims, caps at 80, turns empty into none, never invents a name"; journey `pins`: Done keeps, Cancel keeps the old, a 16 px field on the web |
| PN20 | `deletion/pins.test.ts` "PN20 a pin remove hides at once, Undo brings back the same pin, Close stores the delete, a relaunch resumes it"; journey `deletion`'s neighbour in `pins`: the pill and the pin hidden on every map |
| PN21 | `shell.test.ts` "PN21 a failed addPin or renamePin keeps nothing and says Couldn't pin that. Try again.; Retry writes once" over `fakePorts()` with the failable Db |
| PN22 | `core.test.ts` "PN22 pinsBox holds every pin including far ones; none gives the No pins yet words and no box"; journey `layers` or `pins`: Show them all fits the map and changes no layer |
| PN23 | `core.test.ts` "PN23 no pin word holds a digit or a count word, or says visited, done, near, passed, left or remaining" (over every string the module exports); `isolation.test.ts` "PN23 nothing in myPins imports location, notify or the recorder" |
| PN24 | `shell.test.ts` "PN24 listPins is not called while the layer is off; no write but by place, rename, remove"; `net.test.ts`-style check that no host is added (`check:vision`) |
| PN25 | `core.test.ts` "PN25 canPinFrom accepts only a pressed point (a place, star, town or area card, search result: no)"; journey `pins`: a long press on a "?" pins the point and carries nothing of the place |

No criterion is phone-only, so nothing goes in `UNTESTED` as `device:`. The native paths are listed below.

## The testing's size (decision 0223)

**Flow**: a screen stores and reads back (pins survive a reload), and the wiring spans three screens, the layer and the deletion pill. Nothing is removed or renamed (`grep -ln` of `atlas-spot`, `spot-way-back`, `spot-handoff`, `go-here` and `walk-here` finds `atlas`, `carousel`, `dense`, `drive`, `freelook`, `launch`, `openmaps*`, `qol`, `snap`, `tabs`, `walk`; none holds a changed id), so those are not rerun. The set: `pins` (new, run alone until green, then the set; about 3 minutes, inferred from `ready` and `where` at 2), `layers` (about 1, a row added), `reload` (about 1, pins kept across it), `deletion` and `backup` (not in the measured table; inferred 2 each). About 9 minutes in all, a long way inside `check:affected`'s list for `map` (`qol` 11, `palette` 6.5), which 0223 says not to run for wiring a unit test proves. `npm test` runs at every size.

## Cost (`.claude/rules/performance.md`)

- **n:** pins are tens, a hundred at the outside, written only by the walker's tap. One `listPins` when the layer is on and the map mounts, and again on a change notice; never per fix, per frame or per tab focus. A pin is read-only data otherwise.
- **Drawn:** DOM Markers on web and `Marker`s on native, like capture pins (tens to hundreds, `.claude/rules/performance.md`'s table), drawn only inside `pinDrawBox` (`lib/pins.ts`'s cull). Grouping runs on the map's `view`, which updates only when zoom moves 0.05 or latitude 0.01 degrees, so it is not per frame; its cost is n times the groups, at most a few thousand comparisons.
- **The harness:** a `perfCount` key `pins:send` counted under `window.__perf`, and the `walk` journey's render budget (about 2.5 a second in its busy window) must still hold with ten pins. **Native: device only**, listed in `docs/NATIVE_UNVERIFIED.md`.
- No cost already in `docs/DEFERRED.md` is reopened.

## Every control, from the matrix (`docs/research/ui-references.md` section 2)

| Goal | How often, where | Control | Row | Adjacent apps |
|---|---|---|---|---|
| Keep this spot | Occasional, on a map, one hand, often mid-walk | A button on the long press's card: **Pin this spot**, a pin glyph, a word | 4 (a shortcut on an item by touch and hold) | Apple, Google and Organic Maps all keep a point from a long press |
| Open a pin I made | Occasional, on the map | A tap on its mark opens its card in the long press card's place | 4 | Apple and Google open a card from the pin |
| Go there | Occasional | The card's way to go (Route here on the walk; Walk here, then Start now or When I get there, on Explore; the destination on the ready map) | 4 | Apple and Google: Directions |
| Name it | Rare | **Rename**, which swaps the title for a one-line field with Done and Cancel in the card | 17 (a short text) and 3 (a rare secondary action) | Google: Label; Organic Maps: a name |
| Remove it | Rare | **Remove**, no confirm, the deletion pill's Undo until used or dismissed | 7 and 10 (an undoable delete; a visible Undo) | none records a persistent Undo; recorded counter-example: Apple's "one pin unless saved" |
| See them or hide them | Rare, a setting | A switch row in the Layers panel, on by default | 14 (a switch in a list row) | Google and Apple show a saved point until it is removed |
| Find a far one | Rare, a trip | **Show them all** in that row: one quiet action | 3 | Google's Labeled list; Apple's library: both are lists |
| Hear a failure | Rare | An inline line in the card, with Retry | 21 (a failure inline) | the usual |
| Know there is none | Rare | "No pins yet" in the row, said once | 19 (a passive status) | the usual |
| Close the card | Constant | The card's Close | 23 | the usual |

**Against precedent** (decision 0193): every adjacent app keeps pins in a list and most count them. Chronicles keeps none and counts none, for the vision's reasons (Who it is for; Never, tallies, "a card or screen that lists"; Counts are words). A departure with a cost: a pin far away is found only through Show them all. That is why the action is in the plan, and why striking it is flagged.

**Where the owner will look first, and the quiet defaults** (`.claude/rules/ui-patterns.md`, "Found before quiet"):

- They know the long press already (Route here, Walk back here), so **Pin this spot** sits on that card, labelled in words with a glyph, a secondary button beside Open in Maps.
- The pin's mark is small and plain ink; its name is on its card only. **Defaults I took that make a control quieter, for the owner to overrule:** no name on the map (a named pin may want it, spec Open 6); no auto-name; the row's Show them all is a text action beneath the switch, not a button on the map; "No pins yet" is a quiet line; placing a pin is not announced (the pin appearing is the result).
- A default I took that makes it louder: the layer is on by default (spec Open 2).

## Deferred (to `docs/DEFERRED.md` at build, by `npm run records`)

The outing journey taking a pin as a stop (it reads pins, so it passes the gate again; 0161's guard); a pin on Chronicle's map; a pin set from the ready map's destination, or a card on its long press (changes NV23's flow); a list of pins; a note, photo or reminder on a pin; a pin's walk id; a name drawn on the map; sharing a pin; a pin from a place (never: PN25).

## Native paths that will not run on a device (to `docs/NATIVE_UNVERIFIED.md` at build)

The pin's `Marker` and its `onPress` on iOS and Android (including a merged pin's zoom and the redraw when a pin is added or removed); the long press's card with the extra button at 320 px; SQLite migration 32 on a real database (the harness runs it on `node:sqlite`); the deletion pill with the new kind; a backup file with `pins.json` through the share sheet. Native has never run on a device.

## The steward

**Not run by this fork.** The parent runs `steward` on `specs/pins/spec.md` and this plan and triages each finding here (accept into a criterion, or reject with the reason). What I would put in front of it, as my own read and not its findings:

1. **"My pins" on by default** is a louder layer than its peers (Restraint). My answer: a pin made and then invisible reads as lost.
2. **Show them all** is a list in all but name. My answer: it brings no names, counts or order; it only frames the map.
3. **No list at all**: not forbidden by any Never line (0230 is about places left to find). The steward may find the shape stricter than the vision and ask for a list.
4. **A header that reads "Pinned spot"** for an unnamed pin may read as a to-do. My answer: it is the only neutral thing the app can say without writing the walker's words.
5. **0161's guard** (no feature about a place or route reads a pin) is easy to break later; PN5's import scan holds it, and the outing journey's taking a pin as a stop must pass the gate again.
6. **The mock-up is `Not needed`**: a builder's call on a small mark, one card variant and one row.

## The 0121-amending decision (draft; written only when the owner approves this plan)

> **# 0277. A pin is the walker's own mark; 0121's "no waypoints, pins or lists" is the walk-back point's**
>
> Date: 2026-11-28 · Status: accepted · Area: map, layers, navigation, vision · Amends [0121](0121-drive-there-walk-back.md) (its "No waypoints, pins or lists")
>
> (The number is the next free one when the owner approves; a parallel slice may take 0277, as 0231 and 0234 did.)
>
> ## Context
> On Nov 10 the owner proposed, for the walk back from a drive, "waypoints, or a choice of the walk-back point". The vision gate preferred the second and wrote "No waypoints" into its shape, citing "not tourists working through a list". The spec's criterion DW11 scoped it: "No pin, ring, list or saved place marks the walk-back point on any map". Decision 0121's Decision section carried it as "No waypoints, pins or lists", with the scope dropped, and later readings, including the gate's on the outing idea of Nov 28, took it as a standing rule against any pin. The owner, Nov 28, after an audit of where it came from: "there are cases where I would want to pin certain locations on the map … a waypoint has been misinterpreted." The rule is not in `docs/VISION.md`. 0209 (Nov 17) had already amended other parts of 0121.
>
> ## Decision
> The owner's calls, Nov 28:
> - **0121's line is the walk-back point's**: Walk me back's target is never a saved or drawn pin, and no list marks it (DW11 stands). It is not a rule against the walker's own pins.
> - **The walker may pin a spot of their own** (`specs/pins`, PN1-PN25): a point they press and keep, local, theirs, not a moment, drawn as a layer, with no list, count, progress, "visited" or watching, named only in their own words, made only from a pressed point.
> - **Nothing about a place, a route or a recommendation reads a pin** (0161's guard); any feature that does goes through the gate again.
>
> ## Consequences
> - Migration 32, IndexedDB 24, a `pin` table in the backup (format 2), a `pin` kind in the deletion pill, a "My pins" layer.
> - VISION.md (the owner's to edit): a Shapes row, "A pin you place on the map | aligned if reshaped | a point of your own, a layer, no list or count, not a moment, not read about a place (0161)"; a Precedents row for this record.
> - Native: nothing here has run on a device.

## Owner decisions needed

Ten, each recommended in the spec's "Open for the owner" and written into the criteria as recommended: no walk id (1); layer on by default and placing turns it on (2); offered on Explore's and the walk's cards only (3); Show them all kept (4); no list of pins (5); no name on the map (6); no automatic name (7); backup version 2 (8); mock-up `Not needed` (9); the deferred set (10). Beyond those: **the decision number and its wording** above, and the VISION.md rows, which only the owner makes.
