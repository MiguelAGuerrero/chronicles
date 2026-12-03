# Wispr's return to the Home Screen app, and the black screen: investigation (2026-12-02)

From: the owner's /investigate, 2026-12-02: "when using Wispr AI, I notice that the redirect doesn't land back into the PWA. It lands on a black screen, and I'm not sure what's causing this or how that redirect works. It should be standard, as in how traditional apps use that feature. It requires you to go to the Wispr app, and it will navigate back to the app. However, there's a layer of indirection here." Queued as G21 and G22. Status: G21 built in own-ground (specs/own-ground, OG1-OG10; it does not by itself answer the black screen that stayed); G22 queued.

## What the owner saw

No picture. Asked what the black screen showed, the owner said: "Black, nothing at all, it stayed" (Dec 2): no words, and it never loaded by itself. The run could not see the phone. What is reachable is the web build at 390 px under `/chronicles`, loaded in a standalone-like context (`navigator.standalone` true, an iPhone user agent, light and dark `prefers-color-scheme`). One row per mark the sentence names, and what draws it.

| Mark | What draws it | Where |
|---|---|---|
| Dictating into a field sends the person to Wispr | Wispr Flow's keyboard, not the app: iOS keyboards cannot record, so in some states (a Flow Session not running, Lockdown Mode) Wispr opens its own app to record | Wispr docs (Verified, `adjacent-apps.md`); nothing in this repo |
| "The redirect" back | Not a URL to the PWA. Wispr "sends you back once it knows which app you came from"; if it cannot, it shows "Flow is on" and the person swipes right along the bottom edge, which is iOS's own switch to the last app. Since iOS 26.4 no keyboard can name the host app (Apple DTS: "No") | Wispr docs, Apple Developer Forums 826851, 836168 (Verified) |
| "Navigate back to the app" as native apps do it | A native app is handed a URL it registered (a private scheme or a claimed `https` link). A Home Screen web app registers neither: iOS lists link capturing and `protocol_handlers` as unsupported | RFC 8252 s7; firt.dev (Verified) |
| The PWA | `display: standalone`, `start_url`/`scope` `./` (so `/chronicles/`), the manifest and Apple's tags added by JavaScript at start | `public/manifest.webmanifest:6-10`, `src/components/pwa.web.ts:21-31` |
| Black, whole screen (a): the phone's launch screen | The page names no launch image (`apple-touch-startup-image` is absent); the manifest's `background_color` is ignored by iOS; so on a reload or relaunch the phone's own splash shows until the page paints, and that splash is dark in dark appearance (WebKit 311569, one reporter) | `dist/index.html` (no tags, no background), `public/manifest.webmanifest:9` |
| Black, whole screen (b): Expo Router's "Unmatched Route" | Any path that is not one of the app's routes. `src/app` has no `+not-found.tsx`, so the library's default draws a view with `backgroundColor: 'black'`, in light and dark alike, with a large "Unmatched Route", "Page could not be found." and two links | `node_modules/expo-router/build/views/Unmatched.js:213` (expo-router 58.0.28); `ls src/app` |
| Black, whole screen (c): a page that is not alive | A Home Screen page frozen or blank after being backgrounded is a known WebKit class (bug 211018 as a search result; its page returned 404, Unverified). The app has no watchdog that reloads a page whose root is empty | `src/components/webStyles.web.ts:41-42` (scroll settle only), `src/lib/recorder/index.web.ts:63`, `src/components/journal/OpenLine.tsx:315` (flush on hide) |
| What the app paints on its own, for contrast | The launch cover is `theme.bg` `#f4f2ee` (a warm off-white), never black; the tabs and screens are light; dark mode is deferred (decision 0063's list), `userInterfaceStyle` is `light` | `src/app/_layout.tsx:111`, `src/components/ui.tsx:12`, `app.json:9` |

What was reproduced on the web build (screenshots in `/tmp/claude-0/-workspace/8f056d27-cd39-475b-b573-05ba0d48262a/scratchpad/wispr/`, not kept in the repo):

| Loaded at | Result |
|---|---|
| `/chronicles/` | Chronicle's Memories (`dark-root.png`, `light-root.png`) |
| `/chronicles/?wispr=return&session=abc123`, `/chronicles/?return=1#x`, `/chronicles/#/wispr/return` | The same Memories: an unknown query or hash on `/` changes nothing (`dark-query.png`, `dark-hash.png`, `v2-light-rootq.png`) |
| `/chronicles/wispr/return`, `/chronicles/callback?status=ok`, `/chronicles/index.html` | **Black "Unmatched Route"**, identical in light and dark (`dark-unknown.png`, `light-unknown.png`, `dark-callback.png`, `v2-light-indexhtml.png`) |
| `/chronicles/walk`, `/chronicles/explore/`, `/chronicles/chronicle` (old path), `/chronicles/replay/nope`, `/chronicles/day/nope` | The walk screen; Explore; Chronicle; Chronicle; Chronicle (the stale-link handling of decision 0112 works) |
| The bundle never arrives (the page as it is before React mounts) | A blank white page in dark and light (`dark-prejs.png`, `light-prejs.png`); `html` and `body` have `rgba(0,0,0,0)` backgrounds, so the canvas is the browser's own |
| A cold load with the 1.7 MB gzipped bundle and a 4x slower CPU | The first screen after 2.6 s on a fast line, 4.0 s at 9 Mbit/s, 10.4 s at 1.6 Mbit/s (Chromium on this machine, not an iPhone; `scratchpad/wispr/cold.js`) |

## Why it reads wrong

Ranked after the owner's answer to "what did the black screen show": "Black, nothing at all, it stayed" (Dec 2). No words (so not the Unmatched Route page), and it never loaded by itself (so not only a slow reload). The run cannot test iOS; the ranking is by what fits that answer and what the code shows.

1. **A page that did not come up and nothing in the app notices: a frozen or ended page, or a relaunch whose download never finished.** With Wispr in front, iOS can end the page's process or cut its in-flight requests; the app comes back as a cold load of one 5.7 MB script (1.7 MB gzipped) with nothing kept on the phone (`public/sw.js:2-3`, "No push, no caching"; `.github/workflows/pages.yml:85-93`), and until that script runs the page paints nothing of its own (`dist/index.html` has no background, no `color-scheme`; iOS ignores the manifest's `background_color`, `public/manifest.webmanifest:9`). If the download is cut, or the page is frozen (a WebKit class of report, bug 211018, seen as a search result only: its page returned 404), the screen stays as the phone left it. No code watches for a page that never mounted: the `visibilitychange` handlers only settle the scroll and flush a typed line (`src/components/webStyles.web.ts:41-42`, `src/components/journal/OpenLine.tsx:316`, `src/lib/recorder/index.web.ts:63`). Measured only as a model: Chromium at 4x CPU, the first screen after 2.6 s on a fast line, 4.0 s at 9 Mbit/s and 10.4 s at 1.6 Mbit/s; a cut download is not in the model. Never seen on an iPhone.
2. **The wait of a cold load, in the phone's own colour.** Same cause as 1 when the download does finish: a black launch screen (the phone's; dark in dark appearance per WebKit bug 311569, one reporter) for 3 to 10 s. The owner says it stayed, so this is at most part of it.
3. **A returned address that is no page lands on the library's black "Unmatched Route".** `src/app` has no `+not-found.tsx`; the default is black in light mode too (`node_modules/expo-router/build/views/Unmatched.js:213`, expo-router 58.0.28). Reproduced for any unknown path (below). **The owner did not see this** (no words), and nothing in this repo sends such a path; it is real, and the owner chose to fix it anyway (Q1).
4. **Ruled out, by reading and on the web build:** a query or a hash; the standalone flag; the root layout's launch cover (`#f4f2ee`, lifts within 3 s: `src/app/_layout.tsx:28,111`); `index.js`'s import of the recorder on web (no page error in any load); the `ScreenError` boundaries (light, with words); the manifest's `start_url` and `scope` (`./` resolves to `/chronicles/`).

