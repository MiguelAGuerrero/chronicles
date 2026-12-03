<!-- Repo first: from the owner's proposal G22 (docs/STATUS.md, "Next evolutions"; filed 2026-12-02 from the owner's
     /investigate), answered yes in person 2026-12-02 ("Yes, plan it next") and 2026-12-03 ("Extend the cap to build G21 and
     G22"), built under `/tend inbox G22 yes` (decision 0283). Not a tab of the concept doc (https://claude.ai/artifact/6P9aUdZJAdReBi6yFVtwa7). -->

# The Home Screen app keeps its own files on the phone, so a reload is local (KS)

Dec 3, 2026 · the owner

The owner's words (/investigate, Dec 2): "when using Wispr AI, I notice that the redirect doesn't land back into the PWA.
It lands on a black screen, and I'm not sure what's causing this or how that redirect works." Asked what the screen showed:
"Black, nothing at all, it stayed." Asked whether the app should keep its own files on the phone so a reload is local:
"Yes, plan it next."

The brief is `docs/research/wispr-redirect-black-screen.md` (what was reproduced, the causes ranked, `file:line` references
and the owner's four calls); this slice builds G22's eight criteria, the two states the plan added and the one the owner added at the plan pause (KS11), and no more.

## What this slice answers, and what it does not

Said plainly, because the entry says it and the owner should not have to find it out on the phone.

- **It answers one real thing the brief found.** Every launch, and every reload after the phone ends the page, downloads the
  whole app again: one 5.7 MB script (1.7 MB gzipped) that nothing keeps on the phone (`public/sw.js`, "No push, no caching";
  `.github/workflows/pages.yml`), 2.6 s on a fast line and 10 s on a slow one in the brief's model (Chromium at 4x CPU, not an
  iPhone). After this slice the page, the entry script, its style and the files they name are kept by the service worker, so
  a launch or a reload after the first online one needs no network for them.
- **It does not by itself answer the owner's black screen.** "Black, nothing at all, it stayed" is a page that did not come up.
  This slice takes the network out of a relaunch, which is the part of that cause the app can reach (a relaunch whose
  download was cut). It does not touch a page the phone froze, or ended in a way a reload does not mend, and it does not
  watch for a page whose root never mounts. The watchdog is the rest (a later `S` entry, filed once this is built and the
  owner has looked on the phone, `docs/research/wispr-redirect-black-screen.md`, "The recommendation").
- **What it costs** (said here because the owner chose it, decision 0283, and should not have to find it out on the phone).
  - **A deploy reaches an installed app one launch late.** The launch that finds a new build runs the old one, from the
    phone, and fetches the new one in the background; the next launch runs the new one. A reload of an open page does the
    same: it serves the old build once, so two reloads get the new one. A broken build, and the fix for it, each arrive
    one launch late.
  - **The first launch after a deploy is not a network launch** (it runs the old build locally). What is networked is the
    background fetch: the files whose bytes changed, in practice the entry script (about 5.7 MB; Metro names it by its hash, so
    every deploy changes it) and `index.html`, fetched with `cache: 'reload'` so the browser's own HTTP cache is bypassed; files
    whose hash is unchanged (the icon font, the icons, the map's worker) are reused from the previous build's copy on the
    phone, not fetched again. A fetch that fails, or brings bytes the build did not list, fails the install whole and the
    old build stays in use; the next update check tries again, at each launch and, once the app returns to the front, at that
    return (KS11).
  - **Two builds stay on the phone** (about 7.2 MB each) from a deploy's activation until the next one's: an open page of the
    old build still asks for its own script and style and gets them from the phone, because Pages has only the new build
    (KS3).
  - **The first launch after the app is added**, and the first after the phone clears its storage, are network launches:
    nothing is kept yet. The install then runs beside the page's own start-up requests (the worker is registered when the
    bundle loads, the `registration();` call in `transport.web.ts`), on a slow line competing with them for about 7 MB; it is not moved.
  - **The read's web worker file (`compute-*.js`) is not kept** (the owner's call, "Keep it out, as 0283 says"): the busy and
    ring reads' worker is fetched on demand, by the name of the build the page was loaded from. The launch after a deploy runs
    the old build's script, which asks for the old worker's file; Pages has only the new one, so the page takes decision
    0160's fallback and computes the read on the main thread, against the gazetteer pack of the new build (the pack's name is
    fixed and never kept). The format of the pack must stay readable by the page before it, as it already must for a page
    left open across a deploy (`docs/ARCHITECTURE.md`, the pack trap).
  - **The owner cannot see which build runs.** Nothing says so on a screen (restraint, and no version is shown anywhere
    today); the kept version is the name of the worker's cache, visible in the browser's developer tools only.
