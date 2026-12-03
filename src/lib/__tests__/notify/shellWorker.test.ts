/// <reference types="node" />
// specs/offline-shell (G22, decision 0283): the service worker keeps the app's own files on the phone. `public/sw.js` is run as it
// ships, in a node:vm with a fake self, caches, fetch and clients. Written before the code: each is a todo until its wiring lands.
import assert from 'node:assert/strict';
import { createHash, webcrypto } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import vm from 'node:vm';

const ROOT = join(__dirname, '../../../..');
const SW = readFileSync(join(ROOT, 'public/sw.js'), 'utf8');
const sha = (b: string) => createHash('sha256').update(b).digest('hex');
const H = (c: string) => c.repeat(32); // a Metro-style 32-hex hash

const SCOPE = 'https://x.test/chronicles/';
const PREVIEW_SCOPE = 'https://x.test/chronicles/preview/';

type Files = Record<string, string>;

/** The worker's text with the build step's marker line replaced by a list for `files` (written here, not by the step). */
function bake(files: Files): string {
  const list = Object.entries(files).sort(([a], [b]) => (a < b ? -1 : 1)).map(([url, c]) => ({ url, hash: sha(c) }));
  const version = sha(list.map((f) => `${f.url}:${f.hash}`).join('\n')).slice(0, 16);
  const script = list.find((f) => /^_expo\/static\/js\/web\/index-/.test(f.url))!.url;
  const style = list.find((f) => f.url.endsWith('.css'))!.url;
  const shell = { version, page: 'index.html', needs: ['index.html', script, style], files: list };
  const out = SW.replace(/^const SHELL = null;.*$/m, `const SHELL = ${JSON.stringify(shell)}; // @shell-list`);
  assert.notEqual(out, SW, 'public/sw.js has its marker line, `const SHELL = null; // @shell-list`');
  return out;
}

/** A build's shell files: `tag` is one hex letter (a, b, c), its name's hash and its text. */
const build = (tag: string, extra: Files = {}): Files => ({
  'index.html': `<page ${tag.toUpperCase()}>`,
  [`_expo/static/js/web/index-${H(tag)}.js`]: `script ${tag.toUpperCase()}`,
  [`_expo/static/css/maplibre-gl-${H(tag)}.css`]: `style ${tag.toUpperCase()}`,
  [`assets/font.${H('f')}.ttf`]: 'the font',
  'manifest.webmanifest': '{}',
  'icon-192.png': 'icon',
  ...extra,
});
const scriptOf = (f: Files) => Object.keys(f).find((u) => /index-/.test(u))!;
const styleOf = (f: Files) => Object.keys(f).find((u) => u.endsWith('.css'))!;

/** A phone's Cache Storage and a site that can be changed under it. */
function world(scope = SCOPE) {
  const store = new Map<string, Map<string, { status: number; body: string }>>();
  const net = { site: {} as Files, log: [] as { url: string; cache: string }[], windows: [] as any[] };
  const cacheApi = (name: string) => ({
    async put(req: any, res: Response) { store.get(name)!.set(typeof req === 'string' ? req : req.url, { status: res.status, body: await res.text() }); },
    async match(req: any) { const e = store.get(name)?.get(typeof req === 'string' ? req : req.url); return e ? new Response(e.body, { status: e.status }) : undefined; },
    async delete(req: any) { return store.get(name)!.delete(typeof req === 'string' ? req : req.url); },
    async keys() { return [...store.get(name)!.keys()].map((u) => ({ url: u })); },
  });
  const caches = {
    async keys() { return [...store.keys()]; },
    async has(n: string) { return store.has(n); },
    async open(n: string) { if (!store.has(n)) store.set(n, new Map()); return cacheApi(n); },
    async delete(n: string) { return store.delete(n); },
    async match(req: any, o?: { cacheName?: string }) {
      const names = o?.cacheName ? (store.has(o.cacheName) ? [o.cacheName] : []) : [...store.keys()];
      for (const n of names) { const r = await cacheApi(n).match(req); if (r) return r; }
      return undefined;
    },
  };
  const fetchImpl = async (input: any) => {
    const url = typeof input === 'string' ? input : input.url;
    net.log.push({ url, cache: typeof input === 'string' ? 'default' : (input.cache ?? 'default') });
    const rel = url.startsWith(scope) ? url.slice(scope.length).split('?')[0] : '';
    const body = url.startsWith(scope) ? net.site[rel] : undefined;
    // Pages answers an address with no file with its 404.html, the page, and a 404 status: an address (no extension) is that page here.
    if (body === undefined && url.startsWith(scope) && !/\.[a-z0-9]+$/.test(rel) && net.site['index.html'] !== undefined) return new Response(net.site['index.html'], { status: 404 });
    return body === undefined ? new Response('missing', { status: 404 }) : new Response(body, { status: 200 });
  };
  return { scope, store, net, caches, fetchImpl };
}
type World = ReturnType<typeof world>;

