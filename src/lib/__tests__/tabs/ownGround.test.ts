/// <reference types="node" />
// specs/own-ground (G21, decision 0282): an address that is no page opens Chronicle, and the page has its own ground.
// Written before the code: each is a todo until its wiring lands.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';

const ROOT = join(__dirname, '../../../..');
const read = (p: string) => readFileSync(join(ROOT, p), 'utf8');
const TODO = { todo: 'test first' };

/** The route files under src/app, as paths relative to it, with no navigator and no +not-found. */
function routeFiles(dir = join(ROOT, 'src/app'), prefix = ''): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? routeFiles(join(dir, e.name), `${prefix}${e.name}/`) : /\.tsx?$/.test(e.name) ? [`${prefix}${e.name}`] : [],
  );
}

/** A route file's address pattern: groups and `index` dropped, `[id]` a segment. */
const patternOf = (file: string) => {
  const segs = file.replace(/\.tsx?$/, '').split('/').filter((s) => !/^\(.*\)$/.test(s)).map((s) => (/^\[.*\]$/.test(s) ? '*' : s));
  if (segs[segs.length - 1] === 'index') segs.pop();
  return `/${segs.join('/')}`;
};

test('OG1: src/app/+not-found.tsx opens Chronicle at / when focused, draws nothing and has a ScreenError boundary; the layout hides its header', TODO, () => {
  const src = read('src/app/+not-found.tsx');
  assert.match(src, /useFocusEffect/);
  assert.match(src, /router\.dismissTo\('\/'\)/, 'dismissTo, as chronicle.tsx: a Redirect is a replace and stacks a second set of tabs');
  assert.match(src, /return null;/);
  assert.match(src, /export \{ ScreenError as ErrorBoundary \} from '\.\.\/components\/ScreenError'/);
  assert.match(read('src/app/_layout.tsx'), /<Stack\.Screen name="\+not-found" options=\{\{ headerShown: false \}\} \/>/);
});

test('OG2: the pages that exist are the ones there were, and +not-found is the only route added', TODO, () => {
  const files = routeFiles().filter((f) => !/(^|\/)_layout\.tsx$/.test(f)).sort();
  const known = ['(tabs)/explore.tsx', '(tabs)/index.tsx', '(tabs)/navigate.tsx', '+not-found.tsx', 'chronicle.tsx', 'day/[key].tsx', 'into.tsx', 'replay/[id].tsx', 'walk.tsx', 'your-data.tsx'];
  assert.deepEqual(files, known.sort());
});

test('OG2: every literal href and router path in src is a page (a route file answers it), so nothing the app sends lands on +not-found', TODO, () => {
  const patterns = routeFiles().filter((f) => !/(^|\/)_layout\.tsx$/.test(f) && !/^\+/.test(f)).map(patternOf);
  const walk = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? (e.name === '__tests__' ? [] : walk(join(dir, e.name))) : /\.tsx?$/.test(e.name) ? [join(dir, e.name)] : []));
  const found: string[] = [];
  for (const f of walk(join(ROOT, 'src'))) {
    const text = readFileSync(f, 'utf8');
    for (const m of text.matchAll(/(?:router\.(?:push|replace|navigate|dismissTo)\(\s*|href=\{?\s*)(['"`])(\/[^'"`?#]*)\1/g)) found.push(m[2].replace(/\$\{[^}]*\}/g, 'x'));
  }
  assert.ok(found.length > 0, 'the scan finds the app\'s own paths');
  const matches = (path: string, pat: string) => {
    const a = path.split('/'), b = pat.split('/');
    return a.length === b.length && b.every((s, i) => s === '*' || s === a[i]);
  };
  for (const p of found) assert.ok(patterns.some((pat) => matches(p.replace(/\/$/, '') || '/', pat)), `${p} is no page of the app`);
});

test('OG5: the template gives html and body the app\'s ground and color-scheme light, after the expo reset, and that ground is theme.bg and the manifest\'s', TODO, async () => {
  const html = read('public/index.html');
  const reset = html.indexOf('id="expo-reset"');
  assert.ok(reset > 0, 'the default reset style is kept');
  for (const rule of [/html,\s*body\s*\{\s*height: 100%;/, /body\s*\{\s*overflow: hidden;/, /#root\s*\{\s*display: flex;\s*height: 100%;\s*flex: 1;/]) assert.match(html, rule);
  const own = /html,\s*body\s*\{[^}]*background-color:\s*(#[0-9a-fA-F]{6})[^}]*color-scheme:\s*light/.exec(html.slice(reset + 10));
  assert.ok(own, 'html and body: a background-color and color-scheme: light, after the reset');
  assert.match(html, /<meta name="color-scheme" content="light"\s*\/?>/);
  const { GROUND } = await import('../../notify/pwaTags');
  assert.equal(own![1].toLowerCase(), GROUND);
  assert.equal(/bg: '(#[0-9a-fA-F]{6})'/.exec(read('src/components/ui.tsx'))![1].toLowerCase(), GROUND, 'theme.bg');
  const manifest = JSON.parse(read('public/manifest.webmanifest')) as { background_color: string; theme_color: string };
  assert.equal(manifest.background_color.toLowerCase(), GROUND);
  assert.equal(manifest.theme_color.toLowerCase(), GROUND);
  assert.equal(html.match(/%LANG_ISO_CODE%/g)?.length, 1);
  assert.equal(html.match(/%WEB_TITLE%/g)?.length, 1);
});

test('OG7: Pages still serves dist/index.html as 404.html, and the template is the page the export writes it from', TODO, () => {
  assert.match(read('.github/workflows/pages.yml'), /cp dist\/index\.html dist\/404\.html/);
  assert.match(read('public/index.html'), /<div id="root"><\/div>/, 'the root element the app mounts on');
});
