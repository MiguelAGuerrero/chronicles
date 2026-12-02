// A capture is placed from fixes that agree (G20, specs/capture-placed-from-agreeing-fixes, AF1-AF9): the walker walks,
// the fixes stop for five minutes, the first fix back is 200 m to one side at 35 m accuracy and the fixes after it are at
// the walker's true place. A note begun as the line comes back is held: its row has no place and its pin is not at the
// dropped fix; three fixes later it is placed once, within 30 m of the walker. As `hidden` does, the page's clock and the
// fixes' times jump together (`__shift`) to make a gap in seconds; the position is the browser's mock GPS, a test harness
// only. E2E_ONLY=capplace runs it alone.

const momentsOf = (pg) => pg.evaluate(() => new Promise((resolve) => {
  const timer = setTimeout(() => resolve([]), 5000);
  const req = indexedDB.open('chronicles');
  req.onerror = () => { clearTimeout(timer); resolve([]); };
  req.onsuccess = () => {
    const conn = req.result;
    const g = conn.transaction('moment', 'readonly').objectStore('moment').getAll();
    g.onsuccess = () => {
      clearTimeout(timer);
      conn.close();
      resolve(g.result.map((m) => ({ id: m.id, t: m.t, lat: m.lat ?? null, lon: m.lon ?? null, body: m.pieces?.[0]?.body ?? null, kind: m.pieces?.[0]?.kind ?? null })));
    };
    g.onerror = () => { clearTimeout(timer); conn.close(); resolve([]); };
  };
}));