/** A worker booted from `source`, with the events its page and the browser raise. */
function boot(w: World, source: string, o: { active?: boolean } = {}) {
  const handlers: Record<string, (e: any) => void> = {};
  const seen = { skipped: 0, claimed: 0, opened: [] as string[] };
  const self = {
    registration: { scope: w.scope, active: o.active ? {} : null },
    addEventListener: (t: string, f: (e: any) => void) => { handlers[t] = f; },
    skipWaiting: () => { seen.skipped += 1; },
    clients: { claim: async () => { seen.claimed += 1; }, matchAll: async () => w.net.windows, openWindow: async (u: string) => { seen.opened.push(u); } },
  };
  vm.runInNewContext(source, { self, caches: w.caches, fetch: w.fetchImpl, crypto: webcrypto, URL, Request, Response, Date, JSON, console, Promise });
  const wait = async (fire: (e: any) => void, extra: any = {}) => {
    const ps: Promise<unknown>[] = [];
    fire({ waitUntil: (p: Promise<unknown>) => ps.push(p), ...extra });
    await Promise.all(ps);
  };
  return {
    seen,
    install: () => wait((e) => handlers.install(e)),
    activate: () => wait((e) => handlers.activate(e)),
    /** A GET (a navigation by default) raised as the browser would: was it answered, with what, and what ran behind it. */
    async get(url: string, o: { mode?: string; method?: string } = {}) {
      let answer = null as Promise<Response> | null;
      const background: Promise<unknown>[] = [];
      handlers.fetch({ request: { url, method: o.method ?? 'GET', mode: o.mode ?? 'navigate', cache: 'default' }, respondWith: (p: Promise<Response>) => { answer = p; }, waitUntil: (p: Promise<unknown>) => background.push(p) });
      const res = answer ? await answer : null;
      await Promise.all(background.map((p) => p.catch(() => {})));
      return { handled: !!answer, body: res ? await res.text() : null };
    },
    click: (n: any, action = '') => wait((e) => handlers.notificationclick(e), { notification: { close() {}, ...n }, action }),
  };
}

const NAME = (v: string, scope = SCOPE) => `chronicles-shell|${scope}|${v}`;
const keyList = (w: World) => [...w.store.keys()].sort();
const urlOf = (rel: string) => SCOPE + rel;

/** Puts a build's files in a cache the way a finished keep would (marker last), or without the marker. */
async function seed(w: World, source: string, files: Files, o: { marker?: boolean; skip?: string; at?: number } = {}) {
  const shell = JSON.parse(/const SHELL = (\{.*\});/.exec(source)![1]);
  const c = await w.caches.open(NAME(shell.version));
  for (const [rel, body] of Object.entries(files)) if (rel !== o.skip) await c.put(urlOf(rel), new Response(body));
  if (o.marker !== false) await c.put(urlOf('shell-complete.json'), new Response(JSON.stringify({ version: shell.version, at: o.at ?? 1, files: Object.fromEntries(shell.files.map((f: any) => [f.url, f.hash])) })));
  return shell.version as string;
}

