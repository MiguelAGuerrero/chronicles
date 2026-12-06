// The whole-pictures measurements (specs/whole-pictures, G25): a walk of eight moments with photos and videos of different
// shapes, written into storage, stopped, and watched at 390 and 320 px. Shared by the `replay` journey (its checks read what
// this returns) and by the `stacks` journey (`putPictures`, `pixels`, `contained` and `wholeAt`, for the grid's shapes). A
// picture is drawn with a magenta border all round, so a picture shown whole shows the border at every edge of its own
// rectangle and the card's grey outside it; one that is cropped loses the border at the cut.

/** The shapes: key, size, and what the moment is. A `still` is a video's kept still (its `thumb_path`). */
const SHAPES = [
  { id: 'ph-0', key: 'sh-43', w: 240, h: 180, name: '4:3' },
  { id: 'ph-1', key: 'sh-34', w: 180, h: 240, name: '3:4' },
  { id: 'ph-2', key: 'sh-vid', w: 160, h: 120, name: 'a plain 4:3 video with no still', video: true },
  { id: 'ph-3', key: 'sh-169', w: 240, h: 135, name: '16:9' },
  { id: 'ph-4', key: 'sh-vid', w: 160, h: 120, name: 'a 4:3 video turned a quarter', video: true, turned: true },
  { id: 'ph-5', key: 'sh-vid', w: 240, h: 135, name: 'a video with a 16:9 still', video: true, still: 'sh-169v', stillSize: [240, 135] },
  { id: 'ph-6', key: 'sh-edit', w: 240, h: 135, name: 'edited 16:9 cropped to its middle half', crop: { x: 0.25, y: 0, w: 0.5, h: 1 } },
  { id: 'ph-7', key: 'sh-vid', w: 135, h: 240, name: 'a video with a 9:16 still', video: true, still: 'sh-916v', stillSize: [135, 240] },
];
// The pictures standing on the map are the later of two close together, so every other moment: the odd ones, whose shapes are the 3:4 photo,
// the 16:9 photo, the 16:9 video's still and the 9:16 video's still; the stack holds all of them.

/**
 * Writes pictures into the page's media store: `list` is `{ key, w, h, crop? }`, each drawn as a yellow field with a magenta
 * border all round (and, for a crop, the same border at the crop's edges), as a PNG. `video` also writes a 3 s video of 160 x 120 under `sh-vid`.
 */
const putPictures = (pg, list, video) => pg.evaluate(([shapes, withVideo]) => new Promise((resolve) => {
  const draw = (w, h, crop) => new Promise((done) => {
    const cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    const g = cv.getContext('2d');
    g.fillStyle = '#f2c94c';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#d6006f';
    const b = Math.max(8, Math.round(Math.min(w, h) * 0.1));
    g.lineWidth = b * 2;
    g.strokeRect(0, 0, w, h);
    if (crop) g.strokeRect(crop.x * w, crop.y * h, crop.w * w, crop.h * h);
    cv.toBlob((blob) => done(blob), 'image/png');
  });
  const record = () => new Promise((done) => {
    const cv = document.createElement('canvas');
    cv.width = 160; cv.height = 120;
    const g = cv.getContext('2d');
    const paint = (f) => { g.fillStyle = f % 2 ? '#2f5f8f' : '#c0392b'; g.fillRect(0, 0, 160, 120); g.strokeStyle = '#d6006f'; g.lineWidth = 16; g.strokeRect(0, 0, 160, 120); };
    paint(0);
    const rec = new MediaRecorder(cv.captureStream(10), { mimeType: 'video/webm' });
    const parts = [];
    let frame = 0;
    const tick = setInterval(() => paint(frame++), 100);
    rec.ondataavailable = (e) => parts.push(e.data);
    rec.onstop = () => { clearInterval(tick); done(new Blob(parts, { type: 'video/webm' })); };
    rec.start();
    setTimeout(() => rec.stop(), 3200);
  });
  (async () => {
    const blobs = {};
    for (const s of shapes) blobs[s.key] = await draw(s.w, s.h, s.crop);
    if (withVideo) blobs['sh-vid'] = await record();
    const req = indexedDB.open('chronicles');
    req.onsuccess = () => {
      const tx = req.result.transaction(['media'], 'readwrite');
      for (const [k, blob] of Object.entries(blobs)) tx.objectStore('media').put({ key: k, blob });
      tx.oncomplete = () => resolve(true);
    };
  })();
}), [list, !!video]);

