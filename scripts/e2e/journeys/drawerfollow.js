// The walk's map keeps you above its raised drawer (specs/walk-map-above-drawer, DR1-DR4, G9): following on the walk, This walk
// raised, the walker's dot is drawn in the middle of the map above the drawer, moving with the drawer, with Places off and on (the
// ring then fitted first, followed after). Mock GPS on the harness's grid (a test harness only). E2E_ONLY=drawerfollow runs it alone.

async function run(h) {
  const { navUrl, BASE, at, check, shot, freshPage, switchLayer } = h;
  const id = (t) => `[data-testid=${t}]`;
  const here = at(-0.5, -0.5);
  // Where the dot is drawn, the canvas and the drawer's top, in page pixels.
  const geom = (pg) => pg.evaluate(() => {
    const r = (el) => el && el.getBoundingClientRect();
    const puck = r(document.querySelector('[data-testid=walker-puck]'));
    const canvas = [...document.querySelectorAll('canvas.maplibregl-canvas')].map(r).filter((b) => b.width > 0).pop();
    const bar = r(document.querySelector('[data-testid=walk-bar]'));
    return {
      dot: puck && puck.width ? [puck.x + puck.width / 2, puck.y + puck.height / 2] : null,
      canvas: canvas && { x: canvas.x, y: canvas.y, w: canvas.width, h: canvas.height },
      barTop: bar ? bar.y : null,
      barH: bar ? bar.height : null,
    };
  });
  const r1 = (v) => Math.round(v * 10) / 10;
  // The middle of the map above the drawer's top edge, and of its width.
  const aboveMiddle = (g) => [g.canvas.x + g.canvas.w / 2, (g.canvas.y + g.barTop) / 2];
  const near = (a, b, tol = 8) => !!a && !!b && Math.abs(a[0] - b[0]) <= tol && Math.abs(a[1] - b[1]) <= tol;
  const raise = async (pg) => {
    await pg.click(id('walk-summary'));
    await pg.waitForSelector(id('options-card'), { timeout: 5000 }).catch(() => {});
    await pg.waitForTimeout(1500);
  };
  const lower = async (pg) => {
    await pg.click(id('walk-done'));
    await pg.waitForTimeout(1500);
  };
  const fix = (c, p) => c.setGeolocation({ longitude: p[0], latitude: p[1], accuracy: 6 });
  // Samples the dot and the drawer each animation frame, for `ms`, from now (the tap that moves the drawer comes right after).
  const sample = (pg, ms) => pg.evaluate((ms) => {
    window.__dr = [];
    const t0 = performance.now();
    const step = () => {
      const puck = document.querySelector('[data-testid=walker-puck]')?.getBoundingClientRect();
      const bar = document.querySelector('[data-testid=walk-bar]')?.getBoundingClientRect();
      if (puck && bar) window.__dr.push({ y: puck.y + puck.height / 2, barTop: bar.y, barH: bar.height });
      if (performance.now() - t0 < ms) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }, ms);
  // Each sample's dot against the lift its drawer's height gives: 0 at rest, half the raised height fully up, in proportion.
  const inStep = (samples, canvas, rest, full) => samples.map((s) => {
    const lift = full > rest ? (Math.min(Math.max(s.barH, rest), full) - rest) / (full - rest) * (full / 2) : 0;
    return { y: r1(s.y), want: r1(canvas.y + canvas.h / 2 - lift), barH: r1(s.barH) };
  });
  const ringBox = async (pg) => {
    const radiusM = Number(await pg.locator('.maplibregl-map').first().evaluate((e) => e.parentElement.querySelector('[data-ring]')?.getAttribute('data-ring') || document.querySelector('[data-ring]')?.getAttribute('data-ring')).catch(() => 0));
    const center = ((await pg.locator('[data-walker]').first().getAttribute('data-walker').catch(() => '')) || '').split(',').map(Number);
    if (!radiusM || center.length !== 2) return null;
    const dLat = radiusM / 111320;
    const dLng = radiusM / (111320 * Math.cos((center[1] * Math.PI) / 180));
    const pts = [[center[0], center[1] + dLat], [center[0], center[1] - dLat], [center[0] - dLng, center[1]], [center[0] + dLng, center[1]]];
    const xy = await pg.evaluate((ps) => ps.map((p) => window.__project(p)), pts);
    return { top: r1(xy[0][1]), bottom: r1(xy[1][1]), left: r1(xy[2][0]), right: r1(xy[3][0]), radiusM };
  };

  const { c, pg } = await freshPage('drawerfollow');
  await c.addInitScript(() => { window.__perf = {}; });
  await pg.goto(navUrl);
  await pg.waitForSelector(id('start'));
  await pg.click(id('start'));
  await pg.waitForURL((u) => u.pathname === `${BASE}/walk`, { timeout: 15000 });
  await fix(c, here);
  await pg.waitForTimeout(2500);
  await switchLayer(pg, 'places', false);
  await pg.waitForTimeout(1000);

  // ---- DR1, lowered: the middle of the screen, as today.
  const g0 = await geom(pg);
  const mid0 = [g0.canvas.x + g0.canvas.w / 2, g0.canvas.y + g0.canvas.h / 2];
  check(near(g0.dot, mid0, 2), `DR1: lowered, the dot is in the middle of the screen as today (${JSON.stringify({ dot: g0.dot, mid0 })})`);
  const rest = g0.barH;

  // ---- DR2: a raise moves the dot in the same frames as the drawer's edge.
  await sample(pg, 1400);
  await pg.click(id('walk-summary'));
  await pg.waitForTimeout(1600);
  const rising = await pg.evaluate(() => window.__dr);
  const g1 = await geom(pg);
  const full = g1.barH;
  const steps = inStep(rising, g1.canvas, rest, full);
  const moving = steps.filter((s) => s.barH > rest + 4 && s.barH < full - 4);
  check(moving.length >= 3 && moving.every((s) => Math.abs(s.y - s.want) <= 8),
    `DR2: mid-raise, the dot is between where it began and where it ends, in step with the drawer's edge (${JSON.stringify(moving.slice(0, 12))})`);

  // ---- DR1, raised, Places off, 390 x 844, north-up.
  check(near(g1.dot, aboveMiddle(g1)), `DR1: following with This walk raised, the dot is in the middle of the map above the drawer and of its width, within 8 px: Places off, 390 x 844 (${JSON.stringify({ dot: g1.dot, want: aboveMiddle(g1), barTop: g1.barTop })})`);
  await shot(pg, 'drawerfollow-raised-390');
  // A later fix: still there.
  await fix(c, at(-0.5, -0.46));
  await pg.waitForTimeout(2500);
  const g1b = await geom(pg);
  check(near(g1b.dot, aboveMiddle(g1b)), `DR1: a later fix keeps the dot above the drawer, following (${JSON.stringify({ dot: g1b.dot, want: aboveMiddle(g1b) })})`);
  // Turned: the lift is along the screen's down, whatever the bearing.
  await pg.evaluate(() => window.__turn?.(90));
  await fix(c, at(-0.5, -0.48));
  await pg.waitForTimeout(2500);
  const gt = await geom(pg);
  check(near(gt.dot, aboveMiddle(gt)), `DR1: with the map turned, the dot stays in the middle of the map above the drawer (${JSON.stringify({ dot: gt.dot, want: aboveMiddle(gt) })})`);
  await shot(pg, 'drawerfollow-turned-390');
  await pg.evaluate(() => window.__turn?.(0));
  await pg.waitForTimeout(800);

  // ---- DR3: lowered, back in the middle, the map keeping no padding.
  await sample(pg, 1400);
  await pg.click(id('walk-done'));
  await pg.waitForTimeout(1600);
  const falling = inStep(await pg.evaluate(() => window.__dr), g1.canvas, rest, full).filter((s) => s.barH > rest + 4 && s.barH < full - 4);
  const g2 = await geom(pg);
  check(falling.length >= 3 && falling.every((s) => Math.abs(s.y - s.want) <= 8), `DR2: a lowering moves the dot down with the drawer's edge (${JSON.stringify(falling.slice(0, 12))})`);
  check(near(g2.dot, [g2.canvas.x + g2.canvas.w / 2, g2.canvas.y + g2.canvas.h / 2], 2), `DR3: lowered, the dot is back in the middle of the screen (${JSON.stringify({ dot: g2.dot })})`);
  const pad = await pg.evaluate(() => window.__padding?.() ?? null);
  check(!!pad && ['top', 'bottom', 'left', 'right'].every((k) => pad[k] === 0), `DR3: after a raise and a lowering, the map's padding is 0 on every side (${JSON.stringify(pad)})`);
  await shot(pg, 'drawerfollow-lowered-390');

  // ---- DR2: a drag of the drawer (its numbers take hold, as its grip does) moves the dot with it.
  {
    const grip = await pg.locator(id('walk-summary')).boundingBox();
    const gx = grip.x + grip.width / 2;
    const gy = grip.y + grip.height / 2;
    await pg.mouse.move(gx, gy);
    await pg.mouse.down();
    await pg.mouse.move(gx, gy - 60, { steps: 4 });
    await pg.mouse.move(gx, gy - 160, { steps: 6 });
    await pg.waitForTimeout(150);
    const gd = await geom(pg);
    const lift = (Math.min(Math.max(gd.barH, rest), full) - rest) / (full - rest) * (full / 2);
    const want = gd.canvas.y + gd.canvas.h / 2 - lift;
    check(gd.barH > rest + 40 && gd.barH < full && Math.abs(gd.dot[1] - want) <= 8, `DR2: a drag of the drawer moves the dot with it (${JSON.stringify({ barH: gd.barH, dot: gd.dot, want: r1(want) })})`);
    await pg.mouse.move(gx, gy, { steps: 6 });
    await pg.mouse.up();
    await pg.waitForTimeout(1500);
  }

  // ---- DR2: with reduced motion, above the drawer at once.
  await pg.emulateMedia({ reducedMotion: 'reduce' });
  await pg.waitForTimeout(500);
  await pg.click(id('walk-summary'));
  await pg.waitForTimeout(120);
  const gr = await geom(pg);
  check(gr.barH >= full - 1 && near(gr.dot, aboveMiddle(gr)), `DR2: with reduced motion, the dot is above the drawer at once (${JSON.stringify({ barH: gr.barH, dot: gr.dot, want: aboveMiddle(gr) })})`);
  await pg.click(id('walk-done'));
  await pg.waitForTimeout(300);
  await pg.emulateMedia({ reducedMotion: 'no-preference' });

  // ---- walk-map-above-drawer audit 1: Explore opened from the raised drawer comes back to the walker, not to the lifted centre.
  {
    await raise(pg);
    await pg.click(id('explore-pill'));
    await pg.waitForSelector(id('explore-sheet'), { timeout: 10000 }).catch(() => {});
    await pg.waitForTimeout(2000);
    await sample(pg, 2600);
    await pg.keyboard.press('Escape');
    await pg.waitForTimeout(2800);
    const ys = (await pg.evaluate(() => window.__dr)).map((d) => d.y);
    let jump = 0;
    for (let i = 1; i < ys.length; i++) jump = Math.max(jump, Math.abs(ys[i] - ys[i - 1]));
    const ge = await geom(pg);
    const midE = [ge.canvas.x + ge.canvas.w / 2, ge.canvas.y + ge.canvas.h / 2];
    check((await pg.locator(id('explore-sheet')).count()) === 0 && near(ge.dot, midE) && jump < 60,
      `walk-map-above-drawer audit 1: Explore opened from the raised drawer comes back with the dot in the middle (${JSON.stringify({ dot: ge.dot, midE, jump: r1(jump), frames: ys.length })})`);
  }

  // ---- DR4 (Places on, the default): the ring's fit first, then the follow.
  await switchLayer(pg, 'places', true);
  await pg.waitForTimeout(1000);
  await raise(pg);
  await pg.waitForTimeout(1000);
  const g4 = await geom(pg);
  const ring1 = await ringBox(pg);
  check(!!ring1 && near(g4.dot, aboveMiddle(g4)) && ring1.top >= g4.canvas.y && ring1.bottom <= g4.barTop,
    `DR4: with Places on, raising fits the ring above the drawer, the dot in its middle (${JSON.stringify({ dot: g4.dot, want: aboveMiddle(g4), ring1, barTop: g4.barTop })})`);
  check(near(g4.dot, aboveMiddle(g4)), `DR1: following with This walk raised, the dot is in the middle of the map above the drawer and of its width, within 8 px: Places on, 390 x 844 (${JSON.stringify({ dot: g4.dot, want: aboveMiddle(g4) })})`);
  await shot(pg, 'drawerfollow-ring-390');
  await fix(c, at(-0.5, -0.44));
  await pg.waitForTimeout(2500);
  const g4b = await geom(pg);
  const ring1b = await ringBox(pg);
  check(!!ring1b && near(g4b.dot, aboveMiddle(g4b)) && ring1b.top >= g4b.canvas.y && ring1b.bottom <= g4b.barTop,
    `DR4: once the ring's fit lands, a later fix leaves the dot above the drawer and the ring whole above its edge (${JSON.stringify({ dot: g4b.dot, want: aboveMiddle(g4b), ring1b, barTop: g4b.barTop })})`);
  // DR3: lowered and raised again, the ring's fit lands on the same box.
  await lower(pg);
  await raise(pg);
  await pg.waitForTimeout(1000);
  const ring2 = await ringBox(pg);
  check(!!ring1b && !!ring2 && ['top', 'bottom', 'left', 'right'].every((k) => Math.abs(ring1b[k] - ring2[k]) <= 2),
    `DR3: after a raise and a lowering, raising with Places on fits the ring to the same box, within 2 px (${JSON.stringify({ ring1b, ring2 })})`);

  // ---- DR2: a pan while it is up stops following.
  {
    const g = await geom(pg);
    const x = g.canvas.x + g.canvas.w / 2;
    // Between the top row and the drawer, on bare map.
    const y = g.barTop - 90;
    await pg.mouse.move(x - 40, y);
    await pg.mouse.down();
    await pg.mouse.move(x + 40, y + 30, { steps: 10 });
    await pg.mouse.up();
    await pg.waitForTimeout(600);
    const cam = async () => ((await pg.locator('.maplibregl-map').first().getAttribute('data-center')) || '0,0').split(',').map(Number);
    const before = await geom(pg);
    const cam0 = await cam();
    await fix(c, at(-0.4, -0.4));
    await pg.waitForTimeout(2500);
    const after = await geom(pg);
    const cam1 = await cam();
    const moved = before.dot && after.dot ? Math.hypot(after.dot[0] - before.dot[0], after.dot[1] - before.dot[1]) : 0;
    const camMoved = Math.hypot((cam1[0] - cam0[0]) * 111320 * Math.cos((cam0[1] * Math.PI) / 180), (cam1[1] - cam0[1]) * 111320);
    check(moved > 15 && camMoved < 1 && !near(after.dot, aboveMiddle(after)), `DR2: a pan while it is up stops following: a later fix leaves the camera where the pan left it (${JSON.stringify({ before: before.dot, after: after.dot, moved: r1(moved), camMoved: r1(camMoved) })})`);
    // The degenerate place: panned, the dot may sit near or under the drawer's edge, as a pan leaves it today.
    await shot(pg, 'drawerfollow-panned-390');
    await lower(pg);
    await pg.click(id('recenter')).catch(() => {});
    await pg.waitForTimeout(1500);
  }

  // ---- DR1 and DR4 at 320 x 568: Places on, then off.
  // Back on the grid's streets, so the small screen's pictures have a map under the dot (audit 2).
  await fix(c, here);
  await pg.waitForTimeout(2500);
  await pg.setViewportSize({ width: 320, height: 568 });
  await pg.waitForTimeout(2500);
  await raise(pg);
  await pg.waitForTimeout(1000);
  const s4 = await geom(pg);
  const sRing = await ringBox(pg);
  {
    // walk-map-above-drawer audit 2: the ring is drawn, not only reckoned: its pixels over its box, above the drawer.
    const drawn = sRing ? await pg.evaluate((r) => {
      const c = [...document.querySelectorAll('canvas.maplibregl-canvas')].filter((e) => e.getBoundingClientRect().width > 0).pop().getBoundingClientRect();
      return window.__renderedIn?.([[r.left - c.x, r.top - c.y], [r.right - c.x, r.bottom - c.y]]) ?? [];
    }, sRing) : [];
    check(drawn.some((l) => l.startsWith('ring')) && !!sRing && sRing.bottom <= s4.barTop, `walk-map-above-drawer audit 2: at 320 x 568 the ring's pixels are drawn above the drawer (${JSON.stringify({ drawn: drawn.filter((l) => l.startsWith('ring')), sRing, barTop: s4.barTop })})`);
  }
  check(near(s4.dot, aboveMiddle(s4)) && !!sRing && sRing.top >= s4.canvas.y && sRing.bottom <= s4.barTop,
    `DR1: following with This walk raised, the dot is in the middle of the map above the drawer and of its width, within 8 px: Places on, 320 x 568 (${JSON.stringify({ dot: s4.dot, want: aboveMiddle(s4), sRing, barTop: s4.barTop })})`);
  await shot(pg, 'drawerfollow-ring-320x568');
  await lower(pg);
  await switchLayer(pg, 'places', false);
  await pg.waitForTimeout(800);
  await raise(pg);
  const s1 = await geom(pg);
  check(near(s1.dot, aboveMiddle(s1)), `DR1: following with This walk raised, the dot is in the middle of the map above the drawer and of its width, within 8 px: Places off, 320 x 568 (${JSON.stringify({ dot: s1.dot, want: aboveMiddle(s1), barTop: s1.barTop })})`);
  await shot(pg, 'drawerfollow-raised-320x568');
  await lower(pg);
  await switchLayer(pg, 'places', true);
  await c.close();
}

module.exports = {
  name: 'drawerfollow',
  covers: [
    'src/lib/followLift.ts',
    'src/components/walk/ReadyBar.tsx',
    'src/components/map/WalkMap.web.tsx',
    'src/app/walk.tsx',
  ],
  run,
};