test('KS7: public/sw.js has the one marker line the build step replaces, and unbuilt it keeps nothing', () => {
  assert.equal((SW.match(/^const SHELL = null; \/\/ @shell-list$/gm) ?? []).length, 1);
});

test('KS10: a worker the step did not list keeps nothing, answers nothing and clears this scope\'s kept files, and only this scope\'s', async () => {
  const w = world();
  await w.caches.open(NAME('old'));
  await w.caches.open(NAME('older'));
  await w.caches.open(NAME('p1', PREVIEW_SCOPE));
  await w.caches.open('something-else');
  const a = boot(w, SW);
  await a.install();
  assert.equal(a.seen.skipped, 1);
  assert.equal(w.net.log.length, 0, 'nothing is fetched');
  await a.activate();
  assert.deepEqual(keyList(w), [NAME('p1', PREVIEW_SCOPE), 'something-else'].sort());
  assert.equal(a.seen.claimed, 1);
  assert.equal((await a.get(urlOf('walk'))).handled, false);
  assert.equal((await a.get(urlOf('_expo/static/js/web/index-x.js'), { mode: 'cors' })).handled, false);
});

test('KS2: a built worker answers the page and the files it keeps from the phone, and nothing else', async () => {
  const w = world();
  const A = build('a');
  w.net.site = { ...A, 'gazetteer/places.json': 'pack', [`_expo/static/js/web/compute-${H('c')}.js`]: 'read worker' };
  const a = boot(w, bake(A));
  await a.install();
  await a.activate();
  w.net.log.length = 0;
  assert.deepEqual(await a.get(urlOf('replay/abc')), { handled: true, body: '<page A>' }, 'an address Pages would answer with 404.html is the kept page');
  assert.deepEqual(await a.get(SCOPE), { handled: true, body: '<page A>' });
  assert.deepEqual(await a.get(urlOf(scriptOf(A)), { mode: 'no-cors' }), { handled: true, body: 'script A' });
  assert.deepEqual(await a.get(urlOf('manifest.webmanifest') + '?v=2', { mode: 'cors' }), { handled: true, body: '{}' }, 'the query is ignored');
  assert.equal(w.net.log.length, 0, 'none of those reached the network');
  for (const [u, mode] of [
    [urlOf('gazetteer/places.json'), 'cors'], [urlOf(`_expo/static/js/web/compute-${H('c')}.js`), 'same-origin'],
    ['https://tiles.test/14/1/2.pbf', 'cors'], ['data:text/plain,hi', 'cors'], [urlOf('places/archive.bin'), 'cors'],
  ]) assert.equal((await a.get(u, { mode })).handled, false, `${u} is left to the network`);
  assert.equal((await a.get(urlOf(scriptOf(A)), { mode: 'cors', method: 'POST' })).handled, false, 'a POST is left to the network');
  const kept = [...w.store.get(NAME(JSON.parse(/const SHELL = (\{.*\});/.exec(bake(A))![1]).version))!.keys()];
  assert.ok(kept.every((u) => !/places|compute|tiles|archive/.test(u)), `the cache holds none of them (${kept.join(', ')})`);
});