/** Writes the shapes' pictures and the video, and rewrites the moments `ph-0` to `ph-7` to them. */
async function reshape(pg) {
  const pics = [];
  for (const s of SHAPES) {
    if (!s.video) pics.push({ key: s.key, w: s.w, h: s.h, crop: s.crop });
    if (s.still) pics.push({ key: s.still, w: s.stillSize[0], h: s.stillSize[1] });
  }
  await putPictures(pg, pics, true);
  await pg.evaluate((shapes) => new Promise((resolve) => {
    const req = indexedDB.open('chronicles');
    req.onsuccess = () => {
      const tx = req.result.transaction(['moment'], 'readwrite');
      for (const s of shapes) {
        const get = tx.objectStore('moment').get(s.id);
        get.onsuccess = () => {
          const m = get.result;
          const piece = { ...m.pieces[0], file_path: s.key };
          if (s.video) { piece.kind = 'video'; piece.body = '3000'; }
          if (s.still) piece.thumb_path = s.still;
          if (s.crop) piece.edit = { v: 1, rotate: 0, crop: s.crop, filter: 'original', strokes: [], trim: null };
          if (s.turned) piece.edit = { v: 1, rotate: 90, crop: null, filter: 'original', strokes: [], trim: null };
          tx.objectStore('moment').put({ ...m, pieces: [piece] });
        };
      }
      tx.oncomplete = () => resolve(true);
    };
  }), SHAPES);
}

/** The page's pixels at points of a clip (page coordinates), as [r, g, b]: a screenshot decoded in the page. */
async function pixels(pg, clip, pts) {
  const buf = await pg.screenshot({ clip });
  return pg.evaluate(([b64, points, x0, y0]) => new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const cv = document.createElement('canvas');
      cv.width = img.width; cv.height = img.height;
      const g = cv.getContext('2d');
      g.drawImage(img, 0, 0);
      resolve(points.map(([x, y]) => Array.from(g.getImageData(Math.round(x - x0), Math.round(y - y0), 1, 1).data.slice(0, 3))));
    };
    img.src = `data:image/png;base64,${b64}`;
  }), [buf.toString('base64'), pts, clip.x, clip.y]);
}

/** Where a picture of natural size `n` drawn "contain" in a box `r` ({x, y, width, height}) stands: {x, y, w, h}. */
const contained = (r, n) => {
  const k = Math.min(r.width / n.w, r.height / n.h);
  const w = n.w * k;
  const h = n.h * k;
  return { x: r.x + (r.width - w) / 2, y: r.y + (r.height - h) / 2, w, h };
};
const near = (a, b, t) => a.every((v, i) => Math.abs(v - b[i]) <= t);
/** The card's own grey, #e3e0da (`theme.line`). */
const LINE = [227, 224, 218];

/**
 * Whether a picture is drawn whole in its frame: the border's colour just inside each corner of its rectangle `c` ({x, y, w, h}, inset
 * `i` px), and the card's grey just outside it, where the bar is `barMin` px or more (sampled `min(3, bar / 2)` px out). `box` is the frame.
 */
async function wholeAt(pg, box, c, i, barMin = 6) {
  const pts = [[c.x + i, c.y + i], [c.x + c.w - i - 1, c.y + i], [c.x + i, c.y + c.h - i - 1], [c.x + c.w - i - 1, c.y + c.h - i - 1]];
  const bars = [];
  const up = c.y - box.y;
  const side = c.x - box.x;
  if (up >= barMin) { const d = Math.min(3, up / 2); bars.push([c.x + c.w / 2, c.y - d], [c.x + c.w / 2, c.y + c.h + d - 1]); }
  if (side >= barMin) { const d = Math.min(3, side / 2); bars.push([c.x - d, c.y + c.h / 2], [c.x + c.w + d - 1, c.y + c.h / 2]); }
  const clip = { x: Math.max(0, Math.floor(box.x) - 2), y: Math.max(0, Math.floor(box.y) - 2), width: Math.ceil(box.width) + 4, height: Math.ceil(box.height) + 4 };
  const got = await pixels(pg, clip, [...pts, ...bars]);
  const corners = got.slice(0, 4);
  const barPx = got.slice(4);
  return { border: corners.every((p) => p[1] < 150 && p[0] > 150), bars: barPx.length ? barPx.every((p) => near(p, LINE, 14)) : null, corners, barPx };
}

