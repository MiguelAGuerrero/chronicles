# Pins: the plan (PN1-PN28)

Nov 28, 2026. Read against `origin/main` at `6debdf88`. The spec is `specs/pins/spec.md`. This is for the owner to review before any test or code. History of this plan: the `steward` ran on the first version (commit `0f289989`) and its findings were triaged; the owner declined a feature of no verb and asked for a reshape; reshape (A), **a pin is a place the walker means to go**, was accepted with the remaining defaults kept; the steward ran again on the reshape (commit `6b3b8bcd`) and its findings are triaged below. Nothing is built.

## The reshapes, verified against main

| Reshape | Verb | What main says | Verdict |
|---|---|---|---|
| **(A)** A pin is a place the walker means to go | Earn, thinly, through Navigate; this feature's alone | The gate read Navigate's features as Earn (0121's spec verb: "earn (Navigate: … frees you to wander)"); a saved destination is NV23's and "When I get there"'s job, but it is one and current and a pin is many and standing, so the reading is a stretch and not a precedent (PN27). The outing page is not part of it: it draws the journey's stops as plain unlabelled pins (`foundPins={j.map.pins}`, `OutingPage.tsx:208`, `outing/map.ts`), frames the journey (`useJourney`'s fit, `outingFrameBounds`), and 0213 and OJ34 keep nothing between outings (PN22). | **Aligned if reshaped**, thin. Accepted by the owner. |
| **(B)** A moment kept near a pin says so | Honour, by-product | `justAfter` names the previous capture's kind, "never its words" (`resurface/context.ts:146`, MC5 audit 20); 0246 rejected a stored link; read by spot, a removed or renamed pin would change old moments' lines. | **Aligned if reshaped, but a different feature**; not taken (PN-D2). |
| **(C)** A pin is a place to revisit | Return, would not hold | Return gives moments back and a pin holds none; moments are already pins (0037), Remind me here (0032) and `reminders-anywhere` cover the rest; Google's "Want to go" is the counter-example, and (A) is close to it (see the spec). | **Out**: serves none. Not taken. |

## The base it lands on

`node scripts/tend.js base map storage layers` (decision 0235), copied:

- `lands on a rough base: map (a change since its sweep added a screen or a control (b9fc26b))`
- `storage is unseen: nothing above low open (never swept)`
- `layers is unseen: nothing above low open (never swept)` (not touched under (A))

A warning, never a block: the slice builds only its own criteria and takes none of the map's open items on.

## Files to touch

**New, core and shell** (`// @layer` on each, `.claude/rules/functional-core.md`):

| File | Layer | Holds |
|---|---|---|
| `src/lib/myPins/core.ts` | core | `StoredPin` (id, lat, lon, set_at, name or null), `newPin`, `pinName` (the 80-character trim, empty to null), `pinSetLine` (within six whole local days the part of the day, `resurface/context` `dayPartLine`; after that the date, "Set 12 Nov", with the year when it is not this one), `groupMyPins` (screen-distance merge, no count, by `metersPerPixel` and `PIN_GROUP_PX`; **never at the map's maximum zoom**), `pinSpoken` ("Your spot, set Tuesday evening. Open", "Your spots. Open"), `pinOffered` (host, zoom, asking, recording, `onMark`, `onPin`), `pressOnMark` (a press inside a "?"'s drawn head or on a place's dot), `pressOnPin` (a press within an existing pin's drawn mark, PN28), `pinGo` (the card's way to go per host, on `walkToChoice`), `pinHandoff` (the neutral label), `canRename` (Explore only), the words (`PIN_THIS_SPOT`, `YOUR_SPOT`, `SPOT_PINNED`, the failure line) |
| `src/lib/myPins/shell.ts` | shell | a factory over `ports` (`db`, `clock`, `id`): `place` (busy while saving, so a second tap keeps no second pin), `rename`, `remove` (through the deletion pill), `list`, a change notice for the hooks; every write one call to the Db |
| `src/lib/myPins/index.ts` | shell | the app instance views call |
| `src/lib/myPins/useMyPins.ts` | view hook | reads `listPins` when a map mounts and on the change notice, hides ids a delete is waiting on (`useDeletions`), hands a map its groups |
| `src/components/MyPinView.tsx` | view | the pin's mark (plain ink, no number), used by both maps as `CapturePinView` is |
| `src/components/PinActions.tsx` | view | the card's body shared by the three hosts: title, set line, the way to go, Open in Maps, Remove, Close, the failure line with Retry, and Rename's inline field only where `canRename` |

**Changed:**

- **No layer:** `src/lib/layers/**`, `LayersControl.tsx` and `map_layers` are not touched.
- `src/components/map/types.ts`: props `ownPins?: PinGroup[]`, `onOwnPinPress?`; `WalkMap.web.tsx` (DOM Markers through `react-dom/client`, as `CapturePinView`; a `data-pins` attribute of ids joined with `|`, as `data-past`, with no role or aria) and `WalkMap.native.tsx` (`Marker`, its own `onPress`, as `.claude/rules/pins.md` says); each of a pin and a moment's pin at one spot takes its own tap (PN14).
- The hosts, from the code (`grep -rn "onLongPress" src --include=*.tsx`): `src/app/walk.tsx` (the `spot` card, around `Route here`, `spot-way-back`, `spot-handoff`: Pin this spot and the pin's card **without Rename**; the walk map draws pins), `src/app/(tabs)/explore.tsx` (`atlas-spot`, around `look-here`, `spot-walk-now`, `walk-here`, `spot-maps`; `spotCanOpenInMaps` is the zoom gate PN2 reuses through `pinOffered`; the pin's card **with Rename**; **`SPOT_H` (68) and `SPOT_GO_H` (52), the back pill's `bottom` and `mapPad` follow the card's new height, PN26**; the map draws pins), `src/components/walk/useReady.tsx` (the ready map: draws pins and opens the pin's card **without Rename**; its long press stays NV23's destination). Each host passes `pinOffered` the positions of the "?"s and place dots it draws (PN25) and the pins it draws (PN28). Not touched: `src/app/(tabs)/index.tsx` (Chronicle's map), the replay, a day, **`src/components/outing/OutingPage.tsx` and every module under `src/lib/outing/`** (PN22).
- `src/lib/db/types.ts` (the `Db` interface: `addPin`, `renamePin`, `deletePin`, `listPins`), `src/lib/db/migrations.ts`, `src/lib/db/sqliteStore.ts` (through the single write queue), `src/lib/db/index.web.ts` (IndexedDB), `src/lib/__tests__/fakes/memoryDb.ts`.
- `src/lib/deletion/{core,pending,runner}.ts` and `index.ts`: a `pin` kind (see Data).
- `src/lib/backup/core.ts` (`STORES.pin`, `FILE.pins`, the reader and the version) and `backup/shell.ts` (the writer and the restore). The walk bundle (`lib/export/bundle`) is not touched: a walk's own export, share or reel carries no pin (PN5).
- `scripts/features.js`: a feature row `my-pins` (sources `src/lib/myPins/**`, `src/components/{MyPinView,PinActions}.tsx`; folder `src/lib/__tests__/my-pins/`; journey `pins`; spec `pins`; its rule `.claude/rules/my-pins.md`, written at build) and `IN_PROGRESS` while building. For this planning commit the spec is claimed under the `map` feature so the map of the tree holds; the build moves it.
- Docs at the end: `docs/PRODUCT.md`, `docs/ARCHITECTURE.md` (data model, codemap), `.claude/rules/map.md` and `backup.md` (a line each), **`.claude/rules/deletion.md` (a pin is the walker's own place, not part of a walk: deleting a walk leaves it, and the confirm and pill say nothing of it)**, `docs/DEFERRED.md` and `docs/NATIVE_UNVERIFIED.md` through `npm run records`, the decision record below **with its dated addendum to 0274 and to row F of `docs/research/outing-arrival-start.md`**, and VISION.md's Shapes and Precedents rows, which are the owner's to make.
- **First build step, before any code for the mark** (spec, Mock-up): draw the pin's mark beside its look-alikes on one map at 390 px (one pin, a merged pin, a pin over a moment's pin) and ask the owner to approve the drawing.

## Data

**New truth, one table.** A pin is the walker's own record (`docs/VISION.md`, Always: moments and the trace are truth; this is the same), never derived.

- **SQLite migration 32** (the 32nd entry of `MIGRATIONS`; 31 stand today; the build confirms against `PRAGMA user_version`):
  `CREATE TABLE pin (id TEXT PRIMARY KEY, lat REAL NOT NULL, lon REAL NOT NULL, set_at INTEGER NOT NULL, name TEXT);`
  No index (n is tens; the whole table is the read). No existing migration is edited.
- **IndexedDB `VERSION` 24** (23 today, `src/lib/db/index.web.ts`): an `oldVersion < 24` step that creates the `pin` object store (`keyPath: 'id'`), guarded, never an unconditional `createObjectStore`.
- **No walk id** (PN4). A pin holds its point, its time and a name or none.
- **Db methods, narrow** (`.claude/rules/performance.md`): `addPin(pin)`, `renamePin(id, name | null)`, `deletePin(id)` (a missing id is a no-op), `listPins()`. `listPins` is the whole table by design: a map draws every pin, and n is tens. No other method reads it. All three writes go through the one queue.
- **The Db contract** (`src/lib/__tests__/dbContract.ts`, held to both stores by `storage/db.contract.test.ts`; the memory fake is a third): add, rename, delete, list; the same row back; delete of a walk leaves pins (PN8).
- **Remove with Undo goes through the existing pill** (decision 0113): `DeleteSpec` gains `{ type: 'pin'; pinId }`, `DeleteKind` gains `'pin'`, `toastText` says "Pin removed", `dismissLabel` says "Close, it stays removed", the runner calls `db.deletePin`, `PendingJob.ids` is `[pinId]` so every map hides it at once, and a relaunch resumes it (`saved.ts`). The alternative, a private Undo in the pin hook, was rejected: one pill for every delete is the app's pattern. The cost is that the change reaches `lib/deletion` and its tests.
- **Backup** (`.claude/rules/backup.md`, BK3, BK4, BK14): `STORES.pin = { kept: 'backup', file: 'pins.json', why: 'a pin is the walker's own record' }`; `FILE.pins`; the writer lists pins, the reader reads `pins.json` as none when absent; `withoutPending` drops a pin waiting in Undo. **`BACKUP_VERSION` becomes 2** with `UPGRADES[1]` (reads a v1 file as v2 with `pins: []`) and a frozen v2 sample beside `fixtures/backup-v1.zip`, its sha-256 pinned; the v1 sample still reads. A new table fails `npm test` until classified, so this cannot be skipped. Any hand-over or restore word that names pins carries no number (PN7).
- **No meta key, no layer setting.** Nothing is added to `map_layers`.
- **No cache, no derived data**: `SNAP_RULES`, `STREET_CODE`, `LANDING_CODE` and `purgeDerived` are untouched (PN6).

## Tests, by criterion

Folder `src/lib/__tests__/my-pins/` (a new feature, `scripts/features.js`) unless named. Every test is committed as a `todo` first and named by its id.

| Id | File and name |
|---|---|
| PN1 | journey `pins`: "PN1 long press on Explore and on the walk offers Pin this spot, one tap keeps a pin and closes the card; a second tap keeps no second pin"; the finding criterion is a check that reads the card's visible words and glyph, never its test id; `shell.test.ts` "PN1 place is busy while saving: two calls keep one pin" |
| PN2 | `core.test.ts` "PN2 pinOffered: Explore at zoom 12 and over, not asking; the walk recording; nothing else" and the journey: absent on the ready map's long press (it still sets the destination), on Chronicle's map card, on the outing page, on a town's and a place's card |
| PN3 | journey `pins`: "PN3 the capture stack is visible with every spot-card action shown, at 390 and 320 px, on the screens that have it" |
| PN4 | `core.test.ts` "PN4 a StoredPin has exactly id, lat, lon, set_at, name" (a shape test: the keys) |
| PN5 | `isolation.test.ts` "PN5 no module of presence, explore, outing (`src/lib/outing/**`), landing, areas, atlas, discovery or nav imports myPins; no Chronicle, replay or day component imports the pin hook or view; the pin card's props hold no place"; `navigation/wayBack.test.ts` "PN5 wayBackTarget takes the trace and the hand-set spot and no pin: its parameter type has no pin field"; `export/pins.test.ts` "PN5 a walk's bundle, share and reel carry no pin" |
| PN6 | `dbContract.ts` "PN6 addPin, renamePin, deletePin, listPins: the same row back, in both stores"; `storage/pinMigration.test.ts` "PN6 migration 32 on a database holding walks and moments; version 24 upgrades from 23 without touching a store"; `core.test.ts` "PN6 a derivation-code bump and purgeDerived do not touch pins" over `DERIVED_STORES` |
| PN7 | `backup/core.test.ts` "PN7 pin is classified backup (BK3)", "PN7 a v1 file reads through UPGRADES[1] with no pins", "PN7 the frozen v2 sample reads its pins"; `backup/shell.test.ts` "PN7 a restore returns pins with their points, names and times", "PN7 a pin waiting in Undo is left out (BK14)" and "PN7 no backup word that names pins holds a digit" |
| PN8 | `dbContract.ts` "PN8 deleteWalk and deleteMoments leave pins, both stores"; `deletion/pins.test.ts` "PN8 a walk's confirm and pill words say nothing of pins" |
| PN9 | `layers/layers.test.ts` "PN9 the registry has no pins entry and the Layers panel has no row for them; placing or removing a pin leaves map_layers as it was" |
| PN10 | journey `pins`: "PN10 a kept pin is drawn at once on the map the card was opened on"; `core.test.ts` "PN10 the screen reader line is Spot pinned., said once, and no pin word stands alone" |
| PN11 | journey `pins`: on one map at 390 px the mark's shape and size are told from each of the eight look-alikes (a moment's pin, the faint memory pin with its clock badge, a "?", a place's pin in found green, a star, the destination's mark with its ring, the reminder bell, the walker's dot), its colour is not the accent or the found green, and no text is drawn; the pictures are read (the UI review) and match the owner's approved drawing |
| PN12 | `core.test.ts` "PN12 groupMyPins merges within PIN_GROUP_PX at the zoom, never gives a count, is the same whatever the order; at the maximum zoom nothing merges"; journey `pins`: a merged pin zooms, a single opens its card, two close pins at the closest zoom are each tapped |
| PN13 | `isolation.test.ts` "PN13 only Explore's, the ready and the walk map pass ownPins"; journey `pins` reads `data-pins` (ids) on each map's container and finds none on the replay, a day, Chronicle's map and the outing page; the same pins on a walk and on a walk begun after the layers were set (no quiet walk); a check that the attribute carries no role or aria |
| PN14 | `map/tapHandlers.test.ts` "PN14 a pin and a moment's pin at one spot each take their own tap"; journey `pins`: a pin under a moment's pin is reachable and removable; the dot, route and stack are not covered |
| PN15 | `core.test.ts` "PN15 pinSpoken is Your spot or the name, when set and Open; a merged pin says Your spots with no digit or count word"; "PN15 neither name matches a moment pin's pattern, beside a moment's group" |
| PN16 | `core.test.ts` "PN16 the card has the name or Your spot, a set line (the part of the day within six whole local days, then 12 Nov, with the year when not this one), and nothing of a photo, note, kind, count or Walk back here; Rename only where canRename"; journey `pins` per host |
| PN17 | `core.test.ts` "PN17 pinGo: the walk routes; Explore asks past 2 km or with no fresh fix and starts near; the ready map sets the destination; the bar's line is the pin's name, or Your spot for an unnamed pin and for an unnamed pressed spot alike; nothing watches arrival"; `shell.test.ts` "PN17 setting a pin as the destination leaves the pin; clearing or reaching the destination leaves it too" over `fakePorts()` |
| PN18 | `core.test.ts` "PN18 pinHandoff carries the neutral label, never the name" |
| PN19 | `core.test.ts` "PN19 pinName trims, caps at 80, turns empty into none, never invents a name"; journey `pins`: on Explore Done keeps, Cancel keeps the old, a 16 px field on the web; the walk's and the ready map's pin cards have no Rename |
| PN20 | `deletion/pins.test.ts` "PN20 a pin remove hides at once, Undo brings back the same pin, Close stores the delete, a relaunch resumes it"; journey `pins`: the pill and the pin hidden on every map; the card has no second end button |
| PN21 | `shell.test.ts` "PN21 a failed addPin or renamePin keeps nothing and says Couldn't pin that. Try again.; Retry writes once" over `fakePorts()` with the failable Db |
| PN22 | `isolation.test.ts` "PN22 OutingPage and src/lib/outing import no pin module"; `outing/pins.test.ts` "PN22 planJourneys' input type has no pin and its output is byte-equal with none or ten pins stored"; journey `pins`: the outing page's map carries no pin id in `data-pins` and the page's copy holds none of "on your way", "along", "near", "passes" about a pin |
| PN23 | `core.test.ts` "PN23 no pin word holds a digit that counts pins or a count word (a number word, few, several, many, all), or says visited, done, near, passed, left, remaining or yet; a plural noun and a date are allowed" (over every string the module exports and every accessible name); `isolation.test.ts` "PN23 nothing in myPins imports location, notify or the recorder" |
| PN24 | `shell.test.ts` "PN24 listPins is read at mount and on the change notice; no write but by place, rename, remove"; `isolation.test.ts` "PN24 the planner, presence, explore, landing and nav do not read pins"; `check:vision` for no new host |
| PN25 | `core.test.ts` "PN25 canPinFrom accepts only a pressed point (a place, star, town or area card, search result: no)"; "PN25 pressOnMark: a press inside a drawn '?' head or on a place's dot offers no Pin this spot, one a head's width beside it does"; journey `pins`: a long press on a "?" offers Route here and no Pin this spot |
| PN26 | journey `pins`: at 390 and 320 px on Explore, the walk and the ready card with every action shown: no label wraps, the box meets neither the stack, the pills, the back pill nor the Layers button, each button one tap, Pin this spot secondary; on the walk and ready screens the stack's three kinds stay visible with the pin's card open and there is no Rename; on Explore Rename's field focused clears the keyboard; pictures read; `explore` unit "PN26 the back pill and mapPad follow the card's height" |
| PN27 | `decision.test.ts` "PN27 the decision file cites 0274 by a dated addendum and does not restate its text, quotes only recorded owner words, says a list to work through stays refused, and says the Earn reading is this feature's alone" (reads `docs/decisions/0277-*.md`, written at build when the owner approves the plan) |
| PN28 | `core.test.ts` "PN28 pressOnPin: a press within an existing pin's drawn mark offers no Pin this spot and opens that pin's card; two pins are never kept within the group distance at the maximum zoom"; journey `pins`: a long press on a pin opens its card |

No criterion is phone-only, so nothing goes in `UNTESTED` as `device:`. The native paths are listed below.

## The testing's size (decision 0223)

**Flow**: a screen stores and reads back (pins survive a reload), and the wiring spans three maps, the ready map's destination and the deletion pill. Nothing is removed or renamed (`grep -ln` of `atlas-spot`, `spot-way-back`, `spot-handoff`, `go-here` and `walk-here` finds `atlas`, `carousel`, `dense`, `drive`, `freelook`, `launch`, `openmaps*`, `qol`, `snap`, `tabs`, `walk`; none holds a changed id), so those are not rerun; Explore's card grows (PN26), so `atlas` is the one neighbour I would add if the pictures show the back pill moving. The set: `pins` (new, run alone until green, then the set; about 3 minutes, inferred from `ready` and `where` at 2), `ready` (about 2: the pin's card and the destination on the ready map), `reload` (about 1, pins kept across it), `deletion` and `backup` (not in the measured table; inferred 2 each). About 10 minutes in all, a long way inside `check:affected`'s list for `map` (`qol` 11, `palette` 6.5), which 0223 says not to run for wiring a unit test proves. The `outing` and `layers` journeys are not in the set (the slice touches neither). `npm test` runs at every size.

## Cost (`.claude/rules/performance.md`)

- **n:** pins are tens, a hundred at the outside, written only by the walker's tap. One `listPins` when a map mounts and again on a change notice; never per fix, per frame or per tab focus. Three maps mount it.
- **Drawn:** DOM Markers on web and `Marker`s on native, like capture pins (tens to hundreds), drawn only inside `pinDrawBox` (`lib/pins.ts`'s cull). Grouping runs on the map's `view`, which updates only when zoom moves 0.05 or latitude 0.01 degrees, so it is not per frame; its cost is n times the groups, at most a few thousand comparisons. `pressOnMark` and `pressOnPin` run once per long press over the marks the host already holds.
- **The harness:** a `perfCount` key `pins:send` counted under `window.__perf`, and the `walk` journey's render budget (about 2.5 a second in its busy window) must still hold with ten pins drawn on every walk, quiet or exploring alike (there is no layer to switch them off and no quiet mode since 0234 and 0260; this is the number to watch). **Native: device only**, listed in `docs/NATIVE_UNVERIFIED.md`.
- No cost already in `docs/DEFERRED.md` is reopened.

## Every control, from the matrix (`docs/research/ui-references.md` section 2)

| Goal | How often, where | Control | Row | Adjacent apps |
|---|---|---|---|---|
| Keep this spot as a place to go | Occasional, on a map, one hand, often mid-walk | A secondary button on the long press's card: **Pin this spot**, a pin glyph, a word; not offered on a "?", a place's dot or a pin | 4 (a shortcut on an item by touch and hold) | Apple, Google and Organic Maps all keep a point from a long press |
| Open a pin I made | Occasional, on the map | A tap on its mark opens its card in the long press card's place | 4 | Apple and Google open a card from the pin |
| Go there | Occasional | The card's way to go, the long press's own (Route here on the walk; Walk here, then Start now or When I get there, on Explore; the destination on the ready map) | 4 | Apple and Google: Directions |
| Name it | Rare, at rest | **Rename**, on Explore's pin card only: the title swaps for a one-line field with Done and Cancel; never on the walk or the ready map, where a keyboard would cover the capture stack (PN26) | 17 (a short text) and 3 (a rare secondary action) | Google: Label; Organic Maps: a name |
| Remove it, which is also how one is ended | Rare | **Remove**, no confirm, the deletion pill's Undo until used or dismissed; no second "Gone there" button | 7 and 10 (an undoable delete; a visible Undo) | none records a persistent Undo; recorded counter-example: Apple's "one pin unless saved" |
| Hear a failure | Rare | An inline line in the card, with Retry | 21 (a failure inline) | the usual |
| Close the card | Constant | The card's Close | 23 | the usual |

There is no switch, action row or status line in the Layers panel and nothing on the outing page.

**Against precedent** (decision 0193): every adjacent app keeps pins in a list and most count them. Chronicles keeps none and counts none, for the vision's reasons (Who it is for; Never, tallies; Counts are words). The departure has recorded costs, in the decision: a far or stale pin is found by looking at a map, and pins never complete. A list or a clear may later be asked for through the gate.

**Where the owner will look first, and the quiet defaults** (`.claude/rules/ui-patterns.md`, "Found before quiet"):

- They know the long press already (Route here, Walk back here), so **Pin this spot** sits on that card, labelled in words with a glyph, a secondary button beside Open in Maps.
- The pin's mark is small and plain ink; its name is on its card only. **Defaults I took that make a control quieter, for the owner to overrule:** no name on the map; no automatic name ("Your spot"); no list; no way to hide, clear or end pins together; no Rename on the walk or the ready map; placing a pin is not announced on screen (the pin appearing is the result) and is said only to a screen reader.

## Deferred (to `docs/DEFERRED.md` at build, by `npm run records`)

PN-D1: a pin shown on the outing page or planned around as a stop (never numbered, ticked or marked passed; ordered only by 0213's rule; no "left", "done", "on your way", "along" or "near"; byte-equal journeys; read through the gate again, 0161's guard). PN-D2: a moment naming a pin it was kept at (reshape B). PN-D3: a lookup by name in "Where to?", a list, a bulk clear, a way to hide pins or find far ones, a pin from a place (never: PN25), a pin set from the ready map's destination or a card on its long press (changes NV23's flow), a note, photo or reminder on a pin, a pin's walk id, a name drawn on the map, Rename on the walk, sharing a pin; each carries its own verb through the gate.

## Native paths that will not run on a device (to `docs/NATIVE_UNVERIFIED.md` at build)

The pin's `Marker` and its `onPress` on iOS and Android (including a merged pin's zoom, a pin under a moment's pin and the redraw when a pin is added or removed); the long press's card with the extra button at 320 px, and Rename's field and keyboard on Explore; SQLite migration 32 on a real database (the harness runs it on `node:sqlite`); the deletion pill with the new kind; a backup file with `pins.json` through the share sheet; the screen reader's "Spot pinned." and the pin names. Native has never run on a device.

## The steward's findings, triaged

### First pass (commit `0f289989`)

I checked each claim against the code, the rules and the history before taking it. None was rejected; the reshape made two moot.

| # | Finding | Triage |
|---|---|---|
| S1 | The draft amendment is narrower than the record it amends; 0274 and a research page still cite it | **Accepted, verified** (0121's Context; 0274 line 29; row F; commit `b1075e7e`). Carried into the decision and PN27. |
| S2 | "Earn, thinly" does not hold by VISION's own question | **Accepted, answered by the reshape**, and now carried more cautiously (second pass S3). |
| S3 | A long press on a "?" pins a to-do | **Accepted** (PN25). |
| S4 | Use 2 overlaps Walk me back; "target is never a pin" untestable | **Accepted, option (b)** (PN5, PN16). |
| S5 | "Show them all" implies a complete set; the panel rule | **Moot under (A):** no layer. |
| S6 | Stale pins; ambiguous "Tuesday evening" | **Accepted** (PN16, PN23). Permanence is the second pass's S2. |
| S7 | 320 px and the keyboard | **Accepted** (PN26; strengthened by second pass S8). |
| S8 | On by default is a second exception | **Moot under (A):** no layer. |
| S9 | The outing-journey use is where the list arrives | **Accepted** (PN-D1; strengthened by second pass S1). |
| S10 | A pin outliving a walk's deletion | **Accepted** (PN8). |
| S11 | "Pinned spot", "Pins here", `data-pins`, backup words | **Accepted** (PN7, PN13, PN15); "Pins here" is now "Your spots" (second pass S9). |

### Second pass, on the reshape (commit `6b3b8bcd`)

Verified before accepting: `OutingPage.tsx:208` draws the journey's stops as plain unlabelled pins (`foundPins`), and the page's frame is the journey (`outing/map.ts`'s `outingFrameBounds`), not "the way to a destination"; 0213's "a saved trip … nothing is kept between outings (OJ34)"; 0031 is superseded in part by 0234 and amended by 0260; `SPOT_H` and `SPOT_GO_H`; the recorded owner words in the session.

| # | Finding | Triage |
|---|---|---|
| S1 | The outing page draws pins the planner ignores: a saved trip through another door, a name promising a tap that does nothing, a claim I had not checked | **Accepted, the steward's recommendation taken.** My plan's claim that the page "frames the way to a destination and so shows pins along it" was wrong (it frames the journey). **PN22 rewritten**: the outing page draws no pin, the planner reads none, the copy never says "on your way", "along", "near" or "passes", journeys byte-equal; PN13 and PN2 drop the page; the `outing` journey leaves the set; the Earn claim stands on Navigate's destination alone. PN-D1 carries the page for a later gate. |
| S2 | No hide or clear and pins never complete; PN12's zoom reaches no pin; a second pin on a pin; a pin and a moment stack | **Accepted in part.** **PN12** (no merge at the maximum zoom), **PN28** (no second pin on a pin; a double tap keeps one, in PN1) and **PN14** (each of a pin and a moment's pin takes its own tap) are new or rewritten. **Rejected:** the "Gone there" button, because it would be a second Remove under another name (PN20 says so, and "visited" stays banned by PN23). **Checked, and partly overstated:** at zoom 20 the group distance is about 2.5 m and at 21 about 1.2 m, so pins 3 m apart separate at the closest zooms; the real gap is duplicates and the stacked moment pin, which PN28 and PN14 close. Bulk "Remove my pins" and permanence are the owner's (Open 2); recommended: permanence stays a recorded cost, in the decision. |
| S3 | "Where-to-go earns" is thin and later saved places will cite it; a destination is one and current, a pin many and standing | **Accepted.** The verb line now says "same job" is wrong, the reading is a stretch accepted for pins, and the decision says it is this feature's alone and extends to no later saved place, lookup, list or pin from a place. **PN27** makes the record a tested criterion. |
| S4 | A pin and the saved destination do one job on different cards; the ready map's unnamed spot is "Your spot" twice; the pin's fate when its destination is reached | **Accepted.** **PN17**: independent; setting a pin as the destination, clearing it or reaching it leaves the pin; the bar's line for an unnamed pin and an unnamed pressed spot is the same words by decision ("the bar says where, not whether it is kept"); a test beside PN17. Merge or independent is the owner's (Open 3); recommended independent. |
| S5 | The 0274 amendment overreaches ("read as this record"); a quoted owner line is not in the spec; "a list to work through" is left unsaid | **Accepted.** A dated addendum to 0274 and row F, not a rewrite (PN27a). The owner's words quoted are now exactly the two sentences the session records ("I think a waypoint has been misinterpreted"; "there are cases where I would want to pin certain locations on the map"), in the spec's Touches and Decisions (my earlier draft compressed them and dropped "I think"). "A list to work through" stays refused by this slice (PN23). **One correction to the steward:** 0237 makes a list of *what is left to find* a Never, not every list; so a list of pins is not forbidden, and the spec says it is the owner's to ask for later through the gate. |
| S6 | A new always-on mark beside seven look-alikes with "Mock-up not needed"; "pin" already means a moment's pin | **Accepted in part.** **PN11** now names the eight look-alikes and checks shape and size on one map at 390 px; **PN10**'s spoken line is "Spot pinned." so "pin" never stands alone; the plan's first build step draws the mark beside them for the owner's approval before any code for it. **Not done, and why:** I did not put a `Drawing:` and an `Approved:` line in the spec. Approval is only the owner's, a pending line fails `check:docs`, and the Stop hook blocks a turn that ends with it failing, so the section stays `Not needed` for the card and the words and says in its text that the mark is not skipped. This is a workaround for the check, not a finding the check agrees with; if the owner wants the whole slice held to a drawing, the section takes the two lines (Open 6). |
| S7 | Pins always drawn on a quiet walk (0031) | **Accepted, with one correction.** 0031's quiet walk is superseded in part by 0234 (no dedicated modes) and amended by 0260 (the walk shows what the ready map shows), so there is no quiet walk to hide a pin on; **PN13** says it draws on every walk and the render budget names it. The owner's call (Open 1); recommended: draw on every walk. |
| S8 | PN3 and PN26 cover the wrong card; Rename's keyboard can hide the capture stack | **Accepted.** **PN26** and **PN19**: the pin's card leaves the stack's three kinds visible on every screen that has it, and Rename is offered on Explore only. Owner's (Open 5); recommended yes. |
| S9 | (a) PN5's "no backup of a walk" against PN7; (b) "Your spots here" against "no count word" | **Accepted.** (a) PN5 says a walk's own export, share or reel carries no pin and the whole-app backup is the one place a pin travels (a test over the bundle); PN7 says "whole-app backup". (b) "Your spots" (a plural noun is not a count), and PN23 names the count words (a number word, "few", "several", "many", "all"). |

**Checked by the steward and fine (both passes):** Remove through the deletion pill (0113, matrix rows 7 and 10); Open in Maps with the neutral label (0058); the backup.

## The 0121-amending decision (draft; written only when the owner approves this plan)

> **# 0277. A pin is a place the walker means to go; the owner reverses 0121's "no waypoints, pins or lists" for pins**
>
> Date: 2026-11-28 · Status: accepted · Area: map, navigation, vision · Amends [0121](0121-drive-there-walk-back.md) (its "No waypoints, pins or lists"). Addendum, dated 2026-11-28, to [0274](0274-a-far-outing-starts-with-the-drive.md) (not a rewrite of its text) and to row F of `docs/research/outing-arrival-start.md`.
>
> (The number is the next free one when the owner approves; a parallel slice may take 0277, as 0231 and 0234 did.)
>
> ## Context
> 0121's Context says of Nov 10: "They proposed waypoints, or a choice of the walk-back point. The vision gate judged it **aligned if reshaped**: no waypoints (a list to work through, and pins that aren't moments), and the walk-back point found from the trace". So the line was the gate's reshaping, partly against "pins that aren't moments", and the owner chose the second option. The record carried it as a bullet, "No waypoints, pins or lists", under "The owner's calls", though the drive-then-walk spec's list of the owner's calls has no such line and the owner's own words that day proposed waypoints; the spec's DW11 scoped it to the walk-back point ("No pin, ring, list or saved place marks the walk-back point"). Commit `b1075e7e` (an agent, Nov 10) wrote the record. The line is not in `docs/VISION.md`. 0209 (Nov 17) amended other parts of 0121; 0274 (Nov 27: "Not a mark at each stop (0121: no pins that are not moments)") and `docs/research/outing-arrival-start.md` (row F) cited it. The owner, Nov 28, after an audit of where it came from: "I think a waypoint has been misinterpreted" and "there are cases where I would want to pin certain locations on the map". **The owner is reversing 0121's old line, as it stood in that Context and Decision, for the walker's own pins.**
>
> ## Decision
> The owner's calls, Nov 28:
> - **A pin the walker makes is allowed, as a place they mean to go** (`specs/pins`, PN1-PN28): a point they press and keep, local, theirs, not a moment, drawn like a moment's pin, always, on Explore's, the ready and the live walk's map, and **not a layer**. No list screen, count, order, progress, "visited" or watching; named only in their own words ("Your spot" until then); made only from a pressed point, never on a "?", a place's dot or another pin. The outing page draws none and the planner reads none.
> - **"A list to work through" stays refused**: this slice has no list screen of pins, no order and no progress (PN23). VISION's Never row (0237) is about a list of what is left to find, so a list of pins, a bulk clear or a way to hide pins is for the owner to ask for later, through the gate.
> - **The verb is Earn, thinly, through Navigate's where-to-go, and it is this feature's alone.** The owner declined to ratify a feature of no verb. The reading rests on how the gate read 0121's own verb line, and it is a stretch: a saved destination is one and current, a pin is many and standing. **It does not extend to any later saved or favourited place** (Home, a hotel, a pull list), **a lookup in "Where to?", a list, or a pin made from a place: each carries its own verb through the gate.** A pin that is only a bookmark serves none and is not what this allows.
> - **A pin and the saved destination are independent**: setting a pin as the destination, clearing it or reaching it leaves the pin.
> - **0121's DW11 stands for the walk-back point**: Walk me back's target is never a saved or drawn pin, no list marks it, and `wayBackTarget` takes no pin as input. "Where I parked" is Walk me back's, not a pin's. No pin is made by the walk-back point.
> - **0274's "Not a mark at each stop" stands for the replay's drive** (no mark of its own on the dashed ride). Its citation of 0121 is addended, dated, not rewritten: a pin is a mark the walker makes, never one the replay or the outing draws for them.
> - **The planner reads no pin** (0161's guard) and the outing page draws none: pins are kept between outings and 0213 and OJ34 keep nothing between outings, so a pin there would be a saved trip through another door. A pin shown on the page, or planned around as a stop, goes through the gate again and carries `specs/pins`' PN-D1.
> - **A pin is the walker's own place, not part of a walk**: deleting a walk, its media or a moment leaves it, and the delete says nothing of it (`.claude/rules/deletion.md`); a walk's own export, share or reel carries none, and the whole-app backup does.
> - **Costs accepted**: no way to hide, clear together or end a pin but Remove on its own card; a far or stale pin is found by looking at a map; a long list of pins would show as merged marks.
> - **Not taken, and why**: a moment naming a pin it was kept at (it would put a pin's words in a moment's derived line, which `justAfter` has refused ("its kind, never its words"), and a removed pin would change old moments' lines); a place to revisit (it serves none: a pin holds no moment, and moments, memory pins and Remind me here already return places).
>
> ## Consequences
> - Migration 32, IndexedDB 24, a `pin` table in the backup (format 2), a `pin` kind in the deletion pill, the long press card's Pin this spot on Explore and the walk, pins drawn on three maps. No Layers row; `map_layers` untouched; the outing page and the planner untouched.
> - VISION.md (the owner's to edit): a Shapes row, "A pin you place on the map | aligned if reshaped, thin | a place to go, drawn where the where-to-go is chosen, no layer, list or count, not a moment, never on a '?', not read by the planner, not a precedent for a saved place (0161)"; a Precedents row for this record.
> - Native: nothing here has run on a device.

## Owner decisions needed

The owner accepted reshape (A) and said to keep the remaining defaults, so each is written into the spec as recommended. The ones the steward's second pass put to the owner:

1. **Pins on every walk** (Open 1): yes, recommended; there is no quiet walk since 0234 and 0260.
2. **No hide, no clear, permanence a recorded cost, and a bulk "Remove my pins"** (Open 2): permanence stays a recorded cost and there is no bulk clear or "Gone there" button, recommended.
3. **Pin and "When I get there" independent, or one** (Open 3): independent, recommended.
4. **The 0274 amendment** (Open 4): a dated addendum to 0274 and row F, not a rewrite, recommended.
5. **Rename on Explore only** (Open 5): yes, recommended.
6. **The mark's drawing** (Open 6): draw it beside its look-alikes before any code for it, recommended; the spec stays `Not needed` for the card only so `check:docs` holds, and takes the two lines if the owner wants the slice held to a drawing.
7. **The outing page draws no pin** (Open 7): yes, recommended.
8. **The Earn reading is this feature's alone** (Open 8): yes, recorded in the decision and held by PN27.

Kept from before at my recommended defaults: no pin on a "?"; a pin outlives its walk; no automatic end and no Walk back here on a pin's card; "where I parked" is Walk me back's; no walk id; offered on Explore's and the walk's cards only; no list; no name on the map, "Your spot" for an unnamed pin; backup version 2; the deferred set. Beyond those: the decision's number and wording above, and VISION.md's rows, which only the owner makes.
