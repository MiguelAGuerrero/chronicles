<!-- Repo first: from the owner's proposal G21 (docs/STATUS.md, "Next evolutions"; filed 2026-12-02 from the owner's
     /investigate), answered yes in person 2026-12-02 ("Extend the cap to build G21 and G22"; G21 built first), built under
     `/tend inbox G21 yes` (decision 0282). Not a tab of the concept doc (https://claude.ai/artifact/6P9aUdZJAdReBi6yFVtwa7). -->

# The Home Screen app's own ground, and an address it does not know (OG)

Dec 2, 2026 · the owner

The owner's words (/investigate, Dec 2): "when using Wispr AI, I notice that the redirect doesn't land back into the PWA.
It lands on a black screen, and I'm not sure what's causing this or how that redirect works. It should be standard, as in
how traditional apps use that feature."

The brief is `docs/research/wispr-redirect-black-screen.md` (what was reproduced, the causes ranked, `file:line`
references and the owner's four calls); this slice builds G21's seven criteria (OG6 narrowed) and the three states the plan review added, and no more.

## What this slice answers, and what it does not

Said plainly, because the entry says it and the owner should not have to find it out on the phone.

- **It answers two real things the brief found.** (1) An address that is no page of the app (`/wispr/return`,
  `/callback?status=ok`, `/index.html`) shows Expo Router's own "Unmatched Route" page, black in light mode too
  (`node_modules/expo-router/build/views/Unmatched.js:213`, expo-router 58.0.28); it will open Chronicle instead. (2) The
  page's own ground is unset until the app's script runs (`dist/index.html` has no background and no `color-scheme`); it
  will be the app's `#f4f2ee`.
- **It does not by itself answer the owner's black screen.** Asked what the screen showed, the owner said "Black, nothing
  at all, it stayed" (Dec 2): no words, so not the Unmatched Route page; and it never loaded by itself, so not only a slow
  reload. That is a page that did not come up, which this slice does not touch. G22 (the shell kept on the phone, decision
  0283) and the watchdog after it are what could. Nothing in this repo sends an address like `/wispr/return` (Wispr Flow
  cannot name the app it came from since iOS 26.4, and a Home Screen web app has no URL another app can open it by), so
  rule (1) is for a stray link, a bookmark or an old path, not a measured cause of the owner's screen.
- **Never seen on a phone:** every Home Screen behaviour here. The web build is the model (`docs/NATIVE_UNVERIFIED.md`).

## Vision

```
Idea: An address the app does not know opens Chronicle's Memories, quietly, in place of a black "Unmatched Route" page; and the page has the app's own colour before its script runs.
Verb: honour (a screen that is no page has no capture stack; Memories keeps Capture one tap away, decision 0112).
Touches: Always, "Capture is one tap away on every screen you walk or capture from" (an open walk still comes first) and "Restraint in motion, colour and copy" (an unknown address shows no words and no black page; the page's first colour is the app's own); decisions 0112 (a stale link at launch goes to Chronicle: extended to every unknown address by 0282), 0282, NV2 (the launch cover), fix stale-chunk (one bundle); Never, "Data leaving the device without a tap" kept (nothing is added that sends).
Verdict: aligned
Shape: as filed: an address the app does not know opens Chronicle at `/`, quietly (no words, no new screen); the page has its own ground, `#f4f2ee`, before the app draws (no launch image).
Precedent: no adjacent app handles an unknown address; none was found. Wispr Flow returns the person once it knows the app they came from and shows the swipe only otherwise; Superwhisper alone says the swipe (both Verified, iOS 26.4); native apps are handed back by a registered URL (RFC 8252, Verified) and a Home Screen web app has none (firt.dev, Verified); what the app controls on a return is what it shows first, the page's own colour and its launch screen (Apple's guide, Verified); an open WebKit bug records a white frame between a dark splash and first paint that no web-side colour removed (Verified, one reporter).
Criteria: OG1-OG10: G21's seven (OG6 narrowed) and three the plan review added.
Open: none (the owner's calls are in "Decisions"). The Wispr story is told only in "What this slice answers, and what it does not".
```

## Decisions

The owner's calls, in person, 2026-12-02 (decision 0282, amending 0112; `docs/research/wispr-redirect-black-screen.md`,
"The owner's calls"), words verbatim:

- **An address the app does not know:** "Open Chronicle, quietly (Recommended)". Not the options passed over: a page in the
  app's colours saying the page is not here (a new screen); leaving the black "Unmatched Route" page.
- **The page's ground before the app draws:** "Yes, the page's own ground (Recommended)". No launch image (the option "and
  launch images per iPhone size" was not chosen).
- **The narrower OG6** (asked at the plan pause): "Accept, record it in 0282 (Recommended)". The five tags that name no file go
  in the template; the manifest link and `apple-touch-icon` stay with the script. Its cost: someone who taps Add to Home
  Screen while the script is still loading gets a screenshot icon and no manifest. Recorded under decision 0282.
- **The stray preview address** (asked at the plan pause): "Accept, say it in the spec (Recommended)". A stray address under
  `/chronicles/preview/`: when a preview is deployed, `scripts/preview-pages.js` rewrites `dist/404.html` so that an address under `/chronicles/preview/` is sent to the preview build's own page and reaches the preview build's router (the preview's Memories if the preview has this slice, Expo's "Unmatched Route" if it predates it); production's Memories is reached only when no preview is deployed. (The owner's call was made on the premise that it opens production's Memories; the premise was narrower than said: it holds only with no preview deployed. The call, "say it in the spec", stands.) See "Every surface".
- **The cap:** "Extend the cap to build G21 and G22" (2026-12-02): G21 is built in this run; G22 follows in a run of its own
  and touches `public/sw.js`, `pages.yml` and a build step, none of which this slice does.

## Mock-up

Not needed: no screen, control or word is added; the Memories screen is unchanged. An address that is no page opens it, and
the page's first colour is the app's own `#f4f2ee` (the launch cover's) before the app draws (`.claude/skills/mockup.md`,
"Not needed": the cited rule's visible effect, a restyle within the app's tokens). The diff pause carries before and after
pictures anyway, at 390 and 320 px, light and dark: Unmatched Route against Memories.

## How adjacent apps do it

The jobs: come back to an app after dictating in another one, and open or resume an installed web app (`docs/research/adjacent-apps.md`,
"Come back to the app after dictating in another one" and "Open or resume an installed web app").

- **Wispr Flow** (iPhone keyboard, iOS 26.4 note): "tapping the mic opens Wispr Flow to record and then sends you back once
  it knows which app you came from"; only when it cannot does it show manual return instructions (swipe right along the
  bottom edge). It names no web app case. Source: https://docs.wisprflow.ai/articles/6269634092-adapting-to-ios-26-4 , read Dec 2, 2026.
  **Verified**.
