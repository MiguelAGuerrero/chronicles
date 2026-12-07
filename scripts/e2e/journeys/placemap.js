// A moment's place is one tap from the map (WM1-WM8, decision 0290, built as G30's fallback): a placed entry's dateline ends
// " · Show on the map"; the opened moment's More and an own thread's "…" offer Show on the map, from Memories (an entry, a thread,
// a lens), the Media gallery and a day; the Reminders list's and the walk screen's viewers do not (RA27 in `reminders`, NH6 in
// `tabs`). Seeded straight into IndexedDB: a placed note, an unplaced note, a placed photo and an unplaced one, an own thread
// holding the two notes. Written first, as todos (check.todo), each failing until its code. E2E_ONLY=placemap runs it alone.
// E2E_SHOTS=<dir> saves the 390 and 320 pictures the report names.

const PLACED = { lat: 41.8236, lon: -71.4222 };
const PHOTO = { lat: 41.824, lon: -71.4212 };

const SEED = ({ placed, photo }) => {
  const now = Date.now();
  const MIN = 60000;
  const piece = (id, t, kind, o = {}) => ({ id, moment_id: id, t, kind, file_path: kind === 'text' ? null : o.file ?? null, body: kind === 'text' ? o.body : null });
  const moment = (id, t, kind, at, o = {}) => ({ id, walk_id: null, t, lat: at ? at.lat : null, lon: at ? at.lon : null, segment_id: null, piece_ids: [id], pieces: [piece(id, t, kind, o)] });
  const blob = (w, h, fill) => new Promise((r) => {
    const cv = document.createElement('canvas');
    cv.width = w;
    cv.height = h;
    const g = cv.getContext('2d');
    g.fillStyle = fill;
    g.fillRect(0, 0, w, h);
    cv.toBlob(r, 'image/png');
  });
  return blob(160, 90, '#3a5f7d').then((img) => new Promise((resolve, reject) => {
    const req = indexedDB.open('chronicles');
    req.onerror = () => reject(req.error);
    req.onsuccess = () => {
      const tx = req.result.transaction(['moment', 'thread', 'thread_member', 'media'], 'readwrite');
      const moments = [
        moment('pn', now - 40 * MIN, 'text', placed, { body: 'Placed note by the harbor wall.' }),
        moment('un', now - 50 * MIN, 'text', null, { body: 'Unplaced note, no fix kept.' }),
        moment('pp', now - 30 * MIN, 'photo', photo, { file: 'pm-photo' }),
        moment('up', now - 25 * MIN, 'photo', null, { file: 'pm-photo' }),
      ];
      for (const m of moments) tx.objectStore('moment').put(m);
      tx.objectStore('media').put({ key: 'pm-photo', blob: img });
      tx.objectStore('thread').put({ id: 'corner', name: 'Corner stories', created_at: now - 20 * MIN });
      for (const id of ['pn', 'un']) tx.objectStore('thread_member').put({ thread_id: 'corner', moment_id: id, added_at: now - 20 * MIN });
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error);
    };
  }));
};

