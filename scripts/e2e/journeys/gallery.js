// Media gallery (MG1-MG22): Chronicle's Media section. Seeded straight into IndexedDB. E2E_ONLY=gallery runs it alone.
// MG3, MG5, MG6, MG9, MG12, MG14, MG15, MG18, MG22 are unit tests too (src/lib/__tests__/gallery/).

const SEED = () => {
  const DAY = 86400000;
  const today = new Date();
  const at = (daysAgo, h, m = 0) => new Date(today.getFullYear(), today.getMonth(), today.getDate() - daysAgo, h, m).getTime();
  const lastYear = new Date(today.getFullYear() - 1, 5, 2, 10).getTime();
  const piece = (id, mid, t, kind, o = {}) => ({ id, moment_id: mid, t, kind, file_path: kind === 'photo' ? 'g-photo' : kind === 'text' ? null : 'g-media', body: kind === 'text' ? 'A note never in the grid' : kind === 'photo' ? null : '42000', caption: null, caption_y: null, thumb_path: null, edit: null, ...o });
  const moment = (id, walk_id, pieces) => ({ id, walk_id, t: pieces[0].t, lat: null, lon: null, segment_id: null, piece_ids: pieces.map((p) => p.id), pieces });
  const walk = { id: 'w-alfama', started_at: at(1, 8), ended_at: at(1, 10), title: null, epilogue: null, open: false, area: 'Alfama', snapped_build: null };
  // A walk whose name wraps the day's place line to two lines (fix gallery-header).
  const longWalk = { id: 'w-long', started_at: at(2, 19), ended_at: at(2, 20), title: 'An evening along the river past the North Hall Street market and the old docks', epilogue: null, open: false, area: null, snapped_build: null };
  // tend gallery T74: a month of an untitled walk with no area, and a piece kept outside a walk with no street read.
  const bareWalk = { id: 'w-bare', started_at: new Date(today.getFullYear() - 2, 2, 5, 8).getTime(), ended_at: new Date(today.getFullYear() - 2, 2, 5, 10).getTime(), title: null, epilogue: null, open: false, area: null, snapped_build: null };
  // tend gallery T87: three months three years back, each holding untitled walks with no area (and a named area, and a
  // piece outside a walk, in two of them): the line says every walk, the first by its time of day, the rest in words.
  const old3 = (m, d, h) => new Date(today.getFullYear() - 3, m, d, h).getTime();
  const bareWalks = [['w-t87a1', old3(0, 10, 8)], ['w-t87a2', old3(0, 12, 19)], ['w-t87b1', old3(1, 3, 8)], ['w-t87b2', old3(1, 5, 19)], ['w-t87c1', old3(2, 7, 8)], ['w-t87c2', old3(2, 9, 19)]]
    .map(([id, t]) => ({ id, started_at: t, ended_at: t + 3600000, title: null, epilogue: null, open: false, area: null, snapped_build: null }));
  const areaWalk = { id: 'w-t87c0', started_at: old3(2, 4, 9), ended_at: old3(2, 4, 10), title: null, epilogue: null, open: false, area: 'Mill Lane', snapped_build: null };
  // tend gallery T88: a month four years back of three areas and an untitled walk first seen after two of them: the walk
  // is one of the three names, and the area seen after it gives way to "another place".
  const old4 = (m, d, h) => new Date(today.getFullYear() - 4, m, d, h).getTime();
  const t88Walks = [['w-t88a', old4(3, 20, 9), 'Baixa'], ['w-t88b', old4(3, 18, 9), 'Hope Street'], ['w-t88u', old4(3, 15, 8), null], ['w-t88c', old4(3, 10, 9), 'Graça']]
    .map(([id, t, area]) => ({ id, started_at: t, ended_at: t + 3600000, title: null, epilogue: null, open: false, area, snapped_build: null }));
  const t88 = t88Walks.map((w) => moment(`m-${w.id}`, w.id, [piece(`m-${w.id}`, `m-${w.id}`, w.started_at + 1800000, 'photo')]));
  const t87 = [
    ...bareWalks.map((w) => moment(`m-${w.id}`, w.id, [piece(`m-${w.id}`, `m-${w.id}`, w.started_at + 1800000, 'photo')])),
    moment('m-t87c0', 'w-t87c0', [piece('m-t87c0', 'm-t87c0', areaWalk.started_at + 1800000, 'photo')]),
    moment('m-t87b-loose', null, [piece('m-t87b-loose', 'm-t87b-loose', old3(1, 6, 10), 'photo')]),
  ];
  const moments = [
    ...t87,
    ...t88,
    moment('stack', 'w-alfama', [
      piece('stack', 'stack', at(1, 9), 'photo', { caption: 'A caption never on the tile', thumb_path: 'g-thumb' }),
      piece('stack.1', 'stack', at(1, 9, 1), 'photo'),
      piece('stack.2', 'stack', at(1, 9, 2), 'photo'),
    ]),
    moment('memo', null, [piece('memo', 'memo', at(0, 8), 'voice')]),
    moment('note', null, [piece('note', 'note', at(0, 7), 'text')]),
    moment('vid', null, [piece('vid', 'vid', at(2, 15), 'video', { body: '12000' })]),
    moment('river', 'w-long', [piece('river', 'river', at(2, 19, 30), 'photo')]),
    ...Array.from({ length: 30 }, (_, i) => moment(`many${i}`, null, [piece(`many${i}`, `many${i}`, at(3, 9, i), 'photo')])),
    moment('old', null, [piece('old', 'old', lastYear, 'photo')]),
    moment('bare', 'w-bare', [piece('bare', 'bare', new Date(today.getFullYear() - 2, 2, 5, 9).getTime(), 'photo')]),
    moment('bareloose', null, [piece('bareloose', 'bareloose', new Date(today.getFullYear() - 2, 2, 6, 9).getTime(), 'photo')]),
  ];
  const blob = (w, h, fill) => new Promise((r) => {
    const cv = document.createElement('canvas');
    cv.width = w;
    cv.height = h;
    const g = cv.getContext('2d');
    g.fillStyle = fill;
    g.fillRect(0, 0, w, h);
    cv.toBlob(r, 'image/png');
  });
  return Promise.all([blob(160, 90, '#3a5f7d'), blob(90, 90, '#7d3a3a')]).then(([photo, thumb]) => new Promise((resolve, reject) => {
    const req = indexedDB.open('chronicles');
    req.onerror = () => reject(req.error);
    req.onsuccess = () => {
      const tx = req.result.transaction(['walk', 'moment', 'media'], 'readwrite');
      tx.objectStore('walk').put(walk);
      tx.objectStore('walk').put(longWalk);
      tx.objectStore('walk').put(bareWalk);
      for (const w of [...bareWalks, areaWalk, ...t88Walks]) tx.objectStore('walk').put(w);
      for (const m of moments) tx.objectStore('moment').put(m);
      tx.objectStore('media').put({ key: 'g-photo', blob: photo });
      tx.objectStore('media').put({ key: 'g-thumb', blob: thumb });
      tx.oncomplete = () => resolve(DAY);
      tx.onerror = () => reject(tx.error);
    };
  }));
};

