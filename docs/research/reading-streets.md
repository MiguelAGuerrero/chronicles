# The replay's reading beat: investigation (2026-12-03)

From: the owner's /investigate, 2026-12-03: "A loading bar or a progressive fill in off the map while "reading streets" since it looks like the app froze otherwise." With a screenshot: "this is shown while the read is occurring" (the blank ground circled). Queued as G23. Status: queued.

I read "in off the map" as "in or on the map". The screen is the replay's first beat, "Reading the streets you walked…", after Stop on a first replay, and again on any older walk's replay after a `SNAP_RULES`, `AREA_RULES` or tile-build change.

## What the owner saw

The owner's screenshot is a crop of the lower middle of a full screen: the pill centred vertically, the attribution "i" at the bottom, at 37% of the width as in the 390 px picture (`reading-1500-a.png`, 390 x 844, web build, e2e fixture). The pictures, kept in the session's scratchpad, are not committed.

| Mark / state | What it is | Code |
|---|---|---|
| Plain text "Opening your walk…" on a blank screen | Before the walk is loaded from the device (brief, local) | `src/app/replay/[id].tsx:490-501` |
| Flat grey ground `#d7dbe0` | An opaque View (`map-cover`) over the map while `beat === 'reading'`; it hides the camera as it jumps through the walk's views | `[id].tsx:647` (`covered`); `WalkMap.web.tsx:1901,1908`; `WalkMap.native.tsx:634,641`; `COLORS.veil` `map/types.ts:95` |
| White rounded pill "Reading the streets you walked…" | A static `Text` in a `glass` pill, centred; no spinner, no motion, no count | `[id].tsx:658-665`; styles `[id].tsx:976-980` |
| Small black "i" in a white circle, bottom | maplibre's attribution control, added by the app (`ClosedAttribution`); it floats above the cover (a DOM control with its own z-index; the cover is a later sibling with none: inferred from the picture). Native's "i" is MapLibre RN's `attribution` prop; the native cover is a later sibling and probably hides it (unverified) | `WalkMap.web.tsx:249,601,952-955`; `WalkMap.native.tsx:493` |
| No Skip, Pause, Next or any control | Skip is drawn for fog and path only; the only exit is Android Back or Escape (`backFrom('reading')` is `'leave'`) | `[id].tsx:773-778`; `lib/replay.ts:64-68` |
| Behind the cover | The real map, the camera jumping view to view at z14, the whole trace at the quiet opacity, every street fog (`lightUp='dark'`); none of it visible | `[id].tsx:447,628,643`; `collect` web `WalkMap.web.tsx:1864-1892`, native `WalkMap.native.tsx:451-478` |
| End of the beat | The cover lifts; the fog headline and Skip show | `[id].tsx:373-375`, `:668-675` |

The blank ground is chosen, not a failed load: `snapWalk` (`src/lib/finish.ts:60`) reads the streets by moving the live map's camera through the planned views, and the cover exists so the jumping is never seen.

## Why it reads wrong