async function run(h) {
  const { url, check, shot, freshPage, toThreads, toJournal } = h;
  const { c, pg } = await freshPage('placemap', { permissions: ['geolocation', 'microphone'] });
  await c.setGeolocation({ latitude: 41.8, longitude: -71.45 });
  const visible = (sel) => pg.locator(sel).filter({ visible: true });
  const there = (sel, timeout = 10000) => pg.waitForSelector(sel, { timeout, state: 'visible' }).then(() => true, () => false);
  const entries = '[data-testid=journal-page] [data-testid=moment-card]';
  const entryOf = (text) => pg.locator(entries).filter({ hasText: text });
  // The map's view, west,south,east,north, once it has settled.
  const view = async () => {
    await pg.waitForSelector('[data-testid=section-map][aria-selected=true]', { timeout: 8000 }).catch(() => {});
    await pg.waitForSelector('.maplibregl-map[data-bounds]', { timeout: 15000 }).catch(() => {});
    await pg.waitForTimeout(3000);
    const b = await pg.locator('.maplibregl-map').first().getAttribute('data-bounds').catch(() => null);
    return b ? b.split(',').map(Number) : null;
  };
  // Framed on the moment: it is inside the view and the view is centred on it, as the dateline always framed it (150 m around
  // it). The browser's own place is elsewhere, so the map's first view cannot pass for it.
  const framed = (b, at) => !!b && at.lon > b[0] && at.lon < b[2] && at.lat > b[1] && at.lat < b[3] && Math.abs((b[0] + b[2]) / 2 - at.lon) < 0.0006 && b[2] - b[0] < 0.02;
  const backToMemories = async () => {
    await pg.click('[data-testid=section-memories]').catch(() => {});
    await there('[data-testid=journal-page]', 10000);
  };

  await pg.goto(url);
  await pg.waitForSelector('[data-testid=tab-chronicle]', { timeout: 30000 });
  await there('[data-testid=memories]', 20000);
  await pg.evaluate(SEED, { placed: PLACED, photo: PHOTO });
  await pg.reload();
  await there('[data-testid=memories]', 20000);
  await pg.waitForTimeout(2500);

  // WM1: a placed entry's dateline ends " · Show on the map", inside the same underlined button; an unplaced one has neither.
  const placed = entryOf('Placed note by the harbor wall.');
  const words = await placed.locator('[data-testid=entry-map] [data-testid=entry-map-words]').innerText().catch(() => null);
  const button = await placed.locator('[data-testid=entry-map]').first().evaluate((e) => ({
    text: e.innerText.replace(/[\s-]+/g, ' ').trim(),
    name: e.getAttribute('aria-label'),
    h: Math.round(e.getBoundingClientRect().height),
    lines: [...e.querySelectorAll('[data-testid=entry-dateline], [data-testid=entry-map-words]')].map((x) => getComputedStyle(x).textDecorationLine),
  })).catch(() => null);
  check(words === ' · Show on the map' && !!button && /Show on the map$/.test(button.text) && button.lines.length === 2 && button.lines.every((l) => l.includes('underline')),
    `WM1: a placed entry's dateline ends " · Show on the map", in the one underlined button (${JSON.stringify({ words, button })})`);
  check(!!button && /\. Show on the map$/.test(button.name ?? '') && button.h >= 44, `WM1: the button keeps its spoken name and its 44 pt height (${JSON.stringify(button)})`);
  const unplaced = entryOf('Unplaced note, no fix kept.');
  const none = { words: await unplaced.locator('[data-testid=entry-map-words]').count(), button: await unplaced.locator('[data-testid=entry-map]').count(), text: await unplaced.innerText().catch(() => '') };
  check(none.words === 0 && none.button === 0 && !/Show on the map/.test(none.text), `WM6: an entry with no fix has no words and is no button (${JSON.stringify(none)})`);
  await placed.first().scrollIntoViewIfNeeded().catch(() => {});
  await pg.waitForTimeout(300);
  await shot(pg, 'placemap-01-entry-390');
  await placed.locator('[data-testid=entry-map-words]').first().click().catch(() => {});
  const b1 = await view();
  check(framed(b1, PLACED), `WM1: a tap on the words shows Chronicle's Map framed on that moment, 150 m around it (${JSON.stringify(b1)})`);
  await backToMemories();

  // WM1, WM8: at 320 px the line wraps with the words, the button stays 44 pt, and the entry being written, a long place,
  // shows the words and the reaction sign without overlap, each 44 pt.
  await pg.setViewportSize({ width: 320, height: 700 });
  await pg.waitForTimeout(600);
  await placed.first().scrollIntoViewIfNeeded().catch(() => {});
  await pg.waitForTimeout(300);
  await shot(pg, 'placemap-02-entry-320');
  const narrow = await placed.locator('[data-testid=entry-map]').first().evaluate((e) => {
    const b = e.getBoundingClientRect();
    return { h: Math.round(b.height), right: Math.round(b.right), over: e.scrollWidth > e.clientWidth + 1 };
  }).catch(() => null);
  check(!!narrow && narrow.h >= 44 && narrow.right <= 320 && !narrow.over, `WM1: at 320 px the dateline's button holds its words and stays 44 pt (${JSON.stringify(narrow)})`);
  await pg.setViewportSize({ width: 390, height: 844 });
  await pg.waitForTimeout(400);

  // A long place at 320 px: the line wraps with its words inside the page, the button stays 44 pt and the row holds the entry's
  // More beside it with no overlap. The text is set here only to measure the geometry of a street read from the map. (The
  // entry being written wears its own reaction sign in the same row, RX6; the composer covers the page while words are typed,
  // so that sign is not on screen in a browser: `mapWords.test.ts` holds that row's layout, WM8.)
  await pg.setViewportSize({ width: 320, height: 700 });
  await pg.waitForTimeout(500);
  const longPlace = await pg.evaluate(() => {
    const card = [...document.querySelectorAll('[data-testid=journal-page] [data-testid=moment-card]')].find((e) => /Placed note by the harbor wall\./.test(e.innerText));
    if (!card) return null;
    const line = card.querySelector('[data-testid=entry-dateline]');
    if (line) line.textContent = 'Half past nine · Fox Point, College Hill, Providence County · Forty minutes in, just after a photo';
    const btn = card.querySelector('[data-testid=entry-map]');
    const more = card.querySelector('[data-testid=moment-more]');
    const r = (e) => { const b = e.getBoundingClientRect(); return { l: Math.round(b.left), t: Math.round(b.top), r: Math.round(b.right), b: Math.round(b.bottom), w: Math.round(b.width), h: Math.round(b.height) }; };
    return { btn: btn ? r(btn) : null, more: more ? r(more) : null, words: !!card.querySelector('[data-testid=entry-map-words]'), lines: btn ? Math.round(btn.getBoundingClientRect().height) : 0 };
  }).catch(() => null);
  const clear = !!longPlace && !!longPlace.btn && (!longPlace.more || longPlace.btn.r <= longPlace.more.l + 1 || longPlace.btn.b <= longPlace.more.t + 1);
  check(!!longPlace && longPlace.words && clear && longPlace.btn.h >= 44 && longPlace.btn.l >= 0 && longPlace.btn.r <= 320,
    `WM1: a long place, 320 px: the line wraps with its words, the button stays 44 pt and clear of its neighbour (${JSON.stringify(longPlace)})`);
  await pg.evaluate(() => [...document.querySelectorAll('[data-testid=journal-page] [data-testid=moment-card]')].find((e) => /Placed note by the harbor wall\./.test(e.innerText))?.scrollIntoView({ block: 'center' }));
  await pg.waitForTimeout(300);
  await shot(pg, 'placemap-03-long-place-320');
  await pg.setViewportSize({ width: 390, height: 844 });
  await pg.reload();
  await there('[data-testid=journal-page]', 20000);
  await pg.waitForTimeout(2000);

  // WM2: the opened moment's More from an entry. The placed note has Show on the map; the unplaced one has none.
  const openFrom = async (text) => {
    await entryOf(text).first().locator('[data-testid=moment-open]').first().click({ position: { x: 12, y: 12 } });
    await there('[data-testid=viewer-close]', 10000);
    await pg.waitForTimeout(700);
  };
  const openMore = async () => {
    await pg.click('[data-testid=viewer-more]');
    await there('[data-testid=viewer-menu]', 5000);
    await pg.waitForTimeout(400);
  };
  const item = () => visible('[data-testid=viewer-show-map]');
  await openFrom('Unplaced note, no fix kept.');
  await openMore();
  const noneItem = await item().count();
  const unplacedMenu = await visible('[data-testid=viewer-menu] [role=button]').allInnerTexts().catch(() => []);
  check(noneItem === 0 && unplacedMenu.length > 0, `WM6: the viewer of a moment with no fix offers no Show on the map (${noneItem}; ${unplacedMenu.map((m) => m.split('\n')[0]).join(' | ')})`);
  await pg.keyboard.press('Escape').catch(() => {});
  await pg.click('[data-testid=viewer-close]').catch(async () => { await pg.locator('[aria-label="Close"]').first().click().catch(() => {}); });
  await pg.waitForSelector('[data-testid=viewer-close]', { state: 'detached', timeout: 5000 }).catch(() => {});

  await openFrom('Placed note by the harbor wall.');
  await openMore();
  const row = await item().first().evaluate((e) => ({ name: e.getAttribute('aria-label') || e.innerText.replace(/[\s-]+/g, ' ').trim(), text: e.innerText.replace(/[\s-]+/g, ' ').trim(), h: Math.round(e.getBoundingClientRect().height), digit: /\d/.test(e.innerText) })).catch(() => null);
  const order = await visible('[data-testid=viewer-menu] [data-testid]').evaluateAll((els) => els.map((e) => e.getAttribute('data-testid'))).catch(() => []);
  check(!!row && /Show on the map/.test(row.text) && order.indexOf('viewer-show-map') > order.indexOf('viewer-go') && row.h >= 44,
    `WM2: the opened moment's More offers Show on the map, after Route here (${JSON.stringify(row)}; ${order.join(', ')})`);
  check(!!row && /^Show on the map$/.test(row.name) && !row.digit, `WM8: the viewer's item is a button named "Show on the map", no count in it (${JSON.stringify(row)})`);
  await shot(pg, 'placemap-04-viewer-more-390');
  await pg.setViewportSize({ width: 320, height: 700 });
  await pg.waitForTimeout(500);
  await shot(pg, 'placemap-05-viewer-more-320');
  await pg.setViewportSize({ width: 390, height: 844 });
  await pg.waitForTimeout(400);
  await item().first().click().catch(() => {});
  const closed = await pg.waitForSelector('[data-testid=viewer-close]', { state: 'detached', timeout: 6000 }).then(() => true, () => false);
  const b2 = await view();
  check(closed && framed(b2, PLACED), `WM2: pressing it closes the viewer and lands on Map framed on that moment, 150 m around it (${closed}; ${JSON.stringify(b2)})`);
  await backToMemories();

  // WM2 from a thread, WM5 from its "…": the own thread holds the two notes.
  await toThreads(pg);
  await pg.waitForSelector('[data-testid=my-threads]', { timeout: 20000 }).catch(() => {});
  await pg.locator('[data-testid=my-thread-row]').first().click().catch(() => {});
  await there('[data-testid=own-thread]', 10000);
  const bubble = (text) => `[data-testid=own-thread] [data-testid=note-bubble]:has-text("${text}")`;
  const menuOf = async (text) => {
    await pg.locator(`${bubble(text)} [data-testid=moment-more]`).first().click();
    await there('[data-testid=thread-menu-open]', 5000);
    await pg.waitForTimeout(400);
  };
  await menuOf('Unplaced note, no fix kept.');
  const noMapRow = await visible('[data-testid=thread-menu-map]').count();
  check(noMapRow === 0, `WM6: the thread's "…" for a moment with no fix has no Show on the map (${noMapRow})`);
  await pg.click('[data-testid=thread-menu-cancel]').catch(() => {});
  await menuOf('Placed note by the harbor wall.');
  const mapRow = await visible('[data-testid=thread-menu-map]').first().evaluate((e) => ({ text: e.innerText.replace(/[\s-]+/g, ' ').trim(), name: e.getAttribute('aria-label'), h: Math.round(e.getBoundingClientRect().height) })).catch(() => null);
  const menuOrder = await visible('[data-testid=thread-moment-menu] [data-testid]').evaluateAll((els) => els.map((e) => e.getAttribute('data-testid'))).catch(() => []);
  check(!!mapRow && /^Show on the map Where this moment was made$/.test(mapRow.text) && mapRow.h >= 44 && menuOrder.indexOf('thread-menu-map') > menuOrder.indexOf('thread-menu-open') && menuOrder.indexOf('thread-menu-map') < menuOrder.indexOf('thread-menu-remove'),
    `WM5: an own thread's "…" offers Show on the map, with its hint, between Open and Remove (${JSON.stringify(mapRow)}; ${menuOrder.join(', ')})`);
  check(!!mapRow && /Show on the map/.test(mapRow.name ?? mapRow.text) && !/\d/.test(mapRow.text), `WM8: the thread menu's row is a button named Show on the map, 44 pt, no count (${JSON.stringify(mapRow)})`);
  await shot(pg, 'placemap-06-thread-menu-390');
  await pg.setViewportSize({ width: 320, height: 700 });
  await pg.waitForTimeout(500);
  await shot(pg, 'placemap-07-thread-menu-320');
  await pg.setViewportSize({ width: 390, height: 844 });
  await pg.waitForTimeout(400);
  await visible('[data-testid=thread-menu-map]').first().click().catch(() => {});
  const b3 = await view();
  check(framed(b3, PLACED), `WM5: from the thread's "…" it lands on Map framed on that moment (${JSON.stringify(b3)})`);
  await backToMemories();
  await toThreads(pg);
  await pg.locator('[data-testid=my-thread-row]').first().click().catch(() => {});
  await there('[data-testid=own-thread]', 10000);
  await menuOf('Placed note by the harbor wall.');
  await pg.click('[data-testid=thread-menu-open]').catch(() => {});
  await there('[data-testid=viewer-close]', 10000);
  await openMore();
  check((await item().count()) === 1, 'WM2: the same item from a thread\'s opened moment');
  await pg.keyboard.press('Escape').catch(() => {});
  await pg.click('[data-testid=viewer-close]').catch(() => {});
  await pg.waitForTimeout(500);
  await pg.click('[data-testid=threads-back]').catch(() => {});
  await toJournal(pg);

  // WM3: the Media gallery's tile.
  await pg.click('[data-testid=section-media]').catch(() => {});
  await there('[data-testid=media-screen]', 10000);
  await there('[data-testid=gallery-tile]', 10000);
  await pg.waitForTimeout(800);
  const tileOf = (id) => pg.locator(`[data-testid=gallery-tile][data-piece="${id}"]`);
  await tileOf('up').first().click().catch(() => {});
  await there('[data-testid=viewer-close]', 10000);
  await pg.waitForTimeout(600);
  await openMore();
  const galleryNone = await item().count();
  check(galleryNone === 0, `WM6: the gallery's viewer of a moment with no fix offers none (${galleryNone})`);
  await pg.keyboard.press('Escape').catch(() => {});
  await pg.click('[data-testid=viewer-close]').catch(() => {});
  await pg.waitForSelector('[data-testid=viewer-close]', { state: 'detached', timeout: 5000 }).catch(() => {});
  await tileOf('pp').first().click().catch(() => {});
  await there('[data-testid=viewer-close]', 10000);
  await pg.waitForTimeout(600);
  await openMore();
  await item().first().click().catch(() => {});
  const b4 = await view();
  check(framed(b4, PHOTO), `WM3: from the Media gallery's opened moment, Show on the map lands on Map framed on it (${JSON.stringify(b4)})`);
  await backToMemories();

  // WM4: a day's viewer, opened mid-telling by a tap on a moment, goes back to Chronicle first and lands on Map; the day is
  // not left half-told behind it (the route is the Chronicle's page, not the day's).
  const key = await pg.evaluate(() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; });
  await pg.goto(`${url}day/${key}`);
  const told = await pg.waitForSelector('[data-testid=replay-note], [data-testid=picture-open]', { timeout: 90000, state: 'visible' }).then(() => true, () => false);
  const dayBubble = pg.locator('[data-testid=replay-note]:has-text("Placed note by the harbor wall."), [data-testid=picture-open]').first();
  let opened = false;
  for (let k = 0; k < 40 && told && !opened; k++) {
    if (await pg.locator('[data-testid=replay-note]:has-text("Placed note by the harbor wall.")').count()) {
      await pg.locator('[data-testid=replay-note]:has-text("Placed note by the harbor wall.")').first().click().catch(() => {});
      opened = await there('[data-testid=viewer-close]', 4000);
    } else {
      await pg.waitForTimeout(500);
    }
  }
  void dayBubble;
  if (opened) await openMore();
  const dayItem = opened ? await item().count() : 0;
  check(opened && dayItem === 1, `WM4: a day's viewer, opened mid-telling, offers Show on the map (${JSON.stringify({ told, opened, dayItem })})`);
  if (opened) await item().first().click().catch(() => {});
  const b5 = await view();
  const left = new URL(pg.url()).pathname;
  const dayGone = (await pg.locator('[data-testid=day-skip], [data-testid=hold], [data-testid=day-card]').count()) === 0;
  check(opened && framed(b5, PLACED) && !/\/day\//.test(left) && dayGone, `WM4: it goes back to Chronicle and lands on Map framed on the moment, the day not left half-told (${left}; ${JSON.stringify(b5)}; ${dayGone})`);
  await backToMemories();

  // moment-place-on-map audit 1 (the auditor's): a day opened from Chronicle (Days, a day, Replay this day: a push over the live
  // Chronicle, not a deep link), then Show on the map from a moment told in it, lands on Map with the bar and the sheet in step
  // (the sheet at rest, not the day's timeline) and the map framed on the moment.
  await pg.goto(url);
  await there('[data-testid=memories]', 20000);
  await pg.click('[data-testid=section-days]').catch(() => {});
  await there('[data-testid=day-row]', 15000);
  await pg.locator('[data-testid=day-row]').first().click().catch(() => {});
  await there('[data-testid=day-replay]', 10000);
  await pg.click('[data-testid=day-replay]').catch(() => {});
  await pg.waitForURL(/\/day\//, { timeout: 15000 }).catch(() => {});
  let openedInApp = false;
  for (let k = 0; k < 60 && !openedInApp; k++) {
    if (await pg.locator('[data-testid=replay-note]:has-text("Placed note by the harbor wall.")').count()) {
      await pg.locator('[data-testid=replay-note]:has-text("Placed note by the harbor wall.")').first().click().catch(() => {});
      openedInApp = await there('[data-testid=viewer-close]', 4000);
    } else {
      await pg.waitForTimeout(500);
    }
  }
  if (openedInApp) {
    await openMore();
    await item().first().click().catch(() => {});
  }
  const b6 = await view();
  const bar = await pg.locator('[data-testid=section-map][aria-selected=true]').count();
  const sheetOver = await visible('[data-testid=day-title], [data-testid=day-row], [data-testid=walk-row], [data-testid=sheet-days-back]').count();
  check.todo(openedInApp && bar === 1 && sheetOver === 0 && framed(b6, PLACED),
    `moment-place-on-map audit 1: from Days, a day, Replay this day, a told note, More, Show on the map: Map is selected, the sheet at rest (not the day's list) and the map framed on the moment (${JSON.stringify({ openedInApp, bar, sheetOver, b6, at: pg.url() })})`);
  await backToMemories();

  // WM7: no count anywhere in the words or the arrival; WM6: the Reminders list's and the walk screen's viewers are guarded in
  // their own journeys (reminders RA27, tabs NH6).
  const lineWords = await visible('[data-testid=entry-map-words]').allInnerTexts().catch(() => []);
  check(lineWords.length >= 1 && lineWords.every((w) => w === ' · Show on the map' && !/\d/.test(w)), `WM7: the words carry no count (${JSON.stringify(lineWords)})`);
  await c.close();
}

module.exports = {
  name: 'placemap',
  covers: [
    'src/components/journal/Entry.tsx',
    'src/lib/journal/lines.ts',
    'src/components/CaptureView.tsx',
    'src/components/chronicle/MemoriesScreen.tsx',
    'src/components/threads/ThreadMomentMenu.tsx',
    'src/components/gallery/MediaScreen.tsx',
    'src/app/day/**',
  ],
  run,
};
