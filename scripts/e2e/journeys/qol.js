// Quality of life: map staples (QL1-QL12, the owner's spec, Nov 3): Locate, the scale bar and the
// trace's end markers, read through the map's data attributes. E2E_ONLY=qol runs it alone.

const fs = require('fs');
const path = require('path');

// map-palette MP11: the map's colours read from their source, `COLORS` in map/types.ts, so the checks hold whatever
// the palette is and a palette change leaves no copied hex behind. An [r, g, b], or null for a key it does not hold.
const MAP_TYPES = fs.readFileSync(path.join(path.dirname(module.filename), '..', '..', '..', 'src', 'components', 'map', 'types.ts'), 'utf8');
function paletteRgb(key) {
  const block = /export const COLORS = \{([\s\S]*?)\n\};/.exec(MAP_TYPES);
  const m = block && new RegExp(`\\n\\s*${key}: '#([0-9a-fA-F]{6})'`).exec(block[1]);
  return m ? [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16)) : null;
}

// The map's credits start closed behind their (i) button, and a real tap on it opens them (owner, Nov 4: maplibre's
// compact attribution opened itself across the bottom of a phone's map). Tapped where a finger would tap, never
// dispatched in code (tend map 3: the (i) lay under the walk's strip, the replay's card, Locate and the camera, and a
// dispatched click never noticed). Opened, they cover no control; closed again after.
function creditsChecks({ check, shot }) {
  const credits = (page) => page.evaluate(() => {
    const els = [...document.querySelectorAll('.maplibregl-ctrl-attrib')].filter((e) => !e.closest('[aria-hidden=true]'));
    const el = els[els.length - 1];
    if (!el) return null;
    const inner = el.querySelector('.maplibregl-ctrl-attrib-inner');
    const b = el.querySelector('.maplibregl-ctrl-attrib-button');
    const r = b ? b.getBoundingClientRect() : null;
    const x = r ? r.left + r.width / 2 : NaN;
    const y = r ? r.top + r.height / 2 : NaN;
    // What a finger at the centre, and 18 px each way from it (a 44 px target), would touch.
    const on = (px, py) => {
      const hit = document.elementFromPoint(px, py);
      return !!hit && (hit === b || b.contains(hit));
    };
    const box = el.getBoundingClientRect();
    // The controls the open credits would lie over (any button outside the map's own DOM).
    const under = [...document.querySelectorAll('[data-testid]')]
      .filter((c) => !c.closest('[aria-hidden=true]') && !el.contains(c) && (c.tagName === 'BUTTON' || c.getAttribute('role') === 'button'))
      .filter((c) => {
        const q = c.getBoundingClientRect();
        return q.width > 0 && q.left < box.right && q.right > box.left && q.top < box.bottom && q.bottom > box.top;
      })
      .map((c) => c.getAttribute('data-testid'));
    // Each line of the open credits, and what a finger at its middle would touch: nothing may lie over them (tend map
    // audit 1: Explore's hint covered their middle line). And a word split across two lines (tend map audit 2).
    const lines = [];
    const broken = [];
    if (inner && getComputedStyle(inner).display !== 'none') {
      const range = document.createRange();
      range.selectNodeContents(inner);
      for (const q of range.getClientRects()) {
        if (q.width < 1) continue;
        const hit = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2);
        lines.push({ y: Math.round(q.top), top: !!hit && el.contains(hit), on: hit && !el.contains(hit) ? (hit.closest('[data-testid]')?.getAttribute('data-testid') ?? hit.textContent.slice(0, 24)) : null });
      }
      const walker = document.createTreeWalker(inner, NodeFilter.SHOW_TEXT);
      for (let t = walker.nextNode(); t; t = walker.nextNode()) {
        for (const m of t.textContent.matchAll(/\S+/g)) {
          const w = document.createRange();
          w.setStart(t, m.index);
          w.setEnd(t, m.index + m[0].length);
          const tops = new Set([...w.getClientRects()].filter((q) => q.width > 0).map((q) => Math.round(q.top)));
          if (tops.size > 1) broken.push(m[0]);
        }
      }
    }
    return {
      lines,
      broken,
      // The (i) wears the app's ring only from the keyboard; a tap leaves no glow (tend map audit 3).
      glow: b ? getComputedStyle(b).boxShadow : null,
      // Nothing of the credits is cut: no line runs wider than the box (tend map 3, at 320 px).
      whole: !inner || inner.scrollWidth <= inner.clientWidth + 1,
      compact: el.classList.contains('maplibregl-compact'),
      open: !!inner && getComputedStyle(inner).display !== 'none',
      text: inner ? inner.textContent : '',
      x, y,
      // The (i)'s place in the map, from its bottom-left corner: the map's pane can move or resize while a screen settles.
      map: (() => {
        const m = el.closest('.maplibregl-map')?.getBoundingClientRect();
        return m ? { left: m.left, bottom: m.bottom, dx: x - m.left, dy: m.bottom - y } : null;
      })(),
      top: r ? on(x, y) : false,
      target: r ? [[-18, 0], [18, 0], [0, -18], [0, 18]].every(([dx, dy]) => on(x + dx, y + dy)) : false,
      box: [Math.round(box.left), Math.round(box.top), Math.round(box.right), Math.round(box.bottom)],
      under,
    };
  });
  return async (page, where, shotName) => {
    const a = await credits(page);
    check(a && a.compact && !a.open, `map attribution: ${where} starts with its credits closed behind the (i) button (${JSON.stringify(a && { compact: a.compact, open: a.open })})`);
    if (!a) return;
    check(a.top && a.target, `tend map 3: on ${where}, nothing covers the map's credits (i), and its target is 44 px (at ${Math.round(a.x)},${Math.round(a.y)}: centre ${a.top}, 44 px ${a.target})`);
    await page.mouse.click(a.x, a.y);
    await page.waitForTimeout(300);
    const b = await credits(page);
    check(b && b.open && /OpenStreetMap/.test(b.text), `map attribution: on ${where}, a tap on (i) shows the credits (${JSON.stringify(b && { open: b.open, text: b.text })})`);
    check(b && b.under.length === 0 && b.whole, `tend map 3: on ${where}, the open credits lie over no control and none of their words is cut (box ${b && b.box}; under ${JSON.stringify(b && b.under)}; whole ${b && b.whole})`);
    check(b && b.lines.length > 0 && b.lines.every((l) => l.top), `tend map audit 1: on ${where}, every line of the open credits is the top element at its point (${JSON.stringify(b && b.lines)})`);
    check(b && b.broken.length === 0, `tend map audit 2: on ${where}, no word of the open credits breaks across two lines (${JSON.stringify(b && b.broken)})`);
    const placed = (q) => (q && q.map ? `${Math.round(q.map.dx)},${Math.round(q.map.dy)}` : 'none');
    check(b && a.map && b.map && Math.abs(b.map.dx - a.map.dx) < 1.5 && Math.abs(b.map.dy - a.map.dy) < 1.5,
      `tend map audit 2: on ${where}, the (i) stays where it was tapped in the map as the credits open (from the map's bottom left: ${placed(a)} → ${placed(b)})`);
    check(b && (!b.glow || b.glow === 'none'), `tend map audit 3: on ${where}, a tap leaves the (i) with no focus glow (${b && b.glow})`);
    if (shotName) await shot(page, shotName);
    // A second tap where the first one was, in the map, closes them again.
    if (b) await page.mouse.click(b.map ? b.map.left + a.map.dx : a.x, b.map ? b.map.bottom - a.map.dy : a.y);
    await page.waitForTimeout(300);
    const c = await credits(page);
    check(c && !c.open, `tend map audit 2: on ${where}, a second tap at the opening point closes the credits (open ${c && c.open})`);
  };
}

// tend map audit 22-24 (the T14 review's F4, F5, U1, U2; decision 0154): pins of several of every shape, at 390 and
// 320 (two photos, three notes, a voice memo and a video, a photo and a note), the same faint as memories, and a bell
// on each. A walk of its own in a fresh page, so the steps before it change nothing here.
async function pinsOfSeveral(h, pg8, c8, { check, shot }) {
  const { navUrl, at, scriptsDir, toStop } = h;
  const go = async (x, y) => {
    const p = at(x, y);
    await c8.setGeolocation({ longitude: p[0], latitude: p[1], accuracy: 6 });
    await pg8.waitForTimeout(900);
  };
  // A new moment's photo or video opens its editor by itself once kept (ME23, decision 0240): closed, kept as taken.
  const closeEditor = async (p = pg8, timeout = 8000) => {
    if (!(await p.waitForSelector('[data-testid=media-editor]', { timeout }).then(() => true, () => false))) return false;
    await p.click('[data-testid=edit-close]').catch(() => {});
    await p.waitForSelector('[data-testid=media-editor]', { state: 'detached', timeout: 5000 }).catch(() => {});
    return true;
  };
  const take = async (file) => {
    const [chooser] = await Promise.all([pg8.waitForEvent('filechooser'), pg8.click('[data-testid=cap-photo]')]);
    await chooser.setFiles(path.join(scriptsDir, 'fixtures', file));
    await closeEditor(pg8, 20000);
    await pg8.waitForTimeout(1500);
  };
  const note = async (text) => {
    await pg8.click('[data-testid=cap-note]');
    await pg8.fill('[data-testid=note-input]', text);
    await pg8.click('[data-testid=note-done]');
    await pg8.waitForTimeout(1500);
  };
  const voice = async () => {
    await pg8.click('[data-testid=cap-voice]');
    await pg8.waitForSelector('[data-testid=voice-save]');
    await pg8.waitForTimeout(2500);
    await pg8.click('[data-testid=voice-save]');
    await pg8.waitForTimeout(1500);
  };
  // Every pin of several on the map: its name, its head's colour, its discs' colours and boxes, the bell's box, the
  // opacity each is seen at (its own times every ancestor's, up to the marker), any digit or video mark.
  const several = (memory) => pg8.$$eval(memory ? '.maplibregl-map [data-testid=memory-pin][data-ids*=","]' : '.maplibregl-map button[data-ids*=","]:not([data-testid=memory-pin])', (els) => els.map((el) => {
    const seen = (n) => { let o = 1; for (let e = n; e && e !== el; e = e.parentElement) o *= Number(getComputedStyle(e).opacity); return o; };
    const box = (n) => { if (!n) return null; const r = n.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom }; };
    const head = el.querySelector('[data-testid=pin-head]');
    const discs = [...el.querySelectorAll('[data-testid=pin-kind]')];
    const bell = el.querySelector('[data-testid=pin-reminder]');
    return {
      label: el.getAttribute('aria-label'),
      head: head && getComputedStyle(head).backgroundColor,
      headSeen: head && Math.round(seen(head) * 100) / 100,
      discs: discs.map((d) => ({ bg: getComputedStyle(d).backgroundColor, seen: Math.round(seen(d) * 100) / 100, box: box(d) })),
      bell: box(bell),
      digits: /\d/.test(el.textContent || ''),
      videoMark: !!el.querySelector('[data-testid=pin-video-mark]'),
      thumb: !!el.querySelector('[data-testid=pin-thumb]'),
    };
  }));
  // The pin of several's head, read from the source (MP11).
  const MIXED = `rgb(${(paletteRgb('several') || []).join(', ')})`;

  await pg8.goto(navUrl);
  await pg8.waitForSelector('[data-testid=start]');
  await pg8.waitForTimeout(1500);
  await go(-0.5, -0.5);
  await pg8.click('[data-testid=start]');
  await pg8.waitForSelector('[data-testid=walk-actions]');
  for (let i = 1; i <= 5; i++) await go(-0.5, -0.5 + i * 0.04);
  // Two photos; 140 m on, three notes; 140 m on, a voice memo and a video; 140 m on, a photo and a note, reminded.
  await take('photo.jpg');
  await take('photo.jpg');
  for (let i = 1; i <= 35; i++) await go(-0.5 + i * 0.04, -0.3);
  await note('One.');
  await note('Two.');
  await note('Three.');
  for (let i = 1; i <= 35; i++) await go(0.9, -0.3 + i * 0.04);
  await voice();
  await take('clip-4s.webm');
  for (let i = 1; i <= 35; i++) await go(0.9 - i * 0.04, 1.1);
  await take('photo.jpg');
  await note('Four.');
  await go(-0.5, 1.14);
  await pg8.waitForTimeout(2500);

  // tend map audit 22: every pin of several on the neutral head, its two discs in their kinds' colours; one kind twice;
  // no numeral; and a pin of two videos (or a video and a memo) has no still and no video mark (VS3, VS4 are one moment's).
  const walkPins = await several(false);
  const want = [/^Two photos, .+\. Open$/, /^Three notes, .+\. Open$/, /^A voice memo and a video, .+\. Open$/, /^A photo and a note, .+\. Open$/];
  check(want.every((re) => walkPins.some((p) => re.test(p.label)))
    && walkPins.length === 4 && walkPins.every((p) => p.head === MIXED && p.discs.length === 2 && p.discs.every((d) => d.bg !== MIXED) && !p.digits && !p.videoMark && !p.thumb),
    `tend map audit 22: every pin of several is the neutral head with two discs of its kinds, one kind twice, no numeral, no still or video mark (${JSON.stringify(walkPins.map((p) => ({ label: p.label, head: p.head, discs: p.discs.map((d) => d.bg), digits: p.digits, videoMark: p.videoMark, thumb: p.thumb })))})`);
  const severalSrc = paletteRgb('several');
  check(!!severalSrc && walkPins.length === 4 && walkPins.every((p) => p.head === `rgb(${severalSrc.join(', ')})`), `MP11: every pin of several's head is COLORS.several, read from the source (${JSON.stringify(severalSrc)}; ${JSON.stringify(walkPins.map((p) => p.head))})`);
  await shot(pg8, 'qol-15-pins-several-390');
  await pg8.setViewportSize({ width: 320, height: 640 });
  await pg8.waitForTimeout(1500);
  await shot(pg8, 'qol-15-pins-several-320');
  await pg8.setViewportSize({ width: 390, height: 844 });
  await pg8.waitForTimeout(1000);

  // Two boxes that do not overlap.
  const apart = (a, b) => !a || !b || a.r <= b.l || b.r <= a.l || a.b <= b.t || b.b <= a.t;
  // tend map audit 24: a reminder on the pin of a photo and a note; its bell stands clear of both discs.
  const four = pg8.locator('.maplibregl-map button[data-ids*=","]:not([data-testid=memory-pin])[aria-label^="A photo and a note"]');
  await four.first().click();
  await pg8.waitForSelector('[data-testid=viewer-more]');
  await pg8.locator('[data-testid=viewer-more]').filter({ visible: true }).first().click();
  await pg8.locator('[data-testid=viewer-remind]').filter({ visible: true }).first().click();
  await pg8.waitForSelector('[data-testid=remind-editor]');
  await pg8.click('[data-testid=remind-save]');
  await pg8.waitForSelector('[data-testid=capture-meta] >> text=/Reminder set/');
  await pg8.locator('[data-testid=viewer-close]').filter({ visible: true }).first().click();
  await pg8.waitForTimeout(1200);
  const belled = (await several(false)).find((p) => /^A photo and a note/.test(p.label));
  check(!!belled && !!belled.bell && belled.discs.length === 2 && belled.discs.every((d) => apart(belled.bell, d.box)) && /reminder set/.test(belled.label),
    `tend map audit 24: a pin of several with a reminder shows its bell clear of its discs, and says so (${JSON.stringify(belled)})`);
  await shot(pg8, 'qol-16-pin-several-bell');

  // Stop; then a second walk past the first one's pins brings them back as memories.
  await toStop(pg8);
  const b = await pg8.locator('[data-testid=stop]').boundingBox();
  await pg8.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  await pg8.mouse.down();
  await pg8.waitForTimeout(1100);
  await pg8.mouse.up();
  await pg8.waitForURL(/replay/, { timeout: 30000 });
  await pg8.waitForSelector('[data-testid=skip]', { timeout: 30000 });
  await pg8.click('[data-testid=skip]');
  await pg8.waitForSelector('[data-testid=to-name]', { timeout: 30000 });
  await pg8.waitForTimeout(1500);
  await shot(pg8, 'qol-17-pins-several-replay');
  await pg8.goto(navUrl);
  await pg8.waitForSelector('[data-testid=start]');
  await pg8.waitForTimeout(1500);
  await go(-0.5, -0.5);
  await pg8.click('[data-testid=start]');
  await pg8.waitForSelector('[data-testid=walk-actions]');
  for (let i = 1; i <= 5; i++) await go(-0.5, -0.5 + i * 0.04);
  for (let i = 1; i <= 20; i++) await go(-0.5 + i * 0.04, -0.3);
  await pg8.waitForSelector('[data-testid=memory-pin][data-ids*=","]', { timeout: 15000 }).catch(() => null);
  await pg8.waitForTimeout(1500);

  // tend map audit 23: on a memory, the discs keep their full opacity at the faint pin's size; the head stays faded.
  const faint = await several(true);
  check(faint.length >= 1 && faint.every((p) => p.headSeen === 0.55 && p.discs.length === 2 && p.discs.every((d) => d.seen === 1) && /^Memories: /.test(p.label) && !p.digits),
    `tend map audit 23: a memory pin of several shows its discs solid over its faded head (${JSON.stringify(faint.map((p) => ({ label: p.label, head: p.headSeen, discs: p.discs.map((d) => d.seen) })))})`);
  await shot(pg8, 'qol-18-memory-several-390');
  await pg8.setViewportSize({ width: 320, height: 640 });
  await pg8.waitForTimeout(1500);
  await shot(pg8, 'qol-18-memory-several-320');
  await pg8.setViewportSize({ width: 390, height: 844 });
  await pg8.waitForTimeout(1000);

  // tend map audit 24, on a memory: a reminder set from the memory's viewer; the bell top left stays clear of the discs.
  const memoryPin = pg8.locator('.maplibregl-map [data-testid=memory-pin][data-ids*=","]').first();
  await memoryPin.click();
  await pg8.waitForSelector('[data-testid=memory-preview]');
  await pg8.click('[data-testid=memory-open]');
  await pg8.waitForSelector('text=Memories here');
  await pg8.locator('[data-testid=viewer-more]').filter({ visible: true }).last().click();
  await pg8.locator('[data-testid=viewer-remind]').filter({ visible: true }).last().click();
  await pg8.waitForSelector('[data-testid=remind-editor]');
  await pg8.click('[data-testid=remind-save]');
  await pg8.waitForSelector('[data-testid=capture-meta] >> text=/Reminder set/');
  await pg8.locator('[data-testid=viewer-close]').filter({ visible: true }).last().click();
  await pg8.waitForTimeout(1500);
  const faintBell = (await several(true)).find((p) => p.bell);
  check(!!faintBell && faintBell.discs.length === 2 && faintBell.discs.every((d) => apart(faintBell.bell, d.box)) && /reminder set/.test(faintBell.label),
    `tend map audit 24: a memory pin of several with a reminder shows its bell clear of its discs (${JSON.stringify(faintBell)})`);
  await shot(pg8, 'qol-19-memory-several-bell');
}