test('KS3: a deploy is fetched by hash and with the network, the old build keeps serving until the new one is whole, and its copy outlives the activation', async () => {
  const w = world();
  const A = build('a', { [`assets/only-a.${H('1')}.png`]: 'a-only image' });
  const B = build('b');
  w.net.site = A;
  const a = boot(w, bake(A));
  await a.install();
  await a.activate();
  assert.ok(w.net.log.length >= Object.keys(A).length && w.net.log.every((l) => l.cache === 'reload'), 'a keep never reads the browser\'s own cache');

  w.net.site = B;
  w.net.log.length = 0;
  const b = boot(w, bake(B));
  await b.install();
  assert.deepEqual(w.net.log.map((l) => l.url.slice(SCOPE.length)).sort(), ['_expo/static/css/maplibre-gl-' + H('b') + '.css', 'index.html', '_expo/static/js/web/index-' + H('b') + '.js'].sort(),
    'only the files whose bytes changed are fetched; the font, the manifest and the icon are taken from the previous build\'s copy');
  assert.equal(b.seen.skipped, 1);
  assert.equal(keyList(w).length, 2);
  assert.equal((await a.get(urlOf('replay/1'))).body, '<page A>', 'the page already open keeps its own build until B is active');

  await b.activate();
  assert.equal(keyList(w).length, 2, 'A\'s copy stays until the next activation');
  assert.deepEqual(await b.get(urlOf('walk')), { handled: true, body: '<page B>' });
  assert.equal((await b.get(urlOf(scriptOf(B)), { mode: 'no-cors' })).body, 'script B');
  assert.equal((await b.get(urlOf(styleOf(B)), { mode: 'no-cors' })).body, 'style B', 'the page, the script and the style are B\'s, all');
  w.net.log.length = 0;
  assert.equal((await b.get(urlOf(scriptOf(A)), { mode: 'no-cors' })).body, 'script A', 'an A page asking for its own script after B is active is served from A\'s copy');
  assert.equal((await b.get(urlOf(styleOf(A)), { mode: 'no-cors' })).body, 'style A');
  assert.equal((await b.get(urlOf(`assets/only-a.${H('1')}.png`), { mode: 'cors' })).body, 'a-only image', 'a file B no longer lists is served too');
  assert.equal(w.net.log.length, 0);

  const C = build('c');
  w.net.site = C;
  const c = boot(w, bake(C));
  await c.install();
  await c.activate();
  assert.equal(keyList(w).length, 2, 'the next activation clears A: B and C remain');
  assert.ok(!keyList(w).includes(NAME(JSON.parse(/const SHELL = (\{.*\});/.exec(bake(A))![1]).version)));
});

test('KS3: a file that arrives other than the build listed fails that install whole and leaves the old build in use', async () => {
  const w = world();
  const A = build('a');
  const B = build('b');
  w.net.site = A;
  const a = boot(w, bake(A));
  await a.install();
  await a.activate();
  const before = keyList(w);
  w.net.site = { ...B, [scriptOf(B)]: 'script B, another deploy landed' };
  const b = boot(w, bake(B), { active: true });
  await assert.rejects(b.install(), /./);
  assert.deepEqual(keyList(w), before, 'nothing of B stays');
  assert.equal(b.seen.skipped, 0, 'the worker does not take over');
  assert.equal((await a.get(urlOf('walk'))).body, '<page A>');
  w.net.site = { ...B, 'index.html': undefined as any };
  const b2 = boot(w, bake(B), { active: true });
  await assert.rejects(b2.install(), /./, 'a 404 is no file');
  w.net.site = B;
  const b3 = boot(w, bake(B));
  await b3.install();
  assert.equal(keyList(w).length, 2, 'the next try keeps it whole');
});

test('KS4: a launch with nothing kept loads from the network and keeps the shell for the next, each file checked', async () => {
  const w = world();
  const A = build('a');
  w.net.site = A;
  const a = boot(w, bake(A));
  const first = await a.get(urlOf('walk'));
  assert.deepEqual(first, { handled: true, body: '<page A>' }, 'the page comes from the network');
  assert.ok(w.net.log.some((l) => l.url === urlOf('walk')), 'the navigation went to the network');
  assert.equal(keyList(w).length, 1, 'and the shell was kept behind it');
  w.net.log.length = 0;
  assert.equal((await a.get(urlOf('walk'))).body, '<page A>');
  assert.equal(w.net.log.length, 0, 'the next one is from the phone');
});

