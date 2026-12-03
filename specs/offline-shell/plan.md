# Plan: the Home Screen app keeps its own files on the phone (KS1-KS11)

From G22 (decision 0283), under `/tend inbox G22 yes`; the brief is `docs/research/wispr-redirect-black-screen.md`. Read by the
steward, not held for the owner (slice `--from`). No mock-up: no screen is added or changed (the spec's "Mock-up").

## What it answers, and what it does not

One real thing: every launch and every reload after the phone ends the page downloads the whole app again (5.7 MB script, nothing
kept). After this, a reload or a launch after the first online one needs no network for the app's own files. It does not answer
the owner's black screen by itself ("Black, nothing at all, it stayed" is a page that did not come up: a frozen page, or a start
that fails after the files are there, is the watchdog's, a later `S` the owner has not queued). The spec, the report and the
entry's "Payoff" say so.

## The owner's rulings at the plan pause (2026-12-03), and the steward's findings

`FORBIDDEN` in `scripts/tend.js` lists `^\.github\/` and `^scripts\/(?!e2e\/journeys\/)`. The owner allowed the two files the slice needs:
"Allow both, with a lease (Recommended)": `scripts/shell-list.js` (new) and the one added step in `.github/workflows/pages.yml`. The lease
`offline-shell` (holding `pages.yml`) was pushed to `main` alone before any edit (cdba1725); the commit that edits `pages.yml`
carries `Lease: offline-shell`, and the record commit releases it. `scripts/features.js` is the slice's own bookkeeping (as G21's).
Also decided: `compute-*.js` stays out of the shell; the previous build's copy stays until the next activation and unchanged files are
reused by hash; a quiet check on return (KS11); E-notify-4 stays under `notify`.

The steward's findings and how each is taken (the spec and this plan carry the changes):

| # | Severity | Finding | Taken |
|---|---|---|---|
| 1 | high | `skipWaiting` plus deleting the old cache at activation: an open page of build A asks for its script and style after B is active, they miss, and Pages has only B | Accepted. The previous build's cache stays until the next activation; a subresource comes from the current cache, then the previous; KS3 has the case (B active, A's script and style requested, served) |
| 2 | high | The background keep on a miss verified nothing, and a kept page could lack its script | Accepted. The keep verifies each file and puts nothing on a mismatch, marks the cache complete by its last write, deletes a same-named cache before it starts, and a navigation is answered from the phone only when the page, its script and its style are all in it |
| 3 | medium | `/chronicles/preview` (no slash) answered with the production page | Accepted: `^preview(\/|$)`; unit case with both scopes' real cache names; a journey step reaches the preview's own page with the production worker active |
| 4 | medium | Cost under-said; one wrong sentence (the first launch after a deploy is not a network launch) | Accepted: the spec's cost bullet says the background fetch, `cache: 'reload'`, the retry, a broken build and its fix one launch late, two reloads to get the new build, and that the owner cannot see which build runs |
| 5 | medium | The read worker / pack mismatch after a deploy | Said in the spec's cost and in KS8's pack-trap rewording (the owner: keep it out) |
| 6 | medium | The Honour claim carried by no criterion | Accepted: KS1 adds the stack's three kinds on screen offline and one note kept with its place and time |
| 7 | medium | KS6 would read "granted" in the harness context | The journey makes its own `browser.newContext()` without the grant and its own request listener |
| 8 | low | The install competes with the page's start-up fetches | Said in the spec's cost; the registration is not moved |
| 9 | low | Narrow the allow-list; deny hard; a size ceiling; the base | Accepted, below ("The shell") |
| 10 | low | The precedent's "Where this departs" line is a double negative; whether the worker's fetches go offline under `setOffline` | Reworded; the journey proves "local" by the server's log and by the server refusing during the offline steps (the spec's "Tests") |

## The base it lands on

`node scripts/tend.js base notify tabs web`, Dec 3:

- notify is unseen: nothing above low open (never swept)
- lands on a rough base: tabs (a change since its sweep added a screen or a control (0e9a2e0, 1b4d486))
- web is unseen: nothing above low open (never swept)

A warning: the slice builds only KS1-KS10 and takes none of the area's items on.

## The shape (what the first export showed)