async function run(h) {
  const { navUrl, exploreUrl, BASE, browser, start, at, style, check, shot, drawerTo, tabTo, freshPage, scriptsDir, toStop } = h;
    const creditsCheck = creditsChecks(h);
    const { c, pg } = await freshPage('qol');
    await c.addInitScript(() => {
      window.__perf = {};
      // Location watches begun and cleared, and the ids still open: Locate's fix is a one-off (QL12).
      const g = navigator.geolocation;
      const watch = g.watchPosition.bind(g);
      const clear = g.clearWatch.bind(g);
      window.__watchCalls = 0;
      window.__clearCalls = 0;
      window.__openWatches = new Set();
      g.watchPosition = (...a) => { window.__watchCalls++; const id = watch(...a); window.__openWatches.add(id); return id; };
      g.clearWatch = (id) => { window.__clearCalls++; window.__openWatches.delete(id); return clear(id); };
    });
    const fix = (p) => c.setGeolocation({ longitude: p[0], latitude: p[1], accuracy: 6 });
    // tend map audit 56 (the diff review's steward 5): Locate's one tap on each map that has it, held by one check.
    const located = { navigate: false, explore: false };
    const lonLat = (s) => (s ? s.split(',').map(Number) : null);
    const fmt = (p) => (p ? p.map((v) => v.toFixed(5)).join(',') : String(p));
    const mAway = (a, b) => Math.hypot((a[0] - b[0]) * 111320 * Math.cos((b[1] * Math.PI) / 180), (a[1] - b[1]) * 111320);
    const mpp = (zoom, lat) => (40075016.686 * Math.cos((lat * Math.PI) / 180)) / (512 * 2 ** zoom);
    // The next round length up (1, 2, 5 × a power of ten).
    const nextRound = (m) => { const d = Number(String(m)[0]); return d === 1 ? m * 2 : d === 2 ? m * 2.5 : m * 2; };
    // Elements on the screen in front: JS tabs keep the others mounted beneath it, aria-hidden (the bar is aria-hidden itself).
    const shown = (testid) => pg.locator(`xpath=//*[@data-testid="${testid}"][not(ancestor::*[@aria-hidden="true"])]`);
    // The bar's line sits inside the bar, which is aria-hidden itself (QL8): only other hidden ancestors count.
    const scaleLine = () => pg.locator('xpath=//*[@data-testid="scale-line"][not(ancestor::*[@aria-hidden="true" and not(@data-testid="scale-bar")])]');
    // The live map's container attributes (data-zoom, data-center, data-walker, data-ends).
    const attr = (name) => pg.evaluate((n) => {
      const els = [...document.querySelectorAll('[data-zoom]')].filter((e) => !e.closest('[aria-hidden=true]'));
      const el = els[els.length - 1];
      return el ? el.getAttribute(n) : null;
    }, name);
    // The scale bar as drawn (QL5-QL7): its metres, label, the line's measured width and the width those
    // metres take at the map's zoom and the view's latitude.
    const scaleBar = async () => {
      const bar = shown('scale-bar').last();
      if (!(await bar.count())) return null;
      const m = Number(await bar.getAttribute('data-m'));
      const hidden = await bar.getAttribute('aria-hidden');
      const label = (await bar.innerText()).trim();
      const line = await scaleLine().last().boundingBox();
      const box = await bar.boundingBox();
      const zoom = Number(await attr('data-zoom'));
      const center = lonLat(await attr('data-center'));
      const px = center ? mpp(zoom, center[1]) : NaN;
      return { m, hidden, label, width: line ? line.width : 0, want: m / px, next: nextRound(m) / px, box, zoom };
    };
    const describe = (s) => (s ? `${s.m} m "${s.label}", ${s.width.toFixed(1)} px for ${s.want.toFixed(1)} at z${s.zoom.toFixed(2)}` : 'no scale bar');
    const fits = (s) => !!s && s.width > 0 && s.width <= 100.5 && Math.abs(s.width - s.want) <= s.want * 0.05;
    // Thousands marked ("2,000 km", tend map 7).
    const round = (s) => !!s && /^(1|2|5)0*$/.test(String(s.m)) && s.label === (s.m >= 1000 ? `${(s.m / 1000).toLocaleString('en-US')} km` : `${s.m} m`);
    // Two zoom levels out: the map's keyboard handler, then the wheel if it didn't take.
    const zoomOutBy = async (levels) => {
      const z0 = Number(await attr('data-zoom'));
      const canvas = pg.locator('canvas.maplibregl-canvas').last();
      await canvas.focus();
      for (let i = 0; i < levels; i++) {
        await pg.keyboard.press('-');
        await pg.waitForTimeout(500);
      }
      const box = await canvas.boundingBox();
      await pg.mouse.move(box.x + box.width / 2, box.y + box.height / 3);
      for (let i = 0; i < 12 && Number(await attr('data-zoom')) > z0 - levels; i++) {
        await pg.mouse.wheel(0, 400);
        await pg.waitForTimeout(400);
      }
      await pg.waitForTimeout(700);
      return [z0, Number(await attr('data-zoom'))];
    };
    const holdStop = async () => {
      await toStop(pg);
      const b = await pg.locator('[data-testid=stop]').boundingBox();
      await pg.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
      await pg.mouse.down();
      await pg.waitForTimeout(1100);
      await pg.mouse.up();
      await pg.waitForURL(/replay/, { timeout: 30000 });
      await pg.waitForSelector('[data-testid=skip]', { timeout: 30000 });
      await pg.click('[data-testid=skip]');
      await pg.waitForSelector('[data-testid=to-name]', { timeout: 30000 });
      await pg.waitForTimeout(800);
    };

    // What is drawn around a point of the map (QL3): green pixels (the trace's colour) and the middle one,
    // read from a screenshot of the composited page, decoded in the page.
    // `radial`: for each radius in CSS px from the point, the four pixels right, left, below and above it (tend map T25).
    // `page`: another page than the journey's own (tend map audit 25's loop walk).
    const pixelsAround = async (p, r = 14, radii = [], page = pg) => {
      const [x, y] = await page.evaluate((q) => window.__project(q), p);
      const png = await page.screenshot({ clip: { x: x - r, y: y - r, width: 2 * r, height: 2 * r } });
      return page.evaluate(async ([b64, r, radii]) => {
        const bytes = Uint8Array.from(atob(b64), (ch) => ch.charCodeAt(0));
        const bmp = await createImageBitmap(new Blob([bytes], { type: 'image/png' }));
        const cv = new OffscreenCanvas(bmp.width, bmp.height);
        const g = cv.getContext('2d');
        g.drawImage(bmp, 0, 0);
        const d = g.getImageData(0, 0, bmp.width, bmp.height).data;
        const near = (i, rgb, tol) => Math.abs(d[i] - rgb[0]) + Math.abs(d[i + 1] - rgb[1]) + Math.abs(d[i + 2] - rgb[2]) <= tol;
        let green = 0;
        for (let i = 0; i < d.length; i += 4) if (near(i, [0x15, 0x80, 0x3d], 90)) green++;
        const c = ((bmp.height >> 1) * bmp.width + (bmp.width >> 1)) * 4;
        const k = bmp.width / (2 * r);
        const px = (dx, dy) => {
          const i = ((Math.round(bmp.height / 2 + dy * k) * bmp.width) + Math.round(bmp.width / 2 + dx * k)) * 4;
          return [d[i], d[i + 1], d[i + 2]];
        };
        const radial = radii.map((q) => [px(q, 0), px(-q, 0), px(0, q), px(0, -q)]);
        return { green, white: near(c, [255, 255, 255], 24), centre: [d[c], d[c + 1], d[c + 2]], radial };
      }, [png.toString('base64'), r, radii]);
    };

    // A real two-finger turn (tend map 1): two touches swung 90° about a point in the map's top third, sent through
    // the DevTools protocol (Playwright has no multi-touch). Touch emulation is on only for the gesture. Returns the
    // map's bearing after it.
    const twoFingerTurn = async () => {
      const cdp = await c.newCDPSession(pg);
      await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
      const box = await pg.locator('xpath=//canvas[contains(@class,"maplibregl-canvas")][not(ancestor::*[@aria-hidden="true"])]').last().boundingBox();
      const r = 60;
      let cx = box.x + box.width / 2, cy = box.y + box.height / 4;
      const pts = (a) => [{ x: cx + r * Math.cos(a), y: cy + r * Math.sin(a), id: 1 }, { x: cx - r * Math.cos(a), y: cy - r * Math.sin(a), id: 2 }];
      // Both touches land on the map's canvas, so a bearing of 0 after them is a refused turn, never a missed one: the
      // first spot down the map's middle where nothing (a pin, a marker, a card) lies under them (tend map audit 7).
      const hits = (ps) => pg.evaluate((qs) => qs.map((q) => {
        const el = document.elementFromPoint(q.x, q.y);
        return el?.classList.contains('maplibregl-canvas') ? null : (el?.closest('[data-testid]')?.getAttribute('data-testid') ?? el?.className?.toString().slice(0, 30) ?? 'nothing');
      }), ps);
      let off = [];
      for (const f of [1 / 4, 1 / 3, 1 / 5, 2 / 5, 1 / 6]) {
        cy = box.y + box.height * f;
        off = (await hits([...pts(0), ...pts(Math.PI / 2)])).filter(Boolean);
        if (!off.length) break;
      }
      check(!off.length, `tend map audit 7: the two-finger turn's touches land on the map's canvas (centre ${Math.round(cx)},${Math.round(cy)}; on ${JSON.stringify(off)})`);
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: pts(0) });
      for (let i = 1; i <= 12; i++) {
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: pts((i * Math.PI) / 24) });
        await pg.waitForTimeout(16);
      }
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: false });
      await cdp.detach();
      await pg.waitForTimeout(800);
      return Number((await attr('data-bearing')) || 0);
    };
    const checkAttribution = (where, shotName) => creditsCheck(pg, where, shotName);

    // Navigate: Locate from 1 km away.
    await pg.goto(navUrl);
    await pg.waitForSelector('[data-testid=start]');
    await pg.waitForTimeout(1500);
    await checkAttribution('Navigate');
    const far = at(10, 0);
    await fix(far);
    const locate = shown('locate');
    const lb = (await locate.count()) ? await locate.first().boundingBox() : null;
    const locateLabel = (await locate.count()) ? await locate.first().getAttribute('aria-label') : null;
    check((await locate.count()) === 1 && lb && lb.width >= 44 && lb.height >= 44 && locateLabel === 'Center on your position',
      `qol QL9: Navigate shows one 44 pt Locate button labelled "Center on your position" (${await locate.count()}, ${lb && `${lb.width}×${lb.height}`}, ${JSON.stringify(locateLabel)})`);
    // The busy state can be over in a frame with a mocked fix, so every change to the button is recorded as it happens.
    await pg.evaluate(() => {
      window.__locateBusy = [];
      new MutationObserver((records) => {
        for (const r of records) {
          const node = r.target.nodeType === 1 ? r.target : r.target.parentElement;
          const el = node && node.closest('[data-testid=locate]');
          if (!el) continue;
          if (r.type === 'childList') window.__locateBusy.push('content');
          else if (el.matches(':disabled, [aria-disabled=true], [aria-busy=true]')) window.__locateBusy.push(`${r.attributeName}=${el.getAttribute(r.attributeName)}`);
        }
      }).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['disabled', 'aria-disabled', 'aria-busy'] });
    });
    const watches0 = await pg.evaluate(() => window.__watchCalls);
    await locate.first().click();
    const busyNow = await pg.evaluate(() => [...document.querySelectorAll('[data-testid=locate]')].some((el) => !el.closest('[aria-hidden=true]') && el.matches(':disabled, [aria-disabled=true], [aria-busy=true]')));
    await pg.waitForTimeout(200);
    const busySeen = await pg.evaluate(() => window.__locateBusy);
    check(busyNow || busySeen.length > 0, `qol QL11: Locate shows busy while the fix is read (now: ${busyNow}, seen: ${JSON.stringify(busySeen.slice(0, 4))})`);
    await pg.waitForTimeout(2000);
    {
      const center = lonLat(await attr('data-center'));
      const walker = lonLat(await attr('data-walker'));
      const zoom = Number(await attr('data-zoom'));
      const off = center ? mAway(center, far) : NaN;
      // The fit centres the fix in the view above the drawer, so the canvas's own middle sits a little
      // south of it: inside the 250 m the fit frames is the test, not the exact middle.
      located.navigate = !!center && off < 250 && !!walker && mAway(walker, far) < 5;
      check(center && off < 250, `qol QL10: Navigate's Locate frames the map around the fix 1 km away (canvas middle ${off.toFixed(1)} m off at ${fmt(center)}, z${zoom})`);
      check(zoom >= 13 && zoom <= 17.5, `qol QL10: Locate fits about 250 m around the fix (z${zoom})`);
      check(walker && mAway(walker, far) < 5, `qol QL10: the dot is drawn at the fix (data-walker ${fmt(walker)}, ${walker ? mAway(walker, far).toFixed(1) : '-'} m off)`);
      const w = await pg.evaluate(() => ({ watches: window.__watchCalls, clears: window.__clearCalls, open: [...window.__openWatches] }));
      check(w.watches > watches0 && w.open.length === 0 && w.clears >= w.watches,
        `qol QL12: every watch the tap began is cleared once the fix is read (${w.watches} watches, ${w.clears} clears, open: ${JSON.stringify(w.open)})`);
    }
    await shot(pg, 'qol-01-navigate-located');

    // Units (QL13-QL16): the dialog's Distances segment, defaulting from the locale, switches the scale
    // bar to feet or miles and back. The dialog is closed before each read, so the bar is the one in front.
    {
      // The region the app's default reads (the harness reports en-CA unless E2E_MILES=1).
      const lang = await pg.evaluate(() => Intl.DateTimeFormat().resolvedOptions().locale);
      const wantMi = /-(US|GB|LR|MM)$/i.test(lang);
      await drawerTo(pg, 'full');
      const km = pg.locator('[data-testid=units-km]');
      const mi = pg.locator('[data-testid=units-mi]');
      const kmOn = (await km.getAttribute('aria-checked')) === 'true';
      const miOn = (await mi.getAttribute('aria-checked')) === 'true';
      check((await km.count()) === 1 && (await mi.count()) === 1 && (await km.getAttribute('role')) === 'radio' && (wantMi ? miOn && !kmOn : kmOn && !miOn),
        `qol QL13, QL16: the dialog has a Distances segment, defaulting from the locale (${lang}: km ${kmOn}, mi ${miOn})`);
      const other = wantMi ? km : mi;
      const back = wantMi ? mi : km;
      await other.click();
      await pg.waitForTimeout(300);
      await drawerTo(pg, 'peek');
      const sw = await scaleBar();
      const unitOf = (label) => (label.match(/ (m|km|ft|mi)$/) || [])[1];
      const swUnit = sw && unitOf(sw.label);
      check(sw && sw.m > 0 && (wantMi ? /^(m|km)$/ : /^(ft|mi)$/).test(swUnit || '') && fits(sw),
        `qol QL14, QL15: switched, the scale bar reads in ${wantMi ? 'metres' : 'feet or miles'} and still fits (${describe(sw)})`);
      await drawerTo(pg, 'full');
      await back.click();
      await pg.waitForTimeout(300);
      await drawerTo(pg, 'peek');
      const sb = await scaleBar();
      check(sb && (wantMi ? /^(ft|mi)$/ : /^(m|km)$/).test(unitOf(sb.label) || ''), `qol QL16: switched back, the bar follows at once (${describe(sb)})`);
      // The rest of the scenario reads round metres: km from here.
      if (wantMi) {
        await drawerTo(pg, 'full');
        await km.click();
        await pg.waitForTimeout(300);
        await drawerTo(pg, 'peek');
      }
    }

    // The scale bar on Navigate, and after zooming out.
    const s1 = await scaleBar();
    check(s1 && s1.hidden === 'true' && round(s1), `qol QL5, QL8: Navigate shows a scale bar for a round length, hidden from screen readers (${describe(s1)}, aria-hidden=${s1 && s1.hidden})`);
    check(fits(s1) && s1.next > 100, `qol QL5, QL7: the bar is the longest round length within 100 px, within 5% of its metres (${describe(s1)}; next ${s1 && s1.next.toFixed(1)} px)`);
    const [z0, z1] = await zoomOutBy(2);
    const s2 = await scaleBar();
    check(z1 <= z0 - 1.5 && s2 && s2.m > s1.m && round(s2) && fits(s2),
      `qol QL7: zoomed out two levels, the bar grows to a longer round length and still fits (z${z0.toFixed(2)} → z${z1.toFixed(2)}, ${describe(s2)})`);

    // A destination before Start (QL17): a long press 300 m east along the street, so the walk navigates.
    const s0 = at(-0.5, -0.5);
    const destAt = at(2.5, -0.5);
    await fix(s0);
    await shown('locate').first().click();
    await pg.waitForTimeout(2000);
    {
      const center = lonLat(await attr('data-center'));
      const zoom = Number(await attr('data-zoom'));
      const canvas = await pg.locator('canvas.maplibregl-canvas').last().boundingBox();
      const k = mpp(zoom, center[1]);
      const x = canvas.x + canvas.width / 2 + ((destAt[0] - center[0]) * 111320 * Math.cos((center[1] * Math.PI) / 180)) / k;
      const y = canvas.y + canvas.height / 2 - ((destAt[1] - center[1]) * 111320) / k;
      await pg.mouse.move(x, y);
      await pg.mouse.down();
      await pg.waitForTimeout(700);
      await pg.mouse.up();
      await pg.waitForTimeout(1100);
      await drawerTo(pg, 'full');
      const destText = await pg.locator('[data-testid=drawer-dest]').innerText().catch(() => '');
      check(/\d+(\.\d+)?[ \u00a0](m|km|ft|mi)\b/.test(destText), `qol QL14: the destination line carries a distance (${JSON.stringify(destText)})`);
      // tend map 23 (QL16 under the React Compiler): switched while the drawer is up, every distance in it and in the
      // strip under it says the other units at once, then back again.
      const unitIn = (t) => ((t || '').match(/\d[\d,.]*[ \u00a0](m|km|ft|mi)\b/) || [])[1] || null;
      const drawerSays = () => pg.evaluate(() => {
        const t = (id) => document.querySelector(`[data-testid=${id}]`)?.textContent ?? null;
        const sub = [...document.querySelectorAll('[data-testid=start-settings] *')].map((e) => e.textContent).find((x) => /^With Places on/.test(x || '')) ?? null;
        return { dest: t('drawer-dest'), range: t('range-value'), pass: t('pass-value'), sentence: sub };
      });
      const stripSays = () => pg.evaluate(() => ({ stats: document.querySelector('[data-testid=walk-stats]')?.textContent ?? null, dest: document.querySelector('[data-testid=ready-dest]')?.textContent ?? null }));
      const kmNow = (await pg.locator('[data-testid=units-km]').getAttribute('aria-checked')) === 'true';
      await pg.click(`[data-testid=units-${kmNow ? 'mi' : 'km'}]`);
      await pg.waitForTimeout(300);
      const want = kmNow ? /^(ft|mi)$/ : /^(m|km)$/;
      const inDrawer = await drawerSays();
      check(['dest', 'range', 'pass', 'sentence'].every((k) => want.test(unitIn(inDrawer[k]) || '')),
        `tend map 23: switched, Navigate's drawer says the range, the pass-by distance and the destination in the other units at once (${JSON.stringify(inDrawer)})`);
      await drawerTo(pg, 'peek');
      const inStrip = await stripSays();
      check(want.test(unitIn(inStrip.stats) || '') && want.test(unitIn(inStrip.dest) || ''),
        `tend map 23: switched, the strip under the drawer says its distance and the destination's in the other units (${JSON.stringify(inStrip)})`);
      await drawerTo(pg, 'full');
      await pg.click(`[data-testid=units-${kmNow ? 'km' : 'mi'}]`);
      await pg.waitForTimeout(300);
      await drawerTo(pg, 'peek');
    }

    // Explore has Locate and the bar; Chronicle has the bar and no trace ends.
    await tabTo(pg, 'explore');
    await pg.waitForTimeout(1200);
    await checkAttribution('Explore');
    const near = at(0.2, 0.3);
    await fix(near);
    const locate2 = shown('locate');
    check((await locate2.count()) === 1 && (await locate2.first().getAttribute('aria-label')) === 'Center on your position', `qol QL9: Explore shows a Locate button (${await locate2.count()})`);
    await locate2.first().click();
    await pg.waitForTimeout(2000);
    {
      // Explore frames inside its fit padding (atlas round 2: the title sits over the map): 84 px at
      // the top, 24 px at the bottom, so the fix is in the middle of the map below the title, 30 px
      // under the canvas's middle (QL10; this check measured from the canvas middle until Nov 4).
      const center = lonLat(await attr('data-center'));
      const walker = lonLat(await attr('data-walker'));
      const z = Number(await attr('data-zoom'));
      const k = center ? mpp(z, center[1]) : NaN;
      const dx = center ? ((near[0] - center[0]) * 111320 * Math.cos((center[1] * Math.PI) / 180)) / k : NaN;
      const dy = center ? -((near[1] - center[1]) * 111320) / k : NaN;
      const EXPLORE_PAD_SHIFT_PX = (84 - 24) / 2;
      located.explore = !!center && Math.abs(dx) <= 3 && Math.abs(dy - EXPLORE_PAD_SHIFT_PX) <= 3 && !!walker && mAway(walker, near) < 5;
      check(located.navigate && located.explore, 'tend map audit 56: one tap on Locate brings the map to where you stand, on Navigate and on Explore');
      check(center && Math.abs(dx) <= 3 && Math.abs(dy - EXPLORE_PAD_SHIFT_PX) <= 3 && walker && mAway(walker, near) < 5,
        `qol QL10: Explore's Locate frames the map around the fix, in the middle of the map below the title, and draws the dot (fix at canvas middle + (${dx.toFixed(1)}, ${dy.toFixed(1)}) px, ${EXPLORE_PAD_SHIFT_PX} px expected below; data-walker ${fmt(walker)})`);
      const s3 = await scaleBar();
      check(round(s3) && fits(s3), `qol QL5: Explore shows the scale bar (${describe(s3)})`);
    }
    // Locate from the keyboard keeps the focus through its busy state and after (tend map 5; WCAG 2.2, 2.4.3).
    {
      const btn = shown('locate').first();
      await btn.focus();
      const seen = new Set();
      const read = () => pg.evaluate(() => document.activeElement?.getAttribute('data-testid') ?? document.activeElement?.tagName ?? null);
      // Locate's busy state is seen, however briefly, so the focus is held through it (tend map audit 7).
      await pg.evaluate(() => {
        window.__busySeen = false;
        const o = new MutationObserver(() => {
          if (document.querySelector('[data-testid=locate][aria-busy=true]')) window.__busySeen = true;
        });
        o.observe(document.body, { subtree: true, attributes: true, attributeFilter: ['aria-busy'], childList: true });
        window.__busyWatch = o;
      });
      await pg.keyboard.press('Enter');
      for (let i = 0; i < 20; i++) {
        seen.add(await read());
        await pg.waitForTimeout(50);
      }
      await pg.waitForTimeout(1500);
      seen.add(await read());
      check(seen.size === 1 && seen.has('locate'), `tend map 5: Locate pressed from the keyboard keeps the focus while it reads the fix and after (${JSON.stringify([...seen])})`);
      const busySeen = await pg.evaluate(() => { window.__busyWatch?.disconnect(); return window.__busySeen; });
      check(busySeen === true, `tend map audit 7: Locate said busy (aria-busy="true") while it read the fix (${busySeen})`);
    }
    // The compass (CP1-CP5, CP8): none at north-up; turned, it sits above Locate with its needle against
    // the turn; a tap eases the map back to north without moving the centre or zoom.
    {
      const compass = pg.locator('[data-testid=compass]').filter({ visible: true });
      const before = { c: await attr('data-center'), z: await attr('data-zoom'), b: Number(await attr('data-bearing') || 0) };
      check((await compass.count()) === 0 && Math.abs(before.b) < 1, `qol CP2, CP8: Explore opens north-up with no compass (${await compass.count()}, bearing ${before.b})`);
      await pg.evaluate(() => window.__turn(90));
      await pg.waitForTimeout(500);
      const turned = Number(await attr('data-bearing'));
      const cb = await compass.first().boundingBox().catch(() => null);
      const lb = await shown('locate').first().boundingBox().catch(() => null);
      check((await compass.count()) === 1 && Math.abs(turned - 90) < 1, `qol CP1, CP2: turned 90°, one compass shows (${await compass.count()}, bearing ${turned})`);
      check(cb && lb && cb.width === 44 && cb.height === 44 && Math.abs(cb.x - lb.x) <= 1 && cb.y + cb.height <= lb.y,
        `qol CP2: the compass is a 44 pt button directly above Locate in its column (compass ${cb && `${cb.x},${cb.y}`}, locate ${lb && `${lb.x},${lb.y}`})`);
      const angle = await pg.evaluate(() => {
        const el = document.querySelector('[data-testid=compass-needle]');
        const m = el && getComputedStyle(el).transform;
        const v = m && m.startsWith('matrix') ? m.slice(m.indexOf('(') + 1, -1).split(',').map(Number) : null;
        return v ? Math.round((Math.atan2(v[1], v[0]) * 180) / Math.PI) : null;
      });
      check(angle === -90, `qol CP3: the needle turns against the map (${angle}° for a 90° turn)`);
      check((await compass.first().getAttribute('aria-label')) === 'Point the map north', `qol CP5: the compass says "Point the map north"`);
      await compass.first().click();
      await pg.waitForTimeout(1500);
      const after = { c: await attr('data-center'), z: await attr('data-zoom'), b: Number(await attr('data-bearing')) };
      const cm = lonLat(after.c), cm0 = lonLat(before.c);
      check(Math.abs(after.b) < 0.5 && (await compass.count()) === 0, `qol CP4: a tap turns the map back to north and the compass leaves (bearing ${after.b}, ${await compass.count()} compass)`);
      check(cm && cm0 && mAway(cm, cm0) < 3 && Math.abs(Number(after.z) - Number(before.z)) < 0.05, `qol CP4: the centre and zoom stay (${mAway(cm, cm0).toFixed(1)} m, z ${before.z} → ${after.z})`);
      // A map with a compass turns under two real fingers (CP1), so the gesture below is a real turn where it is refused.
      const rendersBefore = await pg.evaluate(() => window.__perf['render:explore'] ?? 0);
      const turnedByHand = await twoFingerTurn();
      const turnRenders = (await pg.evaluate(() => window.__perf['render:explore'] ?? 0)) - rendersBefore;
      // Each half degree of the turn is reported; only the compass reads it (tend map 8: Explore re-rendered for each).
      check(turnRenders <= 3, `tend map 8: a two-finger turn re-renders the compass, not Explore (${turnRenders} Explore renders over the turn)`);
      check(Math.abs(turnedByHand) > 5, `tend map 1: two fingers turn Explore's map, which has a compass (bearing ${turnedByHand})`);
      // A fit keeps the bearing (CP1): Locate frames the fix with the map still turned.
      await shown('locate').first().click();
      await pg.waitForTimeout(2000);
      const afterLocate = Number((await attr('data-bearing')) || 0);
      check(Math.abs(afterLocate - turnedByHand) < 1 && (await compass.count()) === 1,
        `tend map 2: turned by hand, a Locate fit keeps the bearing and the compass (CP1; ${turnedByHand} → ${afterLocate}, ${await compass.count()} compass)`);
      // From the keyboard, the compass leaves (CP4) and hands the focus to Locate below it, never to the page.
      await compass.first().focus();
      await pg.keyboard.press('Enter');
      await pg.waitForTimeout(1500);
      const focusedAfter = await pg.evaluate(() => document.activeElement?.getAttribute('data-testid') ?? document.activeElement?.tagName ?? null);
      check((await compass.count()) === 0 && focusedAfter === 'locate', `tend map 6: the compass pressed from the keyboard leaves and the focus goes to Locate below it (focus on ${focusedAfter}, ${await compass.count()} compass)`);
      // A fit while the compass still eases the map north ends north-up: Enter on the compass, then at once on Locate,
      // which now has the focus (tend map audit 4: the fit read the bearing mid-ease and froze the map part-way).
      const turnedAgain = await twoFingerTurn();
      await compass.first().focus();
      await pg.keyboard.press('Enter');
      await pg.keyboard.press('Enter');
      await pg.waitForTimeout(2500);
      const midEase = Number((await attr('data-bearing')) || 0);
      check(Math.abs(turnedAgain) > 5 && Math.abs(midEase) < 0.5 && (await compass.count()) === 0,
        `tend map audit 4: a Locate fit during the compass's turn to north ends north-up (turned ${turnedAgain}, after ${midEase}, ${await compass.count()} compass)`);
    }
    await tabTo(pg, 'chronicle');
    await pg.waitForTimeout(1200);
    {
      const s4 = await scaleBar();
      const ends = await attr('data-ends');
      check(round(s4) && fits(s4), `qol QL5: Chronicle shows the scale bar (${describe(s4)})`);
      check(ends !== null && (ends === '' || ends === '|'), `qol QL1: Chronicle draws no trace, so it marks no start (data-ends ${JSON.stringify(ends)})`);
      const turnedChronicle = await twoFingerTurn();
      check(Math.abs(turnedChronicle) < 0.5, `tend map 1: Chronicle's map has no compass, so two fingers never turn it (CP1, decision 0082; bearing ${turnedChronicle})`);
      await checkAttribution('Chronicle');
    }
    // tend map audit 35 (tend map 16's cull, the review's F1): the web map draws only the pins in a box round the view,
    // and a pin's head stands up to 48 px above its foot. A placed moment 4 px past the box's south edge, the map panned
    // south until its bottom is 2 px short of that edge: the foot is just off screen, the head on it, and the pin is drawn. 3 km
    // east of the walk, and taken out again after, so no later check meets it.
    // (qstep is defined with the walk below; this step reports a throw the same way.)
    await (async () => {
      const margin = Number(/export const PIN_CULL_MARGIN = ([\d.]+);/.exec(fs.readFileSync(path.join(scriptsDir, '..', 'src/lib/pins.ts'), 'utf8'))?.[1]);
      const C = at(30, 0);
      const Z = 16;
      const canvasSize = () => pg.evaluate(() => {
        const cs = [...document.querySelectorAll('canvas.maplibregl-canvas')].filter((e) => !e.closest('[aria-hidden=true]'));
        const r = cs[cs.length - 1].getBoundingClientRect();
        return { x: r.x, y: r.y, w: r.width, h: r.height };
      });
      await pg.evaluate(([c, z]) => window.__zoomTo(c, z), [C, Z]);
      await pg.waitForTimeout(600);
      const cv = await canvasSize();
      const P = await pg.evaluate(([x, y]) => window.__unproject([x, y]), [cv.w / 2, cv.h * (1 + margin) + 4]);
      const putMoment = (rm) => pg.evaluate(([lon, lat, del]) => new Promise((resolve, reject) => {
        const req = indexedDB.open('chronicles');
        req.onsuccess = () => {
          const tx = req.result.transaction(['moment'], 'readwrite');
          const id = 'audit35-edge';
          const piece = { id, moment_id: id, t: Date.now() - 86_400_000, kind: 'text', file_path: null, body: 'At the edge' };
          if (del) tx.objectStore('moment').delete(id);
          else tx.objectStore('moment').put({ id, walk_id: null, t: piece.t, lat, lon, segment_id: null, piece_ids: [id], pieces: [piece] });
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error);
        };
      }), [P[0], P[1], rm]);
      await putMoment(false);
      try {
        // Chronicle reads its moments when it comes to the front.
        await tabTo(pg, 'navigate');
        await pg.waitForTimeout(800);
        await tabTo(pg, 'chronicle');
        await pg.waitForTimeout(1500);
        await pg.evaluate(([c, z]) => window.__zoomTo(c, z), [C, Z]);
        await pg.waitForTimeout(800);
        const pinHere = () => pg.evaluate(() => {
          const el = [...document.querySelectorAll('.maplibregl-marker[data-ids="audit35-edge"]')].find((e) => !e.closest('[aria-hidden=true]'));
          if (!el) return null;
          const r = el.getBoundingClientRect();
          return { top: Math.round(r.top), bottom: Math.round(r.bottom) };
        });
        const before = await pinHere();
        // South by the margin less 2 px: the view's bottom is just inside the box's south edge, so the bare view never
        // asks for a new box (an exact meeting can tip either way), and the foot lies 6 px below the screen.
        const S = await pg.evaluate(([x, y]) => window.__unproject([x, y]), [cv.w / 2, cv.h / 2 + cv.h * margin - 2]);
        await pg.evaluate(([c, z]) => window.__zoomTo(c, z), [S, Z]);
        await pg.waitForTimeout(800);
        const after = await pinHere();
        const foot = await pg.evaluate((q) => window.__project(q), P);
        await shot(pg, 'qol-audit35-pin-at-edge');
        check(after !== null && foot[1] > cv.y + cv.h && after.top < cv.y + cv.h,
          `tend map audit 35: a pin whose foot is just past the box's edge, its head on screen, is drawn (before the pan ${JSON.stringify(before)}, after ${JSON.stringify(after)}; foot at y ${Math.round(foot[1])}, canvas bottom ${Math.round(cv.y + cv.h)}; margin ${margin})`);
      } finally {
        await putMoment(true);
      }
    })().catch((e) => check(false, `tend map audit 35: ${String(e.message).split('\n')[0]}`));
    await tabTo(pg, 'navigate');
    await pg.waitForTimeout(800);

    // A walk: the start marker goes with the trace; no end marker while it is live.
    await fix(s0);
    await pg.click('[data-testid=start]');
    await pg.waitForURL((u) => u.pathname === `${BASE}/walk`, { timeout: 15000 });
    await fix([s0[0], s0[1] + 0.000002]);
    await pg.waitForTimeout(2500);
    const last = at(-0.5 + 8 * 0.05, -0.5);
    for (let k = 1; k <= 8; k++) {
      await fix(at(-0.5 + k * 0.05, -0.5));
      await pg.waitForTimeout(1000);
    }
    // A step that throws is reported as a failed check, and the scenario goes on (round 3's checks).
    const qstep = async (name, fn) => {
      try {
        await fn();
      } catch (e) {
        check(false, `step ${name}: ${String(e.message).split('\n')[0]}`);
      }
    };
    const capRow = (kind) => pg.evaluate((k) => new Promise((resolve) => {
      const req = indexedDB.open('chronicles');
      req.onsuccess = () => {
        const g = req.result.transaction('moment', 'readonly').objectStore('moment').getAll();
        g.onsuccess = () => resolve(g.result.map((m) => ({ ...m.pieces[0], id: m.id, walk_id: m.walk_id, t: m.t, lat: m.lat, lon: m.lon, segment_id: m.segment_id })).filter((c) => c.kind === k).sort((a, b) => b.t - a.t)[0] ?? null);
      };
    }), kind);
    // A photo's pin shows its small copy, made after the pin was drawn (QL26, QL27); then a note beside it.
    await qstep('qol QL26, QL27', async () => {
      const [chooser] = await Promise.all([pg.waitForEvent('filechooser'), pg.click('[data-testid=cap-photo]')]);
      await chooser.setFiles(path.join(scriptsDir, 'fixtures', 'photo.jpg'));
      // Its editor opens by itself once kept (ME23, decision 0240): closed, the photo kept as taken.
      await pg.waitForSelector('[data-testid=media-editor]', { timeout: 15000 }).catch(() => {});
      await pg.click('[data-testid=edit-close]').catch(() => {});
      await pg.waitForSelector('[data-testid=media-editor]', { state: 'detached', timeout: 5000 }).catch(() => {});
      // Inside the photo's own pin on the walk map (a pin's content may be hidden from screen readers under its label).
      const thumb = pg.locator('.maplibregl-map [aria-label^="Photo, "][aria-label$=". Open"] [data-testid=pin-thumb]');
      await thumb.first().waitFor({ timeout: 20000 }).catch(() => {});
      const row = await capRow('photo');
      const inPin = (await thumb.count()) > 0;
      check((await thumb.count()) === 1 && inPin && row && row.thumb_path && row.thumb_path !== 'none',
        `qol QL26, QL27: the photo's pin shows its small copy once it is made, without a reload (${await thumb.count()} pictures, in its pin ${inPin}, thumb ${row && row.thumb_path})`);
      // tend map audit 31: the pin of one photo says its minutes in (tend map T28), read whole, not only by its kind.
      const photoLabel = await pg.locator('.maplibregl-map [aria-label^="Photo"][aria-label$=". Open"]').first().getAttribute('aria-label').catch(() => null);
      check(/^Photo, (at the start|.+ in)(, with more in this moment)?(, reminder set)?\. Open$/.test(photoLabel ?? ''), `tend map audit 31: a pin of one photo says its minutes in (${photoLabel})`);
    });
    await qstep('qol note', async () => {
      await pg.click('[data-testid=cap-note]');
      await pg.fill('[data-testid=note-input]', 'First words on the corner.');
      await pg.click('[data-testid=note-done]');
      await pg.waitForTimeout(1500);
    });
    await pg.waitForTimeout(2500);
    // Time left beside the distance (QL17, QL18), then End so the trace and its ends show as before.
    let qlNav = null;
    {
      const navLeft = pg.locator('[data-testid=nav-left]');
      await navLeft.waitFor({ timeout: 20000 }).catch(() => {});
      const text = (await navLeft.count()) ? await navLeft.innerText() : '';
      const label = (await navLeft.count()) ? await navLeft.getAttribute('aria-label') : '';
      check(/·\s*(<\s*1|\d+(\s*h\s*\d+)?)\s*min\s*·/.test(text) && /about .* left to /.test(label || ''),
        `qol QL17, QL18: the navigation bar says the time left and its label speaks it (${JSON.stringify(text)}, ${JSON.stringify(label)})`);
      // QL3: the start marker goes with the trace, which steps aside while navigating.
      const navEnds = lonLat(((await attr('data-ends')) ?? '').split('|')[0]);
      qlNav = navEnds ? { at: navEnds, opacity: await pg.locator('[data-trace-opacity]').last().getAttribute('data-trace-opacity'), px: await pixelsAround(navEnds) } : null;
      if (await pg.locator('[data-testid=nav-end]').count()) await pg.click('[data-testid=nav-end]');
      await pg.waitForTimeout(800);
    }
    {
      const ends = await attr('data-ends');
      const [a, b] = (ends ?? '').split('|');
      const startAt = lonLat(a);
      check(ends != null && startAt && mAway(startAt, s0) < 15 && !b,
        `qol QL2, QL4: a live walk marks where it began and has no end marker (data-ends ${JSON.stringify(ends)}, start ${startAt ? mAway(startAt, s0).toFixed(1) : '-'} m from the first fix)`);
      // QL3: drawn above the trace that starts under it (its middle is the marker's white, not the line's
      // green, with its green ring round it); while navigating, neither marker nor trace was drawn.
      const px = startAt ? await pixelsAround(startAt) : null;
      check(qlNav && qlNav.opacity === '0' && qlNav.px.green <= 3 && px && px.white && px.green >= 30,
        `qol QL3: the start marker sits above the trace and goes with it while navigating (navigating: ${JSON.stringify(qlNav && { opacity: qlNav.opacity, ...qlNav.px })}; after End: ${JSON.stringify(px)})`);
      const s5 = await scaleBar();
      await toStop(pg);
      const stop = await pg.locator('[data-testid=stop]').boundingBox();
      check(round(s5) && fits(s5) && s5.box && stop && s5.box.y + s5.box.height <= stop.y + 0.5,
        `qol QL8: the walk screen's scale bar sits clear of its bottom strip (bar bottom ${s5 && s5.box && Math.round(s5.box.y + s5.box.height)}, strip from ${stop && Math.round(stop.y)}; ${describe(s5)})`);
    }
    await shot(pg, 'qol-02-walk');
    // The live walk's compass (no journey reached it, the compass spec's record): the column's top; pressed from the
    // keyboard, it leaves and hands the focus to the button below it (tend map 6).
    {
      const compassW = pg.locator('[data-testid=compass]').filter({ visible: true });
      await pg.evaluate(() => window.__turn(45));
      await pg.waitForTimeout(600);
      const shownW = await compassW.count();
      await shot(pg, 'qol-02a-walk-compass');
      // The button below the compass in this state: Walk me back while it shows, else Recenter while it shows, else the map
      // (tend map audit 7; WB3, the unwalked switch went with decision 0222).
      const expectW = (await pg.locator('[data-testid=walk-back]').filter({ visible: true }).count()) ? 'walk-back'
        : (await pg.locator('[data-testid=recenter]').filter({ visible: true }).count()) ? 'recenter' : 'CANVAS';
      if (shownW) {
        await compassW.first().focus();
        await pg.keyboard.press('Enter');
        await pg.waitForTimeout(1500);
      }
      const focusedW = await pg.evaluate(() => document.activeElement?.getAttribute('data-testid') ?? document.activeElement?.tagName ?? null);
      check(shownW === 1 && (await compassW.count()) === 0 && focusedW === expectW,
        `tend map 6: on the walk, turned, the compass shows; pressed from the keyboard it leaves and the focus goes to the column's next button (shown ${shownW}, focus on ${focusedW}, expected ${expectW}; tend map audit 7)`);
    }
    // tend map 15 (CP4, CP7 on the live walk): turned by two real fingers (following stops: the gesture carries an
    // originalEvent, `__turn` does not), Recenter (following again, still turned), then the compass tapped while the dot
    // moves on: the map goes north and keeps following. Each follow frame's jump cut the compass's ease after one frame,
    // so the map stayed turned. Walked on east and back, so the trace still ends where the photo and the note were kept.
    await qstep('tend map 15', async () => {
      const compassF = pg.locator('[data-testid=compass]').filter({ visible: true });
      const recenter = pg.locator('[data-testid=recenter]').filter({ visible: true });
      let out = 0;
      let back = false;
      const walking = (async () => {
        while (!back) {
          out++;
          await fix(at(-0.5 + (8 + out) * 0.05, -0.5));
          await pg.waitForTimeout(1000);
        }
        for (let k = out - 1; k >= 0; k--) {
          await fix(at(-0.5 + (8 + k) * 0.05, -0.5));
          await pg.waitForTimeout(1000);
        }
      })();
      try {
        // Moving again: the dot glides and the camera follows it frame by frame.
        await pg.waitForTimeout(3500);
        const turned = await twoFingerTurn();
        const stopped = await recenter.count();
        if (stopped) await recenter.first().click();
        await pg.waitForTimeout(800);
        const followingAgain = (await recenter.count()) === 0;
        const turnedStill = Number((await attr('data-bearing')) || 0);
        const shownF = await compassF.count();
        if (shownF) await compassF.first().click();
        await pg.waitForTimeout(1500);
        const north = Number((await attr('data-bearing')) || 0);
        const left = await compassF.count();
        const stillFollowing = (await recenter.count()) === 0;
        // Following after the ease: the camera's middle is on the dot (the glide frames caught it up).
        const off = await pg.evaluate(() => {
          const maps = [...document.querySelectorAll('[data-zoom]')].filter((e) => !e.closest('[aria-hidden=true]'));
          const c = maps[maps.length - 1]?.getAttribute('data-center');
          const d = document.querySelector('[data-testid=walker-puck]')?.getAttribute('data-at');
          return c && d ? [c.split(',').map(Number), d.split(',').map(Number)] : null;
        });
        const offM = off ? mAway(off[0], off[1]) : null;
        check(Math.abs(turned) > 5 && stopped === 1 && followingAgain && Math.abs(turnedStill) > 5 && shownF === 1,
          `tend map 15: on the walk, two fingers turn the map and stop following; Recenter follows again, still turned, with the compass (turned ${turned}, Recenter shown ${stopped}, following again ${followingAgain}, bearing ${turnedStill}, compass ${shownF})`);
        check(Math.abs(north) < 0.5 && left === 0 && stillFollowing && offM != null && offM < 5,
          `tend map 15: following while walking, the compass brings the map north and leaves, and the map keeps following the dot (CP4; bearing ${north}, ${left} compass, following ${stillFollowing}, middle ${offM == null ? '-' : offM.toFixed(1)} m from the dot)`);
      } finally {
        back = true;
        await walking;
      }
    });
    await checkAttribution('the walk screen', 'qol-06-walk-credits-open');

    // Stopped: both ends, and the bar above the card.
    await holdStop();
    {
      const ends = await attr('data-ends');
      const [a, b] = (ends ?? '').split('|');
      const startAt = lonLat(a);
      const endAt = lonLat(b);
      check(startAt && endAt && mAway(startAt, s0) < 15 && mAway(endAt, last) < 15,
        `qol QL2: the replay marks the start and the end of the trace (data-ends ${JSON.stringify(ends)}: start ${startAt ? mAway(startAt, s0).toFixed(1) : '-'} m, end ${endAt ? mAway(endAt, last).toFixed(1) : '-'} m off)`);
      // tend map T16: shape tells the two apart, not colour alone: the start's middle is white (hollow), the end's
      // the walked colour (solid). The pins and the walker are DOM markers over the end, hidden for the read.
      if (startAt && endAt) {
        // The markers come back whatever the read does (tend map audit 8): a read that throws left them all hidden.
        const markersHidden = async (read) => {
          await pg.evaluate(() => document.querySelectorAll('.maplibregl-marker').forEach((m) => { m.style.visibility = 'hidden'; }));
          try { return await read(); } finally {
            await pg.evaluate(() => document.querySelectorAll('.maplibregl-marker').forEach((m) => { m.style.visibility = ''; }));
          }
        };
        const hiddenNow = () => pg.evaluate(() => [...document.querySelectorAll('.maplibregl-marker')].filter((m) => m.style.visibility === 'hidden').length);
        const thrown = await markersHidden(async () => { throw new Error('a read that fails'); }).then(() => false, () => true);
        const left = await hiddenNow();
        // tend map T25: the end read across, 4 to 9 px out from its point.
        const [pxStart, pxEnd] = await markersHidden(async () => [await pixelsAround(startAt), await pixelsAround(endAt, 14, [4, 5, 6, 7, 8, 9])]);
        const leftAfter = await hiddenNow();
        check(thrown && left === 0 && leftAfter === 0,
          `tend map audit 8: after the ends read every marker is visible again, a failed read too (hidden after a throw ${left}, after the read ${leftAfter})`);
        // The walked colour, read from the source (MP11).
        const walked = paletteRgb('walked');
        const nearWalked = (c) => Math.abs(c[0] - walked[0]) + Math.abs(c[1] - walked[1]) + Math.abs(c[2] - walked[2]) <= 60;
        check(pxStart.white && !pxEnd.white && nearWalked(pxEnd.centre),
          `tend map T16: the start is hollow (white middle) and the end solid in the walked colour (start ${JSON.stringify(pxStart.centre)}, end ${JSON.stringify(pxEnd.centre)})`);
        const walkedSrc = paletteRgb('walked');
        const nearSrc = (cc) => !!walkedSrc && Math.abs(cc[0] - walkedSrc[0]) + Math.abs(cc[1] - walkedSrc[1]) + Math.abs(cc[2] - walkedSrc[2]) <= 60;
        check(nearSrc(pxEnd.centre) && pxEnd.radial.some((at) => at.some(nearSrc)), `MP11: the end's centre and ring are COLORS.walked, read from the source (${JSON.stringify(walkedSrc)}; centre ${JSON.stringify(pxEnd.centre)})`);
        // tend map T25 (the owner's yes, Nov 13; decision 0162): the end is a bullseye, so it differs in shape from the
        // walker's solid dot as well as from the hollow start: in each of the four directions from the walked centre, a
        // white band 4 to 6 px out and a walked ring 7 to 9 px out (a pixel's slack for where the point falls). The dot
        // is one navy disc to 9 px, with no band.
        const isWhite = (c) => Math.abs(c[0] - 255) + Math.abs(c[1] - 255) + Math.abs(c[2] - 255) <= 60;
        const dirs = [0, 1, 2, 3].map((k) => pxEnd.radial.map((at) => at[k]));
        const bandWhite = dirs.filter((d) => d.slice(0, 3).some(isWhite)).length;
        const ringWalked = dirs.filter((d) => d.slice(3).some(nearWalked)).length;
        check(nearWalked(pxEnd.centre) && bandWhite === 4 && ringWalked === 4,
          `tend map T25: the end is a bullseye, a walked centre, a white band and a walked outer ring (centre ${JSON.stringify(pxEnd.centre)}, band white ${bandWhite}/4, ring walked ${ringWalked}/4; right, left, below, above from 4 to 9 px ${JSON.stringify(dirs)})`);
      }
      const s6 = await scaleBar();
      // The card: the outermost painted box around Name it.
      const cardTop = await pg.evaluate(() => {
        let el = document.querySelector('[data-testid=to-name]');
        let top = el ? el.getBoundingClientRect().y : NaN;
        for (; el; el = el.parentElement) {
          const bg = getComputedStyle(el).backgroundColor;
          const r = el.getBoundingClientRect();
          if (bg && bg !== 'rgba(0, 0, 0, 0)' && bg !== 'transparent' && r.height > 0 && r.y > innerHeight * 0.2) top = Math.min(top, r.y);
        }
        return top;
      });
      check(round(s6) && fits(s6) && s6.box && s6.box.y + s6.box.height <= cardTop + 0.5,
        `qol QL8: the replay's scale bar sits above the card (bar bottom ${s6 && s6.box && Math.round(s6.box.y + s6.box.height)}, card from ${Math.round(cardTop)}; ${describe(s6)})`);
      const turnedReplay = await twoFingerTurn();
      check(Math.abs(turnedReplay) < 0.5, `tend map 1: the replay's map has no compass, so two fingers never turn it (CP1, decision 0082; bearing ${turnedReplay})`);
    }
    await shot(pg, 'qol-03-replay-card');
    // tend map 13 (decision 0172, O13; amends QL3's placement): the photo and the note were kept where the trace ends, so
    // their pin stands on the end marker; its stalk stops at the marker's edge (11 px above its middle), never inside it.
    // At 390 and at 320.
    await qstep('tend map 13', async () => {
      const footOnEnd = async () => {
        const endAt = lonLat(((await attr('data-ends')) ?? '').split('|')[1]);
        const [ex, ey] = await pg.evaluate((q) => window.__project(q), endAt);
        const feet = await pg.evaluate(() => [...document.querySelectorAll('.maplibregl-marker [data-testid=pin-head]')]
          .filter((h) => !h.closest('[aria-hidden="true"]') && h.getBoundingClientRect().width > 0)
          .map((h) => { const r = h.getBoundingClientRect(); return [r.x + r.width / 2, r.bottom + 8]; }));
        const foot = feet.filter(([x]) => Math.abs(x - ex) < 11).sort((a, b) => Math.abs(a[0] - ex) - Math.abs(b[0] - ex))[0] ?? null;
        return { end: [ex, ey].map(Math.round), foot: foot && foot.map((v) => Math.round(v * 10) / 10), above: foot ? ey - foot[1] : null };
      };
      const at390 = await footOnEnd();
      await pg.setViewportSize({ width: 320, height: 568 });
      await pg.waitForTimeout(1500);
      const at320 = await footOnEnd();
      await shot(pg, 'qol-03b-pin-on-end-320');
      await pg.setViewportSize({ width: 390, height: 844 });
      await pg.waitForTimeout(1500);
      const atEdge = (r) => r.above != null && Math.abs(r.above - 11) <= 1.5;
      check(atEdge(at390) && atEdge(at320),
        `tend map 13: a pin standing on the end stops its stalk at the marker's edge, 11 px above its middle, at 390 and 320 (${JSON.stringify({ at390, at320 })})`);
    });
    await checkAttribution('the replay', 'qol-07-replay-credits-open');
    // QL3: the markers never take a tap: the photo and the note were kept where the trace ends, so their
    // pin stands on the end marker, and a tap there opens it.
    await qstep('qol QL3 tap', async () => {
      const endAt = lonLat(((await attr('data-ends')) ?? '').split('|')[1]);
      const [x, y] = await pg.evaluate((q) => window.__project(q), endAt);
      const hit = await pg.evaluate(([px, py]) => {
        const el = document.elementFromPoint(px, py);
        const pin = el && el.closest('[aria-label$=". Open"]');
        return pin ? pin.getAttribute('aria-label') : el ? el.tagName.toLowerCase() : null;
      }, [x, y - 4]);
      await pg.mouse.click(x, y - 4);
      const opened = await pg.waitForSelector('[data-testid=viewer-close]', { timeout: 5000 }).then(() => true, () => false);
      check(opened && /Open$/.test(hit ?? ''), `qol QL3: a tap on a pin over the end marker opens the pin (${JSON.stringify(hit)}, viewer ${opened})`);
      if (opened) await pg.click('[data-testid=viewer-close]');
      await pg.waitForTimeout(400);
    });

    // A note edited from the replay's viewer reads the new words when opened again (QL24, QL25).
    const openNote = async () => {
      await pg.locator('.maplibregl-map button[data-ids*=","]:not([data-testid=memory-pin]), [aria-label^="Note, "][aria-label$=". Open"]').last().click();
      await pg.waitForSelector('[data-testid=viewer-close]', { timeout: 10000 });
      for (let i = 0; i < 4; i++) {
        if (await pg.locator('[data-testid=viewer-more]').count()) {
          const onNote = await pg.evaluate(() => !!document.querySelector('[data-testid=viewer-close]') && /First words on the corner\.|Edited on the replay\./.test(document.body.innerText));
          if (onNote) {
            // Back keeps what was written (note pages NP9), so the note may read on past its first sentence.
            const shownNote = await pg.locator('text=/^(First words on the corner|Edited on the replay)\./').first().isVisible().catch(() => false);
            if (shownNote) return;
          }
        }
        const next = pg.locator('[aria-label="Next moment"]');
        if (!(await next.count())) return;
        await next.first().click();
        await pg.waitForTimeout(400);
      }
    };
    await qstep('qol QL24, QL25', async () => {
      await openNote();
      // Edit is in the viewer's toolbar (decision 0114).
      const item = pg.locator('[data-testid=viewer-edit-note]');
      await item.waitFor({ timeout: 5000 });
      await item.click();
      const input = pg.locator('[data-testid=note-input]');
      await input.waitFor({ timeout: 5000 });
      const prefilled = (await input.innerText()).trim();
      // A page emptied while open never stores an empty body (note pages NP9): a pause leaves the words as they were.
      await input.fill('');
      await pg.waitForTimeout(1600);
      const kept = await capRow('text');
      const blankRefused = !!kept && kept.body === 'First words on the corner.';
      await input.fill('Edited on the replay.');
      await pg.click('[data-testid=note-done]');
      await pg.waitForTimeout(800);
      const seenNow = await pg.locator('text=Edited on the replay.').first().isVisible().catch(() => false);
      await pg.click('[data-testid=viewer-close]');
      await pg.waitForTimeout(600);
      await openNote();
      const seenAgain = await pg.locator('text=Edited on the replay.').first().isVisible().catch(() => false);
      const row = await capRow('text');
      check(prefilled === 'First words on the corner.' && blankRefused && seenNow && seenAgain && row && row.body === 'Edited on the replay.',
        `qol QL24, QL25: Edit note opens prefilled, refuses blank, and the new words show at once and when opened again (prefilled ${JSON.stringify(prefilled)}, blank refused ${blankRefused}, now ${seenNow}, again ${seenAgain}, stored ${JSON.stringify(row && row.body)})`);
      await pg.click('[data-testid=viewer-close]');
      await pg.waitForTimeout(400);
    });

    // Reactions on the replay's note (RX12, RX15, RX18; they replaced note types, decision 0176): the page's Reaction
    // tool where Type was, the panel in view on a small phone, the viewer's marks, and the pin the note shares with a
    // photo still saying its kinds.
    await qstep('reactions RX12, RX15', async () => {
      await openNote();
      const bare = await pg.locator('[data-testid=capture-viewer] [data-testid=reaction-marks]').count();
      await pg.click('[data-testid=viewer-edit-note]');
      await pg.locator('[data-testid=note-page]').waitFor({ timeout: 5000 });
      const tool = pg.locator('[data-testid=note-reaction-tool]');
      const toolBefore = (await tool.count()) ? await tool.getAttribute('aria-label') : '';
      const typeTool = await pg.locator('[data-testid=note-type-row]').count();
      if (await tool.count()) await tool.click();
      const pressed = (await tool.count()) ? await tool.getAttribute('aria-pressed') : null;
      const picks = await pg.locator('[data-testid=reaction-panel] [data-testid^=reaction-pick-]').count();
      // note-types audit 9, carried: on a small phone with the panel open, the panel and the page's bar stay in view.
      const vp = pg.viewportSize();
      await pg.setViewportSize({ width: 320, height: 520 });
      await pg.waitForTimeout(500);
      const inView = await pg.evaluate(() => {
        const m = document.querySelector('[data-testid=reaction-panel]')?.getBoundingClientRect();
        const b = document.querySelector('[data-testid=note-bar]').getBoundingClientRect();
        return { top: m ? Math.round(m.top) : -1, right: m ? Math.round(m.right) : 9999, barBottom: Math.round(b.bottom), h: window.innerHeight, w: window.innerWidth };
      });
      await shot(pg, 'qol-06-reaction-panel-320');
      await pg.setViewportSize(vp);
      await pg.waitForTimeout(400);
      await pg.click('[data-testid=reaction-pick-idea]').catch(() => null);
      await pg.waitForTimeout(500);
      const toolAfter = (await tool.count()) ? await tool.getAttribute('aria-label') : '';
      await pg.click('[data-testid=note-done]');
      await pg.waitForTimeout(800);
      const marks = await pg.locator('[data-testid=capture-viewer] [data-testid=reaction-marks]').getAttribute('aria-label').catch(() => null);
      const nameStyle = await pg.evaluate(() => {
        const el = document.querySelector('[data-testid=capture-viewer] [data-testid=reaction-marks] [data-testid=reaction-name]');
        if (!el) return null;
        const st = getComputedStyle(el);
        return { color: st.color, size: parseFloat(st.fontSize) };
      });
      await shot(pg, 'qol-07-reaction-on-the-note');
      await pg.click('[data-testid=viewer-close]');
      await pg.waitForTimeout(600);
      // The note shares its pin with the photo: a pin of several says its kinds (tend map T14) and wears no bubbles (RX19).
      const several = await pg.$$eval('.maplibregl-map button[data-ids*=","]:not([data-testid=memory-pin])', (es) => es.map((e) => ({
        label: e.getAttribute('aria-label'), kinds: e.querySelectorAll('[data-testid=pin-kind]').length, digits: /\d/.test(e.textContent || ''), bubbles: e.querySelectorAll('[data-testid=pin-reaction]').length,
      })));
      const pin = several.filter((p) => /^A photo and a note, (at the start|.+ minutes? in)\. Open$/.test(p.label) && p.kinds === 2 && !p.digits && p.bubbles === 0).length;
      check(bare === 0 && typeTool === 0 && toolBefore === 'Reaction, none' && picks === 8 && toolAfter === 'Reaction, Idea' && pressed === 'true',
        `RX12: the note page's Reaction tool, where Type was, opens the eight and shows the choice (${JSON.stringify({ bare, typeTool, toolBefore, picks, toolAfter, pressed })})`);
      check(inView.top >= 0 && inView.barBottom <= inView.h && inView.right <= inView.w, `note-types audit 9, carried: at 320 x 520 the reactions and the page's bar stay in view (${JSON.stringify(inView)})`);
      check(marks === 'Idea' && !!nameStyle && nameStyle.color === 'rgb(29, 36, 48)' && nameStyle.size >= 14,
        `RX15: the viewer shows the note's reaction under its info line, its name in ink at 14 px or more (${JSON.stringify({ marks, nameStyle })})`);
      check(pin >= 1, `RX19, tend map T14: the pin that holds the note and a photo says its two kinds, fanned, no numeral, no bubbles (${JSON.stringify(several)})`);
      // Back to none, so the steps after this one meet the note as before.
      await openNote();
      await pg.click('[data-testid=viewer-edit-note]');
      await pg.locator('[data-testid=note-reaction-tool]').click().catch(() => null);
      await pg.click('[data-testid=reaction-pick-idea]').catch(() => null);
      await pg.click('[data-testid=note-done]').catch(() => null);
      await pg.waitForTimeout(600);
      const cleared = await pg.locator('[data-testid=capture-viewer] [data-testid=reaction-marks]').count();
      check(cleared === 0, `RX5: choosing the chosen reaction again clears it (${cleared})`);
      await pg.click('[data-testid=viewer-close]').catch(() => null);
      await pg.waitForTimeout(400);
    });

    // tend chronicle 1: Escape with the @ picker open closes the picker alone; the editor keeps what was typed,
    // the @ as typed (RF1), as Escape steps out of the Rename editor before its sheet (QL22).
    await qstep('tend chronicle 1', async () => {
      await openNote();
      await pg.click('[data-testid=viewer-edit-note]');
      const input = pg.locator('[data-testid=note-input]');
      await input.waitFor({ timeout: 5000 });
      await input.click();
      await input.press('End');
      await pg.keyboard.type(' and @');
      await pg.waitForSelector('[data-testid=moment-picker]', { timeout: 5000 });
      await pg.waitForTimeout(800);
      await shot(pg, 'qol-05-note-mention');
      await pg.keyboard.press('Escape');
      await pg.waitForTimeout(600);
      const after = {
        picker: await pg.locator('[data-testid=moment-picker]').count(),
        editor: await pg.locator('[data-testid=note-page]').count(),
        text: (await pg.locator('[data-testid=note-input]').count()) ? (await input.innerText()).trim() : null,
      };
      check(after.picker === 0 && after.editor === 1 && after.text === 'Edited on the replay. and @',
        `tend chronicle 1: Escape closes the @ picker alone, and the note editor keeps its words (${JSON.stringify(after)})`);
      if (after.editor) await pg.click('[data-testid=note-done]');
      await pg.waitForTimeout(300);
      if (await pg.locator('[data-testid=viewer-close]').count()) await pg.click('[data-testid=viewer-close]');
      await pg.waitForTimeout(400);
    });

    // The reminder bell on the replay's pin (RB1, RB5, RB6, RB7): Remind me here puts it on the same
    // pin element at once (reminder-bell audit 3), and Stop takes it off.
    await qstep('qol RB1, RB5, RB6, RB7', async () => {
      const bells = () => pg.locator('[data-ids] [data-testid=pin-reminder]').count();
      const before = await bells();
      await openNote();
      await pg.evaluate(() => document.querySelectorAll('[data-ids]').forEach((e) => { e.__beforeBell = true; }));
      await pg.click('[data-testid=viewer-more]');
      await pg.click('[data-testid=viewer-remind]');
      await pg.click('[data-testid=remind-save]');
      await pg.waitForSelector('[data-testid=capture-meta] >> text=/Reminder set/', { timeout: 5000 });
      await pg.waitForSelector('[data-ids] [data-testid=pin-reminder]', { timeout: 5000 }).catch(() => null);
      const belled = pg.locator('[data-ids]:has([data-testid=pin-reminder])');
      const set = { n: await belled.count(), kept: await belled.evaluateAll((els) => els.every((e) => e.__beforeBell === true)), label: (await belled.count()) ? await belled.first().getAttribute('aria-label') : '' };
      await pg.click('[data-testid=viewer-more]');
      await pg.click('[data-testid=viewer-remind]');
      await pg.click('[data-testid=remind-stop]');
      await pg.waitForFunction(() => !document.querySelector('[data-testid=pin-reminder]'), null, { timeout: 5000 }).catch(() => null);
      const after = await bells();
      check(before === 0 && set.n === 1 && set.kept && /reminder set\. Open$/.test(set.label) && after === 0,
        `qol RB1, RB5, RB6, RB7: the replay's note pin wears the bell once reminded, on the same element, says so, and loses it on Stop (before ${before}, set ${JSON.stringify(set)}, after ${after})`);
      await pg.click('[data-testid=viewer-close]');
      await pg.waitForTimeout(400);
    });

    // Chronicle: the walks list under this month's header (QL28); the walk renamed from its row (QL22, QL23).
    await qstep('qol QL22, QL23, QL28', async () => {
      await pg.click('[data-testid=not-now]');
      await h.mapUp(pg);
      await pg.waitForSelector('[data-testid=home-sheet]', { timeout: 15000 });
      await pg.waitForTimeout(800);
      await drawerTo(pg, 'half', 'sheet-drag');
      await pg.waitForSelector('[data-testid=walk-row]', { timeout: 10000 });
      const month = await pg.evaluate(() => new Date().toLocaleDateString(undefined, { month: 'long' }));
      // The text itself (a style may set it in capitals on screen).
      const headers = await shown('month-header').allTextContents();
      const role = (await shown('month-header').count()) ? await shown('month-header').first().getAttribute('role') : null;
      check(headers.length === 1 && headers[0] === month && role === 'heading',
        `qol QL28: the walks list sits under this month's header (${JSON.stringify(headers)}, role ${role})`);
      await pg.locator('[data-testid=walk-more]').first().click();
      await pg.waitForSelector('[data-testid=action-rename]', { timeout: 10000 });
      const first = pg.locator('[data-testid=walk-actions] [role=button]').first();
      const firstIsRename = (await first.getAttribute('data-testid')) === 'action-rename';
      await pg.click('[data-testid=action-rename]');
      const title = pg.locator('[data-testid=rename-title]');
      await title.waitFor({ timeout: 5000 });
      const prefilled = await title.inputValue();
      await title.fill('Fox Point at dusk');
      await pg.fill('[data-testid=rename-epilogue]', 'The harbour went pink.');
      await pg.click('[data-testid=rename-save]');
      await pg.waitForSelector('[data-testid=walk-actions]', { state: 'detached', timeout: 5000 }).catch(() => {});
      await pg.waitForTimeout(600);
      const rows = (await pg.locator('[data-testid=walk-row]').allInnerTexts()).join(' | ');
      const stored = await pg.evaluate(() => new Promise((resolve) => {
        const req = indexedDB.open('chronicles');
        req.onsuccess = () => {
          const g = req.result.transaction('walk', 'readonly').objectStore('walk').getAll();
          g.onsuccess = () => resolve(g.result.map((w) => ({ title: w.title, epilogue: w.epilogue })));
        };
      }));
      check(firstIsRename && prefilled.length > 0 && /Fox Point at dusk/.test(rows) && /The harbour went pink\./.test(rows)
        && stored.some((w) => w.title === 'Fox Point at dusk' && w.epilogue === 'The harbour went pink.'),
        `qol QL22, QL23: Rename is first in the walk's More, prefilled, and the row shows the new name at once (first ${firstIsRename}, prefilled ${JSON.stringify(prefilled)}, rows ${JSON.stringify(rows)})`);
      await shot(pg, 'qol-04-chronicle-renamed');
    });

    // tend chronicle 6: the walk's More and its Rename editor are pictured for the review (ui-patterns, "How it
    // is checked": a shot for each state, a menu or sheet open included).
    await qstep('tend chronicle 6', async () => {
      await pg.locator('[data-testid=walk-more]').first().click();
      await pg.waitForSelector('[data-testid=action-rename]', { timeout: 10000 });
      await pg.waitForTimeout(800);
      await shot(pg, 'qol-04a-walk-actions');
      await pg.click('[data-testid=action-rename]');
      await pg.locator('[data-testid=rename-title]').waitFor({ timeout: 5000 });
      await pg.waitForTimeout(800);
      await shot(pg, 'qol-04b-rename-editor');
      await pg.click('[data-testid=rename-cancel]');
      await pg.waitForSelector('[data-testid=walk-actions]', { timeout: 5000 });
      await pg.click('[data-testid=actions-cancel]');
      await pg.waitForSelector('[data-testid=walk-actions]', { state: 'detached', timeout: 5000 });
      check(true, 'tend chronicle 6: the walk\'s More and its Rename editor are pictured');
    });

    // inbox T2: the editor opens weeks after the walk as often as just after it, so its line asks for words, not for a
    // feeling still fresh; the first replay keeps its own (chronicle journey). Its own step, which closes the editor
    // whatever it finds, so a failure is named for itself and leaves nothing open (tend chronicle audit 2).
    await qstep('tend chronicle T2', async () => {
      await pg.locator('[data-testid=walk-more]').first().click();
      await pg.click('[data-testid=action-rename]');
      await pg.locator('[data-testid=rename-title]').waitFor({ timeout: 5000 });
      try {
        const lineLabel = await pg.evaluate(() => ({
          shown: document.getElementById('rename-epilogue-label')?.textContent ?? '',
          spoken: document.querySelector('[data-testid=rename-epilogue]')?.getAttribute('aria-label') ?? '',
        }));
        check(lineLabel.shown === 'One line, in your own words' && lineLabel.spoken === 'One line, in your own words',
          `tend chronicle T2: Rename's line reads "One line, in your own words", shown and spoken (${JSON.stringify(lineLabel)})`);
      } finally {
        // tend chronicle audit 2: the editor and its menu close whatever the check found.
        await pg.click('[data-testid=rename-cancel]').catch(() => {});
        await pg.click('[data-testid=actions-cancel]').catch(() => {});
        await pg.waitForSelector('[data-testid=walk-actions]', { state: 'detached', timeout: 5000 });
      }
    });

    // tend chronicle 4: Escape steps out of the Rename editor to the walk's menu, and a second Escape closes the
    // menu, never one Escape for both (QL22: "Escape, Back and the backdrop step out of the editor before the sheet").
    await qstep('tend chronicle 4', async () => {
      await pg.locator('[data-testid=walk-more]').first().click();
      await pg.click('[data-testid=action-rename]');
      await pg.locator('[data-testid=rename-title]').waitFor({ timeout: 5000 });
      await pg.waitForTimeout(800);
      await pg.keyboard.press('Escape');
      await pg.waitForTimeout(600);
      const once = { editor: await pg.locator('[data-testid=rename-editor]').count(), menu: await pg.locator('[data-testid=walk-actions]').count() };
      await pg.keyboard.press('Escape');
      await pg.waitForTimeout(600);
      const twice = { menu: await pg.locator('[data-testid=walk-actions]').count(), sheet: await pg.locator('[data-testid=walk-row]').count() };
      check(once.editor === 0 && once.menu === 1 && twice.menu === 0 && twice.sheet > 0,
        `tend chronicle 4: Escape steps out of the Rename editor to the walk's menu, then closes the menu (${JSON.stringify({ once, twice })})`);
      if (twice.menu) await pg.click('[data-testid=actions-cancel]');
    });

    // tend chronicle audit 2: Escape pressed while the walk's More is still fading in closes it, as it did before
    // tend chronicle 4 (the Modal sends Escape only once its fade has ended).
    await qstep('tend chronicle audit 2', async () => {
      await pg.locator('[data-testid=walk-more]').first().click();
      await pg.waitForSelector('[data-testid=walk-actions]', { timeout: 5000 });
      await pg.keyboard.press('Escape');
      await pg.waitForTimeout(800);
      const left = { menu: await pg.locator('[data-testid=walk-actions]').count(), sheet: await pg.locator('[data-testid=walk-row]').count() };
      check(left.menu === 0 && left.sheet > 0, `tend chronicle audit 2: Escape during the menu's fade-in closes it, and only it (${JSON.stringify(left)})`);
      if (left.menu) await pg.click('[data-testid=actions-cancel]');
    });

    // tend chronicle 8: the sheet's Walks and Days segments are 44 px targets (X0, docs/research/ui-references.md).
    await qstep('tend chronicle 8', async () => {
      const sizes = await Promise.all(['sheet-walks', 'sheet-days'].map((id) => shown(id).first().boundingBox().then((b) => b && Math.round(b.height))));
      check(sizes.every((h) => h >= 44), `tend chronicle 8: the sheet's Walks and Days are 44 px tall at least (${JSON.stringify(sizes)})`);
    });

    // tend chronicle 5: the title's return key (Next) goes on to the line, in Rename as in the first replay's name.
    await qstep('tend chronicle 5', async () => {
      await pg.locator('[data-testid=walk-more]').first().click();
      await pg.click('[data-testid=action-rename]');
      await pg.locator('[data-testid=rename-title]').waitFor({ timeout: 5000 });
      await pg.waitForTimeout(800);
      await pg.locator('[data-testid=rename-title]').press('Enter');
      await pg.waitForTimeout(300);
      const focused = await pg.evaluate(() => document.activeElement?.getAttribute('data-testid') ?? null);
      check(focused === 'rename-epilogue', `tend chronicle 5: Next in Rename's title goes on to the line (focus on ${focused})`);
      await pg.click('[data-testid=rename-cancel]');
      await pg.click('[data-testid=actions-cancel]');
      await pg.waitForSelector('[data-testid=walk-actions]', { state: 'detached', timeout: 5000 });
    });

    // tend chronicle 9 (decision 0172, O17): a tap outside or Escape with changed words in Rename asks first, in the
    // media editor's words; Escape on the ask keeps editing, Discard steps out to the menu with nothing stored, and
    // words left as they opened close at once. Pictured at 320 px with the ask open.
    await qstep('tend chronicle 9', async () => {
      const vp = pg.viewportSize();
      await pg.setViewportSize({ width: 320, height: 640 });
      const storedTitles = () => pg.evaluate(() => new Promise((resolve) => {
        const req = indexedDB.open('chronicles');
        req.onsuccess = () => {
          const g = req.result.transaction('walk', 'readonly').objectStore('walk').getAll();
          g.onsuccess = () => resolve(g.result.map((w) => w.title).sort());
        };
      }));
      const state = async () => ({
        ask: await pg.locator('[data-testid=rename-ask]').count(),
        editor: await pg.locator('[data-testid=rename-editor]').count(),
        menu: await pg.locator('[data-testid=walk-actions]').count(),
        askText: (await pg.locator('[data-testid=rename-ask]').allInnerTexts()).join(' | '),
        title: (await pg.locator('[data-testid=rename-title]').count()) ? await pg.locator('[data-testid=rename-title]').inputValue() : null,
      });
      try {
        const before = await storedTitles();
        await pg.locator('[data-testid=walk-more]').first().click();
        await pg.click('[data-testid=action-rename]');
        await pg.locator('[data-testid=rename-title]').waitFor({ timeout: 5000 });
        await pg.waitForTimeout(800);
        await pg.locator('[data-testid=rename-title]').fill('A name half typed');
        // The backdrop, above the sheet.
        await pg.mouse.click(160, 30);
        await pg.waitForTimeout(400);
        const tapped = await state();
        await shot(pg, 'qol-04c-rename-ask-320');
        await pg.keyboard.press('Escape');
        await pg.waitForTimeout(400);
        const kept = await state();
        await pg.keyboard.press('Escape');
        await pg.waitForTimeout(400);
        const escaped = await state();
        await pg.click('[data-testid=rename-discard]');
        await pg.waitForTimeout(400);
        const discarded = await state();
        const after = await storedTitles();
        // Opened again and left as it was: a tap outside steps out at once.
        await pg.click('[data-testid=action-rename]');
        await pg.locator('[data-testid=rename-title]').waitFor({ timeout: 5000 });
        await pg.waitForTimeout(800);
        await pg.mouse.click(160, 30);
        await pg.waitForTimeout(400);
        const unchanged = await state();
        check(tapped.ask === 1 && tapped.editor === 1 && tapped.title === 'A name half typed'
          && /Discard these edits\?/.test(tapped.askText) && /Keep editing/.test(tapped.askText) && /Discard$/.test(tapped.askText.trim())
          && kept.ask === 0 && kept.editor === 1 && kept.title === 'A name half typed'
          && escaped.ask === 1 && escaped.editor === 1
          && discarded.editor === 0 && discarded.menu === 1 && JSON.stringify(after) === JSON.stringify(before)
          && unchanged.ask === 0 && unchanged.editor === 0 && unchanged.menu === 1,
          `tend chronicle 9: a tap outside or Escape with changed words asks first, Escape keeps editing, Discard stores nothing, unchanged words close at once (${JSON.stringify({ tapped, kept, escaped, discarded, unchanged, before, after })})`);
      } finally {
        await pg.click('[data-testid=rename-discard]', { timeout: 1000 }).catch(() => {});
        await pg.click('[data-testid=rename-cancel]', { timeout: 1000 }).catch(() => {});
        await pg.click('[data-testid=actions-cancel]', { timeout: 1000 }).catch(() => {});
        await pg.waitForSelector('[data-testid=walk-actions]', { state: 'detached', timeout: 5000 }).catch(() => {});
        if (vp) await pg.setViewportSize(vp);
      }
    });

    // tend chronicle audit 5: Enter (a phone's Done) in the line while the ask shows is Keep editing, never a hidden
    // Save: the ask goes, the editor keeps the words, and nothing is stored. Escape here is pressed with the focus in
    // the changed field.
    await qstep('tend chronicle audit 5', async () => {
      const titles = () => pg.evaluate(() => new Promise((resolve) => {
        const req = indexedDB.open('chronicles');
        req.onsuccess = () => {
          const g = req.result.transaction('walk', 'readonly').objectStore('walk').getAll();
          g.onsuccess = () => resolve(g.result.map((w) => [w.title, w.epilogue]).sort());
        };
      }));
      try {
        const before = await titles();
        await pg.locator('[data-testid=walk-more]').first().click();
        await pg.click('[data-testid=action-rename]');
        await pg.locator('[data-testid=rename-epilogue]').waitFor({ timeout: 5000 });
        await pg.waitForTimeout(800);
        const line = pg.locator('[data-testid=rename-epilogue]');
        await line.fill('Words not yet kept');
        await line.press('Escape');
        await pg.waitForTimeout(400);
        const asked = await pg.locator('[data-testid=rename-ask]').count();
        await line.press('Enter');
        await pg.waitForTimeout(600);
        const after = {
          ask: await pg.locator('[data-testid=rename-ask]').count(),
          editor: await pg.locator('[data-testid=rename-editor]').count(),
          save: await pg.locator('[data-testid=rename-save]').count(),
          line: (await line.count()) ? await line.inputValue() : null,
        };
        const stored = await titles();
        check(asked === 1 && after.ask === 0 && after.editor === 1 && after.save === 1 && after.line === 'Words not yet kept'
          && JSON.stringify(stored) === JSON.stringify(before),
          `tend chronicle audit 5: Enter while Rename asks keeps editing and stores nothing (${JSON.stringify({ asked, after, before, stored })})`);
      } finally {
        await pg.click('[data-testid=rename-cancel]', { timeout: 1000 }).catch(() => {});
        await pg.click('[data-testid=rename-discard]', { timeout: 1000 }).catch(() => {});
        await pg.click('[data-testid=actions-cancel]', { timeout: 1000 }).catch(() => {});
        await pg.waitForSelector('[data-testid=walk-actions]', { state: 'detached', timeout: 5000 }).catch(() => {});
      }
    });
    await c.close();

    // tend map 3 at 320 px: the credits stay reachable, and open over no control, on every map of a narrow phone.
    {
      const { c: c3, pg: p3 } = await freshPage('qol-320');
      await p3.setViewportSize({ width: 320, height: 700 });
      const fix3 = (p) => c3.setGeolocation({ longitude: p[0], latitude: p[1], accuracy: 6 });
      await fix3(s0);
      await p3.goto(navUrl);
      await p3.waitForSelector('[data-testid=start]');
      await p3.waitForTimeout(2500);
      await creditsCheck(p3, 'Navigate at 320', 'qol-08-ready-credits-open-320');
      await p3.click('[data-testid=start]');
      await p3.waitForURL((u) => u.pathname === `${BASE}/walk`, { timeout: 15000 });
      // Past the empty-walk threshold (15 m of spread, decision 0187), so Stop plays this walk's replay.
      for (let k = 1; k <= 8; k++) {
        await fix3(at(-0.5 + k * 0.05, -0.5));
        await p3.waitForTimeout(900);
      }
      await p3.waitForTimeout(1500);
      await creditsCheck(p3, 'the walk screen at 320', 'qol-09-walk-credits-open-320');
      await toStop(p3);
      const sb = await p3.locator('[data-testid=stop]').boundingBox();
      await p3.mouse.move(sb.x + sb.width / 2, sb.y + sb.height / 2);
      await p3.mouse.down();
      await p3.waitForTimeout(1100);
      await p3.mouse.up();
      await p3.waitForURL(/replay/, { timeout: 30000 });
      await p3.waitForSelector('[data-testid=skip]', { timeout: 30000 });
      await p3.click('[data-testid=skip]');
      await p3.waitForSelector('[data-testid=to-name]', { timeout: 30000 });
      await p3.waitForTimeout(1200);
      await creditsCheck(p3, 'the replay at 320', 'qol-10-replay-credits-open-320');
      await p3.goto(navUrl);
      await p3.waitForTimeout(2500);
      await tabTo(p3, 'explore');
      await p3.waitForTimeout(2500);
      await creditsCheck(p3, 'Explore at 320', 'qol-11-explore-credits-open-320');
      await tabTo(p3, 'chronicle');
      await p3.waitForTimeout(2500);
      await creditsCheck(p3, 'Chronicle at 320');
      await c3.close();
    }

    // tend map T17 (decision 0154): a refused location is a quiet notice in ink, never the red fault, in the owner's words,
    // every word of it on screen; and with no fix and no tiles drawn, no scale bar over the blank world ("2,000 km").
    // tend walk-screen 4 (decision 0172, O19): the browser's or the phone's settings, on Locate's line and Start's.
    const T17_WORDS = 'Location is off for this site. Turn it on in your browser’s or your phone’s settings to see where you are.';
    // tend explore audit 9: the empty card's line while location is blocked (the owner, in person, Nov 14).
    const BLOCKED_WORDS = 'Location is off. Turn it on in your browser’s or your phone’s settings to see the areas around you.';
    // tend recording T26 (decision 0162): Start's refusal, Locate's line with its own end.
    const T26_WORDS = 'Location is off for this site. Turn it on in your browser’s or your phone’s settings to record a walk.';
    // The region's text as written, the zero-width space a repeat adds kept (tend recording audit 4).
    const rawSaid = (page, id) => page.evaluate((id) => [...document.querySelectorAll(`[data-testid=${id}]`)].map((e) => e.textContent), id);
    // tend explore T79: what Explore's title card says: the title, whether a subtitle is drawn, and all its words.
    const exploreHeadingOf = (page) => page.evaluate(() => ({
      title: document.querySelector('[data-testid=explore-area]')?.textContent ?? null,
      subtitle: document.querySelectorAll('[data-testid=explore-subtitle]').length,
      text: document.querySelector('[data-testid=atlas-title]')?.textContent ?? '',
    }));
    const saidIn = (page, id) => page.evaluate((id) => [...document.querySelectorAll(`[data-testid=${id}]`)].map((e) => ({ live: e.getAttribute('aria-live'), text: e.textContent.replace(/\u200B/g, '') })), id);
    // The quiet notice holding `words`, read from the page: its role and live region, its colours, and each line of its
    // words from the browser's own line boxes (getClientRects), none cut.
    const readNotice = (page, words) => page.evaluate((words) => {
      const shown = (el) => !el.closest('[aria-hidden=true]') && el.getBoundingClientRect().width > 0;
      const banner = [...document.querySelectorAll('[data-testid=lift-in]')].filter(shown).find((b) => b.innerText.includes(words));
      const bars = [...document.querySelectorAll('[data-testid=scale-bar]')].filter((b) => b.getBoundingClientRect().width > 0).map((b) => b.innerText);
      if (!banner) return { banner: null, bars, texts: [...document.querySelectorAll('[data-testid=lift-in]')].map((b) => b.innerText) };
      const text = [...banner.querySelectorAll('div')].find((d) => d.innerText.trim() === words && !d.querySelector('div'));
      const box = banner.getBoundingClientRect();
      // Each line of the words, from the browser's own line boxes: none cut by the banner or the screen's edge.
      const range = document.createRange();
      if (text) range.selectNodeContents(text);
      const lines = text ? [...range.getClientRects()].filter((q) => q.width > 0) : [];
      const cut = lines.filter((q) => q.left < box.left - 0.5 || q.right > box.right + 0.5 || q.top < box.top - 0.5 || q.bottom > box.bottom + 0.5 || q.right > window.innerWidth || q.left < 0);
      const textColor = text ? getComputedStyle(text).color : null;
      return {
        banner: { role: banner.getAttribute('role'), live: banner.getAttribute('aria-live'), bg: getComputedStyle(banner).backgroundColor, color: textColor },
        lines: lines.length,
        cut: cut.length,
        bars,
      };
    }, words);
    const isQuiet = (b) => !!b && b.role !== 'alert' && b.live === 'polite' && b.bg === 'rgb(255, 247, 230)' && b.color !== 'rgb(180, 35, 24)';
    const deniedNotice = async (page, where, { blank }) => {
      const seen = await readNotice(page, T17_WORDS);
      const b = seen.banner;
      // The error banner is #fdecea with the danger red's text; the quiet notice is the app's notice, dark amber on cream (#fff7e6).
      check(isQuiet(b) && seen.lines >= 1 && seen.cut === 0,
        `tend map T17: ${where}, Locate refused says "${T17_WORDS}" as a quiet notice, not an alert in red, every line whole (${JSON.stringify(seen)})`);
      if (blank) check(seen.bars.length === 0, `tend map T17: ${where}, with no fix and no tiles drawn, no scale bar over a blank world (${JSON.stringify(seen.bars)})`);
      else check(seen.bars.length === 1, `tend map T17: ${where}, with no fix but the tiles drawn, the scale bar stays (${JSON.stringify(seen.bars)})`);
    };

    // Location denied (QL19): a browser that refuses position requests. The "Not recording" chip is a
    // button that brings the recorder's notice back after it was dismissed.
    {
      const { c: c2, pg: pg2 } = await freshPage('qol-denied', { permissions: [] });
      await pg2.goto(navUrl);
      await pg2.waitForSelector('[data-testid=start]');
      // QL21: Navigate's own fix as it comes to the front is refused, quietly: no banner, no chip. Locate
      // is the loud path: its tap says why.
      const deniedSaid = () => pg2.getByText(/Location is off for this site|Couldn.t find your position/).count();
      await pg2.waitForTimeout(3000);
      const quiet = { banners: await deniedSaid(), chip: await pg2.locator('[data-testid=status-chip]').count() };
      await pg2.locator('xpath=//*[@data-testid="locate"][not(ancestor::*[@aria-hidden="true"])]').first().click();
      await pg2.waitForTimeout(2500);
      const loud = await deniedSaid();
      await shot(pg2, 'qol-13-locate-denied');
      check(quiet.banners === 0 && quiet.chip === 0 && loud >= 1,
        `qol QL21: denied, Navigate's own fix on focus stays quiet; Locate says why (on focus ${JSON.stringify(quiet)}, after Locate ${loud})`);
      // The fake streets draw at the world's zoom (a speck): tiles drawn, so the bar stays.
      await deniedNotice(pg2, 'Navigate at 390', { blank: false });
      for (let i = 0; i < 4 && (await pg2.locator('[data-testid=banner-dismiss]').count()); i++) {
        await pg2.locator('[data-testid=banner-dismiss]').first().click();
        await pg2.waitForTimeout(300);
      }
      await pg2.waitForTimeout(800);
      // tend recording T26 (decision 0162): Start refused says Locate's line with its own end, quietly, in the same slot,
      // and the polite region kept on screen says it to a screen reader (as tend map audit 12).
      await pg2.click('[data-testid=start]');
      await pg2.waitForTimeout(3000);
      const startSeen = await readNotice(pg2, T26_WORDS);
      const startSaid = await saidIn(pg2, 'ready-said');
      await shot(pg2, 'qol-13b-start-denied');
      check(isQuiet(startSeen.banner) && startSeen.lines >= 1 && startSeen.cut === 0 && startSaid.length === 1 && startSaid[0].text === T26_WORDS
        && (await pg2.getByText(/Location permission was denied/).count()) === 0,
        `tend recording T26: Navigate at 390, Start refused says "${T26_WORDS}" as a quiet notice, not an alert in red, every line whole, and the live region says it (${JSON.stringify({ ...startSeen, said: startSaid })})`);
      // tend walk-screen audit 2 (the review's auditor 1): a refused Start has no walk, so location given back after it
      // records nothing: no position is stored, and no walk opens.
      await c2.grantPermissions(['geolocation']);
      for (let j = 1; j <= 3; j++) {
        const p = at(-0.5, -0.5 + j * 0.01);
        await c2.setGeolocation({ longitude: p[0], latitude: p[1], accuracy: 6 });
        await pg2.waitForTimeout(1000);
      }
      const afterStart = await pg2.evaluate(() => new Promise((resolve) => {
        const req = indexedDB.open('chronicles');
        req.onsuccess = () => {
          const tx = req.result.transaction(['trace_point', 'walk'], 'readonly');
          const f = tx.objectStore('trace_point').count();
          const w = tx.objectStore('walk').getAll();
          tx.oncomplete = () => resolve({ fixes: f.result, open: w.result.filter((x) => x.open).length });
        };
      }));
      check(afterStart.fixes === 0 && afterStart.open === 0,
        `tend walk-screen audit 2: after a refused Start, location given back stores no position and opens no walk (${JSON.stringify(afterStart)})`);
      await c2.close();
    }

    // QL19 and tend recording T26: a walk whose location is refused once it is open (permission taken back, the page
    // reloaded) shows the "Not recording" chip, a button whose tap brings the recorder's quiet notice back after a
    // dismissal, in Start's words; the walk's live region says it. At 390 and 320.
    for (const [w, hgt] of [[390, 844], [320, 700]]) {
      const { c: c5, pg: pg5 } = await freshPage(`qol-denied-walk-${w}`);
      // The page's visibility, faked (as `hidden`), so a return to the front can be made (tend walk-screen 2).
      await c5.addInitScript(() => {
        window.__vis = 'visible';
        Object.defineProperty(document, 'visibilityState', { get: () => window.__vis });
        Object.defineProperty(document, 'hidden', { get: () => window.__vis === 'hidden' });
      });
      await pg5.setViewportSize({ width: w, height: hgt });
      await pg5.goto(navUrl);
      await pg5.waitForSelector('[data-testid=start]');
      await pg5.waitForTimeout(1500);
      await pg5.click('[data-testid=start]');
      await pg5.waitForSelector('[data-testid=walk-minimize]', { timeout: 20000 });
      await pg5.waitForTimeout(1500);
      await c5.clearPermissions();
      await pg5.reload();
      const chip = pg5.locator('[data-testid=status-chip]');
      await chip.waitFor({ timeout: 20000 }).catch(() => {});
      await pg5.waitForTimeout(1500);
      const notice = () => pg5.locator('[data-testid=lift-in]', { hasText: T26_WORDS });
      const firstSeen = await readNotice(pg5, T26_WORDS);
      const firstSaid = await saidIn(pg5, 'walk-said');
      await shot(pg5, `qol-13c-walk-not-recording-${w}`);
      const dismiss = pg5.locator('[data-testid=banner-dismiss]');
      if (await dismiss.count()) await dismiss.first().click();
      await pg5.waitForTimeout(400);
      const gone = (await notice().count()) === 0;
      const goneSaid = await saidIn(pg5, 'walk-said');
      if (await chip.count()) await chip.first().click();
      await pg5.waitForTimeout(600);
      const back = await notice().count();
      const backSaid = await saidIn(pg5, 'walk-said');
      check((await chip.count()) === 1 && (await chip.first().getAttribute('role')) === 'button' && (await chip.first().getAttribute('aria-label')) === 'Not recording. Why?' && !!firstSeen.banner && gone && back === 1,
        `qol QL19: ${w}, denied, the Not recording chip is a button whose tap brings the notice back (first ${!!firstSeen.banner}, dismissed ${gone}, back ${back})`);
      check(isQuiet(firstSeen.banner) && firstSeen.lines >= 1 && firstSeen.cut === 0
        && firstSaid.length === 1 && firstSaid[0].live === 'polite' && firstSaid[0].text === T26_WORDS && goneSaid[0]?.text === '' && backSaid[0]?.text === T26_WORDS,
        `tend recording T26: the walk at ${w}, Not recording says "${T26_WORDS}" quietly, every line whole, and the live region says it each time it shows (${JSON.stringify({ ...firstSeen, said: [firstSaid, goneSaid, backSaid] })})`);
      // tend recording audit 4: a second tap of the chip with the notice still up is said again: the region's text changes.
      const upRaw = await rawSaid(pg5, 'walk-said');
      if (await chip.count()) await chip.first().click();
      await pg5.waitForTimeout(600);
      const againRaw = await rawSaid(pg5, 'walk-said');
      check(upRaw.length === 1 && againRaw.length === 1 && againRaw[0] !== upRaw[0] && againRaw[0].replace(/\u200B/g, '') === T26_WORDS,
        `tend recording audit 4: at ${w}, the chip's tap with the notice up changes the walk's live region, so it is said again (${JSON.stringify([upRaw, againRaw])})`);
      // tend walk-screen 2: location allowed again and the page back in front, the walk records again, and the
      // refusal's notice goes with the chip; it outlived the retry that restarted the recorder (the T26 review's F5).
      const fixesOf = () => pg5.evaluate(() => new Promise((resolve) => {
        const req = indexedDB.open('chronicles');
        req.onsuccess = () => {
          const g = req.result.transaction('trace_point', 'readonly').objectStore('trace_point').count();
          g.onsuccess = () => resolve(g.result);
        };
      }));
      const fixesOff = await fixesOf();
      await c5.grantPermissions(['geolocation']);
      await pg5.evaluate(() => { window.__vis = 'hidden'; document.dispatchEvent(new Event('visibilitychange')); });
      await pg5.waitForTimeout(300);
      await pg5.evaluate(() => { window.__vis = 'visible'; document.dispatchEvent(new Event('visibilitychange')); });
      for (let j = 1; j <= 3; j++) {
        const p = at(-0.5, -0.5 + j * 0.01);
        await c5.setGeolocation({ longitude: p[0], latitude: p[1], accuracy: 6 });
        await pg5.waitForTimeout(1000);
      }
      const back5 = { chip: await chip.count(), notice: await notice().count(), fixes: (await fixesOf()) - fixesOff };
      check(back5.chip === 0 && back5.notice === 0 && back5.fixes > 0,
        `tend walk-screen 2: at ${w}, location allowed again and the page back in front, the walk records again and the refusal's notice goes with the chip (${JSON.stringify(back5)})`);
      await c5.close();
    }

    // tend walk-screen 3 (decision 0172, O22): location turned off mid-walk, on the page as it is (no reload, no return to
    // the front), stops the recording with the quiet notice; turned back on, the walk records again by itself, with no
    // new words: the notice and the chip go. Nothing is stored for the off span: no pause row, so it reads as a gap.
    for (const [w, hgt] of [[390, 844], [320, 700]]) {
      const { c: c8, pg: pg8 } = await freshPage(`qol-location-back-${w}`);
      // tend walk-screen audit 6: the screen's wake locks, counted (headless Chromium grants none of its own).
      await c8.addInitScript(() => {
        window.__locks = { held: 0, taken: 0 };
        Object.defineProperty(navigator, 'wakeLock', {
          configurable: true,
          value: {
            request: async () => {
              window.__locks.held++;
              window.__locks.taken++;
              let released = false;
              return { release: async () => { if (!released) { released = true; window.__locks.held--; } } };
            },
          },
        });
      });
      await pg8.setViewportSize({ width: w, height: hgt });
      await pg8.goto(navUrl);
      await pg8.waitForSelector('[data-testid=start]');
      await pg8.waitForTimeout(1500);
      await pg8.click('[data-testid=start]');
      await pg8.waitForSelector('[data-testid=walk-minimize]', { timeout: 20000 });
      await pg8.waitForTimeout(1500);
      const stored = () => pg8.evaluate(() => new Promise((resolve) => {
        const req = indexedDB.open('chronicles');
        req.onsuccess = () => {
          const tx = req.result.transaction(['trace_point', 'pause'], 'readonly');
          const f = tx.objectStore('trace_point').count();
          const p = tx.objectStore('pause').count();
          tx.oncomplete = () => resolve({ fixes: f.result, pauses: p.result });
        };
      }));
      const chip8 = pg8.locator('[data-testid=status-chip]');
      const notice8 = () => pg8.locator('[data-testid=lift-in]', { hasText: T26_WORDS }).count();
      await c8.clearPermissions();
      await chip8.waitFor({ timeout: 10000 }).catch(() => {});
      await pg8.waitForTimeout(800);
      const off = { chip: await chip8.count(), notice: await notice8(), ...(await stored()) };
      await shot(pg8, `qol-13g-walk-location-off-${w}`);
      await c8.grantPermissions(['geolocation']);
      for (let j = 1; j <= 4; j++) {
        const p = at(-0.5, -0.5 + j * 0.01);
        await c8.setGeolocation({ longitude: p[0], latitude: p[1], accuracy: 6 });
        await pg8.waitForTimeout(1000);
      }
      const on = { chip: await chip8.count(), notice: await notice8(), ...(await stored()) };
      await shot(pg8, `qol-13h-walk-location-back-${w}`);
      // tend walk-screen audit 10: the walk keeps its banner for a refusal; only Explore's card says it alone.
      check(off.notice === 1, `tend walk-screen audit 10: at ${w}, the walk refused shows its banner (${JSON.stringify(off)})`);
      check(off.chip === 1 && off.notice === 1 && on.chip === 0 && on.notice === 0 && on.fixes > off.fixes && on.pauses === 0,
        `tend walk-screen 3: at ${w}, location turned off mid-walk says so quietly; turned back on, the walk records again by itself, the notice and chip gone, and no pause stored (${JSON.stringify({ off, on })})`);
      // tend walk-screen audit 6 (the review's auditor 5): the restart took a second wake lock and never let go of the
      // first, which kept the screen awake after the walk ended. One is held after a refusal and a return.
      const locks = await pg8.evaluate(() => window.__locks);
      check(locks.held === 1 && locks.taken >= 2, `tend walk-screen audit 6: at ${w}, one wake lock held after a refusal and a return (${JSON.stringify(locks)})`);
      await c8.close();
    }

    // tend recording audit 1-3: the same refusal is the same quiet notice, said, wherever a walk is asked for: Resume on a
    // paused walk (never "Could not resume: ..."), Walk here on Explore, and Walk here on Chronicle. Location is granted
    // first, so the screens have a fix and the map is near, then taken back before the tap. At 390 and 320.
    const noOldWords = async (page) => (await page.getByText(/Could not resume|Location permission was denied/).count()) === 0;
    const longPress = async (page) => {
      const box = await page.locator('canvas.maplibregl-canvas').filter({ visible: true }).last().boundingBox();
      await page.mouse.move(box.x + box.width / 2 + 30, box.y + box.height / 2 - 40);
      await page.mouse.down();
      await page.waitForTimeout(700);
      await page.mouse.up();
    };
    for (const [w, hgt] of [[390, 844], [320, 700]]) {
      {
        const { c: c6, pg: pg6 } = await freshPage(`qol-resume-refused-${w}`);
        await pg6.setViewportSize({ width: w, height: hgt });
        await pg6.goto(navUrl);
        await pg6.waitForSelector('[data-testid=start]');
        await pg6.waitForTimeout(1500);
        await pg6.click('[data-testid=start]');
        await pg6.waitForSelector('[data-testid=pause-walk]', { timeout: 20000 });
        await pg6.waitForTimeout(1500);
        await pg6.click('[data-testid=pause-walk]');
        await pg6.waitForSelector('[data-testid=resume-walk]', { timeout: 10000 });
        await pg6.waitForTimeout(800);
        await c6.clearPermissions();
        await pg6.click('[data-testid=resume-walk]');
        await pg6.waitForTimeout(3000);
        const seen = await readNotice(pg6, T26_WORDS);
        const said = await saidIn(pg6, 'walk-said');
        const old = await noOldWords(pg6);
        await shot(pg6, `qol-13d-resume-refused-${w}`);
        check(isQuiet(seen.banner) && seen.lines >= 1 && seen.cut === 0 && old && said.length === 1 && said[0].text === T26_WORDS,
          `tend recording audit 1: at ${w}, a refused Resume is the quiet notice in Start's words, said, never "Could not resume" (${JSON.stringify({ ...seen, said, old })})`);
        await c6.close();
      }
      // tend recording audit 2: Walk here on Explore; tend recording audit 3: Walk here on Chronicle, with a region of its own.
      for (const [tab, region, name] of [['explore', 'atlas-snap-said', 'Explore'], ['chronicle', 'chronicle-said', 'Chronicle']]) {
        const { c: c7, pg: pg7 } = await freshPage(`qol-walk-here-refused-${tab}-${w}`);
        await pg7.setViewportSize({ width: w, height: hgt });
        await pg7.goto(navUrl);
        await pg7.waitForSelector('[data-testid=start]');
        await pg7.waitForTimeout(1500);
        await tabTo(pg7, tab);
        await pg7.waitForTimeout(3000);
        if (tab === 'chronicle') {
          // Chronicle offers Walk here only at street zoom (NV12); with no walks its map shows the world, so zoom in first.
          const box = await pg7.locator('canvas.maplibregl-canvas').filter({ visible: true }).last().boundingBox();
          await pg7.mouse.move(box.x + box.width / 2, box.y + box.height / 2 - 40);
          for (let i = 0; i < 30; i++) {
            await pg7.mouse.wheel(0, -600);
            await pg7.waitForTimeout(120);
          }
          await pg7.waitForTimeout(1500);
        }
        await c7.clearPermissions();
        await longPress(pg7);
        await pg7.locator('[data-testid=walk-here]').filter({ visible: true }).first().click({ timeout: 10000 }).catch(() => {});
        await pg7.waitForTimeout(600);
        if (await pg7.locator('[data-testid=spot-walk-now]').filter({ visible: true }).count()) await pg7.locator('[data-testid=spot-walk-now]').filter({ visible: true }).first().click();
        await pg7.waitForTimeout(3000);
        const seen = await readNotice(pg7, T26_WORDS);
        const said = await saidIn(pg7, region);
        const old = await noOldWords(pg7);
        await shot(pg7, `qol-13${tab === 'explore' ? 'e' : 'f'}-${tab}-walk-here-refused-${w}`);
        check(isQuiet(seen.banner) && seen.lines >= 1 && seen.cut === 0 && old && said.length === 1 && said[0].text === T26_WORDS,
          `tend recording audit ${tab === 'explore' ? 2 : 3}: ${name} at ${w}, Walk here refused is the quiet notice in Start's words and its live region says it (${JSON.stringify({ ...seen, said, old })})`);
        await c7.close();
      }
    }

    // tend map T17: Locate refused on Navigate and Explore, at 390 and 320, with no tiles drawn (the tile host's style
    // holds no streets, as when nothing has loaded): the same quiet notice, and no scale bar over the blank world.
    for (const [screen, url] of [['Navigate', navUrl], ['Explore', exploreUrl]]) {
      for (const [w, hgt] of [[390, 844], [320, 700]]) {
        const { c: c4, pg: pg4 } = await freshPage(`qol-denied-${screen}-${w}`, { permissions: [] });
        // tend explore audit 15: the map turned in code needs the e2e's measuring hooks.
        if (screen === 'Explore') await c4.addInitScript(() => { window.__perf = {}; });
        await c4.route('https://tiles.openfreemap.org/**', (r) => {
          const u = r.request().url();
          if (/\.pbf$/.test(u) || u.endsWith('/planet')) return r.fallback();
          return r.fulfill({ contentType: 'application/json', body: JSON.stringify({ ...style, sources: { openmaptiles: { ...style.sources.openmaptiles, data: { type: 'FeatureCollection', features: [] } } } }) });
        });
        await pg4.setViewportSize({ width: w, height: hgt });
        await pg4.goto(url);
        await pg4.waitForTimeout(4000);
        // tend map audit 12: the quiet notice is no alert, so a polite live region kept on screen says the refusal; one
        // inserted with its words already in it is often never read.
        const saidId = screen === 'Navigate' ? 'ready-said' : 'atlas-snap-said';
        const said = () => pg4.evaluate((id) => [...document.querySelectorAll(`[data-testid=${id}]`)].map((e) => ({ live: e.getAttribute('aria-live'), text: e.textContent.replace(/\u200B/g, '') })), saidId);
        const saidBefore = await said();
        // tend explore 8 (decision 0172, O6): with no fix Explore's empty card offers Find me, and the edge Locate steps aside.
        const ways = async () => ({
          findMe: await pg4.locator('[data-testid=atlas-locate]').filter({ visible: true }).count(),
          edge: await pg4.locator('xpath=//*[@data-testid="locate"][not(ancestor::*[@aria-hidden="true"])]').count(),
        });
        if (screen === 'Explore') {
          // tend explore T76 (G17's YH1 and YH4, decisions 0273, 0275; tend explore 8, audits 8, 9; decision 0172, O6, O20):
          // Explore asks at its first front in a launch, and this browser refuses every ask, so the refusal is the front's own,
          // with no tap. The permission then reads "denied": location is blocked, the empty card says where to turn it on, and
          // neither Find me nor the edge Locate is offered, since a tap could only be refused again. Find me is the one way
          // back once the permission changes (tend explore audit 10, below).
          const atFront = { ...(await ways()), card: await pg4.locator('[data-testid=atlas-empty]', { hasText: BLOCKED_WORDS }).filter({ visible: true }).count() };
          check(atFront.findMe === 0 && atFront.edge === 0 && atFront.card === 1,
            `tend explore T76: Explore at ${w}, location refused at the front with no fix: the card says where to turn it on, with no Find me and no Locate at the map's edge (${JSON.stringify(atFront)})`);
          // tend map audit 12 on Explore since YH4: the front's refusal is said by the polite live region kept on screen, no tap.
          check(saidBefore.length === 1 && saidBefore[0].live === 'polite' && saidBefore[0].text === T17_WORDS,
            `tend map audit 12, tend explore T76: Explore at ${w}, the polite live region on screen says the front's refusal, with no tap (${JSON.stringify(saidBefore)})`);
        } else {
          await pg4.locator('xpath=//*[@data-testid="locate"][not(ancestor::*[@aria-hidden="true"])]').first().click();
          await pg4.waitForTimeout(2500);
          const saidAfter = await said();
          check(saidBefore.length === 1 && saidBefore[0].live === 'polite' && !saidBefore[0].text.includes(T17_WORDS) && saidAfter.length === 1 && saidAfter[0].text === T17_WORDS,
            `tend map audit 12: ${screen} at ${w}, a polite live region on screen before the tap says the refusal after it (before ${JSON.stringify(saidBefore)}, after ${JSON.stringify(saidAfter)})`);
        }
        await shot(pg4, `qol-14-${screen.toLowerCase()}-locate-denied-${w}`);
        if (screen === 'Explore') {
          // tend explore T79 (the owner, in person, 2026-12-02: "\"Explore\", two-line town"): with no fix and nothing listed the
          // title says "Explore" with no subtitle, and nothing in it says near you or around you.
          const heading = await exploreHeadingOf(pg4);
          check(heading.title === 'Explore' && heading.subtitle === 0 && !/near you|around you/i.test(heading.text),
            `tend explore T79: Explore at ${w}, refused with nothing listed, the title is "Explore" with no subtitle and no "near you" (${JSON.stringify(heading)})`);
        }
        if (screen === 'Explore') {
          // tend walk-screen audit 10 (the review's ux 3; the owner, in person, Nov 14: "Card only on Explore"): while the card
          // says location is blocked, no banner says it again over it; with no fix and no tiles, still no scale bar.
          const seen = await readNotice(pg4, T17_WORDS);
          const banners = await pg4.locator('[data-testid=lift-in]', { hasText: /Location is off/ }).filter({ visible: true }).count();
          check(seen.banner == null && banners === 0 && seen.bars.length === 0,
            `tend walk-screen audit 10: Explore at ${w}, refused while the card says location is blocked, no banner says it again, and no scale bar over the blank world (${JSON.stringify({ ...seen, banners })})`);
        } else await deniedNotice(pg4, `${screen} at ${w}`, { blank: true });
        if (screen === 'Explore') {
          // tend explore 8 (O20): after the refusal Find me waits, the card saying where to turn location on. Once the
          // permission changes (the site allowed), Explore reads the fix itself (G17, YH1; tend explore T76).
          const refused = await ways();
          // tend explore audit 8: while the permission reads "denied" the edge Locate could only be refused again, so it goes too.
          check(refused.findMe === 0 && refused.edge === 0,
            `tend explore 8, tend explore audit 8: Explore at ${w}, after a refusal, location blocked, no Find me and no edge Locate, only the card that says where to turn location on (${JSON.stringify(refused)})`);
          // tend explore audit 9 (the owner, in person, Nov 14, during the review: "Say where to turn it on"): while location is
          // blocked the empty card's line is the refusal's own sentence, muted, with no crosshair glyph.
          const card = await pg4.evaluate(() => {
            const e = document.querySelector('[data-testid=atlas-empty]');
            if (!e) return null;
            const leaf = [...e.querySelectorAll('div')].filter((d) => d.childElementCount === 0 && d.textContent.trim());
            const text = leaf.map((d) => d.textContent).join(' | ');
            const line = leaf.find((d) => /Location is off/.test(d.textContent));
            return { text, color: line ? getComputedStyle(line).color : null, glyphs: leaf.filter((d) => /[\uE000-\uF8FF]/.test(d.textContent)).length };
          });
          check(card && card.text === BLOCKED_WORDS && card.color === 'rgb(89, 98, 115)' && card.glyphs === 0,
            `tend explore audit 9: Explore at ${w}, while location is blocked the card says where to turn it on, muted, with no crosshair (${JSON.stringify(card)})`);
          // tend explore T78 (the owner, in person, Dec 2: "Open Settings on the card"): a phone's blocked card carries Open Settings
          // under its line; a web page cannot open a browser's settings, so the web's card is words only, no button in it.
          const cardButtons = await pg4.evaluate(() => {
            const e = document.querySelector('[data-testid=atlas-empty]');
            return e ? { buttons: e.querySelectorAll('[role=button], button').length, settings: document.querySelectorAll('[data-testid=atlas-blocked-settings]').length, said: /Open Settings/.test(e.textContent) } : null;
          });
          check(cardButtons && cardButtons.buttons === 0 && cardButtons.settings === 0 && !cardButtons.said,
            `tend explore T78: Explore at ${w}, on the web the blocked card is words only, with no Open Settings button (${JSON.stringify(cardButtons)})`);
          // tend explore audit 15: with no edge Locate, the compass pressed from the keyboard hands the focus to a control on
          // screen (Move map, the column's next button), never to the page.
          await pg4.evaluate(() => window.__turn?.(90));
          await pg4.waitForTimeout(500);
          const compass = pg4.locator('[data-testid=compass]').filter({ visible: true });
          let handed = null;
          if (await compass.count()) {
            await compass.first().focus();
            await pg4.keyboard.press('Enter');
            await pg4.waitForTimeout(1500);
            handed = await pg4.evaluate(() => {
              const a = document.activeElement;
              const r = a?.getBoundingClientRect();
              return { id: a?.getAttribute('data-testid') ?? a?.tagName ?? null, shown: !!r && r.width > 0 };
            });
          }
          check(handed && handed.id === 'atlas-move-map' && handed.shown,
            `tend explore audit 15: Explore at ${w}, with no edge Locate the compass hands the focus to Move map, on screen (${JSON.stringify(handed)})`);
          await c4.grantPermissions(['geolocation']);
          await pg4.waitForTimeout(1500);
          const allowed = { ...(await ways()), blockedCard: await pg4.locator('[data-testid=atlas-empty]', { hasText: BLOCKED_WORDS }).filter({ visible: true }).count() };
          // tend explore audit 10: the refusal's notice goes with the refusal: "Location is off" no longer stands over the card.
          const stale = (await readNotice(pg4, T17_WORDS)).banner != null;
          // tend explore T76: since G17 (YH1) location allowed again while Explore is in front is read at once, with no tap, so
          // the card lists from the fix and offers no Find me; the edge Locate is the one way back to you.
          check(allowed.findMe === 0 && allowed.edge === 1 && allowed.blockedCard === 0 && !stale,
            `tend explore T76, tend explore audit 10: Explore at ${w}, once the permission changes the fix is read with no tap, the blocked card and the refusal's notice go, and the edge Locate is the one way to find you (${JSON.stringify({ ...allowed, stale })})`);
          await shot(pg4, `qol-14-explore-allowed-${w}`);
        }
        await c4.close();
      }
    }

    // tend walk-screen 5 (decision 0172, O21): Locate that finds nothing in time says "Couldn’t find your position. Try
    // again in a moment." as the quiet notice, not the red fault, said by the screen's live region; on Explore it is no
    // refusal, so Find me stays offered. The browser here never gives a position, so every Locate times out (10 s).
    const TIMEOUT_WORDS = 'Couldn’t find your position. Try again in a moment.';
    for (const [screen, url, saidId] of [['Navigate', navUrl, 'ready-said'], ['Explore', exploreUrl, 'atlas-snap-said']]) {
      for (const [w, hgt] of [[390, 844], [320, 700]]) {
        const { c: c10, pg: pg10 } = await freshPage(`qol-timeout-${screen}-${w}`);
        await c10.addInitScript(() => {
          let n = 0;
          navigator.geolocation.watchPosition = () => ++n;
          navigator.geolocation.getCurrentPosition = () => {};
          navigator.geolocation.clearWatch = () => {};
        });
        await pg10.setViewportSize({ width: w, height: hgt });
        await pg10.goto(url);
        await pg10.waitForTimeout(3000);
        const findMe = () => pg10.locator('[data-testid=atlas-locate]').filter({ visible: true }).count();
        const button = screen === 'Explore' && (await findMe()) ? '[data-testid=atlas-locate]' : 'xpath=//*[@data-testid="locate"][not(ancestor::*[@aria-hidden="true"])]';
        await pg10.locator(button).filter({ visible: true }).first().click({ timeout: 10000 }).catch(() => {});
        await pg10.waitForTimeout(11_500);
        const seen = await readNotice(pg10, TIMEOUT_WORDS);
        const said = await saidIn(pg10, saidId);
        const red = await pg10.getByText(/^Couldn.t find your position$/).count();
        const offered = screen === 'Explore' ? await findMe() : null;
        await shot(pg10, `qol-15-${screen.toLowerCase()}-locate-timeout-${w}`);
        if (screen === 'Explore') {
          const heading = await exploreHeadingOf(pg10);
          check(heading.title === 'Explore' && heading.subtitle === 0 && !/near you|around you/i.test(heading.text),
            `tend explore T79: Explore at ${w}, Locate timed out with nothing listed, the title is "Explore" with no subtitle and no "near you" (${JSON.stringify(heading)})`);
        }
        check(isQuiet(seen.banner) && seen.lines >= 1 && seen.cut === 0 && red === 0 && said.length === 1 && said[0].text === TIMEOUT_WORDS && (offered == null || offered === 1),
          `tend walk-screen 5: ${screen} at ${w}, Locate timed out says "${TIMEOUT_WORDS}" as the quiet notice, every line whole, said by the live region, and on Explore Find me stays offered (${JSON.stringify({ ...seen, said, red, offered })})`);
        await c10.close();
      }
    }

    // tend map audit 25 (the T25 review): a loop walk, its end a few metres from its start. The start's marker drew over
    // the end's outer ring; the end is now a bullseye over the start. And tend map audit 26: at Pause, with motion, the
    // walker's dot and the end are both on the map, apart, and pictured, at 390 and at 320.
    {
      const { c: c9, pg: pg9 } = await freshPage('qol-loop');
      await c9.addInitScript(() => { window.__perf = {}; });
      try {
        const go = async (x, y) => {
          const p = at(x, y);
          await c9.setGeolocation({ longitude: p[0], latitude: p[1], accuracy: 6 });
          await pg9.waitForTimeout(900);
        };
        await pg9.goto(navUrl);
        await pg9.waitForSelector('[data-testid=start]');
        await go(-0.5, -0.5);
        await pg9.click('[data-testid=start]');
        await pg9.waitForSelector('[data-testid=walk-actions]');
        // A square of about 60 m, walked round 4 m at a time (as the pins' walk is), ending 3 m short of where it began.
        const corners = [[-0.5, -0.5], [0.1, -0.5], [0.1, 0.1], [-0.5, 0.1], [-0.5, -0.47]];
        for (let k = 1; k < corners.length; k++) {
          const [[x0, y0], [x1, y1]] = [corners[k - 1], corners[k]];
          const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 0.04);
          for (let i = 1; i <= n; i++) await go(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n);
        }
        await pg9.waitForTimeout(1500);
        await toStop(pg9);
        const stopBox = await pg9.locator('[data-testid=stop]').boundingBox();
        await pg9.mouse.move(stopBox.x + stopBox.width / 2, stopBox.y + stopBox.height / 2);
        await pg9.mouse.down();
        await pg9.waitForTimeout(1100);
        await pg9.mouse.up();
        await pg9.waitForURL(/replay/, { timeout: 30000 });
        const replayUrl = pg9.url().replace(/\?.*$/, '');
        const lonLatOf = (s) => (s ? s.split(',').map(Number) : null);
        // The replay's own map: the walk screen's stays mounted under it.
        const mapAttr = (name) => pg9.evaluate((n) => {
          const el = [...document.querySelectorAll('[data-ends]')].filter((e) => !e.closest('[aria-hidden="true"]') && e.getBoundingClientRect().width > 0).pop();
          return el ? el.getAttribute(n) : null;
        }, name);
        const isWhite = (cc) => Math.abs(cc[0] - 255) + Math.abs(cc[1] - 255) + Math.abs(cc[2] - 255) <= 60;
        const walkedRgb = paletteRgb('walked');
        const nearWalked = (cc) => Math.abs(cc[0] - walkedRgb[0]) + Math.abs(cc[1] - walkedRgb[1]) + Math.abs(cc[2] - walkedRgb[2]) <= 60;
        const hideMarkers = (hidden) => pg9.evaluate((v) => document.querySelectorAll('.maplibregl-marker').forEach((m) => { m.style.visibility = v ? 'hidden' : ''; }), hidden);

        // tend map audit 26: Pause once the dot has gone 24 px from the end along the loop, then read where both are. (It
        // was 40 px, and 20 apart, at the walking zoom of 16: at 15, replay ceremony RC11, the loop's 60 m sides are 34 px.)
        // tend map 12: the loop's path beat runs the whole loop in about a second, so the hold is timed in the page and
        // tapped where the button is. A poll of three round trips and a click that waits for the button to hold still
        // took 140 to 784 ms, and the check lost the race now and then from the start (2 of 5 scratch runs on 6c5174cd,
        // 4 of 5 on main; the larger web bundle since the place-name pack is a possible contributor, not shown).
        // tend map audit 34 (the review's F35, F36): the tap is on Pause itself (the stage under it holds the replay too),
        // Pause then reads Play and the dot and the clock stand still for a second, and a dot that never leaves the end
        // fails saying so.
        const holdApart = async (w) => {
          await pg9.waitForSelector('[data-testid=replay-clock]', { timeout: 60000 });
          const hb = await pg9.locator('[data-testid=hold]').boundingBox();
          const tap = hb ? [hb.x + hb.width / 2, hb.y + hb.height / 2] : [0, 0];
          const left = await pg9.waitForFunction(([x, y]) => {
            const el = [...document.querySelectorAll('[data-ends]')].filter((e) => !e.closest('[aria-hidden="true"]') && e.getBoundingClientRect().width > 0).pop();
            const ll = (v) => (v ? v.split(',').map(Number) : null);
            const endAt = el && ll((el.getAttribute('data-ends') ?? '').split('|')[1]);
            const walkerAt = el && ll(el.getAttribute('data-walker'));
            if (!endAt || !walkerAt || typeof window.__project !== 'function') return false;
            const [a, b] = [window.__project(endAt), window.__project(walkerAt)];
            if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 24) return false;
            return { onHold: !!document.elementFromPoint(x, y)?.closest('[data-testid=hold]') };
          }, tap, { polling: 'raf', timeout: 30000 }).then((hd) => hd.jsonValue(), () => null);
          await pg9.mouse.click(tap[0], tap[1]);
          const still = async () => [await pg9.locator('[data-testid=replay-clock]').getAttribute('aria-label').catch(() => null), await mapAttr('data-walker')].join(' @ ');
          await pg9.waitForTimeout(600);
          const at600 = await still();
          await pg9.waitForTimeout(1000);
          const at1600 = await still();
          const label = (await pg9.locator('[data-testid=hold]').innerText().catch(() => '')).trim();
          check(!!left && left.onHold && at600 === at1600 && label === 'Play',
            `tend map audit 34: at Pause on the loop at ${w}, ${left ? '' : 'the dot never left the end; '}the tap is on Pause (${left && left.onHold}), Pause reads Play ("${label}") and the dot and the clock stand still (${at600} → ${at1600})`);
          const ends = await mapAttr('data-ends');
          const endAt = lonLatOf((ends ?? '').split('|')[1]);
          const walkerAt = lonLatOf(await mapAttr('data-walker'));
          const canvas = await pg9.locator('xpath=//canvas[contains(@class,"maplibregl-canvas")][not(ancestor::*[@aria-hidden="true"])]').last().boundingBox();
          const [a, b] = endAt && walkerAt ? await pg9.evaluate(([p, q]) => [window.__project(p), window.__project(q)], [endAt, walkerAt]) : [null, null];
          const inside = (q) => !!q && !!canvas && q[0] >= canvas.x + 11 && q[0] <= canvas.x + canvas.width - 11 && q[1] >= canvas.y + 11 && q[1] <= canvas.y + canvas.height - 11;
          const apartPx = a && b ? Math.hypot(a[0] - b[0], a[1] - b[1]) : null;
          const held = await pg9.locator('[data-testid=replay-held]').count();
          check(held > 0 && inside(a) && inside(b) && apartPx >= 12,
            `tend map audit 26: at Pause at ${w}, with motion, the walker's dot and the end are both on the map and apart (held ${held}, end ${JSON.stringify(a && a.map(Math.round))}, dot ${JSON.stringify(b && b.map(Math.round))}, ${apartPx && Math.round(apartPx)} px apart, canvas ${JSON.stringify(canvas && [canvas.x, canvas.y, canvas.width, canvas.height].map(Math.round))})`);
          await shot(pg9, `qol-20-loop-held-${w}`);
          await pg9.click('[data-testid=hold]');
        };
        // tend map audit 25: on the card, the end read across, 4 to 9 px out, as for the walk above.
        const loopEnd = async (w) => {
          await pg9.waitForSelector('[data-testid=to-name], [data-testid=done]', { timeout: 120000 });
          await pg9.waitForTimeout(1500);
          const [a, b] = ((await mapAttr('data-ends')) ?? '').split('|');
          const startAt = lonLatOf(a);
          const endAt = lonLatOf(b);
          const apartPx = startAt && endAt ? await pg9.evaluate(([p, q]) => { const [x, y] = [window.__project(p), window.__project(q)]; return Math.hypot(x[0] - y[0], x[1] - y[1]); }, [startAt, endAt]) : null;
          await hideMarkers(true);
          let px = null;
          try { px = endAt ? await pixelsAround(endAt, 14, [4, 5, 6, 7, 8, 9], pg9) : null; } finally { await hideMarkers(false); }
          const dirs = px ? [0, 1, 2, 3].map((k) => px.radial.map((q) => q[k])) : [];
          const band = dirs.filter((dd) => dd.slice(0, 3).some(isWhite)).length;
          const ring = dirs.filter((dd) => dd.slice(3).some(nearWalked)).length;
          check(px && apartPx != null && apartPx < 11 && nearWalked(px.centre) && band === 4 && ring === 4,
            `tend map audit 25: a loop walk at ${w}, its end ${apartPx != null ? apartPx.toFixed(1) : '-'} px from its start, shows the bullseye whole over the start (centre ${JSON.stringify(px && px.centre)}, band white ${band}/4, ring walked ${ring}/4; right, left, below, above from 4 to 9 px ${JSON.stringify(dirs)})`);
          await shot(pg9, `qol-21-loop-card-${w}`);
        };
        // tend map T50 (the owner's "One combined mark", decision 0244): on the card, the loop's two ends within one marker's
        // diameter on screen are one mark: the end's bullseye whole inside a white band (10 to 12 px out) and a ring in the
        // trace's green (14 to 16 px out) in all four directions, each step 3:1 or more from the next in greyscale; zoomed
        // in until they lie more than 22 px apart, the hollow start and the bullseye are drawn apart; zoomed out, one again.
        const nearGreen = (cc) => Math.abs(cc[0] - 0x15) + Math.abs(cc[1] - 0x80) + Math.abs(cc[2] - 0x3d) <= 60;
        const lum = (cc) => {
          const ch = (v) => { const x = v / 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; };
          return 0.2126 * ch(cc[0]) + 0.7152 * ch(cc[1]) + 0.0722 * ch(cc[2]);
        };
        const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
        const loopOne = async (w) => {
          const ends = (await mapAttr('data-ends')) ?? '';
          const [a, b] = ends.split('|');
          const startAt = lonLatOf(a);
          const endAt = lonLatOf(b);
          const apart = () => pg9.evaluate(([p, q]) => { const [x, y] = [window.__project(p), window.__project(q)]; return Math.hypot(x[0] - y[0], x[1] - y[1]); }, [startAt, endAt]);
          const together = await mapAttr('data-ends-together');
          const apartPx = startAt && endAt ? await apart() : null;
          await hideMarkers(true);
          let px = null;
          try { px = endAt ? await pixelsAround(endAt, 22, [2, 4, 6, 8, 10, 11, 12, 14, 15, 16], pg9) : null; } finally { await hideMarkers(false); }
          // For each direction (right, left, below, above), the samples by radius.
          const dirs = px ? [0, 1, 2, 3].map((k) => px.radial.map((q) => q[k])) : [];
          const at = (d, r) => d[[2, 4, 6, 8, 10, 11, 12, 14, 15, 16].indexOf(r)];
          const band = dirs.filter((d) => [10, 11, 12].filter((r) => isWhite(at(d, r))).length >= 2).length;
          const ring = dirs.filter((d) => [14, 15, 16].filter((r) => nearGreen(at(d, r))).length >= 2).length;
          const greenInside = dirs.filter((d) => [2, 4, 6, 8, 10, 11, 12].some((r) => nearGreen(at(d, r)))).length;
          const steps = px ? { walkedWhite: ratio(px.centre, [255, 255, 255]), whiteGreen: ratio([255, 255, 255], at(dirs[0], 15)) } : null;
          check(together === '1' && apartPx != null && apartPx <= 22 && px && nearWalked(px.centre) && band === 4 && ring === 4 && greenInside === 0
            && steps && steps.walkedWhite >= 3 && steps.whiteGreen >= 3,
            `tend map T50: on the card at ${w} the loop's two ends (${apartPx != null ? apartPx.toFixed(1) : '-'} px apart) are one mark: the bullseye whole, white 10 to 12 px out ${band}/4, the trace's green 14 to 16 px out ${ring}/4, no green inside ${greenInside}/4, steps ${JSON.stringify(steps)} (together ${together}; ${JSON.stringify(dirs)})`);
          // Zoomed in until the two lie more than 22 px apart: two marks, the start hollow at its own point.
          const z0 = Number(await mapAttr('data-zoom'));
          const c0 = lonLatOf(await mapAttr('data-center'));
          let z = z0;
          let gap = apartPx ?? 0;
          for (let i = 0; i < 12 && gap <= 26; i++) {
            z += 0.5;
            await pg9.evaluate(([cc, zz]) => window.__zoomTo(cc, zz), [endAt, z]);
            await pg9.waitForTimeout(700);
            gap = await apart();
          }
          await pg9.waitForTimeout(800);
          const togetherIn = await mapAttr('data-ends-together');
          await hideMarkers(true);
          let pxS = null;
          let pxE = null;
          try { [pxS, pxE] = [await pixelsAround(startAt, 14, [], pg9), await pixelsAround(endAt, 14, [4, 5, 6, 7, 8, 9], pg9)]; } finally { await hideMarkers(false); }
          await shot(pg9, `qol-22-loop-apart-${w}`);
          // Out again to where it was: one mark once more.
          await pg9.evaluate(([cc, zz]) => window.__zoomTo(cc, zz), [c0 ?? endAt, z0]);
          await pg9.waitForTimeout(1200);
          const togetherOut = await mapAttr('data-ends-together');
          const gapOut = await apart();
          check(togetherIn === '0' && gap > 22 && !!pxS && pxS.white && !!pxE && nearWalked(pxE.centre) && !pxE.white && togetherOut === '1' && gapOut <= 22,
            `tend map T50: zoomed in at ${w} until the ends lie ${gap.toFixed(1)} px apart (zoom ${z0} → ${z}) they are two marks, the start hollow and the end a bullseye at their own points; out again (${gapOut.toFixed(1)} px), one mark (together ${togetherIn} → ${togetherOut}; start ${JSON.stringify(pxS && pxS.centre)}, end ${JSON.stringify(pxE && pxE.centre)})`);
        };
        await holdApart('390');
        await loopEnd('390');
        await loopOne('390');
        await pg9.setViewportSize({ width: 320, height: 568 });
        await pg9.goto(`${replayUrl}?ceremony=0`);
        await holdApart('320');
        await loopEnd('320');
        await loopOne('320');
      } catch (e) {
        check(false, `tend map audit 25: the loop walk: ${String(e.message).split('\n')[0]}`);
      }
      await c9.close();
    }

    // tend map audit 22: pins of several, in a walk of their own.
    {
      const { c: c8, pg: pg8 } = await freshPage('qol-pins');
      try {
        await pinsOfSeveral(h, pg8, c8, { check, shot });
      } catch (e) {
        check(false, `tend map audit 22: ${String(e.message).split('\n')[0]}`);
      }
      await c8.close();
    }
}