- **Never seen on a phone:** a service worker in the Home Screen app, a launch with no signal and a reload after the page was
  ended are all new. The web build in Chromium is the model (`docs/NATIVE_UNVERIFIED.md`).

## Vision

```
Idea: The Home Screen app keeps its own files (the page, the one entry script, its style, the files they name) on the phone, so a reload or a launch with no signal is local.
Verb: honour (the capture in the middle of being made arrives whole: the app is there to capture into, with or without a line).
Touches: Always, "Capture is one tap away on every screen you walk or capture from" (an open walk's screen comes up from the phone) and "Moments and the trace are truth" (nothing of a walk or a moment is cached: the worker keeps the app's own files only); Never, "Data leaving the device without a tap" kept (the app's own files, no data, no new host); decisions 0283 (amends 0033: the worker also keeps the shell), 0033 (the worker as the notices' transport), 0005 (nothing leaves the device), 0160 (the worker's page-side fallback: the read's worker file is never kept), fix stale-chunk (one bundle: stands), NT2 and NT8 (the cold-open URL: unchanged).
Verdict: aligned
Shape: as filed: G22 (the shell kept on the phone, a deploy used one launch late), the watchdog after. The honest line the entry carries: it takes the network out of a relaunch, and does not by itself answer the black screen that stayed.
Precedent: web.dev caches "a minimum set of assets when the service worker is installed" and leaves updating to the code; Workbox precaches "critical assets" (the shell, the global script and style) and says "err on the side of precaching less rather than more" (both Verified); WebKit exempts "the first-party domain of home screen web applications" from its 7-day cap on service worker storage (Verified). A native app is installed whole, so its relaunch never waits on a download (from memory, unverified). Departs: it goes beyond them in two ways, `skipWaiting` only after the whole new build is kept (the previous build's copy stays until the next activation) and a check of each file's bytes against the build's list before any is kept; the deploy-freshness cost is the owner's call.
Criteria: KS1-KS8: G22's eight; KS9-KS10, two states the plan adds; KS11, the quiet check on return the owner added at the plan pause.
Open: none. (The watchdog's second-failure words are that entry's.)
```

## Decisions

The owner's calls, in person, 2026-12-02 (decision 0283, amending 0033; `docs/research/wispr-redirect-black-screen.md`, "The
owner's calls"), words verbatim:

- **Keeping the app's own files on the phone, so a reload is local** (it reverses the service worker's "no caching" and trades
  deploy freshness; the app's files only, never data): "Yes, plan it next".
- **What the black screen showed:** "Black, nothing at all, it stayed".
- **The cap:** "Extend the cap to build G21 and G22" (2026-12-03).

The owner's calls at the plan pause, in person, 2026-12-03, words verbatim:

- **Files the loop may not edit:** "Allow both, with a lease (Recommended)": `scripts/shell-list.js` (new) and the one added step
  in `.github/workflows/pages.yml`, held by the lease `offline-shell` (taken and pushed to `main` before the edit).
- **Does `compute-*.js` join the shell?** "Keep it out, as 0283 says (Recommended)". The cost is in "What this slice answers".
- **Two builds on the phone and the background download:** "Yes, but fetch only the files that changed (Recommended)": the
  previous build's copy stays until the next activation, and a file whose hash is unchanged is reused from it, not fetched.
- **A new-build check when the app returns to the front:** "Yes, one quiet check on return (Recommended)": KS11.
- **E-notify-4's area:** "Under notify for now (Recommended)".

Chosen as engineering, not the owner's (decision 0283): the order (the shell before the watchdog), and that the worker is
registered at launch on the web, not only when notices are asked for (see KS6: it already is, by the notices' module; the
slice pins it).

## Mock-up

