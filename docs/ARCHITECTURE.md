# Chronicles: architecture

A codemap: where the code that does X lives, what the code you are looking at
is for, and the invariants it must keep. Decisions and their history are in
`AGENTS.md`; the product is in `docs/PRODUCT.md`; how to test is in
`docs/TESTING.md`. Files are named, never line numbers.

## Bird's-eye view

Chronicles is a local-only companion for wandering towns on foot: one Expo
codebase for iOS, Android and the web (a fallback). Three tabs are the loop:
Explore before (storefront areas, places to find), Navigate during (Start, the
capture row, a live view of a minimized walk), Chronicle after (stars where
walks were, Walks | Days, replays). A walk screen opens over the tabs while
recording: a live dot and trace, capture buttons, navigation inside the walk,
Explore's "?" marks, memories from earlier walks. Stop opens the replay: five
beats in fixed order (streets read, fog clears, the path runs with a stop at
every capture, the card, name it). Nothing leaves the device: no accounts, no
backend, no simulation.

## Codemap

Every module in `src/lib` names its layer on its first line (`// @layer
core|shell|adapter|view`); the file is the one source, so the codemap doesn't
repeat it. `core` is what `npm test` can import with no fakes: decisions and
data, importing only core (type-only imports don't count), with no clock,
randomness, timers or module state. `shell` carries out a feature's effects,
`adapter` is a platform implementation behind an interface, `view` is a React
hook. `npm test` and lint check the layers; `.claude/rules/functional-core.md`
has the rules. `x.native.ts` / `x.web.ts` beside a plain `x.ts` is a platform
split (see Invariants).

### `index.js` and `src/app/` (routes; Expo Router)

```
index.js                     entry: imports lib/recorder (defines the background location task) before expo-router/entry
src/app/_layout.tsx          root stack: the tabs first, then walk, What I'm into's page and replay over them; opens the open walk at launch under a cover (lib/launchWalk), then reconciles the recorder; sets the audio mode; notes the launch path (lib/launchRoute)
src/app/(tabs)/_layout.tsx   the three tabs, Explore · Navigate · Chronicle; Explore opens first, at / (NV2); Navigate's press opens the walk screen (NR1)
src/app/(tabs)/navigate.tsx  Navigate's entry route (/navigate): Explore beneath, then the walk screen, ready (NR1, NR3)
src/app/(tabs)/index.tsx     Chronicle (/), where the app opens (0112): Memories as a journal with its open line (0155); Walks, Days and Map (stars by area at the level for the zoom, moment pins from z11, the HomeSheet, old-walk placement)
src/app/(tabs)/explore.tsx   Explore (/explore): the atlas of the areas near you (tiles, the area card; 0066, 0067); long press = What's good here / Walk here
src/app/into.tsx             What I'm into's page (/into, decision 0192): pushed over the walk screen and the tabs from both drawers' row and a place card's More, `?at=<kind>` opening at its row (lib/intoNav), the stack's Back, Escape on the web; components/IntoPage
src/app/your-data.tsx        Your data (/your-data, decisions 0241, 0249): pushed from the last row of Walk settings; Back up everything (lib/backup) and when the last file was made; Escape on the web
src/app/chronicle.tsx        the old /chronicle path: dismissTo("/") down to Chronicle (HC5, 0112)
src/app/walk.tsx             the walk screen, and Navigate: one screen and one map, ready with no walk open (`useReady`), else live trace and dot, fog, captures, navigation bar, Explore marks, memories, reminders, options, hold-to-stop
src/app/replay/[id].tsx      a walk's replay: the five beats; the path beat is a ceremony told over the map (lib/ceremony, components/ceremony), or the screen reader's steps; the card, naming
src/app/day/[key].tsx        a day's replay: the day's story told by the same ceremony (or the screen reader's steps), a quiet card
```

### `src/components/`

```
Screens' building blocks
  ui.tsx                     theme (AA colours), Button (press scale), HoldButton, LiftIn, Banner
  Modal.tsx                  the only Modal to import: renders react-native-web's Modal only while visible (portal leak)
  SwitchRow.tsx              a setting row that flips from anywhere on it; the Switch only shows state
  icons.tsx                  Ionicons through one Icon, KIND_ICON / KIND_LABEL per capture kind
  Ticking.tsx                text that ticks itself every second so its parent doesn't re-render
  ScreenError.tsx            what a screen that threw shows instead of a blank page
  webStyles(.web).ts         web-only page fixes: pinned viewport, long-press guards (nothing on native)
  pwa(.web).ts               web manifest and Apple home-screen tags, under the base path, from notify/pwaTags.ts's one list
Replay ceremonies (decisions 0085, 0086)
  ceremony/Stage.tsx         draws the frame on stage over the map: the clock (dissolving across a break, not drawn while faded out) and the line under it, Paused, the last view's date, the scrim under a card, the overlays by kind (the pictures on the map under the scrim); renders when an overlay arrives or leaves
  ceremony/overlays.tsx      OVERLAYS: one view per overlay kind (the type fails the build until every kind has one); OVERLAY_ORDER
  ceremony/Bubbles.tsx       notes and memos stacking in the bottom-left corner; a memo plays while its bubble says, pauses when held
  ceremony/Cards.tsx         a photo or video card that grows from the pin and shrinks back onto its place; the video plays in it; a moment's videos in turn (Turns, replay ceremony RC37); a held photo's drift
  ceremony/Stack.tsx         the stack at the edge (RC29-RC33): one entry a moment with a picture or a video, growing to the screen's bound, no number; one control that opens them in the viewer, 12 px under Next (48 dp to a finger on Android)
  ceremony/Pictures.tsx      the pictures the replay leaves standing on the map (RC28, RC34), placed by the frame's camera; each a 44 pt control that opens its moment (replay-ceremony ui 1); the map's pins are not touched
  ceremony/Still.tsx         a moment's small picture for the stack and the map: a small copy, a video's still, never a player
  ceremony/Grid.tsx          a stacked moment's grid in its card (MS17): its photos, swiping in, the scroll past nine; no video in a cell
  ceremony/Whispers.tsx      a passed place said over or under it on its own ground (projected from the map's centre and zoom), short of the stack; PassedNames: the passed places named on the last view, in body ink (replay ceremony RC25)
  ceremony/RollingClock.tsx  the time of day, its digits on reels
  ceremony/StepThrough.tsx   the screen reader's way: the story's moments one at a time with Continue
  ceremony/useCeremonyLoop.ts  the replay's engine (decision 0206): one frame loop outside the screens' rendering (useCeremonyLoop), and useReplay, which draws each frame on the map and the stage
  ceremony/useLive.ts        how a leaf of the stage reads the frame: useLive (one thing it shows) and useLiveStyle (what moves every frame, written on its element)
  ceremony/liveStyle(.web).ts  writeStyle: a style written on a view with no render (setNativeProps; the element's own style on web)
  ceremony/useRevealed.ts    the captures whose pins are up, one list per count
  ceremony/layout.ts         where the stage puts things, and the overlays' poses by frame (cardPose, picturePose, stackPose, bubblePose, whisperPose, passedPose), which pictures take a tap (pictureTaps), dateOf; the room and project() are core's (lib/ceremony/room, camera), re-exported
Chronicle's Memories (decision 0098)
  resurface/types.ts         MomentView, Signal, SignalExtractor (the extension point), Thread, Prefs, Pick
  resurface/terms.ts         the user's words folded into terms (case, accents, plurals, common words, aliases)
  resurface/extractors.ts    noteExtractor, captionExtractor, transcriptExtractor; signalsOf
  resurface/threads.ts       deriveThreads: a term in three moments on two days; THREAD_RULES
  resurface/pick.ts          resurfaceOrder / pickResurfaced: anniversary, thread, same month, older; seeded
  resurface/feed.ts          compose (deletes applied) and lately (newest first, a thread's moments lead within a week)
  resurface/lines.ts         every sentence: when, the card's label, a thread's line; numbers as words
  resurface/prefs.ts         Not this one, Show less, rename, remove; parsePrefs
  resurface/views.ts         captures into MomentViews; the From line
  resurface/section.ts       which Chronicle section after a route; sectionStore.ts holds it
  resurface/shell.ts         createResurface(ports): load, choices in meta `resurface_prefs`, saveNote, patch; index.ts is the app instance
  resurface/useResurface.ts  the view hook (reads on focus and after a delete)
  chronicle/                 SectionBar (Memories, Walks, Days, Map, Media; the selected Memories pill is the Contents button, its state in `lib/resurface/contentsStore`), MemoriesScreen (the journal's page and its screens), MemoriesMenu (the contents), ThreadsRail, ThreadScreen, MomentCard (a thread's cards), MomentPicture, MemoryMenu
The journal (specs/chronicle-journal, JN1-JN24, decision 0155): Memories as one sheet in book order, ending in an open line
  join/{rules,shell}.ts      Stack with previous (decision 0197): which moment is previous, and the join through the Undo window; `join/index.ts` the app's instance
  emptyWalk/{core,shell}.ts  Empty walk (decision 0187): a walk with nothing in it is dropped at Stop, with Undo; `emptyWalk/index.ts` the app's instance
  journal/page.ts            journalMoments (the feed's and an open walk's, oldest first), journalPage (rows: day headings, the slip, entries; the latest page)
  journal/lines.ts           dayHeading, clockTime, dateline (time, then place and walk once read; No location), entrySpoken, slipHead and slipSpoken (the slip's own date and its spoken name, BD1, BD4), the open line's labels
  journal/pen.ts             the open line's reducer: begin on the first character, save as typed, drop when emptied, Done, a kept capture, a failed save
  journal/target.ts          where an entry goes: the open walk, a moment of its own, or wait until the keeper knows
  journal/blocks.ts          noteBlocks (a page-written note's Markdown as blocks the sheet draws natively, mentions kept), sheetBlocks (the first twelve, and that it goes on)
  journal/rest.ts            blankHeight (the empty page's height, so the sheet's end shows the entry the page opened on under its date, and the stack since), anchorOf, peekStart (which rows that is)
  journal/bar.ts             footRoom: what the sheet keeps free under the journal's toolbar (JN41, decision 0178)
  journal/keyboard.ts        keyboardLift, viewportTop: how far a browser's keyboard hides the foot, how far iOS scrolled the layout viewport (used by threads/useKeyboardHeight.web)
  components/journal/        JournalPage (the sheet: opens at the foot, older entries added above), Entry (dateline and pieces, no card; a page-written note as native blocks), Slip (the resurfaced moment), OpenLine (the field, camera and mic; runs the pen through useCaptures; Open as a page hands the entry to the note's page), type (the owner's serif)
Media gallery (specs/media-gallery, MG1-MG22, decision 0139)
  gallery/types.ts           Show, Order, Zoom, Size, Shape, GalleryView (what is kept)
  gallery/layout.ts          galleryTiles (one per photo, video and memo piece, in the Sort's order), galleryDays and dayLine (a header per day, where in words), galleryBlocks (months and years: the cover, the place line), dayRows and blockRows (every row's offset known, MG12), tileLabel, withPiecePatch
  gallery/copy.ts            every sentence: the empty lines, the View menu's words, the place line's phrases; numbers as words
  gallery/view.ts            DEFAULT_VIEW and readView (meta `gallery_view`), zoomed, pinchStep, anchorAfter (the day kept at the top after a size change), fitFor
  gallery/shell.ts           createGallery(ports, { makeThumb }): load (newest read wins), the saved view, opened (a new open resets the filter and zoom), streetsFor (loose moments), thumbFor (small copies), patch; index.ts is the app instance
  gallery/                   (components/) MediaScreen (the FlatList with pinned day headers and getItemLayout; the viewer at a tile), GalleryBar (Years, Months, Days; View options; "Videos only"), GalleryTile, PeriodBlock, ViewMenu, usePinch (two fingers, the RN responder; `touch-action: pan-y` on the web)
Owner threads (decision 0104)
  threads/types.ts           Thread, Member, Link (all truth), ThreadsData, ThreadsChange (one atomic change)
  threads/rules.ts           thinThreads (dissolve below two), canMakeThread, threadForReply, replyChange, addChange, visibleThreads (what Undo hides)
  threads/timeline.ts        buildTimeline: oldest first, a reply under what it answers
  threads/responses.ts       responsesOf (every moment that answers a moment or its responses, from moment_link only), responseRows (the sheet's entries, RT4)
  threads/lines.ts           every sentence: size words from a fixed set, since March, answering, context, a heading
  threads/useKeyboardHeight(.web).ts  how far the keyboard reaches up: Keyboard events on phones, visualViewport on web (the note editor rises above it); `useViewportTop` and `useAccessoryRoom` (web only; 0 on a phone)
  threads/shell.ts           createThreads(ports, { schedule }): startThread, addToThread, removeFromThread, rename, deleteThread (Undo), reply, moments
  threads/index.ts           the app instance (the Undo window is `deletions`); useThreads.ts the view hook
  threads/                   (components/) ReplyDock (the viewer's toolbar: Respond, Edit, the Respond menu), AddToThread, MyThreads, OwnThreadScreen (a note as a NoteBubble, read in place), ThreadMomentMenu, ThreadMark (the made/found icon, decision 0105), ResponsesSheet and ResponseEntry (a moment's responses in a SheetFrame inside the viewer, decision 0131), useMomentPool (every kept moment; `every` adds a walk still open)
Home / tabs
  HomeSheet.tsx              the three-height bottom sheet (Animated + responders), Walks | Days, a place's walks, a day's timeline
  StarView.tsx               a star for a place; all one size; the 8 busiest carry names
  OpenWalk.tsx               the open walk kept above the tabs: walk, pauses, live trace, useOpenWalk / useOpenWalkInfo
  RecordingBar.tsx           the bar above the tabs while a walk is minimized: time, distance, camera, Stop, › back to the walk; its photo's editor, opened by itself (decision 0240)
  MomentBar.tsx              MomentBar (loose moments from Navigate's ready screen) and CaptureRow (the stack's controls and the note's page); Memories keeps moments from journal/OpenLine
  LocateButton.tsx           Locate me, an edge button
  atlas/YouAndAreaButton.tsx "Show you and <the area>": an edge button above Locate on the Explore tab and the raised sheet (specs/you-and-the-area)
  StartSettings.tsx          the walk settings, shown in the ready bar pulled up (NR7)
  walk/                      the walk screen's shared geometry (layout.ts), CaptureStack, AddToMomentPill (moment stacks), PlaceCaptureRow (a place card's Camera, Voice, Note, as icons), PlaceKinds (a place card's More: its kind's switches, specs/poi-hide-from-card), ReadyBar, useReady (the walk screen's ready state), ExploreSheet (the "Explore" pill and the sheet over the walk's own map, specs/explore-in-navigate)
  StackMark.tsx              the two-card mark of a moment holding more than one piece (MS8)
  GapCard.tsx                a filled or offered stretch: Keep, Not this way
  KeepGapsCard.tsx           the first replay's one question: keep every offered way (G15); over the map above the card's sheet, or inside the sheet where that would cover the walk (lib/replay keepAskPlace)
  ExploreSettings.tsx        the shared pieces of the drawers' settings: `RangeSlider`, `walkNote`
  IntoRow.tsx                the drawers' "What I'm into ›" row, opening its page (decision 0192)
  IntoPage.tsx               What I'm into's page: the kinds and Complexes' switches, headings pinned (`stickyHeaderIndices`), from lib/explore/intoPage
  NotificationSettings.tsx   the kind switches, permission state, the test notification
Captures
  CaptureView.tsx            CaptureViewer (full-screen photos and videos over a strip; a note as its page, a card for memos; More menu) and CaptureContent (plays memos and videos)
  notePage/                  a note as a page (NP1-NP14, decision 0151): JournalEditor.tsx ('use dom': TipTap, a WebView on phones), NotePage.tsx (the page, its saving, Aa, @, the camera and the Reaction tool, a mention's picture and its Edit menu over the media editor; NoteReader for the viewer), NewNotePage.tsx (a page begun at the tap; its reactions held until it is kept)
  CapturePinView.tsx         the round capture pin, grouped count, faint (memory) and found variants; a pin of one moment wears its reactions as ink bubbles from its bottom-left (`pinReactions`, RX17), an L on a video's pin (`reactionSpots`, RL12)
  reactions/                 ReactionPanel (the three families, RX6), ReactionMarks (glyphs and names, RX14-RX16; links to their lens with `onOpen`, RL2-RL5), ReactionSign (the face with a plus, always, RL6), ReactionsScreen and LensScreen (the contents' lenses, RX22-RX25)
  reminders/                 RemindersScreen (the reminders list under Memories' contents: a title, the moments' cards, one line when empty or failed; no list role, no count; RA2, RA5, RA8-RA10, RA20)
  MarkPinView.tsx            an Explore "?" mark: unknown, named, found
  Caption.tsx                CAPTION_STYLE, captionMetrics, captionTop, CaptionBar, CaptionField (the editor's Text tool)
  Baker(.native|.web).tsx    renders a photo's edits and caption into a saved copy, or the lines and caption alone into a clear PNG for a video (Baker.types.ts): react-native-view-shot over EditedPicture on native, canvas on web
  edit/MediaEditor.tsx       the Edit screen (ME1-ME23): crop and rotate, filters, Markup-style drawing, text, trim; an overlay inside the viewer, its own Modal elsewhere
  edit/tools.tsx             CropFrame, DrawLayer (pen, marker, eraser), FilterStrip, TrimBar
  edit/EditedPhoto.tsx       EditedPicture (one SVG through exportPlan's transform: FeColorMatrix filter, lines) and EditedPhoto (with the caption bar, full screen)
  edit/EditedVideo.tsx       EditedVideo (the player turned and cropped by view transforms, lines and caption in a layer taking no taps, the trim kept while playing), VideoPicture, useVideoSize
  edit/EditOffer.tsx         the editor after a capture: useEditAfterCapture (decision 0240)
  MemoryPreview.tsx          a memory pin's quick preview above the capture row
  ReminderCard.tsx           a flagged capture come back on the walk screen
  RemindEditor.tsx           Remind me here: how often, until when (drawn inside the viewer's Modal)
  WalkActions.tsx            a finished walk's More: remove media, delete the walk
  ConfirmCard.tsx            asks before a delete (an overlay, not a Modal)
  UndoToast.tsx              the Undo pill; only the newest mounted host shows it
  Enter.tsx                  plays one of the four entrances once at mount (lib/enter decides which)
Map
  map/types.ts               the shared WalkMap contract: props, handle, colours (FOG_STYLE, HOTSPOT, COLORS), GeoJSON builders, planViews, useZoomPins, pressRadiusM
  map/WalkMap.web.tsx        maplibre-gl: sources and layers, DOM Markers for pins, collect/collectView, a replay's frames (replayFrame), data-* attributes for the e2e
  map/sent.ts                nextSend: whether a collection is worth sending to a source (never the same again, never empty after empty)
  map/WalkMap.native.tsx     MapLibre RN v11: the same props; Markers; querySourceFeatures through invisible layers
  map/ScaleBar.tsx           the scale bar (lib/scaleBar decides its length)
```

### `src/lib/`

```
Recording and traces
  recorder/                  Recorder contract (types.ts); index.native.ts: expo-location background task; index.web.ts: navigator.geolocation + wake lock; emitter.ts: status
  session.ts                 the walk lifecycle: startWalk, stopWalk, pauseWalk, resumeWalk, reconcileOpenWalk; one open walk, re-entry guards
  geo.ts                     distances, projector, FixFilter and filterFixes (accuracy, staleness, speed), isBreak, splitAtGaps, settleJitter, dwellsOf / smoothDwells
  rides.ts                   readTrace: gates, rides, walked vs kept fixes; liveRuns, rideRuns, traceDistances, ridingAt
  quietEnd/                  a walk left running (decision 0272): core.ts the quiet point, untilEnd, the ask's words; shell.ts reads the point, moves a kept walk's end back
  liveDot.ts                 the dot's Kalman filter (LiveDot), DotStore, motion hints
  glide.ts                   the dot's glide between fixes, on a given clock
  steps.ts                   StepDetector: walking vs still from acceleration
  walkMotion.ts              askMotion, restoreMotion, useWalkMotion (expo-sensors permission; samples through motionSource/)
  motionSource/              motion samples: DeviceMotion on native, the devicemotion event on web
  useLiveTrace.ts            the walk screen's live trace: reads raw fixes every 2 s, feeds the DotStore, reports gaps and rides
  useGlidingWalker.ts        runs the glide as a render loop outside React; native: frames into a store the dot, cone and follow read (NF1)
  traceEnds.ts               where a walk began and ended
  gpsLog.ts                  the raw readings as text for Share GPS log
  shareLog/                  sharing that text: the share sheet, or a copy on the web (`lib/shareLog`: shell.ts, share.ts, index.ts)
  unitsStore/                the km or miles setting in meta `units` (`lib/unitsStore`: shell.ts, index.ts)
  lastFix.ts                 the last fix Navigate read, in memory
Streets, snapping, fog
  streets.ts                 OpenMapTiles road features to street pieces (deriveSegments, streetKey); the only file that knows the road schema
  snapper.ts                 trace to visited pieces: BUFFER_M, WALKED_THRESHOLD, STREET_MIN_M, along-not-across
  finish.ts                  snapWalk: derive, snap, place and summarize a walk behind the replay's first beat; pickArea, walkBounds
  tiles.ts                   ensureTileBuild (TileJSON build detection, purge on change), STREET_CODE, SNAP_RULES
  tileBuild.ts               reads the build from a TileJSON within a time limit
  tileMath.ts                z14 tile rectangles and edges
  db/segmentBounds.ts a piece's bbox and the z14 tile it is filed under
  summary.ts                 loadReplay (ReplayData for the replay, with where and when each passed place was passed) and suggestTitle
  replay.ts                  FOG_MS, litStreets (the first beat's streets, lit by the map as time passes), groupCaptures, timedRuns, traceUntil, walkerAt: the replay's shared pieces
  ceremony/types.ts          Story (paths, moves, moments, breaks, travel, passes), Frame, Overlay kinds, CeremonyOptions (the screen, the whole and its room), Ceremony (decision 0086)
  ceremony/story.ts          walkStory, dayStory, storySteps; metresAt, timeAtMetres, pathDrawnAt: what happened, no timing or look
  ceremony/rhythm.ts         the rhythm ceremony (RR1-RR19, replay pace RY1-RY22): rhythmPlan (the opening's dive, legs at a steady pace, stops, breaks as a hop or a stand, each moment's own time, a moment of several pieces whole with its videos in turn, no cap, the close: the walker standing, the pull-back, the last view's date and passed places; `stops`, where Next lands; the camera, worked out once; what stays behind), rhythmFrame (given a press, it says what lay between; the pictures standing, the stack, the scrim), laterLine, notePause
  ceremony/camera.ts         a ceremony's camera as plan data (replay ceremony RC11-RC16): cameraTrack walks a telling's time once and writes down the camera's moves (hold and re-frame, rise by the walker's speed across the screen, a card's pin settled under it, a break's pull-back and closing in, the dive from the whole and the pull-back to the card's view); cameraAt reads it per frame; fitCamera (a map's own fit of bounds in a room, RC23); project() (Web Mercator, as the map)
  ceremony/room.ts           the stage's room, pure: the screen as a ceremony is told it (StageRoom), the top row and bottom corner, cardWidth, cardSize, restCenter, cardFoot, the stack's and a standing picture's sizes (STACK, PICTURE), the stack's column and its slop on Android (stackEdge, stackSlop): shared by the stage's views and the camera; the top row as laid out and what it says (TOP_ROW, topRow: "Skip to end" where the row has room, else "Skip"; TOP_BUTTON)
  ceremony/stack.ts          the stack's bound for a screen and where each entry stands at a time (stackBound, stackSlots: landing, giving, first in first out; replay ceremony RC29-RC32)
  ceremony/pictures.ts       which pictures stand on the map at a zoom (standing: the later of two close together shows, with a layered edge; RC34)
  ceremony/clock.ts          tickClock, reanchor; nextStop and seekClock (Next, RY13-RY17); the frame loop's stepper (stepLoop, loopAgainst, nextLoop, holdLoop: replay ceremony RC5-RC8)
  ceremony/reveal.ts         the walked line read as a reveal (revealOf: whole runs, the run being walked and the share of it shown), cutRun for a map that draws it as data; a frame's hops as the gap-links layer's data (hopLines, hopsKey), linksWithHops for the card
  ceremony/said.ts           what is said over the map, pure: a whisper's and a name's rooms (WHISPER, PASSED, saidRoom, passedWidth), one whisper at a time, close ones said as one line (whisperGroups), a whisper beside a way up or down the screen (whisperBeside), and the last view's names, each beside its place or the card's one line clear of the walk (lastNames, nameRoom)
  ceremony/live.ts           the frame on stage, kept outside the screen (createStageLive): the loop writes it, the stage's leaves read it; overlayOf, stackUp
  ceremony/grid.ts           a stacked moment's grid (MS17): gridLayout (closest square up to 3×3), rowShare (a last row filled), gridShown, gridDuration
  ceremony/registry.ts       CEREMONIES, DEFAULT_CEREMONY, ceremonyFor: a new ceremony is an entry here
  backlog/                   placeBacklog: places old walks in the background, from the tiles in code (0137); shell.ts takes the snap and the reader
  mapReads.ts                one camera read at a time (mapReadLock)
Places and areas (v0.5)
  areas/types.ts             PlaceCandidate, TownOutline, BoundarySource, Area, WalkArea: the whole contract
  areas/assign.ts            places a trace by its 50 m pieces; the title place
  areas/rules.ts             AREA_RULES and the reaches
  areas/tilePlaces.ts the OpenMapTiles place classes (the only file that knows them)
  areas/outlines.ts          town outlines: townAt (the smallest outline holding a point, else points), withOutlines, hoodAllowed, the z12 tiles
  areas/shapes.ts            plane geometry shared by outlines and hoods: ring area, point in polygon, bbox, a point inside a shape
  areas/hoods.ts             neighborhood boundaries (HB1-HB16): `hoodAt` (the one rule for placing and Explore), `hoodGround`, `hoodExtentFor`, `groundOf`
  areas/groundDraw.ts        the selected neighborhood's line: one look, no properties (HB10, HB14)
  areas/useHoodGround.ts     the view hook: the ground from the kept tiles only
  areas/divisionTiles.ts     Overture's divisions schema (the only file that knows it): a tile's locality outlines and points and, at z12, its neighborhood shapes
  areas/outlineRead.ts       createOutlines: outlines read by tile and kept (`outline_tile`); outlineReader.ts is the app's instance
  areas/overtureOutlines.ts  the network side: divisions.pmtiles by byte range (z12 to decide, z10 to draw), the places' release
  areas/borders.ts           town borders to draw: bordersFor (tinted, firm, lined; simplified, 40 at most), outlineIdHere, outlineOf
  areas/useOutlineSet.ts     a screen's outlines (useOutlineSet) and a replay's or day's borders (useWalkBorders)
  areas/boundaryPack.ts, boundaries.ts         the boundary-pack format and the packs shipped (US)
  places.ts                  the home map's stars from walks, Area and WalkArea only
  placeAll.ts                placing walks one pass at a time, withTimeout (the shell beside places.ts)
  zoomOut.ts                 when the walks list zooms out
Navigation (inside a walk)
  nav/types.ts               Waypoint, Route, RouteSource
  nav/rules.ts               NAV: reach to a street, too far, off route, arrival
  nav/graph.ts               a small walking graph with A*
  nav/traceRoute.ts, streetRoute.ts         the two RouteSources: along this trace; over derived streets
  nav/navigator.ts           routeTo: first source that can, or why none
  nav/store/                 the destination in meta `nav`, and Walk back here's spot in `way_back` (shell.ts the factory, index.ts the app's instance)
  nav/wayBack.ts             where Walk me back leads: the spot chosen, where the last ride ended (`landingOf`), or the start; its words
  nav/useNavigation.ts       routing, re-routing, arrival and the street read on the walk screen
  nav/handoff.ts             Open in Maps: picks the maps app and its links per platform and browser
  nav/openInMaps.ts          opens them with Linking.openURL straight from the tap
  nav/eta.ts                 time left on the bar: the walk's own pace, clamped (QL17, QL18)
  nav/previewView.ts         what the live map leaves undrawn while the route preview is open (`forPreview`)
  nav/scenic.ts              scenic routes: who gets the preview, one route per leaning within 30%, the rows in words
  nav/scenicSignals.ts       green (landcover), sights and storefront streets of a corridor, the streets no walk has been down (New to you); their per-routing indexes
  nav/scenicRead/            the corridor's tiles and Overture places for a scenic route, and with New to you on the walks' street keys (shell.ts, index.ts)
  routeLeanings/             the "Scenic routes" switches in meta `route_leanings` (`lib/routeLeanings`: shell.ts, index.ts)
  kindWalk/                  a suggested walk where a kind is dense (`lib/kindWalk`: density, plan, words, its settings and prefs)
  fixtures/                  a town's fixtures (specs/town-fixtures, decisions 0225, 0255, 0268; G13, the data set): kinds.ts (the Fixture, isFixture; the contract's thirteen kinds from `presence/fixtureKinds.ts`; core), read.ts (the fixtures pack's only reader: its tile decoder, an in-memory source, a view's z12 tiles, nine at most; adapter), pack.ts (the pack's tile read over the places archive's manifest, `fixturesFileAt`, and `net/tileReader`; shell). No screen reads it yet; nothing is stored
  outing/                    plan an outing (decision 0196, specs/quick-circuit): candidates.ts (Candidate, Want, matches over facets by dimension), wants.ts (the vocabulary), stores.ts and storesRead.ts (the stores pack's record and its only reader), storesMerge.ts (the pack and the tiles' shops as candidates, chains by setting), pick.ts, plan.ts (over the walk planner's fitOrder), swap.ts, words.ts, dest.ts, arrival.ts (core); service.ts, prefs.ts (meta `outing_chains`), storesPack.ts (the pack's tile read over the places archive's manifest and `net/tileReader`), app.ts (shell); chips.ts (the shop rows and the attraction rows as one list), sources.ts (Explore's markable places as candidates), leanings.ts, areas.ts (where to look: the towns within a reach or toward a place), journeys.ts (the one machine: journeys of chapters over areas, decision 0211), journeyWords.ts, visited.ts (visited read from the trace), choice.ts, journeyPlan.ts (the plan a session carries and the chapter ahead; core, outing journey OJ1-OJ51); planStore.ts and plans.ts (meta `outing_journey`; shell); useJourneyBar.ts (the walk screen's part; view); useJourney.ts, useArrival.ts (view); components/outing/OutingPage.tsx
  roads/                     the road engine (decisions 0215, 0216, specs/road-engine; decision 0217): types.ts (Road, RoadSource, RoadWay), rules.ts (z12, the cost by kind), fromTiles.ts (a tile's main roads, cut to the tile), graph.ts (a directed graph in flat arrays, halves joined at tile edges), way.ts (one way by A*, a generator), corridor.ts (the tiles about a way), thin.ts (the line for the map), turns.ts (turns read from the road's geometry), drive.ts (one fix of a guided drive: the turn ahead, off the way, find again), words.ts (core); tilesSource.ts (the map's tiles as a RoadSource, adapter); service.ts (reads a corridor, builds the graph, finds one way in turns; shell), index.ts (the instance, read by `outing/useJourney.ts`); speech.ts (a turn said through expo-speech, adapter); useDrive.ts (a guided drive to one point, for `outing/useJourneyBar.ts`; view)
  walkPlanner/               the walk planner's page (`lib/walkPlanner`: planner, presets, exposure, words; app.ts the instance)
Filling gaps
  gaps/rules.ts              GAP_RULES: what counts as a gap, the paces, the budgets
  gaps/infer.ts              gapsOf, the likely way over street pieces (A*), certain / offered / nothing
  gaps/index.ts              reads a gap's tiles in code, memoized per build, walk and gap
  gaps/useLiveStretches.ts   the open walk's inferred and decided stretches (lives in OpenWalkProvider)
  tileCollector/             reads the tiles near a walk in code, no camera moves (re-snap after a decision); shell.ts takes the tile reader
Discovery and Explore (v1)
  discovery/types.ts         Place, Offered, Mark, Recall, PlaceSource, Kind, CategoryId
  presence/presence.ts       what a place is: the one table from poi classes, Overture's taxonomy, the places archive's classes and landcover to classes, each class's weight, category and kind; named (historic_name, historic); the unnamed pois kept and transit stops; SOURCE_TAGS; PRESENCE_CODE and PRESENCE_CARRIED (decision 0140, PR1-PR8, PS1-PS11)
  presence/everydayKinds.ts  Everyday places (EP1-EP10, decisions 0294, 0302): the food and shop kinds as the tiles' poi class and subclass, each its own glyph (none a find's); the Layers line (everydayLine), the signs from a map's loaded poi points (everydaySigns, nearestSigns), the web's label filter (everydayLabelFilter); presence's classes, curation and the atlas never read it (PS7)
  presence/fixtureKinds.ts   the fixtures pack's thirteen kinds (TF1, contract v9), spelled in presence since several are poi classes too (PS7); presence's classes never read them
  presence/notable.ts        the one name rule (notableName, notable.json) and the read-past of a neighbourhood (readPastNeighbourhood, after normalizeWords: the museum's, PS3, and community parks', decision 0172)
  discovery/tilePois.ts      the poi layer's adapter: places from points, their category and kind from presence
  discovery/curation.ts      what makes a mark, over presence classes: NEVER_MARK, BY_NAME (with recorded or historic_name), countsToward (the atlas's and the planner's rule) (PR7, PS5, PS6)
  discovery/archivePois.ts   the places archive's schema: placesFromArchive (the only file that knows it; decision 0103); its classes are presence's, ARCHIVE_CLASSES lists them (pinned, PW5)
  discovery/archiveMerge.ts  mergePlaces (one mark per place, PW8), keepFindKeys (a find keeps its key); the owner's edits are applied in chronicles-data (decision 0108)
  discovery/refine.ts        the kind pipeline's engine: Refinement, refine() (pure, in order; PC18-PC19, decision 0144)
  discovery/refinements.ts   REFINEMENTS (the registry), refineRead, kindParent/kindChain, isKindHidden, kindSwitch, kindRows (PC20-PC23)
  discovery/subtypes.ts      subtypes and small places (XS1-XS28, decision 0191; SP3-SP22, 0183): SUBTYPES (rows, plurals, defaults, small), DEFAULT_OFF, SUBTYPE_REFINEMENTS (a subtype by presence's `subset`), isSmallPlace (small only), passedNames, keepTheLows, foundRows
  discovery/parkKind.ts      communityParks: the first refinement, Parks into Community parks by name and what is near (PC1-PC5; its curation in communityWords.json, parkNotable.json; notable names are presence's notableName, PS3)
  discovery/green.ts         the tiles' park outlines, from presence's classesOfLandcover (PS4): GreenArea, greenFromTiles, outlinesOf; scenic routes re-export it
  discovery/archiveManifest.ts the manifest (PW2): parse, pickRegion, manifestDue, z12 tiles for a read, PLACES_BASE (the chronicles-data Pages site, PW16)
  discovery/archive/shell.ts createPlacesArchive: the manifest daily, the region, the read's tiles through net/tileReader; index.ts is the app's instance
  discovery/places.ts placeKey, normalization, same-place rules
  discovery/noise.ts         MARK_CATEGORIES, chains.json, isMarkable
  discovery/categories.ts the eight categories: labels, icons
  discovery/tileDecode.ts         one vector tile decoded in code (pbf + vector-tile)
  discovery/tileFetch.ts     fetches and caches decoded tiles per build
  discovery/recall.ts Remind me here's rules; recallCheck.ts: the check per fix, saveRecall / stopRecall, meta `recall_open`
  explore/explore.ts         checklists, membership, visibleMarks, routeMarks, findFor, foundList, passedLine
  explore/exploreRun.ts      one explore read (decoder, z14 + z11) and the build check
  explore/placeCard.ts       a place's card: its capture row and line (cardCapture), the find a kept card capture makes (findOnKept), a found card's moments (momentsHere)
  explore/useExplore.ts      Explore on the walk screen
  complexes/rule.ts          which named buildings are complexes, and of what kind: pieces joined by building id, judged once every tile holding a vertex is read (CX1-CX3, CX14)
  complexes/{types,geom,place,lines,kinds,mapLayer,extent}.ts   the complex type, the card's words and order, the kind switches, the map layer's style and data, the tile budget, a fix's complex (CX4-CX11, CX16)
  complexes/{shell,overtureReader,overtureSource,index,settings,useComplexes}.ts   the read and the derived `complex` store (shell), Overture's `buildings` and `places` tiles (adapter), the app's instance, the saved switches, the screens' hook (CX12-CX16)
  atlas/atlas.ts             the Explore atlas: near list, presence steps (findable kinds count markable places, AG1), thin rings (AG3), sketch, familiarity, labels; Sights and Local life (`KIND_GROUPS`, `groupsPresent`, `STRIP`, the tally keeping Sights by kind; SG1-SG14, decisions 0200-0202)
  atlas/extent.ts            a town's whole-outline extent and the z14 tiles a read takes, capped (TP1-TP3)
  atlas/hoods.ts             a town's page: every neighborhood inside its border, hamlets in, wards out (WT1-WT6, 0132)
  atlas/pockets.ts           a town's pockets of activity: peak picking on a smoothed 400 m grid (TP4)
  atlas/{readShell,read}.ts  the atlas's reads: areas near you, one ring or one whole town at a time (decoder); the factory on fake ports, the app's instance
  atlas/waitingPins.ts       the selected area's places on the map: a "?" where it has room, a dot where not (WT7, WT12-WT14)
  atlas/useAtlas.ts          the atlas's data and its read loop, while Explore is in front
  atlas/snap.ts              discrete navigation (DN1, DN10-DN13): what a drag or an arrow key means; one finger never pans Explore's map
  atlas/sheet.ts             the Explore sheet over the walk's map (XN): the pill's and the sheet's states, the row's places, what the map draws for the selected area, the frame, "Show you and <the area>"'s box and when it is drawn (YA1-YA5), the stack's lift and the row's cap on the column's real top, Walk to by screen, the z-order (core); sheetRide.ts: its two stores; useExploreSheet.ts: its reads and wiring (view)
  atlas/carousel.ts          Explore's row of area cards (EC1-EC15): the row's order, the selection, a swipe as a row step, the card a scroll settled on, the Storefront names kept near the selection
  explore/settings.ts        what I'm into, range, pocket alert (meta)
  explore/intoPage.ts        What I'm into's page, pure: its sections, rows (heavy, hint) and pinned indices (WI5-WI7, WI15)
  explore/settingsChange.ts  a kind switched on the page: the next settings, null before they are read (WI9)
  explore/reach/             a street or path close by, said on a place's card (rule.ts core, shell.ts, index.ts; RP20)
Activity density (AD1-AD16)
  activity/weights.ts        how much a poi or an Overture place counts toward density: presence's class weight (PR4)
  activity/points.ts         places as weighted points from both sources; one place once across them
  activity/release.ts        Overture's bucket, its listing, the newest release
  activity/reader.ts         OvertureReader: the generic net/tileReader with Overture's rules (z14, places that count, a missing release)
  net/tileReader.ts          TileReader and TileMemo: a PMTiles archive by tile, once per version, deadlines, a failed archive reopened
  activity/useOvertureRelease.ts the release known, for screens that judge staleness
  activity/overture.ts       Overture's places by tile (pmtiles, byte ranges); the release check (meta)
Map layers (ML1-ML13)
  layers/registry.ts         the list of layers: name, icon, default, legend rows (a layer is data)
  layers/state.ts            the stored setting decoded and defaulted; the old walk_layer read in once; needsStorefrontsRead
  layers/shell.ts            createLayers: the state and the panel's open flag as a Store (meta `map_layers`); index.ts is the app's instance
  layers/storefronts.ts, useStorefrontsLayer.ts  Storefronts as a layer: the remembered areas and the one read
  layers/useLayers.ts        the hook the maps call
  pastLines/core.ts          Where I've been (WB, decision 0222): a walk's walked line from its trace, simplified, its z12 tiles; nearLines, staleIds, prepareOrder
  pastLines/shell.ts         createPastLines: build (Stop), drop (a gap decision), prepare stale lines one walk at a time; index.ts is the app's instance
  pastLines/usePastLines.ts  the layer's lines near a centre for a map, read per area key and when preparing is done; the status words' state
Walkability (WK1-WK23, UF1-UF20, CG1-CG11)
  walk/form.ts               the rule and its one table of thresholds (judge)
  walk/cells.ts              cells on a fixed grid, judged from their 450 m neighbourhood through a spatial index
  walk/carGround.ts          the car cells as the areas the map draws (smoothed on a fixed lattice, fading toward the read's edge), their edge, insideCarGround; the read's edge as dashed lines (readEdgeOf, walkDrawingOf: T67); where a large area's name is written (carTextOf: T68)
  walk/hatch.ts              the car ground's hatch: its pixels (the web's addImage), its PNG (the native images), the legend's lines
  walk/types.ts              Band, WayFacts, TileFacts, WalkSource, WalkTile
  walk/bands.ts              the band table (bandOf), WALK_CODE
  walk/match.ts              bandsFor: ways to street segments by tile, EdgeGrid-style index, 35 degrees
  walk/layer.ts              drawFor, routeSegments, tilesAround
  walk/summary.ts            cellWords and countCells: an area said in words from its cells (the card's line)
  walk/bandWords.ts          each band's words and badge
  walk/ahead.ts              carStretches, alongRoute, aheadStep, warningLine; stretchLines and casingLines (the route's slate casing)
  walk/aheadWatch.ts         the heads-up's shell and Store
  walk/overtureSegments.ts   Overture's `segment` schema (the only file that knows it)
  walk/overpass.ts           Overpass's query and answer (the only file that knows it)
  walk/chain.ts              Overture first, Overpass second
  walk/overtureSource.ts, walk/overpassSource.ts  the network factories; walk/walkApp.ts is the app's instance
  walk/reader.ts             createWalkReader: the device's cache, one request at a time, deadlines (`walk_tile`)
  walk/switch.ts             the layer's switch (meta `walk_layer`)
  walk/useWalkability.ts, walk/useRouteWarning.ts  the hooks the maps and the walk screen call
Kind walk (decisions 0101, 0102)
  kindWalk/                  the kind walk: suggest.ts and plan.ts pick routes for a kind, density.ts, words.ts (core); prefs.ts, settings.ts (shells); app.ts the instance; useKindWalk.ts the view
Landing (v1.5)
  landing/analyze.ts         storefront streets, pockets, the landing point, from the grades
  landing/grade.ts           density along each named street, and its grades against the read
  landing/spatial.ts         buckets, single linkage, hulls: the analysis's planar helpers
  landing/read.ts            What's good here: decoder reads, remembered areas; the tiles' bytes go to runOffPage
  landing/compute.ts         computeRead: decode, streets, places, activity and the measure, one staged generator (DC13)
  landing/offPage.ts         createOffPage: a worker per read, else the page; same result either way (DC7, DC8)
  landing/runOffPage(.web).ts the instances: a worker on web (compute.worker.ts), the JS thread with a turn per stage on native
  landing/names.ts           storefrontNames: one name per strip at its label point, turned along its street (DC1, DC3)
  landing/workerJobs.ts      the worker's jobs: a read (computeRead) or an atlas ring (atlas/ringCompute.ts, audit 2)
  atlas/profile.ts           profileFrom: what a ring read keeps, from decoded tiles (core, so the worker runs it)
  layers/motion.ts           createMotion: whether the map moves, a promise for its settle (DC9, audit 7)
  complexes/shown.ts         nextShown: the complexes hook's next state, the same object when nothing changes (DC12)
  landing/view.ts            LANDING_CODE, LandingRow / LandingView, staleness
  landing/walk.ts            the strip chip and the dead-zone nudge
Memories, moments, days
  memories.ts                faint pins from earlier walks: memoryReader, groupFirst
  here/                      capturesHere: What happened here, across walks (shell.ts, index.ts)
  days.ts                    days from capture and walk times, never stored; the day's card
  locate/                    one fix for a loose moment: expo-location on native, navigator.geolocation on web
  useLocate.ts               the Locate tap
Captures and media
  useCaptures.ts             photo, video, memo and note capture; the voice queue; placing; UNDO_MS
  reactions/                 reactions (decision 0176): core.ts (the eight in three families, `pick`, `ordered`, `setsOf`, `migrateTypes`), lens.ts (the only gathering by reaction), shell.ts (read whole, `choose`, `hold`/`keep` for a new page, `saving` so a keep under way is not dropped, `notKept`; index.ts the instance), useReactions.ts
  reminders/                 reminders (specs/reminders-anywhere, RA1-RA27): lens.ts (the only gathering of moments by a live reminder, by the moment's own id, oldest first; `landing`, `canGoLater`), lines.ts (every word the list writes, `goLabel`), shell.ts (reads the reminders whole and whether a destination is saved; writes nothing; the newest read wins), index.ts (the instance)
  captureBus.ts              news of a capture kept or patched (thumbnail, place, note, caption, edits), between the bar, the row and the walk screen
  notePage/                  note pages (decision 0151): plain.ts (a page's words, through marked), head.ts, room.ts, autosave.ts (the save-as-you-write reducer), all core; schema.ts (adapter: TipTap's document, Markdown in and out, mentions as @[id|words]); pictures.ts (core: which mentions are pictures, their spoken name, when one says where it is from, the key a picture is made by), csp.ts (the page's Content-Security-Policy), pictureStore.ts (shell: each picture made once per photo and edit); `media/pictureData.ts` (adapter: a 720 px `data:` URL of a photo or a video's still; decision 0182)
  noteEdit.ts                NOTE_MAX (20,000), noteText, notePatch (a page's body and its mark)
  transcript/                memo transcripts (decision 0169): core (needsTranscript, isStale, spanOf), shell (the queue, one memo at a time), engine and cutter adapters (`.native` over expo-speech-recognition and the local module's `exportTrimmedAudio`), the `transcript` cache table
  useTranscript.ts           a memo's words for the caption (view); `components/MemoTranscript.tsx` draws it
  voiceTrim.ts               a voice memo's kept part (core, VT6-VT12): span, clock, state, the length and "Trimmed" words
  mediaEdit.ts               edits as data (core, ME5-ME21): rotate and crop against the original, the nine filter matrices, pen sizes and colours, the eraser's hit, simplify, trim, exportPlan (one transform for every renderer), parse/serialize
  editSession.ts             the editor's draft, undo/redo, close/discard/done (core)
  editOffer.ts               which capture's editor opens once it is kept (core)
  ready/                     Navigate, ready's shell (`createReady`: its choices, one fix, notes and moments' writes) and the app's instance
  captureEdits/              saving a moment's edits from a screen with no capture path: stored, then told on the bus (shell)
  videoEdit/                 an edited video as one file: the local module on phones, canvas + MediaRecorder on the web
  media/                     where files are kept: Documents (relative paths) on native, Blobs in IndexedDB on web; resolveMedia
  space/                     storage awareness (SA1-SA10, 0107): core.ts levels, words, the once rule; shell.ts reads the probe, keeps meta space_said/space_persist; probe.native/web.ts
  media/thumb.ts             the 240 px copy with expo-image-manipulator, or a video's 720 px still through `videoFrame` (expo-video on phones, a `<video>` on the web; VS1); thumbPlan.ts decides when and where (`frameAt`); thumbJob.ts runs one job per piece and name at a time
  thumbs/                    createThumbs(ports, { makeThumb, remove }): every preview's copy or still on one queue (`ask`, read fresh, standing down when the piece changed) and an edit's new still (`remake`); `useStill` (view) gives a preview its shown still and asks for one it lacks; index.ts the app instance (video thumbnails VS2, the audit)
  VideoMark.tsx              (components/) the play mark on its own ink ground over a video's still, on every preview (VS4)
  useMediaUri.ts             a capture's media as a playable URI
  pins.ts                    pinsFor: grouping captures by screen distance; pinReminded, the bell
  useReminded.ts             the captures with a live reminder, per map; re-read on recallCheck's onRecallsChanged and at nextExpiry
  momentPins.ts              moments outside walks as pins (Navigate, Chronicle) and Chronicle's fit around them
  captureBand.ts             what is left of capture from Chronicle (0112): a loose moment's toast on the ready screen, and whether the recording bar shows its camera
  moment.ts                  a moment and its pieces (decision 0123): face, faced rows, foldRows (SQLite's joined reads), placeAt (a moment on the trace at stop)
  openMoment.ts              the Add to this moment pill's life as a reducer (MS4, MS5): two minutes, 100 m from the first capture, dismiss, leave, start/stop
  momentPill/                its store on the app's clock (shell.ts, index.ts); the viewer's ask, run by the walk screen (MS12)
  pieceStamp.ts              a capture's stamp: a piece for an open moment takes no fix (MS3)
  splitPlace.ts              where a piece split out goes: the trace at its time, a pause's start, the last fix before a gap (MS16)
  split/                     Split out through the Undo window (shell.ts, index.ts): shown at once, stored after (MS16)
  export/bundle/             writeWalkBundle (shell.ts over db and clock) (deferred; nothing in the UI reaches it); export/ per-platform keepers; `backupIO()` per platform for the whole-app backup (the share sheet and the room on a phone, a download on the web)
  backup/                   the whole-app backup (specs/back-up-everything): core.ts the format (`chronicles-backup`, version 1), every store and meta key classified, the reader and its upgrade chain, a waiting delete left out, the page's words, `byteLimit` (the web's 4 GiB, decision 0266); zip.ts the zip's records and their reader, ours around fflate's `ZipPassThrough` (fflate's bytes within 65,535 entries and 4 GiB, ZIP64 past them; specs/backup-zip64); shell.ts the writer over db and clock; index.ts the instance
Deletion
  deletion/core.ts           what each delete takes; pending.ts: the Undo window on a given clock
  deletion/index.ts          the one Undo window wired to timers and storage; useDeletions.ts: useHidden / useVisible
  deletion/pieces.ts         one piece of a moment deleted after its Undo window; the last piece takes the moment (MS13); piecesApp.ts its instance
Notifications
  notify/core.ts             Notice, NoticeTransport, routeResponse: the contract
  notify/index.ts            notifier, the kind switches (meta `notify_off`, from notify/prefs.ts); builds from `db`, since `ports` imports it
  notify/pwaTags.ts          the Home Screen app's head tags as one list (core; GROUND, the page's colour); pwa.web.ts adds them, public/index.html carries those that name no file (specs/own-ground)
  notify/transport.native.ts expo-notifications; transport.web.ts: the service worker (public/sw.js, which also keeps the app's shell; scripts/shell-list.js); webNotice.ts: its message and URL; updateCheck.ts: the return check
  openers.ts                 stacked listeners for a tapped notification, newest first
Motion (animation)
  motionTokens.ts            MOTION timings, PRESS_SCALE, durationFor, HAPTIC_PATTERNS (each feedback kind's taps), nudgeAllowed, buzzOffered; REPLAY_RHYTHM (every number of the rhythm)
  motion.ts                  useReducedMotion, nativeDriver, feedback(kind): every haptic goes through here
  enter.ts                   which change gets which of the four entrances
  haptics.ts                 expo-haptics behind feedback(); on web only the pocket alert's nudge plays
  canBuzz.ts, canBuzz.web.ts whether to offer the pocket alert: always on a phone; on web, a touch screen
Session, screens and small helpers
  walkNav.ts, walkGate.ts         showWalk(): the one way to the walk screen, gated
  launchRoute.ts            the path the app opened on: a stale replay or day link at launch goes to Explore (NV2)
  launchWalk.ts             an open walk at launch: covered until it is read, the walk screen, then the recorder (NV2)
  walkEvents.ts              the open walk changed (started, paused, resumed, stopped)
  openWalkLoad.ts            latest-wins loader for the open walk
  useStartWalk.ts, startPlan.ts         Start and Walk here: the plan's meta, then the walk screen
  useTabMap.ts               a tab's map taken down while the tab isn't in front
  memoGate.ts                a memo recording anywhere blocks a start
  unsaved/                   the one holder of every capture that failed to save (core words, in-memory shell; UN1-UN15, 0196)
  settleWithin.ts            await a promise, but never longer than ms
  recordingBar.ts, quietLines.ts, format.ts, scaleBar.ts         the bar's line, counts as words, distances and times, the scale bar's length
  audioMode(.native|.web).ts setAudioMode: expo-audio on native, navigator.audioSession on web
  focus.ts                   focusOn(ref) (findNodeHandle doesn't exist on web)
  perfCount.ts               opt-in counters when window.__perf is set
  id.ts                      newId
  types.ts                   the data model (below)
  db/                        the Db contract (types.ts), SQLite (sqliteStore.ts, the factory; index.native.ts, the app's instance; migrations.ts), IndexedDB (index.web.ts), row mappers (placeRow, exploreRow), DERIVED_STORES / KEPT_STORES (stores.ts)
Layers (functional core, imperative shell)
  ports/                     Ports (types.ts: db, recorder, notifier, clock, newId) and the real instance (index.ts), the composition root a view hands a shell
  store.ts, useStore.ts      a shell's state (createStore) and a view's slice of it (useSyncExternalStore)
  meta.ts                    every meta key and key family with its codec; metaStore(db)
  __tests__/<feature>/       the unit tests, one folder per feature of scripts/features.js (arch/ holds the tree-wide checks, storage/ the Db contract)
  __tests__/fakes/           fakePorts(): memoryDb, the fake recorder, notifier and clock, one call log, failNext; held to db/index.web.ts by dbContract.ts
  (scripts/layers.js)        reads the layer tags and core's imports for layers.test.ts and eslint.config.js
  (scripts/affected.js)      what a change can break: changed files, the import graph, the tests (by feature) and e2e journeys to run, what nothing covers
  (scripts/features.js)      the feature map: each feature's sources, journeys, specs and rule; test:feature, check:specs and the rules read it
  (scripts/preview-pages.js) the preview address (decision 0206): a second build under /chronicles/preview/, its routes kept across a reload
```

## Invariants and boundaries

- **Truth vs. cache.** Walk, TracePoint and Capture are truth, append-only
  apart from the walk's own fields (its end moved back by the walker, 0272), a capture's placement at stop, and the
  deletes in `deletion/`. Pause and Still are kept truth beside them.
  StreetSegment, VisitedSegment, WalkSummary, Area and WalkArea are a cache,
  tagged with the tile build, and can be dropped and rebuilt. Recompute from
  the trace; never patch derived data.
- **Raw fixes are stored unfiltered.** `readTrace` (`rides.ts`) applies the
  gates at read time: accuracy over 50 m, staleness before the walk began,
  rides, then `FixFilter` per walked stretch (speed over 7 m/s, re-anchoring
  when the first accepted fix was the outlier), then jitter and still spells.
  Always pass the walk's `started_at`, pauses and stills, and read a finished
  walk's points up to its `ended_at` (`untilEnd`, decision 0272: readings after
  a walk ended where it went quiet stay stored; only Share GPS log, the export
  bundle and the backup read them whole). Walked-only
  consumers (snapping, walk me back, the solid line) use `tr.walked` with
  `tr.breaks`; walked-and-ridden consumers (places, placing captures, the
  replay's dot) use `smoothKept(tr)` with the pauses only.
- **Platform splits.** `x.native.ts` / `x.web.ts` sit beside a plain `x.ts`
  that only re-exports the native one for TypeScript. Metro picks per
  platform; the plain file is never bundled. The shared interface lives in a
  `types.ts` next to them.
- **Lifecycle lives in `session.ts`:** one open walk, re-entry guards, and a
  launch-time reconcile called from `app/_layout.tsx`. Stop writes `ended_at`
  (the hold's time, or where the walk went quiet when the walker chose End it,
  `stopEnd`'s ask, decision 0272) and `open: false` first, then stops the recorder, then opens the replay.
  Streets are derived later, behind the replay's first beat (`snapWalk`).
- **The background location task is defined when the bundle loads**, from
  `index.js`, before `expo-router/entry`. Never move it into a route.
- **Versioned cache** (`tiles.ts`). `ensureTileBuild()` reads the dated build
  from OpenFreeMap's TileJSON; on a change it purges `DERIVED_STORES` and
  nulls each walk's `snapped_build`, so the walk re-snaps when its replay next
  opens. Visited rows and summaries are kept until then, so the walks list and
  new-street counts keep working. `STREET_CODE` (bump when `streets.ts` derives different pieces from
  the same tiles) drops the street cache once and re-snaps every walk.
  `SNAP_RULES` (bump when `snapper.ts`, `AREA_RULES` or a boundary pack's
  edition changes what counts) re-snaps and re-places every walk through the
  `snap_rules` meta. `LANDING_CODE` (`landing/view.ts`, bumped by hand) marks
  remembered storefront areas stale; they are drawn dimmed until analyzed again.
  The Overture release (meta `overture_release`, checked at most daily by
  `ensureOvertureRelease`) is a second version: a landing row or an atlas
  ring measured with another release, or without Overture, is stale too
  (`isStale`, `readQueue`), and measured again.
- **Two map-data hosts.** The map's tiles come from OpenFreeMap; Overture's
  places come from its public S3 bucket (`activity/release.ts`), one PMTiles
  file per release read by byte range for the z14 tiles a read covers. Both
  are asked only for tiles: no key, no account, nothing about the user. The
  e2e checks no other host is reached.
- **One set of network rules** (`lib/net`, decision 0100): the app's own
  outside requests go through `net.fetch` (and every PMTiles archive through
  `net.source`): the host table in `net/policy.ts`, the app's name on a phone,
  OpenFreeMap left alone for a while after it refuses, a per-host off switch.
  MapLibre's requests for the map on screen don't pass through it. A new
  Overture release whose places no longer decode is passed over
  (`overturePlacesSchemaOk`).
- **Storage.** SQLite: all writes go through the single queue in
  `db/sqliteStore.ts` (the factory; `db/index.native.ts` builds the app's
  instance) with `withExclusiveTransactionAsync`; schema changes go in
  `MIGRATIONS` (`db/migrations.ts`), tracked with `PRAGMA user_version`. IndexedDB: bump
  `VERSION` and add an `oldVersion < N` step in `migrate()`. Never edit an
  existing migration. `DERIVED_STORES` (`street_segment`, `place`,
  `explore_read`) are cleared by `purgeDerived`; `KEPT_STORES` (`offered`,
  `mark`, `recall`, `checklist_area`, `checklist_item`, `find`) never are.
- **Screens read rows, never traces or media.** Chronicle reads walks,
  summaries, Area, WalkArea and capture rows; `backlog/` is its one read of
  traces. Media is reached only through `resolveMedia`.
- **The `npm test` rule.** Tests import only core modules, fakes and types, because `tsx --test`
  cannot load React Native. That is why `tileMath.ts` is split from
  `tiles.ts` (which imports the db), `thumbPlan.ts` from `media/thumb.ts`,
  `deletion/pending.ts` from `deletion/index.ts`, and so on: keep the rule in
  a core file and wire it in a shell or adapter.
- **Always-rules that are boundaries:**
  - Never import `Modal` from react-native; use `components/Modal`.
  - Never import Reanimated (it is in node_modules through expo-router);
    animation is React Native's own Animated through `lib/motion`.
  - Every haptic goes through `feedback(kind)` in `lib/motion`; every duration
    comes from `motionTokens.ts`.
  - Always `setAudioMode` from `lib/audioMode`, never `setAudioModeAsync`.
  - Going to the walk screen is `showWalk()` (`walkNav.ts`), never
    `router.push('/walk')`.
  - Only `tilePlaces.ts`, `tilePois.ts` and `streets.ts` know the tile schema (`presence/presence.ts` holds what each poi class is);
    no dataset is hard-coded in `areas/assign.ts`.
  - Reminder and pause code call `notifier`, never a platform API.
  - Every write to a reminder goes through `saveRecall` / `stopRecall`.

## Web exceptions to "native first"

Every feature is built on the Expo modules the phone app uses. Web gets its
own code only where no Expo module covers the feature on web:

- **Map:** maplibre-gl (`map/WalkMap.web.tsx`). MapLibre RN has no web build.
- **A storefronts read's background thread** (explore-dense-city DC7, decision 0160): a web worker (`landing/runOffPage.web.ts`,
  `landing/compute.worker.ts`, built by Expo's export as a file of its own). No Expo module gives the web, or a phone, a
  background JS thread; native runs the same `computeRead` on the JS thread with a turn before each tile and stage. A
  worker that can't start (a page left open across a deploy asks for the old worker's file) leaves the read to the page.
- **The place-name pack** (Place search, decision 0184; the owner's answer of Nov 16, "Fetch on first search"): on the web the pack is
  a file of its own with a fixed name under the base path (`packUrl`, `PACK_FILE` in `gazetteer/pack.ts`), fetched from the
  app's own site the first time search opens and kept in memory (`gazetteer/source.web.ts`); phones bundle it with `require`
  (`source.ts`). The web build is one entry script, so a `require` inlined the 5.6 MB pack in it, downloaded and parsed at every
  launch (10.7 MB before, 5.0 MB after). `scripts/copy-maplibre-worker.js` copies the one committed pack into `public/` on
  install, before `export:web` and after `scripts/build-gazetteer.js` writes it. A fetch with no answer in `PACK_FETCH_MS` (60 s) is
  "Search is unavailable." with Try again (audit 1). No host is added and nothing is sent. Trap: the name is fixed, so a page left open across a
  deploy fetches the new pack, never a 404 (`public/sw.js` keeps the app's shell and never the pack, `compute-*.js` or a tile: decision 0283); a change to the pack's format must stay readable by
  the page before it, or that page shows search's "unavailable" until a reload. The query (`?v=` the credit's date) only keeps
  a new page off an old pack in the browser's cache. A page loaded online that goes offline before its first search has no pack.
- **Announcing a swipe's area** (DN12): a visually hidden `accessibilityLiveRegion` Text on Explore (`atlas-snap-said`, web only).
  react-native-web's `AccessibilityInfo.announceForAccessibility` is an empty function; phones announce through
  that call alone, since a live region as well would say it twice on Android.
- **The replay's per-frame styles** (replay ceremony RC7, decision 0206): `ceremony/liveStyle.web.ts` writes a card's
  place or a bubble's fade on the element's own style, and `ceremony/RollingClock.tsx` rolls its reels by a CSS
  transition. React Native's `Animated` is the module for this, but react-native-web's renders the animated view again on
  every value changed from JavaScript (it has no native driver and its views no `setNativeProps`): a React commit per
  frame per view, which is what the engine exists to stop. Phones use `setNativeProps` and the native driver.
- **Storage:** IndexedDB (`db/index.web.ts`, `media/index.web.ts`).
  expo-sqlite's web build needs `SharedArrayBuffer`, which needs cross-origin
  isolation headers GitHub Pages can't send; expo-file-system has no web build.
- **Location:** `navigator.geolocation` (`recorder/index.web.ts`,
  `locate/index.web.ts`). expo-location's web watch emits fixes under the
  browser's watch id but looks callbacks up by its own, swallows errors and
  never asks for high accuracy.
- **Caption and edit baking:** canvas (`Baker.web.tsx`). react-native-view-shot has no
  web build. The filter is applied to the pixels with the same matrix as the
  screen (`ctx.filter` isn't dependable in Safari).
- **Edited video:** canvas + `MediaRecorder` + Web Audio (`videoEdit/index.web.ts`).
  No Expo module re-encodes video; phones use the local module
  `modules/chronicles-video-edit`. The web player's video size comes from a
  detached `<video>`'s metadata (`probeVideoSize`): expo-video's web player has
  no video track.
- **A video's still** (video thumbnails VS1, VS8): a detached, muted `<video>` seeked to the kept part's start and
  drawn on a canvas (`videoFrame` in `media/index.web.ts`). expo-video's web `generateThumbnailsAsync` throws "not
  supported on Web yet"; phones use it. The still is kept in the media store; nothing leaves the page.
- **Notifications:** a service worker (`public/sw.js`, through
  `notify/transport.web.ts`). expo-notifications has no web build. Local
  only; scheduled notices are page timers.
- **The Home Screen app's own files** (decision 0283, specs/offline-shell, G22): the same worker keeps the app's shell on the
  phone so a launch or a reload with no line is local. A web exception: a phone's app is its binary, a web app is its files.
  `scripts/shell-list.js` (run by `pages.yml` after the export and the one-bundle check) lists the page, the one entry script,
  the styles, the fonts, the manifest, the icons and the map's worker by pattern, hashes each and writes the list into
  the built `sw.js` in place of its marker line (`const SHELL = null; // @shell-list`); unbuilt, the worker keeps nothing. Caches are named
  `chronicles-shell|<scope>|<version>` and complete only with their marker written last; a keep fetches past the browser's cache
  and only the files whose bytes changed, checks each against the list and fails whole on a byte that differs. A navigation is
  answered with the kept page only when page, script and style are all kept; otherwise the network answers and the shell is kept
  behind it. A deploy runs on the launch after it is kept, and the previous build's copy stays until the next activation for a
  page still open. **Never kept:** the gazetteer pack, `compute-*.js` (so the launch after a deploy runs the old script against
  the new read's worker, and a worker that fails to load falls back to the main thread, decision 0160), tiles, archives, every
  other host. `preview/` is the preview's scope: the production worker leaves it to the network and clears only its own caches.
  `notify/updateCheck.ts` makes a return to the front ask for a new worker at most once in five minutes (KS11).
- **The page's own ground and an unknown address** (decision 0282, specs/own-ground): `public/index.html`, a template that
  Expo's `output: "single"` reads before its own default (`@expo/cli` `webTemplate.js`; it fills `%LANG_ISO_CODE%` and
  `%WEB_TITLE%`, and appends the script and style tags, and `theme-color`, a description and `extraHead` when the app config sets them: none is), is Expo's default markup plus `html, body` in the app's
  `#f4f2ee` with `color-scheme: light` and the Home Screen tags that name no file. The manifest link and `apple-touch-icon`
  name files under the base path, which a static page cannot follow, so `pwa.web.ts` still adds them once the script runs
  (Add to Home Screen while the script loads gets a screenshot icon and no manifest). `dist/index.html` is still what
  Pages serves as `404.html`, so the template is every unknown address's first page too. `src/app/+not-found.tsx` sends an
  address that is no page to Chronicle at `/` (`router.dismissTo`, as `chronicle.tsx`), quietly. The colour is held in
  `theme.bg`, `GROUND` (`notify/pwaTags.ts`), the template and the manifest's two colours; a test holds them equal.
- **Audio mode:** `navigator.audioSession` (`audioMode.web.ts`). expo-audio's
  web `setAudioModeAsync` is an empty function, so `playsInSilentMode` never
  reached the web, and iPhone browsers played memos and videos silently. The
  Audio Session API (Safari 16.4+) is the web's equivalent: `playback` plays
  with the ringer off, and `play-and-record` is used while a memo records.
  Always go through `setAudioMode` in `lib/audioMode` (a lint rule enforces it).
- **Motion samples:** the browser's `devicemotion` event
  (`motionSource/index.web.ts`). expo-sensors 58's web DeviceMotion has no
  `addListener`; its permission and availability calls are still used.
- **Which maps app** (Open in Maps): on web, `nav/openInMaps.ts` reads
  `navigator.userAgent` and `maxTouchPoints`, since `Platform.OS` is just
  `web` and no Expo module says which phone a browser runs on. The link
  itself goes through React Native's `Linking`, as on a phone.
- **The keyboard's height** (Respond's note, fix respond-bottom): `threads/useKeyboardHeight.web.ts` reads
  `visualViewport`. react-native-web's `Keyboard` reports nothing and its `KeyboardAvoidingView` does nothing, and
  `#root` is pinned, so a field near the foot was left under the keyboard.
  The same file's `useViewportTop` reads `visualViewport.offsetTop`: iOS scrolls the layout viewport for the keyboard and
  what is pinned to its top (the note page's head) is drawn that far above the screen (fix notes-expand-keyboard).
- **Can it buzz** (the pocket alert's switch): `canBuzz.web.ts` asks
  whether the pointer is coarse and `navigator.vibrate` exists. iPhone Safari has no
  vibrate and its switch haptic needs a tap, not a location update, so it is not offered (decision 0138);
  desktop Chrome has `navigator.vibrate` and no motor (audit 4);
  expo-haptics has no availability call. The buzz itself goes through expo-haptics, as on a
  phone (decision 0079).
- **The room left** (storage awareness, SA1, SA10, decision 0107): `space/probe.web.ts` reads
  `navigator.storage.estimate()` (the quota minus what the app uses) and asks `navigator.storage.persist()`.
  expo-file-system's web build reports `availableDiskSpace` as 0, and no Expo module asks a browser to
  keep an app's data. Phones read `Paths.availableDiskSpace` (`space/probe.native.ts`).
- **The safe area's insets** (fix memories-weird-state): `SafeInsets.web.tsx`, under the root layout's
  `SafeAreaProvider`, gives the insets as the `env(safe-area-inset-*)` paddings alone (`lib/safeInsets`).
  react-native-safe-area-context's web provider clamps them against `window.innerWidth/innerHeight`, which
  iOS Safari reports as the visual viewport: a resize during a pinch-zoom left the tab bar half the screen
  tall, its tabs squeezed into one point, until a reload. Phones keep the library's insets (`SafeInsets.tsx`).
- **Browser fixes** with no native counterpart: `webStyles.web.ts` (pinned
  viewport, long-press guards) and the muted-autoplay fallback.

Before adding web-only code, check `node_modules/<module>/build/*.web.*` for
a web implementation, and add the exception to this list and to `AGENTS.md`
with its reason.

## Data model

Truth (`lib/types.ts`):

- `Walk`: id, started_at, ended_at, title, epilogue, open, area, snapped_build.
- `TracePoint`: walk_id, t, lat, lon, accuracy_m, speed, course. Raw, unfiltered.
- `Moment` (decision 0123): id, walk_id (null for a loose moment), t, lat/lon
  (null until placed: its one fix, or the trace at stop, `placeAt`), segment_id,
  and `pieces`, its media in capture order, never empty. Every moment kept
  before the moment table has one piece under the moment's own id, so threads,
  replies, reminders and finds point at the same ids as before.
- `Capture`, a moment's piece: id, moment_id, t (its own capture time), kind
  (photo | video | voice | text), file_path, body, caption, caption_y,
  thumb_path, edit (a photo's or video's edits as data: rotate, crop, filter,
  lines, trim; SQLite migration 17 stores it as JSON, IndexedDB keeps the
  object; `parseEdit` reads both, decision 0090), body_format (a note's body is
  Markdown the note page wrote: 'md'; null or absent, it reads as stored;
  SQLite migration 25, IndexedDB keeps the record whole; decision 0155). Media
  files and small copies are named by the piece's id.
- Screens read `Faced` moments (`lib/moment.ts`): the moment's own fields with
  its face's media (`face`: the first photo or video, else the first piece),
  the face's id as `piece_id` for media writes (`db.updatePiece`), and every
  piece. A place write is the moment's (`db.updateMoment`).
- `Pause`, `Still`: walk_id, started_at, ended_at.
- `GapDecision` (`gap_fill`, kept): a stretch kept or dismissed, with its line, so a map update never moves it.

Reactions (`reactions/core.ts`, truth, decision 0176): `StoredReaction` (`reaction`: moment_id, family, reaction,
set_at; one row per moment and family). A moment carries nothing of them; `deleteMoments` and `deleteWalk` take its rows.
SQLite migration 29 and IndexedDB 22 made it and moved each note's old `capture.note_type` onto its moment (the column
stays, unread).

Owner threads (`threads/types.ts`, truth, never derived, decision 0104): `Thread`
(`thread`: id, name nullable, created_at), `Member` (`thread_member`: thread_id,
moment_id, added_at) and `Link` (`moment_link`: from_id answers to_id). A moment
carries nothing of them. `applyThreads` dissolves a thread left with fewer than two
members in the same transaction; `deleteMoments` and `deleteWalk` take the
memberships and links of their moments. SQLite migration 22, IndexedDB 17.

Cache (`lib/types.ts`, `areas/types.ts`): `StreetSegment` (id, name,
kind_detail, length_m, geometry, build), `VisitedSegment` (segment_id,
walk_id, covered_fraction, first_t, street_key), `WalkSummary` (distance_m,
ride_m, duration_ms, new_streets, streets_walked, photos, videos, voices,
notes, streets_read), `Area` and `WalkArea`, `OutlineTile` (`outline_tile`:
the town outlines one tile held, keyed `z/x/y` (z12 to decide, z10 to draw), with its release; TO12, TB7),
`WalkLine` (`pastLines/core.ts`, `walk_line` and SQLite's `walk_line_tile`, migration 30 and IndexedDB 23: a walk's walked
line simplified, its bounds and z12 tiles, `code`; a cache of the trace that no tile build clears, decision 0222).

Discovery and Explore (`discovery/types.ts`, `explore/explore.ts`): `Place`
(cache, per build, `markable`), `Offered`, `Mark`, `Recall` (kept),
`ChecklistArea`, `ChecklistItem` (with `maker`, `made`, and `gone_at` once its area's list drops it; migration 32), `Find` (kept), `ExploreRead` (derived).
Landing (`landing/analyze.ts`, `landing/view.ts`): `AreaAnalysis` (strips,
pockets, graded stretches, landing), stored as `LandingRow` in the `landing`
store (kept across builds, shown stale; `overture` names the release it was
measured with). Density's input is `ActivityPoint` (`activity/points.ts`),
never stored. Navigation (`nav/types.ts`): `Waypoint`, `Route`,
`RouteSource`; the destination is meta `nav`.

Meta is a key/value table (`getMeta` / `setMeta`): every key and `<family>:<id>` is declared in `lib/meta.ts` (`META`,
`META_FAMILIES`; about forty keys and seven families), each with its owner and encoding.

**Truth or cache, store by store:** `backup/core.ts` (`STORES`, `META_KEYS`, `META_FAMILY_KEYS`) classifies every
SQLite table, IndexedDB store and meta key as backed up or cache, with its reason; `backup/core.test.ts` fails on a
table, store or key it does not name (back-up-everything BK3). Memo transcripts are the one cache the backup carries.
`db/stores.ts` holds the tile-build cache (`DERIVED_STORES`) and the kept discovery truth (`KEPT_STORES`).

Migrations: SQLite has 32 (`db/migrations.ts`, `PRAGMA user_version`), IndexedDB is at `VERSION`
23. SQLite 22 (the 23rd entry) and IndexedDB 18 are the moment table (MT1): a
`moment` table beside `capture` with `capture.moment_id` (SQLite; the capture
table's old walk_id, lat, lon and segment_id are left unread), and on the web a
`moment` store whose records hold their pieces (indexes `walk_id`, `t`, `lat`,
multiEntry `piece_ids`), the `capture` store folded into it and removed. Older: SQLite 14 and IndexedDB 12 add `gap_fill`. The most recent: SQLite 10 `ride_m` on summaries; 11 nullable
`Capture.walk_id` and `Find.walk_id` (tables rebuilt) plus `capture_t`; 12
`thumb_path`; 13 the `still` table. IndexedDB 9 the capture `lat` index; 10
the capture `t` index; 11 stills. `thumb_path` needed no IndexedDB bump: it
stores the record whole.

## Cross-cutting

- **Reactivity budget.** Steady walking renders the walk screen about 1.4
  times a second and the map component 0.8; the e2e fails above 2.5 renders/s
  for the walk screen, 1.05 `setData:cone`/s and 0.6 `setData:trace`/s in its
  busy window, and bounds Navigate's live view at 1.0/s. `perfCount`
  (`lib/perfCount.ts`) counts renders (`render:walk`, `render:map`,
  `render:navigate`, `render:navigate-walk`, `render:bar`, `render:home`,
  `render:explore`), map `setData:<source>`, `camera` and `fit` only when the
  page defines `window.__perf`. The clock and memo timer tick in their own
  components (`Ticking`); the screen's `now` ticks every 5 s; the trace is a
  history source re-sent once per 100 fixes plus a live tail (`splitTrace`);
  the map updates `view` only when zoom moves 0.05 or latitude 0.01°.
- **Web memory on iPhone.** Maps use `pixelRatio` ≤ 2,
  `maxTileCacheZoomLevels: 2`, `fadeDuration: 0`; one live map at a time (a
  tab's map is taken down while the tab isn't in front, `useTabMap`); the
  photo resize shrinks its canvas to 0 after use; cached street pieces are
  read by z14 tile (IndexedDB `tile` index), never `getAll()`.
- **The map.** maplibre-gl's worker is copied into `public/` by
  `scripts/copy-maplibre-worker.js` (postinstall) and pointed at with
  `setWorkerUrl`, prefixed with `EXPO_BASE_URL`. `fitBounds` is driven by a
  `fitKey` counter, applied only when it changes after mount. Street and place
  reads use `querySourceFeatures` on both platforms (native through invisible
  layers so the source's tiles load); only features from z14 tiles count.
- **Where the e2e hooks in.** The app writes `data-testid` on controls and,
  on the web map, `data-zoom`, `data-center`, `data-walker`, `data-ends`,
  `data-trace-end`, `data-trace-opacity`, `data-rides`, `data-ring`,
  `data-ids` (memory pins) and `data-at` (the puck's spot, only with
  `window.__perf`). The e2e injects its own probes with `addInitScript`
  (`window.__perf`, `__enters`, `__lifts`, `__audioSessions`, the geolocation
  watch counters); the app reads none of them.

## The places archive (Places worth the stop, decision 0103)

- **Built outside the app, in chronicles-data** (decision 0108): the places pipeline, its schemas, its class names and the owner's `edits.json` live there (https://github.com/MiguelAGuerrero/chronicles-data, its docs/spec.md). It builds the packs weekly, publishes them with `manifest.json` (each file's z8 `blocks`) and serves its `contract/` beside them. The app pins a copy of that contract (`src/lib/__tests__/explore/contract/`), and `placesContract.test.ts` holds the app's class table and reader to it (PP17); the owner's edits are applied in the build, never in the app. The listing rule of Remarkable and public, built in this repo before the move, is handed to it in `specs/remarkable-and-public/handoff.md`. `npm run places:coverage` (`scripts/places-coverage.ts`, `scripts/places-archive/coverage.mjs`) measures what the app keeps of seven areas' destinations.
- **Read by tile in the app,** through `lib/net`, in the explore read (checklists, every walk) and the atlas ring read (PW10); never stored, merged with the map's places, the archive's kind winning. `EXPO_PUBLIC_PLACES_BASE` points the e2e build at `/places-e2e/` on the harness's server.

## The gazetteer (Place search, decision 0184)

`src/lib/gazetteer/` reads a **pack** (`assets/gazetteer/places.json`, columnar: names, ASCII names, alternates, region and country
indexes, points in 1e-4 degrees, region codes), built by `scripts/build-gazetteer.js` from GeoNames `cities5000`. The app reads
packs only (`pack.ts`, validated: no population or any field outside `PACK_FIELDS`); another dataset or a downloaded region is
another pack read through `GazetteerSource` (`loader.ts`, adapter; the bundled one `require`s the asset lazily on first use in
`source.ts`, and on the web is fetched as a file of its own on first search, `source.web.ts`: a web exception above).
`search.ts` (core) builds a sorted key index once (`indexOf`, cached per source) and answers a prefix query in a few ms; order is by
distance from the argument `origin`, else name then region, never by size. A read-only bundled asset: no schema, no migration.
