// The opening page (FJ1-FJ14, specs/opening-page, decision 0312): on a journal with nothing kept the field asks what you
// noticed and one link under today's date shows Explore; the link goes with the first moment and comes back when the
// journal is empty again. E2E_ONLY=opening runs it alone.

const INIT = () => {
  const g = navigator.geolocation;
  window.__geo = { reads: 0 };
  const get = g.getCurrentPosition.bind(g);
  const watch = g.watchPosition.bind(g);
  g.getCurrentPosition = (...a) => { window.__geo.reads += 1; return get(...a); };
  g.watchPosition = (...a) => { window.__geo.reads += 1; return watch(...a); };
  // The link, seen at any moment of a load: a flash is counted too (FJ8).
  window.__sawLink = 0;
  new MutationObserver(() => { if (document.querySelector('[data-testid=way-out]')) window.__sawLink += 1; })
    .observe(document, { childList: true, subtree: true });
  // `sessionStorage` carries "the read fails" across a reload.
  const getAll = IDBIndex.prototype.getAll;
  IDBIndex.prototype.getAll = function (...a) {
    if (sessionStorage.getItem('breakReads') === this.name) throw new DOMException('broken for the test', 'UnknownError');
    return getAll.apply(this, a);
  };
};

const rows = (pg) => pg.evaluate(() => new Promise((resolve, reject) => {
  const req = indexedDB.open('chronicles');
  req.onerror = () => reject(req.error);
  req.onsuccess = () => {
    const tx = req.result.transaction(['moment', 'walk'], 'readonly');
    const m = tx.objectStore('moment').count();
    const w = tx.objectStore('walk').count();
    tx.oncomplete = () => { req.result.close(); resolve({ moments: m.result, walks: w.result }); };
  };
}));