- **Superwhisper** (iPhone keyboard, iOS 26.4): "Superwhisper used to return you to your app after you started dictation.
  That behavior is no longer available"; the person swipes back. Source: https://superwhisper.com/docs/common-issues/ios-26-keyboard-changes
  , read Dec 2, 2026. **Verified**.
- **Native apps handed back to** (RFC 8252, OAuth for native apps): the app registers a scheme or claims an `https` URL and
  "inspects the URI's parameters". A Home Screen web app has neither: link capturing and `protocol_handlers` are unsupported
  on iOS. Source: https://www.rfc-editor.org/rfc/rfc8252.html (section 7) and https://firt.dev/notes/pwa-ios/ , read Dec 2,
  2026. **Verified**.
- **iOS Home Screen web apps' first paint** (Apple's Safari Web Content Guide; WebKit bug 311569): the launch screen is a
  screenshot of the last launch unless `apple-touch-startup-image` says otherwise, and `background_color` is not used; in
  dark mode "dark (system splash), then white for one or a few frames, then dark (first web paint)", which a dark inline
  `background-color` did not remove. Source: https://developer.apple.com/library/archive/documentation/AppleApplications/Reference/SafariWebContent/ConfiguringWebApplications/ConfiguringWebApplications.html
  and https://bugs.webkit.org/show_bug.cgi?id=311569 , read Dec 2, 2026. **Verified** (an archived guide; one reporter).

Where this departs: no adjacent app handles an unknown address; no precedent was found. The shape rests on decision 0112
(a stale link at launch goes to Chronicle, applied to every address) and the owner's call. It does not draw a launch image (not chosen), so the phone's own splash, dark in dark
appearance, may still show first.

## Every surface (decision 0167)

From the code and the export (`ls src/app`, `public/`, `.github/workflows/pages.yml`, `grep -rn "pwa" src`):

- **The web build's router** (`src/app`): the routes are `(tabs)` (`/`, `/explore`, `/navigate`), `/walk`, `/into`,
  `/your-data`, `/replay/<id>`, `/day/<key>` and the old `/chronicle`; no `+not-found.tsx`, so everything else shows the
  library's black page (OG1, OG2).
- **The page as served** (`dist/index.html`, written by `expo export` for `output: "single"` from Expo's default
  template, or from `public/index.html` when one exists): no background, no `color-scheme`, no manifest or Apple tags; the
  tags are added by `src/components/pwa.web.ts` once the 5.7 MB script runs (OG5, OG6).
- **Pages' `404.html`** (`pages.yml`: `cp dist/index.html dist/404.html`): every address Pages has no file for is served
  this same page, so an unknown path reaches the app with the path intact, and its ground is this page's (OG1, OG5, OG7).