// tend map 23 (QL16 under the React Compiler; the lenses' auditor 1, ux 3, steward 1): Explore stays mounted under the
// tabs while the units are switched on Navigate, and its tiles and card say the new units when it comes back, as
// their spoken labels do. Before, a tile read "4.0 km away" while its label said "2.5 mi away".
async function unitsOnExplore(h) {
  const { exploreUrl, check, freshPage, snapWorld, tabTo, drawerTo, shot } = h;
  snapWorld.serve = true;
  const { pg } = await freshPage('qol-units');
  const tiles = () => pg.evaluate(() => [...document.querySelectorAll('[data-testid=atlas-tile]')].map((e) => ({
    name: e.dataset.name, text: e.innerText.replace(/\s+/g, ' '), label: e.getAttribute('aria-label') || '',
  })));
  const said = (t) => (t.match(/\d[\d,.]*[ \u00a0](m|km|ft|mi) (away|from you)/) || [])[0] || null;
  try {
    await pg.goto(exploreUrl);
    await pg.waitForFunction(() => document.querySelectorAll('[data-testid=atlas-tile]').length >= 2, null, { timeout: 60000 }).catch(() => {});
    await pg.waitForTimeout(2500);
    const before = (await tiles()).filter((t) => said(t.text));
    await tabTo(pg, 'navigate');
    await pg.waitForSelector('[data-testid=ready-grip]', { timeout: 20000 });
    await pg.waitForTimeout(1500);
    await drawerTo(pg, 'full');
    await pg.click('[data-testid=units-mi]');
    await pg.waitForTimeout(400);
    await drawerTo(pg, 'peek');
    await tabTo(pg, 'explore');
    await pg.waitForTimeout(2500);
    const after = (await tiles()).filter((t) => said(t.text));
    const norm = (x) => x.replace(/\u00a0/g, ' ');
    check(before.length >= 1 && after.length >= 1 && after.every((t) => / (ft|mi) /.test(norm(said(t.text))) && norm(t.label).includes(norm(said(t.text)).replace(/ from you$/, ' away'))),
      `tend map 23: switched to miles on Navigate, every Explore tile says its distance in the units its spoken label says (before ${JSON.stringify(before.map((t) => said(t.text)))}; after ${JSON.stringify(after.map((t) => [said(t.text), t.label]))})`);
    await pg.setViewportSize({ width: 320, height: 700 });
    await pg.waitForTimeout(600);
    await shot(pg, 'tend-map-23-explore-miles-320');
    await pg.setViewportSize({ width: 390, height: 844 });
    await pg.waitForTimeout(600);
    await shot(pg, 'tend-map-23-explore-miles-390');
    // The card's own check is tend map audit 53's (the diff review's auditor 4): opened after the switch it is built
    // fresh in miles, so it only shows a stale card where one stays open across the switch, in the side panel.
  } catch (e) {
    check(false, `step tend map 23: ${String(e.message).split('\n')[0]}`);
  } finally {
    await pg.close().catch(() => {});
  }
}

