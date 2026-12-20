// Scenic routes (specs/scenic-routes, SR1-SR14): India Point Park lies a block's width north of Transit
// Street with a footway through it (scenicWorld, served only here). Go here east along Transit Street offers
// Direct and Through green; Cancel, Escape and Go; the leaning kept across a reload; nothing scenic on the way;
// all three leanings off. E2E_ONLY=scenic runs it alone.

async function run(h) {
  const { url, exploreUrl, at, check, shot, freshPage, scenicWorld, drawerTo, metaOf } = h;
  scenicWorld.serve = true;
  try {
    const open = async (label) => {
      const { c, pg } = await freshPage(label);
      await c.addInitScript(() => { window.__perf = {}; });
      await pg.goto(exploreUrl);
      await pg.waitForSelector('[data-testid=tab-explore][aria-selected=true]');
      await pg.click('[data-testid=tab-navigate]');
      await pg.waitForSelector('[data-testid=start]');
      await pg.waitForTimeout(1500);
      return { c, pg };
    };
    // The switches only: a SwitchRow's note carries its own id, `<testID>-note` (WI18; fix scenic-switches).
    const switches = (pg) => pg.locator('[role=switch][data-testid^=leaning-]').evaluateAll((els) => els.map((e) => [e.dataset.testid, e.getAttribute('aria-checked')]));
    const startWalk = async (pg) => {
      await pg.click('[data-testid=start]');
      await pg.waitForSelector('[data-testid=walk-actions]', { timeout: 15000 });
      await pg.waitForTimeout(2500);
    };
    const press = async (pg, p) => {
      const [x, y] = await pg.evaluate((q) => window.__project(q), p);
      await pg.mouse.move(x, y);
      await pg.mouse.down();
      await pg.waitForTimeout(700);
      await pg.mouse.up();
    };
    // After a preview the map keeps its closer zoom and follows you again: zoom out until the spot is on screen.
    const onScreen = async (pg, p) => {
      for (let k = 0; k < 6; k++) {
        const [x, y] = await pg.evaluate((q) => window.__project(q), p);
        const vp = pg.viewportSize();
        if (x > 40 && x < vp.width - 80 && y > 80 && y < vp.height - 200) return;
        await pg.mouse.move(vp.width / 2, vp.height / 2);
        await pg.mouse.wheel(0, 240);
        await pg.waitForTimeout(800);
      }
    };
    const goHere = async (pg, p) => {
      await onScreen(pg, p);
      await press(pg, p);
      await pg.waitForSelector('[data-testid=go-here]');
      await pg.click('[data-testid=go-here]');
    };
    const rows = (pg) => pg.locator('[data-testid^=route-row-]').evaluateAll((els) => els.map((e) => ({ label: e.getAttribute('aria-label'), text: e.innerText, selected: e.dataset.selected, route: e.dataset.route })));
    // Which of the trace-like layers carry anything on the live map (the e2e measures: window.__perf); none while a preview is up.
    const drawn = (pg) => pg.evaluate(() => [...document.querySelectorAll('.maplibregl-map')].pop()?.dataset.drawn ?? null);
    const alternates = (pg) => pg.evaluate(() => [...document.querySelectorAll('.maplibregl-map')].pop()?.dataset.alternates ?? null);
    const preview = (pg, timeout = 60000) => pg.waitForSelector('[data-testid=route-preview]', { timeout }).then(() => true, () => false);
    const gone = (pg, sel) => pg.waitForFunction((s) => !document.querySelector(s), `[data-testid=${sel}]`, { timeout: 5000 }).then(() => true, () => false);
    const navDest = async (pg) => JSON.parse((await metaOf(pg, 'nav')) || 'null')?.dest ?? null;
    // Holds every read of the walk row (IndexedDB's walk store, 'walk') or of the cached streets ('streets') while on, so a
    // step that waits on one can be caught there; null answers what was held. window.__held lists what was caught.
    const holdReads = (pg, what) => pg.evaluate((w) => {
      window.__hold = w;
      window.__held ??= [];
      if (!window.__holdPatched) {
        window.__holdPatched = true;
        const later = (req) => {
          let fn = null;
          Object.defineProperty(req, 'onsuccess', { configurable: true, get: () => fn, set: (h) => { fn = h; } });
          req.addEventListener('success', (e) => window.__held.push(() => fn?.call(req, e)));
          return req;
        };
        const get = IDBObjectStore.prototype.get;
        IDBObjectStore.prototype.get = function (...a) {
          const req = get.apply(this, a);
          return window.__hold === 'walk' && this.name === 'walk' ? later(req) : req;
        };
        const getAll = IDBIndex.prototype.getAll;
        IDBIndex.prototype.getAll = function (...a) {
          const req = getAll.apply(this, a);
          return window.__hold === 'streets' && this.objectStore.name === 'street_segment' ? later(req) : req;
        };
      }
      if (!w) for (const answer of window.__held.splice(0)) answer();
    }, what);
    // 300 m east, on screen at the walk's zoom (a 390 px map is about 700 m across): Transit Street direct, 360 m by the park.
    const east = at(2.5, -0.5);

    const newToYouScenes = async () => {
    // ---- New to you (specs/new-to-you-route NU1-NU10, G29): a recorded walk along one street, then a way down the other ----
    // The grid has four named streets 100 m apart. The walker stands at (-0.5, 0), mid-block between Transit and Arnold Street (50 m from each, so
    // neither is the street the open walk is on), and goes to (1.5, 0): 300 m along Transit Street or along Arnold Street, a tie the router breaks the
    // same way every time (Transit). The recorded walk is along Transit Street, the street Direct takes (WALKED): the row can exist only then (it must
    // gain 100 m of unwalked street on Direct), so its appearance asserts Direct's street, and it names the other one (THE_OTHER, Arnold Street).
    {
    const north = at(1.5, 0);
    const home = at(-0.5, 0);
    const openAtHome = async (label) => {
      const o = await open(label);
      await o.c.setGeolocation({ longitude: home[0], latitude: home[1], accuracy: 6 });
      await o.pg.waitForTimeout(500);
      return o;
    };
    // Recorded walks, seeded as the app writes them (a stopped walk, its fixes and, when snapped, its visited rows), through IndexedDB.
    const seed = (pg, walks) => pg.evaluate((list) => new Promise((resolve, reject) => {
      const req = indexedDB.open('chronicles');
      req.onerror = () => reject(req.error);
      req.onsuccess = () => {
        const d = req.result;
        const tx = d.transaction(['walk', 'trace_point', 'visited_segment'], 'readwrite');
        for (const w of list) {
          tx.objectStore('walk').put({ id: w.id, started_at: w.startedAt, ended_at: w.startedAt + w.path.length * 5000, title: null, epilogue: null, open: false, area: null, snapped_build: w.keys ? 'seeded' : null });
          w.path.forEach(([lon, lat], i) => tx.objectStore('trace_point').add({ walk_id: w.id, t: w.startedAt + i * 5000, lat, lon, accuracy_m: 8, speed: 1.4, course: null }));
          (w.keys ?? []).forEach((street_key, i) => tx.objectStore('visited_segment').put({ segment_id: `${w.id}-${i}`, walk_id: w.id, covered_fraction: 1, first_t: w.startedAt, street_key }));
        }
        tx.oncomplete = () => { d.close(); resolve(); };
        tx.onerror = () => reject(tx.error);
      };
    }), walks);
    // Every stopped walk unsnapped again, as a rules change leaves them (`clearSnappedBuilds`).
    const unsnapAll = (pg) => pg.evaluate(() => new Promise((resolve, reject) => {
      const req = indexedDB.open('chronicles');
      req.onsuccess = () => {
        const d = req.result;
        const tx = d.transaction(['walk'], 'readwrite');
        const store = tx.objectStore('walk');
        store.getAll().onsuccess = (e) => { for (const w of e.target.result) if (!w.open) store.put({ ...w, snapped_build: null }); };
        tx.oncomplete = () => { d.close(); resolve(); };
        tx.onerror = () => reject(tx.error);
      };
      req.onerror = () => reject(req.error);
    }));
    const line = (a, b, n = 40) => Array.from({ length: n + 1 }, (_, i) => at(a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n));
    const DAY = 86_400_000;
    const WALKED = { name: 'Transit Street', y: -0.5 };
    const THE_OTHER = 'Arnold Street';
    const transitWalk = (id, ago) => ({ id, startedAt: Date.now() - ago * DAY, path: line([-1.5, WALKED.y], [3.5, WALKED.y]), keys: [`name:${WALKED.name}`] });
    const farWalks = Array.from({ length: 9 }, (_, i) => ({ id: `far-${i}`, startedAt: Date.now() - (i + 2) * DAY, path: line([300 + i, 300], [301 + i, 300], 4), keys: ['name:Far Street'] }));
    const nty = (pg) => rows(pg).then((r) => r.find((x) => /^New to you/.test(x.label ?? '')));
    const noteSaid = (pg, words) => pg.locator(`text=${words}`).count().then((n) => n > 0);
    const switchOn = async (pg, ids, on) => {
      for (const id of ids) {
        const now = (await pg.getAttribute(`[data-testid=leaning-${id}]`, 'aria-checked')) === 'true';
        if (now !== on) await pg.click(`[data-testid=leaning-${id}]`);
      }
      await pg.waitForTimeout(500);
    };

    // NU10: with the switch off (everyone's default), recorded walks near the way change nothing: no New to you row, the rows as before.
    {
      const o = await openAtHome('scenic-nty-off');
      await seed(o.pg, [transitWalk('seed-t', 1)]);
      await startWalk(o.pg);
      await goHere(o.pg, north);
      // The walker's way here has no other row (no park or shop on it): without the switch it is Direct alone, which starts at once.
      const offDirect = await o.pg.waitForSelector('[data-testid=nav-bar]', { timeout: 60000 }).then(() => true, () => false);
      const offRows = await o.pg.locator('[data-testid=route-preview]').count();
      // tend navigation T90: none of New to you's notices (the owner's words) is said with the switch off.
      const offSaid = (await Promise.all(['None of your walks', 'Your walks aren’t read yet'].map((w) => noteSaid(o.pg, w)))).some(Boolean);
      check(offDirect && offRows === 0 && !offSaid,
        `scenic NU10: with New to you off, a recorded walk along the way changes nothing: no New to you row, no notice (${JSON.stringify({ offDirect, offRows })})`);
      await o.c.close();
    }

    // NU1, NU2, NU4, NU8: the switch on and kept; a recorded walk along Transit Street; the row down the street not walked.
    const n = await openAtHome('scenic-nty');
    await drawerTo(n.pg, 'half');
    await switchOn(n.pg, ['newToYou'], true);
    await n.pg.reload();
    await n.pg.waitForSelector('[data-testid=start]');
    await n.pg.waitForTimeout(1500);
    await drawerTo(n.pg, 'half');
    const kept = await switches(n.pg);
    const savedLeanings = await metaOf(n.pg, 'route_leanings');
    await n.pg.locator('[data-testid=leaning-newToYou]').scrollIntoViewIfNeeded().catch(() => {});
    await n.pg.waitForTimeout(300);
    await shot(n.pg, 'nty-switches-390');
    check(kept.length === 4 && kept.every(([, v]) => v === 'true') && savedLeanings === JSON.stringify(['green', 'sights', 'storefronts', 'newToYou']),
      `scenic NU1: New to you, the fourth switch, is off until switched on, then on and kept across a reload (${JSON.stringify(kept)}, ${savedLeanings})`);
    await drawerTo(n.pg, 'peek');
    // Seeded after the reload: at launch the app snaps again every walk saved under another tile build.
    await seed(n.pg, [transitWalk('seed-t', 1), ...farWalks]);
    await startWalk(n.pg);
    await goHere(n.pg, north);
    const shown = await preview(n.pg);
    const ntyRows = await rows(n.pg);
    const row = ntyRows.find((x) => /^New to you/.test(x.label ?? ''));
    const inWords = !!row && new RegExp(`^New to you\\n\\d+[ \\u00a0]m · down ${THE_OTHER}, not on your walks$`).test(row.text) && !/%|\bmin\b|minute|\bmost\b|\ball\b|\bfirst\b|never walked|familiar/i.test(row.text) && /^Direct/.test(ntyRows[0]?.label ?? '');
    await shot(n.pg, 'nty-preview-390');
    // A walk along Transit Street, and none near the way: a fresh page with only New to you on.
    const bare = await openAtHome('scenic-nty-bare');
    await drawerTo(bare.pg, 'half');
    await switchOn(bare.pg, ['green', 'sights', 'storefronts'], false);
    await switchOn(bare.pg, ['newToYou'], true);
    await drawerTo(bare.pg, 'peek');
    await startWalk(bare.pg);
    await goHere(bare.pg, north);
    const direct = await bare.pg.waitForSelector('[data-testid=nav-bar]', { timeout: 60000 }).then(() => true, () => false);
    // tend navigation T90: no stopped walk at all, so the walk under way is the first: the owner's words for it.
    const said = await noteSaid(bare.pg, 'None of your walks went down streets here');
    await shot(bare.pg, 'nty-notice-390');
    await bare.pg.setViewportSize({ width: 320, height: 568 });
    await shot(bare.pg, 'nty-notice-320');
    await bare.pg.setViewportSize({ width: 390, height: 844 });
    const bareRows = await bare.pg.locator('[data-testid=route-preview]').count();
    // E-navigation-5, both halves in the one check (the expectation names it).
    check(shown && inWords && direct && said && bareRows === 0,
      `scenic NU2: a recorded walk along one street, Go here offers New to you down a street not on that walk, in words with no count or minutes, and with no recorded walk near the way none is offered (${JSON.stringify({ row: row?.text, direct, notice: said, preview: bareRows, rows: ntyRows.map((x) => x.label) })})`);
    await bare.c.close();
    // tend navigation T90: only New to you on and only Direct back, the notice in the owner's words: stopped walks, none near the
    // way, "None of your walks are near here" (case 4); one stopped walk near the way not read yet, "Your walks aren’t read yet" (case 1).
    {
      const said = {};
      const stays = {};
      for (const [label, walks, words] of [
        ['plain', farWalks, 'None of your walks are near here'],
        ['unread', [{ ...transitWalk('seed-u', 1), keys: null }], 'Your walks aren’t read yet'],
      ]) {
        const o = await openAtHome(`scenic-nty-${label}`);
        await drawerTo(o.pg, 'half');
        await switchOn(o.pg, ['green', 'sights', 'storefronts'], false);
        await switchOn(o.pg, ['newToYou'], true);
        await drawerTo(o.pg, 'peek');
        await seed(o.pg, walks);
        await startWalk(o.pg);
        await goHere(o.pg, north);
        const direct = await o.pg.waitForSelector('[data-testid=nav-bar]', { timeout: 60000 }).then(() => true, () => false);
        said[label] = direct && (await noteSaid(o.pg, words)) && (await o.pg.locator('[data-testid=route-preview]').count()) === 0;
        const seenAt = Date.now();
        await shot(o.pg, `nty-notice-${label}-390`);
        await o.pg.setViewportSize({ width: 320, height: 568 });
        await shot(o.pg, `nty-notice-${label}-320`);
        // tend navigation audit 7: a walk's notice stays MOTION.walkNotice (6 s), not the arrival's 4 s: still up 4.6 s after it was first seen.
        await o.pg.waitForTimeout(Math.max(0, 4600 - (Date.now() - seenAt)));
        stays[label] = await noteSaid(o.pg, words);
        await o.c.close();
      }
      check(said.plain && said.unread,
        `tend navigation T90: New to you alone goes Direct and says why in the owner's words, "None of your walks are near here" with walks far away and "Your walks aren’t read yet" with one not read near the way (${JSON.stringify(said)})`);
      check(stays.plain && stays.unread, `tend navigation audit 7: New to you's notice stays as long as a walk's notice (MOTION.walkNotice), still shown 4.6 s after it was first seen (${JSON.stringify(stays)})`);
    }
    // NU8: at 390 and 320 px the New to you row is whole, its target 44 pt and its spoken label the whole row.
    const geometry = (pg) => pg.evaluate(() => {
      const card = document.querySelector('[data-testid=route-preview]')?.getBoundingClientRect();
      const r = document.querySelector('[data-testid^=route-row-]:not([data-testid=route-row-0])');
      const last = [...document.querySelectorAll('[data-testid^=route-row-]')].pop();
      const t = last?.getBoundingClientRect();
      const texts = last ? [...last.querySelectorAll('div')].filter((e) => e.children.length === 0 && e.innerText).map((e) => e.scrollHeight <= e.clientHeight + 1 && e.scrollWidth <= e.clientWidth + 1) : [];
      const go = [...document.querySelectorAll('[data-testid^=route-go-]')].map((b) => b.getBoundingClientRect().height);
      return { card: card ? [Math.round(card.left), Math.round(card.top), Math.round(card.width), Math.round(card.height)] : null, row: !!r, rowH: t ? Math.round(t.height) : 0, whole: texts.length > 0 && texts.every(Boolean), go };
    });
    const g390 = await geometry(n.pg);
    const ends = async (pg) => pg.evaluate(([a, b]) => [window.__project(a), window.__project(b)], [home, north]);
    await n.pg.setViewportSize({ width: 320, height: 568 });
    await n.pg.waitForTimeout(1500);
    const g320 = await geometry(n.pg);
    await shot(n.pg, 'nty-preview-320');
    check(shown && g390.whole && g320.whole && g390.rowH >= 44 && g320.rowH >= 44 && g390.go.every((h) => h >= 44) && g320.go.every((h) => h >= 44) && /^New to you, \d+[ \u00a0]m, down .+, not on your walks$/.test(row?.label ?? ''),
      `scenic NU8: at 390 and 320 px the New to you row is whole, its targets 44 pt and its label says the whole row (${JSON.stringify([g390, g320, row?.label])})`);
    await n.pg.setViewportSize({ width: 390, height: 844 });
    await n.pg.waitForTimeout(1500);
    // Five rows (Direct and four): the world cannot hold five real rows, so a row is cloned three times into the open card and the camera's fit is read.
    const fiveRows = async (pg, label) => {
      await pg.evaluate(() => {
        const r = [...document.querySelectorAll('[data-testid^=route-row-]')].pop().parentElement;
        for (let k = 0; k < 3; k++) r.parentElement.appendChild(r.cloneNode(true));
      });
      await pg.waitForTimeout(2500);
      const geo = await geometry(pg);
      const e = await ends(pg);
      await shot(pg, label);
      return { card: geo.card, ends: e.map(([x, y]) => [Math.round(x), Math.round(y)]) };
    };
    const five390 = await fiveRows(n.pg, 'nty-five-rows-390');
    // At least 160 px of map above the five-row card at 390 x 844, and the route's ends in view above it (NU8).
    check(five390.card && five390.card[1] >= 160 && five390.ends.every(([, y]) => y < five390.card[1]),
      `scenic NU8: five rows at 390 x 844 leave at least 160 px of map above the card, and both ends of the way are in view above it (${JSON.stringify(five390)})`);
    // new-to-you-route audit 1: a tap on a real row makes a new preview object; the card is as tall as before, so the routes must stay above it.
    await n.pg.locator('[data-testid=route-row-1]').first().click();
    await n.pg.waitForTimeout(2500);
    const picked = await geometry(n.pg);
    const endsPicked = (await ends(n.pg)).map(([x, y]) => [Math.round(x), Math.round(y)]);
    await shot(n.pg, 'nty-row-selected-390');
    check(picked.card && picked.card[1] >= 160 && endsPicked.every(([, y]) => y < picked.card[1]),
      `new-to-you-route audit 1: after a tap on a row the routes stay above a tall card (${JSON.stringify({ card: picked.card, ends: endsPicked })})`);
    // The recorded limit (NU8): the same five rows on a 320 x 568 phone. The floor cannot hold there; the card's top is measured and shown.
    await n.pg.setViewportSize({ width: 320, height: 568 });
    await n.pg.waitForTimeout(2500);
    const geo320 = await geometry(n.pg);
    const ends320 = (await ends(n.pg)).map(([x, y]) => [Math.round(x), Math.round(y)]);
    await shot(n.pg, 'nty-five-rows-320x568');
    check(!!geo320.card, `scenic NU8: five rows at 320 x 568 are a recorded limit, measured (${JSON.stringify({ card: geo320.card, ends: ends320 })})`);
    await n.pg.setViewportSize({ width: 390, height: 844 });
    await n.pg.waitForTimeout(1500);
    await n.pg.click('[data-testid=route-cancel]');
    await gone(n.pg, 'route-preview');

    // NU4: after a rules change (every walk unsnapped), with nine walks the row is absent; the other rows are as they were.
    await unsnapAll(n.pg);
    await n.pg.waitForTimeout(500);
    await goHere(n.pg, north);
    // With the walks unread, the row is absent: Direct alone, which starts at once.
    const again = await n.pg.waitForSelector('[data-testid=nav-bar]', { timeout: 60000 }).then(() => true, () => false);
    const after = await rows(n.pg);
    check(again && after.length === 0 && (await n.pg.locator('[data-testid=route-preview]').count()) === 0,
      `scenic NU4: after a rules change with nine walks, no New to you row until they are read again (${JSON.stringify({ again, rows: after.map((x) => x.label) })})`);
    await n.c.close();
    }
    };

    const { c, pg } = await open('scenic');
    // SR1, NU1: the leanings are switches in the walk settings: Green, Sights and Storefronts on by default, New to you (the fourth) off.
    await drawerTo(pg, 'half');
    check(JSON.stringify(await switches(pg)) === JSON.stringify([['leaning-green', 'true'], ['leaning-sights', 'true'], ['leaning-storefronts', 'true'], ['leaning-newToYou', 'false']]),
      `scenic SR1: Green, Sights and Storefronts are on by default, New to you off (${JSON.stringify(await switches(pg))})`);
    await drawerTo(pg, 'peek');
    await startWalk(pg);

    // SR9: south to Wickenden Street, away from the park: nothing scenic, so the direct way at once, said once.
    await goHere(pg, at(-0.5, -1.5));
    const direct = await pg.waitForSelector('[data-testid=nav-bar]', { timeout: 60000 }).then(() => true, () => false);
    const said = (await pg.locator('text=No scenic way nearby').count()) > 0;
    check(direct && said && (await pg.locator('[data-testid=route-preview]').count()) === 0, `scenic SR9: nothing scenic goes the direct way at once, with "No scenic way nearby" (bar ${direct}, notice ${said})`);
    if (direct) {
      await pg.click('[data-testid=nav-end]');
      await gone(pg, 'nav-bar');
    }

    // SR2-SR4, SR14: east along Transit Street, the park beside it: Direct and Through green, in words.
    await pg.waitForTimeout(1100);
    const drawnBefore = await drawn(pg);
    await goHere(pg, east);
    check(await preview(pg), 'scenic SR2: Go here shows the routes before going');
    const r = await rows(pg);
    check(r.length === 2 && /^Direct/.test(r[0].label) && /^Through green/.test(r[1].label) && r[0].selected === '1',
      `scenic SR2: Direct first and highlighted, then Through green (${JSON.stringify(r)})`);
    check((await alternates(pg)) === '1', `scenic SR2: the other route is drawn faint on the map (${await alternates(pg)})`);
    check(r.length === 2 && /^Direct\n\d+[ \u00a0]m$/.test(r[0].text) && /^Through green\n\d+[ \u00a0]m · through India Point Park$/.test(r[1].text) && !/%|score|\bmin\b|minute|hour|detour|longer/i.test(r.map((x) => x.text).join(' ')),
      `scenic SR3: every row says its own distance, never a time or minutes compared (${JSON.stringify(r.map((x) => x.text))})`);
    check(r.length === 2 && /through India Point Park/.test(r[1].text), `scenic SR4: the park is named (${r[1]?.text})`);
    check(r.length === 2 && /^Through green, \d+[ \u00a0]m, through India Point Park$/.test(r[1].label), `scenic SR14: the row's label says the whole row (${r[1]?.label})`);
    // tend navigation 1: each row's Go has its own spoken name, the visible word first (X4, WCAG 2.5.3), not "Go" twice.
    const goNames = await pg.evaluate(() => [...document.querySelectorAll('[data-testid^=route-go-]')].map((b) => b.getAttribute('aria-label')));
    check(goNames.length === 2 && new Set(goNames).size === 2 && goNames.every((n) => /^Go\b/.test(n ?? '')) && /Direct/.test(goNames[0] ?? '') && /Through green/.test(goNames[1] ?? ''),
      `tend navigation 1: each route's Go has its own spoken name (${JSON.stringify(goNames)})`);
    await shot(pg, 'scenic-preview');
    await pg.waitForTimeout(400);
    if (process.env.E2E_DEBUG) console.log('DRAWN', JSON.stringify([drawnBefore, await drawn(pg)]));
    check((await drawn(pg)) === '', `fix preview-clutter: with the preview open only the routes are drawn, no trace, fog, gap stretch, hotspot or tint (before: ${drawnBefore}, now: ${await drawn(pg)})`);

    // SR8: a tap on a row highlights it; Cancel closes the preview and sets no destination.
    await pg.click('[data-testid=route-row-1]');
    await pg.waitForTimeout(400);
    const r2 = await rows(pg);
    check(r2[1]?.selected === '1' && r2[0]?.selected === '0', `scenic SR8: a tap on a row highlights it (${JSON.stringify(r2.map((x) => x.selected))})`);
    await pg.click('[data-testid=route-cancel]');
    await pg.waitForTimeout(400);
    check(/trace/.test(drawnBefore ?? '') && /trace/.test((await drawn(pg)) ?? ''), `fix preview-clutter audit 1: the trace was drawn before the preview and is drawn again as it closes (${drawnBefore} -> ${await drawn(pg)})`);
    check((await gone(pg, 'route-preview')) && (await pg.locator('[data-testid=nav-bar]').count()) === 0 && (await navDest(pg)) === null,
      'scenic SR8: Cancel closes the preview and sets no destination');
    // Escape does the same.
    await pg.waitForTimeout(1100);
    await goHere(pg, east);
    if (await preview(pg)) {
      await pg.keyboard.press('Escape');
      check((await gone(pg, 'route-preview')) && (await pg.locator('[data-testid=nav-bar]').count()) === 0, 'scenic SR8: Escape closes the preview, with no destination');
    } else check(false, 'scenic SR8: the preview came back for Escape');

    // tend navigation 2: Cancel pressed after the corridor was read, while the walk is read before the routes are offered,
    // sets nothing: no preview comes up, no route starts, no destination is kept.
    await pg.waitForTimeout(1100);
    await holdReads(pg, 'walk');
    await goHere(pg, east);
    const caught = await pg.waitForFunction(() => window.__held.length > 0, null, { timeout: 60000 }).then(() => true, () => false);
    const cancelled = await pg.click('[data-testid=nav-cancel]', { timeout: 3000 }).then(() => true, () => false);
    await holdReads(pg, null);
    let shown = false;
    for (let k = 0; k < 8; k++) {
      shown ||= (await pg.locator('[data-testid=route-preview], [data-testid=nav-bar]').count()) > 0;
      await pg.waitForTimeout(400);
    }
    check(caught && cancelled && !shown && (await navDest(pg)) === null && (await pg.locator('[data-testid=nav-cancel]').count()) === 0,
      `tend navigation 2: Cancel while the walk is read after the corridor sets nothing (caught ${caught}, cancelled ${cancelled}, shown ${shown}, kept ${JSON.stringify(await navDest(pg))})`);

    // SR8, SR11: Go on Through green navigates that way, and the leaning is kept with the destination.
    await pg.waitForTimeout(1100);
    await goHere(pg, east);
    if (await preview(pg)) {
      await pg.click('[data-testid=route-go-1]');
      const bar = await pg.waitForSelector('[data-testid=nav-bar]', { timeout: 10000 }).then(() => true, () => false);
      const kept = await navDest(pg);
      check(bar && (await pg.locator('[data-testid=route-preview]').count()) === 0 && JSON.stringify(kept?.leanings) === '["green"]',
        `scenic SR8, SR11: Go starts Through green, and its leaning is kept (${JSON.stringify(kept)})`);
      // SR11: a reload resumes on that leaning, with no preview.
      let previewed = false;
      await pg.reload();
      for (let k = 0; k < 60 && !(await pg.locator('[data-testid=nav-bar]').count()); k++) {
        previewed ||= (await pg.locator('[data-testid=route-preview]').count()) > 0;
        await pg.waitForTimeout(1000);
      }
      const resumed = (await pg.locator('[data-testid=nav-bar]').count()) > 0;
      check(resumed && !previewed && JSON.stringify((await navDest(pg))?.leanings) === '["green"]', `scenic SR11: a reload resumes on the same leaning, without the preview (resumed ${resumed}, previewed ${previewed})`);
    } else check(false, 'scenic SR8: the preview came back for Go');
    await c.close();

    // tend navigation 3: a Go here tapped while a re-route reads the streets again (off a route no street read before
    // reaches, a minute or more after it began) is found at once: "Finding a route" shows. It used to be dropped unseen.
    {
      const { c: c3, pg: p3 } = await open('scenic-reread');
      await startWalk(p3);
      await goHere(p3, at(-0.5, -1.5));
      const began = Date.now();
      const led = await p3.waitForSelector('[data-testid=nav-bar]', { timeout: 60000 }).then(() => true, () => false);
      // Paused, the walker is moved 400 m north of every street; resumed after the minute, the route can't be mended there.
      await p3.click('[data-testid=pause-walk]');
      await p3.waitForSelector('[data-testid=resume-walk]');
      const far = at(-0.5, 6);
      await c3.setGeolocation({ longitude: far[0], latitude: far[1], accuracy: 6 });
      await p3.waitForTimeout(Math.max(0, began + 62000 - Date.now()));
      await holdReads(p3, 'streets');
      await p3.click('[data-testid=resume-walk]');
      for (let k = 1; k <= 4; k++) {
        await c3.setGeolocation({ longitude: far[0], latitude: far[1] + k * 1e-6, accuracy: 6 });
        await p3.waitForTimeout(1000);
      }
      const off = await p3.waitForSelector('text=Off your route', { timeout: 15000 }).then(() => true, () => false);
      // The re-read moves the camera view by view, then waits on the cached streets (held): the map is still again.
      await p3.waitForTimeout(3000);
      await goHere(p3, at(-0.5, 5));
      const finding = await p3.waitForSelector('[data-testid=nav-cancel]', { timeout: 5000 }).then(() => true, () => false);
      await shot(p3, 'scenic-reread-finding');
      await holdReads(p3, null);
      check(led && off && finding, `tend navigation 3: a Go here while a re-route reads the streets again shows "Finding a route" (led ${led}, off route ${off}, finding ${finding})`);
      await c3.close();
    }

    // SR1: all off, kept across a reload; Go here then goes the direct way with no preview.
    const b = await open('scenic-off');
    await drawerTo(b.pg, 'half');
    await b.pg.locator('[data-testid=route-leanings]').scrollIntoViewIfNeeded().catch(() => {});
    await shot(b.pg, 'sf-leanings');
    for (const id of ['green', 'sights', 'storefronts']) await b.pg.click(`[data-testid=leaning-${id}]`);
    await b.pg.waitForTimeout(500);
    const off = await switches(b.pg);
    // A reload of Navigate comes back on the ready screen.
    await b.pg.reload();
    await b.pg.waitForSelector('[data-testid=start]');
    await b.pg.waitForTimeout(1500);
    await drawerTo(b.pg, 'half');
    const after = await switches(b.pg);
    // Exactly the four switches, before and after: an empty read would pass `every` (fix scenic-switches audit 1).
    check(off.length === 4 && after.length === 4 && off.every(([, v]) => v === 'false') && after.every(([, v]) => v === 'false') && (await metaOf(b.pg, 'route_leanings')) === '[]',
      `scenic SR1: switched off, the leanings stay off after a reload (fix scenic-switches audit 1: four read each time) (${JSON.stringify([off, after])})`);
    await drawerTo(b.pg, 'peek');
    await startWalk(b.pg);
    await goHere(b.pg, east);
    let previewed = false;
    for (let k = 0; k < 40 && !(await b.pg.locator('[data-testid=nav-bar]').count()); k++) {
      previewed ||= (await b.pg.locator('[data-testid=route-preview]').count()) > 0;
      await b.pg.waitForTimeout(500);
    }
    check((await b.pg.locator('[data-testid=nav-bar]').count()) > 0 && !previewed && (await b.pg.locator('text=No scenic way nearby').count()) === 0,
      'scenic SR1: with all off, Go here goes the direct way as before: no preview, no notice');
    await b.c.close();

    await newToYouScenes();
  } finally {
    scenicWorld.serve = false;
  }
}

module.exports = {
  name: 'scenic',
  covers: ['src/components/{RoutePreview,RouteLeaningSettings}.tsx', 'src/lib/nav/{scenic,scenicSignals,useNavigation}.ts', 'src/lib/nav/scenicRead/**', 'src/lib/routeLeanings/**'],
  run,
};