1. **The sign is static**: one pill of text on an opaque ground, with no spinner, no bar, no pulse and no control (`[id].tsx:658-665`). Apple's HIG: "People tend to associate a stationary indicator with a stalled process or a frozen app". By design (cause 4), not a bug.
2. **The read has several stages of unpredictable length and no overall limit that I found in the replay's effect.** `ensureTileBuild` waits up to 5 s for TileJSON (`tileBuild.ts:8`); `collect` takes a camera jump and a wait for map idle per view, up to 4 s each (`WalkMap.web.tsx:48,352-359`; `WalkMap.native.tsx:44,383-397`); then `collectPlaces` (z10, `finish.ts:117`), `outlines.read` (network), `deriveSegments`, `snap` and `saveSnap` (`finish.ts:104-153`). Views per walk, from `planViews` (`map/types.ts:439`) at 47°N on a 390 x 844 map: 2 for 1 x 1 km, 3 for 2 x 2 km, 10 for 5 x 3 km, 24 for 8 x 5 km, at most 36 (`types.ts:37`); the worst case of 36 views at 4 s each is about 2.5 minutes before the other stages.
3. **Measured on the web build** (e2e fixture, a small walk, tile `.pbf` delays of 0, 300, 1000, 1500 and 3000 ms): the beat showed for 1.27 s, 1.29 s, 1.97 s, 1.34 s and 1.38 s; the longest long task was 175 ms and the longest frame gap 110-177 ms. No JS freeze at fixture size: the "froze" feeling is the unchanging screen. The time did not scale with the delay, so a real phone and a real walk are not measured; a phone's long read is an estimate. `scripts/e2e/journeys/*` only check that the text shows.
4. **Chosen on purpose (the owner's calls to revisit):** 0087 (the media skeleton: "Quiet: a soft pulse, still with reduce motion, no spinner, no count"); RR19 (`specs/replay-rhythm/spec.md:65`: "no progress bar"); RC45 (`specs/replay-ceremony/spec.md:202`); 0203 ("no progress bar and no count (RR19 stands)"). These are written about the path and the skip chevron, not the reading beat. The app already uses a system `ActivityIndicator` widely; the nearest is Go here's "Finding a route" (a spinner pill with Cancel over a covered map, `walk.tsx:1856-1863`, `covered` at `:1655`). The cover is a seam: the replay opens from the first beat's fit.
5. **Re-reads recur**: a bump of `SNAP_RULES` or `AREA_RULES` re-reads each old walk when its replay is opened (`tiles.ts`). Old walks are placed in the background by `tileCollector` with no camera moves (0137), so this is mostly the first replay and the first one after an update.
6. **The "i" over a blank ground** draws the eye to the emptiness: a z-order accident, small.

Can the walk's own line draw at once? Yes, as data. `loadReplay` sets the walk (fixes, runs) before the reading text appears (`[id].tsx:~297-310`) and the map already holds `trace` (`:628`); only the opaque cover hides it, and the map's camera jumps underneath, so the line cannot show through the map. It can be drawn in screen space in the first beat's fit frame (`react-native-svg` is a dependency, used by `atlas/MiniMap.tsx`), and must match the map's fit (`FIT_PADDING`, `FIT_MAX_ZOOM`) so the cover lifts without a jump.

A determinate bar could count only the `collect` stage (views read of views planned, from `collector.plan()`); the other stages are uncountable, `Collector.collect(centers)` has no progress hook (`finish.ts`), and HIG warns that "90 percent completion in five seconds and the last 10 percent in 5 minutes can make people wonder if your app is still working and can even feel deceptive". A progressive fill of streets has no data until the end (`collect` returns the roads whole and `deriveSegments` runs after all views); raw per-view roads would not match the fog beat's derived fog. The real fill means either stopping the camera's steps (read in code through `tileCollector`, which reads less ground, DEFERRED "The tile reader reads less ground than the map's views did": a `SNAP_RULES` bump, a hard stop, the owner's call) or streaming per-view features.

## How adjacent apps do it

Each line is in `docs/research/adjacent-apps.md`, "Say a read is under way while nothing can be touched: the replay's "Reading the streets" (Return)".

- Apple HIG, Loading (developer.apple.com/design/human-interface-guidelines/loading.md, read Dec 3): a blank wait can be taken "as a problem with your app"; show placeholders; determinate when the duration is known, indeterminate when not. **Verified.**
- Apple HIG, Progress indicators (.../progress-indicators.md, read Dec 3): "a stationary indicator" reads as "a frozen app"; indeterminate for "loading or synchronizing complex data"; avoid the vague word "loading"; "let people halt processing" (a Cancel). **Verified.**
- Nielsen Norman Group (nngroup.com/articles/progress-indicators, read Dec 3): a looped animation for 2-10 s, not past 10 s; percent-done for 10 s or more (its cutoffs are rules of thumb and the article is not consistent with itself). **Verified.**
- Strava's upload API (developers.strava.com/docs/uploads/, read Dec 3): processing is asynchronous; a state in words, "Your activity is still being processed", no percentage; "under 2 seconds" on average. **Verified** (the API, not the app's screen).
- Our own Go here, `walk.tsx:1856`: a spinner pill with words and Cancel over a covered map. **Verified** (code read; never seen on a phone).
- Apple Maps and Google Maps draw tiles over blank ground (a counter-example to covering the map); Relive says "processing" with a bar (a counter-example, RR19). **Unverified**, from memory.

The departure: none draws the person's own line first; the bar they would show is refused here (RR19, RC45, 0203).

## Options

| # | Shape | Answers causes | Vision risk | Cost |
|---|---|---|---|---|
| 0 | **Leave it** | none | none | Free. The screen still reads as frozen; a long walk has no sign and no way out but Android Back. |
| 1 | A system spinner in the pill, and a line in words past about 8 s | 1, 2 | Low (0087 said "no spinner" of the media skeleton only) | S: `replay/[id].tsx`, a words file, `motionTokens` |
| 2 | A quiet sweep, or the skeleton's soft pulse, on the pill | 1 | Low; still with reduce motion, so those users get no sign | S |
| 3 | The walk's own line on the blank ground at once, lifting into the fog beat without a jump | 1, 6 | Low to medium; a new look: a mock-up | M: a core fit frame, an SVG overlay, the replay screen, a journey; no derivation change |
| 4 | A determinate bar (views read of views planned) | 1, 2 | Reverses RR19, RC45 and 0203 for this beat; only part of the wait is countable | M: a progress hook through `Collector`, both map renderers and the screen |
| 5 | The streets drawing in as they are read (the owner's own wording) | 1, 2, 3 | Aligned if reshaped; never a coverage picture or a count | L: option 3's overlay plus a per-view feed, or reading in code with no camera moves (a `SNAP_RULES` bump, architecture, the owner's call). Never queued whole |

## The owner's calls

Asked in person, Dec 3, in one round. The owner's words, verbatim:

1. **Look** (the reading beat's blank grey ground; options: the walk's line with a spinner and a long-wait line; the streets drawing in; a bar; a spinner only): "Walk's line, spinner, long-wait line (Recommended)".
2. **Long wait** (a line past about 8 s, or the spinner alone): "Yes, one plain line (Recommended)".
3. **A way out** (the reading screen has no button; not in this slice, or a quiet "Not now"): "A quiet "Not now" button". This is the owner's own pick; the recommended option was not to add one in this slice. It goes to Chronicle and leaves the walk to be read at its next replay, so for that walk the first replay's card, Name it and the gap question are skipped (as Back and Escape skip them today); it is a behaviour change the owner chose.
4. **Scope** (the replay only, or also Plan an outing's page and the walk planner's drawer): "The replay only (Recommended)".

Decision written: 0285 (`Amends: 0053`, "accepted, waits on G23's build"). The owner did not reverse RR19, RC45 or 0203; they stand. The streets drawing in was not chosen for this slice: it is the later slice built on the overlay, not queued.

## The recommendation

The walk's own line on the blank ground from the first frame, a spinner beside the words that also moves with reduce motion, one plain line past about 8 s, and a quiet "Not now" (options 1 and 3, with the owner's way out). The streets drawing in (5) is the later slice. **Size: M**, one slice, ten criteria. About seven source files: `src/app/replay/[id].tsx`, `src/components/ceremony/ReadingLine.tsx` (new, react-native-svg), `src/lib/ceremony/readingFrame.ts` (new, core), `src/lib/replay.ts`, `src/lib/motionTokens.ts`, `src/components/map/WalkMap.web.tsx` (the "i"), and the `replay` and `walk` journeys. No derivation change, data model, dependency or host. Native paths: the spinner, the full-screen SVG overlay, the native cover against the native "i", Back or "Not now" while the camera is mid-read; never run on a phone.

The `/vision` block, re-run on the shape with the way out:

```
## Vision
Idea: "A loading bar or a progressive fill in off the map while 'reading streets' since it looks like the app froze otherwise." (shaped: the walk's own line on the blank ground at once, a spinner, a line in words if it runs long, and the owner's quiet "Not now"; the streets drawing in later)
Verb: return (the replay's first beat: the walk comes back as the person's own line before it is lit)
Touches: VISION.md Always, "Restraint in motion, colour and copy" (a status spinner, one line, no bar, no count, no accent); Always, "Moments and the trace are truth" (the line is drawn from the trace, never patched); Never, "Tallies" and "Celebration" (kept: no bar, no numeral); the five beats in a fixed order (0001: leaving is not reordering); decisions 0053 (the first replay's "Not now", every way out ends on Chronicle: extended to the first beat, amended by 0285), 0185 (the gap question is asked once, at the card: a walk left at its reading beat is not asked, as Back does today), 0087 (no spinner for the media skeleton: not reversed, a different thing), RR19, RC45, 0203 (no bar, no count: kept), 0206/RC24 (the card arrives on a map that does not move: untouched), 0188 (the quiet trace look).
Verdict: aligned (the sign, the line and the way out); the bar: aligned if reshaped, only by the owner's reversal of RR19, RC45 and 0203 (not asked for, not taken); the streets drawing in: aligned if reshaped (a drawing of streets, never a coverage or a count) and architecture, not queued.
Shape: the cover keeps hiding the camera's steps; on it the walk's line stands from the first frame in the quiet trace look, a spinner beside the words in the pill (it moves with reduce motion), one plain line past about 8 s, and a quiet text "Not now" that does what Back does (Chronicle's Memories on a first replay; the walk read at its next replay); the cover lifts into the fog beat on the same frame, and the streets light as today. No bar, no count, no numeral, no accent, no new haptic.
Precedent: Apple HIG Loading and Progress indicators (a stationary screen reads as frozen; indeterminate for unquantifiable loading; a Cancel where feasible) and NN/g (looped animation for 2-10 s) (read Dec 3, Verified); Strava's upload API says "still being processed" in words with no percentage (Verified); our own Go here shows a spinner and Cancel over a covered map (code read, Verified).
Criteria: 1. From the first frame of the reading beat the walk's own line is on the screen over the cover, in the quiet trace look, with no number and no bar; a walk with one fix or no usable line draws nothing and does not throw. 2. A spinner moves in the pill while the streets are read, also with reduce motion; the words stay. 3. Past a set time (a motion token, about 8 s) one plain line says a long walk takes longer, with no count, no time and no percentage; it is heard once. 4. When the cover lifts, the fog beat's whole trace is where the overlay drew it (within a few px at 390 and 320); the beats keep their order; with reduce motion the line stands without drawing on. 5. "Not now" on the reading beat is quiet text (no accent colour, no numeral), a 44 pt target, spoken "Not now" with a hint that says it leaves and the walk is read at its next open, and goes where Back leaves that replay. 6. Android Back and Escape do the same through one handler. 7. After leaving mid-read the walk is never marked read with its streets unread; its next replay shows the reading beat again if the read did not finish. 8. A walk left at its reading beat is not asked the gap question (0185) and stays unnamed; its gaps stay offered. 9. The web map's attribution "i" does not float over the cover (the builder's call). 10. No bar, no numeral and no accent colour appears (the e2e scans for them).
Open: the drawn page (a mock-up); the spinner's kind; the long-wait words and time; where "Not now" sits; whether a walk left at its reading beat is ever asked the gap question.
```

The gate argued once: the first replay is the make-or-break, and a "Not now" on its first beat is the cheapest exit from it (it skips the card, Name it and the gap question). The owner was told so in the question and chose it; it is their call, recorded in 0285. It is the same leaving Back and Escape already do at that beat.

## Done when

On the web build at 390 x 844, after Stop on a walk (tile reads slowed so the beat lasts past 8 s): the walk's own line is on the grey ground; a spinner moves beside "Reading the streets you walked…"; one plain line says a long walk takes longer; "Not now" is there and takes the person to Chronicle's Memories; and when the read ends the fog beat opens with the line where the overlay drew it. The same question, the same screen: it no longer reads as frozen.

## What the slice will touch

- Files: `src/app/replay/[id].tsx` (the overlay, the spinner, the long-wait line, "Not now" and its handler shared with Back and Escape); `src/components/ceremony/ReadingLine.tsx` (new, `// @layer view`, react-native-svg); `src/lib/ceremony/readingFrame.ts` (new, `// @layer core`, the fit frame: bounds, `FIT_PADDING`, `FIT_MAX_ZOOM`, the screen's size, with a test first); `src/lib/replay.ts` (the leave decision and the long-wait words, `beatWords` unchanged: said once); `src/lib/motionTokens.ts` (the long-wait time, the lift); `src/components/map/WalkMap.web.tsx` (the "i" over the cover). Journeys: `replay` and `walk` (the first replay), `launch` as the smoke; run `npm run check:affected` first.
- Layers: the overlay is a view; the frame is core (no clock); the replay never imports a ceremony or `REPLAY_RHYTHM` (a test scans it). `tests` under `src/lib/__tests__/replay/`.
- Unchanged: derivation (`SNAP_RULES`, `STREET_CODE`, `LANDING_CODE`), the data model, `snapWalk` and its collectors.
- Native paths, never run on a phone (for `docs/NATIVE_UNVERIFIED.md`): the spinner; the full-screen SVG overlay; the native cover against the native attribution "i"; the real read's duration on a device; Back or "Not now" while the camera is mid-read.

## Open for the owner

Each is an `Open:` line on G23, and `/tend` does not build the entry until the owner clears them:

- The drawn page for the replay's reading beat (the walk's line on the grey ground, the spinner pill, the long-wait line, the Not now control, the cover lifting into the fog beat), approved by the owner before the build (`mockup.md`: a new component and a transition). It would show 390 and 320 px: reading with the line and the pill, the same with the long-wait line, and the cover lifting into the fog beat on the same frame.
- The spinner: the system's (recommended: it keeps moving with reduce motion and while the JS thread is busy) or the skeleton's soft pulse (0087).
- The long-wait words and time: "A long walk takes a little longer." after about 8 s (recommended).
- Where "Not now" sits (recommended: low on the screen, the card's own quiet text).
- A walk left at its reading beat is never asked "Keep the likely way?": leave it so (recommended, as Back does today), or ask at its next replay.

## Engineering unknowns

- What the read in flight does when the walk is left: today the effect's cleanup sets `alive = false` and does not stop `snapWalk`, which runs on a map that may be gone (`collect` on a removed web map throws, `snapWalk` catches it as `features = null`, so streets stay unread and `snapDone` is false; inferred, untested). The builder decides to stop between views (`shouldStop` exists on the map handle) or to let it finish and cache, and proves that a walk is never left marked read with its streets unread.
- Whether the overlay's fit frame matches the map's own `fitBounds` at every screen size, so the lift has no jump (the map's fit adds the room the ceremony's `whole`, `FIT_PADDING`, `fitNorth`).
- A spinner on the web (RN-web's CSS animation) and native (system), and with reduce motion.
- What has never run on a phone: all of the above, and the read's duration on a device (the web measurement is a small fixture walk).