test('KS4: a cache with no marker, one missing its script or its style, or a keep that sees another build is no cache: the network answers and nothing half-kept is served', async () => {
  for (const damage of ['marker', 'script', 'style'] as const) {
    const w = world();
    const A = build('a');
    w.net.site = A;
    const src = bake(A);
    await seed(w, src, A, damage === 'marker' ? { marker: false } : { skip: damage === 'script' ? scriptOf(A) : styleOf(A) });
    const a = boot(w, src);
    w.net.log.length = 0;
    assert.equal((await a.get(urlOf('walk'))).body, '<page A>');
    assert.ok(w.net.log.some((l) => l.url === urlOf('walk')), `${damage}: the network answered`);
    assert.ok(await w.caches.match(urlOf('shell-complete.json')), `${damage}: and the shell is kept whole behind it`);
  }
  const w = world();
  const A = build('a');
  w.net.site = { ...A, [scriptOf(A)]: 'script of another deploy' };
  const a = boot(w, bake(A));
  assert.equal((await a.get(urlOf('walk'))).body, '<page A>', 'the network still answers');
  assert.deepEqual(keyList(w), [], 'a keep that sees other bytes puts nothing in the cache');
});

test('KS5: a tap with no window opens the scope with the tap in ?notice=, and with a window focuses it and posts the message', async () => {
  const w = world();
  const a = boot(w, SW);
  await a.click({ tag: 'recall-1', data: { captureIds: ['m1'] } });
  const url = new URL(a.seen.opened[0]);
  assert.equal(url.origin + url.pathname, SCOPE.replace(/\/$/, '/'));
  assert.deepEqual(JSON.parse(url.searchParams.get('notice')!), { type: 'notice-response', id: 'recall-1', data: { captureIds: ['m1'] }, action: null });
  const posted: any[] = [];
  let focused = 0;
  w.net.windows = [{ url: `${SCOPE}walk`, postMessage: (m: any) => posted.push(m), focus: async () => { focused += 1; } }];
  await a.click({ tag: 'recall-2', data: {} }, 'stop');
  assert.equal(focused, 1);
  assert.deepEqual(JSON.parse(JSON.stringify(posted)), [{ type: 'notice-response', id: 'recall-2', data: {}, action: 'stop' }]);
  assert.equal(a.seen.opened.length, 1);
});

test('KS9: the production worker leaves `preview` and everything under it to the network and touches only its own scope\'s files', async () => {
  const w = world();
  const A = build('a');
  w.net.site = A;
  const a = boot(w, bake(A));
  await a.install();
  await a.activate();
  for (const p of ['preview', 'preview/', 'preview/walk', 'preview/replay/1']) assert.equal((await a.get(urlOf(p))).handled, false, `${p} is the preview's own`);
  for (const p of ['previews', 'replay/1', 'walk']) assert.equal((await a.get(urlOf(p))).handled, true, `${p} is the app's`);

  const w2 = world();
  w2.net.site = A;
  await w2.caches.open(NAME('p1', PREVIEW_SCOPE));
  await w2.caches.open(NAME('p0', PREVIEW_SCOPE));
  const prod = boot(w2, bake(A));
  await prod.install();
  await prod.activate();
  assert.ok(keyList(w2).includes(NAME('p1', PREVIEW_SCOPE)) && keyList(w2).includes(NAME('p0', PREVIEW_SCOPE)), 'the preview\'s caches are not the production worker\'s to delete');
  const previewWorld = { ...w2, scope: PREVIEW_SCOPE };
  const pre = boot(previewWorld as World, SW);
  await pre.activate();
  assert.ok(keyList(w2).some((k) => k.startsWith(`chronicles-shell|${SCOPE}|`)), 'and the production worker\'s are not the preview\'s');
  assert.ok(!keyList(w2).includes(NAME('p1', PREVIEW_SCOPE)), 'an unbuilt preview worker clears its own scope\'s');
});

const TODO = { todo: 'test first' };
const versionOf = (src: string): string => JSON.parse(/const SHELL = (\{.*\});/.exec(src)![1]).version;