What the code or a decision chose on purpose, so the owner's to revisit and not a bug: no service-worker caching (v1 slice 6, NT2/NT8; decision 0033's web transport; now reversed by 0283); the manifest and Apple tags added by script (`pwa.web.ts:1-6`, so they follow the sub-path); the one-bundle web export (fix stale-chunk, `pages.yml:85-93`); Chronicle as the landing for a stale link (decision 0112); light only (dark mode deferred, decision 0063's list).

Never seen on a phone: every Home Screen behaviour here. `docs/NATIVE_UNVERIFIED.md` had Home Screen items for the keyboard line (JN19) and a stale replay reopening on Chronicle; none for a return from another app or a relaunch after the page is ended (added by this run).

## How adjacent apps do it

From `docs/research/adjacent-apps.md`, "Come back to the app after dictating in another one" and "Open or resume an installed web app" (added by this run):

- **Wispr Flow**, iOS 26.4: sends the person back "once it knows which app you came from"; else "Flow is on", swipe right along the bottom edge. Verified. It names no web app case.
- **Superwhisper**, iOS 26.4: no longer returns; the person swipes back. Verified.
- **Apple DTS**: no public way for a keyboard's app to name the host or to return to it; a report is open, undated. Verified.
- **Native apps handed back to** (RFC 8252, x-callback-url): a registered scheme or a claimed `https` link carries the return; the app reads the URL. Verified. A Home Screen web app has neither: link capturing and `protocol_handlers` are unsupported on iOS (Verified, firt.dev), `webapp://` opens the shell with the path dropped on a cold start (one report, Verified as a report).
- **Installed web apps on iOS**: the launch screen is a screenshot of the last launch unless `apple-touch-startup-image` says otherwise (Apple, Verified); `background_color` is not used (firt.dev, Verified); a white frame between a dark splash and first paint is an open WebKit bug (Verified, one reporter).

- **Keeping the shell on the device** (web.dev, Workbox; Verified): a minimal set of critical assets (the shell, the global script and style) cached at install, a new version used on a later load; the cache is the page's to manage. WebKit exempts Home Screen web apps from its seven-day cap on that storage (Verified).

Precedent informs how, never what: the dictation apps all end at the same place, the person swipes back, and none fixes the return for the app it returns to. The part of "standard" the owner expects (the app hands you straight back) exists only for native apps with a registered URL; on iOS a web app cannot be one. What an app controls on a return is what it shows first.

## Options

| # | Shape | Causes answered | Vision risk | Cost |
|---|---|---|---|---|
| 1 | **Leave it.** The return is Wispr's and iOS's; swipe back, or turn Wispr's Flow Session on so it records in place and does not leave the app (its own setting) | none; the black screen that stayed stays | none | nothing; the owner keeps meeting a screen that does not come up |
| 2 | **An unknown address lands on Chronicle.** `src/app/+not-found.tsx` redirects anything that is no route to `/`, as the old `/chronicle` and a stale replay already do (0112) | 3 | none (Restraint: nothing new on screen) | one file, a test, a journey; S |
| 3 | **The page's own first paint.** A `public/index.html` template (Expo's `single` output reads it: `node_modules/expo/node_modules/@expo/cli/build/src/start/server/webTemplate.js:72`) with `html, body { background: #f4f2ee }`, `color-scheme: light`, and the manifest and Apple tags in the static head | 2 (the blank or black frame, not the wait) | none | one template, `pwa.web.ts`, a check; S |
| 4 | **Launch images** per iPhone size, the icon on the page's ground | 2 | none | assets per size; a new look: a mock-up; not chosen |
| 5 | **The shell kept on the phone**: the service worker keeps the page, the one entry script and its style by hash and nothing else, so a reload is local; a deploy is used on the launch after it is fetched | 1 (the relaunch that needs the network), 2 (the wait) | reverses `sw.js`'s "no caching" (the owner's Q3); keeps "Local only" (no data, no new host) | `public/sw.js`, a build step, `pages.yml`, the registration; M |
| 6 | **A watchdog**: a page that never mounts, seen from its own first seconds, is reloaded once, never in a loop; it detects only that the app has not drawn, reads and writes no data | 1 (a download that stalled or a start that failed; not a page the phone froze outright) | none | one inline script in the template, a core decision with its test; S |