// tend map audit 53 (the diff review's auditor 4): could a card stay open across a switch of the units? Only the side
// panel (1000 px and wider) leaves the tabs reachable, and Navigate, where the units are, opens over Explore, which then
// closes any card (explore.tsx, "A card … never outlive[s] the tab's turn in front", audit 8 of round 3). So the card is
// always built afresh after a switch, and its binding is held by tend map 23's scan; this pins the close it rests on, and
// the card opened again in miles.
async function unitsCardWide(h) {
  const { exploreUrl, check, freshPage, snapWorld, tabTo, drawerTo, shot } = h;
  snapWorld.serve = true;
  const { pg } = await freshPage('qol-units-wide');
  const said = (t) => ((t || '').replace(/\u00a0/g, ' ').match(/\d[\d,.]* (m|km|ft|mi) (away|from you)/) || [])[0] || null;
  const cardText = () => pg.evaluate(() => [...document.querySelectorAll('[data-testid=atlas-card]')].filter((e) => e.getBoundingClientRect().width > 0).map((e) => e.innerText.replace(/\s+/g, ' ')).pop() ?? null);
  try {
    await pg.setViewportSize({ width: 1200, height: 900 });
    await pg.goto(exploreUrl);
    await pg.waitForFunction(() => document.querySelectorAll('[data-testid=atlas-tile]').length >= 2, null, { timeout: 60000 }).catch(() => {});
    await pg.waitForTimeout(2500);
    const openCard = async () => {
      for (let i = 0; i < 6 && !(await cardText()); i++) {
        const onPage = (await pg.locator('[data-testid=atlas-back-pill]').count()) > 0;
        const tile = onPage
          ? pg.locator('[data-testid=atlas-tile][data-level="neighborhood"]').filter({ visible: true }).first()
          : pg.locator('[data-testid=atlas-tile][data-name="Cranston"]').filter({ visible: true }).last();
        await tile.scrollIntoViewIfNeeded().catch(() => {});
        await pg.waitForTimeout(700);
        // Forced: the row eases itself onto the card as it is selected, so the card is rarely still for Playwright.
        await tile.click({ timeout: 8000, force: true });
        await pg.waitForTimeout(1500);
      }
    };
    await openCard();
    const before = said(await cardText());
    await tabTo(pg, 'navigate');
    await pg.waitForSelector('[data-testid=ready-grip]', { timeout: 20000 });
    await pg.waitForTimeout(1500);
    await drawerTo(pg, 'full');
    await pg.click('[data-testid=units-mi]');
    await pg.waitForTimeout(400);
    await drawerTo(pg, 'peek');
    await tabTo(pg, 'explore');
    await pg.waitForTimeout(2500);
    const left = await cardText();
    await openCard();
    const after = said(await cardText());
    await shot(pg, 'tend-map-audit-53-card-side-panel-miles-1200');
    check(!!before && / (m|km) /.test(before) && left === null && !!after && / (ft|mi) /.test(after),
      `tend map audit 53: at 1200 px a card open in the side panel closes as Navigate opens, and opened again after a switch to miles says miles (before ${JSON.stringify(before)}, on return ${JSON.stringify(left)}, again ${JSON.stringify(after)})`);
  } catch (e) {
    check(false, `step tend map audit 53: ${String(e.message).split('\n')[0]}`);
  } finally {
    await pg.close().catch(() => {});
  }
}