/**
 * `seedPhotoWalk`'s walk of `n` photos, each a stop of its own 50 m on from the last, but stopped through the quiet-end question a seeded
 * old trace raises (this walk's last fix is 36 minutes old): kept whole. Leaves the page on the walk's first replay.
 */
async function seedShapesWalk(h, c, pg, n) {
  const { navUrl, BASE, at, openWalk, toStop } = h;
  const here = at(-4 + n * 0.5 + 0.2, 1.5);
  await pg.goto(navUrl);
  await pg.waitForSelector('[data-testid=start]');
  await pg.click('[data-testid=start]');
  await pg.waitForURL((u) => u.pathname === `${BASE}/walk`, { timeout: 15000 });
  for (let k = 0; k < 3; k++) {
    await c.setGeolocation({ longitude: here[0], latitude: here[1] + k * 0.000001, accuracy: 6 });
    await pg.waitForTimeout(1000);
  }
  const walk = await openWalk(pg);
  const t0 = Date.now() - 40 * 60_000;
  const steps = Math.round(((n * 0.5 + 0.2) * 100) / 7);
  const pts = Array.from({ length: steps + 1 }, (_, k) => {
    const p = at(-4 + ((n * 0.5 + 0.2) * k) / steps, 1.5);
    return { walk_id: walk.id, t: t0 + k * 5000, lon: p[0], lat: p[1], accuracy_m: 6, speed: 1.4, course: null };
  });
  const caps = Array.from({ length: n }, (_, k) => {
    const id = `ph-${k}`;
    const p = pts[Math.min(pts.length - 1, Math.round(((k + 0.4) * 50) / 7))];
    return { id, walk_id: walk.id, t: p.t, lat: p.lat, lon: p.lon, segment_id: null, piece_ids: [id], pieces: [{ id, moment_id: id, t: p.t, kind: 'photo', file_path: 'rr-photo', body: null, caption: null, caption_y: null }] };
  });
  await pg.evaluate(([id, startedAt, points, moments]) => new Promise((resolve) => {
    const req = indexedDB.open('chronicles');
    req.onsuccess = () => {
      const tx = req.result.transaction(['walk', 'trace_point', 'moment'], 'readwrite');
      const w = tx.objectStore('walk').get(id);
      w.onsuccess = () => tx.objectStore('walk').put({ ...w.result, started_at: startedAt });
      for (const p of points) tx.objectStore('trace_point').add(p);
      for (const m of moments) tx.objectStore('moment').put(m);
      tx.oncomplete = () => resolve(true);
    };
  }), [walk.id, pts[0].t - 1000, pts, caps]);
  await pg.reload();
  await pg.waitForURL((u) => u.pathname === `${BASE}/walk`, { timeout: 15000 });
  await c.setGeolocation({ longitude: here[0], latitude: here[1], accuracy: 6 });
  await pg.waitForTimeout(2000);
  await toStop(pg);
  const b = await pg.locator('[data-testid=stop]').boundingBox();
  await pg.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  await pg.mouse.down();
  await pg.waitForTimeout(1100);
  await pg.mouse.up();
  // A trace whose last fix is old asks where the walk ended: keep it all.
  await pg.getByText('Keep it all').click({ timeout: 8000 }).catch(() => {});
  await pg.waitForURL(/replay/, { timeout: 30000 });
}

/** The pictures standing on the map and the stack's entries, held: for each, its image and fit, its natural size, whether it is a tile, and its play mark. */
const readSmall = (pg) => pg.evaluate(() => {
  const R = (r) => ({ x: r.left, y: r.top, width: r.width, height: r.height });
  const rows = [];
  for (const [kind, sel] of [['standing', '[data-testid=replay-picture]'], ['stack', '[data-testid=stack-entry]']]) {
    for (const e of document.querySelectorAll(sel)) {
      if (Number(e.style.opacity || 1) < 0.9) continue;
      const img = e.querySelector('img');
      const mark = e.querySelector('[data-testid=video-mark]');
      rows.push({
        kind, key: e.getAttribute('data-key'),
        img: img ? R(img.getBoundingClientRect()) : null, fit: img ? getComputedStyle(img).objectFit : null,
        nat: img ? { w: img.naturalWidth, h: img.naturalHeight } : null, tile: !img,
        mark: mark ? R(mark.getBoundingClientRect()) : null, turn: getComputedStyle(e).transform,
      });
    }
  }
  return rows;
});