async function run(h) {
  const { url, BASE, check, shot, tabTo } = h;
  const { c, pg } = await h.freshPage('opening');
  await c.addInitScript(INIT);
  const link = '[data-testid=way-out]';
  const shown = async (sel) => (await pg.locator(sel).filter({ visible: true }).count()) > 0;
  const there = (sel, timeout = 8000) => pg.waitForSelector(sel, { timeout }).then(() => true, () => false);
  const gone = (sel, timeout = 8000) => pg.waitForSelector(sel, { state: 'detached', timeout }).then(() => true, () => false);
  const launch = async () => {
    await pg.goto(url);
    await there('[data-testid=memories]', 30000);
    await pg.waitForTimeout(2000);
  };
  const look = () => pg.evaluate((sel) => {
    const e = document.querySelector(sel);
    const text = e?.querySelector('div, span') ?? e;
    const date = document.querySelector('[data-testid=day-heading]');
    const bar = document.querySelector('[data-testid=bar-compose]');
    const r = (x) => { const b = x?.getBoundingClientRect(); return b ? { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height) } : null; };
    const words = bar?.querySelector('div, span') ?? bar;
    const cs = text && getComputedStyle(text);
    const range = document.createRange();
    if (text) range.selectNodeContents(text);
    return {
      link: r(e), role: e?.getAttribute('role') ?? null, name: e?.getAttribute('aria-label') ?? e?.textContent ?? null, text: e?.textContent ?? null,
      color: cs?.color, line: cs?.textDecorationLine, font: cs?.fontFamily, ground: e ? getComputedStyle(e).backgroundColor : null,
      icons: e ? e.querySelectorAll('svg, img, canvas').length : 0, inkW: text ? Math.round(range.getBoundingClientRect().width) : 0,
      cut: text ? text.scrollWidth > text.clientWidth + 1 || text.scrollHeight > text.clientHeight + 1 : null,
      afterDate: !!(e && date && (date.compareDocumentPosition(e) & Node.DOCUMENT_POSITION_FOLLOWING)), date: r(date),
      hint: bar?.textContent ?? null, hintName: bar?.getAttribute('aria-label') ?? null, hintCut: words ? words.scrollWidth > words.clientWidth + 1 : null,
      bar: r(bar), photo: r(document.querySelector('[data-testid=band-photo]')), voice: r(document.querySelector('[data-testid=band-voice]')),
      typing: document.activeElement?.tagName === 'TEXTAREA' || document.activeElement?.tagName === 'INPUT', vw: window.innerWidth,
    };
  }, link);

  await launch();
  const at390 = await look();
  await shot(pg, 'opening-1-empty-390');
  check(at390.text === 'See what’s around you' && !!at390.link && at390.link.y >= at390.date.y + at390.date.h, `FJ4: an empty journal has one line under today's date (${JSON.stringify(at390)})`);
  check(at390.hint === 'What did you notice?' && at390.hintName === 'What did you notice?', `FJ1: the toolbar asks what you noticed, aloud too (${at390.hint})`);
  check(at390.hint === 'What did you notice?' && !at390.typing && at390.bar.h >= 44 && [at390.photo, at390.voice].every((b) => b.w >= 44 && b.h >= 44) && at390.bar.x < at390.photo.x && at390.photo.x < at390.voice.x,
    'FJ3: the field, the camera and the mic are where they were, and no keyboard rises at launch');
  check(at390.color === 'rgb(29, 36, 48)' && /underline/.test(at390.line ?? '') && !/serif/.test((at390.font ?? 'serif').replace(/sans-serif/g, '')) && at390.icons === 0 && at390.ground === 'rgba(0, 0, 0, 0)',
    `FJ11: plain underlined ink in the sans, no icon and no card (${JSON.stringify(at390)})`);
  check(!!at390.link && at390.link.h >= 44 && at390.link.w <= at390.inkW + 2, `FJ12: a thumb's height and only as wide as its words (${JSON.stringify({ link: at390.link, ink: at390.inkW })})`);
  check(at390.role === 'link' && at390.name === 'See what’s around you' && at390.afterDate, `FJ13: a link by its own words, after the date (${at390.role})`);
  const geo = await pg.evaluate(() => window.__geo.reads);
  check(!!at390.link && geo === 0, `FJ6: the line reads no location (${geo} reads)`);

  await pg.setViewportSize({ width: 320, height: 640 });
  await pg.waitForTimeout(800);
  const at320 = await look();
  await shot(pg, 'opening-2-empty-320');
  check(at320.hint === 'What did you notice?' && at320.hintCut === false && at320.bar.h <= 64, `FJ2: at 320 px the question is whole on one line (${JSON.stringify(at320.bar)})`);
  // Text at three times its size, as a phone's largest setting draws it.
  const big = await pg.evaluate((sel) => {
    const e = document.querySelector(sel);
    const t = e?.querySelector('div, span') ?? e;
    if (!t) return null;
    t.style.fontSize = '48px';
    t.style.lineHeight = '66px';
    const r = e.getBoundingClientRect();
    return { h: Math.round(r.height), right: Math.round(r.right), cut: t.scrollWidth > t.clientWidth + 1 || t.scrollHeight > t.clientHeight + 1 };
  }, link);
  await shot(pg, 'opening-2b-large-text-320');
  await pg.evaluate((sel) => { const t = document.querySelector(`${sel} > div, ${sel} > span`); if (t) { t.style.fontSize = ''; t.style.lineHeight = ''; } }, link);
  check(!!big && big.h >= 130 && big.right <= 320 && !big.cut, `FJ13: at large text it wraps and is never cut (${JSON.stringify(big)})`);
  await pg.setViewportSize({ width: 390, height: 844 });
  await pg.waitForTimeout(800);

  // FJ12: beside the line, on the line's own height, and below it: the page is still the pen.
  await pg.locator('[data-testid=line-write]').click({ position: { x: 300, y: 40 } }).catch(() => {});
  const penStill = await there('[data-testid=composer]', 5000);
  await pg.click('[data-testid=line-done]').catch(() => {});
  await gone('[data-testid=composer]');
  check(!!at390.link && penStill, `FJ12: a tap elsewhere on the empty page opens the composer (${penStill})`);

  // FJ5: the link shows Explore, as its tab does; nothing is kept or started. Enter does the same.
  const wentTo = async (go) => {
    await go().catch(() => {});
    await pg.waitForURL((u) => u.pathname === `${BASE}/explore`, { timeout: 8000 }).catch(() => {});
    await pg.waitForTimeout(600);
    return { path: new URL(pg.url()).pathname, tab: await pg.locator('[data-testid=tab-explore][aria-selected=true]').count(), ...(await rows(pg)) };
  };
  const byTap = await wentTo(() => pg.click(link, { timeout: 3000 }));
  await shot(pg, 'opening-3-explore');
  await tabTo(pg, 'chronicle', 'memories');
  await pg.waitForTimeout(800);
  const byEnter = await wentTo(() => pg.locator(link).press('Enter', { timeout: 3000 }));
  check([byTap, byEnter].every((w) => w.path === `${BASE}/explore` && w.tab === 1 && w.moments === 0 && w.walks === 0), `FJ5: the link shows Explore and keeps nothing (${JSON.stringify({ byTap, byEnter })})`);

  // FJ9: with a walk open and minimized it is not there.
  await tabTo(pg, 'navigate');
  await there('[data-testid=start]', 15000);
  await pg.click('[data-testid=start]');
  await there('[data-testid=walk-actions]', 15000);
  await pg.waitForTimeout(1000);
  await pg.click('[data-testid=walk-minimize]');
  await there('[data-testid=recording-bar]');
  await tabTo(pg, 'chronicle', 'memories');
  await pg.waitForTimeout(1200);
  const onWalk = await shown(link);
  check(!!at390.link && !onWalk && (await shown('[data-testid=recording-bar]')), `FJ9: not with a walk open (${onWalk})`);
  await c.close();

  // FJ7: gone with the first moment and on the next launch, back once everything is deleted. Its own browser: no walk.
  const two = await h.freshPage('opening-kept');
  await two.c.addInitScript(INIT);
  const p = two.pg;
  const up = (sel, state = 'visible', timeout = 8000) => p.waitForSelector(sel, { state, timeout }).then(() => true, () => false);
  await p.goto(url);
  const before = await up(link, 'visible', 30000);
  await p.click('[data-testid=bar-compose]');
  await p.waitForTimeout(500);
  const composerHint = await p.locator('[data-testid=composer] [data-testid=line-input]').getAttribute('placeholder').catch(() => null);
  check(composerHint === 'What did you notice?', `FJ1: the composer asks the same (${composerHint})`);
  await p.keyboard.type('A blue door on Wickenden Street.', { delay: 10 });
  await p.waitForTimeout(1200);
  await p.click('[data-testid=line-done]').catch(() => {});
  const left = await up(link, 'detached');
  await p.reload();
  await up('[data-testid=journal-page] [data-testid=moment-card]', 'visible', 30000);
  await p.waitForTimeout(1000);
  const flashes = await p.evaluate(() => window.__sawLink);
  check(before && flashes === 0, `FJ8: a launch with something kept never flashes the line (${flashes})`);
  await p.locator('[data-testid=journal-page] [data-testid=moment-open]').first().click({ position: { x: 12, y: 12 } }).catch(() => {});
  await p.click('[data-testid=viewer-more]').catch(() => {});
  await p.click('[data-testid=viewer-delete]').catch(() => {});
  await up('[data-testid=undo-toast]');
  await p.click('[data-testid=undo-dismiss]').catch(() => {});
  const back = await up(link);
  await shot(p, 'opening-4-empty-again');
  check(before && left && back && (await rows(p)).moments === 0, `FJ7: the line leaves with the first moment and returns when none is kept (${JSON.stringify({ before, left, back })})`);

  // FJ8: a read that failed says so, and offers nothing.
  await p.evaluate(() => sessionStorage.setItem('breakReads', 't'));
  await p.reload();
  const failed = await up('[data-testid=memories-failed]', 'visible', 30000);
  const whileFailed = await p.evaluate(() => window.__sawLink);
  check(before && failed && whileFailed === 0, `FJ8: not when the journal could not be read (${JSON.stringify({ failed, whileFailed })})`);
  await two.c.close();
}

module.exports = {
  name: 'opening',
  covers: [
    'src/components/journal/WayOut.tsx',
    'src/components/linkKeys.ts',
    'src/components/chronicle/MemoriesScreen.tsx',
    'src/lib/journal/{lines,page}.ts',
  ],
  run,
};
