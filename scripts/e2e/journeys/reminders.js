// Reminders from anywhere (specs/reminders-anywhere, RA1-RA27): Memories' contents has a Reminders row; it opens one
// list of the moments whose reminder is live, oldest first, each as its ordinary card; the viewer changes or stops a
// reminder and offers When I get there; the list is read when it is shown and never under the walker. Its own browser.
// E2E_ONLY=reminders runs it alone.

const DAY = 86400000;

// Counts every location read (RA13), and can break the reminders' read (RA10).
const INIT = () => {
  const g = navigator.geolocation;
  window.__geo = { reads: 0, watching: 0 };
  const get = g.getCurrentPosition.bind(g);
  const watch = g.watchPosition.bind(g);
  const clear = g.clearWatch.bind(g);
  g.getCurrentPosition = (...a) => { window.__geo.reads += 1; return get(...a); };
  g.watchPosition = (...a) => { window.__geo.reads += 1; window.__geo.watching += 1; return watch(...a); };
  g.clearWatch = (id) => { window.__geo.watching = Math.max(0, window.__geo.watching - 1); return clear(id); };
  const put = IDBObjectStore.prototype.put;
  IDBObjectStore.prototype.put = function (...a) {
    if (window.__failMeta && this.name === 'meta') throw new DOMException('broken for the test', 'UnknownError');
    return put.apply(this, a);
  };
  const getAll = IDBObjectStore.prototype.getAll;
  IDBObjectStore.prototype.getAll = function (...a) {
    if (window.__breakRecalls && this.name === 'recall') throw new DOMException('broken for the test', 'UnknownError');
    return getAll.apply(this, a);
  };
};

// Three moments with a live reminder (a note kept 40 days ago, a stack of two notes kept 10 days ago, a note kept 3 days
// ago), one whose reminder ended yesterday, and one with none. Placed near the harness's start.
const SEED = ({ now, at, day }) => new Promise((resolve, reject) => {
  const note = (id, t, p, body, more = []) => ({
    id, walk_id: null, t, lat: p[1], lon: p[0], segment_id: null, piece_ids: [id, ...more.map((m) => m.id)],
    pieces: [{ id, moment_id: id, t, kind: 'text', file_path: null, body }, ...more.map((m) => ({ id: m.id, moment_id: id, t: t + 1000, kind: 'text', file_path: null, body: m.body }))],
  });
  const rows = [
    note('ra-old', now - 40 * day, at[0], 'Old note about the river path.'),
    note('ra-stack', now - 10 * day, at[1], 'Stack first piece, the market.', [{ id: 'ra-stack-2', body: 'Stack second piece, the stairs.' }]),
    note('ra-new', now - 3 * day, at[2], 'New note about the bench by the fountain.'),
    note('ra-ended', now - 20 * day, at[3], 'Ended note about the bakery.'),
    note('ra-plain', now - 15 * day, at[4], 'Plain note with no reminder.'),
  ];
  const recalls = [
    { capture_id: 'ra-old', frequency: 'visit', until: null, last_fired_at: now - 2 * day, fired_count: 4, last_walk_id: 'w-x' },
    { capture_id: 'ra-stack', frequency: 'weekly', until: now + 90 * day, last_fired_at: null, fired_count: 0, last_walk_id: null },
    { capture_id: 'ra-new', frequency: 'once', until: null, last_fired_at: null, fired_count: 0, last_walk_id: null },
    { capture_id: 'ra-ended', frequency: 'visit', until: now - day, last_fired_at: null, fired_count: 0, last_walk_id: null },
  ];
  const req = indexedDB.open('chronicles');
  req.onerror = () => reject(req.error);
  req.onsuccess = () => {
    const tx = req.result.transaction(['moment', 'recall'], 'readwrite');
    for (const r of rows) tx.objectStore('moment').put(r);
    for (const r of recalls) tx.objectStore('recall').put(r);
    tx.oncomplete = () => resolve(true);
    tx.onerror = () => reject(tx.error);
  };
});

const setRecalls = (pg, ids) => pg.evaluate((keep) => new Promise((resolve) => {
  const req = indexedDB.open('chronicles');
  req.onsuccess = () => {
    const tx = req.result.transaction('recall', 'readwrite');
    const st = tx.objectStore('recall');
    const all = st.getAll();
    all.onsuccess = () => { for (const r of all.result) if (!keep.includes(r.capture_id)) st.delete(r.capture_id); };
    tx.oncomplete = () => resolve(true);
  };
}), ids);

