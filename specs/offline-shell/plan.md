# Plan: the Home Screen app keeps its own files on the phone (KS1-KS10)

From G22 (decision 0283), under `/tend inbox G22 yes`; the brief is `docs/research/wispr-redirect-black-screen.md`. Read by the
steward, not held for the owner (slice `--from`). No mock-up: no screen is added or changed (the spec's "Mock-up").

## What it answers, and what it does not

One real thing: every launch and every reload after the phone ends the page downloads the whole app again (5.7 MB script, nothing
kept). After this, a reload or a launch after the first online one needs no network for the app's own files. It does not answer
the owner's black screen by itself ("Black, nothing at all, it stayed" is a page that did not come up: a frozen page, or a start
that fails after the files are there, is the watchdog's, a later `S` the owner has not queued). The spec, the report and the
entry's "Payoff" say so.

## Stopped at this plan: three files the loop's rules put outside it, which the owner decides

`FORBIDDEN` in `scripts/tend.js` (what a loop run may not edit) lists `^\.github\/` and `^scripts\/(?!e2e\/journeys\/)`. This
slice's approved criteria need three such files, and the run has not touched them:

1. **`.github/workflows/pages.yml`** (KS7): one step after the export and the one-bundle check, `node scripts/shell-list.js dist`,
   which fails the deploy when its list is wrong. A process file as well (`ship.md`, "Open the worktree", 6): it needs an "In
   flight" lease row (`Lease: offline-shell`, holding this file) taken and pushed before the edit, and the `Lease:` trailer on the
   commit that edits it.
2. **`scripts/shell-list.js`** (new; KS2, KS7): the build step. It is no process file (a slice commit may add it), but the rule
   file says the loop never edits a script and `FORBIDDEN` names the directory.
3. **`scripts/features.js`** (the slice's own bookkeeping, as G21 did: the spec under `notify`'s `specs`, `shell` under its
   `journeys`, `public/sw.js` and the new script under its `source`, and the spec in `IN_PROGRESS`; the `slice` skill's step 2.4).

Without 1 and 2 the shell has no list (the worker's list is written into it by that step) and KS7 has no home. The run does the
rest of the plan once the owner says which of the three are allowed; `docs/STATUS.md`'s entry names `pages.yml` and "a build step"
as its own files, so this is a question of the loop's limits, not of the slice's shape. A file under `scripts/e2e/journeys/` is
allowed (`FORBIDDEN` excepts it), so the journey `shell` is not in question.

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

An **allow-list by pattern**, not "everything but": `index.html`; `manifest.webmanifest`; `favicon.ico`; `icon-*.png`;
`maplibre-gl-worker.mjs`; `_expo/static/js/web/index-*.js` (exactly one, or the step fails: the one-bundle rule); `_expo/static/css/*.css`;
`assets/**`. About 7.2 MB. Never kept, by being on no pattern: `gazetteer/**` (the pack, `PACK_FILE`, whose fixed name must reach the
network), `_expo/static/js/web/compute-*.js`, `sw.js`, `metadata.json`, `404.html`, and anything a later build adds to `dist/`
(a new file is not kept until the list is told: "err on the side of precaching less rather than more"). The step also checks that every
same-origin file `index.html` names (`src`, `href`) is in the list, so the page and its style and script can never be kept apart.
The list holds, for each file, its path relative to the scope and the SHA-256 of its bytes (names with a Metro hash are immutable;
`index.html`, the manifest, the icons and the map's worker are not, so every file is hashed by its bytes).

### `public/sw.js`

- One line the build step replaces: `const SHELL = null; // @shell-list`. The step writes `{ version, files: [{ url, hash }] }`
  there, `version` the SHA-256 of the sorted list, so **a deploy that changes any shell file changes `sw.js`'s bytes**, which is what
  makes the browser start the update. The step fails if the marker is not found, so a rewritten `sw.js` cannot ship unlisted.
  Unbuilt (`null`): the worker keeps nothing and answers nothing, and activation clears what an earlier build of its scope kept (KS10).
- **The cache** is named `chronicles-shell|<scope>|<version>`. A worker deletes only caches that start with its own scope's prefix and
  are not its version (KS9): the production scope `/chronicles/` and the preview's `/chronicles/preview/` share one origin and one
  `caches`, so a name without the scope would have each delete the other's.
- **install**: fetch every listed file with `cache: 'reload'` (never the browser's HTTP cache), refuse a response that is not `ok` or
  that was redirected, hash its bytes (`crypto.subtle`) and refuse one that differs from the list's hash, then put them all in the new
  cache. Any refusal makes the install fail whole and deletes the half-written cache, so the worker that was active stays in use and
  the next launch tries again (KS3: "never half of two builds"; a deploy landing mid-fetch is the case). Then `skipWaiting()`, as
  today: the new worker takes over only after the whole shell is there, and a navigation takes the page and everything it names from
  one cache.
- **activate**: delete this scope's other versions' caches (and all of them when unbuilt), then `clients.claim()`, as today.
- **fetch** (built only; GET only): a request for a listed file (by path under the scope, **ignoring the query**: the map's worker
  is asked for with `?v=`) or a **navigation inside the scope** (answered with the kept `index.html`, which is what Pages' `404.html`
  is: the app's routes are not files) is answered from this version's cache; anything else is not touched (no `respondWith`, so the
  browser's own network path). A navigation under `<scope>preview/` is not ours (KS9). A miss falls through to the network as today and,
  for a navigation, starts keeping the shell in the background (once per worker life) so a phone that cleared it has it again (KS4).
- **`notificationclick`** is unchanged, byte for byte. The header comment is reworded: no "No push, no caching" (KS8).

### The build step, `scripts/shell-list.js`

`node scripts/shell-list.js <dist>` (CommonJS, node only, no dependency): reads `dist/`, applies the allow-list, hashes, writes the list
into `dist/sw.js`, then **re-reads what it wrote** and checks every listed file exists with its hash and that the entry script and
`index.html` are in the list. Exit 1 with the reason on any failure: the marker missing, not exactly one entry script, a file the page
names that the list lacks, a listed file missing (KS7). It exports its pure parts (`shellFiles(paths, html)`, `inject(sw, list)`) for the unit test.
Run in `pages.yml` after the one-bundle check and before the `404.html` copy; the preview's export is not run through it (a preview
keeps nothing: it is for looking at the newest build).

## Files (source: four of the 8 tripwire; the journey, the tests and the docs do not count)

| File | Change |
|---|---|
| `public/sw.js` | The shell, as above. |
| `scripts/shell-list.js` (new) | The build step. **Needs the owner's allowance.** |
| `.github/workflows/pages.yml` | The step. **Needs the owner's allowance and a lease.** |
| `scripts/features.js` | `IN_PROGRESS`; the spec, the journey `shell`, `public/sw.js` and the step under `notify`. |

Not touched: `src/lib/notify/transport.web.ts` and `src/components/pwa.web.ts` (the worker is already registered at launch, KS6), the
entry script and what `404.html` is, `package.json` (`export:web` does not run the step: the harness's build keeps nothing, and the
journey runs the step on a copy), `scripts/e2e/harness.js`. The entry named five source files; the registration needs none.

## Data

None: no truth, no cache of derived data, no migration, no derivation rule. Storage added: the Cache Storage of the worker, about 7.2 MB
per version, two versions at most for the moment between a deploy's fetch and its activation. Kept in the Home Screen app, WebKit's 7-day
cap on script-written storage does not apply (`docs/research/adjacent-apps.md`).

## Tests per criterion

| Id | Test | Name |
|---|---|---|
| KS1 | journey `shell` (new, on a copy of the export that the step has processed, served by the journey beside the harness): a fresh page loads online, waits for the worker to control it and the shell to be kept, the network goes off (`setOffline`), a reload brings up `[data-testid=memories]`; an address that is no page (`wispr/return`) opens Memories offline too; with a walk open, an offline reload brings up the walk screen. Pictures at 390 and 320 px | `KS1: …` |
| KS2 | unit, `shellList.test.ts`: over a fixture `dist/` holding every kind of file the real export has (plus a tile, a places archive under another name, `compute-*.js`, `gazetteer/places.json`), the list holds exactly the patterns above and none of the others, one entry script. `shellWorker.test.ts`: a request for the pack, a `compute-*.js`, a tile host, a data URL or a POST is never answered (no `respondWith`). Journey: the kept cache's keys hold none of them; after Explore's search the server's request log shows the pack fetched from the network and `caches.match` finds none | `KS2: …` |
| KS3 | unit, `shellWorker.test.ts`: two builds A and B in a fake network; A installed and active; B's install fetches B's files with `cache: 'reload'`, the page already open still answered from A until B's activation, B's activation clears A's cache; **a file whose bytes differ from the list** (a deploy landing mid-fetch) fails B's install whole and leaves A in use and B's cache gone; a navigation, the script and the style are always from one cache. Journey: build B served in place of A (new names for the script and the style): the first relaunch still runs A's files, the second runs B's, all three of page, script and style B's | `KS3: …` |
| KS4 | unit: with an empty cache every request falls through to the network, a navigation miss keeps the shell once in the background. Journey: the first launch asks the server for the page, the script and the style; clearing the cache (`caches.delete`) and loading online asks for them again and keeps them again | `KS4: …` |
| KS5 | unit: `notificationclick` with no window opens the scope with `?notice=` carrying the tap; with a window focuses it and posts the message (as today). Journey: a load of `<scope>?notice=<tap>` answered from the kept page reads the tap once and drops it from the URL. `notifications` run, unchanged | `KS5: …` |
| KS6 | journey: a fresh page that is only loaded (no tap, no notice asked) has the worker registered at the base path, `Notification.permission` still `default`, and no request of the context went to a host but the app's own (the harness's `hosts` set is unchanged). Unit: `transport.web.ts` still calls `registration()` at module load (source-read), so the pin fails if it is removed. **Holds before this slice** (the check passes on `main`); it is pinned, not built | `KS6: …` |
| KS7 | unit, `shellList.test.ts`: the step exits non-zero (a fixture `dist/`) when the marker is missing, when there is no entry script or two, when a file the page names is not in the list, and when a listed file is missing after the write; `pages.yml` runs `node scripts/shell-list.js dist` after the export and the one-bundle step and before the upload (read, not edited by the test); `tabs/oneBundle.test.ts` as it is | `KS7: …` |
| KS8 | unit: `docs/ARCHITECTURE.md`'s pack trap no longer says `public/sw.js` caches nothing and says what is kept; `.claude/rules/notifications.md` and `react-native-web.md` say what the worker keeps and where; `public/sw.js`'s header has no "no caching"; the web exceptions list the worker's cache | `KS8: …` |
| KS9 | unit, `shellWorker.test.ts`: a navigation under `<scope>preview/` is not answered; with another scope's cache present, activation deletes none of it | `KS9: …` |
| KS10 | unit: the unbuilt worker answers nothing and activation deletes this scope's shell caches | `KS10: …` |

Each unit test seen failing with its wiring reverted (the hash check removed, the scope prefix dropped, the query not ignored, the
`preview/` rule dropped, the unbuilt guard removed). The journey checks go in as `check.todo(` first, then real. `public/sw.js` is
tested by running its text in a `node:vm` with a fake `self`, `caches`, `fetch`, `clients` and `crypto`, so the tests run the file
that ships.

## The testing's size (`docs/TESTING.md`, "Size the testing to the change")

**Flow**, with a build-like edge (a worker that answers every launch): small's set, and the journeys on the wiring: `shell` (new, run
alone until green, pictures read first), `launch` (the smoke, and where NT2's active-worker check lives), `notifications` (KS5's
journey; unchanged: its result must not move), and `reload` (HC2) because the worker now runs in every journey's page. About 15
minutes of browser by the table. `npm test` alone and once; the export once per pause after the last code change.

## Cost (`.claude/rules/performance.md`)

- **Install, once per deploy:** fetches about 7.2 MB (mostly the browser's own HTTP cache on the first launch, `cache: 'reload'` aside,
  which asks the network again), hashes it with `crypto.subtle` (tens of ms for 7 MB) and writes it. In the worker, never on the page's
  thread; after the page is up.
- **Each request:** a path lookup in a map of about 35 entries and a cache read, for the requests in scope only; every other request
  is untouched. A worker's start adds the time a Home Screen launch already pays.
- **Storage:** about 7.2 MB, 14.4 MB for the moment two versions are on the phone. Device only; no harness: the number is the export's.
- A cost already in `docs/DEFERRED.md`: none found for the worker.

## Surfaces

Listed in the spec ("Every surface"): the worker, its registration, the page as served and `404.html`, the build, the preview, the
notices, what stays on the network. Added at this plan: the preview scope (KS9) and the unbuilt worker (KS10).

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

Departs from none of web.dev, Workbox and WebKit's guidance (a minimal shell at install, a new version used on a later load). Where it
goes beyond them: it verifies each file's bytes against the build's list before keeping any (a deploy that lands mid-fetch is the
race a Pages deploy makes possible, and the owner's rule is "never half of two builds").

## Lens 0 (decision 0236): the expectation lines drafted for `notify`

`notify` had no line; four are drafted, proposed, for the steward and then the owner (`npm run expectations -- draft notify`,
`docs/expectations/notify.md`): E-notify-1 (asks permission only from a tap; its check NT5's test), E-notify-2 (a switched-off kind
sends nothing; NT4's test), E-notify-3 (a tapped notice brings up its memory; NT8's test), E-notify-4 (the Home Screen app opens with
no signal, on the memories: Honour; **lacking** until this slice, its check pending and set to `shell:"KS1: …"` when the journey
exists). E-notify-1 to 3 are met by tests `npm test` runs.

## What the steward is asked

The spec and this plan; the four drafted lines against VISION's Never lines and the persona; and in particular: the allow-list shape
against "the shell, by hash"; whether skipWaiting after a verified install keeps "the page already open keeps its own files"; the
scope and preview rules (KS9); and whether anything a person sees changes beyond the approved shape.
