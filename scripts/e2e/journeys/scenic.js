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

    const { c, pg } = await open('scenic');
    // SR1: the three leanings are switches in the walk settings, all on by default.
    await drawerTo(pg, 'half');
    check(JSON.stringify(await switches(pg)) === JSON.stringify([['leaning-green', 'true'], ['leaning-sights', 'true'], ['leaning-storefronts', 'true']]),
      `scenic SR1: Green, Sights and Storefronts are on by default (${JSON.stringify(await switches(pg))})`);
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

    // SR1: all three off, kept across a reload; Go here then goes the direct way with no preview.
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
    // Exactly the three switches, before and after: an empty read would pass `every` (fix scenic-switches audit 1).
    check(off.length === 3 && after.length === 3 && off.every(([, v]) => v === 'false') && after.every(([, v]) => v === 'false') && (await metaOf(b.pg, 'route_leanings')) === '[]',
      `scenic SR1: switched off, the leanings stay off after a reload (fix scenic-switches audit 1: three read each time) (${JSON.stringify([off, after])})`);
    await drawerTo(b.pg, 'peek');
    await startWalk(b.pg);
    await goHere(b.pg, east);
    let previewed = false;
    for (let k = 0; k < 40 && !(await b.pg.locator('[data-testid=nav-bar]').count()); k++) {
      previewed ||= (await b.pg.locator('[data-testid=route-preview]').count()) > 0;
      await b.pg.waitForTimeout(500);
    }
    check((await b.pg.locator('[data-testid=nav-bar]').count()) > 0 && !previewed && (await b.pg.locator('text=No scenic way nearby').count()) === 0,
      'scenic SR1: with all three off, Go here goes the direct way as before: no preview, no notice');
    await b.c.close();

    // specs/new-to-you-route NU1-NU10 (G29), written first: each is a todo (shown `not ok`) until its scene is built.
    check.todo(false, 'scenic NU1: New to you is the fourth switch, off on a fresh page and after a reload, on once switched and kept');
    check.todo(false, 'scenic NU2: a recorded walk along one street, Go here offers New to you down a street not on that walk, in words with no count or minutes, and with no recorded walk near the way none is offered');
    check.todo(false, 'scenic NU3: a street the open walk has just been down is not offered as new');
    check.todo(false, 'scenic NU4: after a rules change, with nine walks, the New to you row is absent');
    check.todo(false, 'scenic NU8: the New to you row at 390 and 320 px wraps whole, with its spoken label and 44 pt targets, the routes in view above the card');
    check.todo(false, 'scenic NU8: the five-row card at 390 x 844 leaves the routes in view above it, and at 320 x 568 its height is measured');
    check.todo(false, 'scenic NU10: with the switch off the preview is as it was');
  } finally {
    scenicWorld.serve = false;
  }
}

module.exports = {
  name: 'scenic',
  covers: ['src/components/{RoutePreview,RouteLeaningSettings}.tsx', 'src/lib/nav/{scenic,scenicSignals,useNavigation}.ts', 'src/lib/nav/scenicRead/**', 'src/lib/routeLeanings/**'],
  run,
};