const walksIn = (pg) => pg.evaluate(() => new Promise((resolve) => {
  const req = indexedDB.open('chronicles');
  req.onsuccess = () => { const g = req.result.transaction('walk', 'readonly').objectStore('walk').count(); g.onsuccess = () => resolve(g.result); };
  req.onerror = () => resolve(-1);
}));

async function run(h) {
  const { url, check, freshPage, shot, start } = h;
  const { c, pg } = await freshPage('reminders', { permissions: ['geolocation'] });
  await c.addInitScript(INIT);
  const there = (sel, timeout = 8000) => pg.waitForSelector(sel, { timeout }).then(() => true, () => false);
  const entries = '[data-testid=journal-page] [data-testid=moment-card]';
  const at = [1, 2, 3, 4, 5].map((k) => [start[0] + k * 0.004, start[1] + k * 0.002]);
  const rowsOf = () => pg.locator('[data-testid=reminders-screen] [data-testid=moment-card]');
  const rowWords = () => rowsOf().evaluateAll((es) => es.map((e) => e.textContent.replace(/\s+/g, ' ').trim()));
  const openList = async () => {
    await pg.click('[data-testid=memories-menu]');
    await pg.click('[data-testid=menu-reminders]', { timeout: 4000 });
    return there('[data-testid=reminders-screen]');
  };
  const backToJournal = () => pg.click('[data-testid=reminders-back]').catch(() => {});
  const visible = (sel) => pg.locator(sel).filter({ visible: true });
  // The web's viewer takes no Escape: an open menu is closed by its own button, then the viewer by its close button.
  const closeViewer = async () => {
    for (let i = 0; i < 3; i++) {
      if (!(await visible('[data-testid=viewer-more]').count())) return;
      if (await visible('[data-testid=viewer-reaction], [data-testid=viewer-remind], [data-testid=viewer-go]').count()) {
        // The menu's scrim covers the bar: a tap on the blank page closes it.
        await pg.mouse.click(30, 600);
        await pg.waitForTimeout(400);
      }
      await visible('[data-testid=viewer-close]').last().click({ timeout: 3000 }).catch(() => {});
      await pg.waitForTimeout(600);
    }
  };

  await pg.goto(url);
  await pg.waitForSelector('[data-testid=tab-chronicle]', { timeout: 30000 });
  await there('[data-testid=open-line]', 20000);
  const seeded = await pg.evaluate(SEED, { now: Date.now(), at, day: DAY }).catch((e) => String(e).slice(0, 300));
  await pg.reload();
  await there(entries, 20000);
  await pg.waitForTimeout(1500);
  check(seeded === true, `RA: the profile is seeded (${seeded})`);

  // RA1: the contents row sits between Reactions and Hidden, and carries only its word and its hint.
  const reads0 = await pg.evaluate(() => window.__geo.reads);
  await pg.click('[data-testid=memories-menu]');
  await there('[data-testid=memories-menu-sheet]');
  const order = await pg.locator('[data-testid=memories-menu-sheet] [data-testid^=menu-]').evaluateAll((es) => es.map((e) => e.getAttribute('data-testid')));
  const row = (await pg.locator('[data-testid=menu-reminders]').innerText().catch(() => '')).replace(/\s+/g, ' ').trim();
  await pg.waitForTimeout(800);
  await shot(pg, 'reminders-00-contents');
  check(order.indexOf('menu-reminders') === order.indexOf('menu-reactions') + 1 && order.indexOf('menu-hidden') === order.indexOf('menu-reminders') + 1 && row === 'Reminders Moments you asked to be reminded of',
    `RA1: the contents has Reminders between Reactions and Hidden, with its hint and nothing else (${JSON.stringify({ order, row })})`);
  await pg.click('[data-testid=menu-reminders]', { timeout: 4000 }).catch(() => {});

  // RA2, RA3, RA4, RA9: one list, titled, with Back; the three live reminders, oldest first; the ended one and the plain one absent.
  const open2 = await there('[data-testid=reminders-screen]');
  await pg.waitForTimeout(1500);
  await shot(pg, 'reminders-01-list');
  const title = (await pg.locator('[data-testid=reminders-title]').innerText().catch(() => '')).trim();
  const canvas = await pg.locator('[data-testid=reminders-screen] canvas').count();
  const headings = await pg.locator('[data-testid=reminders-screen] [data-testid=day-edge]').count();
  const words = await rowWords();
  const wantOrder = ['river path', 'market', 'bench by the fountain'];
  check(open2 && title === 'Reminders' && canvas === 0 && headings === 0, `RA2: one titled list, with no map and no headings (${JSON.stringify({ open2, title, canvas, headings })})`);
  check(words.length === 3 && wantOrder.every((w, i) => words[i]?.includes(w)) && !words.some((w) => /bakery|no reminder/.test(w)),
    `RA3, RA4, RA9: the live reminders, oldest first, and no ended or plain moment (${JSON.stringify(words)})`);
  const placeClaims = words.filter((w) => /\bnear\b|\bin [A-Z]/.test(w)).length;
  check(words.length === 3 && placeClaims === 0, `RA5, RA14: each row is a moment's card, and an unread place makes no claim (${placeClaims})`);
  // reminders ui 1 (RA5b): the moments are placed (a reminder needs a fix), so no row, seen or spoken, says "No place kept".
  const noPlaceKept = words.filter((w) => /No place kept/.test(w)).length;
  const spokenNoPlace = await rowsOf().locator('[data-testid=moment-open]').evaluateAll((es) => es.filter((e) => /No place kept/.test(e.getAttribute('aria-label') || '')).length);
  check(words.length === 3 && noPlaceKept === 0 && spokenNoPlace === 0, `reminders ui 1 (RA5b): a placed moment's row never says "No place kept" (${JSON.stringify({ noPlaceKept, spokenNoPlace })})`);

  // RA6, RA7, RA21, RA23: the screen's own words hold no digit, count, history, remainder or to-do word.
  const own = await pg.evaluate(() => {
    const root = document.querySelector('[data-testid=reminders-screen]');
    if (!root) return null;
    const clone = root.cloneNode(true);
    clone.querySelectorAll('[data-testid=moment-card]').forEach((n) => n.remove());
    return clone.textContent.replace(/\s+/g, ' ').trim();
  });
  check(own != null && !/\d/.test(own) && !/\b(overdue|due|fired|waiting|left|remain|still|yet|next|first|pending|outstanding|unread|all|several)\b/i.test(own),
    `RA6, RA7, RA21, RA23: the screen's own words say nothing of history, count or remainder ("${own}")`);

  // RA20, RA18: no list role, no label with an item count, 44 px targets at 390 and 320, and no triage control.
  const a11y = await pg.evaluate(() => {
    const root = document.querySelector('[data-testid=reminders-screen]');
    if (!root) return null;
    const labels = [root, ...root.querySelectorAll('*')].map((e) => e.getAttribute('aria-label') || '').filter(Boolean);
    const small = [...root.querySelectorAll('[data-testid=reminders-back], [data-testid=moment-open], [data-testid=moment-more]')].filter((e) => { const r = e.getBoundingClientRect(); return r.width < 44 || r.height < 44; }).map((e) => e.getAttribute('data-testid'));
    const buttons = [...root.querySelectorAll('[role=button]')].map((e) => (e.getAttribute('aria-label') || e.textContent || '').trim());
    return { lists: root.querySelectorAll('[role=list], [role=listitem], ul, ol').length, itemsWord: labels.some((l) => /\bitems?\b|\bof \d+\b/i.test(l)), small, triage: buttons.some((b) => /\b(done|snooze|clear|filter|sort|mark)\b/i.test(b)) };
  });
  check(!!a11y && a11y.lists === 0 && !a11y.itemsWord && a11y.small.length === 0 && !a11y.triage, `RA18, RA20: no list role, no count in a label, 44 px targets, no triage control (${JSON.stringify(a11y)})`);
  const vp = pg.viewportSize();
  await pg.setViewportSize({ width: 320, height: 720 });
  await pg.waitForTimeout(500);
  const narrow = await pg.evaluate(() => {
    const root = document.querySelector('[data-testid=reminders-screen]');
    if (!root) return null;
    const bad = [...root.querySelectorAll('[data-testid=reminders-back], [data-testid=moment-open], [data-testid=moment-more]')].filter((e) => { const r = e.getBoundingClientRect(); return r.width < 44 || r.height < 44 || r.right > window.innerWidth + 1; }).length;
    return { bad, over: root.scrollWidth > window.innerWidth + 1 };
  });
  await shot(pg, 'reminders-02-list-320');
  await pg.setViewportSize(vp);
  await pg.waitForTimeout(300);
  check(!!narrow && narrow.bad === 0 && !narrow.over, `RA20: at 320 px nothing is cut and every target is 44 px (${JSON.stringify(narrow)})`);

  // RA11, RA24, RA13: a row opens in the viewer; the reminder is set on every piece of a stack; opening reads no location.
  await rowsOf().nth(1).locator('[data-testid=moment-open]').click().catch(() => {});
  const viewer = await there('[data-testid=viewer-more]');
  await pg.waitForTimeout(600);
  const setOnFirst = await visible('text=Reminder set').count();
  await pg.keyboard.press('ArrowRight');
  await pg.waitForTimeout(400);
  const setOnSecond = await visible('text=Reminder set').count();
  await pg.waitForTimeout(800);
  await shot(pg, 'reminders-03-viewer-stack');
  check(viewer && setOnFirst > 0 && setOnSecond > 0, `RA24: a stack's reminder reads as set on both its pieces (${JSON.stringify({ viewer, setOnFirst, setOnSecond })})`);
  await visible('[data-testid=viewer-more]').first().click().catch(() => {});
  const menuRemind = (await visible('[data-testid=viewer-remind]').first().innerText().catch(() => '')).trim();
  const menuGo = (await visible('[data-testid=viewer-go]').first().innerText().catch(() => '')).replace(/^[^A-Za-z]+/, '').replace(/\s+/g, ' ').trim();
  const reads1 = await pg.evaluate(() => window.__geo.reads);
  check(/Reminder set: change or stop/.test(menuRemind), `RA24: the menu says the reminder is set ("${menuRemind}")`);
  check(reads1 === reads0, `RA13: opening the list and a moment reads no location (${reads0} -> ${reads1})`);
  check(menuGo === 'When I get there', `RA12, RA25: with no destination saved the menu says When I get there ("${menuGo}")`);
  // WM6 (moment-place-on-map): the Reminders list's viewer has no Show on the map beside its own (RA27), whatever the entry's line says.
  check.todo((await visible('[data-testid=viewer-menu]').count()) === 1 && (await visible('[data-testid=viewer-show-map]').count()) === 0, 'WM6: the Reminders list\'s viewer has no Show on the map in its More (RA27 is the row\'s)');
  await pg.waitForTimeout(800);
  await shot(pg, 'reminders-04-viewer-menu');
  await closeViewer();

  // RA11, RA22: stop the reminder of the first moment in the viewer; nothing changes under it; Back reads again, the
  // row is gone, the walker is on its neighbour and nothing is said.
  await there('[data-testid=reminders-screen]');
  await pg.waitForTimeout(400);
  const opened0 = await rowsOf().nth(0).locator('[data-testid=moment-open]').click({ timeout: 4000 }).then(() => true, (e) => String(e).slice(0, 120));
  await there('[data-testid=viewer-more]');
  await pg.waitForTimeout(500);
  const shownOld = await visible('text=river path').count();
  await visible('[data-testid=viewer-more]').first().click().catch(() => {});
  await visible('[data-testid=viewer-remind]').first().click().catch(() => {});
  await there('[data-testid=remind-editor]');
  await pg.click('[data-testid=remind-stop]').catch(() => {});
  await pg.waitForTimeout(600);
  const stillThere = await visible('[data-testid=viewer-more]').count();
  // reminders audit 3: stopped through the app's own path (the viewer's Stop, which tells), the list behind the viewer is
  // as it was, and the viewer still steps to its neighbour in the set it had.
  const behind = await rowsOf().count();
  await visible('[aria-label="Next moment"]').last().click({ timeout: 3000 }).catch(() => {});
  await pg.waitForTimeout(600);
  const stepped = await visible('text=Stack first piece').count();
  check(behind === 3 && stepped > 0, `reminders audit 3: stopping inside the viewer changes nothing behind it, and the viewer steps to its neighbour (${JSON.stringify({ behind, stepped })})`);
  await closeViewer();
  await pg.waitForTimeout(1200);
  const after = await rowWords();
  const toast = await pg.locator('[data-testid=memories-toast]').count();
  const landed = await rowsOf().first().evaluate((e) => { const r = e.getBoundingClientRect(); return r.top >= 0 && r.bottom <= window.innerHeight; }).catch(() => false);
  await shot(pg, 'reminders-05-after-stop');
  const marks = await pg.evaluate(() => {
    const cards = [...document.querySelectorAll('[data-testid=reminders-screen] [data-testid=moment-card]')];
    const looks = cards.map((e) => { const st = getComputedStyle(e); return [st.outlineStyle, st.boxShadow, st.backgroundColor, st.borderColor].join('|'); });
    const a = document.activeElement;
    return { alike: new Set(looks).size <= 1, focusIn: !!a && !!a.closest && !!a.closest('[data-testid=moment-card]') && a.matches(':focus-visible') };
  });
  check(marks.alike && !marks.focusIn, `reminders ui 4 (RA23b): the row Back lands on is brought into view and marked in no way (${JSON.stringify(marks)})`);
  check(stillThere > 0 && shownOld > 0, `RA11: the first row opens its moment, and stopping inside the viewer leaves the viewer as it was (${JSON.stringify({ opened0, shownOld, stillThere })})`);
  check(after.length === 2 && after[0].includes('market') && after[1].includes('bench') && toast === 0 && landed,
    `RA11, RA22: after Back the stopped moment is gone, with nothing said, and its neighbour is in view (${JSON.stringify({ after, toast, landed })})`);

  // RA22: a reminder changed while the list is up changes nothing until the list is shown again.
  await setRecalls(pg, ['ra-stack']);
  await pg.waitForTimeout(1500);
  const live = await rowWords();
  check(live.length === 2, `RA22: the list does not change under the walker (${live.length})`);
  await backToJournal();
  await openList();
  await pg.waitForTimeout(1200);
  const reshown = await rowWords();
  check(reshown.length === 1 && reshown[0].includes('market'), `RA22: it is read again when it is shown (${JSON.stringify(reshown)})`);

  // RA12, RA13, RA25: When I get there keeps the place as Navigate's destination, starts no walk, and replaces a saved one, said in words.
  const walks0 = await walksIn(pg);
  await rowsOf().nth(0).locator('[data-testid=moment-open]').click().catch(() => {});
  await there('[data-testid=viewer-more]');
  await visible('[data-testid=viewer-more]').first().click().catch(() => {});
  await visible('[data-testid=viewer-go]').first().click().catch(() => {});
  const dest = await there('[data-testid=ready-dest]', 15000);
  const destText = (await pg.locator('[data-testid=ready-dest]').innerText().catch(() => '')).trim();
  const walks1 = await walksIn(pg);
  await shot(pg, 'reminders-06-navigate');
  check(dest && /^To /.test(destText) && walks1 === walks0, `RA12, RA13: When I get there opens Navigate with the place and starts no walk (${JSON.stringify({ dest, destText, walks0, walks1 })})`);
  check(/^To Your reminder · /.test(destText), `RA12: Navigate's bar names the place "Your reminder" when its name was not read ("${destText}")`);
  await pg.goto(url);
  await there('[data-testid=open-line]', 20000);
  await openList();
  await rowsOf().nth(0).locator('[data-testid=moment-open]').click().catch(() => {});
  await there('[data-testid=viewer-more]');
  await visible('[data-testid=viewer-more]').first().click().catch(() => {});
  const goSaved = (await visible('[data-testid=viewer-go]').first().innerText().catch(() => '')).replace(/^[^A-Za-z]+/, '').replace(/\s+/g, ' ').trim();
  const goBox = await visible('[data-testid=viewer-go]').first().evaluate((e) => { const r = e.getBoundingClientRect(); return { lines: e.innerText.split('\n').map((x) => x.trim()).filter((x) => /[A-Za-z]/.test(x)), inside: r.left >= 0 && r.right <= window.innerWidth + 1, noClip: e.scrollWidth <= e.clientWidth + 1 }; }).catch(() => null);
  await pg.waitForTimeout(800);
  await shot(pg, 'reminders-09-replaces-menu');
  check(!!goBox && goBox.lines.length === 2 && goBox.lines[0] === 'When I get there' && goBox.lines[1] === 'Replaces the place you saved' && goBox.inside && goBox.noClip,
    `reminders ui 2 (RA25): with a destination saved the item says When I get there with "Replaces the place you saved" beneath, and nothing is cut at 390 (${JSON.stringify(goBox)})`);
  const vp25 = pg.viewportSize();
  await pg.setViewportSize({ width: 320, height: 720 });
  await pg.waitForTimeout(700);
  const goBox320 = await visible('[data-testid=viewer-go]').first().evaluate((e) => { const r = e.getBoundingClientRect(); return { lines: e.innerText.split('\n').map((x) => x.trim()).filter((x) => /[A-Za-z]/.test(x)).length, inside: r.left >= 0 && r.right <= window.innerWidth + 1, noClip: e.scrollWidth <= e.clientWidth + 1 }; }).catch(() => null);
  await shot(pg, 'reminders-10-replaces-menu-320');
  check(!!goBox320 && goBox320.inside && goBox320.noClip, `reminders ui 2 (RA25): nothing is cut at 320 (${JSON.stringify(goBox320)})`);
  await pg.mouse.click(30, 600);
  await pg.waitForTimeout(800);
  await shot(pg, 'reminders-11-viewer-320');
  await pg.setViewportSize(vp25);
  await pg.waitForTimeout(400);
  await closeViewer();

  // RA27: a row's More offers Show on the map: one moment, framed on Chronicle's Map.
  await pg.waitForSelector('[data-testid=viewer-more]', { state: 'detached', timeout: 6000 }).catch(() => {});
  await there('[data-testid=reminders-screen]');
  await pg.waitForTimeout(500);
  const moreHit = await rowsOf().nth(0).locator('[data-testid=moment-more]').click({ timeout: 5000 }).then(() => true, (e) => String(e).slice(0, 160));
  const mapItem = await there('[data-testid=menu-map]', 4000);
  const menuIds = await pg.locator('[data-testid=memory-menu] [data-testid^=menu-]').evaluateAll((es) => es.map((e) => e.getAttribute('data-testid'))).catch(() => []);
  await pg.waitForTimeout(800);
  await shot(pg, 'reminders-12-row-menu');
  check(menuIds.includes('menu-map') && menuIds.includes('menu-open') && !menuIds.some((i) => /^menu-(less|hide|reaction)$/.test(i)),
    `reminders ui 3 (RA18b): a row's menu is Open and Show on the map and nothing else (${JSON.stringify(menuIds)})`);
  await pg.click('[data-testid=menu-map]').catch(() => {});
  const onMap = await there('[data-testid=section-map][aria-selected=true]', 6000);
  await pg.waitForTimeout(2500);
  await shot(pg, 'reminders-13-show-on-map');
  check(mapItem && onMap, `RA27: a row's More shows its one moment on Chronicle's Map (${JSON.stringify({ moreHit, mapItem, onMap })})`);

  // RA26: the list opens at its top every time.
  await pg.click('[data-testid=section-memories]').catch(() => {});
  await there('[data-testid=memories]');
  await openList();
  const top = await rowsOf().first().evaluate((e) => e.getBoundingClientRect().top).catch(() => -1);
  check(top >= 0 && top < 400, `RA26: the list opens at its top (${Math.round(top)})`);
  await backToJournal();

  // reminders audit 5 (RA22, RA26): leaving Memories puts the list away; coming back shows the journal.
  await openList();
  await pg.click('[data-testid=tab-explore]').catch(() => {});
  await pg.waitForTimeout(1500);
  await pg.click('[data-testid=tab-chronicle]').catch(() => {});
  await pg.waitForTimeout(1500);
  const stale = await pg.locator('[data-testid=reminders-screen]').count();
  const journalBack = await there('[data-testid=journal-page]', 6000);
  check(stale === 0 && journalBack, `reminders audit 5: coming back to Memories shows the journal, not the list (${JSON.stringify({ stale, journalBack })})`);

  // reminders audit 2 (RA14): with a walk open the viewer's menu has no When I get there; its other items stay.
  await pg.evaluate(() => new Promise((resolve) => {
    const req = indexedDB.open('chronicles');
    req.onsuccess = () => {
      const tx = req.result.transaction('walk', 'readwrite');
      tx.objectStore('walk').put({ id: 'ra-open-walk', started_at: Date.now() - 600000, ended_at: null, title: null, epilogue: null, open: true, area: null, snapped_build: null });
      tx.oncomplete = () => resolve(true);
    };
  }));
  await pg.reload();
  await there('[data-testid=open-line]', 20000);
  await pg.waitForTimeout(2500);
  // An open walk puts the app on its walk screen: minimize it to reach Chronicle with the walk still open.
  await pg.click('[data-testid=walk-minimize]', { timeout: 8000 }).catch(() => {});
  await pg.waitForTimeout(1500);
  await pg.click('[data-testid=tab-chronicle]').catch(() => {});
  await there('[data-testid=memories-menu]', 10000);
  await openList();
  await pg.waitForTimeout(1000);
  await rowsOf().nth(0).locator('[data-testid=moment-open]').click({ timeout: 5000 }).catch(() => {});
  await there('[data-testid=viewer-more]');
  await visible('[data-testid=viewer-more]').first().click().catch(() => {});
  await pg.waitForTimeout(600);
  const withWalk = { go: await visible('[data-testid=viewer-go]').count(), remind: await visible('[data-testid=viewer-remind]').count() };
  check(withWalk.remind > 0 && withWalk.go === 0, `reminders audit 2: with a walk open the viewer offers no When I get there and keeps its other items (${JSON.stringify(withWalk)})`);
  await closeViewer();
  await pg.evaluate(() => new Promise((resolve) => {
    const req = indexedDB.open('chronicles');
    req.onsuccess = () => { const tx = req.result.transaction('walk', 'readwrite'); tx.objectStore('walk').delete('ra-open-walk'); tx.oncomplete = () => resolve(true); };
  }));
  await pg.reload();
  await there('[data-testid=open-line]', 20000);
  await pg.waitForTimeout(1500);

  // reminders ui 5 (RA12): a place that could not be kept is said in a polite pill under the control that was tapped, in white on
  // ink, and nothing opens: the viewer stays and Navigate never shows. The worst case is a stack's piece at 390 and at 320.
  await openList();
  await rowsOf().nth(0).locator('[data-testid=moment-open]').click({ timeout: 5000 }).catch(() => {});
  await there('[data-testid=viewer-more]');
  await visible('[data-testid=viewer-more]').first().click().catch(() => {});
  await pg.evaluate(() => { window.__failMeta = true; });
  await visible('[data-testid=viewer-go]').first().click().catch(() => {});
  await pg.waitForTimeout(800);
  const probe5 = () => pg.evaluate(() => {
    const el = document.querySelector('[data-testid=viewer-status]');
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { text: el.textContent.trim(), live: el.getAttribute('aria-live'), bg: getComputedStyle(el).backgroundColor, inside: r.left >= 0 && r.right <= window.innerWidth + 1, ready: !!document.querySelector('[data-testid=ready-dest]'), viewer: !!document.querySelector('[data-testid=viewer-more]') };
  });
  const fail390 = await probe5();
  await shot(pg, 'reminders-14-keep-failed');
  const vp5 = pg.viewportSize();
  await pg.setViewportSize({ width: 320, height: 720 });
  await pg.waitForTimeout(700);
  const fail320 = await probe5();
  await shot(pg, 'reminders-15-keep-failed-320');
  await pg.setViewportSize(vp5);
  await pg.evaluate(() => { window.__failMeta = false; });
  check(!!fail390 && fail390.text === 'Couldn’t keep the place.' && fail390.live === 'polite' && fail390.bg === 'rgb(29, 36, 48)' && fail390.inside && fail390.viewer && !fail390.ready && !!fail320 && fail320.inside,
    `reminders ui 5 (RA12): a place that could not be kept is said in a polite ink pill, inside the screen at 390 and 320, and nothing opens (${JSON.stringify({ fail390, fail320 })})`);
  await closeViewer();
  await backToJournal();

  // RA10: a read that fails says so, shows no list and no empty line, and Try again reads it.
  await pg.evaluate(() => { window.__breakRecalls = true; });
  await openList();
  await pg.waitForTimeout(800);
  const failedText = (await pg.locator('[data-testid=reminders-failed]').innerText().catch(() => '')).trim();
  const failedRows = await rowsOf().count();
  const failedEmpty = await pg.locator('[data-testid=reminders-empty]').count();
  await shot(pg, 'reminders-07-failed');
  check(failedText === 'Couldn’t read your reminders.' && failedRows === 0 && failedEmpty === 0, `RA10: a failed read says so and shows neither rows nor the empty line (${JSON.stringify({ failedText, failedRows, failedEmpty })})`);
  await pg.evaluate(() => { window.__breakRecalls = false; });
  await pg.click('[data-testid=reminders-retry]').catch(() => {});
  await pg.waitForTimeout(1000);
  check((await rowsOf().count()) === 1, 'RA10: Try again reads again and the list comes back');
  await backToJournal();

  // RA8: with no reminder the list says so in a statement, and the contents row is still there.
  await setRecalls(pg, []);
  await openList();
  await pg.waitForTimeout(800);
  const empty = (await pg.locator('[data-testid=reminders-empty]').innerText().catch(() => '')).trim();
  await shot(pg, 'reminders-08-empty');
  await backToJournal();
  await pg.click('[data-testid=memories-menu]');
  const rowStays = await pg.locator('[data-testid=menu-reminders]').count();
  check(empty === 'No moment has a reminder.' && (await pg.locator('[data-testid=reminders-failed]').count()) === 0 && rowStays === 1, `RA8: an empty list is one statement and the contents row stays (${JSON.stringify({ empty, rowStays })})`);

  // reminders ui 6 (RA5b): a moment with no fix still says "No place kept", and one with a read place keeps its place line.
  await pg.evaluate(({ now, day, at }) => new Promise((resolve) => {
    const req = indexedDB.open('chronicles');
    req.onsuccess = () => {
      const tx = req.result.transaction(['moment', 'recall', 'walk'], 'readwrite');
      const note = (id, t, p, body, walk) => ({ id, walk_id: walk, t, lat: p ? p[1] : null, lon: p ? p[0] : null, segment_id: null, piece_ids: [id], pieces: [{ id, moment_id: id, t, kind: 'text', file_path: null, body }] });
      tx.objectStore('walk').put({ id: 'ra-fox-walk', started_at: now - 3 * day, ended_at: now - 3 * day + 3600000, title: null, epilogue: null, open: false, area: 'Fox Point', snapped_build: null });
      tx.objectStore('moment').put(note('ra-nofix', now - 2 * day, null, 'A note whose place was never kept.', null));
      tx.objectStore('moment').put(note('ra-placed', now - 3 * day + 600000, at, 'A note kept on the Fox Point walk.', 'ra-fox-walk'));
      for (const id of ['ra-nofix', 'ra-placed']) tx.objectStore('recall').put({ capture_id: id, frequency: 'visit', until: null, last_fired_at: null, fired_count: 0, last_walk_id: null });
      tx.oncomplete = () => resolve(true);
    };
  }), { now: Date.now(), day: DAY, at: at[0] });
  await pg.reload();
  await there('[data-testid=open-line]', 20000);
  await pg.waitForTimeout(2000);
  await openList();
  await pg.waitForTimeout(1500);
  const six = await rowWords();
  const noFixRow = six.find((w) => /never kept/.test(w)) ?? '';
  const placedRow = six.find((w) => /Fox Point walk/.test(w)) ?? '';
  const spoken6 = await rowsOf().locator('[data-testid=moment-open]').evaluateAll((es) => es.map((e) => e.getAttribute('aria-label') || ''));
  await shot(pg, 'reminders-16-no-fix-and-placed');
  const vp6 = pg.viewportSize();
  await pg.setViewportSize({ width: 320, height: 720 });
  await pg.waitForTimeout(700);
  await shot(pg, 'reminders-17-no-fix-and-placed-320');
  await pg.setViewportSize(vp6);
  check(six.length === 2 && /No place kept/.test(noFixRow) && /Fox Point/.test(placedRow) && !/No place kept/.test(placedRow) && spoken6.some((l) => /No place kept/.test(l)) && spoken6.some((l) => /Fox Point/.test(l)),
    `reminders ui 6 (RA5b): a moment with no fix keeps "No place kept" and one with a read place keeps its place (${JSON.stringify({ six, spoken6 })})`);

  await c.close();
}

module.exports = {
  name: 'reminders',
  covers: [
    'src/lib/reminders/**',
    'src/components/reminders/**',
    'src/components/chronicle/MemoriesMenu.tsx',
    'src/components/chronicle/MemoriesScreen.tsx',
  ],
  run,
};