Not needed: no screen, control or word is added or changed (`.claude/skills/mockup.md`, "When one is needed": nothing a person
sees is drawn differently). The one thing a person sees is that a launch with no signal comes up; the diff pause carries
pictures of the app after an offline reload at 390 and 320 px.

## How adjacent apps do it

The job: open or resume an installed web app, with or without a line (`docs/research/adjacent-apps.md`, "Open or resume an
installed web app", "Keeping a web app's shell on the device").

- **web.dev, "Caching"**: "One of the most common scenarios is to cache a minimum set of assets when the service worker is
  installed", in the `install` event; "The Cache Storage API doesn't update your assets if you change them on your server nor
  does it delete them", so the code manages both. Source: https://web.dev/learn/pwa/caching , read Dec 2, 2026. **Verified**.
- **Workbox, precaching** (Chrome for Developers): precache "critical assets": "global stylesheets, global JavaScript, and
  application shell HTML"; "err on the side of precaching less rather than more"; precached markup "will always be served
  from the cache later until the service worker is updated". Source:
  https://developer.chrome.com/docs/workbox/precaching-dos-and-donts , read Dec 2, 2026. **Verified**.
- **WebKit, Intelligent Tracking Prevention**: script-writeable storage, "Service Worker registrations and cache" included, is
  deleted after 7 days without interaction; "The first-party domain of home screen web applications is exempt from ITP's 7-day
  cap." Source: https://webkit.org/tracking-prevention/ , read Dec 2, 2026. **Verified**. (So a shell kept by the Home
  Screen app stays; the same page in Safari may lose it after a week unused.)
- **A native app** is installed whole, so its relaunch never waits on a download. From memory, **Unverified**.