// tend map 25 (QL3; E-map-2, the lenses' steward 5): the markers never take a tap at the start either. A note kept as
// the walk begins stands on the start marker on the replay's card, and a tap there opens it.
async function pinOnStart(h) {
  const { navUrl, at, check, freshPage, shot, toStop } = h;
  const { c, pg } = await freshPage('qol-start-pin');
  await c.addInitScript(() => { window.__perf = {}; });
  const go = async (x, y) => {
    const p = at(x, y);
    await c.setGeolocation({ longitude: p[0], latitude: p[1], accuracy: 6 });
    await pg.waitForTimeout(900);
  };
  try {
    await pg.goto(navUrl);
    await pg.waitForSelector('[data-testid=start]');
    await go(-0.5, -0.5);
    await pg.click('[data-testid=start]');
    await pg.waitForSelector('[data-testid=walk-actions]');
    await go(-0.5, -0.5);
    await pg.click('[data-testid=cap-note]');
    await pg.fill('[data-testid=note-input]', 'Where it began.');
    await pg.click('[data-testid=note-done]');
    await pg.waitForTimeout(1500);
    for (let k = 1; k <= 8; k++) await go(-0.5 + k * 0.05, -0.5);
    await pg.waitForTimeout(1500);
    await toStop(pg);
    const b = await pg.locator('[data-testid=stop]').boundingBox();
    await pg.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
    await pg.mouse.down();
    await pg.waitForTimeout(1100);
    await pg.mouse.up();
    await pg.waitForURL(/replay/, { timeout: 30000 });
    await pg.waitForSelector('[data-testid=skip]', { timeout: 30000 });
    await pg.click('[data-testid=skip]');
    await pg.waitForSelector('[data-testid=to-name]', { timeout: 30000 });
    await pg.waitForTimeout(1500);
    const startAt = await pg.evaluate(() => {
      const el = [...document.querySelectorAll('[data-ends]')].filter((e) => !e.closest('[aria-hidden="true"]') && e.getBoundingClientRect().width > 0).pop();
      const s = el ? (el.getAttribute('data-ends') || '').split('|')[0] : '';
      return s ? s.split(',').map(Number) : null;
    });
    const [x, y] = await pg.evaluate((q) => window.__project(q), startAt);
    const hit = await pg.evaluate(([px, py]) => {
      const el = document.elementFromPoint(px, py);
      const pin = el && el.closest('[aria-label$=". Open"]');
      return pin ? pin.getAttribute('aria-label') : el ? el.tagName.toLowerCase() : null;
    }, [x, y - 4]);
    await shot(pg, 'tend-map-25-pin-on-start-390');
    await pg.mouse.click(x, y - 4);
    const opened = await pg.waitForSelector('[data-testid=viewer-close]', { timeout: 5000 }).then(() => true, () => false);
    check(opened && /^Note\b.*Open$/.test(hit ?? ''), `tend map 25: a tap on a pin standing on the start marker opens the pin (${JSON.stringify(hit)}, viewer ${opened})`);
  } catch (e) {
    check(false, `step tend map 25: ${String(e.message).split('\n')[0]}`);
  } finally {
    await pg.close().catch(() => {});
  }
}

