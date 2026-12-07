---
paths:
  - "src/lib/nav/**"
  - "src/lib/__tests__/navigation/**"
  - "src/lib/here/**"
---
# Navigation

Routing inside a walk (`lib/nav`): walk me back, Route here, the route sources, rules and the navigation UI. The codemap is in `docs/ARCHITECTURE.md`; the decisions and their history are in `docs/decisions/`.

- **Navigation runs inside a walk**, which keeps recording. The routes are
  computed on the device; nothing is sent anywhere.
  - Sources sit behind `RouteSource` (`lib/nav/types.ts`), so suggested spots
    or downloaded regions can add one without touching the navigator.
  - `traceRouteSource` routes along this walk's trace: walk me back, or back
    to a pin.
  - `streetRouteSource` routes over the streets derived from tiles. Before
    routing, `useNavigation` reads the streets between the two ends with
    `collect` (z14, behind the cover), then adds the cached ones.
  - `routeTo` tries the sources in order, and says why when none can.
- **Rules** (`lib/nav/rules.ts`):
  - a street must be within 150 m of each end
  - over 10 km is too far
  - off route means more than 50 m away for 2 fixes; it re-routes at once,
    then at most every 15 s
  - arrival is within 30 m
- **Walk me back takes the shorter way** (the owner's call, Nov 1, after a
  screenshot of a 513 m retrace around a block where a straight street ran
  ~300 m): the trace route and the streets already cached around you are both
  tried (`routeTo(..., 'shortest')`), and the trace is kept unless the streets
  are at least 10% shorter. Re-routes pick the same way.
- **Walk me back never cuts a corner.** A trace shortcut joins two points
  within 30 m only if they are at least 100 m apart along the walk: a loop,
  not the two sides of a corner. The first version cut corners through
  buildings; a screenshot showed it.
- **The destination is kept with the open walk** (meta `nav`), so a reload
  resumes, routing again. From the home, Route here or Walk here saves the
  destination before opening the walk screen. Stop clears it.
- **After the audit.**
  - **Routing:** joins happen per query (`WalkGraph.withExtra`), so the graph
    never grows. Both ends on one street piece link directly. The trace join
    is capped at 150 m; beyond that, the streets take over.
  - **Re-routing:** a failed re-route reads the streets again, at most once a
    minute.
  - **Arrival:** reaching the end of the streets counts as arriving, for a
    spot in a park or a block.
  - **The street read:** its time scales with the views (5 s each, 15–90 s),
    and Cancel stops it between views (`collect(centers, shouldStop)`).
    Following pauses while it runs, so `follow` doesn't fight the camera.
  - **The destination:** it waits for the first fix (a walk just started from
    the home has none). Every error clears it, so a reload doesn't repeat the
    failure, and it is only saved while the walk is still open. One route is
    found at a time.
  - **Go here's find and the re-read** (`nav/findGate.ts`, core; tend navigation 2, 3): each Go here is a find with its
    own number, and `goTo` asks `findGoesOn` after every await, so a Cancel holds wherever it lands and ends with its
    find. A failed re-route's re-read has its own flag and no spinner: a Go here meanwhile is found at once, and the
    re-read stops between views and adds nothing. `goHere.test.ts` runs the hook's own source with fakes.
  - **After the audit of tend navigation 2, 3:** a find that needs the map waits for a re-read under way to let go of it
    (`mapReads` refuses a second read at once), and a re-read's streets join the route only if that route is still
    followed (`sources.current` is the list it was read for). Cancel, a failure and a dismissed preview forget the saved
    destination only while no route is followed. The harness uses the real `mapReadLock()`: a lock-free fake hid this.
  - **Screen readers:** the bar is not a live region. The distance is
    announced at 100 m steps (50 m under 200 m), at start and on a new route.
  - **Bridges and tunnels** (the concept doc's "Bridges and Open in Maps"
    tab, NB1-NB7; Nov 3, after a route turned the owner off a bridge onto
    the path under it): see "Bridges and tunnels" in `.claude/rules/streets-fog-snapping.md`.
