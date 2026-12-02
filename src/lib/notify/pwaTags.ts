// @layer core
/**
 * The head tags that make the web build a Home Screen app (specs/own-ground OG6, v1 slice 6 NT1): one list, which
 * `components/pwa.web.ts` adds at startup and which `public/index.html` carries as served for the tags that name no
 * file. The two that name one, the manifest link and the touch icon, sit under the base path (GitHub Pages serves the
 * app at /chronicles) which Expo's template cannot follow, so only the script adds them.
 */

/** The app's own ground, `theme.bg` (components/ui.tsx): the page's first colour, the manifest's two (decision 0282). */
export const GROUND = '#f4f2ee';

export type HeadTag = { tag: 'link' | 'meta'; attrs: Record<string, string> };

/** The tags, in the order they are added; `base` is the base path ('' or '/chronicles'). */
export function pwaHeadTags(base: string): HeadTag[] {
  return [
    { tag: 'link', attrs: { rel: 'manifest', href: `${base}/manifest.webmanifest` } },
    { tag: 'link', attrs: { rel: 'apple-touch-icon', href: `${base}/icon-180.png` } },
    { tag: 'meta', attrs: { name: 'apple-mobile-web-app-capable', content: 'yes' } },
    { tag: 'meta', attrs: { name: 'mobile-web-app-capable', content: 'yes' } },
    { tag: 'meta', attrs: { name: 'apple-mobile-web-app-title', content: 'Chronicles' } },
    { tag: 'meta', attrs: { name: 'apple-mobile-web-app-status-bar-style', content: 'default' } },
    { tag: 'meta', attrs: { name: 'theme-color', content: GROUND } },
  ];
}

/** Whether a tag names no file, so a static page can hold it whatever the base path. */
export const namesNoFile = (t: HeadTag) => !('href' in t.attrs);

/** The selector a page already holding the tag answers to (so it is never added twice). */
export const selectorOf = (t: HeadTag) => (t.tag === 'link' ? `link[rel="${t.attrs.rel}"]` : `meta[name="${t.attrs.name}"]`);