async function run(h) {
  const { navUrl, start, check, shot, freshPage, toStop, scriptsDir } = h;
  const path = require('path');
  const { c, pg } = await freshPage('capplace');
  await c.addInitScript(() => {
    window.__shift = 0;
    window.__watches = 0;
    window.__perf = window.__perf || {};
    const now = Date.now.bind(Date);
    Date.now = () => now() + window.__shift;
    const g = navigator.geolocation;
    const watch = g.watchPosition.bind(g);
    g.watchPosition = (ok, err, o) => {
      window.__watches++;
      return watch((p) => ok({ coords: p.coords, timestamp: p.timestamp + window.__shift }), err, o);
    };
  });
  const mLat = 1 / 111320;
  const mLon = 1 / (111320 * Math.cos((start[1] * Math.PI) / 180));
  // The walker's true place: metres south of the start; the fixes come from it, a second apart.
  let y = 0;
  const trueAt = (south) => [start[0], start[1] - south * mLat];
  const here = () => trueAt(y);
  const step = async (aside = 0, accuracy = 6) => {
    y += 1.4;
    const p = trueAt(y);
    await c.setGeolocation({ longitude: p[0] + aside * mLon, latitude: p[1], accuracy });
    return p;
  };
  const walk = async (n) => { for (let i = 0; i < n; i++) { await step(); await pg.waitForTimeout(1000); } };
  const metres = (a, b) => Math.hypot((a[0] - b[0]) / mLon, (a[1] - b[1]) / mLat);
  const project = (p) => pg.evaluate((q) => window.__project?.(q) ?? null, p);
  const px30 = async () => {
    const a = await project(here());
    const b = await project([here()[0] + 30 * mLon, here()[1]]);
    return a && b ? Math.abs(b[0] - a[0]) : 30;
  };
  // Every note pin drawn: where each foot is on the screen.
  const pinFeet = () => pg.evaluate(() => [...document.querySelectorAll('.maplibregl-map [aria-label^="Note, "][aria-label$=". Open"]')]
    .filter((x) => x.offsetParent)
    .map((e) => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.bottom]; }));
  const note = async (text) => {
    await pg.click('[data-testid=cap-note]');
    await pg.fill('[data-testid=note-input]', text);
    await pg.click('[data-testid=note-done]');
  };
  const rowOf = async (text) => (await momentsOf(pg)).find((m) => m.body === text) ?? null;

  await pg.goto(navUrl);
  await pg.waitForSelector('[data-testid=start]');
  await pg.waitForTimeout(1500);
  await pg.click('[data-testid=start]');
  await pg.waitForURL(/\/walk/, { timeout: 30000 });
  await pg.waitForSelector('[data-testid=cap-note]', { timeout: 15000 });
  await walk(24);
  await pg.waitForTimeout(2500);

  // AF5: a note made mid-walk, with fixes coming, is placed at once at the walker's place, as before.
  await note('Mid walk, the line steady.');
  await pg.waitForTimeout(800);
  const mid = await rowOf('Mid walk, the line steady.');
  check(!!mid && mid.lat != null && metres([mid.lon, mid.lat], here()) < 30,
    `AF5: a note made with fixes coming is placed at once, within 30 m of the walker (${JSON.stringify(mid)})`);

  // The gap: five minutes with no fix, the walker 420 m on; the first fix back 200 m to one side at 35 m accuracy.
  await pg.evaluate(() => { window.__shift += 300_000; });
  y += 420;
  const outlier = await step(200, 35);
  const outlierAt = [outlier[0] + 200 * mLon, outlier[1]];
  const watchesBefore = await pg.evaluate(() => window.__watches);
  await note('As the line came back.');
  const watchesAfter = await pg.evaluate(() => window.__watches);
  const walkerAtNote = here();
  await pg.waitForTimeout(300);
  const held = await rowOf('As the line came back.');
  const feet = await pinFeet();
  const near = await project(outlierAt);
  const thirty = await px30();
  check(!!held && held.lat == null && held.lon == null, `AF1, AF4: a note begun as the line comes back is kept with no place yet (${JSON.stringify(held)})`);
  check(watchesAfter === watchesBefore, `AF1: no one-shot read is asked for while the fixes disagree (${watchesBefore} watches before, ${watchesAfter} after)`);
  check(!near || feet.every((f) => Math.hypot(f[0] - near[0], f[1] - near[1]) > thirty),
    `AF2, AF4: no pin is at the first fix back, 200 m to the side (${JSON.stringify({ feet, near, thirty })})`);
  await shot(pg, 'capplace-held-390');
  await pg.setViewportSize({ width: 320, height: 640 });
  await pg.waitForTimeout(800);
  await shot(pg, 'capplace-held-320');
  await pg.setViewportSize({ width: 390, height: 844 });
  await pg.waitForTimeout(500);
  // Three fixes at the walker's true place: they agree, and the note is placed once.
  await pg.waitForTimeout(700);
  for (let i = 0; i < 4; i++) { await step(); await pg.waitForTimeout(1000); }
  await pg.waitForTimeout(3500);
  const placed = await rowOf('As the line came back.');
  const true0 = trueAt(y - 1.4 * 4);
  check(!!placed && placed.lat != null && metres([placed.lon, placed.lat], walkerAtNote) < 30 && metres([placed.lon, placed.lat], walkerAtNote) < metres([placed.lon, placed.lat], outlierAt),
    `AF3, AF4: three fixes later the row holds a place within 30 m of the walker, on the walker's side (${JSON.stringify(placed)} ${JSON.stringify(true0)})`);
  const feet2 = await pinFeet();
  const dot = await project(here());
  const thirty2 = await px30();
  check(!!dot && feet2.some((f) => Math.hypot(f[0] - dot[0], f[1] - dot[1]) <= thirty2 * 1.5),
    `AF3, AF4: its pin is within 30 m of the walker's dot (${JSON.stringify({ feet2, dot, thirty2 })})`);
  await shot(pg, 'capplace-placed-390');
  await pg.setViewportSize({ width: 320, height: 640 });
  await pg.waitForTimeout(800);
  await shot(pg, 'capplace-placed-320');
  await pg.setViewportSize({ width: 390, height: 844 });
  await pg.waitForTimeout(500);
  // Its place never moves after: more fixes change nothing.
  await walk(4);
  const later = await rowOf('As the line came back.');
  check(!!later && !!placed && later.lat === placed.lat && later.lon === placed.lon, 'AF3: its place never moves after it is made');

  // AF9: a second note held across a Minimize is placed by whichever screen is in front when the fixes agree.
  await pg.evaluate(() => { window.__shift += 120_000; });
  y += 168;
  await step(200, 35);
  await note('Held across a minimize.');
  await pg.waitForTimeout(200);
  const held2 = await rowOf('Held across a minimize.');
  await pg.click('[data-testid=walk-minimize]');
  await pg.waitForTimeout(800);
  for (let i = 0; i < 5; i++) { await step(); await pg.waitForTimeout(1000); }
  await pg.waitForTimeout(3500);
  const placed2 = await rowOf('Held across a minimize.');
  check(!!held2 && held2.lat == null && !!placed2 && placed2.lat != null && metres([placed2.lon, placed2.lat], here()) < 30,
    `AF9: a note held when the walk is minimized is placed when the fixes agree (${JSON.stringify({ held2, placed2 })})`);

  // capture-placed-from-agreeing-fixes audit 2: a photo begun as the line comes back goes the same way (its own call to the camera
  // asks for no one-shot read) and is placed once, from the line.
  await pg.click('[data-testid=tab-navigate]');
  await pg.waitForSelector('[data-testid=walk-actions]', { timeout: 15000 });
  await pg.evaluate(() => { window.__shift += 120_000; });
  y += 168;
  const photoOutlier = await step(200, 35);
  const photoWalker = here();
  const photoWatchesBefore = await pg.evaluate(() => window.__watches);
  const [chooser] = await Promise.all([pg.waitForEvent('filechooser'), pg.click('[data-testid=cap-photo]')]);
  await chooser.setFiles(path.join(scriptsDir, 'fixtures', 'photo.jpg'));
  await pg.waitForSelector('[data-testid=media-editor]', { timeout: 10000 }).catch(() => {});
  await pg.click('[data-testid=edit-done]').catch(() => {});
  await pg.waitForSelector('[data-testid=media-editor]', { state: 'detached', timeout: 10000 }).catch(() => {});
  const photoOf = async () => (await momentsOf(pg)).find((m) => m.kind === 'photo') ?? null;
  const heldPhoto = await photoOf();
  const photoWatchesAfter = await pg.evaluate(() => window.__watches);
  check(!!heldPhoto && heldPhoto.lat == null && photoWatchesAfter === photoWatchesBefore,
    `audit 2, AF1: a photo begun as the line comes back is kept with no place and asks for no one-shot read (${JSON.stringify({ heldPhoto, photoWatchesBefore, photoWatchesAfter })})`);
  for (let i = 0; i < 5; i++) { await step(); await pg.waitForTimeout(1000); }
  await pg.waitForTimeout(3500);
  const placedPhoto = await photoOf();
  check(!!placedPhoto && placedPhoto.lat != null && metres([placedPhoto.lon, placedPhoto.lat], photoWalker) < 30 && metres([placedPhoto.lon, placedPhoto.lat], photoWalker) < metres([placedPhoto.lon, placedPhoto.lat], [photoOutlier[0] + 200 * mLon, photoOutlier[1]]),
    `audit 2, AF3: the photo is placed once the fixes agree, within 30 m of the walker (${JSON.stringify(placedPhoto)})`);
  // After Stop the placed notes stay where they were placed, and the replay opens on the walk.
  await toStop(pg);
  const stopBox = await pg.locator('[data-testid=stop]').boundingBox();
  await pg.mouse.move(stopBox.x + stopBox.width / 2, stopBox.y + stopBox.height / 2);
  await pg.mouse.down();
  await pg.waitForTimeout(1100);
  await pg.mouse.up();
  await pg.waitForURL(/\/replay\//, { timeout: 30000 }).catch(() => {});
  await pg.waitForTimeout(1500);
  const after = await rowOf('As the line came back.');
  check(/\/replay\//.test(pg.url()) && !!after && !!placed && after.lat === placed.lat && after.lon === placed.lon,
    `AF4: after Stop the replay opens and the note is where it was placed, on the walked line (${pg.url()} ${JSON.stringify({ placed, after })})`);
  await c.close();
}

module.exports = {
  name: 'capplace',
  covers: [
    'src/lib/{geo,rides,pieceStamp,useCaptures,useLiveTrace}.ts',
    'src/app/walk.tsx',
    'src/components/RecordingBar.tsx',
    'src/components/journal/OpenLine.tsx',
  ],
  run,
};