`npm run export:web` on `origin/main` (7d84fd51) writes 32 files, 13 MB: `index.html` (2.4 kB), one entry script
`_expo/static/js/web/index-<hash>.js` (5.74 MB), its style `_expo/static/css/maplibre-gl-<hash>.css` (71 kB), the read's worker
`_expo/static/js/web/compute-<hash>.js` (144 kB, named by the script, fetched on demand), 21 files under `assets/` (the icon font
`Ionicons.<hash>.ttf`, 390 kB, and 20 small PNGs of Expo Router's), `manifest.webmanifest`, `icon-180/192/512.png`, `favicon.ico`,
`maplibre-gl-worker.mjs` (519 kB, asked for as `…/maplibre-gl-worker.mjs?v=<credit date>`), `gazetteer/places.json` (5.65 MB), `sw.js`
and `metadata.json`. The page's own tags name the style, the favicon and the script by absolute path under the base.

### The shell (what is kept)

An **allow-list by pattern**, not "everything but", narrowed after the steward: `index.html`; `manifest.webmanifest`; `favicon.ico`;
`icon-*.png`; `maplibre-gl-worker.mjs` (the map needs it at once, even with no tiles); exactly one `_expo/static/js/web/index-*.js` (or
the step fails: the one-bundle rule); `_expo/static/css/*.css`; `assets/**/*.ttf` (the icon font); and from `assets/**` only the images a
launch asks for, which the export's first journey run names (the journey's request log is the source; the patterns are written
into the step from it, and the journey fails if a launch asks for an `assets/` image the list lacks). About 7 MB. A **hard deny** in
the step, checked after the patterns: any path under `gazetteer/`, any file named `compute-*`, any file named `PACK_FILE`'s
(`places.json`), `sw.js`, `404.html`, `metadata.json`, and any list over a **size ceiling** (10 MB in all), each a failure, so a new
heavy file reaching a pattern fails the deploy instead of the phone. A file a later build adds to `dist/` is not kept until the list is
told ("err on the side of precaching less rather than more"). The step **derives the base** from `index.html` (the part of the entry
script's `src` before `/_expo/`: empty on the root build, `/chronicles` on Pages), lists every file by its path relative to the scope,
and checks that every same-origin file `index.html` names (`src`, `href`) is in the list, so the page, its style and its script can
never be kept apart. A unit fixture runs at both `/` and `/chronicles`. For each file the list holds its path and the SHA-256 of its
bytes (a Metro-hashed name is immutable; `index.html`, the manifest, the icons and the map's worker are not, so every file is hashed by
its bytes). It also names the `needs`: the page, its script and its style, which a navigation is answered from the phone only
when all of them are in the cache.

### `public/sw.js`

- One line the build step replaces: `const SHELL = null; // @shell-list`, which becomes `{ version, page, needs, files: [{ url, hash }] }`,
  `version` the SHA-256 of the sorted list, so **a deploy that changes any shell file changes `sw.js`'s bytes**, which is what makes the
  browser start the update. The step fails if the marker is not found. Unbuilt (`null`): the worker keeps nothing and answers nothing,
  and activation clears what an earlier build of its scope kept (KS10).
- **The caches** are named `chronicles-shell|<scope>|<version>`; a worker touches only names that start with its own scope's prefix
  (KS9): the production scope `/chronicles/` and the preview's `/chronicles/preview/` share one origin and one `caches`. A cache is
  **complete** when its marker, `shell-complete.json` (its version, the time and each file's hash), is in it: the marker is the last write.
- **keep** (the one function install and the miss path share, once per worker life): delete a cache of the same name; open it; for each
  listed file, take it from the previous build's cache when the hash in that cache's marker is the same, else fetch it with
  `cache: 'reload'`, refuse a response that is not `ok` or was redirected, hash its bytes (`crypto.subtle`) and refuse one that differs
  from the list, and put it; then write the marker. Any refusal deletes the cache and fails the keep, so nothing half-kept is ever
  answered from. "Previous" is this scope's newest other complete cache.
- **install**: `keep()` then `skipWaiting()`: a failed keep fails the install and the worker that was active stays in use (KS3: "never
  half of two builds"; a deploy landing mid-fetch is the case). Unbuilt: `skipWaiting()` as today.
- **activate**: delete this scope's caches other than the current and the previous (all of them when unbuilt), then `clients.claim()`.
  The previous build's copy therefore stays until the **next** activation, so a page of that build still finds its own script and style.
- **fetch** (built only; GET only; inside the scope): a **navigation** (not `preview` or under `preview/`: `^preview(/|$)` of the path
  after the scope) is answered with the kept `index.html` when the current cache is complete and holds all of `needs`, which is what
  Pages' `404.html` is (the app's routes are not files); otherwise it goes to the network as today and starts a `keep()` in the
  background (KS4). A **listed file** (by path, ignoring the query: the map's worker is asked for with `?v=`) is answered from the current
  cache, then the previous, then the network. Anything else is not touched (no `respondWith`).
- **`notificationclick`** is unchanged, byte for byte. The header comment is reworded: no "No push, no caching" (KS8).

### The build step, `scripts/shell-list.js`

`node scripts/shell-list.js <dist>` (CommonJS, node only, no dependency): reads `dist/`, derives the base, applies the allow-list and the
hard deny, hashes, writes the list into `dist/sw.js`, then **re-reads what it wrote** and checks every listed file exists with its hash
and that the entry script and `index.html` are in the list. Exit 1 with the reason on any failure: the marker missing, not exactly one
entry script, a denied file listed, the size ceiling passed, a file the page names that the list lacks, a listed file missing (KS7). It
exports its pure parts (`shellFiles`, `inject`) for the unit test. Run in `pages.yml` (the added step, under the lease) after the
one-bundle check and before the `404.html` copy; the preview's export is not run through it (a preview keeps nothing: it is for looking
at the newest build).

### The check on return (KS11)

`src/lib/notify/updateCheck.ts` (new, `// @layer core`): `shouldAskForUpdate(lastAskedAt, now)`: true when `now - lastAskedAt` is at least
`UPDATE_ASK_MIN_MS` (5 minutes; the throttle: one ask in that time however often the app returns), false on a clock that went backwards.
`transport.web.ts` (the adapter) listens for `visibilitychange` at module load, beside its registration; when the page becomes visible
and the core says yes it calls the registration's `update()` and records the time; the launch's own registration records the time too.
The request is for `sw.js` on the app's own host; no UI, no data. Errors (offline) are swallowed.

## Files (source: four counted by `book:files`, which reads `src/` and `scripts/`: the step, `features.js`, `updateCheck.ts`, `transport.web.ts`; the worker, `pages.yml`, the journey, the tests and the docs are beside them)

| File | Change |
|---|---|
| `public/sw.js` | The shell, as above. |
| `scripts/shell-list.js` (new) | The build step (allowed by the owner). |
| `.github/workflows/pages.yml` | The one step (allowed by the owner; the lease `offline-shell`; the commit carries `Lease: offline-shell`). |
| `scripts/features.js` | `IN_PROGRESS`; the spec, the journey `shell`, `public/sw.js` and the step under `notify`. |
| `src/lib/notify/updateCheck.ts` (new, core) | KS11's decision. |
| `src/lib/notify/transport.web.ts` | The `visibilitychange` listener (KS11). The registration at load stays where it is (KS6). |

Not touched: `src/components/pwa.web.ts`, the entry script and what `404.html` is, `package.json` (`export:web` does not run the step: the
harness's build keeps nothing, and the journey runs the step on a copy), `scripts/e2e/harness.js`.

## Data

None: no truth, no cache of derived data, no migration, no derivation rule. Storage added: the Cache Storage of the worker, about 7 MB
per build, two builds from a deploy's activation until the next one's. Kept in the Home Screen app, WebKit's 7-day
cap on script-written storage does not apply (`docs/research/adjacent-apps.md`).

## Tests per criterion

| Id | Test | Name |
|---|---|---|
| KS1 | journey `shell` (new, on a copy of the export that the step has processed, served by the journey beside the harness): a fresh page loads online, waits for the worker to control it and the shell to be kept, the network goes off (`setOffline` and the server refusing), a reload brings up `[data-testid=memories]`; the stack's `bar-compose`, `band-photo` and `band-voice` are on screen; a note written offline (`bar-compose`, typed, `line-done`) is in the store with its place and time; an address that is no page (`wispr/return`) opens Memories offline too; with a walk open, an offline reload brings up the walk screen. Pictures at 390 and 320 px | `KS1: …` |
| KS2 | unit, `shellList.test.ts`: over a fixture `dist/` holding every kind of file the real export has (plus a tile, a places archive under another name, `compute-*.js`, `gazetteer/places.json`), at `/` and at `/chronicles`, the list holds exactly the patterns and none of the others, one entry script; the hard deny fails the step on a denied file and on the size ceiling. `shellWorker.test.ts`: a request for the pack, a `compute-*.js`, a tile host, a data URL or a POST is never answered (no `respondWith`). Journey: the kept cache's keys hold none of them; after Explore's search the server's log shows the pack fetched from the network and `caches.match` finds none; every `assets/` image a launch asks for is in the list | `KS2: …` |
| KS3 | unit, `shellWorker.test.ts`: two builds A and B in a fake network; A active; B's install fetches only the files whose hash differs (the others reused from A's cache) with `cache: 'reload'`; **B active, an A page's script and style requested and served from A's copy**; B's activation keeps A's cache and the next one's deletes it; **a file whose bytes differ from the list** fails B's install whole and leaves A in use with B's cache gone; a navigation, the script and the style are from one cache. Journey: build B served in place of A (new names for the script and the style): the first relaunch still runs A's files, the second runs B's, page, script and style all B's | `KS3: …` |
| KS4 | unit: with an empty cache every request falls through to the network and a navigation miss keeps the shell once in the background, verifying each file; a partial cache (marker missing), a cache missing its script or its style, and a keep that sees B's bytes under A's list are each answered from the network and keep nothing. Journey: the first launch asks the server for the page, script and style; clearing the cache (`caches.delete`) and loading online asks again and keeps again | `KS4: …` |
| KS5 | unit: `notificationclick` with no window opens the scope with `?notice=` carrying the tap; with a window it focuses it and posts the message. Journey: a load of `<scope>?notice=<tap>` answered from the kept page reads the tap once and drops it from the URL. `notifications` run, unchanged | `KS5: …` |
| KS6 | journey, in a browser context of its own (no notification grant; its own request listener for the hosts): a page that is only loaded has the worker registered at the base path, `Notification.permission` still `default`, and every request went to the app's own host. Unit: `transport.web.ts` still calls `registration()` at module load (source-read). **Holds before this slice**; pinned, not built | `KS6: …` |
| KS7 | unit, `shellList.test.ts`: the step exits non-zero (a fixture `dist/`) when the marker is missing, when there is no entry script or two, when a file the page names is not in the list, and when a listed file is missing after the write; `pages.yml` runs `node scripts/shell-list.js dist` after the export and the one-bundle step and before the upload (read); `tabs/oneBundle.test.ts` as it is | `KS7: …` |
| KS8 | unit: `docs/ARCHITECTURE.md`'s pack trap no longer says `public/sw.js` caches nothing and says what is kept, and the read worker's mismatch after a deploy; the notices and web rule files say what the worker keeps; `public/sw.js`'s header has no "no caching"; the web exceptions list the worker's cache | `KS8: …` |
| KS9 | unit, `shellWorker.test.ts`: a navigation to `<scope>preview`, `<scope>preview/` and `<scope>preview/x` is not answered; with both scopes' real cache names present, activation deletes none of the other's. Journey: with the production worker active, `preview/` reaches the server (the preview's own page), never the kept production page | `KS9: …` |
| KS10 | unit: the unbuilt worker answers nothing and activation deletes this scope's shell caches | `KS10: …` |
| KS11 | unit, `updateCheck.test.ts`: the throttle (asks at 5 minutes, not before; a clock gone backwards does not ask) and `transport.web.ts` wires it to `visibilitychange` and calls `update()` (source-read). Journey: with build B deployed, hide and show the page: one request for `sw.js`; a second return inside the throttle asks nothing; no request but the app's own host | `KS11: …` |

Each unit test seen failing with its wiring reverted (the hash check removed, the scope prefix dropped, the query not ignored, the
`preview` rule dropped, the unbuilt guard removed, the previous build's copy deleted at activation, the marker check removed, the throttle
removed). The journey checks go in as `check.todo(` first, then real. `public/sw.js` is tested by running its text in a `node:vm` with a
fake `self`, `caches`, `fetch`, `clients` and `crypto`, so the tests run the file that ships.

## The testing's size (`docs/TESTING.md`, "Size the testing to the change")

**Flow**, with a build-like edge (a worker that answers every launch): small's set, and the journeys on the wiring: `shell` (new, run
alone until green, pictures read first), `launch` (the smoke, and where NT2's active-worker check lives), `notifications` (KS5's
journey; unchanged: its result must not move), and `reload` (HC2) because the worker now runs in every journey's page. About 15
minutes of browser by the table. `npm test` alone and once; the export once per pause after the last code change.

## Cost (`.claude/rules/performance.md`)

- **A deploy's install:** fetches the files whose hash changed (in practice the entry script, about 5.7 MB, and `index.html`), with
  `cache: 'reload'` (the browser's HTTP cache bypassed); hashes what it fetched with `crypto.subtle` (tens of ms per 7 MB); writes it; in
  the worker, never on the page's thread. A first install fetches about 7 MB beside the page's own start-up requests (the registration is
  at module load). A failed install retries at the next update check.
- **Each request:** a path lookup in a set of about 35 entries and a cache read, for the requests in scope only; every other request is
  untouched. A navigation also reads the marker and the three `needs` entries (small). A worker's start adds the time a Home Screen launch
  already pays.
- **Storage:** about 7 MB per build, 14 MB while two builds are on the phone (from an activation to the next). Device only; no harness: the
  number is the export's.
- **KS11:** one small request for `sw.js` on the app's own host, at most once in 5 minutes.
- A cost already in `docs/DEFERRED.md`: none found for the worker.

## Surfaces

Listed in the spec ("Every surface"): the worker, its registration, the page's return to the front, the page as served and `404.html`, the
build, the preview, the notices, what stays on the network. Added at the first plan: the preview scope (KS9) and the unbuilt worker (KS10).

## Deferred

The watchdog (its own `S`); an update prompt (the owner chose one launch late); `updateViaCache: 'none'` on the registration (browsers
bypass the HTTP cache for the worker script by default; the phone is the place to see it: a `NATIVE_UNVERIFIED` item); a shell for the
preview.

## Native paths that will not run on a device

A service worker in the Home Screen app on an iPhone: a launch with no signal; a reload after the page is ended; a deploy reaching
the app on the launch after it was fetched; and Wispr's return itself, the owner's check. Three items in
`docs/NATIVE_UNVERIFIED.md`, "Navigation and tabs", through `npm run records`. Nothing here has run on a phone.

## For every screen it changes

None. No control, no word, no screen: a launch with no signal comes up where it used to show nothing. The goal-to-control matrix has no
row to add.

## Against precedent (decision 0193)

Departs from none of web.dev, Workbox and WebKit's guidance in shape (a minimal shell at install, a new version used on a later load).
It goes beyond them in two ways: `skipWaiting` only after the whole new build is kept, with the previous build's copy left until the next
activation (a page of the old build never asks for a file that is gone); and each file's bytes are checked against the build's list before
any is kept (a Pages deploy can land mid-fetch; the owner's rule is "never half of two builds").

## Lens 0 (decision 0236): the expectation lines drafted for `notify`

`notify` had no line; four are drafted, proposed (`docs/expectations/notify.md`). The steward's rewordings: E-notify-1 "...only from a tap
of their own, never from the background" (the launch case is held by KS6); E-notify-2 adds to Serves "; upholds Restraint: the person's
switch decides when a notice comes"; E-notify-3 points its Check at the "NT8, NT9: a tap opens the captures..." test, "...the memory it
names, whether the app is open or closed"; E-notify-4 Serves Honour and Return, "...to open with no signal on their memories, with the
stack to capture from, as it does with one", its check KS1's (set to `shell:"KS1: …"` when the journey exists). E-notify-4 stays under
`notify` (the owner). `npm run expectations -- amend` is tried first; it refuses a proposed line, and then the rewordings go to the owner
in the report and nothing in `docs/expectations/` is edited by hand.
