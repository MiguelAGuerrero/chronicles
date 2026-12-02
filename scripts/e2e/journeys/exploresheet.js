// Explore in Navigate, slice 1 (specs/explore-in-navigate, XN1-XN17): the walk screen's "Explore" pill and the sheet over its own map, ready
// and walking, at 390 x 844 and 320 x 700, and on the short phones, 375 x 667 and 320 x 568. The sheet's areas are the snap world's (towns and
// neighborhoods around the harness's point); the position is the browser's mock GPS, a test harness only. E2E_ONLY=exploresheet runs it alone.

const INK = 'rgb(29, 36, 48)';

async function run(h) {
  const { navUrl, check, shot: takeShot, freshPage, snapWorld, start } = h;
  snapWorld.serve = true;
  // Each picture the journey takes, so XN9 can say which states it pictured.
  const taken = [];
  const pic = async (pg, name) => {
    taken.push(name);
    await takeShot(pg, name);
  };

  const box = async (pg, sel) => {
    const b = await pg.locator(sel).filter({ visible: true }).first().boundingBox({ timeout: 2500 }).catch(() => null);
    return b && { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height), r: Math.round(b.x + b.width), b: Math.round(b.y + b.height) };
  };
  const id = (t) => `[data-testid=${t}]`;
  const within = (b, vw, vh) => !!b && b.x >= 0 && b.y >= 0 && b.r <= vw && b.b <= vh;
  const overlap = (a, b) => !!a && !!b && a.x < b.r && b.x < a.r && a.y < b.b && b.y < a.b;
  // A real tap reaches it: Playwright's trial click fails when something else covers its centre.
  const reachable = (pg, sel) => pg.locator(sel).filter({ visible: true }).first().click({ trial: true, timeout: 3000 }).then(() => true, () => false);
  const perf = (pg) => pg.evaluate(() => ({ walk: window.__perf?.['render:walk'] ?? 0, map: window.__perf?.['render:map'] ?? 0 }));
  const open = async (label, vw, vh, opts = {}) => {
    const { c, pg } = await freshPage(label, { permissions: ['geolocation', 'microphone'], ...opts });
    await pg.setViewportSize({ width: vw, height: vh });
    await c.addInitScript(() => { window.__perf = {}; });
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
  // Select a card by its name and wait for the row to say so (a tap on a card selects it once the row's scroll settles), then open its card.
  const openCard = async (pg, name) => {
    await pg.locator(`${id('atlas-tile')}[data-name="${name}"]`).first().click();
    await pg.waitForFunction((n) => document.querySelector(`[data-testid=atlas-tile][data-name="${n}"]`)?.dataset.selected === '1', name, { timeout: 10000 });
    await pg.waitForTimeout(800);
    await pg.locator(`${id('atlas-tile')}[data-selected="1"]`).first().click();
    await pg.waitForSelector(id('atlas-card'), { timeout: 10000 });
    await pg.waitForTimeout(1200);
  };
  const names = (pg) => pg.evaluate(() => [...document.querySelectorAll('[data-testid=atlas-tile]')].map((e) => ({ name: e.dataset.name, sel: e.dataset.selected })));
  const expanded = (pg) => pg.locator(id('explore-pill')).first().getAttribute('aria-expanded');
  const camOf = (pg) => pg.locator('.maplibregl-map').first().getAttribute('data-center');
  const mapPoint = async (pg) => {
    const m = await box(pg, '.maplibregl-map');
    return { x: Math.round(m.x + m.w / 2), y: Math.round(m.y + Math.min(120, m.h / 4)) };
  };

  // XS_ONLY=walk,chip runs only those blocks (ready, sizes, walk, chip, nofix): for working on one without the others' minutes.
  const only = (process.env.XS_ONLY ?? '').split(',').filter(Boolean);
  const on = (name) => !only.length || only.includes(name);

  // ---- The ready screen at 390 x 844: XN1-XN7, XN9, XN12, XN17.
  if (on('ready')) {
    const { c, pg } = await open('exploresheet-ready', 390, 844);
    const chevron = await box(pg, id('ready-close'));
    const pill = await box(pg, id('explore-pill'));
    check(!!chevron && !!pill && Math.abs((chevron.y + chevron.h / 2) - (pill.y + pill.h / 2)) <= 2 && pill.h >= 44 && pill.r >= 390 - 18 && pill.r <= 390 - 14 && chevron.r < pill.x,
      `XN1: the "Explore" pill is 44 pt, level with the chevron and at the right edge (${JSON.stringify({ chevron, pill })})`);
    check((await expanded(pg)) === 'false' && (await pg.locator(id('explore-pill')).innerText()).replace(/[\uE000-\uF8FF\s]/g, '') === 'Explore' && (await pg.locator(id('explore-sheet')).count()) === 0,
      'XN1: lowered, the pill reads "Explore", is not expanded and no sheet is up');
    // Nothing raises it by itself: a fix arrives, the map is tapped, time passes.
    const m = await mapPoint(pg);
    await pg.mouse.click(m.x, m.y);
    await pg.waitForTimeout(2500);
    check((await pg.locator(id('explore-sheet')).count()) === 0 && (await expanded(pg)) === 'false', 'XN1: nothing raises the sheet by itself: not a fix, not a tap on the map, not time');
    const startBefore = await box(pg, id('start'));
    const perfA = await perf(pg);
    await pg.waitForTimeout(1500);
    const perfB = await perf(pg);
    check(perfA.walk === perfB.walk && perfA.map === perfB.map, `XN17: with the sheet down an idle second renders neither the screen nor the map (${JSON.stringify({ perfA, perfB })})`);

    const zoomR0 = Number(await pg.locator('.maplibregl-map').first().getAttribute('data-zoom'));
    const centerR0 = (await camOf(pg)).split(',').map(Number);
    await pic(pg, 'exploresheet-ready-closed-390');
    await raise(pg);
    const pillUp = await pg.evaluate(() => { const e = document.querySelector('[data-testid=explore-pill]'); return { bg: getComputedStyle(e).backgroundColor, label: e.getAttribute('aria-label'), expanded: e.getAttribute('aria-expanded') }; });
    check(pillUp.expanded === 'true' && pillUp.bg === INK && pillUp.label === 'Close Explore', `XN1: raised, the pill is ink, expanded and says "Close Explore" (${JSON.stringify(pillUp)})`);
    const sheet = await box(pg, id('explore-sheet'));
    const tiles = await names(pg);
    const title = await pg.locator(id('explore-sheet-title')).innerText();
    const startNow = await box(pg, id('start'));
    check(title === 'Near you' && tiles.length >= 2 && tiles[0].sel === '1' && tiles.slice(1).every((t) => t.sel === '0'),
      `XN2: the sheet holds "Near you" and the row of cards, the first selected (${title}, ${JSON.stringify(tiles)})`);
    check(!!sheet && !!startNow && !!startBefore && startNow.x === startBefore.x && startNow.y === startBefore.y && startNow.w === startBefore.w && Math.abs(sheet.b - (await box(pg, id('ready-bar'))).y) <= 3,
      `XN2: the strip is unchanged and the sheet ends at its top (Start ${JSON.stringify(startBefore)} / ${JSON.stringify(startNow)}, sheet ${JSON.stringify(sheet)})`);
    const canvases = await pg.locator('canvas.maplibregl-canvas').count();
    const named = await pg.evaluate(() => [...document.querySelectorAll('[data-testid=area-point]')].filter((e) => e.dataset.name).map((e) => e.dataset.name));
    const selPts = await pg.evaluate(() => document.querySelectorAll('[data-testid=area-point][data-selected="1"]').length);
    const ringAttr = (await pg.locator('.maplibregl-map').first().getAttribute('data-ring')) ?? '';
    check(canvases === 1 && named.length === 1 && named[0] === tiles[0].name && selPts === 1,
      `XN3: one canvas, the selected area named and only it (${canvases}, ${JSON.stringify(named)}, ring "${ringAttr}")`);
    check((await pg.locator('[data-testid=moment-photo]').count()) === 1, 'XN3: the walk\'s own stack is still on this one screen');
    // XN5: the stack rides above the sheet's top edge; a trial tap on each reaches it.
    const [cam, mic, note, locate, layersBtn] = await Promise.all(['moment-photo', 'moment-voice', 'moment-note', 'locate', 'layers'].map((t) => box(pg, id(t))));
    check(sheet && cam && mic && note && cam.b <= sheet.y && mic.b <= sheet.y && note.b <= sheet.y && locate.b <= note.y && layersBtn.b <= sheet.y,
      `XN5: camera, mic, note, Locate and Layers ride above the sheet's top edge (${JSON.stringify({ top: sheet?.y, cam: cam?.b, mic: mic?.b, note: note?.b, locate: locate?.b, layers: layersBtn?.b })})`);
    const taps = await Promise.all(['moment-photo', 'moment-voice', 'moment-note', 'locate', 'layers'].map((t) => reachable(pg, id(t))));
    check(taps.every(Boolean), `XN5: each of them is one tap, uncovered (${JSON.stringify(taps)})`);
    // XN7: no count, no place still to find, on the sheet.
    const text = await pg.locator(id('explore-sheet')).innerText();
    check(!/\b\d+ (places?|areas?|towns?|neighborhoods?|finds?|streets?)\b|\bof \d+\b|\d+%/i.test(text) && (await pg.locator(`${id('explore-sheet')} [data-testid=discovery], ${id('explore-sheet')} [data-testid=waiting]`).count()) === 0,
      `XN7: the sheet shows no count and no place still to find (${JSON.stringify(text.slice(0, 160))})`);
    await pic(pg, 'exploresheet-ready-row-390');

    // XN4: selecting a card moves the walk's map to that area; one finger pans it.
    const camBefore = await camOf(pg);
    const second = tiles[1].name;
    await pg.locator(`${id('atlas-tile')}[data-name="${second}"]`).first().click();
    await pg.waitForTimeout(2500);
    const afterTiles = await names(pg);
    const camAfter = await camOf(pg);
    check(afterTiles.find((t) => t.name === second)?.sel === '1' && camBefore !== camAfter,
      `XN4: a tap on another card selects it and eases the walk's map to it (${camBefore} -> ${camAfter})`);
    const dragFrom = await mapPoint(pg);
    await pg.mouse.move(dragFrom.x, dragFrom.y);
    await pg.mouse.down();
    await pg.mouse.move(dragFrom.x - 60, dragFrom.y + 20, { steps: 6 });
    await pg.mouse.up();
    await pg.waitForTimeout(800);
    check((await camOf(pg)) !== camAfter && (await pg.locator(id('explore-sheet')).count()) === 1, 'XN4: one finger on the map pans it with the sheet up');

    // XN12: with the sheet up a tap on the map does nothing else; Escape lowers it.
    await pg.mouse.click(dragFrom.x + 10, dragFrom.y + 10);
    await pg.waitForTimeout(500);
    check((await pg.locator(id('explore-sheet')).count()) === 1 && (await pg.locator(id('spot-card')).count()) === 0, 'XN12: a tap on the map with the sheet up closes Layers at most and does nothing else');
    await pg.keyboard.press('Escape');
    await pg.waitForSelector(id('explore-sheet'), { state: 'detached', timeout: 5000 }).catch(() => {});
    check((await pg.locator(id('explore-sheet')).count()) === 0 && (await expanded(pg)) === 'false', 'XN1: Escape lowers the sheet');
    // XN4: lowered, the ready map goes back to the view it had when the sheet was raised, within a zoom level.
    await pg.waitForTimeout(2500);
    const zoomR1 = Number(await pg.locator('.maplibregl-map').first().getAttribute('data-zoom'));
    const centerR1 = (await camOf(pg)).split(',').map(Number);
    check(Math.abs(zoomR1 - zoomR0) <= 1.2 && Math.abs(centerR1[0] - centerR0[0]) < 0.003 && Math.abs(centerR1[1] - centerR0[1]) < 0.003,
      `XN4: lowered, the ready map returns to the view it had, within a zoom level (zoom ${zoomR0} -> ${zoomR1}, centre ${centerR0} -> ${centerR1})`);
    // A pull down lowers it too (a real drag on the grip).
    await raise(pg);
    const grip = await box(pg, id('explore-sheet-pull'));
    await pg.mouse.move(grip.x + grip.w / 2, grip.y + 10);
    await pg.mouse.down();
    await pg.mouse.move(grip.x + grip.w / 2, grip.y + 160, { steps: 10 });
    await pg.mouse.up();
    await pg.waitForSelector(id('explore-sheet'), { state: 'detached', timeout: 5000 }).catch(() => {});
    check((await pg.locator(id('explore-sheet')).count()) === 0, 'XN1: a pull down on the sheet lowers it');

    // XN6: open the selected card (full height); Walk to sets the destination without leaving the screen.
    await raise(pg);
    const first = (await names(pg))[0];
    check(first.sel === '1', 'XN12: raised again it starts at the row with the first area selected');
    // The second town (not the one you are in, so Walk to is offered): one tap selects it, a second opens its card.
    const far = (await names(pg))[1].name;
    await openCard(pg, far);
    const full = await box(pg, id('explore-sheet'));
    const [cam2, mic2, note2] = await Promise.all(['moment-photo', 'moment-voice', 'moment-note'].map((t) => box(pg, id(t))));
    const walkTo = await box(pg, id('atlas-walk'));
    check(full && full.y < 200 && full.b > 700 && cam2 && mic2 && note2 && cam2.y >= full.y && note2.y >= full.y && cam2.r <= full.r && walkTo && walkTo.r <= cam2.x,
      `XN5: with the card at full height the stack floats at the right edge over it, the footer clear (${JSON.stringify({ full, cam2, walkTo })})`);
    check((await Promise.all(['moment-photo', 'moment-voice', 'moment-note'].map((t) => reachable(pg, id(t))))).every(Boolean) && !(await reachable(pg, id('locate'))),
      'XN5: at full height camera, mic and note are one tap over the card; the edge buttons are under it');
    const cardText = await pg.locator(id('atlas-card')).innerText();
    check(!/\b\d+ (places?|areas?|finds?)\b|\bof \d+\b|\d+%/i.test(cardText) && (await pg.locator(`${id('atlas-card')} [data-testid=atlas-waiting]`).count()) === 0,
      `XN7: the card in the sheet shows no count and lists no place still to find (${JSON.stringify(cardText.slice(0, 140))})`);
    await pic(pg, 'exploresheet-ready-card-390');
    // A far place asks as the tab does (0121); "When I get there" sets the ready screen's destination and the screen stays.
    await pg.click(id('atlas-walk'));
    await pg.waitForSelector(id('atlas-walk-later'), { timeout: 5000 }).catch(() => {});
    check((await pg.locator(id('atlas-walk-now')).count()) === 1 && (await pg.locator(id('atlas-walk-later')).count()) === 1, 'XN6: a far Walk to asks Walk now or When I get there, as the tab does');
    await pg.click(id('atlas-walk-later'));
    await pg.waitForSelector(id('explore-sheet'), { state: 'detached', timeout: 10000 }).catch(() => {});
    await pg.waitForTimeout(800);
    const dest = await pg.locator(id('ready-dest')).first().innerText().catch(() => '');
    check(/^To /.test(dest.trim()) && dest.includes(far) && (await pg.locator(id('start')).count()) === 1 && new URL(pg.url()).pathname.endsWith('/walk'),
      `XN6: When I get there sets the destination and the screen stays, ready (${JSON.stringify(dest)}, ${new URL(pg.url()).pathname})`);
    // XN12: the Back button lowers it too; Locate lowers it before it finds you.
    await raise(pg);
    await pg.click(id('locate'));
    await pg.waitForSelector(id('explore-sheet'), { state: 'detached', timeout: 5000 }).catch(() => {});
    check((await pg.locator(id('explore-sheet')).count()) === 0, 'XN12: Locate lowers the sheet, then finds you');
    // XN17: a raise and a lower leave the idle screen as it was (the map's fit back to its view has settled first).
    await pg.waitForTimeout(3500);
    const p1 = await perf(pg);
    await pg.waitForTimeout(1500);
    const p2 = await perf(pg);
    check(p1.walk === p2.walk && p1.map === p2.map, `XN17: after a raise and a lower an idle second renders neither the screen nor the map (${JSON.stringify({ p1, p2 })})`);
    await c.close();
  }

  // ---- 320 x 700: XN8, XN9 (the drawn 320 board), then the short phones, XN13.
  for (const [vw, vh] of on('sizes') ? [[320, 700], [375, 667], [320, 568]] : []) {
    const { c, pg } = await open(`exploresheet-${vw}x${vh}`, vw, vh);
    await raise(pg);
    const sheet = await box(pg, id('explore-sheet'));
    const pill = await box(pg, id('explore-pill'));
    const chevron = await box(pg, id('ready-close'));
    const startB = await box(pg, id('start'));
    const bar = await box(pg, id('ready-bar'));
    const [cam, mic, note, locate, layersBtn] = await Promise.all(['moment-photo', 'moment-voice', 'moment-note', 'locate', 'layers'].map((t) => box(pg, id(t))));
    const overflow = await pg.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    if (vh === 700) {
      check(within(pill, vw, vh) && within(sheet, vw, vh) && !overlap(pill, chevron) && within(startB, vw, vh) && !overlap(sheet, bar) && !overflow,
        `XN8: at 320 the pill, the sheet and the strip are whole and clear of each other (${JSON.stringify({ pill, chevron, sheet, startB })})`);
      const tileText = await pg.evaluate(() => [...document.querySelectorAll('[data-testid=atlas-tile]')].map((e) => ({ w: e.scrollWidth, cw: e.clientWidth })));
      check(tileText.every((t) => t.w <= t.cw + 1), `XN8: no card's words are cut at 320 (${JSON.stringify(tileText)})`);
    }
    const noteTop = note?.y ?? 0;
    check([cam, mic, note, locate].every((b) => within(b, vw, vh)) && noteTop >= (pill?.b ?? 0) && locate.y >= (pill?.b ?? 0) && cam.b <= sheet.y && layersBtn.b <= sheet.y,
      `XN13: at ${vw} x ${vh} camera, mic and note are wholly on screen, below the pill and above the sheet (${JSON.stringify({ pillB: pill?.b, note, sheetTop: sheet?.y, cam })})`);
    const taps = await Promise.all(['moment-photo', 'moment-voice', 'moment-note', 'locate'].map((t) => reachable(pg, id(t))));
    check(taps.every(Boolean) && (await reachable(pg, id('explore-pill'))), `XN13, explore-in-navigate audit 3: at ${vw} x ${vh} the three captures, Locate and the pill are each one tap (${JSON.stringify(taps)})`);
    await pic(pg, `exploresheet-ready-row-${vw}x${vh}`);
    if (vh === 700) {
      await openCard(pg, (await names(pg))[1].name);
      await pic(pg, 'exploresheet-ready-card-320');
    }
    await c.close();
  }

  // The notice's lines: its text's rects, one per line.
  const linesOf = (pg, text) => pg.evaluate((t) => {
    const el = [...document.querySelectorAll('div, span')].filter((e) => e.childElementCount === 0 && e.textContent.includes(t)).pop();
    if (!el) return null;
    const rects = [...el.getClientRects()];
    const lh = parseFloat(getComputedStyle(el).lineHeight) || parseFloat(getComputedStyle(el).fontSize) * 1.25;
    return { lines: Math.round(el.getBoundingClientRect().height / lh), w: Math.round(el.getBoundingClientRect().width), rects: rects.length };
  }, text);
  // Walk me back, once the walker is away from the start (as the `walk` journey's N11): the blue navigation bar, a route the fake grid can make.
  const backRoute = async (pg) => {
    await pg.waitForSelector(id('walk-back'), { timeout: 20000 });
    await pg.click(id('walk-back'));
    await h.routed(pg, 30000);
  };

  // ---- The walk: Start in place, then the pill beside Minimize; XN1, XN4, XN5, XN6, XN12, XN14, XN15, XN16.
  if (on('walk')) {
    const { c, pg } = await open('exploresheet-walk', 390, 844);
    await pg.click(id('start'));
    await pg.waitForSelector(id('pause-walk'), { timeout: 30000 });
    await pg.waitForTimeout(600);
    const minimize = await box(pg, id('walk-minimize'));
    const pill = await box(pg, id('explore-pill'));
    const note = await linesOf(pg, 'Walk started');
    await pic(pg, 'exploresheet-walk-closed-390');
    check(!!minimize && !!pill && Math.abs((minimize.y + minimize.h / 2) - (pill.y + pill.h / 2)) <= 2 && pill.r >= 390 - 18 && pill.r <= 390 - 14 && minimize.r < pill.x,
      `XN1: walking, the pill sits level with Minimize at the right edge (${JSON.stringify({ minimize, pill })})`);
    check(!!note && note.lines <= 2, `XN16: the notice beside the pill wraps within two lines at 390 (${JSON.stringify(note)})`);
    // The walker goes a few steps along the fake grid, so the streets are read and a route can be found (as the `walk` journey's).
    for (let k = 0; k < 12; k++) {
      await c.setGeolocation({ longitude: h.walkPts[k][0], latitude: h.walkPts[k][1], accuracy: 6 });
      await pg.waitForTimeout(1000);
    }
    // A discarded memo, so its Undo pill is up when the card is at full height (XN15).
    await pg.click(id('cap-voice'));
    await pg.waitForSelector(id('voice-discard'), { timeout: 10000 });
    await pg.waitForTimeout(1500);
    await pg.click(id('voice-discard'));
    await pg.waitForSelector(id('voice-undo'), { timeout: 10000 });
    const zoom0 = Number(await pg.locator('.maplibregl-map').first().getAttribute('data-zoom'));
    await raise(pg);
    const sheet = await box(pg, id('explore-sheet'));
    const strip = await box(pg, id('walk-bar'));
    const [cam, mic, noteB] = await Promise.all(['cap-photo', 'cap-voice', 'cap-note'].map((t) => box(pg, id(t))));
    check(sheet && strip && cam.b <= sheet.y && mic.b <= sheet.y && noteB.b <= sheet.y && Math.abs(sheet.b - strip.y) <= 3 && (await pg.locator(id('pause-walk')).count()) === 1,
      `XN2: walking, the strip keeps its numbers and Pause and the stack rides above the sheet (${JSON.stringify({ sheetTop: sheet?.y, note: noteB })})`);
    check((await pg.locator('canvas.maplibregl-canvas').count()) === 1 && (await pg.locator('[data-walker]').count()) >= 1, 'XN3: walking, one live map, the walker still drawn');
    const undoRiding = await box(pg, id('voice-undo'));
    check(!!undoRiding && undoRiding.b <= sheet.y + 2 && (await reachable(pg, id('voice-undo'))), `XN15: at the row the discarded memo's Undo rides above the sheet and is one tap (${JSON.stringify(undoRiding)})`);
    await pic(pg, 'exploresheet-walk-row-390');
    // XN4: lowered, the camera follows the walker again at the zoom it had; raised, it was moved to the area.
    const zoomOf = async () => Number(await pg.locator('.maplibregl-map').first().getAttribute('data-zoom'));
    const zoomUp = await zoomOf();
    await pg.click(id('explore-pill'));
    await pg.waitForSelector(id('explore-sheet'), { state: 'detached', timeout: 5000 }).catch(() => {});
    await pg.waitForTimeout(2500);
    const zoomBack = await zoomOf();
    check((await pg.locator(id('recenter')).count()) === 0 && Math.abs(zoomBack - zoom0) <= 1.2 && Math.abs(zoomUp - zoom0) > 1.2,
      `XN4: lowered, walking, the camera follows the walker again at the zoom it had (before ${zoom0}, raised ${zoomUp}, back ${zoomBack}; no Recenter)`);
    await raise(pg);
    // The card at full height: the Undo pill stays on screen and one tap, over the card, its footer clear (XN15).
    const farW = (await names(pg))[1].name;
    await openCard(pg, farW);
    const undo = await box(pg, id('voice-undo'));
    const footer = await box(pg, id('atlas-footer'));
    const full = await box(pg, id('explore-sheet'));
    check(!!undo && !!footer && !!full && undo.y >= full.y && undo.b <= footer.y + 2 && (await reachable(pg, id('voice-undo'))),
      `XN15: at full height "Undo" rides over the card, above its footer, one tap (${JSON.stringify({ undo, footer })})`);
    check((await Promise.all(['cap-photo', 'cap-voice', 'cap-note'].map((t) => reachable(pg, id(t))))).every(Boolean), 'XN5: walking, at full height the three captures are one tap over the card');
    check((await pg.locator(id('atlas-walk-later')).count()) === 0 && (await pg.locator(id('atlas-walk-now')).count()) === 0, 'XN6: with a walk open the card asks nothing and offers no "When I get there"');
    await pic(pg, 'exploresheet-walk-card-390');
    // XN6: Walk to routes the open walk at once; the sheet goes and the screen stays. (A road 4 km away may not route in the fake grid: a notice then.)
    await pg.click(id('atlas-walk'));
    await pg.waitForSelector(id('explore-sheet'), { state: 'detached', timeout: 10000 }).catch(() => {});
    await pg.waitForSelector(`${id('nav-bar')}, ${id('route-preview')}, ${id('nav-cancel')}, ${id('banner-dismiss')}`, { timeout: 30000 }).catch(() => {});
    check((await pg.locator(id('explore-sheet')).count()) === 0 && new URL(pg.url()).pathname.endsWith('/walk'),
      `XN6: walking, Walk to lowers the sheet and routes the open walk, the screen stays (${new URL(pg.url()).pathname})`);
    // XN14: with the navigation bar up the pill sits under it; at full height the card's top clears it and the bar's buttons.
    await pg.waitForTimeout(2500);
    // XN16: a notice that carries an action (a route not found: Open in Maps) sits under the row, whole, never beside the pill.
    const bn = await box(pg, id('banner-dismiss'));
    const pillN = await box(pg, id('explore-pill'));
    const noticeLines = await linesOf(pg, 'No walking route found');
    if (bn) check(!!pillN && bn.y > pillN.b && !!noticeLines && noticeLines.lines <= 2, `XN16: a notice with an action sits under the row, whole (${JSON.stringify({ bn, pillB: pillN?.b, noticeLines })})`);
    await pic(pg, 'exploresheet-walk-notice-action-390');
    // The sheet raised with that notice still up: the pill stays pinned and the notice sits under it.
    await raise(pg);
    const pillRaisedN = await box(pg, id('explore-pill'));
    const bnRaised = await box(pg, id('banner-dismiss'));
    check(!!pillRaisedN && !!bnRaised && bnRaised.y > pillRaisedN.b && (await reachable(pg, id('explore-pill'))), `XN16: raised with a notice up, the pill stays pinned and one tap, the notice under it (${JSON.stringify({ pillRaisedN, bnRaised })})`);
    await pic(pg, 'exploresheet-walk-row-notice-390');
    await pg.click(id('explore-pill'));
    await pg.waitForSelector(id('explore-sheet'), { state: 'detached', timeout: 5000 }).catch(() => {});
    if (!(await pg.locator(id('nav-bar')).count())) {
      await pg.locator(id('banner-dismiss')).first().click().catch(() => {});
      await pg.click(id('nav-cancel')).catch(() => {});
      await backRoute(pg);
    }
    const navBar = await box(pg, id('nav-bar'));
    const pill2 = await box(pg, id('explore-pill'));
    check(!!navBar && !!pill2 && pill2.y >= navBar.b && pill2.r >= 390 - 18, `XN14: with the navigation bar up the pill sits under it, at the right (${JSON.stringify({ navBar, pill2 })})`);
    await raise(pg);
    const farN = (await names(pg))[1].name;
    await openCard(pg, farN);
    const reach = await Promise.all(['explore-pill', 'nav-end', 'nav-handoff'].map((t) => reachable(pg, id(t))));
    check(reach.every(Boolean), `XN14: at full height with the navigation bar up the pill and the bar's buttons are uncovered (${JSON.stringify(reach)})`);
    await pic(pg, 'exploresheet-walk-nav-card-390');
    await pg.keyboard.press('Escape'); // closes the card
    await pg.waitForTimeout(600);
    check((await pg.locator(id('explore-sheet')).count()) === 1 && (await pg.locator(id('atlas-card')).count()) === 0, 'XN1: Escape closes the card first, the sheet stays');
    await pg.keyboard.press('Escape');
    await pg.waitForSelector(id('explore-sheet'), { state: 'detached', timeout: 5000 }).catch(() => {});
    check((await pg.locator(id('explore-sheet')).count()) === 0, 'XN1: a second Escape lowers the sheet');
    // XN12: Minimize lowers it; when the walk comes back it is down.
    await raise(pg);
    await pg.click(id('walk-minimize'));
    await pg.waitForTimeout(1500);
    await pg.click('[data-testid=recording-bar], [data-testid=bar-open]').catch(() => {});
    await pg.waitForTimeout(1500);
    check((await pg.locator(id('explore-sheet')).count()) === 0, 'XN12: leaving the walk screen lowers the sheet; back on it, it is down');
    await c.close();
  }

  // ---- XN16 at 320: a notice beside the pill wraps within two lines and clears it; the street chip is bounded between the chevron and the pill.
  if (on('chip')) {
    const { c, pg } = await open('exploresheet-chip', 320, 700);
    await pg.click(id('start'));
    await pg.waitForSelector(id('pause-walk'), { timeout: 30000 });
    await pg.waitForTimeout(600);
    const pill = await box(pg, id('explore-pill'));
    const minimize = await box(pg, id('walk-minimize'));
    const note = await linesOf(pg, 'Walk started');
    const nb = await box(pg, '[data-testid=banner-dismiss]');
    check(!!pill && !!minimize && !overlap(pill, minimize) && !!note && note.lines <= 2 && !!nb && nb.y > pill.b && nb.r <= 320,
      `XN16: at 320 a notice sits under the row, whole in two lines, never beside the pill (${JSON.stringify({ note, pill, nb })})`);
    await pic(pg, 'exploresheet-walk-notice-320');
    await c.close();
  }

  // ---- XN11: with no position the sheet's row is one status card, in the tab's words, never blank.
  if (on('nofix')) {
    for (const [vw, vh] of [[390, 844], [320, 700]]) {
      const { c, pg } = await open(`exploresheet-nofix-${vw}`, vw, vh, { permissions: [] });
      await raise(pg);
      const empty = await pg.locator(id('explore-sheet-empty')).first().innerText().catch(() => '');
      check(/Find where you are to see the areas around you|Reading the map around you/.test(empty) && (await pg.locator(id('atlas-tile')).count()) === 0,
        `XN11: with no position the row is one status card in the tab's words (${vw} px: ${JSON.stringify(empty)})`);
      await pic(pg, vw === 390 ? 'exploresheet-ready-nofix-390' : 'exploresheet-ready-nofix-320');
      await c.close();
    }
  }

  // ---- explore-in-navigate audit 1: walking with the sheet up, the atlas's read position holds under about 100 m, so the reads are not restarted by every fix.
  if (on('reads')) {
    const { c, pg } = await open('exploresheet-reads', 390, 844);
    await pg.click(id('start'));
    await pg.waitForSelector(id('pause-walk'), { timeout: 30000 });
    await pg.waitForTimeout(1500);
    await raise(pg);
    const counter = () => pg.evaluate(() => window.__perf?.['sheet:read-from'] ?? 0);
    const before = await counter();
    for (let k = 1; k <= 12; k++) {
      await c.setGeolocation({ longitude: start[0] + k * 0.0002, latitude: start[1], accuracy: 6 });
      await pg.waitForTimeout(1100);
    }
    const after = await counter();
    check(after - before <= 3 && (await pg.locator(id('explore-sheet')).count()) === 1,
      `explore-in-navigate audit 1: twelve fixes over 200 m with the sheet up move the atlas's read position at most three times, not twelve (${before} -> ${after})`);
    await c.close();
  }

  // ---- The walk on a short phone, 320 x 568, with the navigation bar up: the row gives way to the whole riding column and to the top column (explore-in-navigate audit 3).
  if (on('short')) {
    const { c, pg } = await open('exploresheet-short', 320, 568);
    await pg.click(id('start'));
    await pg.waitForSelector(id('pause-walk'), { timeout: 30000 });
    for (let k = 0; k < 12; k++) {
      await c.setGeolocation({ longitude: h.walkPts[k][0], latitude: h.walkPts[k][1], accuracy: 6 });
      await pg.waitForTimeout(1000);
    }
    await raise(pg);
    const rowTaps = await Promise.all(['cap-photo', 'cap-voice', 'cap-note', 'explore-pill'].map((t) => reachable(pg, id(t))));
    check(rowTaps.every(Boolean), `explore-in-navigate audit 3: walking at 320 x 568 the three captures and the pill are each one tap at the row's height (${JSON.stringify(rowTaps)})`);
    await pic(pg, 'exploresheet-walk-row-320x568');
    await pg.click(id('explore-pill'));
    await pg.waitForSelector(id('explore-sheet'), { state: 'detached', timeout: 5000 }).catch(() => {});
    await backRoute(pg);
    await raise(pg);
    const navTaps = await Promise.all(['nav-end', 'nav-handoff', 'explore-pill', 'cap-photo', 'cap-voice', 'cap-note'].map((t) => reachable(pg, id(t))));
    check(navTaps.every(Boolean), `explore-in-navigate audit 3: walking at 320 x 568 with the navigation bar up, End, Open in Maps, the pill and the captures are each one tap at the row's height (${JSON.stringify(navTaps)})`);
    await pic(pg, 'exploresheet-walk-navrow-320x568');
    await openCard(pg, (await names(pg))[1].name);
    const cardTaps = await Promise.all(['nav-end', 'explore-pill', 'cap-photo', 'cap-voice', 'cap-note'].map((t) => reachable(pg, id(t))));
    check(cardTaps.every(Boolean), `explore-in-navigate audit 3: and at full height (${JSON.stringify(cardTaps)})`);
    await pic(pg, 'exploresheet-walk-navcard-320x568');
    await c.close();
  }

  // ---- XN11: the row's other status cards, while the atlas reads and when it cannot.
  if (on('status')) {
    const { c, pg } = await open('exploresheet-reading', 390, 844);
    h.tiles.delayMs = 9000;
    await pg.click(id('explore-pill'));
    await pg.waitForSelector(id('explore-sheet'), { timeout: 10000 });
    await pg.waitForTimeout(1500);
    const reading = await pg.locator(id('explore-sheet-empty')).first().innerText().catch(() => '');
    check(/Reading the map around you/.test(reading), `XN11: while the atlas reads the row is one status card, "Reading the map around you…" (${JSON.stringify(reading)})`);
    await pic(pg, 'exploresheet-ready-reading-390');
    h.tiles.delayMs = 0;
    await c.close();
  }

  // XN9: each state is pictured, ready and walking, the row and the card, at 390 and at 320 (and the short phones).
  const want = ['exploresheet-ready-row-390', 'exploresheet-ready-card-390', 'exploresheet-ready-row-320x700', 'exploresheet-ready-row-375x667', 'exploresheet-ready-row-320x568',
    'exploresheet-walk-row-390', 'exploresheet-walk-card-390', 'exploresheet-walk-nav-card-390', 'exploresheet-walk-notice-320', 'exploresheet-ready-nofix-390',
    'exploresheet-ready-closed-390', 'exploresheet-walk-closed-390', 'exploresheet-ready-card-320', 'exploresheet-ready-nofix-320', 'exploresheet-walk-row-notice-390',
    'exploresheet-walk-row-320x568', 'exploresheet-walk-navrow-320x568', 'exploresheet-walk-navcard-320x568', 'exploresheet-ready-reading-390'];
  if (!only.length) check(want.every((n) => taken.includes(n)), `XN9: ready and walking, the row and the card, are each pictured at 390 and at 320 (${taken.length} pictures: ${want.filter((n) => !taken.includes(n)).join(', ') || 'all'})`);
}

module.exports = {
  name: 'exploresheet',
  covers: [
    'src/lib/atlas/{sheet,sheetRide,useExploreSheet}.ts',
    'src/components/walk/{ExploreSheet,layout,CaptureStack,useReady}.tsx',
    'src/components/walk/layout.ts',
    'src/components/atlas/AtlasCard.tsx',
    'src/app/walk.tsx',
  ],
  run,
};
