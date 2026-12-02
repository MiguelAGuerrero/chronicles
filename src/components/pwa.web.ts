/*
 * Makes the web app installable to a phone's home screen (v1 slice 6, NT1):
 * the manifest and Apple's home-screen tags, added at startup with the base
 * path (GitHub Pages serves the app under /chronicles), which a static
 * template can't follow on deeper routes. iOS shows web notifications only
 * for an app added to the Home Screen. The tags that name no file are also in
 * the page as served (public/index.html, specs/own-ground OG6), from the one
 * list in lib/notify/pwaTags.
 */
import { coverViewport } from '../lib/safeInsets';
import { pwaHeadTags, selectorOf, type HeadTag } from '../lib/notify/pwaTags';

const base = process.env.EXPO_BASE_URL ?? '';

// The tags that name no file are also in the page as served (public/index.html); a tag already there is not added twice.
function add({ tag, attrs }: HeadTag) {
  if (document.head.querySelector(selectorOf({ tag, attrs }))) return;
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  document.head.appendChild(el);
}

if (typeof document !== 'undefined') {
  for (const t of pwaHeadTags(base)) add(t);
  // The whole screen, so iOS reports the safe-area insets and every bottom bar clears the home indicator (fix home-indicator).
  const viewport = document.head.querySelector('meta[name="viewport"]');
  if (viewport) viewport.setAttribute('content', coverViewport(viewport.getAttribute('content')));
  else add({ tag: 'meta', attrs: { name: 'viewport', content: coverViewport(null) } });
}

export {};