async function run(h) {
  const { url, check, shot, tabTo, freshPage } = h;
  const { c, pg } = await freshPage('gallery', { touch: true });
  await pg.goto(url);
  await pg.waitForSelector('[data-testid=tab-chronicle]', { timeout: 30000 });
  const visible = (sel) => pg.locator(sel).filter({ visible: true });
  const has = async (sel) => (await visible(sel).count()) > 0;
  const there = (sel, timeout = 8000) => pg.waitForSelector(sel, { timeout }).then(() => true, () => false);
  const menu = async () => {
    await pg.click('[data-testid=gallery-view-menu]');
    await pg.waitForSelector('[data-testid=gallery-menu]', { timeout: 5000 });
    await pg.waitForTimeout(400);
  };
  const done = async () => {
    await pg.click('[data-testid=gallery-menu-done]');
    await pg.waitForSelector('[data-testid=gallery-menu]', { state: 'detached', timeout: 5000 }).catch(() => {});
  };
  const tilesNow = () => pg.evaluate(() => [...document.querySelectorAll('[data-testid=gallery-tile]')].filter((e) => !e.closest('[aria-hidden=true]')).map((e) => ({ piece: e.dataset.piece, kind: e.dataset.kind, moment: e.dataset.moment, ref: e.dataset.ref, label: e.getAttribute('aria-label'), text: e.innerText.replace(/[\uE000-\uF8FF]/g, '').trim(), w: e.getBoundingClientRect().width })));
  // What a screen reader and the eye get on Media: every text and every label (MG7).
  const words = () => pg.evaluate(() => {
    const root = document.querySelector('[data-testid=media-screen]');
    const menuEl = document.querySelector('[data-testid=gallery-menu]');
    const out = [];
    for (const el of [root, menuEl]) {
      if (!el) continue;
      out.push(el.innerText);
      for (const n of el.querySelectorAll('[aria-label]')) out.push(n.getAttribute('aria-label'));
    }
    return out.join('\n');
  });
  // tend gallery 2: the viewer's info line, read by its layout (a clamped line keeps its whole text in innerText): cut
  // when it scrolls inside its box, and whether it sits on its own row above the step buttons.
  const metaWhole = () => pg.evaluate(() => {
    const shown = (e) => e.getClientRects().length > 0 && !e.closest('[aria-hidden=true]');
    const m = [...document.querySelectorAll('[data-testid=capture-meta]')].find(shown);
    if (!m) return { found: false };
    const r = m.getBoundingClientRect();
    const btn = [...document.querySelectorAll('[data-testid=piece-next], [aria-label="Next moment"]')].find(shown);
    const ellipsis = getComputedStyle(m).textOverflow === 'ellipsis' && m.scrollWidth > m.clientWidth + 1;
    return { found: true, text: m.innerText.replace(/\s+/g, ' '), cut: m.scrollHeight > m.clientHeight + 1 || ellipsis, above: !!btn && r.bottom <= btn.getBoundingClientRect().top + 1 };
  });
  // The only digits: dates, years, times of day and lengths.
  const tally = (text) => {
    const rest = text
      .replace(/\b\d{1,2}:\d{2}(:\d{2})?(\s?[AP]M)?/gi, '')
      .replace(/\b(19|20)\d{2}\b/g, '')
      .replace(/\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]* \d{1,2}\b/g, '');
    return /\d/.test(rest) || / of \d/.test(text) || /\bitems?\b/i.test(text.replace(/All Items/g, ''));
  };

  // MG1: Media is the fifth section. MG10: with nothing kept, one line.
  await tabTo(pg, 'chronicle', 'memories');
  await pg.waitForSelector('[data-testid=chronicle-sections]', { timeout: 15000 });
  // Each pill's words as a screen reader takes them: the Memories pill's chevron is a glyph (text on the web) and aria-hidden (contents-pill).
  const labels = await pg.locator('[data-testid=chronicle-sections] [role=tab]').evaluateAll((els) => els.map((e) => {
    const c = e.cloneNode(true);
    c.querySelectorAll('[aria-hidden=true]').forEach((n) => n.remove());
    return c.textContent.trim();
  }));
  await pg.click('[data-testid=section-media]');
  const mediaUp = await there('[data-testid=media-screen]');
  const emptyLine = (await there('[data-testid=gallery-empty]', 10000)) ? await pg.locator('[data-testid=gallery-empty]').innerText() : '';
  check(mediaUp && labels.join('|') === 'Memories|Walks|Days|Map|Media', `MG1: Chronicle's bar reads ${labels.join(' | ')} and Media shows the gallery`);
  check(emptyLine === 'Photos, videos and voice memos you keep show here.', `MG10: with nothing kept, one line in words (${emptyLine})`);
  await shot(pg, '95-gallery-empty');

  // MG2: at 320 px the five labels sit in one row, none wrapped or cut, each 44 tall.
  await pg.setViewportSize({ width: 320, height: 700 });
  await pg.waitForTimeout(400);
  const fit = await pg.evaluate(() => [...document.querySelectorAll('[data-testid=chronicle-sections] [role=tab]')].map((t) => {
    const r = t.getBoundingClientRect();
    const label = t.querySelector('div[dir], div') || t;
    return { top: Math.round(r.top), h: r.height, right: r.right, cut: label.scrollWidth > label.clientWidth + 1, lines: Math.round(label.getBoundingClientRect().height / 17) };
  }));
  check(fit.length === 5 && new Set(fit.map((f) => f.top)).size === 1 && fit.every((f) => f.h >= 44 && !f.cut && f.lines <= 1 && f.right <= 320),
    `MG2: five labels in one row at 320 px (${JSON.stringify(fit)})`);
  await shot(pg, '95-gallery-bar-320');
  await pg.setViewportSize({ width: 390, height: 844 });

  // Seed and show.
  await pg.evaluate(SEED);
  await pg.reload();
  await pg.waitForSelector('[data-testid=tab-chronicle]', { timeout: 30000 });
  await tabTo(pg, 'chronicle', 'memories');
  await pg.click('[data-testid=section-media]');
  await pg.waitForSelector('[data-testid=gallery-tile]', { timeout: 20000 });
  await pg.waitForTimeout(1200);
  await shot(pg, '96-gallery-days');

  // MG17: Media is not a capture screen.
  check(!(await has('[data-testid=media-screen] [data-testid=band-photo]')) && !(await has('[data-testid=band-photo]')), 'MG17: no capture stack on Media');

  // MG4, MG11, MG15: bare tiles, small copies, spoken by their own place.
  let tiles = await tilesNow();
  const first = tiles.slice(0, 12);
  const kinds = new Set(tiles.map((t) => t.kind));
  const bare = tiles.every((t) => t.text === '' || /^\d+:\d{2}$/.test(t.text));
  const pageText = await pg.locator('[data-testid=media-screen]').innerText();
  check(bare && !/A caption never on the tile|A note never in the grid/.test(pageText) && !kinds.has('text') && first.length >= 9,
    `MG4: tiles are bare: no caption, note or words, a memo or video its length (${first.map((t) => t.text || t.kind).join(',')})`);
  const memo = tiles.find((t) => t.piece === 'memo');
  check(memo && memo.text === '0:42', `MG4: a memo tile is a mic and its length (${memo && memo.text})`);
  const withCopy = tiles.find((t) => t.piece === 'stack');
  check(withCopy && withCopy.ref === 'g-thumb', `MG11: a photo tile loads its small copy, never the full file (${withCopy && withCopy.ref})`);
  check(tiles.every((t) => /^(Photo|Video|Voice memo), .+, .+$/.test(t.label)) && /a morning walk in Alfama$/.test(tiles.find((t) => t.piece === 'stack.1')?.label ?? '') && /not on a walk$/.test(memo?.label ?? ''),
    `MG15: tiles are buttons spoken by kind, time and their own place (${tiles.find((t) => t.piece === 'stack.1')?.label}; ${memo?.label})`);
  const roles = await pg.evaluate(() => ({ headers: document.querySelectorAll('[data-testid=gallery-day-title][role=heading]').length, tabs: document.querySelectorAll('[data-testid=gallery-zoom] [role=tab][aria-selected=true]').length }));
  check(roles.headers > 0 && roles.tabs === 1, `MG15: day titles are headings and Years, Months, Days are tabs (${JSON.stringify(roles)})`);
  const dayLines = await pg.locator('[data-testid=gallery-day-line]').allInnerTexts();
  // fix gallery-header (audit 1, 4): no header's or block's title or line is cut: a title holds its text, a line is a
  // whole number of its line heights (a squeezed one is not), and both stay inside their row.
  // `ellipsis` (tend gallery audit 1): a text that ends in an ellipsis (its words run past its box across or down) is
  // cut too; without it the check reads only a squeezed text, as fix gallery-header's checks did.
  const cutIn = (ellipsis = false) => pg.evaluate((ell) => [...document.querySelectorAll('[data-testid=gallery-day], [data-testid=gallery-block]')].filter((h) => !h.closest('[aria-hidden=true]')).flatMap((h) => {
    const box = h.getBoundingClientRect();
    return [...h.querySelectorAll('[data-testid$=-title], [data-testid$=-line]')].filter((t) => {
      const r = t.getBoundingClientRect();
      const lh = parseFloat(getComputedStyle(t).lineHeight);
      const squeezed = t.getAttribute('data-testid').endsWith('title') ? t.scrollHeight > t.clientHeight + 1 : !(lh > 0) || t.clientHeight < lh - 0.5 || Math.abs(t.clientHeight / lh - Math.round(t.clientHeight / lh)) > 0.05;
      const ended = ell && (t.scrollWidth > t.clientWidth + 1 || t.scrollHeight > t.clientHeight + 1);
      return squeezed || ended || r.top < box.top - 0.5 || r.bottom > box.bottom + 0.5;
    }).map((t) => `${t.getAttribute('data-testid')}: ${t.innerText.replace(/\s+/g, ' ')} (${t.clientHeight}/${t.scrollHeight})`);
  }), ellipsis);
  const cut = await cutIn();
  const twoLines = await pg.evaluate(() => [...document.querySelectorAll('[data-testid=gallery-day-line]')].some((l) => l.getBoundingClientRect().height > 30));
  check(cut.length === 0 && twoLines, `fix gallery-header: no header text is cut, a two-line place line included (${cut.join('; ') || 'none cut'}; two lines: ${twoLines})`);
  check(dayLines.includes('A morning walk in Alfama') && dayLines.includes('Not on a walk'), `MG6: each day says where (${dayLines.join(' / ')})`);

  // MG8: a tile opens its moment at its piece, with its context; steps follow the gallery; Close keeps the scroll.
  const listBox = await pg.locator('[data-testid=gallery-list]').boundingBox();
  const scroller = '[data-testid=gallery-list]';
  await pg.locator(scroller).evaluate((el) => {
    const s = [el, ...el.querySelectorAll('div')].find((d) => d.scrollHeight > d.clientHeight + 10);
    if (s) s.scrollTop = 60;
  });
  await pg.waitForTimeout(500);
  const scrollOf = () => pg.locator(scroller).evaluate((el) => {
    const s = [el, ...el.querySelectorAll('div')].find((d) => d.scrollHeight > d.clientHeight + 10);
    return s ? Math.round(s.scrollTop) : -1;
  });
  const before = await scrollOf();
  await pg.locator('[data-testid=gallery-tile][data-piece="stack.1"]').click();
  await pg.waitForSelector('[data-testid=viewer-close]', { timeout: 10000 });
  await pg.waitForTimeout(900);
  const shown = await pg.locator('[data-testid=piece-shown]').first().getAttribute('data-piece').catch(() => null);
  const meta = (await pg.locator('[data-testid=capture-meta]').first().innerText().catch(() => '')).replace(/\s+/g, ' ');
  await shot(pg, '97-gallery-viewer');
  const meta390 = await metaWhole();
  check(meta390.found && !meta390.cut && meta390.above && /Alfama/.test(meta390.text), `tend gallery 2: the viewer's info line shows the moment's place and walk uncut, on its own row above the step buttons (${JSON.stringify(meta390)})`);
  check(shown === 'stack.1', `MG8: the tile opens its moment at its own piece (${shown})`);
  check(/Alfama/.test(meta) && !/ of \d/.test(meta), `MG8, MG7: the info line carries the moment's place and walk and no "i of n" (${meta})`);
  const pieceButtons = await has('[data-testid=piece-next]');
  check(pieceButtons, 'MG8: the viewer shows every piece of the moment, whatever the filter');
  await pg.locator('[aria-label="Next moment"]').first().click();
  await pg.waitForTimeout(700);
  const next = await pg.locator('[data-testid=piece-shown]').first().getAttribute('data-piece').catch(() => null);
  check(next === 'river', `MG8: Next goes to the gallery's next moment in its order (${next})`);
  await pg.click('[data-testid=viewer-close]');
  await pg.waitForSelector('[data-testid=viewer-close]', { state: 'detached', timeout: 5000 }).catch(() => {});
  await pg.waitForTimeout(600);
  const after = await scrollOf();
  check(Math.abs(after - before) <= 2 && (await has('[data-testid=section-media][aria-selected=true]')), `MG8, MG1: Close returns to the gallery where it was, still on Media (${before} -> ${after})`);

  // tend gallery 5: a View item that is already chosen, tapped again, leaves no scroll waiting: a later read (Close
  // reads the library again) keeps the list where it was.
  await menu();
  await pg.click('[data-testid=gallery-menu-order-newest]');
  await done();
  await pg.locator(scroller).evaluate((el) => {
    const s = [el, ...el.querySelectorAll('div')].find((d) => d.scrollHeight > d.clientHeight + 10);
    if (s) s.scrollTop = 600;
  });
  await pg.waitForTimeout(600);
  const kept0 = await scrollOf();
  const midPiece = await pg.evaluate(() => {
    const ts = [...document.querySelectorAll('[data-testid=gallery-tile]')].filter((e) => !e.closest('[aria-hidden=true]'));
    const mid = window.innerHeight / 2;
    const t = ts.find((e) => { const r = e.getBoundingClientRect(); return r.top < mid && r.bottom > mid; });
    return t ? t.dataset.piece : null;
  });
  await pg.locator(`[data-testid=gallery-tile][data-piece="${midPiece}"]`).click();
  await pg.waitForSelector('[data-testid=viewer-close]', { timeout: 10000 });
  await pg.waitForTimeout(700);
  await pg.click('[data-testid=viewer-close]');
  await pg.waitForSelector('[data-testid=viewer-close]', { state: 'detached', timeout: 5000 }).catch(() => {});
  await pg.waitForTimeout(800);
  const kept1 = await scrollOf();
  check(kept0 > 300 && Math.abs(kept1 - kept0) <= 2, `tend gallery 5: a View item chosen again leaves the list where it was after the viewer closes (${kept0} -> ${kept1}, ${midPiece})`);

  // MG16: the day's header stays pinned while its tiles scroll.
  await pg.locator(scroller).evaluate((el) => {
    const s = [el, ...el.querySelectorAll('div')].find((d) => d.scrollHeight > d.clientHeight + 10);
    if (s) s.scrollTop = 900;
  });
  await pg.waitForTimeout(800);
  const pinned = await pg.evaluate((top) => {
    const hs = [...document.querySelectorAll('[data-testid=gallery-day]')].filter((e) => !e.closest('[aria-hidden=true]'));
    return hs.some((e) => Math.abs(e.getBoundingClientRect().top - top) < 3);
  }, listBox.y);
  await shot(pg, '96-gallery-scrolled');
  check(pinned, "MG16: a day's header is pinned at the top while its tiles scroll");

  // MG7: nothing counts, in Days.
  const daysWords = await words();
  check(!tally(daysWords), `MG7: no count in Days (${daysWords.replace(/\s+/g, ' ').slice(0, 200)})`);

  // MG20: Zoom Out from the menu shows more, smaller tiles; Zoom In back. A pinch does the same.
  const w0 = (await tilesNow())[0]?.w ?? 0;
  await menu();
  await shot(pg, '98-gallery-menu');
  const menuWords = await words();
  await pg.click('[data-testid=gallery-menu-zoom-out]');
  await pg.waitForTimeout(300);
  await done();
  await pg.waitForTimeout(600);
  const w1 = (await tilesNow())[0]?.w ?? 0;
  await shot(pg, '98-gallery-smaller');
  check(w1 > 44 && w1 < w0 * 0.7, `MG20: Zoom Out shows five across (${Math.round(w0)} -> ${Math.round(w1)} px)`);
  const cdp = await c.newCDPSession(pg);
  const box = await pg.locator('[data-testid=gallery-list]').boundingBox();
  const cx = box.x + box.width / 2;
  const cy = box.y + box.height / 2;
  const touch = (type, d) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: cx - d, y: cy, id: 1 }, { x: cx + d, y: cy, id: 2 }] });
  await touch('touchStart', 40);
  for (const d of [50, 60, 70, 80]) await touch('touchMove', d);
  await touch('touchEnd', 0);
  await pg.waitForTimeout(700);
  const w2 = (await tilesNow())[0]?.w ?? 0;
  check(w2 > w1 * 1.3, `MG20: a pinch out shows fewer, larger tiles (${Math.round(w1)} -> ${Math.round(w2)} px)`);
  check(!tally(menuWords), 'MG7: no count in the View menu');

  // MG21: Aspect Ratio Grid shows a photo whole in its square cell.
  await menu();
  await pg.click('[data-testid=gallery-menu-shape-aspect]');
  await done();
  await pg.waitForTimeout(600);
  const sizes = await pg.evaluate(() => {
    const img = [...document.querySelectorAll('[data-testid=gallery-img]')].find((e) => !e.closest('[aria-hidden=true]'));
    const tile = img && img.closest('[data-testid=gallery-tile]');
    // React Native's Image drew a background (its size the fit); expo-image draws an <img> (its object-fit).
    const bg = img && [img, ...img.querySelectorAll('div')].map((d) => getComputedStyle(d).backgroundSize).find((s) => s && s !== 'auto');
    const el = img && (img.tagName === 'IMG' ? img : img.querySelector('img'));
    const objectFit = el ? getComputedStyle(el).objectFit : null;
    const r = tile && tile.getBoundingClientRect();
    return { bg, objectFit, w: r && Math.round(r.width), h: r && Math.round(r.height) };
  });
  await shot(pg, '98-gallery-aspect');
  check((sizes.bg === 'contain' || sizes.objectFit === 'contain') && sizes.w === sizes.h, `MG21: the photo shows whole in a cell that stays square (${JSON.stringify(sizes)})`);
  check(sizes.objectFit === 'contain' && !sizes.bg, `EI5: the tile is a picture drawn by expo-image, its fit kept: an <img> contained, no background (${JSON.stringify(sizes)})`);
  await menu();
  await pg.click('[data-testid=gallery-menu-shape-square]');
  await done();

  // MG9, MG7: a kind chosen shows only its tiles, in words on the bar.
  await menu();
  await pg.click('[data-testid=gallery-menu-show-voice]');
  await done();
  await pg.waitForTimeout(600);
  tiles = await tilesNow();
  const only = (await has('[data-testid=gallery-only]')) ? await pg.locator('[data-testid=gallery-only]').innerText() : '';
  await shot(pg, '99-gallery-memos');
  check(only === 'Memos only' && tiles.length === 1 && tiles[0].kind === 'voice', `MG9: Memos only shows the memo alone (${only}; ${tiles.map((t) => t.kind).join(',')})`);
  check(!tally(await words()), 'MG7: no count with a kind chosen');

  // MG13: a delete from the viewer leaves at once; Undo brings it back.
  await pg.locator('[data-testid=gallery-tile][data-piece=memo]').click();
  await pg.waitForSelector('[data-testid=viewer-more]', { timeout: 10000 });
  await pg.waitForTimeout(800);
  await pg.click('[data-testid=viewer-more]');
  await pg.click('[data-testid=viewer-delete]');
  await pg.waitForTimeout(600);
  if (await has('[data-testid=viewer-close]')) await pg.click('[data-testid=viewer-close]');
  await pg.waitForTimeout(600);
  const gone = !(await has('[data-testid=gallery-tile][data-piece=memo]'));
  const emptyKind = (await has('[data-testid=gallery-empty]')) ? await pg.locator('[data-testid=gallery-empty]').innerText() : '';
  await pg.click('[data-testid=undo]').catch(() => {});
  const back = await there('[data-testid=gallery-tile][data-piece=memo]', 5000);
  check(gone && back, `MG13: a delete leaves the gallery at once and Undo brings it back (${gone}, ${back})`);
  check(emptyKind === 'No voice memos kept yet.', `MG10: a kind with nothing says so in words (${emptyKind})`);
  await pg.click('[data-testid=gallery-show-all]');
  await pg.waitForTimeout(500);

  // MG19: months, then a month opens its days; MG7 in Months and Years.
  await pg.click('[data-testid=gallery-zoom-months]');
  await pg.waitForSelector('[data-testid=gallery-block]', { timeout: 5000 });
  await pg.waitForTimeout(600);
  await shot(pg, '99-gallery-months');
  const blocks = await pg.locator('[data-testid=gallery-block-title]').allInnerTexts();
  const cutMonths = await cutIn();
  const monthsWords = await words();
  const lastYear = String(new Date().getFullYear() - 1);
  const oldBlock = pg.locator(`[data-testid=gallery-block]:has-text("${lastYear}")`).first();
  await oldBlock.scrollIntoViewIfNeeded().catch(() => {});
  await oldBlock.click();
  await pg.waitForSelector('[data-testid=gallery-day]', { timeout: 5000 });
  await pg.waitForTimeout(800);
  // The month's first day is in view after the jump: at the top, or as far as a short library scrolls (sticky
  // headers stack at the top on the web; the last one drawn is the one seen).
  const landed = await pg.evaluate(([top, key]) => {
    const list = document.querySelector('[data-testid=gallery-list]');
    const bottom = list.getBoundingClientRect().bottom;
    const hs = [...document.querySelectorAll('[data-testid=gallery-day]')].filter((e) => !e.closest('[aria-hidden=true]'));
    const h = hs.find((e) => e.dataset.day.startsWith(key));
    const r = h && h.getBoundingClientRect();
    return r ? { inView: r.top >= top - 2 && r.bottom <= bottom + 2, text: h.innerText } : { inView: false, text: '' };
  }, [listBox.y, lastYear]);
  const topDay = landed.inView ? landed.text : '';
  check(blocks.length >= 2 && topDay.includes(lastYear) && (await has('[data-testid=gallery-zoom-days][aria-selected=true]')), `MG19: months, and a month opens Days at its first day (${blocks.join(', ')}; ${topDay.replace(/\s+/g, ' ')})`);
  await pg.click('[data-testid=gallery-zoom-years]');
  await pg.waitForSelector('[data-testid=gallery-block]', { timeout: 5000 });
  await pg.waitForTimeout(500);
  await shot(pg, '99-gallery-years');
  const cutYears = await cutIn();
  check(cutMonths.length === 0 && cutYears.length === 0 && blocks.length > 0, `fix gallery-header audit 1: no month or year block text is cut (${[...cutMonths, ...cutYears].join('; ') || 'none'})`);
  check(!tally(monthsWords) && !tally(await words()), 'MG7: no count in Months or Years');
  // tend gallery T74: a year with only an untitled walk with no area, and a piece outside a walk, still has its line.
  const bareYear = String(new Date().getFullYear() - 2);
  await pg.locator(`[data-testid=gallery-block]:has-text("${bareYear}")`).first().scrollIntoViewIfNeeded().catch(() => {});
  await pg.waitForTimeout(300);
  await shot(pg, '99-gallery-years-bare-390');
  const yearLine = (await pg.locator(`[data-testid=gallery-block]:has-text("${bareYear}") [data-testid=gallery-block-line]`).first().innerText().catch(() => '')).replace(/\s+/g, ' ');
  check(yearLine === 'A morning walk, and outside a walk', `tend gallery T74: a year with nothing named has the cover's place for its line, never blank (${yearLine})`);
  // tend gallery T87: the year of six untitled walks, an area and a piece outside a walk, then its months, pictured at 390 px.
  const y3 = String(new Date().getFullYear() - 3);
  await pg.locator(`[data-testid=gallery-block]:has-text("${y3}")`).first().scrollIntoViewIfNeeded().catch(() => {});
  await pg.waitForTimeout(300);
  await shot(pg, '99-gallery-years-t87-390');
  const y3Line = (await pg.locator(`[data-testid=gallery-block]:has-text("${y3}") [data-testid=gallery-block-line]`).first().innerText().catch(() => '')).replace(/\s+/g, ' ');
  check(/^An evening walk, Mill Lane and \w+ other walks, and outside a walk$/.test(y3Line) && !/\d/.test(y3Line), `tend gallery T88: a year says its untitled walks, the first by its time of day, the area, then the rest in words, and no digit (${y3Line})`);
  await pg.click('[data-testid=gallery-zoom-months]');
  await pg.waitForSelector('[data-testid=gallery-block]', { timeout: 5000 });
  for (const m of ['March', 'February', 'January']) {
    await pg.locator(`[data-testid=gallery-block]:has-text("${m} ${y3}")`).first().scrollIntoViewIfNeeded().catch(() => {});
    await pg.waitForTimeout(300);
    await shot(pg, `99-gallery-months-t87-${m.toLowerCase().slice(0, 3)}-390`);
  }

  // MG1: leaving Chronicle and coming back is Memories again; Media is All Items and Days again (MG9, MG19).
  await tabTo(pg, 'explore');
  await pg.waitForTimeout(500);
  await pg.click('[data-testid=tab-chronicle]');
  await pg.waitForTimeout(800);
  const onMemories = await has('[data-testid=section-memories][aria-selected=true]');
  await pg.click('[data-testid=section-media]');
  await pg.waitForTimeout(800);
  check(onMemories && (await has('[data-testid=gallery-zoom-days][aria-selected=true]')), 'MG1: Media resets to Memories on a new open of Chronicle, and Media opens on Days');

  // tend gallery 1: the grid, the View menu, a kind chosen and Months pictured at 320 px. tend gallery audit 1: no title
  // is cut there, and a line that ends in an ellipsis is only one already filed to the owner, named in the message: a
  // month's one line (docs/DEFERRED.md, "Fix gallery-header's audit, deferred"). tend gallery T73: a day's line after a
  // long walk title keeps ", and outside a walk", the title shown shorter, at 320 and at 390 px.
  await pg.setViewportSize({ width: 320, height: 700 });
  await pg.waitForTimeout(800);
  await shot(pg, '99-gallery-days-320');
  const cut320 = [...(await cutIn(true))];
  await menu();
  await shot(pg, '99-gallery-menu-320');
  await pg.click('[data-testid=gallery-menu-show-photo]');
  await done();
  await pg.waitForTimeout(600);
  await shot(pg, '99-gallery-photos-320');
  await pg.click('[data-testid=gallery-show-all]');
  await pg.waitForTimeout(500);
  await pg.locator('[data-testid=gallery-tile][data-piece="stack.1"]').click();
  await pg.waitForSelector('[data-testid=viewer-close]', { timeout: 10000 });
  await pg.waitForTimeout(900);
  await shot(pg, '99-gallery-viewer-320');
  const meta320 = await metaWhole();
  check(meta320.found && !meta320.cut && meta320.above && /Alfama/.test(meta320.text), `tend gallery 2: at 320 px the viewer's info line shows the moment's place and walk uncut above the step buttons (${JSON.stringify(meta320)})`);
  await pg.click('[data-testid=viewer-close]');
  await pg.waitForSelector('[data-testid=viewer-close]', { state: 'detached', timeout: 5000 }).catch(() => {});
  await pg.click('[data-testid=gallery-zoom-months]');
  await pg.waitForSelector('[data-testid=gallery-block]', { timeout: 5000 });
  await pg.waitForTimeout(600);
  await shot(pg, '99-gallery-months-320');
  const bareMonth = pg.locator('[data-testid=gallery-block]:has-text("March")').first();
  await bareMonth.scrollIntoViewIfNeeded().catch(() => {});
  await pg.waitForTimeout(300);
  await shot(pg, '99-gallery-months-bare-320');
  const monthBare = await bareMonth.evaluate((b) => { const l = b.querySelector('[data-testid=gallery-block-line]'); return l ? { text: l.innerText.replace(/\s+/g, ' '), cut: l.scrollWidth > l.clientWidth + 1, label: b.getAttribute('aria-label') } : null; }).catch(() => null);
  check(!!monthBare && monthBare.text === 'A morning walk, and outside a walk' && !monthBare.cut, `tend gallery T74: at 320 px a month with nothing named shows the cover's place and the clause whole (${JSON.stringify(monthBare)})`);
  // tend gallery T87: months of several untitled walks say them all, the first by its time of day, the rest in words, whole at 320 px.
  const old3 = String(new Date().getFullYear() - 3);
  const t87Month = async (name, shotName) => {
    const b = pg.locator(`[data-testid=gallery-block]:has-text("${name} ${old3}")`).first();
    await b.scrollIntoViewIfNeeded().catch(() => {});
    await pg.waitForTimeout(300);
    await shot(pg, shotName);
    return b.evaluate((e) => {
      const l = e.querySelector('[data-testid=gallery-block-line]');
      if (!l) return null;
      const text = l.innerText.replace(/\s+/g, ' ');
      // Where "Mill Lane" ends as drawn, against the line's right edge less the ellipsis: in front of the cut or not.
      const node = [...l.childNodes].find((n) => n.nodeType === 3 && n.textContent.includes('Mill Lane'));
      let placeWhole = null;
      if (node) {
        const r = document.createRange();
        const i = node.textContent.indexOf('Mill Lane');
        r.setStart(node, i);
        r.setEnd(node, i + 'Mill Lane'.length);
        placeWhole = r.getBoundingClientRect().right <= l.getBoundingClientRect().right - 12;
      }
      return { text, cut: l.scrollWidth > l.clientWidth + 1, placeWhole };
    }).catch(() => null);
  };
  const t87Jan = await t87Month('January', '99-gallery-months-t87-jan-320');
  const t87Feb = await t87Month('February', '99-gallery-months-t87-feb-320');
  const t87Mar = await t87Month('March', '99-gallery-months-t87-mar-320');
  check(!!t87Jan && t87Jan.text === 'An evening walk and another walk' && !t87Jan.cut, `tend gallery T87: at 320 px a month of two untitled walks says both, whole (${JSON.stringify(t87Jan)})`);
  // The longer lines (43 and 52 characters) end in "…" at 320 px at the default size: the month's one line, the limit the
  // owner filed (docs/DEFERRED.md, "Fix gallery-header's audit, deferred"); the owner's answer to T87 ("Ship as built; the cut
  // is the filed limit"). Their words are whole in the page and in the spoken label; only the drawing ends in "…".
  check(!!t87Feb && t87Feb.text === 'An evening walk and another walk, and outside a walk', `tend gallery T87: a piece outside a walk keeps its clause beside two untitled walks (cut at 320 px: the filed limit; ${JSON.stringify(t87Feb)})`);
  check(!!t87Mar && t87Mar.text === 'An evening walk, Mill Lane and another walk' && t87Mar.placeWhole === true, `tend gallery T88: a named area stands before the rest of the untitled walks, whole in front of the cut at 320 px (the filed limit; ${JSON.stringify(t87Mar)})`);
  const y4 = String(new Date().getFullYear() - 4);
  const t88Apr = pg.locator(`[data-testid=gallery-block]:has-text("April ${y4}")`).first();
  await t88Apr.scrollIntoViewIfNeeded().catch(() => {});
  await pg.waitForTimeout(300);
  await shot(pg, '99-gallery-months-t88-apr-320');
  const t88Line = (await t88Apr.locator('[data-testid=gallery-block-line]').innerText().catch(() => '')).replace(/\s+/g, ' ');
  check(t88Line === 'Baixa, Hope Street, a morning walk and another place', `tend gallery T88: a month's untitled walk is one of its three names, the place seen after it gives way to "another place" (${t88Line})`);
  cut320.push(...(await cutIn(true)));
  const knownCut = (c) => /^gallery-block-line: /.test(c);
  const unknown320 = cut320.filter((c) => !knownCut(c));
  check(unknown320.length === 0, `tend gallery audit 1: at 320 px no title is cut and only the filed lines end in an ellipsis (unknown: ${unknown320.join('; ') || 'none'}; known, filed: ${cut320.filter(knownCut).join('; ') || 'none'})`);
  const riverLine = () => pg.evaluate(() => {
    const l = [...document.querySelectorAll('[data-testid=gallery-day-line]')].filter((e) => !e.closest('[aria-hidden=true]')).find((e) => /^An evening along/.test(e.innerText));
    return l ? { text: l.innerText.replace(/\s+/g, ' '), cut: l.scrollHeight > l.clientHeight + 1 || l.scrollWidth > l.clientWidth + 1, label: l.getAttribute('aria-label') } : null;
  });
  const river = 'An evening along the river past the North Hall Street market and the old docks';
  const shortened = (l) => !!l && /^(.+?)…, and outside a walk$/.test(l.text) && river.startsWith(l.text.split('…')[0]) && river[l.text.split('…')[0].length] === ' ' && l.text.split('…')[0].length >= 12;
  const at320 = await (async () => {
    await pg.setViewportSize({ width: 320, height: 700 });
    await pg.click('[data-testid=gallery-zoom-days]');
    await pg.waitForSelector('[data-testid=gallery-day-line]', { timeout: 5000 });
    await pg.waitForTimeout(800);
    return riverLine();
  })();
  check(shortened(at320) && !at320.cut && at320.label === `${river}, and outside a walk`, `tend gallery T73: at 320 px a day's line keeps ", and outside a walk" and shows the long walk title shorter, whole words, its full words kept for a screen reader (${JSON.stringify(at320)})`);
  await pg.setViewportSize({ width: 390, height: 844 });
  await pg.waitForTimeout(800);
  await shot(pg, '99-gallery-days-390');
  const at390 = await riverLine();
  check(!!at390 && !at390.cut && /, and outside a walk$/.test(at390.text) && (at390.text === `${river}, and outside a walk` || shortened(at390)), `tend gallery T73: at 390 px a day's line keeps ", and outside a walk", the long walk title whole or shown shorter (${JSON.stringify(at390)})`);
  await c.close();
}

module.exports = {
  name: 'gallery',
  covers: ['src/components/gallery/**', 'src/components/Picture.tsx', 'src/lib/gallery/**', 'src/components/chronicle/SectionBar.tsx'],
  run,
};