## The recommendation

**Two slices the owner chose, then the watchdog. Honestly: the first slice does not by itself answer the black screen that stayed.**

- **G21 [M], shapes 2 and 3** (the owner's Q1 "Open Chronicle, quietly (Recommended)" and Q2 "Yes, the page's own ground (Recommended)"). They fix two real things and cure the owner's screen only if it was a black first paint; Q4 says it was neither the Unmatched Route page nor a slow reload. Said plainly in the entry.
- **G22 [M], shape 5** (the owner's Q3 "Yes, plan it next"), after G21. It takes the network out of a relaunch, the part of cause 1 the app can reach.
- **Then the watchdog, shape 6 (an S, not filed yet).** The rest of an L that is not queued whole: it is filed after G22 is built and the owner has looked on the phone, because what it should do depends on what is seen. Chosen as engineering, said here: the shell goes before the watchdog, for three reasons. The owner asked for it. A page that is frozen cannot run a watchdog at all, and a relaunch whose download was cut is what the shell removes, so the watchdog's remaining work (a start that fails after the files are there) is small and best sized after the shell is in. And a watchdog's reload is instant and offline only with the shell kept. Its behaviour, so the owner can see it now: reload once, silently, if the root is still empty some seconds after the page loaded; never twice in a row; no words. If the owner wants words on a second failure ("Chronicles did not start. Tap to reload"), that is a look he has not seen: it is an `Open:` for that entry when it is filed, never a guess.

Size: G21 **M** (seven criteria; `src/app/+not-found.tsx`, `src/components/pwa.web.ts`, `public/index.html`; the `launch` journey; no native path). G22 **M** (eight criteria; `public/sw.js`, a build step under `scripts/`, `.github/workflows/pages.yml`, `src/components/pwa.web.ts`, `src/lib/notify/transport.web.ts`; the `launch` and `notifications` journeys; no native code). The architectural decision G22 rests on is the owner's (0283).

### Vision

Run as the gate again on the new shape (read `docs/VISION.md`, `.claude/rules/tabs-and-home.md`, decisions 0112, 0033 and 0005, and the Never table; nothing here is a rating, count, score, route or data leaving the device).

```
## Vision
Idea: When I dictate with Wispr and come back, the Home Screen app should be there, never a black screen that stays.
Verb: honour (the capture in the middle of being made arrives whole: the page the person left, with the words dictated, is where they put it, or Chronicle).
Touches: Always, "Capture is one tap away on every screen you walk or capture from" (an open walk still comes first) and "Restraint in motion, colour and copy" (an unknown address shows no words and no black page; the page's first colour is the app's own); Always, "Moments and the trace are truth" (the kept shell holds no moment, walk or trace); Never, "Data leaving the device without a tap" (kept: the worker keeps the app's own files and adds no host); decision 0112 (a stale link at launch goes to Chronicle: extended to every unknown address by 0282), 0033 (the worker as the notices' transport: amended by 0283, which reverses "no caching" on the owner's call), 0005, fix stale-chunk and 0160 (one bundle and the worker's fallback: they stand).
Verdict: aligned
Shape: as filed: G21 (an unknown address opens Chronicle, the page has its own ground), G22 (the shell kept on the phone), the watchdog after. The honest line the entries carry: G21 does not by itself answer the black screen that stayed.
Precedent: Wispr Flow and Superwhisper hand back by the phone's swipe on iOS 26.4 (Verified); native apps are handed back by a registered URL (RFC 8252, Verified) and a Home Screen web app has none (firt.dev, Verified); web.dev and Workbox keep a minimal shell in the service worker and update it on the next load (Verified); WebKit exempts the Home Screen app from its seven-day cap on that cache (Verified).
Criteria: G21's seven and G22's eight, in the entries; the watchdog's when it is filed: "a page whose root is still empty some seconds after load is reloaded once and never twice in a row", "nothing is read or written", "a page that mounts is never reloaded".
Open: none the owner has not answered; the watchdog's second-failure words, when that entry is filed.
```

## The owner's calls

Asked in person, Dec 2, by the coordinator (AskUserQuestion), words verbatim:

1. An address Chronicles does not know (a link from another app, a bookmark, an old path): "Open Chronicle, quietly (Recommended)". Options not taken: a page in the app's colours saying the page is not here (a new screen); leave the black "Unmatched Route" page.
2. The page's ground before the app draws: "Yes, the page's own ground (Recommended)". Options not taken: also launch images per iPhone size; no.
3. Keeping the app's own files on the phone so a reload is local (reverses the service worker's "no caching"; a deploy reaches the app one launch late): "Yes, plan it next". Options not taken: not now, look on the phone first; no, never.
4. What the black screen showed: "Black, nothing at all, it stayed". It changed the recommendation: see above.

Decisions written: 0282 (Q1 and Q2; amends 0112; waits on G21's build) and 0283 (Q3; amends 0033; waits on G22's build).

## Done when

G21: on the web build at 390 px, in light and dark appearance, `/wispr/return` and `/index.html` show Chronicle's Memories, `?return=1#x` leaves its page showing, and the served page's `html` and `body` are `#f4f2ee` before the script runs. G22: with the network off after one launch, the page reloads to Chronicle from the phone; a deploy is used from the launch after it was fetched. The owner's own check, on the iPhone in the Home Screen app: tap a field, dictate with Wispr, come back; the page is there and never a black screen that stays. That check is a phone item (`docs/NATIVE_UNVERIFIED.md`, "Navigation and tabs"), not a criterion a build can pass; until it passes the watchdog is not filed.

## What the slice will touch

- G21: `src/app/+not-found.tsx` (new; a `Redirect` to `/`; `ScreenError`'s rule, every route has a boundary, applies; `src/lib/__tests__/arch/tend.test.ts:688` already treats the file as no route), `public/index.html` (a template: first step, export once and diff `dist/index.html` against today's; it must keep Expo's reset style and its script and style injection; `docs/ARCHITECTURE.md`'s web exceptions list it), `src/components/pwa.web.ts`, `scripts/e2e/journeys/launch.js`. Checks first: `npm run check:affected`, `E2E_ONLY=launch` on the plain and the `/chronicles` builds.
- G22: `public/sw.js`, a build step (`scripts/`), `.github/workflows/pages.yml`, `src/components/pwa.web.ts`, `src/lib/notify/transport.web.ts`; the `launch` and `notifications` journeys (the e2e drives the real service worker); `docs/ARCHITECTURE.md` line 544 and the notices and web rule files reworded. Never touch: the walk-screen and Explore files (another run's).
- Native paths: none. Phone items: the two filed in `docs/NATIVE_UNVERIFIED.md`.

## Open for the owner

None filed on the entries (an `Open:` line stops `/tend` building an entry, and nothing here is unanswered). To come: the watchdog's words on a second failure, when that entry is filed.

## Engineering unknowns

- Which black: a frozen page, a cut download or a start that failed. Not told apart from here; the owner's "stayed" excludes a slow reload and the Unmatched page. Whether iOS ends the page when Wispr is in front is the phone's decision and varies with memory.
- Whether Wispr ever opens a web app by an address (undocumented; since iOS 26.4 it cannot name the host). If it did, G21's unknown-address rule answers a path it might carry.
- Whether a `public/index.html` template is read by `expo export` for `web.output: "single"` here: the CLI source says so (`webTemplate.js:72`); one export proves it.
- Whether iOS reads Apple's tags from the page as served at the moment of Add to Home Screen, and whether an existing install picks up new tags: not found in Apple's guide; a re-add may be needed (the owner's step to say).
- G22: the worker is registered today only when notices are asked for (`transport.web.ts:19-20`); registering at launch changes when the worker's first fetch happens, and the first launch after the deploy is still a network one. Where the version of the kept shell lives (the list's hash), what the page already open does when the new worker takes over (`sw.js` already calls `skipWaiting` and `clients.claim`), and that the gazetteer pack's fixed name never comes from the kept files, are the builder's, with tests.
- Never run on a phone: all of it. Chromium's launch and timing are a model; the cap on Safari's cache does not apply to the Home Screen app (WebKit, Verified) but was not tried.