test('offline-shell audit 1: a reinstall of the same list (a deploy that changes only sw.js) leaves the live cache in place and fetches nothing', TODO, async () => {
  const w = world();
  const A = build('a');
  w.net.site = A;
  const a = boot(w, bake(A));
  await a.install();
  await a.activate();
  const deleted: string[] = [];
  const del = w.caches.delete;
  w.caches.delete = async (n: string) => { deleted.push(n); return del(n); };
  w.net.log.length = 0;
  const again = boot(w, `${bake(A)}\n// a later worker, the same list`, { active: true });
  await again.install();
  assert.deepEqual(deleted, [], 'the live cache is never deleted');
  assert.equal(w.net.log.length, 0, 'and nothing is fetched');
  assert.equal(again.seen.skipped, 1);
  assert.equal((await again.get(urlOf('walk'))).body, '<page A>', 'the page is answered from the phone throughout');
});

test('offline-shell audit 2: a first install that cannot keep still installs, so the page\'s `ready` resolves; an update whose keep fails still fails whole', TODO, async () => {
  const w = world();
  const A = build('a');
  w.net.site = { ...A, [scriptOf(A)]: 'script of another deploy' };
  const first = boot(w, bake(A));
  await first.install();
  assert.equal(first.seen.skipped, 1, 'the first worker takes over with nothing kept');
  assert.deepEqual(keyList(w), [], 'nothing half-kept stays');
  await first.activate();
  assert.equal((await first.get(urlOf('walk'))).body, '<page A>', 'the network answers');
  w.net.site = A;
  const next = boot(w, bake(A), { active: true });
  await next.install();
  assert.equal(next.seen.skipped, 1);
  const B = build('b');
  w.net.site = { ...B, [scriptOf(B)]: 'script of another deploy' };
  const upd = boot(w, bake(B), { active: true });
  await assert.rejects(upd.install(), /./, 'with an older build active a failed keep fails the install');
  assert.equal(upd.seen.skipped, 0);
});

test('offline-shell audit 3b: a marker is later than the previous build\'s even when the clock went back, so the previous build is the one kept', async () => {
  const w = world();
  const A = build('a');
  const B = build('b');
  const C = build('c');
  w.net.site = A;
  const srcA = bake(A);
  await seed(w, srcA, A, { at: Date.now() + 1e12 }); // a build kept by a phone whose clock was ahead
  w.net.site = B;
  const b = boot(w, bake(B), { active: true });
  await b.install();
  await b.activate();
  const markerOf = async (src: string) => JSON.parse(await (await w.caches.match(urlOf('shell-complete.json'), { cacheName: NAME(versionOf(src)) }))!.text()).at as number;
  const atA = await markerOf(srcA);
  assert.equal(await markerOf(bake(B)), atA + 1, 'B is made later than A');
  w.net.site = C;
  const c = boot(w, bake(C), { active: true });
  await c.install();
  await c.activate();
  assert.ok(!keyList(w).includes(NAME(versionOf(srcA))), 'A, the oldest, is the one cleared; B stays as the previous build');
  assert.ok(keyList(w).includes(NAME(versionOf(bake(B)))));
});

test('offline-shell audit 7: a navigation to the pack, the worker, 404.html or a kept file reaches the network, and only an address is the page', TODO, async () => {
  const w = world();
  const A = build('a');
  w.net.site = { ...A, 'gazetteer/places.json': 'pack', 'sw.js': 'the worker', '404.html': 'not found' };
  const a = boot(w, bake(A));
  await a.install();
  await a.activate();
  w.net.log.length = 0;
  for (const rel of ['gazetteer/places.json', 'sw.js', '404.html', 'manifest.webmanifest', `_expo/static/js/web/compute-${H('c')}.js`]) {
    assert.equal((await a.get(urlOf(rel))).handled, false, `${rel} is the network's`);
  }
  assert.deepEqual(await a.get(urlOf('index.html')), { handled: true, body: '<page A>' }, 'the page itself is the page');
  assert.equal((await a.get(urlOf('replay/1'))).handled, true);
});
