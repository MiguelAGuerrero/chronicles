# Plan: the Home Screen app's own ground, and an address it does not know (OG1-OG7)

From G21 (decision 0282), under `/tend inbox G21 yes`; the brief is `docs/research/wispr-redirect-black-screen.md`. Read by
the steward, not held for the owner (slice `--from`). No mock-up: no screen is added or changed (the spec's "Mock-up").

## What it answers, and what it does not

Two real things: an address that is no page shows a black "Unmatched Route" page, and the page has no colour of its own
until its script runs. The owner's black screen after Wispr ("Black, nothing at all, it stayed") is neither: it is a page
that did not come up, which G22 and the watchdog are for. The spec, the report and the entry's "Payoff" say so.

## The base it lands on

`node scripts/tend.js base tabs notify web`, Dec 2:

- lands on a rough base: tabs (a change since its sweep added a screen or a control (0e9a2e0, 1b4d486))
- notify is unseen: nothing above low open (never swept)
- web is unseen: nothing above low open (never swept)

A warning: the slice builds only OG1-OG7 and takes none of the area's items on.

## The export's first finding (the entry's first step)

`npm run export:web` on `origin/main` (70cb998f) writes `dist/index.html` from Expo's own default template, since there is
no `public/index.html`: a `<head>` with a charset, `httpEquiv`, a viewport, the title, the `expo-reset` style (`html, body
{ height: 100% }`, `body { overflow: hidden }`, `#root { display: flex; height: 100%; flex: 1 }`), the favicon and the css
link Expo adds; a `<body>` with a `<noscript>`, `<div id="root">` and the one entry script, `defer`. The kept copy of
today's page is `scratchpad/g21/index.base.html`; the new export is diffed against it after the template is written and the
diff is in the report. `expo`'s `webTemplate.js` reads `public/index.html` first and fills `%LANG_ISO_CODE%` and
`%WEB_TITLE%` (and appends `theme-color`, a description and `extraHead` when the config sets them: none is); the script and style tags are appended by `appendScriptsToHtml`/`appendLinkToHtml`. So the template keeps the
default's markup verbatim and adds to it.

## Files (source: five or six of the 8 tripwire; the template and the tests do not count)

| File | Change |
|---|---|
| `src/app/+not-found.tsx` (new) | The route Expo Router draws for an address that is no page. `useFocusEffect` runs `router.dismissTo('/')` (as `chronicle.tsx` does: a `<Redirect>` is a replace and would stack a second set of tabs over the ones beneath); returns `null` (the Stack's `contentStyle` is `theme.bg`, so the frame between is the app's own colour, never black). Exports `ScreenError` as `ErrorBoundary` (every route has one: `fix ios-video 2`). |
| `src/app/_layout.tsx` | One line: `<Stack.Screen name="+not-found" options={{ headerShown: false }} />`, beside `chronicle`'s; without it the Stack draws a header titled "+not-found" for the frame before the redirect. Nothing else in the layout moves: the launch cover, the open walk's `router.replace('/walk')` and `launchRoute` are as they are. |
| `public/index.html` (new, a template) | Expo's default template verbatim, plus: `<meta name="color-scheme" content="light">`; a style `html, body { background-color: #f4f2ee; color-scheme: light; }` (the app's `theme.bg`) after `expo-reset`; and the five tags that name no file: `apple-mobile-web-app-capable`, `mobile-web-app-capable`, `apple-mobile-web-app-title`, `apple-mobile-web-app-status-bar-style`, `theme-color`. `%LANG_ISO_CODE%` and `%WEB_TITLE%` kept. |
| `src/lib/notify/pwaTags.ts` (new, core) | `GROUND = '#f4f2ee'` and `pwaHeadTags(base)`: the list of head tags the Home Screen app wants, as `{ tag, attrs }`, the manifest link and `apple-touch-icon` taking `base`. No `document`, no `process.env`. |
| `src/components/pwa.web.ts` | Reads the list from `pwaHeadTags(base)` instead of its seven literal `add` calls; `add` stays (a tag the page already holds is not added twice, so the template's tags stand). The viewport's `coverViewport` stays as it is. |
| `scripts/features.js` | `IN_PROGRESS` entry; `src/app/+not-found.tsx` under `tabs`' source and the spec under its `specs`; nothing else. |

`src/lib/notify/pwaTags.ts` is a source file beside the entry's three (the report says five or six, not three; the steward ruled it justified), added so that OG6's two lists are one list
and a test can read it (nothing a test imports may import React Native, and `pwa.web.ts` touches `document`). `_layout.tsx`
is a fifth, one line. Neither adds a dependency or changes anything else.

Not touched, by the brief: `public/sw.js`, `.github/workflows/pages.yml`, any build step, `app.config.js`, the web export's
one entry script, what `404.html` is (a copy of `dist/index.html`, the template's output).

## The base path, and what a template cannot hold (OG6)

Expo's template fills `%LANG_ISO_CODE%` and `%WEB_TITLE%` and nothing else: no base path. The manifest link and
`apple-touch-icon` name files under it (`/chronicles/manifest.webmanifest`, `/chronicles/icon-180.png`). A static href is
right on one build and a 404 on the other; a relative one is right at the launch path and wrong at `/chronicles/replay/<id>`
and on any path Pages serves as `404.html`. So the template holds the five tags that name no file, and `pwa.web.ts` keeps
adding the two that do, with the base path, as it does today. This reads OG6 narrower than the entry's words; the owner accepted it at the plan pause ("Accept, record it in 0282"), its cost (Add to Home Screen while the script loads: a screenshot icon, no manifest) recorded under decision 0282. The alternatives, not built: (a) a short inline script in the template that derives the base path from the
favicon link Expo itself writes with it, and writes the two tags before the bundle (it depends on Expo's favicon output, and
earns only the seconds before the 5.7 MB script runs); (b) a build step that substitutes the base path (a build step and
`pages.yml` are G22's, and this slice may touch neither).

## Data

None: no truth, no cache, no migration, no derivation rule (`SNAP_RULES`, `STREET_CODE`, `LANDING_CODE` untouched).

## Tests per criterion

| Id | Test | Name |
|---|---|---|
| OG1 | unit (source-read): `src/app/+not-found.tsx` exists, redirects by `router.dismissTo('/')` on focus, returns no element, exports `ErrorBoundary`; `_layout.tsx` names `+not-found` with `headerShown: false`. Journey `launch`: `/wispr/return`, `/callback?status=ok`, `/index.html` each open Chronicle at `/`, one tab bar, no "Unmatched Route", in light and in dark (`emulateMedia`), a picture at 390; a frame sampler finds no frame with the words or a black page | `OG1: …` |
| OG2 | unit: the route files under `src/app` are the known list plus `+not-found.tsx` (a route removed or renamed by this slice fails it). Journey: `/explore`, `/navigate`, `/walk`, `/into`, `/your-data` stay at their path with their screen; the existing HC5 loop keeps `replay/…`, `day/…` and `chronicle` | `OG2: …` |
| OG3 | journey: `/?return=1#x` shows Memories at `/`, `/explore?x=1#y` shows Explore. The notice read once: `notify.test.ts`'s existing `noticeFromUrl` tests, named in the spec (no code of this slice reaches it; `/` is a page) | `OG3: …` |
| OG4 | journey: a fresh page with a walk open, then `/wispr/return`: the frames sampled as HC2 does (an init script's `requestAnimationFrame` list), every uncovered frame is the walk, the final path `/walk`, never a frame of Chronicle or the words | `OG4: …` |
| OG5 | unit: the template's `html, body` rule holds `#f4f2ee` (equal to `theme.bg` read from `components/ui.tsx`), and `color-scheme: light` in the style and as the meta; the style comes after `expo-reset` and the reset's three rules are still there. Journey: the page as served with the bundle blocked (`route.abort`) has `html` and `body` computed `rgb(244, 242, 238)` in light and in dark appearance | `OG5: …` |
| OG6 | unit: `pwaHeadTags` returns the manifest link and `apple-touch-icon` under `base` (empty and `/chronicles`), and the template holds exactly the base-free tags of that list (one `theme-color` only); `GROUND` equals `theme.bg` (read from `components/ui.tsx`) and the manifest's `background_color` and `theme_color`, each with its attributes equal; the template holds no tag the list does not. Journey: the served page's HTML holds them | `OG6: …` |
| OG8 | journey: after a cold goto of an unknown path, `tab-bar-wrap` count 1; `history.back()` never shows a frame with no screen (a sampler on `[data-testid]` of the tabs or the page leaving the app: the page leaves the app's history, never a blank `+not-found`). Measure first what the router does with `initialRouteName` under `+not-found` | `OG8: …` |
| OG9 | journey: from Memories, `inApp('wispr/return')` (the `launch.js` pushState helper) ends on `/`, one tab bar, no words | `OG9: …` |
| OG10 | journey: OG4's open-walk run twice, once as is and once with an init script that delays `getOpenWalk` (an IndexedDB `getAll`/`get` on `walk` held back about 1.5 s) so the redirect resolves first behind the cover | `OG10: …` |
| OG7 | unit: `pages.yml` still copies `dist/index.html` to `dist/404.html` (read, not edited); `tabs/oneBundle.test.ts` as it is; the export, run twice (plain and `/chronicles`), writes one entry script. Journey: `launch` green on both builds | `OG7: …` |

Each unit test seen failing with its wiring reverted (the route deleted, the layout line deleted, a template rule removed, a
tag dropped from the list), as the faster lane says. The journey checks go in `launch` as `check.todo(` first, then real.

## The testing's size (`docs/TESTING.md`, "Size the testing to the change")

**Flow**, with a build-like edge (a template every page wears): small's set, and the journeys on the wiring. The journeys:
`launch` (the checks; plain and `/chronicles`), and, for lens 0's `met` lines and the brief's tripwire, `reload` (HC2),
`capturehome` (HC1) and `tabs`. `npm test` alone and once; the export, once per pause after the last code change.

## Cost (`.claude/rules/performance.md`)

Nothing is read or written at runtime beyond today's: the redirect runs once when an unknown address is the page; the
template adds a few hundred bytes to a page of under 2 kB, beside a 1.7 MB (gzipped) script; `pwaHeadTags` is a list of seven. No
per-frame, per-fix or per-focus work; no harness needed. The cold load's wait (2.6 to 10 s in the brief's model) is
unchanged: this slice does not touch it.

## Surfaces added at the plan pause

The preview at `/chronicles/preview/`: when a preview is deployed, `scripts/preview-pages.js` rewrites `dist/404.html` so that an address under `/chronicles/preview/` is sent to the preview build's own page and reaches the preview build's router (the preview's Memories if the preview has this slice, Expo's "Unmatched Route" if it predates it); production's Memories is reached only when no preview is deployed (corrected at the diff pause; the plan said production's Memories, the owner accepted it on that premise, "Accept, say it in the spec"). Pages' own static files are unaffected.

## Deferred

Launch images (not chosen); a word on an unknown address (the owner chose quiet); the shell on the phone and the watchdog
(G22 and the one after it).

## Native paths that will not run on a device

An unknown `chronicles://` link on the phone app opens Chronicle too (the router is one); the Home Screen app's first paint
before the script, in light and dark appearance, and the return from Wispr (`docs/NATIVE_UNVERIFIED.md`, "Navigation and
tabs": the two items the brief's run filed, and one added for this slice's first paint). Nothing here has run on a phone.

## For every screen it changes

None is changed. The one new route draws nothing: its goal is "the app opens where I am, not on a dead page", its control is
none, and its row in the goal-to-control matrix is none (a redirect, not a control). Adjacent apps: see the spec.

## Against precedent (decision 0193)

Where this departs from every app in "How adjacent apps do it": none gives an unknown address a quiet landing. The reason is
the owner's own call (0282, "Open Chronicle, quietly"), restraint (no words, no screen) and decision 0112's rule applied to
every address; and a web app has no registered URL to return by, so what the app controls is what it shows first. Defaults
that make a control quieter: none (no control).
