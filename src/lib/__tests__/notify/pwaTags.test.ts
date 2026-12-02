/// <reference types="node" />
// specs/own-ground OG6: the Home Screen app's head tags are one list, the page's and the script's.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';


const template = () => readFileSync(join(__dirname, '../../../../public/index.html'), 'utf8');

/** The meta and link tags of a page's head, as { tag, attrs }, in document order. */
function headTags(html: string) {
  const head = /<head>([\s\S]*?)<\/head>/.exec(html)![1].replace(/<!--[\s\S]*?-->/g, '');
  return [...head.matchAll(/<(meta|link)\b([^>]*?)\/?>/g)].map((m) => ({
    tag: m[1],
    attrs: Object.fromEntries([...m[2].matchAll(/([\w-]+)="([^"]*)"/g)].map((a) => [a[1], a[2]])),
  }));
}

test('OG6: the list names the manifest link and the touch icon under the base path, empty and /chronicles, and five tags that name no file', async () => {
  const { pwaHeadTags } = await import('../../notify/pwaTags');
  for (const base of ['', '/chronicles']) {
    const tags = pwaHeadTags(base);
    assert.deepEqual(tags.filter((t) => t.attrs.href).map((t) => [t.attrs.rel, t.attrs.href]), [['manifest', `${base}/manifest.webmanifest`], ['apple-touch-icon', `${base}/icon-180.png`]]);
    assert.equal(tags.filter((t) => !t.attrs.href).length, 5);
  }
});

test('OG6: the template holds exactly the list\'s tags that name no file, each with its attributes, once, one theme-color, and no other Apple or manifest tag', async () => {
  const { pwaHeadTags, namesNoFile } = await import('../../notify/pwaTags');
  const wanted = pwaHeadTags('').filter(namesNoFile);
  const page = headTags(template());
  for (const w of wanted) {
    const same = page.filter((p) => p.tag === w.tag && p.attrs.name === w.attrs.name);
    assert.equal(same.length, 1, `${w.attrs.name} once`);
    assert.deepEqual(same[0].attrs, w.attrs);
  }
  assert.equal(page.filter((p) => p.attrs.name === 'theme-color').length, 1, 'exactly one theme-color');
  const asked = new Set(pwaHeadTags('').map((t) => t.attrs.name ?? t.attrs.rel));
  const strays = page.filter((p) => /^(apple-|mobile-web-app|theme-color)/.test(p.attrs.name ?? '') && !asked.has(p.attrs.name));
  assert.deepEqual(strays, [], 'no Apple or manifest tag the script does not know');
  assert.equal(page.filter((p) => p.attrs.rel === 'manifest' || p.attrs.rel === 'apple-touch-icon').length, 0, 'the two that name a file stay with the script: a static page has no base path');
});

test('OG6: the script adds its tags from the same list the template is held to, with the build\'s base path', () => {
  const src = readFileSync(join(__dirname, '../../../components/pwa.web.ts'), 'utf8');
  assert.match(src, /import \{[^}]*pwaHeadTags[^}]*\} from '\.\.\/lib\/notify\/pwaTags'/);
  assert.match(src, /for \(const t of pwaHeadTags\(base\)\) add\(t\)/);
  assert.match(src, /const base = process\.env\.EXPO_BASE_URL \?\? ''/);
});
