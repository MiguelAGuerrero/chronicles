# 0282. An address the app does not know opens Chronicle, and the page has its own ground before the app draws

Date: 2026-12-02 · Status: accepted, waits on G21's build · Area: tabs, web, the Home Screen app · Amends: 0112 (a stale replay or day link at launch goes to Chronicle; this extends it to every address that is no page of the app) · From: the owner's /investigate, Dec 2 (`docs/research/wispr-redirect-black-screen.md`)

## Context
The owner, Dec 2: "when using Wispr AI, I notice that the redirect doesn't land back into the PWA. It lands on a black screen". Wispr Flow's keyboard sends the person to its own app to record and back; since iOS 26.4 no keyboard can name the app it came from, so the return is Wispr's reopen where it still can and otherwise the phone's swipe back (Wispr's and Apple's own pages, `docs/research/adjacent-apps.md`). A Home Screen web app has no URL another app can open it by. Two things the app does show on a return were found and are the app's own: with no `+not-found` route, an address that is no page (any path but `/`, `/explore`, `/navigate`, `/walk`, `/into`, `/replay/<id>`, `/day/<key>`, `/your-data`, `/chronicle`, even `/index.html`) shows Expo Router's black "Unmatched Route" page, black in light mode too (`expo-router/build/views/Unmatched.js:213`); and the page's own ground is unset until the app's script runs (`dist/index.html` has no background and no `color-scheme`; iOS ignores the manifest's `background_color`).

## Decision
The owner's answers, Dec 2, in person: an unknown address: "Open Chronicle, quietly (Recommended)"; the launch ground: "Yes, the page's own ground (Recommended)".
- An address that is no page of the app opens Chronicle at `/`, with no words and no black page, as the old `/chronicle` and a stale replay already do (0112). An open walk at launch still comes straight up (NV2). A query or a hash on a page changes nothing.
- The page carries its own ground before the app's script runs: `html` and `body` in the app's `#f4f2ee`, `color-scheme: light`, and the manifest link and Apple's tags in the page as served. No launch image (declined for now: the option "and launch images per iPhone size" was not chosen).
- What the owner saw on his phone, "Black, nothing at all, it stayed", is neither of these (no words, never loaded by itself): this decision does not by itself answer it. The next decision (0283) and the slice after it do.

## Consequences
`src/app/+not-found.tsx` (new), a `public/index.html` template (Expo's `output: "single"` reads it, `@expo/cli` `webTemplate.js`) and `src/components/pwa.web.ts`; no native code, no migration. The e2e's `launch` journey gains an unknown path. Never run on an iPhone: the return from Wispr in the Home Screen app (`docs/NATIVE_UNVERIFIED.md`).

## Built as (G21, `specs/own-ground`, 2026-12-02)

Two calls the owner made at the build's plan pause, in person ("Accept, record it in 0282 (Recommended)"; "Accept, say it in the spec (Recommended)"):

- **The page's tags are narrower than G21's criterion 6 asked.** Expo's `public/index.html` template fills only the language and the title, so a static page cannot know the base path. The five tags that name no file (`apple-mobile-web-app-capable`, `mobile-web-app-capable`, the title, the status bar style, `theme-color`) are in the page as served; the manifest link and `apple-touch-icon` name files under the base path and stay with `src/components/pwa.web.ts`, which adds them once the script runs. The cost: someone who taps Add to Home Screen while the script is still loading gets a screenshot icon and no manifest. One list, `src/lib/notify/pwaTags.ts`, is both. Not built: an inline script deriving the base from Expo's favicon link, or a build step (G22's).
- **A stray address under `/chronicles/preview/`** that the preview build has no page for is served production's `404.html`, so it opens production's Memories at `/`.
