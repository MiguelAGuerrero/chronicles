/// <reference types="node" />
/* eslint-disable @typescript-eslint/no-require-imports */
// specs/offline-shell (G22, decision 0283): the build step that lists the shell from dist/, pages.yml's step, and the words that
// say what the worker now keeps. Written before the code: each is a todo until its wiring lands.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';

const ROOT = join(__dirname, '../../../..');
const TODO = { todo: 'test first' };
const read = (p: string) => readFileSync(join(ROOT, p), 'utf8');
const step = () => require(join(ROOT, 'scripts/shell-list.js')) as {
  build: (dist: string, o?: { beforeVerify?: () => void }) => { ok: boolean; problems: string[]; list: { version: string; page: string; needs: string[]; files: { url: string; hash: string }[] } | null };
  denied: (rel: string) => boolean;
  CEILING: number;
};
const sha = (b: string | Buffer) => createHash('sha256').update(b).digest('hex');
const H = (c: string) => c.repeat(32);

/** A dist/ as the export writes it, for a build served at `base` ('' or '/chronicles'), with what a launch asks for and what it never does. */
function dist(base: string, o: { tag?: string; noMarker?: boolean; second?: boolean; extraRef?: string; noScript?: boolean } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'shell-list-'));
  const put = (rel: string, body: string | Buffer) => { mkdirSync(dirname(join(dir, rel)), { recursive: true }); writeFileSync(join(dir, rel), body); };
  const t = o.tag ?? 'a';
  const script = `_expo/static/js/web/index-${H(t)}.js`;
  const css = `_expo/static/css/maplibre-gl-${H(t)}.css`;
  put('index.html', `<!doctype html><html><head><title>Chronicles</title><link rel="icon" href="${base}/favicon.ico"/><link rel="preload" href="${base}/${css}" as="style"><link rel="stylesheet" href="${base}/${css}"></head><body><div id="root"></div>${o.noScript ? '' : `<script src="${base}/${script}" defer></script>`}${o.extraRef ? `<script src="${base}/${o.extraRef}"></script>` : ''}</body></html>`);
  put('404.html', 'the page again');
  put('favicon.ico', 'ico');
  put(css, `css ${t}`);
  if (!o.noScript) put(script, `script ${t}`);
  if (o.second) put(`_expo/static/js/web/index-${H('9')}.js`, 'a second entry script');
  put(`_expo/static/js/web/compute-${H('c')}.js`, 'the read worker');
  put(`assets/node_modules/@expo/vector-icons/Fonts/Ionicons.${H('f')}.ttf`, 'font');
  put(`assets/node_modules/expo-router/assets/unmatched.${H('e')}.png`, 'an image no launch asks for');
  put('manifest.webmanifest', '{}');
  for (const n of ['180', '192', '512']) put(`icon-${n}.png`, `icon ${n}`);
  put('maplibre-gl-worker.mjs', 'map worker');
  put('gazetteer/places.json', 'the pack');
  put('tiles/14/1/2.pbf', 'a tile');
  put('places/archive.bin', 'an archive');
  put('metadata.json', '{}');
  put('sw.js', o.noMarker ? '// a worker with no marker\n' : readFileSync(join(ROOT, 'public/sw.js'), 'utf8'));
  return { dir, put, script, css, done: () => rmSync(dir, { recursive: true, force: true }) };
}
const urls = (l: { files: { url: string }[] } | null) => (l?.files ?? []).map((f) => f.url).sort();

test('KS2: the list holds the page, its script and style, the font, the icons, the manifest and the map\'s worker, relative to the scope, at / and under /chronicles', TODO, () => {
  for (const base of ['', '/chronicles']) {
    const d = dist(base);
    const { ok, list, problems } = step().build(d.dir);
    assert.ok(ok, problems.join('; '));
    assert.deepEqual(urls(list), [
      d.css, 'favicon.ico', `assets/node_modules/@expo/vector-icons/Fonts/Ionicons.${H('f')}.ttf`, 'icon-180.png', 'icon-192.png', 'icon-512.png', 'index.html', d.script, 'manifest.webmanifest', 'maplibre-gl-worker.mjs',
    ].sort(), `base "${base}"`);
    assert.equal(list!.page, 'index.html');
    assert.deepEqual(list!.needs, ['index.html', d.script, d.css].sort((a, b) => (a === 'index.html' ? -1 : b === 'index.html' ? 1 : a < b ? 1 : -1)).sort((a, b) => list!.needs.indexOf(a) - list!.needs.indexOf(b)));
    d.done();
  }
});

test('KS2: the pack, the read\'s worker, tiles, archives, the worker itself, 404.html, metadata and an image no launch asks for are never listed', TODO, () => {
  const d = dist('/chronicles');
  const { list } = step().build(d.dir);
  for (const u of urls(list)) assert.ok(!/gazetteer|places|compute-|tiles|archive|^sw\.js|404|metadata|unmatched/.test(u), `${u} is not the shell`);
  for (const r of ['gazetteer/places.json', 'places.json', '_expo/static/js/web/compute-x.js', 'sw.js', '404.html', 'metadata.json']) assert.equal(step().denied(r), true, `${r} is denied outright`);
  for (const r of ['index.html', 'icon-192.png']) assert.equal(step().denied(r), false);
  d.done();
});

