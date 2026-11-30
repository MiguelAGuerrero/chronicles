---
paths:
  - "src/lib/myPins/**"
  - "src/components/{MyPinView,PinActions}.tsx"
  - "src/lib/__tests__/my-pins/**"
---
# Pins: the walker's own marks (specs/pins, PN1-PN28; decision 0277)

A pin is a place the walker means to go: a point they pressed and kept. Its own record, not a moment and not a layer. The codemap is in `docs/ARCHITECTURE.md`; the reasons are in `docs/decisions/0277-a-pin-is-a-place-the-walker-means-to-go.md` and `specs/pins/`.

- **Three halves** (`.claude/rules/functional-core.md`): `myPins/core.ts` decides (the shape, the words, `groupMyPins`, `pinOffered`, `pressOnMark*`, `pressOnPin*`, `pinGo`, `pinCard`, `pinSetLine`), `myPins/shell.ts` is the factory over `ports` (`place`, `rename`, `remove`, `refresh`), `myPins/index.ts` is the instance and the views' hooks are `useMyPins` (a map's pins, read when it mounts and on a change) and `usePinSpot` (the long press card's Pin this spot).
- **Truth, one table** (SQLite migration 32, IndexedDB 24; `pin`: id, lat, lon, set_at, name). No walk id, no kind, no place name. Part of no walk: `deleteWalk`, `deleteMoments` and `purgeDerived` never touch it (PN8); the whole-app backup carries it (`pins.json`, format 2); a walk's own export, share or reel never does (PN5).
- **Remove goes through the Undo pill** (`DeleteSpec` `{ type: 'pin' }`, kind `'pin'`, decision 0113): hidden at once on every map, stored when the pill lets go, resumed after a relaunch; there is no second end button, no "visited", no "done" (PN20, PN23).
- **Not a layer** (PN9): no Layers row, no `map_layers` key. Pins are drawn like moments' pins, always, on Explore's, the ready and the live walk's map; never on the outing page, Chronicle's map, the replay or a day (PN13, PN22).
- **Nothing reads a pin about a place or a route** (0161's guard, PN5): presence, explore, outing, landing, areas, atlas, discovery and nav never import `myPins`; Walk me back's `wayBackTarget` takes no pin; `__tests__/my-pins/isolation.test.ts` scans the imports. A pin as a stop the outing plans around, or shown on its page, goes through the gate again (specs/pins PN-D1).
- **Made only from a pressed point** (PN25, PN28): never from a place, a "?", a star, a card or a search result; no Pin this spot on a press that lands on a "?" or a place's dot, or on a pin. The guard is at the gesture; a press beside a "?" still pins and nothing relies on it.
- **Words**: an unnamed pin is "Your spot", the same as an unnamed pressed spot; "Spot pinned." is said to a screen reader once and never drawn; a merged pin says "Your spots"; no digit that counts pins, no "visited", "done", "near", "passed", "left", "remaining" or "yet" (PN23, `PIN_WORDS`). Open in Maps carries the neutral "Your spot", never the name (PN18).
- **Rename is Explore's only** (PN19, PN26): a keyboard on the walk or the ready map would cover the capture stack.
- **Traps**:
  - A long press's `radiusM` is the press's own reach, so `pressOnMarkWithin` takes metres; `pressOnMark` takes a zoom and a pixel reach for the tests.
  - The walk's long press card wraps its buttons; Explore's puts Open in Maps and Pin this spot side by side so the card keeps one row of height (`SPOT_GO_H`, PN26).
  - **The mark** (`MyPinView`, the owner's candidate A, Nov 30): an ink teardrop 26 by 34 in a 44 px target, its bottom edge the point. The maps draw it from the `ownPins` prop (the three hosts' `useMyPins()`; a map whose host passes none carries no `data-pins` and draws nothing) and call `onOwnPinPress(pin)` for a mark of one pin; a mark of several zooms in by the map itself. `ownPinMarks` (core) groups (PN12) and says whether a moment's pin, this walk's or a memory's, is within 26 px, so the mark draws 26 px to its right (PN14). Web: DOM buttons, `data-testid=own-pin`, `data-beside`; native: `Marker`s with `offset`.
  - **The pill needs a host in front**: Explore had no `UndoToast`, and a tab that mounts after the walk screen (a reload of Navigate) took the pill into a hidden tab. `UndoToast`'s `front` puts the screen in front first; Explore (focused) and the walk screen pass it. A press within a second of the last long press is ignored by the web map: an e2e waits it out (`pins.js`).
- **Native** (unverified on a device): the Marker and its tap, the extra button at 320 px, Rename's keyboard, migration 32 on a real database, the pill with the new kind, `pins.json` through the share sheet, the screen-reader line. `docs/NATIVE_UNVERIFIED.md`.
