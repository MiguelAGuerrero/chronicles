---
paths:
  - "src/lib/__tests__/walk-screen/**"
  - "src/app/walk.tsx"
  - "src/components/walk/{ReadyBar,useReady,PlaceKinds}.tsx"
  - "src/components/walk/layout.ts"
  - "src/lib/readyNav.ts"
  - "src/components/{OpenWalk,ReminderCard,RemindEditor,ui}.tsx"
  - "src/lib/{walkNav,walkGate}.ts"
---
# Walk screen: the ready bar and its drawer

The walk screen (`src/app/walk.tsx`), which is also Navigate, ready: its layout, the ready bar and its drawer (the grip, Done, the settings). The capture stack, the pills and the voice memo are in `walk-capture-stack.md`; Stop, the strip and the navigation bar are in `walk-strip-and-nav.md`. The codemap is in `docs/ARCHITECTURE.md`; the decisions and their history are in `docs/decisions/`.

- **Navigate is this screen, and it is one screen** (NR1-NR13, decision 0076; the owner, Nov 3: "one
  in the same", not a separate context from the walk's). `WalkRoute` in `walk.tsx` renders `WalkScreen`
  once the keeper knows; the walk is the keeper's open walk (`useOpenWalkInfo`), kept by id in state.
  With none, the screen is ready: `useReady` (`components/walk/useReady.tsx`) gives the one `WalkMap`
  its props and draws the ready overlay (chevron, banners, Locate, the moment stack, the ready bar). The
  map sits at one place in the tree in both states, so Start never remounts it (the e2e marks the canvas
  and finds the same one after Start). Start records in place: `useStartWalk().start(..., { inPlace:
  true })` writes the plan's meta while the screen holds the ready state (`holding`), then the walk's overlay takes over and the notice says it is recording.
  Stopped, the walk stays on screen (`ended`) until the replay replaces it. The chevron, Minimize and
  Back go through `exitPlan` (back to the tab beneath, Explore when there is none). `walkScreenShown()`
  is the route's, so the gate holds in both states. `useReady` reads its choices and one fix only while
  no walk is open (`active`). Its effects are the `ready` shell (`lib/ready/shell.ts`, tested with
  `fakePorts()` in `readyShell.test.ts`; the app's instance in `lib/ready/index.ts`), so the view imports
  no db or recorder (functional core, FC5).
- **One geometry for both states** (`components/walk/layout.ts`, `useStackLayout`): the strip is
  `BAR_H` (69) above the safe area; the captures are a column of 56 pt buttons at the right edge
  (camera nearest the strip, then mic, then note), inside the 640 column; the 44 pt edge buttons sit
  above them in the same column (Locate on the ready screen where Recenter sits on the walk, then
  walk me back, then the compass; the unwalked-streets button went with decision 0222, WB2). The ready bar at rest is the strip, at its height, with Start
  where the walk's actions end (Pause; Resume and Stop paused). The e2e checks the boxes match across Start.
- **The Layers button is in the bottom-left corner** (fix layers-corner, Nov 5, the owner): a 44 pt button just
  above the scale bar (`layersCorner`, `lib/stackSlots.ts`), not the right column's top, where the navigation
  bar's End button sat under it. The column has three edge slots since the unwalked button went (WB2) and the compass is its top; the pills sit above
  the button (`pillsBottom`). Its panel opens to the button's right, bottom level with it, growing upward
  (`cornerPanelBox`, `lib/layers/layout.ts`), stopping short of the capture column and the top overlay; it
  paints over the pills while open and closes on a tap on the map. Explore's button is still anchored from the
  top. Not run on a device.
- **The scale bar's inset is measured from the map's own bottom, which differs by state** (fix layers-pad, Nov 5): on the
  ready screen a spacer holds the strip's place, so the map ends at the strip's top; on the walk it runs under the strip.
  `scaleInsetBottom` (`lib/stackSlots.ts`) says which; passing the walk's value to the ready map hid the bar behind the
  Layers button. The panel's rows are padded 8 px (`rowPad`); at 12 "Town borders" wraps at 360 px wide. The `layers` journey
  measures both (the button clears the bar, rows keep off the edges, labels stay on one line).
- Walk options (the Explore switch, its range and kinds, motion, Share GPS log) are the strip's
  drawer (the owner, Nov 4), raised also by the strip's … since 0220: the walk's strip is the same `ReadyBar` as the ready
  screen's (`idPrefix="walk"`: `walk-bar`, `walk-grip`, `walk-summary`), pulled up by a drag or a tap on
  the numbers, with Pause (or Resume and Stop) at its foot. Mid-memo it is locked. `options-card` is its content,
  and Explore's settings are in it, not in a panel of their own (the owner, Nov 4): with Explore on, the
  "?" range (the ring on the map, fitted above the raised drawer), then the pocket alert and reminders; each saves as it
  changes. Last, after a rule, a short section of its own, "Explore", with the "What I'm into ›" row to its page, shown
  with Explore or scenic routes' Sights on (decision 0192, WI19, what-im-into-page audits 6 and 13,
  `.claude/rules/what-im-into.md`): it lasts beyond this walk, so it is never under "This walk".
  `settings` / `open-settings` / `settings-done` no longer exist; raising it closes any card, and Back or Escape
  lowers it (ReadyBar's own handler, only while its screen is focused, so never under that page). **Every Back or
  Escape handler on this screen waits for focus** (`screenFocused`: the spot card, the route preview; GapCard and
  Chronicle's sheet too): a page pushed over it keeps it mounted (what-im-into-page audit 1). A tapped reminder opens
  here only while it is in front (`whileFocused`, `lib/openers`); under a page it is kept and taken as the walk comes
  back (audit 9).
- **The ready bar pulls up** (`components/walk/ReadyBar.tsx`, NR7): a drag on its grip or its numbers,
  or a tap on them, raises it to 60% of the screen (`raisedHeight`) with `StartSettings` in a scroll
  above Start; a drag down, Back or Escape lowers it. At 88% the range ring sat under it (audit 1), so
  the map fits the ring into the part left above the bar. Mid-memo the bar takes no hold at all
  (`locked`; audit 4: a refused raise once left it part-way over Save). The summary (`ready-summary`)
  is the one button for a keyboard or screen reader: Enter, Space or `activate`, named with the numbers
  and the destination (audit 6); the grip is hidden from assistive tech. The walk's cards sit above the
  strip and left of the stack's column (`cardAt`, audit 5); the scale bar sits in the bottom-left
  corner at `SCALE_BOTTOM` (12, the owner, Nov 4), and the pills sit above it (audit 11). Its own spring is the app's (M5) with a 0.5 px rest, and the
  settings stay mounted until the lowering spring finishes, so the foot never jumps. The range ring
  shows on the map only while it is up in Explore. A long press on the ready map sets the destination
  (not while the bar is up or mid-memo); the resting bar then says `To <place> · <distance> away`.
- **The grip is a 28 px band, focusable (`tabIndex={-1}`)** (Nov 4, the owner: "I cannot lift the drawer",
  on the web; Explore's 24 px grip lifted). It was a 10 px transparent strip, and a touch on it went to the
  map canvas beneath, not the bar, so a finger's drag on the handle did nothing while a mouse drag, and a
  drag on the numbers (a `role=button`), worked. The first fix, `tabIndex`, lifted it in Chromium only on the
  handle itself; the band now lies over the top of the foot at rest (the foot, `pointerEvents="box-none"` and
  above it, takes touches only on the numbers and Start), so a thumb anywhere in it takes hold. The foot has no
  fill of its own, or it would hide the handle. `navigate-ready touch 1` and `touch 2` use real touch events
  (CDP), never the mouse; a test of this bar must too. Found in headless Chromium: iOS WebKit has not been run.
- **The raised panel has a way down you can see** (`tend walk-screen T45`, the owner's "Done + map tap", decision 0233): pulled up, `ReadyBar` draws "Done" (`ready-done`, `walk-done`) in ink at the top right of the panel's first row, which `ReadyBar` pins above the settings' scroll with the screen's heading (its `heading`: "Walk settings", "This walk"), so Done is read right after the heading, level with it, never scrolled away, and sends focus to the numbers once it lowers the panel (`tend walk-screen audit 35`), spoken by its word with the hint "Lowers the walk settings"; and a tap on the map above the raised panel lowers it, in each screen's map `onPress` (the ready map beside closing Layers; the walk's first, returning, so the tap draws no point, picks no route and opens no card; and, by `lowerFirst`, a tap on a pin, a memory, a "?" place or a long press, as the ready map's pin and long press: `tend walk-screen audit 30`). Both lower it through the bar's `onUp(false)` (the walk's `raiseOptions(false)`), the call Escape makes. Not run on a device.
- **The map keeps you above the raised drawer** (specs/walk-map-above-drawer, DR1-DR4, G9): `ReadyBar`'s `onHeight` (a listener on
  its own `Animated.Value`: the spring, the drag and the reduced-motion `setValue`) tells the walk's map a lift, `followLift`
  (`lib/followLift.ts`: 0 at rest, half the raised height up), through `WalkMapHandle.liftFollow`, outside React. Both follows
  jump to `liftedCenter` (an offset centre at the map's zoom and bearing), **never a padding**: maplibre-gl keeps a padding and
  counts it in every later fit (fix 2, as `showPoint`). With the ring (Places on) the follow is held only while the ring's fit
  lands (`ringHolds`, the fit's key from `onFitSettled`), and the ring's fit pads the part above the drawer (`aboveDrawer`), so the
  follow takes over without a jump. The `drawerfollow` journey measures the dot against the drawer's edge each frame.
