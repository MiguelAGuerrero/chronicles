// You and the area (specs/you-and-the-area, YA1-YA5, G35): one round edge button above Locate on the Explore tab and on Navigate's raised
// Explore sheet fits the map once to your dot and the selected area. The tab, the sheet ready and walking, at 390 x 844 and on the short
// phones; the areas are the snap world's, the position the browser's mock GPS (a test harness only). E2E_ONLY=youandarea runs it alone;
// YA_ONLY=tab,arrives,hint,sheet,walk,short runs only those blocks.

const INK = 'rgb(29, 36, 48)';
const WHITE = 'rgb(255, 255, 255)';

async function run(h) {
  const { exploreUrl, navUrl, check, shot, freshPage, snapWorld, start } = h;
  snapWorld.serve = true;
  const id = (t) => `[data-testid=${t}]`;
  const box = async (pg, sel) => {
    const b = await pg.locator(sel).filter({ visible: true }).first().boundingBox({ timeout: 2500 }).catch(() => null);
    return b && { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height), r: Math.round(b.x + b.width), b: Math.round(b.y + b.height) };
  };
  const overlap = (a, b) => !!a && !!b && a.x < b.r && b.x < a.r && a.y < b.b && b.y < a.b;
  const within = (b, vw, vh) => !!b && b.x >= 0 && b.y >= 0 && b.r <= vw && b.b <= vh;
  // A real tap reaches it: Playwright's trial click fails when something else covers its centre.
  const reachable = (pg, sel) => pg.locator(sel).filter({ visible: true }).first().click({ trial: true, timeout: 3000 }).then(() => true, () => false);
  const shown = (pg, t) => pg.locator(id(t)).filter({ visible: true }).count();
  const names = (pg) => pg.evaluate(() => [...document.querySelectorAll('[data-testid=atlas-tile]')].filter((e) => e.offsetParent).map((e) => ({ name: e.dataset.name, sel: e.dataset.selected })));
  const selectedName = async (pg) => (await names(pg)).find((t) => t.sel === '1')?.name ?? null;
  const select = async (pg, name) => {
    await pg.locator(`${id('atlas-tile')}[data-name="${name}"]`).filter({ visible: true }).first().click();
    await pg.waitForFunction((n) => [...document.querySelectorAll(`[data-testid=atlas-tile][data-name="${n}"]`)].some((e) => e.dataset.selected === '1'), name, { timeout: 10000 }).catch(() => {});
    await pg.waitForTimeout(2500);
  };
  // The box the button fits (`data-box`, west,south,east,north) and where its corners and you land on screen.
  const boxOf = async (pg) => ((await pg.locator(id('you-and-area')).first().getAttribute('data-box').catch(() => null)) || '').split(',').map(Number);
  const onScreen = (pg, pts) => pg.evaluate((ps) => ps.map((p) => window.__project(p).map(Math.round)), pts);
  const corners = (b) => [[b[0], b[1]], [b[0], b[3]], [b[2], b[1]], [b[2], b[3]]];
  const inside = (xy, r) => xy.every(([x, y]) => x >= r.x - 2 && x <= r.r + 2 && y >= r.y - 2 && y <= r.b + 2);
  const style = (pg) => pg.locator(id('you-and-area')).first().evaluate((e) => {
    const s = getComputedStyle(e);
    const glyph = e.querySelector('div[dir], span, div');
    return { bg: s.backgroundColor, border: s.borderColor, w: e.getBoundingClientRect().width, h: e.getBoundingClientRect().height, label: e.getAttribute('aria-label'), glyph: glyph ? getComputedStyle(glyph).color : null };
  });
  const locateStyle = (pg) => pg.locator(id('locate')).filter({ visible: true }).first().evaluate((e) => { const s = getComputedStyle(e); return { bg: s.backgroundColor, border: s.borderColor }; });
  // Your dot (7 px and its 2 px white ring) clear of each button by `gap`: the distance from its centre to the button's box.
  const clearOf = (xy, boxes, gap = 8, r = 9) => !!xy && boxes.filter(Boolean).every((b) => Math.hypot(Math.max(b.x - xy[0], 0, xy[0] - b.r), Math.max(b.y - xy[1], 0, xy[1] - b.b)) >= r + gap);
  const youOn = async (pg) => {
    const w = ((await pg.locator('[data-walker]').first().getAttribute('data-walker').catch(() => null)) || '').split(',').map(Number);
    return w.length === 2 && w.every(Number.isFinite) ? w : h.start;
  };
  const buttons = (pg, ts) => Promise.all(ts.map((t) => box(pg, id(t))));
  const TAB_BUTTONS = ['locate', 'you-and-area', 'atlas-move-map', 'compass'];
  const SHEET_BUTTONS = ['locate', 'recenter', 'you-and-area', 'walk-back', 'compass', 'moment-photo', 'moment-voice', 'moment-note', 'cap-photo', 'cap-voice', 'cap-note'];
  const camOf = async (pg) => ((await pg.locator('.maplibregl-map').first().getAttribute('data-center')) || '0,0').split(',').map(Number);
  const mAway = (a, b) => Math.hypot((a[0] - b[0]) * 111320 * Math.cos((a[1] * Math.PI) / 180), (a[1] - b[1]) * 111320);

  const only = (process.env.YA_ONLY ?? '').split(',').filter(Boolean);
  const on = (name) => !only.length || only.includes(name);

  const openTab = async (label, vw, vh, opts = {}) => {
    const { c, pg } = await freshPage(label, { permissions: ['geolocation'], ...opts });
    await c.addInitScript(() => { window.__perf = {}; });
    await pg.setViewportSize({ width: vw, height: vh });
    await pg.goto(exploreUrl);
    await pg.waitForFunction(() => document.querySelectorAll('[data-testid=atlas-tile]').length >= 2, null, { timeout: 60000 }).catch(() => {});
    await pg.waitForTimeout(2500);
    return { c, pg };
  };

  // ---- The Explore tab at 390 x 844, then at 320: YA1, YA2, YA3, YA5.
  if (on('tab')) {
    const { c, pg } = await openTab('youandarea-tab', 390, 844);
    await pg.waitForSelector(id('you-and-area'), { timeout: 15000 }).catch(() => {});
    const btn = await box(pg, id('you-and-area'));
    const loc = await box(pg, id('locate'));
    const mm = await box(pg, id('atlas-move-map'));
    check(!!btn && !!loc && !!mm && Math.abs(btn.x - loc.x) <= 1 && btn.b <= loc.y && loc.y - btn.b <= 14 && !overlap(btn, mm) && mm.b <= btn.y && (await reachable(pg, id('you-and-area'))),
      `YA1: on the tab, with an area selected and your dot, the button is drawn directly above Locate, nothing in the column over it, one tap (${JSON.stringify({ btn, loc, mm })})`);
    const st = await style(pg);
    const ls = await locateStyle(pg);
    const sel0 = await selectedName(pg);
    check(st.w === 44 && st.h === 44 && st.bg === WHITE && st.bg === ls.bg && st.border === ls.border && st.glyph === INK && st.label === `Show you and ${sel0}` && !/\d/.test(st.label.replace(sel0, '')),
      `YA5: the edge buttons' 44 pt white disc with an ink glyph, never the accent, spoken "Show you and <the area>" (${JSON.stringify({ st, ls, sel0 })})`);
    // The degenerate box: you inside the selected area (your own town, the first selection): pictured.
    await pg.click(id('you-and-area'));
    await pg.waitForTimeout(2500);
    await shot(pg, 'youandarea-tab-own-390');
    const tilesBefore = await names(pg);
    const far = tilesBefore.find((t) => t.sel !== '1')?.name;
    await select(pg, far);
    const row = await box(pg, id('atlas-row')) ?? await box(pg, id('atlas-tile'));
    const map = await box(pg, '.maplibregl-map');
    const preTap = await names(pg);
    await pg.click(id('you-and-area'));
    await pg.waitForTimeout(2500);
    const b1 = await boxOf(pg);
    const [you1, ...c1] = await onScreen(pg, [start, ...corners(b1)]);
    const view = { x: map.x, y: map.y, r: map.r, b: Math.min(map.b, row ? row.y : map.b) };
    const tilesAfter = await names(pg);
    check(b1.length === 4 && inside([you1], view) && inside(c1, view) && you1[0] + 9 <= loc.x && JSON.stringify(tilesAfter) === JSON.stringify(preTap) && (await selectedName(pg)) === far
      && tilesAfter.length === tilesBefore.length && (await shown(pg, 'atlas-card')) === 0,
      `YA2: on the tab one tap frames your dot and the selected area together, the dot clear of the edge column, the selection and the row unchanged (${JSON.stringify({ far, b1, you1, c1, view, columnX: loc.x })})`);
    {
      const bs = await buttons(pg, TAB_BUTTONS);
      check(clearOf(you1, bs), `you-and-the-area audit 2: after the tap your dot is clear of every edge and capture button by 8 px: the tab at 390 x 844 (${JSON.stringify({ you1, bs })})`);
    }
    await shot(pg, 'youandarea-tab-390');
    // YA3: a second tap fits the same box again; selecting another card frames that card as today.
    const cam1 = await camOf(pg);
    const z1 = Number(await pg.locator('.maplibregl-map').first().getAttribute('data-zoom'));
    await select(pg, tilesBefore.find((t) => t.name !== far)?.name);
    const camOther = await camOf(pg);
    await select(pg, far);
    await pg.click(id('you-and-area'));
    await pg.waitForTimeout(2500);
    const cam2 = await camOf(pg);
    const z2 = Number(await pg.locator('.maplibregl-map').first().getAttribute('data-zoom'));
    check(mAway(cam1, cam2) < 20 && Math.abs(z1 - z2) < 0.05 && mAway(cam1, camOther) > 50,
      `YA3: a second tap fits the same box again; another card selected between frames that card as today (${JSON.stringify({ cam1, cam2, z1, z2, camOther })})`);
    // YA1: a long-pressed spot open: no button (the spot's card holds Locate's place).
    const pt = await h.bareMapPoint(pg);
    await pg.mouse.move(pt.x, pt.y);
    await pg.mouse.down();
    await pg.waitForTimeout(700);
    await pg.mouse.up();
    await pg.waitForSelector(id('look-here'), { timeout: 5000 }).catch(() => {});
    const spotOpen = (await shown(pg, 'look-here')) > 0;
    check(spotOpen && (await shown(pg, 'you-and-area')) === 0, `YA1: not drawn while a long-pressed spot is open on the tab (spot ${spotOpen})`);
    await pg.locator(`${id('atlas-spot')} [aria-label=Close]`).first().click().catch(() => {});
    await pg.waitForTimeout(800);
    // 320 wide, and 320 x 568.
    for (const [vw, vh] of [[320, 700], [320, 568]]) {
      await pg.setViewportSize({ width: vw, height: vh });
      await pg.waitForTimeout(1500);
      const b = await box(pg, id('you-and-area'));
      const l = await box(pg, id('locate'));
      const m = await box(pg, id('atlas-move-map'));
      check(within(b, vw, vh) && !!l && b.b <= l.y && !overlap(b, m) && (await reachable(pg, id('you-and-area'))),
        `YA5: on the tab at ${vw} x ${vh} the button is whole, above Locate, clear of Move map and one tap (${JSON.stringify({ b, l, m })})`);
      const lay = await box(pg, id('layers'));
      check(within(m, vw, vh) && !!lay && m.y >= lay.b && !overlap(m, b) && !overlap(m, l) && (await reachable(pg, id('atlas-move-map'))),
        `YA5: on the tab at ${vw} x ${vh} Move map stays on the map, under the Layers button and clear of the column (${JSON.stringify({ m, lay, b, l })})`);
      await pg.click(id('you-and-area'));
      await pg.waitForTimeout(2500);
      const [dot] = await onScreen(pg, [start]);
      const bs = await buttons(pg, TAB_BUTTONS);
      check(clearOf(dot, bs), `you-and-the-area audit 2: after the tap your dot is clear of every edge and capture button by 8 px: the tab at ${vw} x ${vh} (${JSON.stringify({ dot, bs })})`);
      await shot(pg, `youandarea-tab-${vw}x${vh}`);
    }
    await c.close();
  }

  // ---- The tab with no position, then the position arriving after a selection: YA1.
  if (on('arrives')) {
    const { c, pg } = await openTab('youandarea-arrives', 390, 844);
    await c.clearPermissions();
    await pg.reload();
    await pg.waitForFunction(() => document.querySelectorAll('[data-testid=atlas-tile]').length >= 1, null, { timeout: 60000 }).catch(() => {});
    await pg.waitForTimeout(3000);
    const sel = await selectedName(pg);
    const mm1 = await box(pg, id('atlas-move-map'));
    const locShown = (await shown(pg, 'locate')) > 0;
    check(!!sel && locShown && (await shown(pg, 'you-and-area')) === 0,
      `YA1: with no position the button is not drawn, an area selected and Locate in the column (${JSON.stringify({ sel, locShown })})`);
    await shot(pg, 'youandarea-tab-nofix-390');
    await c.grantPermissions(['geolocation']);
    await c.setGeolocation({ longitude: start[0], latitude: start[1], accuracy: 6 });
    await pg.locator(id('locate')).filter({ visible: true }).first().click().catch(() => {});
    await pg.waitForSelector(id('you-and-area'), { timeout: 15000 }).catch(() => {});
    await pg.waitForTimeout(1500);
    const mm2 = await box(pg, id('atlas-move-map'));
    check((await shown(pg, 'you-and-area')) === 1 && !!mm1 && !!mm2 && mm1.y === mm2.y && mm1.x === mm2.x,
      `YA1: Move map holds its place on the tab when the position arrives after a selection (${JSON.stringify({ mm1, mm2 })})`);
    await c.close();
  }

  // ---- The press hint coming and going on a short phone, the cards arriving under it: the tab's column holds still (the review's auditor 3).
  if (on('hint')) {
    const { c, pg } = await freshPage('youandarea-hint', { permissions: ['geolocation'] });
    await c.addInitScript(() => { window.__perf = {}; });
    await pg.setViewportSize({ width: 320, height: 568 });
    await pg.goto(exploreUrl);
    const up = await pg.locator(id('atlas-press-hint')).first().waitFor({ state: 'visible', timeout: 60000 }).then(() => true, () => false);
    // As the hint shows (the cards may still be on their way), then with the cards in and an area selected, then with the hint gone.
    const m0 = await box(pg, id('atlas-move-map'));
    await pg.waitForFunction(() => [...document.querySelectorAll('[data-testid=atlas-tile]')].some((e) => e.dataset.selected === '1'), null, { timeout: 30000 }).catch(() => {});
    await pg.waitForTimeout(500);
    const stillUp = (await shown(pg, 'atlas-press-hint')) > 0;
    const m1 = await box(pg, id('atlas-move-map'));
    const map1 = await box(pg, '.maplibregl-map');
    await pg.locator(id('atlas-press-hint')).first().waitFor({ state: 'hidden', timeout: 20000 }).catch(() => {});
    await pg.waitForTimeout(1000);
    const gone = (await shown(pg, 'atlas-press-hint')) === 0;
    const m2 = await box(pg, id('atlas-move-map'));
    const map2 = await box(pg, '.maplibregl-map');
    // Its column throughout, and its height above the map's bottom with the hint up and gone (the map's bottom rises as the cards come in, as at the base).
    check(up && stillUp && gone && !!m0 && !!m1 && !!m2 && !!map1 && !!map2 && m0.x === m2.x && m1.x === m2.x && map1.b - m1.b === map2.b - m2.b,
      `you-and-the-area audit 3: showing the press hint does not move Move map at 320 x 568 (${JSON.stringify({ up, stillUp, gone, m0, m1, m2, map1, map2 })})`);
    await c.close();
  }

  const openNav = async (label, vw, vh) => {
    const { c, pg } = await freshPage(label, { permissions: ['geolocation', 'microphone'] });
    await c.addInitScript(() => { window.__perf = {}; });
    await pg.setViewportSize({ width: vw, height: vh });
    await pg.goto(navUrl);
    await pg.waitForSelector(id('start'), { timeout: 60000 });
    await pg.waitForSelector(id('explore-pill'), { timeout: 15000 });
    await pg.waitForTimeout(2500);
    return { c, pg };
  };
  const raise = async (pg) => {
    await pg.click(id('explore-pill'));
    await pg.waitForSelector(id('explore-sheet'), { timeout: 10000 });
    await pg.waitForFunction(() => document.querySelectorAll('[data-testid=atlas-tile]').length >= 2, null, { timeout: 60000 }).catch(() => {});
    await pg.waitForTimeout(1500);
  };
  const lower = async (pg) => {
    await pg.click(id('explore-pill'));
    await pg.waitForSelector(id('explore-sheet'), { state: 'detached', timeout: 5000 }).catch(() => {});
  };
  // What the map shows above the sheet and below the pill's row.
  const sheetView = async (pg, vw) => {
    const sheet = await box(pg, id('explore-sheet'));
    const pill = await box(pg, id('explore-pill'));
    return { x: 0, y: pill ? pill.b : 0, r: vw, b: sheet ? sheet.y : 0 };
  };

  // ---- Navigate's sheet, ready, at 390 x 844 and 320 x 568: YA1, YA2, YA5.
  if (on('sheet')) {
    const { c, pg } = await openNav('youandarea-sheet', 390, 844);
    check((await shown(pg, 'you-and-area')) === 0, 'YA1: on Navigate with the sheet down there is no button');
    await raise(pg);
    await pg.waitForSelector(id('you-and-area'), { timeout: 15000 }).catch(() => {});
    const btn = await box(pg, id('you-and-area'));
    const loc = await box(pg, id('locate'));
    const sheet = await box(pg, id('explore-sheet'));
    const note = await box(pg, id('moment-note'));
    // The row whole on a tall phone (XN13's "a tall phone keeps the row whole", with the cap's third slot).
    const rowScroll = await pg.locator(id('explore-sheet-row')).first().evaluate((e) => ({ sh: e.scrollHeight, ch: e.clientHeight })).catch(() => null);
    check(!!rowScroll && rowScroll.sh <= rowScroll.ch + 1, `YA5: at 390 x 844 the sheet's row is whole, the cap counting the column's real top (Locate and the button) (${JSON.stringify({ rowScroll, sheetH: sheet?.h })})`);
    check(!!btn && !!loc && Math.abs(btn.x - loc.x) <= 1 && btn.b <= loc.y && loc.y - btn.b <= 14 && btn.b <= sheet.y && (await reachable(pg, id('you-and-area'))) && (await reachable(pg, id('locate'))) && !overlap(btn, note),
      `YA1: on the raised sheet, ready, the button is drawn directly above Locate, above the sheet, nothing over it (${JSON.stringify({ btn, loc, sheetTop: sheet?.y })})`);
    const st = await style(pg);
    const sel0 = await selectedName(pg);
    check(st.w === 44 && st.h === 44 && st.bg === WHITE && st.glyph === INK && st.label === `Show you and ${sel0}`, `YA5: on the sheet the 44 pt white disc, ink glyph, "Show you and <the area>" (${JSON.stringify({ st, sel0 })})`);
    const far = (await names(pg)).find((t) => t.sel !== '1')?.name;
    await select(pg, far);
    await pg.click(id('you-and-area'));
    await pg.waitForTimeout(2500);
    const b1 = await boxOf(pg);
    const walker = ((await pg.locator('[data-walker]').first().getAttribute('data-walker')) || '').split(',').map(Number);
    const you = walker.length === 2 && walker.every(Number.isFinite) ? walker : start;
    const [youXY, ...cs] = await onScreen(pg, [you, ...corners(b1)]);
    const view = await sheetView(pg, 390);
    check(b1.length === 4 && inside([youXY], view) && inside(cs, view) && (await selectedName(pg)) === far && (await shown(pg, 'atlas-card')) === 0,
      `YA2: on the sheet one tap frames your dot and the selected area together above the sheet, the selection unchanged (${JSON.stringify({ far, b1, youXY, cs, view })})`);
    {
      const bs = await buttons(pg, SHEET_BUTTONS);
      check(clearOf(youXY, bs), `you-and-the-area audit 2: after the tap your dot is clear of every edge and capture button by 8 px: the sheet at 390 x 844 (${JSON.stringify({ youXY, bs })})`);
    }
    await shot(pg, 'youandarea-sheet-390');
    // The area's card at full height: no button (the edge column is under the card).
    await pg.locator(`${id('atlas-tile')}[data-selected="1"]`).filter({ visible: true }).first().click();
    await pg.waitForSelector(id('atlas-card'), { timeout: 10000 }).catch(() => {});
    await pg.waitForTimeout(1200);
    check((await shown(pg, 'atlas-card')) === 1 && (await shown(pg, 'you-and-area')) === 0, 'YA1: on the sheet not drawn while an area\'s card is open at full height');
    await c.close();
    const s = await openNav('youandarea-sheet-320', 320, 568);
    await raise(s.pg);
    await s.pg.waitForSelector(id('you-and-area'), { timeout: 15000 }).catch(() => {});
    // The web notice under the pill's row (the ready screen's first walk), the map turned so the compass stands in the column too: every
    // edge button below the top column's bottom (the notice's), none over the notice's close.
    {
      await s.pg.evaluate(() => window.__turn?.(90));
      await s.pg.waitForTimeout(1500);
      const notice = await s.pg.locator(id('banner-dismiss')).filter({ visible: true }).first()
        .evaluate((e) => { const r = e.parentElement.getBoundingClientRect(); return { y: Math.round(r.y), b: Math.round(r.bottom), x: Math.round(r.x), r: Math.round(r.right) }; }).catch(() => null);
      const close = await box(s.pg, id('banner-dismiss'));
      const pillN = await box(s.pg, id('explore-pill'));
      const topBottom = Math.max(pillN?.b ?? 0, notice?.b ?? 0);
      const edges = (await buttons(s.pg, ['locate', 'you-and-area', 'compass'])).filter(Boolean);
      check(!!notice && edges.length === 3 && edges.every((e) => e.y >= topBottom && !overlap(e, close)) && (await reachable(s.pg, id('banner-dismiss'))),
        `you-and-the-area audit 1: on the raised sheet at 320 x 568 with the web notice up, every edge button is below the top column's bottom (${JSON.stringify({ notice, close, topBottom, edges })})`);
      await shot(s.pg, 'youandarea-sheet-320x568-notice');
      await s.pg.evaluate(() => window.__turn?.(0));
      await s.pg.click(id('banner-dismiss')).catch(() => {});
      await s.pg.waitForTimeout(1500);
    }
    const b = await box(s.pg, id('you-and-area'));
    const pill = await box(s.pg, id('explore-pill'));
    const l = await box(s.pg, id('locate'));
    check(within(b, 320, 568) && !!pill && b.y >= pill.b && !!l && b.b <= l.y && (await reachable(s.pg, id('you-and-area'))),
      `YA5: on the sheet at 320 x 568 the button is whole, below the pill's row, above Locate and one tap (${JSON.stringify({ b, pill, l })})`);
    await shot(s.pg, 'youandarea-sheet-320x568');
    // After the tap at 320 x 568 and 320 x 700, your dot clear of the column and the stack.
    // The other town, its tile peeking at the row's right edge: tapped on its visible part, so you stand at the box's east edge.
    const other = (await names(s.pg)).find((t) => t.sel !== '1')?.name;
    await s.pg.locator(`${id('atlas-tile')}[data-name="${other}"]`).filter({ visible: true }).first().click({ position: { x: 10, y: 30 } }).catch(() => {});
    await s.pg.waitForTimeout(2500);
    for (const [vw, vh] of [[320, 568], [320, 700]]) {
      await s.pg.setViewportSize({ width: vw, height: vh });
      await s.pg.waitForTimeout(1500);
      await s.pg.click(id('you-and-area'));
      await s.pg.waitForTimeout(2500);
      const [dot] = await onScreen(s.pg, [await youOn(s.pg)]);
      const bs = await buttons(s.pg, SHEET_BUTTONS);
      check(clearOf(dot, bs), `you-and-the-area audit 2: after the tap your dot is clear of every edge and capture button by 8 px: the sheet at ${vw} x ${vh} (${JSON.stringify({ dot, bs })})`);
      await shot(s.pg, `youandarea-sheet-tap-${vw}x${vh}`);
    }
    await s.c.close();
  }

  // ---- The walk at 390 x 844: YA1, YA2, YA4.
  if (on('walk')) {
    const { c, pg } = await openNav('youandarea-walk', 390, 844);
    await pg.click(id('start'));
    await pg.waitForSelector(id('pause-walk'), { timeout: 30000 });
    for (let k = 0; k < 12; k++) {
      await c.setGeolocation({ longitude: h.walkPts[k][0], latitude: h.walkPts[k][1], accuracy: 6 });
      await pg.waitForTimeout(1000);
    }
    await raise(pg);
    await pg.waitForSelector(id('you-and-area'), { timeout: 15000 }).catch(() => {});
    const column = async () => {
      const [btn, rec, back, comp] = await Promise.all(['you-and-area', 'recenter', 'walk-back', 'compass'].map((t) => box(pg, id(t))));
      return { btn, rec, back, comp };
    };
    const lowest = ({ btn, rec, back, comp }) => !!btn && [back, comp].every((o) => !o || (o.b <= btn.y && !overlap(o, btn))) && (!rec || (rec.y >= btn.b && !overlap(rec, btn)));
    const noRec = await column();
    check(!noRec.rec && lowest(noRec) && (await reachable(pg, id('you-and-area'))),
      `YA1: walking with the sheet raised, the button is the column's lowest button and nothing overlaps it, with and without Recenter: without (${JSON.stringify(noRec)})`);
    const far = (await names(pg)).find((t) => t.sel !== '1')?.name;
    await select(pg, far);
    await pg.click(id('you-and-area'));
    await pg.waitForTimeout(2500);
    const b1 = await boxOf(pg);
    const walker = ((await pg.locator('[data-walker]').first().getAttribute('data-walker')) || '').split(',').map(Number);
    const [youXY, ...cs] = await onScreen(pg, [walker, ...corners(b1)]);
    const view = await sheetView(pg, 390);
    const colX = (await box(pg, id('you-and-area')))?.x ?? 0;
    check(walker.length === 2 && inside([youXY], view) && inside(cs, view) && youXY[0] + 9 <= colX, `YA2: walking, one tap frames the walker and the selected area above the sheet, clear of the edge column (${JSON.stringify({ walker, b1, youXY, cs, view, colX })})`);
    {
      const bs = await buttons(pg, SHEET_BUTTONS);
      check(clearOf(youXY, bs), `you-and-the-area audit 2: after the tap your dot is clear of every edge and capture button by 8 px: the sheet walking at 390 x 844 (${JSON.stringify({ youXY, bs })})`);
    }
    await shot(pg, 'youandarea-walk-390');
    // YA4: the camera stays on the box while the sheet is up, the walker moving on; lowered, it follows the walker again.
    const camA = await camOf(pg);
    for (let k = 12; k < 16; k++) {
      await c.setGeolocation({ longitude: h.walkPts[k][0], latitude: h.walkPts[k][1], accuracy: 6 });
      await pg.waitForTimeout(1000);
    }
    const camB = await camOf(pg);
    await lower(pg);
    await pg.waitForTimeout(3000);
    const camC = await camOf(pg);
    const here = ((await pg.locator('[data-walker]').first().getAttribute('data-walker')) || '').split(',').map(Number);
    check(mAway(camA, camB) < 5 && mAway(camC, here) < 60 && (await shown(pg, 'recenter')) === 0,
      `YA4: on the walk the camera stays on the box while the sheet is up; lowering the sheet follows the walker again (${JSON.stringify({ camA, camB, camC, here })})`);
    // With Recenter: a pan with the sheet down stops following, then the sheet is raised.
    const pt = await h.bareMapPoint(pg);
    await pg.mouse.move(pt.x, pt.y);
    await pg.mouse.down();
    await pg.mouse.move(pt.x - 80, pt.y + 30, { steps: 8 });
    await pg.mouse.up();
    await pg.waitForSelector(id('recenter'), { timeout: 5000 }).catch(() => {});
    await raise(pg);
    await pg.waitForSelector(id('you-and-area'), { timeout: 15000 }).catch(() => {});
    const withRec = await column();
    check(!!withRec.rec && lowest(withRec) && (await reachable(pg, id('you-and-area'))) && (await reachable(pg, id('recenter'))),
      `YA1: walking with the sheet raised, the button is the column's lowest button and nothing overlaps it, with and without Recenter: with (${JSON.stringify(withRec)})`);
    await shot(pg, 'youandarea-walk-recenter-390');
    await c.close();
  }

  // ---- The walk at 320 x 568 with the map turned: YA5 (the steward's 1).
  if (on('short')) {
    const { c, pg } = await openNav('youandarea-short', 320, 568);
    await pg.click(id('start'));
    await pg.waitForSelector(id('pause-walk'), { timeout: 30000 });
    for (let k = 0; k < 12; k++) {
      await c.setGeolocation({ longitude: h.walkPts[k][0], latitude: h.walkPts[k][1], accuracy: 6 });
      await pg.waitForTimeout(1000);
    }
    await pg.waitForSelector(id('walk-back'), { timeout: 20000 }).catch(() => {});
    await raise(pg);
    await pg.evaluate(() => window.__turn?.(90));
    await pg.waitForTimeout(1500);
    await pg.waitForSelector(id('you-and-area'), { timeout: 15000 }).catch(() => {});
    const pill = await box(pg, id('explore-pill'));
    const [btn, back, comp] = await Promise.all(['you-and-area', 'walk-back', 'compass'].map((t) => box(pg, id(t))));
    const taps = await Promise.all(['you-and-area', 'walk-back', 'compass', 'explore-pill', 'cap-photo', 'cap-voice', 'cap-note'].map((t) => reachable(pg, id(t))));
    check(!!pill && [btn, back, comp].every((b) => within(b, 320, 568) && b.y >= pill.b) && !overlap(btn, back) && !overlap(back, comp) && !overlap(btn, comp) && taps.every(Boolean),
      `YA5: walking at 320 x 568 with the map turned, the compass, Walk me back and the button are clear of the pill's row (${JSON.stringify({ pillB: pill?.b, btn, back, comp, taps })})`);
    await shot(pg, 'youandarea-walk-320x568');
    await pg.evaluate(() => window.__turn?.(0)).catch(() => {});
    await c.close();
  }
}

module.exports = {
  name: 'youandarea',
  covers: [
    'src/lib/stackSlots.ts',
    'src/lib/atlas/{sheet,useExploreSheet}.ts',
    'src/components/atlas/YouAndAreaButton.tsx',
    'src/components/walk/{ExploreSheet,layout}.tsx',
    'src/components/walk/layout.ts',
    'src/app/(tabs)/explore.tsx',
    'src/app/walk.tsx',
  ],
  run,
};