/** The next card not yet read, held and grown: its box, its picture and the video's, read at rest. */
async function readCard(pg, s) {
  let found = false;
  for (let t = 0; t < 150 && !found; t++) {
    found = await pg.evaluate(() => [...document.querySelectorAll('[data-testid=replay-card]')].some((x) => !x.__read));
    if (!found) {
      await pg.click('[data-testid=next-moment]', { timeout: 1500 }).catch(() => {});
      await pg.waitForTimeout(700);
    }
  }
  // Grown: its box has stopped changing.
  let last = '';
  for (let t = 0; t < 40; t++) {
    const now = await pg.evaluate(() => { const e = [...document.querySelectorAll('[data-testid=replay-card]')].find((x) => !x.__read); const b = e && e.children[0].getBoundingClientRect(); return b ? `${b.width.toFixed(1)}` : ''; });
    if (now && now === last) break;
    last = now;
    await pg.waitForTimeout(250);
  }
  if (s.video) await pg.waitForTimeout(1200);
  await pg.click('[data-testid=hold]').catch(() => {});
  await pg.waitForTimeout(500);
  const read = await pg.evaluate(() => {
    const e = [...document.querySelectorAll('[data-testid=replay-card]')].find((x) => !x.__read);
    if (!e) return null;
    e.__read = true;
    const R = (r) => ({ x: r.left, y: r.top, width: r.width, height: r.height });
    const img = e.querySelector('[data-testid=card-photo] img');
    const svg = e.querySelector('[data-testid=card-photo] svg');
    const video = [...e.querySelectorAll('video')].pop();
    const out = { box: R(e.children[0].getBoundingClientRect()), fit: null, img: null, svg: null, video: null, nat: null };
    if (img) { out.img = R(img.getBoundingClientRect()); out.fit = getComputedStyle(img).objectFit; out.nat = { w: img.naturalWidth, h: img.naturalHeight }; }
    if (svg) out.svg = R(svg.getBoundingClientRect());
    if (video) { out.video = R(video.getBoundingClientRect()); out.fit = getComputedStyle(video).objectFit; out.nat = { w: video.videoWidth, h: video.videoHeight }; }
    return out;
  });
  return read;
}

/**
 * Runs the walk and reads it: `life` is every display frame of a photo's card at 390 px, over each card's whole life (grow, hold,
 * tuck; the replay played through with nothing pressed); `cards[width][id]` is each card at rest, read at 390 and 320 px; `small[width]`
 * the pictures standing and the stack, held. Pictures are taken with `shot` (names `wp-...`).
 */
