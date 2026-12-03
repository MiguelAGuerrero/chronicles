// The Home Screen app keeps its own files on the phone (specs/offline-shell, KS1-KS11, G22, decision 0283). E2E_ONLY=shell runs it.
//
// It serves two copies of the export itself, beside the harness's server: build A and build B, each run through the build step the
// deploy runs (`scripts/shell-list.js`), because the harness's own export keeps nothing (`npm run export:web` does not run the step).
// "From the phone" is proved by this server's own request log and by this server refusing every request during the offline steps,
// not only by Playwright's `setOffline`, whose reach over a service worker's own fetches is not relied on. It is Chromium; a service
// worker in the Home Screen app on an iPhone has not run it (docs/NATIVE_UNVERIFIED.md).

const fs = require('fs');
const http = require('http');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.ico': 'image/x-icon', '.ttf': 'font/ttf' };

/** A site like Pages: files as they are with a ten-minute max-age, an address with no file answered with the page and a 404, the preview's own page under preview/. */
function serve(base, state) {
  const server = http.createServer((q, r) => {
    const u = new URL(q.url, 'http://localhost');
    const pathname = decodeURIComponent(u.pathname);
    state.log.push(pathname + u.search);
    if (state.down) return q.socket.destroy();
    if (!pathname.startsWith(`${base}/`)) { r.writeHead(404); return r.end(); }
    const rel = pathname.slice(base.length + 1);
    if (/^preview(\/|$)/.test(rel)) { r.writeHead(200, { 'content-type': 'text/html' }); return r.end('<!doctype html><title>preview page</title>'); }
    let p = path.join(state.dir, rel);
    let status = 200;
    if (!rel || !fs.existsSync(p) || !fs.statSync(p).isFile()) { p = path.join(state.dir, 'index.html'); status = rel ? 404 : 200; }
    r.writeHead(status, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream', 'cache-control': 'max-age=600' });
    fs.createReadStream(p).pipe(r);
  });
  return new Promise((resolve) => server.listen(0, () => resolve(server)));
}

/** A copy of the export tagged as a build, with the step run on it as pages.yml runs it. */
function makeBuild(from, to, tag, rename, step) {
  fs.cpSync(from, to, { recursive: true });
  const js = path.join(to, '_expo/static/js/web');
  const css = path.join(to, '_expo/static/css');
  let html = fs.readFileSync(path.join(to, 'index.html'), 'utf8');
  if (rename) {
    // A new deploy: the script and the style under new names with new bytes, as Metro names them by hash.
    const [oldJs] = fs.readdirSync(js).filter((f) => /^index-[0-9a-f]{32}\.js$/.test(f));
    const [oldCss] = fs.readdirSync(css).filter((f) => /\.css$/.test(f));
    const newJs = oldJs.replace(/[0-9a-f]{32}/, 'b'.repeat(32));
    const newCss = oldCss.replace(/[0-9a-f]{32}/, 'b'.repeat(32));
    fs.writeFileSync(path.join(js, newJs), `${fs.readFileSync(path.join(js, oldJs), 'utf8')}\n//B`);
    fs.writeFileSync(path.join(css, newCss), `${fs.readFileSync(path.join(css, oldCss), 'utf8')}\n/*B*/`);
    fs.rmSync(path.join(js, oldJs));
    fs.rmSync(path.join(css, oldCss));
    html = html.split(oldJs).join(newJs).split(oldCss).join(newCss);
  }
  html = html.replace('<head>', `<head><meta name="build" content="${tag}">`);
  fs.writeFileSync(path.join(to, 'index.html'), html);
  const r = spawnSync('node', [step, to], { encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`the build step failed on build ${tag}: ${r.stderr}${r.stdout}`);
}

async function run(h) {
  const { BASE, browser, check, shot, at, freshPage, scriptsDir } = h;
  const dist = process.env.E2E_DIST ?? path.join(scriptsDir, '..', 'dist');
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'shell-journey-'));
  const A = path.join(tmp, 'A');
  const B = path.join(tmp, 'B');
  const step = path.join(scriptsDir, 'shell-list.js');
  makeBuild(dist, A, 'A', false, step);
  makeBuild(dist, B, 'B', true, step);
  const state = { dir: A, down: false, log: [] };
  const server = await serve(BASE, state);
  const origin = `http://localhost:${server.address().port}`;
  const url = `${origin}${BASE}/`;
  const since = (mark) => state.log.slice(mark);
  const asked = (mark, re) => since(mark).filter((l) => re.test(l));
  const SHELL_ASKED = /\/(index\.html|_expo\/static\/js\/web\/index-[0-9a-f]+\.js|_expo\/static\/css\/[^/]+\.css)(\?|$)|\/(\?.*)?$/;
  const memories = (pg, t = 30000) => pg.waitForSelector('[data-testid=memories]', { timeout: t });
  const build = (pg) => pg.evaluate(() => ({
    build: document.querySelector('meta[name=build]')?.content ?? null,
    script: document.querySelector('script[src*="/_expo/static/js/web/index-"]')?.getAttribute('src') ?? null,
    style: document.querySelector('link[rel=stylesheet][href*="/_expo/static/css/"]')?.getAttribute('href') ?? null,
  }));
  // What the worker has kept: each shell cache, its urls (the scope stripped) and whether its last write, the marker, is there.
  const kept = (pg) => pg.evaluate(async () => {
    const out = [];
    for (const name of (await caches.keys()).filter((k) => k.startsWith('chronicles-shell|'))) {
      const c = await caches.open(name);
      const urls = (await c.keys()).map((r) => new URL(r.url).pathname);
      out.push({ name, urls, complete: urls.some((u) => u.endsWith('/shell-complete.json')) });
    }
    return out;
  });
  const keptComplete = async (pg, n = 1, t = 40000) => {
    const end = Date.now() + t;
    while (Date.now() < end) {
      const k = await kept(pg).catch(() => []);
      if (k.filter((c) => c.complete).length >= n) return k;
      await pg.waitForTimeout(250);
    }
    return kept(pg);
  };
  const controlled = (pg) => pg.waitForFunction(() => !!navigator.serviceWorker.controller, null, { timeout: 30000 }).then(() => true, () => false);
  // Console errors an offline reload makes by design (a request that cannot be made) are not the app's.
  const quietOffline = (from) => { for (let i = h.errors.length - 1; i >= from; i--) if (/Failed to load resource|ERR_INTERNET_DISCONNECTED|ERR_CONNECTION|net::|Failed to fetch/.test(h.errors[i])) h.errors.splice(i, 1); };

  try {
    // ---- A first launch, a reload, the network gone (KS4, KS2, KS1) ----
    const { c, pg } = await freshPage('shell', { permissions: ['geolocation', 'microphone'] });
    let mark = state.log.length;
    await pg.goto(url);
    await memories(pg);
    const wasControlled = await controlled(pg);
    const first = await keptComplete(pg);
    check(asked(mark, /\/(index\.html|)$|_expo\/static\/js\/web\/index-[0-9a-f]+\.js|_expo\/static\/css\//).length >= 3 && first.length === 1 && first[0].complete,
      `KS4: a first launch loads the page, the script and the style from the network and keeps the shell for the next (${asked(mark, SHELL_ASKED).length} asked, ${first.length} kept, controlled ${wasControlled})`);

    // KS2: what was kept holds none of what must reach the network; Explore's search fetches the pack from the network and keeps none of it.
    await pg.click('[data-testid=tab-explore]');
    await pg.locator('[data-testid=atlas-search]').click({ timeout: 15000 }).catch(() => {});
    await pg.locator('[data-testid=atlas-search-field]').pressSequentially('zuric', { delay: 15, timeout: 10000 }).catch(() => {});
    await pg.waitForFunction(() => [...document.querySelectorAll('[data-testid=atlas-search-result]')].some((e) => /Zürich/.test(e.innerText)), null, { timeout: 20000 }).catch(() => {});
    await pg.keyboard.press('Escape').catch(() => {});
    const after = await kept(pg);
    const keptUrls = after.flatMap((k) => k.urls);
    const images = [...new Set(state.log.filter((l) => /\/assets\/.*\.(png|jpe?g|gif|webp|svg)(\?|$)/.test(l)).map((l) => l.split('?')[0]))];
    check(state.log.some((l) => /\/gazetteer\/places\.json/.test(l)) && keptUrls.every((u) => !/places|compute-|tiles|archive|\/sw\.js$/.test(u))
      && images.every((i) => keptUrls.includes(i)),
      `KS2: the pack came from the network and nothing of it, of the read's worker, tiles or an archive is kept; every image a launch asked for is in the list (${keptUrls.length} kept; images asked ${images.length}: ${images.filter((i) => !keptUrls.includes(i)).join(', ')})`);
    await pg.click('[data-testid=tab-chronicle]');
    await memories(pg);

    // KS1: a reload online asks the server for none of the shell; then the network goes (the server refuses, the browser is offline).
    mark = state.log.length;
    await pg.reload();
    await memories(pg);
    const reloadAsked = asked(mark, /\/(index\.html|_expo\/static\/js\/web\/index-[0-9a-f]+\.js|_expo\/static\/css\/[^/]+\.css|favicon\.ico|manifest\.webmanifest)(\?|$)/);
    check(reloadAsked.length === 0, `KS1: a reload with the line up asks the server for none of the shell (${reloadAsked.join(', ')})`);
    const errs0 = h.errors.length;
    state.down = true;
    await c.setOffline(true);
    mark = state.log.length;
    await pg.reload();
    await memories(pg, 20000).catch(() => {});
    await pg.waitForTimeout(1500);
    const offline = await pg.evaluate(() => ({ path: location.pathname, memories: !!document.querySelector('[data-testid=memories]'), bars: document.querySelectorAll('[data-testid=tab-bar-wrap]').length,
      stack: ['bar-compose', 'band-photo', 'band-voice'].map((id) => [...document.querySelectorAll(`[data-testid=${id}]`)].some((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; })) }));
    await shot(pg, 'shell-offline-390');
    check(offline.memories && offline.path === `${BASE}/` && offline.bars === 1, `KS1: with the network off a reload brings up Chronicle's Memories from the phone (${JSON.stringify(offline)})`);
    check(offline.stack.every(Boolean), `KS1: offline, Memories shows the stack's three kinds: a note, a photo and a voice note (${offline.stack})`);
    await pg.setViewportSize({ width: 320, height: 700 });
    await pg.waitForTimeout(500);
    await shot(pg, 'shell-offline-320');
    await pg.setViewportSize({ width: 390, height: 844 });

    // A note written offline is kept with its place and time, as it is with a line.
    await pg.click('[data-testid=bar-compose]').catch(() => {});
    await pg.waitForTimeout(600);
    await pg.keyboard.type('A note with no signal.', { delay: 10 });
    await pg.waitForTimeout(800);
    await pg.click('[data-testid=line-done]').catch(() => {});
    await pg.waitForTimeout(1500);
    const noted = await pg.evaluate(() => new Promise((resolve) => {
      const req = indexedDB.open('chronicles');
      req.onsuccess = () => {
        const g = req.result.transaction('moment', 'readonly').objectStore('moment').getAll();
        g.onsuccess = () => resolve(g.result.map((m) => ({ id: m.id, text: JSON.stringify(m.pieces ?? []), lat: m.lat, lon: m.lon, t: m.t })).find((m) => /A note with no signal/.test(m.text)) ?? null);
      };
    }));
    check(!!noted && Number.isFinite(noted.lat) && Number.isFinite(noted.lon) && Number.isFinite(noted.t), `KS1: a note written offline is kept with its place and time (${JSON.stringify(noted && { lat: noted.lat, lon: noted.lon, t: noted.t })})`);

    // An address that is no page opens Memories from the phone too.
    await pg.goto(`${url}wispr/return`);
    await memories(pg, 20000).catch(() => {});
    check(new URL(pg.url()).pathname === `${BASE}/` && (await pg.locator('[data-testid=memories]').count()) === 1, `KS1: offline, an address that is no page opens Memories (${pg.url()})`);

    // With a walk open, an offline reload brings up the walk screen. The line comes back first to start it.
    state.down = false;
    await c.setOffline(false);

    // KS5: a tap with no window opens the scope with ?notice=; the kept page answers it, the app reads it once, opens the note it names
    // and drops the tap from the URL, as it does with the page from the network.
    const tap = { type: 'notice-response', id: 'recall-shell', data: { captureIds: [noted?.id] }, action: null };
    mark = state.log.length;
    await pg.goto(`${url}?notice=${encodeURIComponent(JSON.stringify(tap))}`);
    const opened = await pg.waitForSelector('text=A note with no signal. >> visible=true', { timeout: 20000 }).then(() => true, () => false);
    await pg.waitForFunction(() => !location.search.includes('notice='), null, { timeout: 15000 }).catch(() => {});
    const noticeAsked = asked(mark, /\/(index\.html|)(\?.*)?$/);
    check(opened && !pg.url().includes('notice=') && noticeAsked.length === 0,
      `KS5: the kept page is answered for ?notice=, the app opens the note it names and drops the tap from the URL (${pg.url().slice(-30)}; ${noticeAsked.length} asked)`);
    await pg.click('[data-testid=viewer-close]').catch(() => {});
    await pg.goto(`${url}navigate`);
    await pg.waitForSelector('[data-testid=start]', { timeout: 30000 });
    await pg.click('[data-testid=start]');
    await pg.waitForSelector('[data-testid=walk-actions]', { timeout: 20000 });
    for (let k = 0; k < 4; k++) {
      const p = at(-0.5 + k * 0.05, -0.5);
      await c.setGeolocation({ longitude: p[0], latitude: p[1], accuracy: 6 });
      await pg.waitForTimeout(700);
    }
    state.down = true;
    await c.setOffline(true);
    await pg.reload();
    await pg.waitForSelector('[data-testid=walk-actions], [data-testid=walk-minimize]', { timeout: 20000 }).catch(() => {});
    await pg.waitForTimeout(1500);
    await shot(pg, 'shell-offline-walk-390');
    await pg.setViewportSize({ width: 320, height: 700 });
    await pg.waitForTimeout(500);
    await shot(pg, 'shell-offline-walk-320');
    await pg.setViewportSize({ width: 390, height: 844 });
    check(new URL(pg.url()).pathname === `${BASE}/walk` && (await pg.locator('[data-testid=walk-actions], [data-testid=walk-minimize]').count()) > 0,
      `KS1: with a walk open and the network off, a reload brings up the walk screen from the phone (${pg.url()})`);
    state.down = false;
    await c.setOffline(false);
    quietOffline(errs0);
    await c.close();

    // ---- A deploy: the old build runs once, the new one next, never half of two (KS3) ----
    state.dir = A;
    {
      const { c: c2, pg: p2 } = await freshPage('shell-deploy');
      await p2.goto(url);
      await memories(p2);
      await keptComplete(p2);
      const a = await build(p2);
      state.dir = B;
      // Relaunch once: the old build runs, from the phone; the new one is fetched behind it.
      const p3 = await c2.newPage();
      await p2.close();
      mark = state.log.length;
      await p3.goto(url);
      await memories(p3);
      const once = await build(p3);
      const both = await keptComplete(p3, 2, 40000);
      // Relaunch again: the new build, page, script and style together.
      const p4 = await c2.newPage();
      await p3.close();
      await p4.goto(url);
      await memories(p4);
      const twice = await build(p4);
      check(a.build === 'A' && once.build === 'A' && once.script === a.script && once.style === a.style, `KS3: the launch that finds a new build runs the old one, whole (${JSON.stringify(once)})`);
      check(both.filter((k) => k.complete).length === 2 && twice.build === 'B' && twice.script !== a.script && twice.style !== a.style && /bbbbbbbb/.test(`${twice.script}${twice.style}`),
        `KS3: the next launch runs the new build, its page, script and style together, with both builds on the phone (${both.length} kept; ${JSON.stringify(twice)})`);
      // The old build's own script is still on the phone for a page of it, though the site has only the new one.
      const oldScript = await p4.evaluate(async (src) => { const r = await caches.match(new URL(src, location.href).href); return !!r && (await r.text()).length > 1000; }, a.script);
      check(oldScript, 'KS3: the previous build\'s script is still kept until the next activation, though the site has only the new build');
      await c2.close();
    }

    // ---- The return to the front, the preview, the notice, a cleared cache, a context of its own (KS11, KS9, KS5, KS4, KS6) ----
    state.dir = A;
    {
      const { c: c3, pg: p } = await freshPage('shell-return');
      // The clock the page reads can be moved on, so the five-minute throttle is crossed without waiting for it.
      await p.addInitScript(() => { const real = Date.now.bind(Date); window.__skew = 0; Date.now = () => real() + window.__skew; });
      await p.goto(url);
      await memories(p);
      await keptComplete(p);
      state.dir = B;
      mark = state.log.length;
      const swAsked = () => asked(mark, /\/sw\.js(\?|$)/).length;
      const back = () => p.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
      await back();
      await p.waitForTimeout(1500);
      check(swAsked() === 0, `KS11: a quick return, inside the throttle, asks nothing (${swAsked()} asks)`);
      await p.evaluate(() => { window.__skew = 6 * 60_000; });
      await back();
      await p.waitForTimeout(1500);
      const one = swAsked();
      await back();
      await p.waitForTimeout(1500);
      const both = await keptComplete(p, 2, 30000);
      check(one === 1 && swAsked() === 1 && both.filter((k) => k.complete).length === 2,
        `KS11: after the throttle a return asks the app's own host for the worker once, a second return asks nothing, and the new build is fetched behind it (${one} then ${swAsked()} asks; ${both.length} kept)`);
      check((await p.locator('text=/update|new version|refresh/i').count()) === 0 && (await p.locator('[role=dialog], [role=alert]').count()) === 0, 'KS11: nothing is drawn: no word of an update, no dialog, on screen');

      // KS9: with the production worker active, the preview's address reaches the preview's own page.
      mark = state.log.length;
      await p.goto(`${url}preview/`);
      const title = await p.title();
      check(title === 'preview page' && asked(mark, /\/preview\/$/).length >= 1, `KS9: with the production worker active, preview/ reaches the preview's own page (title "${title}", ${asked(mark, /\/preview\/$/).length} asked)`);
      await p.goto(`${url}preview`);
      check((await p.title()) === 'preview page', 'KS9: preview with no slash reaches it too');

      // KS4: with the phone's copy cleared, a launch loads from the network and keeps the shell again.
      await p.evaluate(async () => { for (const k of await caches.keys()) await caches.delete(k); });
      mark = state.log.length;
      await p.goto(url);
      await memories(p);
      const again = await keptComplete(p, 1, 40000);
      check(asked(mark, /_expo\/static\/js\/web\/index-[0-9a-f]+\.js/).length >= 1 && again.some((k) => k.complete),
        `KS4: after the phone cleared its copy a launch loads from the network and keeps the shell again (${asked(mark, /index-/).length} asked, ${again.length} kept)`);
      await c3.close();
    }

    // KS6: a browser of its own, with no notification grant and a listener on every request.
    {
      state.dir = A;
      const c4 = await browser.newContext({ viewport: { width: 390, height: 844 } });
      const seen = new Set();
      c4.on('request', (r) => { const u = new URL(r.url()); if (/^(https?|wss?):$/.test(u.protocol)) seen.add(u.host); });
      await c4.route((u) => !u.host.startsWith('localhost'), (r) => r.abort());
      const p = await c4.newPage();
      await p.goto(url);
      await memories(p);
      await p.waitForTimeout(3000);
      const reg = await p.evaluate(async () => { const r = await navigator.serviceWorker.getRegistration(); return r ? { scope: r.scope } : null; });
      const perm = await p.evaluate(() => Notification.permission);
      check(!!reg && reg.scope === `${url}` && perm === 'default' && [...seen].every((x) => x === new URL(url).host || x === 'tiles.openfreemap.org'),
        `KS6: the worker is registered at launch with no notice asked and no permission raised, and every request went to the app's own host or the map's tiles it already uses (${JSON.stringify(reg)}, ${perm}, ${[...seen].join(', ')})`);
      await c4.close();
    }
  } finally {
    server.close();
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}

module.exports = {
  name: 'shell',
  covers: [
    'public/sw.js',
    'scripts/shell-list.js',
    'src/lib/notify/**',
    'src/components/pwa*.ts',
  ],
  run,
};