- **The root build and the `/chronicles` build** (`CHRONICLES_BASE_URL`, `app.config.js`): the base path reaches the script
  through `EXPO_BASE_URL`; a static page cannot follow it (see OG6). The `/chronicles/preview/` build is made the same way
  (decision 0206) and wears the same template. Pages serves production's `404.html` for an address it has no file for, but with a preview
  deployed `scripts/preview-pages.js` rewrites `dist/404.html` to send any path under `/chronicles/preview/` to the preview's
  own page, so a stray address there reaches the preview build's own router: the preview's Memories if it has this slice,
  "Unmatched Route" if it predates it. Production's Memories is reached only when no preview is deployed. The owner accepted the
  stray address ("Accept, say it in the spec") on the narrower premise that it opens production's Memories; the preview's own
  pages are real files and unaffected.
- **Pages' own static files** (`/chronicles/manifest.webmanifest`, `icon-*.png`, `sw.js`, `gazetteer/places.json`,
  `_expo/…`): files Pages has, so never the fallback; unaffected.
- **A reminder's tap** (`public/sw.js`, `src/lib/notify/transport.web.ts`): opens a window on the scope's root with
  `?notice=<json>`, read once on load and dropped from the URL; `/` is a page, so it is not touched (OG3).
- **A walk open at launch** (`src/app/_layout.tsx`, `src/lib/launchWalk.ts`): the launch cover is up until the open walk is in
  front; an unknown address must not show a frame of Chronicle first (OG4).
- **The phone app** (`chronicles://` deep links): the same router, so an unknown path there opens Chronicle too. Not run on a
  phone (`docs/NATIVE_UNVERIFIED.md`); no criterion is written for it.

## Criteria

G21's seven, in its words, numbered with the slice's prefix (OG6 narrowed, above); the states they imply are OG1 (light and dark
appearance), OG4 and OG8-OG10, added at the plan pause from the steward's findings (slice step 2). The owner's task, "when I come back after dictating, the app is there", has no new control, so nothing is
found: no finding criterion.

1. **OG1** A path that is no page of the app (`/wispr/return`, `/callback?status=ok`, `/index.html`) opens Chronicle's
   Memories at `/`: no "Unmatched Route", no black page, no words, in light and in dark appearance, at 390 px.
2. **OG2** The pages and paths that exist behave as today: `/`, `/explore`, `/navigate`, `/walk`, `/into`, `/your-data`,
   `/replay/<id>` and `/day/<key>` (a stale one still ends on Chronicle, decision 0112) and the old `/chronicle`.
3. **OG3** A query or a hash on `/` or on a page leaves that page showing, and the notice query a tapped reminder opens the
   app with is still read once.
4. **OG4** With a walk open, an unknown address still comes up on the walk screen with the launch cover, no frame of Chronicle
   (NV2, HC2).
5. **OG5** Before the app's script runs, `html` and `body` are `#f4f2ee` and the page declares `color-scheme: light`; a unit
   test reads the template. The colour is held in three places, `theme.bg` (`components/ui.tsx`), `GROUND` (`lib/notify/pwaTags`)
   and the template, and the manifest's `background_color` and `theme_color` (`public/manifest.webmanifest`) are the same;
   the test holds all of them equal.
6. **OG6** (narrower than the entry's, accepted by the owner at the plan pause) The tags that name no file are in the page as
   served, equal to those `pwa.web.ts` adds: `apple-mobile-web-app-capable`, `mobile-web-app-capable`, its title and status
   bar style, and one `theme-color`. The entry's words: "The manifest link, the Apple tags (`apple-mobile-web-app-capable`,
   its title and status bar style, `apple-touch-icon`) and `theme-color` are in the page as served, equal to those
   `pwa.web.ts` adds, with the base path on the `/chronicles` build; a unit test holds the two lists the same." Expo's
   template fills only the language and the title placeholders (it appends the script and style tags, and `theme-color`, a description and `extraHead` when the app config sets them: none is set), so a static page cannot know the base path: the manifest link and
   `apple-touch-icon` name files under it and stay with `pwa.web.ts`, which adds them with the base path once the script runs,
   as today. That matters only to someone who taps Add to Home Screen while the script is still loading (seconds on a slow
   line): they get a screenshot icon and no manifest. One list (`lib/notify/pwaTags`) is both; a unit test holds the page's
   tags to it, and holds exactly one `theme-color` in the template.
7. **OG7** The web export still writes one entry script (`tabs/oneBundle.test.ts`), `dist/index.html` is still what Pages'
   `404.html` serves, and the `launch` journey (plain and `/chronicles` builds) checks 1-4 at 390 px.