async function measureShapes(h) {
  const { shot, freshPage } = h;
  const { c, pg } = await freshPage('whole-pictures');
  // The first walk of a fresh browser: the tile source is read before it (as the replay journey's first walk does).
  await pg.goto(h.navUrl);
  await pg.waitForSelector('[data-testid=start]', { timeout: 30000 });
  for (let k = 0; k < 20 && !(await h.metaOf(pg, 'tile_url')); k++) await pg.waitForTimeout(1000);
  await seedShapesWalk(h, c, pg, SHAPES.length);
  await reshape(pg);
  const out = { life: null, cards: {}, small: {} };
  // Each card's whole life, nothing pressed: where its picture box and its picture are, and the photo's scale, every display frame.
  await pg.setViewportSize({ width: 390, height: 844 });
  await pg.reload();
  await pg.waitForSelector('[data-testid=replay-stage]', { timeout: 90000 }).catch(() => {});
  await pg.evaluate(() => {
    const S = (window.__whole = { frames: [], on: true });
    const tick = () => {
      if (!S.on) return;
      const card = document.querySelector('[data-testid=replay-card]');
      const ph = card && card.querySelector('[data-testid=card-photo]');
      const img = ph && ph.querySelector('img');
      if (card && ph && img) {
        const m = /scale\(([\d.]+)\)/.exec(ph.style.transform || '');
        const b = card.children[0].getBoundingClientRect();
        const r = img.getBoundingClientRect();
        S.frames.push({ scale: m ? Number(m[1]) : 1, box: [b.left, b.top, b.right, b.bottom], img: [r.left, r.top, r.right, r.bottom] });
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  await pg.waitForSelector('[data-testid=to-name], [data-testid=done]', { timeout: 240000 }).catch(() => {});
  const frames = await pg.evaluate(() => { window.__whole.on = false; return window.__whole.frames; });
  out.life = {
    n: frames.length,
    maxScale: frames.reduce((m, f) => Math.max(m, f.scale), 0),
    minScale: frames.reduce((m, f) => Math.min(m, f.scale), 1),
    outside: frames.filter((f) => f.img[0] < f.box[0] - 0.6 || f.img[1] < f.box[1] - 0.6 || f.img[2] > f.box[2] + 0.6 || f.img[3] > f.box[3] + 0.6).length,
  };
  for (const [width, height] of [[390, 844], [320, 568]]) {
    await pg.setViewportSize({ width, height });
    await pg.reload();
    await pg.waitForSelector('[data-testid=replay-stage]', { timeout: 90000 }).catch(() => {});
    out.cards[width] = {};
    for (const s of SHAPES) {
      if (s.still) {
        // These two are read on the map and in the stack: their cards are moved past.
        await readCard(pg, s);
        await pg.click('[data-testid=hold]').catch(() => {});
        continue;
      }
      const read = await readCard(pg, s);
      if (!read) { out.cards[width][s.id] = { missing: true, name: s.name }; continue; }
      await shot(pg, `wp-card-${s.id}-${width}`);
      if (!s.video && !s.crop) {
        const w = await wholeAt(pg, read.box, contained(read.img, read.nat), 2);
        out.cards[width][s.id] = { fit: read.fit, img: read.img, box: read.box, nat: read.nat, ...w, name: s.name };
      } else if (s.crop) {
        // The edited photo: its svg is the picture, its shape the crop's; its pixels are read inside the rectangle it is drawn in.
        const shape = { w: s.w * s.crop.w, h: s.h * s.crop.h };
        const r = read.svg;
        const w = await wholeAt(pg, read.box, { x: r.x, y: r.y, w: r.width, h: r.height }, 2);
        out.cards[width][s.id] = { svg: r, box: read.box, shape, ...w, name: s.name };
      } else {
        const shape = s.turned ? { w: read.nat.h, h: read.nat.w } : read.nat;
        // The video's own border at the corners of the rectangle it is drawn in, and the card's grey beside it (whole-pictures audit 3):
        // a plain video is "contain" in its element; a turned one is placed at its edited shape, so its element is that rectangle.
        const rect = s.turned ? { x: read.video.x, y: read.video.y, w: read.video.width, h: read.video.height } : contained(read.video, read.nat);
        const w = await wholeAt(pg, read.box, rect, 2);
        out.cards[width][s.id] = { fit: read.fit, video: read.video, box: read.box, nat: read.nat, shape, expect: contained(read.box, shape), ...w, name: s.name };
      }
      await pg.click('[data-testid=hold]').catch(() => {});
    }
    // Everything has been told: the pictures standing and the stack, held.
    // The last view, before the card: no card up and the scrim gone, so the pictures stand and the stack is at the edge in their own
    // colours. Held the moment it is there.
    for (let t = 0; t < 400; t++) {
      const there = await pg.evaluate((n) => {
        const scrim = document.querySelector('[data-testid=replay-scrim]');
        const dim = scrim ? Number(getComputedStyle(scrim).opacity || 0) : 0;
        return !document.querySelector('[data-testid=replay-card]') && dim < 0.01 && document.querySelectorAll('[data-testid=stack-entry]').length >= n;
      }, Math.min(7, SHAPES.length));
      if (there) break;
      await pg.waitForTimeout(100);
    }
    await pg.click('[data-testid=hold]').catch(() => {});
    await pg.waitForTimeout(400);
    const small = await readSmall(pg);
    for (const e of small) {
      // A picture's border at the corners of its own rectangle and its grey beside it, where the entry is not turned.
      const m = /^matrix\(([^)]*)\)$/.exec(e.turn);
      const turned = m ? Math.abs(Number(m[1].split(',')[1])) > 0.001 : false;
      // Not where the page's edge cuts it, and not its bars where the play mark lies over them.
      const vp = pg.viewportSize();
      const inside = e.img && e.img.x >= 2 && e.img.y >= 2 && e.img.x + e.img.width <= vp.width - 2 && e.img.y + e.img.height <= vp.height - 2;
      if (!e.img || !e.nat || turned || !inside) { e.pixels = null; continue; }
      e.pixels = await wholeAt(pg, e.img, contained(e.img, e.nat), 1, 3);
      if (e.mark) e.pixels.bars = null;
    }
    out.small[width] = small;
    await shot(pg, `wp-small-${width}`);
  }
  await c.close();
  return out;
}

module.exports = { SHAPES, measureShapes, putPictures, pixels, contained, near, wholeAt, LINE };