- **Open in Maps** (NH1-NH8, the owner's calls, Nov 3): the destination
  goes to the phone's maps app for walking directions, a fallback when the
  open data is wrong.
  - `nav/handoff.ts` (core) picks the app and the links: Apple Maps on iOS and
    iPhone or iPad browsers (an iPad asking for the desktop site reports a Mac
    with touch), Android's `geo:` chooser with Google's link after it, Google
    Maps in any other browser. `nav/openInMaps.ts` opens them with
    `Linking.openURL`, never `canOpenURL` first (Android 11+ says no for
    schemes not in `<queries>`).
  - Offered in the blue bar (`nav-handoff`), as the banner action of a route that can't be found
    (`onError(message, dest)`), on the long-press card (`spot-handoff`) and in
    the walk's viewer's More menu (`viewer-handoff`).
  - Called straight from the tap: a browser opens a window only from one.
    Navigation and the walk go on (on the web, tracing pauses while the page
    is hidden, as always). Only the destination leaves the device, on a tap.
  - The hint (`HANDOFF_HINT`) says recording pauses on the web: a hidden
    page takes no fixes. A failed route's banner stays until dismissed or a
    new Route here (`goTo` in `walk.tsx`), its action 44 pt.
  - **iPhone Home Screen app** (`navigator.standalone`): `window.open` of the https link left a blank
    window to navigate back from, so `mapsTarget` gives `appleApp` and the `maps://` scheme is set on
    `location.href`, which should open Maps without a window or an unload (unverified on a device).
  - The e2e replaces `window.open` and reads `window.__opened`.
  - **Not on "Off your route"** (the owner's call, Nov 3, retiring NH4): the
    first re-route clears the chip at once, so its button was rarely there;
    the bar's button covers it.
  - **Android is not a priority** (the owner, Nov 3): its `geo:` chooser
    opens a pin, not walking directions, and stays as it is.
  - **Deferred:** the dead-zone nudge. Open in Maps sits beside Walk on Explore's tiles, card, rows and long press and on
    Chronicle's star sheet and long press (decision 0195, `.claude/rules/open-in-maps-here.md`); the Explore mark is a pin with no
    card. The walk's own routing is "Route here".
  - **Native** (unverified on a device): Apple Maps from the app, the Android
    chooser, and an iPhone Home Screen app's `window.open` reaching Apple Maps.
- **UI.**
  - A blue top bar shows the distance left and where to, an Open in Maps
    button, and a white End pill. It is centered in the 640 column. The route (8 px, a 12 px white
    edge) is drawn only ahead of you, under the trace.
    edge) is drawn only ahead of you, under the trace.
  - A ring marks the destination, and a long press's spot.
  - A soft 60° cone on the walker shows the way they're going (`headingOf`:
    the last 20 m or more of the trace, `HEADING_WINDOW_M`, once moving at
    0.5 m/s or faster; the device's course only when it agrees with the trace
    within 45°, or when there is no trace yet and it isn't Android's 0). A
    phone's course once pointed east-north-east while the owner walked south
    (Nov 1). The map opens north-up; two fingers turn it and the compass brings it back (`map.md`, CP1-CP8).
  - **The cone is drawn through `coneHeading`, never the live dot's heading
    alone** (decision 0075, Nov 3: the owner walked north and the cone said
    east). The dot's direction shows only within 20° of the trace's, else the
    trace's; hidden while the dot holds still. `useGlideFrames` applies it on
    every fix and on every new trace heading. A test of heading reads the cone
    as drawn (`heading.test.ts`, the e2e's `heading 5`), with fixes that wander
    a few metres the same way for several seconds, never clean lines only.
  - **The web's cone turns with the map** (fix nav-heading, the owner's iPhone, Nov 21): it is a DOM element turned
    by `rotate(<heading>)` inside the puck, a maplibre `Marker` with `rotationAlignment: 'map'`, so the turn is
    from north on a map turned by two fingers. Square to the screen (maplibre's default) it was off by the
    bearing: backwards at 180°. Native draws the cone as a polygon on the map (`coneGeoJSON`), turned already.
  - Errors are 6 s banners. "Finding a route" is a spinner pill with Cancel.
    Walk me back (`arrow-undo`) shows once you are more than 50 m from the
    start.
  - The spot card sits above the capture row, hiding the pills. A map tap,
    walking 30 m, Back or Escape closes it.
  - A one-time hint after the first 100 m tells you about the long press.
  - From the home, "Walk here" (a star's sheet, or a long press at z12 or
    closer) opens the walk with "Walk started · recording".
  - A click within 1 s of a long press is ignored as its end. The e2e waits
    1.1 s before tapping the map after one.
  - "Off your route" shows as a chip.
  - Arrival shows "You're here: <name>" for 4 s, with a success haptic.
  - The long press on the walk map opens a small sheet: Route here, plus "What
    happened here (N)" when captures are near.
  - Walk me back is the top edge button.
- **Drive there, walk back** (DW1-DW14, decision 0121, the owner, Nov 10):
  - Walk me back's target is `wayBackTarget` (`nav/wayBack.ts`, core): the spot chosen with "Walk back here" (meta
    `way_back`, `{ walk_id, at }`, cleared by `stopWalk`), else where the last ride that has ended ended (`landingOf`, the
    first walked fix after it, published by `useLiveTrace` as `landing`; a ride under way is skipped), else the start.
    Never store the landing: it is read from the trace. It routes as `kind: 'start'` (trace and streets, shortest).
  - Its label is spoken only (the icon stays): "Walk me back to the start" / "to where the ride ended" / "to the spot you
    chose"; the bar names it "Start", "Where the ride ended", "The spot you chose". "Got off" named a bus (the steward).
  - The live walk's map writes `data-marks` (the rings drawn) under `window.__perf`; the way-back point is never one
    unless you are led there.
  - **E2E** (`E2E_ONLY=drive`): a drive is 45 s at 12 m/s; walking off must be under 3 m/s (`RIDE_RULES.edge`), or the
    ride joins across it as slow traffic and "On a ride" stays. A town's Explore tile opens its page; its card is
    behind `atlas-town-head`.
  - A pin's viewer has Route here.