module.exports = {
  name: 'qol',
  // tend chronicle 7: Rename (QL22) and Edit note (QL24) are checked here, so a change to either names this journey.
  covers: [
    'src/components/Picture.tsx',
    'src/components/{LocateButton,CompassButton,HomeSheet,CaptureView,CapturePinView,WalkActions,NoteMark}.tsx',
    'src/components/notePage/{NotePage,NoteTypeMenu}.tsx',
    'src/components/map/**',
    'src/app/(tabs)/index.tsx',
    'src/lib/{scaleBar,units,useUnits,useLocate,rename,noteEdit,noteType,months,pins,thumbPlan,thumbJob,walkTitle,useReminded}.ts',
      'src/lib/unitsStore/**',
    'src/lib/nav/eta.ts',
    // tend explore 8: Explore's one way to find you, before and after a refusal.
    'src/lib/atlas/findYou.ts',
    'src/lib/locate/permission*.ts',
    // tend map 23, audit 54: the views whose distances follow a switch of the units, checked here.
    'src/app/(tabs)/explore.tsx',
    'src/components/atlas/{AtlasTile,AtlasCard}.tsx',
    'src/components/{ExploreSettings,StartSettings}.tsx',
    'src/components/walk/useReady.tsx',
    'src/lib/startPlan.ts',
  ],
  run: async (h) => {
    await run(h);
    await unitsOnExplore(h);
    await unitsCardWide(h);
    await pinOnStart(h);
  },
};
