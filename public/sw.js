// Chronicles' service worker (v1 slice 6, NT2, NT8; offline-shell, KS1-KS11, G22, decision 0283). It does two jobs, both on the device:
// it keeps the app's own files (the page, its script and style, the manifest, the icons, the fonts, the map worker) so a launch or a
// reload with no signal brings the app up from the phone, and it shows the app's local notifications and hands a tap back to the app.
// Nothing else is kept or answered: no tile, no places pack, no `compute-*.js`, no request to another host (KS2). The message and the
// URL a tap opens match src/lib/notify/webNotice.ts.
//
// `scripts/shell-list.js` runs at the deploy and replaces the one line below with the build's list and its version. Unbuilt (this
// file as it is in the repo, `npm run web`, the harness's own export) the worker keeps nothing and answers nothing (KS10).
const SHELL = null; // @shell-list

const MARKER = 'shell-complete.json';
const METRO = /[-.][0-9a-f]{32}\.[a-z0-9]+$/; // a name Metro made from the bytes: the same name is always the same file
const DENIED = /^gazetteer\/|(^|\/)compute-|^sw\.js$|^404\.html$/; // the pack, the read's worker: the network's, as they are today
const FAIL_PAUSE_MS = 60_000;

const scope = self.registration.scope;
const PREFIX = `chronicles-shell|${scope}|`; // the `|` keeps `/chronicles/` apart from `/chronicles/preview/`, one origin and one `caches`
const NAME = SHELL ? PREFIX + SHELL.version : null;

let keeping = null;
let failedAt = -Infinity;

const hex = async (buf) => {
  const d = new Uint8Array(await crypto.subtle.digest('SHA-256', buf));
  return Array.from(d, (b) => b.toString(16).padStart(2, '0')).join('');
};

/** This scope's finished caches (a marker, written last) other than `skip`, newest first, each with its marker. */
async function finished(skip) {
  const out = [];
  for (const name of await caches.keys()) {
    if (!name.startsWith(PREFIX) || name === skip) continue;
    const cache = await caches.open(name);
    const m = await cache.match(scope + MARKER);
    if (!m) continue;
    try {
      out.push({ name, cache, marker: await m.json() });
    } catch {
      // a marker that is not a marker is no cache
    }
  }
  return out.sort((a, b) => b.marker.at - a.marker.at);
}

/** Keeps the build's files: the previous build's copy where the bytes are the same, the network (never the browser's cache) otherwise; each file checked against the list; the marker last. Any failure keeps nothing. */
function keep() {
  if (!SHELL) return Promise.resolve();
  if (!keeping) {
    keeping = (async () => {
      await caches.delete(NAME);
      const others = await finished(NAME);
      const prev = others[0] || null;
      const cache = await caches.open(NAME);
      try {
        const files = {};
        for (const f of SHELL.files) {
          const url = scope + f.url;
          let buf = null;
          let headers = null;
          if (prev && prev.marker.files && prev.marker.files[f.url] === f.hash) {
            const old = await prev.cache.match(url);
            if (old) {
              const b = await old.arrayBuffer();
              if ((await hex(b)) === f.hash) {
                buf = b;
                headers = old.headers;
              }
            }
          }
          if (!buf) {
            const res = await fetch(new Request(url, { cache: 'reload' }));
            if (!res.ok || res.redirected) throw new Error(`${f.url}: ${res.status}${res.redirected ? ' redirected' : ''}`);
            const b = await res.arrayBuffer();
            if ((await hex(b)) !== f.hash) throw new Error(`${f.url}: not the bytes the build listed`);
            buf = b;
            headers = res.headers;
          }
          await cache.put(url, new Response(buf, { status: 200, headers }));
          files[f.url] = f.hash;
        }
        // The time is made to rise, so "newest" is never a tie.
        const at = Math.max(Date.now(), prev ? prev.marker.at + 1 : 0);
        await cache.put(scope + MARKER, new Response(JSON.stringify({ version: SHELL.version, at, files })));
      } catch (e) {
        await caches.delete(NAME);
        throw e;
      }
    })().then(
      () => { keeping = null; },
      (e) => { keeping = null; failedAt = Date.now(); throw e; },
    );
  }
  return keeping;
}

/** The current build's cache when it is whole: its marker and the page, the script and the style all there. */
async function whole() {
  if (!SHELL || !(await caches.has(NAME))) return null;
  const cache = await caches.open(NAME);
  const m = await cache.match(scope + MARKER);
  if (!m) return null;
  try {
    if ((await m.json()).version !== SHELL.version) return null;
  } catch {
    return null;
  }
  for (const need of SHELL.needs) if (!(await cache.match(scope + need))) return null;
  return cache;
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      try {
        // The same list kept already (a deploy that changed only this file) is left as it is: the live cache is never deleted to be rebuilt.
        if (!(await whole())) await keep();
      } catch (e) {
        // An update whose keep fails fails whole and leaves the older build in use. A first install does not: it installs with nothing
        // kept, so the page's `ready` resolves and the notices work, and the first launch's miss path keeps the shell later.
        if (self.registration.active) throw e;
      }
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      // This scope's caches only, and the current build's and the previous build's stay: a page of the old build still open asks for its own files.
      const previous = NAME ? (await finished(NAME))[0] : null;
      for (const name of await caches.keys()) {
        if (name.startsWith(PREFIX) && name !== NAME && !(previous && name === previous.name)) await caches.delete(name);
      }
      await self.clients.claim();
    })(),
  );
});

self.addEventListener('fetch', (event) => {
  if (!SHELL) return;
  const req = event.request;
  if (req.method !== 'GET' || !req.url.startsWith(scope)) return;
  const rel = req.url.slice(scope.length).split(/[?#]/)[0];
  if (req.mode === 'navigate') {
    // The preview is its own scope under this one: its pages are the network's. So is any address that names a file: the pack, the
    // worker, 404.html, the manifest. Only an address with no file is the page (KS2, KS9).
    if (/^preview(\/|$)/.test(rel) || DENIED.test(rel)) return;
    if (rel !== 'index.html' && SHELL.files.some((f) => f.url === rel)) return;
    event.respondWith(
      (async () => {
        const cache = await whole();
        if (cache) return (await cache.match(scope + SHELL.page)) || fetch(req);
        // Nothing whole is kept: this launch is the network's, and the shell is kept behind it for the next.
        if (Date.now() - failedAt > FAIL_PAUSE_MS) event.waitUntil(keep().catch(() => {}));
        return fetch(req);
      })(),
    );
    return;
  }
  if (DENIED.test(rel)) return;
  if (!SHELL.files.some((f) => f.url === rel) && !METRO.test(rel)) return;
  event.respondWith(
    (async () => {
      // This build's copy first, then the previous build's: an old page still open asks for its own script after the new build is active.
      if (await caches.has(NAME)) {
        const hit = await (await caches.open(NAME)).match(scope + rel);
        if (hit) return hit;
      }
      const prev = (await finished(NAME))[0];
      const old = prev && (await prev.cache.match(scope + rel));
      return old || fetch(req);
    })(),
  );
});

self.addEventListener('notificationclick', (event) => {
  const n = event.notification;
  n.close();
  const msg = { type: 'notice-response', id: n.tag, data: n.data || {}, action: event.action || null };
  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      const open = windows.find((c) => c.url.startsWith(scope));
      if (open) {
        open.postMessage(msg);
        return open.focus();
      }
      // No window: open one carrying the tap, which the app reads once on load.
      const url = new URL(scope);
      url.searchParams.set('notice', JSON.stringify(msg));
      return self.clients.openWindow(url.href);
    })(),
  );
});