Where this departs: from none of them in shape (a minimal shell at install, a new version used on a later load, the new
worker's files used after the old are done with). It goes beyond them in two ways: `skipWaiting` runs only after the whole new
build is kept and verified, with the previous build's copy left until the next activation, so a page already open never asks
for a file that is gone; and each file's bytes are checked against the build's list before any is kept, because a Pages deploy
can land mid-fetch. The deploy-freshness cost (the new build is used one launch after it was fetched) is the shape web.dev
and Workbox describe ("served from the cache later until the service worker is updated") and the owner's call.

## Every surface (decision 0167)

From the code and the export (`ls public`, `grep -rn "serviceWorker\|sw.js" src scripts public .github`):

- **The worker** (`public/sw.js`, scope the base path: `/` on the root build, `/chronicles/` on Pages): shows notices and
  hands a tap back; today it keeps nothing. It gains the shell and a `fetch` handler (KS1-KS4, KS9, KS10).
- **The page's return to the front** (`document` `visibilitychange`, `src/lib/notify/transport.web.ts`): one quiet ask for a new
  worker (KS11).
- **Its registration** (`src/lib/notify/transport.web.ts`, line 30: `registration()` runs when the module loads; the module
  is imported at launch through `src/lib/ports/index.ts`, which the layout's first import, `src/lib/transcript`, reaches): it registers `sw.js` at the base path with the base path as its scope.
  No permission is asked by registering (a notice asks from a tap, NT5). The brief read it as running only when notices are
  asked for (`transport.web.ts:19-20`); the call at module load (`registration();`) is what runs it at launch, and the `launch` journey's
  active-worker check (NT2) already depends on it. KS6 pins that it stays so.
- **The page as served** (`dist/index.html`; Pages' `404.html` is a copy, `pages.yml`): the worker answers a navigation in
  scope from the kept copy of this page, so an address Pages would answer with `404.html` (an unknown path, a route the app
  draws) is answered the same, locally, with status 200 (KS1, KS4).
- **The build** (`pages.yml`: `npx expo export`, the one-bundle check, `cp dist/index.html dist/404.html`): a step after the
  export writes the shell's list into `dist/sw.js` (KS7). The e2e's export (`npm run export:web`) does not run it, so the
  harness's build keeps nothing, as today; the journey `shell` runs the same step on a copy of `dist/`.
- **The preview** (`/chronicles/preview/`, decision 0206): under the production scope. A navigation there must reach the
  preview's own page and its own worker, and its worker's caches are its own (KS9). The preview's export is not run through
  the step, so a preview keeps nothing (it is for looking at the newest build).
- **Notices** (`notificationclick`, `?notice=`): the tap's window opens the scope with `?notice=`, now answered from the kept
  page; the page reads it once and drops it from the URL (KS5).
- **What stays on the network** (`gazetteer/places.json` by `PACK_FILE`, `compute-*.js`, the places archive, tiles, the share
  sheet, every `fetch` the app makes of its own data): never kept, never answered from the worker (KS2).
- **The phone app**: none; no native code.

## Criteria

G22's eight, in its words, numbered with the slice's prefix; KS9 and KS10 are the states the plan adds. The owner's task, "when
I come back after dictating, the app is there", has no new control, so nothing is found: no finding criterion.

1. **KS1** After a first launch online, a reload and a launch with the network off bring up the app, Chronicle's Memories or an
   open walk's screen, from the phone (the e2e's `setOffline`); the tiles and Explore's reads are empty as they are offline today.
   Offline, Memories shows the stack's three kinds (note, photo, voice note) and a note written there is kept with its place
   and time as it is with a line: the app is there to capture into.
2. **KS2** The worker keeps only the shell, the list a build step writes from `dist/` by hash (the page, the one entry script,
   its style, the files they name); no tile, places-archive, gazetteer-pack (`PACK_FILE`, whose fixed name must reach the
   network), `compute-*.js` or any other request is answered from it (a unit test of the list over a fixture `dist/`; the e2e's
   request log).
3. **KS3** A deploy: the new worker fetches the new shell in the background and the page already open keeps its own files; the
   next launch runs the new ones, never the old script with the new style (a unit test of the versioning; an e2e that serves a
   second build, relaunches once and again). A file that arrives other than the build listed (a deploy landing mid-fetch) fails
   that install whole: the old shell stays in use. The previous build's copy stays on the phone until the next activation, so a
   page of the old build that asks for its own script or style after the new build is active is answered from it; a file
   whose hash is unchanged is reused from it, never fetched again.
4. **KS4** A launch with nothing kept (the first, or after the phone cleared it) loads from the network as today; it keeps the
   shell for the next launch, each file checked against the build's list and none put in the cache on a mismatch. A page is
   answered from the phone only when the page, its script and its style are all kept (a half-kept cache is no cache).
5. **KS5** The notices are unchanged: a tap with no window opens the scope with `?notice=` and the app reads it once
   (`notifications` journey).
6. **KS6** The worker is registered at launch on the web, not only when notices are asked for, and registering raises no
   permission prompt and makes no request beyond the app's own host.
7. **KS7** `pages.yml` runs the build step after the export and fails if the list names a file `dist/` does not have or leaves
   out the entry script; the one-bundle check stands.
8. **KS8** `docs/ARCHITECTURE.md`'s pack trap and the notices and web rule files say what the worker now keeps;
   `public/sw.js`'s header no longer says "no caching".
9. **KS9** A worker keeps, answers and clears only its own scope: the production worker never answers a navigation to
   `preview` or under `preview/` with its page, and a worker's activation never deletes another scope's kept files.
10. **KS10** A worker the build step did not list (a preview, a development build) keeps nothing, answers nothing, and clears
    what an earlier build of its own scope kept.
11. **KS11** When the app returns to the front the registration asks the app's own host for a new worker once, quietly: no screen,
    no word, no data sent. One ask per 5 minutes at most (the launch's own registration counts as an ask), so a quick return does not
    ask twice. A new build the check finds is fetched and used as KS3 says.

Done when (G22): on the web build, after one launch online, with the network switched off the page reloads to Chronicle's
Memories from the phone (the e2e's `setOffline`, then a reload), and after a deploy the new files are used from the launch after
they were fetched, never half of two builds.

## Not in this slice

- **The watchdog** (a page that never mounts is reloaded once, never in a loop): not filed yet; it follows this and the owner's
  look on a phone.
- **A launch with no signal reading anything of the owner's data beyond what is on the device already**: the tiles and Explore's
  reads are empty offline, as they are today; no offline map.
- **Launch images**, **dark mode** (not chosen, deferred); **a word on a failed start** (the watchdog's `Open:`).
- **An update prompt** ("a new version is ready"), or a way to see which build runs: the owner chose one launch late, quietly.

## Tests

Unit: `src/lib/__tests__/notify/shellList.test.ts` (the build step over a fixture `dist/`, at the root and under `/chronicles`: KS2's
list and its denials, KS7's failures, the `pages.yml` step's place, KS8's words), `src/lib/__tests__/notify/shellWorker.test.ts`
(`public/sw.js` run in a `node:vm` with a fake `self`, `caches`, `fetch`, `clients` and `crypto`: KS2's answers, KS3's versioning, hash
check and previous build, KS4, KS5's tap, KS9, KS10) and `src/lib/__tests__/notify/updateCheck.test.ts` (KS11's when-to-ask decision
and its wiring read from `transport.web.ts`). The journey `shell` (new: KS1, KS3, KS4, KS5, KS6, KS9 and KS11, and KS2's request
log, on a copy of the export that the build step has processed, served beside the harness's own; KS6 in a browser of its own).
`launch` and `notifications` are run, not changed.

The journey's honesty: it proves "from the phone" by the server's own request log and by the server refusing every request during
the offline steps, not only by Playwright's `setOffline`, whose reach over a service worker's own fetches is not relied on. It is
Chromium; Safari's Home Screen worker has not run it (`docs/NATIVE_UNVERIFIED.md`).

## Record

Built 2026-12-03 under `/tend inbox G22 yes`, test-first by history (11 of 11 criteria: `npm run check:test-first offline-shell`).

- **Unit tests** (`src/lib/__tests__/notify/`): `shellWorker.test.ts` runs `public/sw.js` as shipped in a `node:vm` (KS2, KS3 twice, KS4 twice, KS5, KS7's marker, KS9, KS10; eight of nine fail against the old worker, KS5 guards the unchanged tap); `shellList.test.ts` (the step: KS2 three, the ceiling, the written marker line, the failures, the exit codes; `pages.yml`'s order; KS6's source read; KS8's words); `updateCheck.test.ts` (KS11).
- **The `shell` journey** (Chromium, `scripts/e2e/journeys/shell.js`, 21 checks): two builds through the step, the server's request log, connections refused as well as `setOffline`. It fails at KS1 when the worker's fetch handler is switched off in the built `sw.js`. Pictures at 390 and 320 (`E2E_SHOTS`): Memories offline with the stack, and the walk screen offline.
- **Measured**: a launch asks for no image under `assets/`, so `ASSET_IMAGES` in `scripts/shell-list.js` is empty; the shell is 10 files, 6.60 MB (the script is most of it; the step's ceiling is 10 MB).
- **Unmoved**: `launch` (76 checks), `notifications` (167), `reload` (13), each against the harness's own export, whose worker the step has not touched (unbuilt, keeps nothing: KS10).
- **Never run on an iPhone** (`docs/NATIVE_UNVERIFIED.md`, three Home Screen items). The journey is Chromium's service worker.
- **Does not by itself answer** the owner's black screen that "stayed": a page that never came up is the watchdog's (a later S entry).
- **Audited** (the diff pause, `auditor`): 0 high, 3 medium, 4 low. Accepted as `offline-shell audit 1` (a reinstall of the same list no longer deletes the live cache), `2` (a first install that cannot keep still installs, so `ready` resolves; an update whose keep fails still fails whole), `3` and `3b` (the return check read from the syntax tree and pages.yml's step read as steps, each shown failing under its mutations; the rising marker time under a clock set back) and `7` (a navigation to the pack, the worker, 404.html, the manifest or any listed file is the network's); the rest deferred as `[loop]` (4, 5, 6 and 7's costs) in `docs/DEFERRED.md`, with four more Home Screen items in `docs/NATIVE_UNVERIFIED.md`.
- **Published** (2026-12-03): the first push to `main` (5785ba22) failed the workflow's loop check, so its build and deploy were skipped: the slice's pages.yml commit and the run's record commit carried `Lease: offline-shell holds .github/workflows/pages.yml (...)` as a trailer, and the gate reads only `Lease: <id>` (the id alone, `scripts/tend.js` `leaseOf`). The next push's range starts at 5785ba22, so it is not read again; this note is that push.
