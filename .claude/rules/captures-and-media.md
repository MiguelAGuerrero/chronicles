---
paths:
  - "src/components/Capture*.tsx"
  - "src/components/{Caption,Baker}*.tsx"
  - "src/components/Picture.tsx"
  - "src/lib/media/**"
  - "src/lib/{useCaptures,thumbPlan,useMediaUri,captureBus}.ts"
  - "src/lib/here/**"
  - "src/lib/audioMode*.ts"
  - "src/lib/export/**"
  - "src/components/edit/MediaEditor.tsx"
  - "src/lib/__tests__/captures/**"
---
# Captures and media

Captures (photo, video, voice memo, note), their viewer, captions and baking, thumbnails, saving keepers, the backup bundle, and the voice-memo and web-video traps. The codemap is in `docs/ARCHITECTURE.md`; the decisions and their history are in `docs/decisions/`.

## Pictures (expo-image, EI1-EI6)

- **Every picture on screen is a `Picture`** (`components/Picture.tsx`, over expo-image): a pin's small copy, a gallery
  tile and a month's cover, a moment's card, a memory preview, a reminder card, the replay's cards, stack and pictures on its map. It keeps
  pictures decoded in memory and on disk (`cachePolicy="memory-disk"`), never fades one in (no `transition`: restraint),
  takes `fit` as `resizeMode` was, and a list's tile passes `recyclingKey` (its piece's id). An edited photo is
  `EditedPicture` (an SVG under its edit's matrix and filter); React Native's `Image` only measures (`getSize`).
- **On the web it is an `<img>`** (its `object-fit` the fit), not React Native's `div` with a background: a journey
  reads a picture's fit from either shape (`gallery` MG21, EI5). Its cache on a phone is unverified (EI6).

## The viewer (decision 0114)

- **Top bar, toolbar, menu; nothing over the moment.** `CaptureViewer` draws its top bar (More, Close; Remind me here and Route here are More's items since UC9, and a set reminder says so in the info line, UC12), hides its bars on a tap on a photo (`chrome`, UC7; never with a screen reader, UC8), says a kept reply or an added thread in the info line rather than a pill (`statusOf`, UC10), and `ReplyDock` docks a toolbar under the moment (Respond, and Edit for a photo or video with `onSaveEdit`, or a note with `onSaveNote`). `CaptureContent` takes `dock` and leaves that room clear: the strip and the note card sit above it, and a photo or video starts under the top bar (`TOP_BAR_H`). More holds Remind me here, Route here, Save, Open in Maps, Responses (when it has any, decision 0131), Add to a thread, Open its thread and Delete (no confirm; Undo on the pill, UC4).
- **Screenshots are taken after the Modal's fade** (`waitForTimeout(800)`): a picture taken during it shows the screen beneath through the viewer.

## Video

- **Video** comes from the camera button (the system camera's own video mode),
  capped at 30 s on phones and 15 s on web. The mic stays the separate pocket
  recorder.
- **A web clip is kept whole, whatever its length** (tend captures T43, decision 0233, the owner's "Keep it whole"): the
  30 s cap is the phones' camera's own (`CAMERA_MAX_VIDEO_S`, `lib/mediaEdit`); a browser cannot cap a recording, so a
  longer clip goes the way of any video (held shot, kept, its editor; 0263), its length from `pickedVideoMs` (the web's
  seconds, a phone's ms; a length the browser cannot read is 0, so `exportSpan` then falls back to 30 s).

## A moment's pieces (decision 0123)

- **Screens read `Faced` moments** (`lib/moment`): the moment's id, walk, time and place with its face's media and
  `piece_id`. Media writes name `piece_id` (`db.updatePiece`), place writes the moment (`db.updateMoment`). A
  piece's small copy and files are named by the piece's id; a moment's first piece shares the moment's id.
- **The viewer shows a stacked moment piece by piece** (`facedAt`): edits and note text are kept by `piece_id`;
  the footer's "i of n" is for moments, never over pieces (MS9). A piece waiting in the Undo window is hidden by
  `pieceKey(id)`, never its id, or the whole moment would vanish with its first piece.
- **Split out** (MS16): `lib/split` through the one Undo window (kind `split`): the piece is hidden from its stack by
  `pieceKey` and shown at once as its own moment (the viewer reads `split.store`, inserting it after its original);
  `db.splitPiece` stores it once the window has passed, so Undo never joins two moments. Never the first piece.
  Placed by `splitPlace` (the trace at its time, a pause's start, the last fix before a gap; off a walk the original's
  place).
- **Group captures** (MS18-MS21): `momentPill.grouping` (meta `group_captures`); the edge stack passes
  `momentPill.edgeTarget()`, null with the setting off, so the edge makes a new moment by default.
- **Adding a piece takes no fix** (`pieceStamp.stampFor` with `into`; MS3, 0036).
- **A capture on a walk is placed from fixes that agree** (G20, decision 0280, `capture-placed-from-agreeing-fixes` AF1-AF9): `stampFor` takes the keeper's `live.line` (`lib/rides` `Line`: the newest corroborated kept fix, `paused`, `seen`, `placeAt`) and a fix counts only when it is in a run of `REANCHOR_AFTER` that agree (`ReadTrace.sure`). With none under 15 s old the capture is `held`: kept unplaced, no `locateOnce`, its pin at the last corroborated position (`knownPlace`) or none, registered in the walk's `heldBook` (module-level in `useCaptures`, shared by every screen's hook) and placed once by `placedNow` when a corroborated fix newer than it arrives, at the one nearest its time; `onPlaced` (not `onKept`) feeds Explore's place offer. A paused walk, a walk with no kept fix, a place's card and a path with no `line` keep the old stamp. Every `useCaptures(` on a walk passes `line` (a source scan holds it). A mock GPS that sends one fix leaves a capture held until Stop's trace places it: a journey that reads a pin on such a walk pushes a walker's fixes.

## What happened here

- **What happened here:** a long press on the walk screen (so stray taps do
  nothing), a tap on the replay card. The reach is 44 px at the current zoom,
  clamped to 15–150 m (`pressRadiusM`). The open walk's captures are passed in as
  shown, because an unstamped one has no stored place until stop. Web taps wait
  300 ms so a double-tap zoom isn't also a press.

## Captions, baking, keepers, the backup zip

- **Captions are data** (`caption`, `caption_y`) and are baked in only when saved
  out. Sizes are fractions of the photo's width with no pixel minimums
  (`CAPTION_STYLE`, `captionMetrics`, `captionTop`), shared by `CaptionBar` and
  both bakers, so the saved photo matches the screen. The bar is centered on `y`
  by its measured height. 80 characters at most. The canvas baker breaks words
  too wide alone character by character (CJK).
- **iOS can't present a Modal over a Modal.** The caption editor opens inside
  the viewer as an overlay (`CaptionEditor overlay`), never as a sibling Modal.
- **Native baking** sizes the view in points (`px / PixelRatio`), passes the pixel
  `width`/`height` to `captureRef`, uses `useRenderInContext` on iOS, sits behind
  the viewer's cover instead of off screen, and runs one bake at a time. Not tried
  on a device.
- **Saving keepers** uses expo-media-library's `Asset.create` (the legacy
  `saveToLibraryAsync` throws), with `requestPermissionsAsync(true)` (write-only).
  The plugin's read permissions are blocked in `app.json`. Media is always reached
  through `resolveMedia`, so legacy absolute and `data:` refs still work.
- **The backup zip (deferred, not in the UI) is streamed** (`writeWalkBundle`: fflate `Zip` +
  `ZipPassThrough`, 1 MB chunks, written to a file handle on native and kept as
  Blob parts on web). Missing media is counted, marked in walk.json and reported.
  There is no import yet.

## Players

- **Never mutate a player in a component body or its closures** (React
  Compiler lint): `seekTo(player, s)` and `playWithSound` sit at module level.

## Thumbnails

- **Thumbnails** (TH1-TH5, the owner's calls, Nov 1: save a small copy, with
expo-image-manipulator; `lib/thumbPlan.ts` pure, `media/thumb.ts`).
- Each new photo gets a 240 px JPEG copy, made after the capture is kept and
  never holding it up. Older photos get theirs the first time a preview shows
  them, read fresh from storage first.
- The copy is stored as `Capture.thumb_path` (SQLite migration 12;
  IndexedDB stores the record whole, so no version bump). It is named by the
  capture (`<id>.thumb.jpg` under its walk or `moments`), never cut from an
  old ref.
- One decode, bounded as it loads (`manipulate(uri, { maxWidth, maxHeight })`),
  and the manipulator's context and image are released after. On iPhone web,
  an unreleased one leaves full-size canvases behind.
- `THUMB.none` marks a photo that won't decode, so it isn't tried again. Two
  asks at once share one job. A leftover copy is replaced (`keepFile`
  `replace`).
- **A video's still** (video thumbnails VS1-VS9): a 720 px JPEG of the frame where the kept part starts (`frameAt`:
  the trim's start, else 0), with its crop and rotation, as the piece's `thumb_path`, made after capture, on an edit's
  Done (named by the edit) and on first show (the gallery, the memory preview, Memories' cards through `lib/thumbs`).
  `videoFrame` takes it from expo-video on phones and from a detached `<video>` on the web (a listed exception).
  Previews draw it under `VideoMark`; a video's file is never a preview: no still yet, or `THUMB.none`, is the glyph.
  - **Trap: a MediaRecorder WebM has no duration** in its header, and a seek into it may never land: the web's
    `videoFrame` seeks past the end first (`1e101`) to learn it. iOS Safari loads nothing until `play()`: it plays
    muted, then pauses, before the seek (unverified on an iPhone).
  - **One shell, one queue, one hook** (video-thumbnails audit 2-6, 9): `lib/thumbs` makes every preview's copy or
    still (`ask`, read fresh, written only if the piece is as it was read) and an edit's still (`remake`, which
    replaces the still stored now and, with none made, drops it); a preview reads its piece through `useStill`, which
    shows a still made or replaced since its row was read (`shownStill`) and asks for one it lacks (a pin and the replay's stack
    never ask). An edit remakes the still only when its trim, crop or turn moved (`stillChanged`), after Done closes.
  - **A timeout is transient** (audit 1): `videoFrame` rejects with `transient: true` and `thumbJob` returns null (asked
    again later); only a file that will not decode is `THUMB.none`.
  - **A media URL is let go two seconds after its last use** (`useMediaUri`, video-thumbnails ui 1): revoking a
    `blob:` URL the moment a preview's file changed left a picture still loading it to fail, logged by the browser.
  - **Trap (e2e): `waitForFunction` with an async predicate** resolves at once with its pending promise; poll a stored
    row from the test side instead (the videothumbs journey).
  - **The same trap, said exactly** (tend captures 2, audit 6): `waitForFunction` takes an async predicate's pending
    promise as its first truthy result and resolves with the one read's value; it never polls. The wait cannot time out
    and `.then(() => true)` is always true. `arch/e2eWaits.test.ts` fails on such a wait in a journey.
  - **Trap (e2e): a mocked walk's steps go at a walker's pace** (tend captures audit 2): a step over `MAX_WALK_SPEED_MS`
    (7 m/s, `lib/geo`) is dropped as a jump, so the walk keeps none of them and nothing is placed where it was taken.
- Previews show the copy, the icon while it is being made, and the photo
  when the copy's file is gone (`thumbShown`). The reminder card uses it
  too. The backup bundle leaves `thumb_path` out.
- The memory preview is keyed by its first capture, so a new pin never shows
  the last one's photo.
- **Native** (unverified on a device): migration 12, the manipulator, and
  whether EXIF orientation survives the copy.

## Voice memos

- **A memo can be trimmed** (voice trim VT1-VT12, Nov 12): Edit in the viewer opens `MediaEditor` on a `voice` kind (`editSession`
  `TOOLS.voice = ['trim']`, no picture), the same `Capture.edit.trim` a video has, on the untouched recording. Everything that plays
  a memo or says its length goes through `lib/voiceTrim` (`voiceSpan`, `voiceClock`, `voiceState`, `memoWords`, `trimmedLine`);
  a test fails when a file calling `useAudioPlayer` does not import it (VT12). A trimmed memo's player asks `updateInterval: 100`
  (the default 500 ms stops it up to half a second past the end handle), seeks to the start before `play()`, and pauses and says
  finished at the end handle (`VoicePlayer`, the replay's `MemoBubble`). A player is only mutated from module-level helpers.
- **A change to a moment's other piece is that piece's** (voice-trim audit 1): `captureBus.patch` and `applyPatch` take the piece's id
  (`c.piece_id`); a piece that is not the face's lands in `pieces` and the face keeps its own edit, caption and copy, or a memo's trim
  overwrote its photo's crop. Every `onSaveEdit` path passes it. Note text is still patched on the face (docs/DEFERRED.md).
- **A restart names the position it left** (audit 2): a seek is async, so one more status can carry the old end position; the press
  stores it (`restartedFrom`) and `voiceReachedEnd` ignores that position until the player moves off it. The whole length is
  `wholeMs(body, file)`: the stored one, the file's only when none is on record (audit 3, 4).

- Voice memos stop when the phone locks unless `setAudioModeAsync` gets
  `allowsBackgroundRecording: true` and the expo-audio plugin has
  `enableBackgroundRecording`.

- **A failed photo or video is held** (SA8, decision 0107): `useCaptures` keeps every one (`held`, the
  file's kept path once it is), the walk screen and Navigate, ready show "Photo not saved" with Retry
  (`heldLabel`), Retry saves each with its stamp, and Stop warns once before ending without them. Every
  save failure is worded by `saveFailLine` (lack of room told apart by `isOutOfSpace`), never the raw error.

- **Unsaved captures have one owner** (UN1-UN15, decision 0196): every photo, video and memo whose save fails goes to
  the app-wide holder `lib/unsaved` (in memory, while the app is open), never to a path's own state. `useCaptures`
  keeps every capture through `keepCapture` (the file once, then the row; `path` kept for every later Retry, UN12;
  an `into` moment gone makes it its own, UN11) and files it by `Stamp.walk`, never the hook's `walkId`, so any
  screen's Retry keeps a held capture in its own walk (UN4). The pills read the holder (`heldKey` in a selector, a
  string); a path with no pill passes `retryShown: false` and its words say where the Retry is (`heldWhere`, UN10);
  a path in front passes `sayHeld` and says, once, what failed on a screen gone (UN9) and a memo lost as it went
  (UN13). The e2e refuses the moment store too (`__failMoment`, `scripts/e2e/failStorage.js`).
- **The review's rules for the holder** (unsaved-captures audit 1-9): a Retry opens Add to this moment only on its
  own walk's path (`ours(stamp.walk)`); once a row is written the capture is kept whatever fails after
  (`keepInOrder`, and `add`'s steps after the write never throw); a Retry is `unsaved.track`ed and both Stops wait
  for `settled()`; the walk's held captures go by `unsaved.ended(walkId)`, only after `endWalk` resolves, and a
  capture failing after that is held loose (`looseAfterEnd`, the owner: "Keep it as its own moment"); "said" and
  "lost" follow `sayHeld` (in front), never `alive`; `takeUnsaid` marks them in one change. The bar passes
  `shortWords` ("No room left. Retry on the walk screen.", the owner).
- All voice actions (start, save, discard, undo, retry) run on one promise queue in
  `useCaptures`, so taps never interleave. Stop waits for that queue.
- Never call `stop()` on a recorder that already stopped by itself: on web it waits
  forever for `dataavailable`. `stopRecorder` checks `isRecording` and races a 3 s
  timeout.
- **A stopped memo's file is the recorder's uri only when this memo set it** (`memoFile`, `media/memoSave.ts`;
  tend captures 1). The web recorder (expo-audio 58) writes `uri` only when its stop answers and never clears it at
  prepare, so a stop given up on leaves null or the last memo's blob URL (already revoked by `keepFile`). Read the
  uri before `prepareToRecordAsync` and compare. A failed memo with no file is said and let go (`failedMemo`, the
  `lost` result, which Stop does not wait on), never held for a Retry. Phones name a new file per prepare (unverified).
- `getStatus().durationMillis` is 0 once a native recorder has stopped. Judge
  "accidental tap" by wall-clock time, never by that number.
- The web image picker reports video `duration` in seconds; native reports
  milliseconds.

- expo-video's web `VideoView` puts its `style` straight on the `<video>` tag. A
  video doesn't stretch to left/right/top/bottom, so size it with `width` and
  `height` of 100% (`styles.fill`), or it sits at its own size in a corner. Pass
  `playsInline` too.

- Browsers refuse to start sound without a tap; iOS refuses every time, and the
  replay reaches its stops on its own clock. expo-video's web `play()` doesn't
  even catch the refusal. So on web a video that hasn't started 800 ms after
  `play()` plays muted with a "Tap for sound" button, and a refused memo (its
  play button still showing) moves on after 4 s in a replay that advances by
  itself. iOS also draws no frame of a video that hasn't played. Headless
  Chromium allows sound regardless (any earlier tap counts), so the e2e copies
  iOS's rule into a fresh page by overriding `HTMLMediaElement.prototype.play`.
- **On web, never wait for `readyToPlay` before `play()`** (fix ios-video, Nov 5:
  the replay's video never loaded on the owner's iPhone). expo-video's web
  `play()` reaches only the `<video>` tags already mounted, and iOS Safari
  loads nothing until `play()` is called, so it never gets to `readyToPlay`
  (`readyState >= 3`) on its own: a gate on it waits forever. Call `play()`
  from an effect of the component that renders the `VideoView` (a parent's
  effect runs after its children's, so the tag is mounted), and again when a
  different `VideoView` swaps in (a sized or edited one after the size probe):
  the new tag starts paused at 0, so the viewer seeks it to where the old one
  had got to (the last `timeUpdate`). Phones still start on `readyToPlay`. The
  `chronicle` journey's fresh page copies iOS's rule by holding a `<video>`'s
  `readyState` at 1 until a `play()` is let through (Chromium loads a `blob:`
  video whatever its `preload` says).