8. **OG8** After a cold launch on an unknown address there is exactly one tab bar, and Back never shows a blank `+not-found` frame.
9. **OG9** Reached from inside the app (a `pushState` to an unknown path, as `launch.js`'s `inApp` does), an unknown address ends
   on `/` with exactly one tab bar.
10. **OG10** The open walk still comes first whichever answers first: with the open-walk read fast, and with it slowed so that
    the redirect resolves first behind the launch cover, an unknown address ends on the walk screen with no frame of Chronicle
    (OG4's two runs).

Done when (G21): on the web build at 390 px, in light and in dark appearance, the page at `/wispr/return` or `/index.html`
shows Chronicle's Memories (no "Unmatched Route", no black page); a page opened with `?return=1#x` shows that page; and the
served page's own `html` and `body` are `#f4f2ee` before the script runs.

## Not in this slice

- **The shell on the phone**, G22 (the service worker keeps it, decision 0283): `public/sw.js`, `pages.yml` and a build step are not touched.
- **The watchdog** (a page that never mounts is reloaded once): not filed yet; it follows G22 and the owner's look on a phone.
- **Launch images** per iPhone size (not chosen); **dark mode** (deferred, decision 0063's list).
- **A word on an unknown address** ("this page is not here"): the owner chose quiet.

## Tests

Unit: `src/lib/__tests__/tabs/ownGround.test.ts` (OG1 and OG2's wiring read from the source: the route, its redirect, the
layout's screen, the boundary; OG5 and OG6 on the template and the manifest; OG7's `404.html` line; every literal `href` and
`router.push` path in `src` resolves to a route file, the steward's 8, if cheap), `src/lib/__tests__/notify/pwaTags.test.ts`
(the one list, with and without a base path). The journey `launch` (OG1-OG4, OG6 on the page as served and OG8-OG10, at
390 px, in light and dark appearance, on the plain and the `/chronicles` builds). `tabs/oneBundle.test.ts` is OG7's existing test, and
the export's own file count in CI.

## Record

Built 2026-12-03 under `/tend inbox G21 yes`: OG1-OG10, tests first (`check:test-first` 10 of 10: the todos at 3b1d526d, the code
at 2361abf2).

- **Tested:** unit, `src/lib/__tests__/tabs/ownGround.test.ts` (the route, its layout line, the pages that exist, every
  literal `href` and `router` path in `src` a route file, the template's ground and its equality with `theme.bg`, `GROUND` and
  the manifest, `404.html`) and `src/lib/__tests__/notify/pwaTags.test.ts` (the one list; the template holds exactly its
  tags that name no file, one `theme-color`; the script reads the list). Each seen failing with its wiring undone (the route,
  the layout line, a tag, the ground rule, the scheme meta). The journey `launch`'s block (OG1-OG10) green on the plain and the
  `/chronicles` builds (76 checks each); seen failing with the route, its layout line and the template removed (OG1, OG4,
  OG5, OG6, OG8, OG9, OG10 red; OG2 and OG3 stay green, as guards of what exists). OG3's "notice read once" is
  `notify.test.ts`'s existing `noticeFromUrl` tests: `/` is a page, so nothing here reaches it.
- **Measured first (the plan's ruling):** `router.dismissTo('/')` from `+not-found` leaves one tab bar and *replaces* the
  unknown address in the history (the entries before it stand): on a cold launch Back leaves the app, and from inside the app
  it goes to the page before.
- **The export's diff** (`dist/index.html` against `origin/main`'s): only additions, the five tags, the `color-scheme` meta and
  the `own-ground` style, and the entry script's hash; one entry script on both builds (`tabs/oneBundle.test.ts`, the export's
  own file count); `pages.yml` is untouched, so `404.html` is still `dist/index.html`.
- **Other journeys:** `reload` (HC2) and `tabs` green; `capturehome` fails HC10 ("a note from Memories with a walk minimized
  belongs to the walk, kept unplaced with a stale fix and no location read", fix age about 810 ms) in 3 of 3 runs here and 2 of
  2 on `origin/main` (70cb998f): not this slice's.
- **Left tabs, notify and web no rougher:** `node scripts/tend.js base --here tabs notify web`: tabs still reads "a change since
  its sweep added a screen or a control" (not this slice's: no control was added), notify and web unseen.
- **Native, never run on a device:** two items in `docs/NATIVE_UNVERIFIED.md`, "Navigation and tabs" (the first paint before the
  script in the Home Screen app, light and dark; `chronicles://wispr/return` on the phone app).
- **The owner's calls at the plan pause** are in "Decisions" and under decision 0282: OG6 narrowed (with its cost) and the
  stray `/chronicles/preview/` address (with a preview deployed it reaches the preview's own router; production's Memories only with none).