test('KS2: each file is listed with the SHA-256 of its bytes, and the version changes with any of them', TODO, () => {
  const a = dist('', { tag: 'a' });
  const b = dist('', { tag: 'b' });
  const la = step().build(a.dir).list!;
  const lb = step().build(b.dir).list!;
  assert.equal(la.files.find((f) => f.url === 'manifest.webmanifest')!.hash, sha('{}'));
  assert.equal(la.files.find((f) => f.url === a.script)!.hash, sha('script a'));
  assert.notEqual(la.version, lb.version);
  a.put('icon-192.png', 'a new icon');
  const lc = step().build(a.dir).list!;
  assert.notEqual(lc.version, la.version, 'one changed file changes the version, so the worker\'s bytes change and the browser updates');
  a.done();
  b.done();
});

test('KS2: a list over the size ceiling fails the step', TODO, () => {
  const d = dist('');
  d.put('assets/big.ttf', Buffer.alloc(step().CEILING + 1));
  const { ok, problems } = step().build(d.dir);
  assert.equal(ok, false);
  assert.match(problems.join('\n'), /ceiling|too big|over/i);
  d.done();
});

test('KS7: the step writes the list into dist/sw.js and touches nothing else in dist/', TODO, () => {
  const d = dist('/chronicles');
  const before = readFileSync(join(d.dir, 'index.html'), 'utf8');
  const { list } = step().build(d.dir);
  const sw = readFileSync(join(d.dir, 'sw.js'), 'utf8');
  const m = /^const SHELL = (\{.*\}); \/\/ @shell-list$/m.exec(sw);
  assert.ok(m, 'the marker line now holds the list');
  assert.deepEqual(JSON.parse(m![1]), list);
  assert.equal((sw.match(/@shell-list/g) ?? []).length, 1);
  assert.equal(readFileSync(join(d.dir, 'index.html'), 'utf8'), before);
  d.done();
});

test('KS7: the step fails when the marker is missing, when there is no entry script or two, when the page names a file the list leaves out, and when a listed file is gone', TODO, () => {
  const cases: [string, ReturnType<typeof dist>, RegExp, (() => void)?][] = [
    ['no marker', dist('', { noMarker: true }), /marker/],
    ['no entry script', dist('', { noScript: true }), /entry script/],
    ['two entry scripts', dist('', { second: true }), /entry script/],
    ['a file the page names that is not listed', dist('', { extraRef: 'extra-file.js' }), /names|lists|not in the list/],
  ];
  for (const [what, d, re] of cases) {
    if (what.startsWith('a file')) d.put('extra-file.js', 'x');
    const r = step().build(d.dir);
    assert.equal(r.ok, false, what);
    assert.match(r.problems.join('\n'), re, what);
    d.done();
  }
  const d = dist('');
  const r = step().build(d.dir, { beforeVerify: () => rmSync(join(d.dir, 'icon-192.png')) });
  assert.equal(r.ok, false, 'a listed file gone after the write');
  assert.match(r.problems.join('\n'), /icon-192\.png/);
  d.done();
});

test('KS7: node scripts/shell-list.js <dist> exits 0 on a good build and 1, saying why, on a bad one', TODO, () => {
  const good = dist('/chronicles');
  const ok = spawnSync('node', [join(ROOT, 'scripts/shell-list.js'), good.dir], { encoding: 'utf8' });
  assert.equal(ok.status, 0, ok.stderr);
  const bad = dist('', { noMarker: true });
  const no = spawnSync('node', [join(ROOT, 'scripts/shell-list.js'), bad.dir], { encoding: 'utf8' });
  assert.equal(no.status, 1);
  assert.match(no.stderr, /marker/);
  good.done();
  bad.done();
});

test('KS7: pages.yml runs the step after the export and the one-bundle check, before 404.html is copied and the site uploaded', TODO, () => {
  const y = read('.github/workflows/pages.yml');
  const at = (s: string, from = 0) => { const i = y.indexOf(s, from); assert.ok(i >= 0, `pages.yml has ${s}`); return i; };
  const exp = at('npx expo export --platform web');
  const bundle = at('The web export is one bundle');
  const shell = at('node scripts/shell-list.js dist', bundle);
  const copy = at('cp dist/index.html dist/404.html', bundle);
  const upload = at('actions/upload-pages-artifact', bundle);
  assert.ok(exp < bundle && bundle < shell && shell < copy && copy < upload, 'in that order');
  assert.match(y, /CHRONICLES_BASE_URL: \/chronicles/);
});

test('KS6: the worker is registered when the notices module loads, which the layout reaches at launch, not only when a notice is asked for', TODO, () => {
  assert.match(read('src/lib/notify/transport.web.ts'), /^registration\(\);$/m);
  assert.match(read('src/lib/transcript/index.ts'), /ports/, 'the layout\'s first import reaches the ports, and through them the transport');
});

test('KS8: sw.js\'s header and the docs say what the worker keeps, and no longer that it keeps nothing', TODO, () => {
  const sw = read('public/sw.js');
  assert.doesNotMatch(sw.split('\n').slice(0, 12).join('\n'), /no caching/i);
  assert.match(sw.split('\n').slice(0, 12).join('\n'), /shell/i);
  const arch = read('docs/ARCHITECTURE.md');
  assert.doesNotMatch(arch, /public\/sw\.js` caches nothing/);
  assert.match(arch, /shell/);
  assert.match(arch, /compute-\*\.js[^.]*(main thread|0160)/s, 'the read worker\'s mismatch after a deploy is said');
  assert.match(read('.claude/rules/notifications.md'), /shell/i);
  assert.match(read('.claude/rules/react-native-web.md'), /service worker[^.]*shell|shell[^.]*service worker/i);
});