- **Scenic routes** (SR1-SR15, decision 0095, the owner's calls, Nov 4): Route here offers Direct and one
  route per leaning switched on (green, sights, storefronts, and New to you, below), side by side, at most 30% longer.
  - `nav/scenic.ts` (core): `scenicPlan` (who gets the preview: not `start`, not with all leanings off, not
    past `SCENIC.maxM` 5 km), `routeOptions`, `scenicRouteSource` (re-routes keep the leaning, SR10),
    `rowWords` and `passesLine` (in words, never a score). `SCENIC` lives in `nav/rules.ts`.
  - **Distance over minutes** (VISION.md, Never; the owner, Nov 5): every row gives its route's own distance
    through `formatDistance` in the units setting (`rowWords(option, units)`, the card's `useUnits()`).
    Never a time, a difference ("N min longer", "60 m more"), "faster" or "fastest" on a route.
  - Green and storefronts: a search where an appealing metre costs `1 - s × appeal`, tried at `SCENIC.strengths`;
    the one gaining most within the detour wins, if it gains 100 m. Sights: stops on the way, chosen by
    one bounded search from each end (`StreetSource.reach`), never a full search per candidate.
  - `nav/scenicSignals.ts` (core): green from the tiles' `landcover`, as presence reads it (`classesOfLandcover`:
    grass/park and grass/garden a park, wood/* a woodland, PS4; `tileDecode` reads the layer), sights (marks of the kinds on in "What I'm into", never parks), the
    corridor (the detour's ellipse), and `probeOf`, the per-routing indexes.
  - `nav/scenicRead` (shell): the corridor's tiles and Overture's places, cancellable, null on any
    failure; its streets and places join today's caches.
  - **Never name an unfound place on a route** ("past places to find"): a route must not spoil a "?".
  - **Joins are indexed** (`streetRoute.ts`, a grid of `NAV.joinM` cells): a join scanned every line, 20 ms
    a snap over a city's corridor; the sights search snaps dozens.
  - The preview (`useNavigation` `preview`, `select`, `choose`, `dismiss`; `components/RoutePreview`): the
    highlighted route drawn as the route, the rest as `alternates`; a tap on a line highlights it; Back
    and Escape cancel. The chosen leanings go in meta `nav`'s destination; a reload routes on them with no
    preview, or the direct way when it can't.
  - Settings: meta `route_leanings` (`lib/routeLeanings`), loaded at launch; the switches are in both drawers.
  - E2E: `E2E_ONLY=scenic` (India Point Park, `scenicWorld`). Other journeys reach a route through the
    harness's `routed`, which takes Direct when a preview shows.
- **New to you** (NU1-NU10, decision 0293, G29, the owner Dec 6): a fourth leaning, off until switched on
  (`DEFAULT_LEANINGS` is the first three; a saved list is read as saved). It leans on `Signals.newToYou`, made by `newToYouFrom` from
  the corridor's streets and the walked street keys: **the keys are the replay's** (`streetKey`; one `Db.streetKeysBefore(MAX)`, never
  `visitedSegmentIds`, which holds ids only), so a street the row calls new is one the "first time down" clause would too.
  - The read (`scenicRead.read(…, { newToYou, openTrace })`) happens only with the switch on or on a reload of a way chosen as New to
    you (SR11); it is given 5 s and any failure is `unread` (no row, nothing called new). An unsnapped stopped walk with a fix in the
    corridor, or more than eight unsnapped walks (a rules change, `clearSnappedBuilds`, leaves all of them so until their replay opens),
    is `unread`.
  - A sample is unwalked only with no walked named line within 5 m; the open walk's own trace within 20 m counts its streets as
    walked (a walk has no visited rows until Stop). A row names at least one street run 50 m or more and gains 100 m on Direct.
  - Words: "down Hope Street, not on your walks"; beside another leaning's words the clause first, closed by "and". Never a count, a
    share, "No new streets on the way" (false when Direct is itself unwalked) or "familiar". "No walks of yours near here" only with
    New to you the only leaning, only Direct back and no corridor street walked (`newToYouNotice`).
  - The row wraps whole (no line limit); `previewFitBottom` clamps the map's fit (160 px of map above five rows at 390 x 844; at
    320 x 568 the card covers the routes: a recorded limit). Other previews keep their padding (NU10).
- **Only the routes while choosing** (fix preview-clutter, the owner's phone screenshot): with the preview open, the live map draws
  none of the walked trace, rides, gap stretches and links, fog, walked streets, storefront streets' shading, town borders, walkability tint or the earlier walks' lines (Where I've been)
  (`forPreview` in `nav/previewView.ts`, applied in `walk.tsx`); they come back as it closes. The e2e reads which of them carry anything
  (`data-drawn`, under `window.__perf`). Pins and the walker stay.
- **Time left** (QL17, QL18; `lib/nav/eta.ts`, pure): the walk's own pace (walked
  metres over moving time) once 100 m and 60 s are walked, clamped to 0.7–2.0 m/s,
  else 1.3 m/s. The bar says "450 m · 6 min · Your spot"; its label and the stepped
  announcements say "about 6 minutes left to"; the arrival line is unchanged.
  `useNavigation` takes a `pace` getter from the walk screen for the announcements.
