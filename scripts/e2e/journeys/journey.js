// A journey carried by the session (OJ5, OJ20, OJ24, OJ26, OJ28, OJ29, OJ31, OJ39, OJ48, OJ50; decision 0213): from Curio Row toward
// Providence, a town on the way and the destination each hold one bookshop (from a stores pack this journey serves), so the journey has
// two chapters of one stop. Start begins a session at once and the walk screen's bar names the town ahead with Open in Maps and "Pass
// by"; the page, opened again while the session records, carries the capture stack and can leave a town out. E2E_ONLY=journey runs it.

const TOWN = 'North Scituate';
const END = 'Providence';

async function run(h) {
  const { exploreUrl, at, check, freshPage, shot, places } = h;
  // A picture at 320 x 720 beside the 390 x 844 one, then the size is put back (the UI review reads both).
  const shot320 = async (page, name) => {
    const vp = page.viewportSize();
    await page.setViewportSize({ width: 320, height: 720 });
    await page.waitForTimeout(600);
    await shot(page, `${name}-320`);
    if (vp) await page.setViewportSize(vp);
    await page.waitForTimeout(400);
  };
  const { encodeTile } = await import('../../mvt-encode.mjs');
  const { encodeArchive } = await import('../../pmtiles-encode.mjs');
  const gz = require('../../../assets/gazetteer/places.json');
  const gi = gz.names.findIndex((n, i) => n === TOWN && Math.abs(gz.lat[i] / 1e4 - 41.83) < 0.2);
  const town = [gz.lon[gi] / 1e4, gz.lat[gi] / 1e4];
  const z12 = ([lon, lat]) => {
    const r = (lat * Math.PI) / 180;
    return [Math.floor(((lon + 180) / 360) * 2 ** 12), Math.floor(((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * 2 ** 12)];
  };
  const shopAt = [town[0] + 0.001, town[1] + 0.001];
  const ei = gz.names.findIndex((n, i) => n === END && Math.abs(gz.lat[i] / 1e4 - 41.82) < 0.2);
  const end = [gz.lon[ei] / 1e4, gz.lat[ei] / 1e4];
  const endShopAt = [end[0] + 0.001, end[1] + 0.001];
  const [sx, sy] = z12(shopAt);
  const bounds = [-125, 24, -66.9, 49.4];
  const storesFile = 'stores-us-20261108.pmtiles';
  const feature = { type: 'Feature', geometry: { type: 'Point', coordinates: shopAt }, properties: { name: 'Hollow Oak Books', id: 's_0000000000000009', src: 'osm', what: 'books' } };
  const endFeature = { type: 'Feature', geometry: { type: 'Point', coordinates: endShopAt }, properties: { name: 'Benefit Street Books', id: 's_0000000000000008', src: 'osm', what: 'books' } };
  const [ex, ey] = z12(endShopAt);
  const tiles = ex === sx && ey === sy ? [{ z: 12, x: sx, y: sy, data: encodeTile([feature, endFeature], 12, sx, sy, () => ['stores']) }]
    : [{ z: 12, x: sx, y: sy, data: encodeTile([feature], 12, sx, sy, () => ['stores']) }, { z: 12, x: ex, y: ey, data: encodeTile([endFeature], 12, ex, ey, () => ['stores']) }];
  places.files[storesFile] = encodeArchive(tiles, bounds);
  // A places archive beside it, as the manifest must name one: a folly far from everything here.
  const placesFile = 'places-us-20261108.pmtiles';
  const [fx, fy] = z12(at(-240, 50));
  places.files[placesFile] = encodeArchive([{ z: 12, x: fx, y: fy, data: encodeTile([{ type: 'Feature', geometry: { type: 'Point', coordinates: at(-240, 50) }, properties: { name: 'Far Folly', class: 'folly', src: 'wd', id: 'p_0000000000900002' } }], 12, fx, fy, () => ['places']) }], bounds);
  const file = (f, bytes) => ({ file: f, version: '20261108', bytes, sha256: 'e2e', minzoom: 12, maxzoom: 12, bounds });
  places.manifest = JSON.stringify({ schema: 1, regions: [{ id: 'us', current: file(placesFile, places.files[placesFile].length), previous: [], stores: { current: file(storesFile, places.files[storesFile].length), previous: [] } }] });
  const { c, pg } = await freshPage('journey');
  // The map's own project() for the Towns view's dot press (JP20), and every tile the page asks for (JP6, JP9).
  await pg.addInitScript(() => { window.__perf = window.__perf || {}; });
  const tileReqs = [];
  pg.on('request', (r) => { if (/\.pbf(\?|$)/.test(r.url())) tileReqs.push(r.url()); });
  const here = at(-248, 0);
  // The road engine (RE1, RE8): the tiles at its zoom hold one main road from here through the town to the place, bent once so it
  // is not the straight line; every request for them is kept.
  // The road leaves here, meets a junction off the straight line, and turns there for the town; the road it leaves goes on (RE21).
  const k = Math.cos((here[1] * Math.PI) / 180);
  const d = [(town[0] - here[0]) * k, town[1] - here[1]];
  // The junction is 600 m from here, off to one side by 50 degrees, so the fixes of a short drive reach it.
  const len = Math.hypot(d[0], d[1]);
  const rot = [(d[0] * Math.cos(0.87) - d[1] * Math.sin(0.87)) / len, (d[0] * Math.sin(0.87) + d[1] * Math.cos(0.87)) / len];
  const mDeg = 600 / 111320;
  const bend = [here[0] + (rot[0] * mDeg) / k, here[1] + rot[1] * mDeg];
  /** Moves the mocked GPS from a to b as a drive does, a fix a second at 12 m/s: a jump is not a fix the trace keeps, and a ride is told only after 20 s of it (R1). */
  const go = async (a, b) => {
    const n = Math.max(1, Math.round(h.distanceM(a, b) / 12));
    for (let i = 1; i <= n; i++) {
      await c.setGeolocation({ longitude: a[0] + ((b[0] - a[0]) * i) / n, latitude: a[1] + ((b[1] - a[1]) * i) / n, accuracy: 6 });
      await pg.waitForTimeout(1000);
    }
    return b;
  };
  const on = [bend[0] + (bend[0] - here[0]) * 0.4, bend[1] + (bend[1] - here[1]) * 0.4];
  const roadOf = (coordinates) => ({ type: 'Feature', properties: { class: 'primary' }, geometry: { type: 'LineString', coordinates } });
  const mainRoads = [roadOf([here, bend, on]), roadOf([bend, town, end])];
  const along = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const roadAsked = [];
  await pg.route(/\/12\/\d+\/\d+\.pbf$/, (r) => {
    const m = /\/12\/(\d+)\/(\d+)\.pbf$/.exec(r.request().url());
    roadAsked.push(r.request().url());
    return r.fulfill({ contentType: 'application/x-protobuf', body: Buffer.from(encodeTile(mainRoads, 12, Number(m[1]), Number(m[2]))) });
  });
  await c.setGeolocation({ longitude: here[0], latitude: here[1], accuracy: 6 });
  await pg.goto(exploreUrl);
  const entry = pg.locator('[data-testid=outing-entry]');
  await entry.waitFor({ state: 'visible', timeout: 60000 }).catch(() => {});
  await entry.click();
  await pg.waitForSelector('[data-testid=outing-want-books]', { timeout: 30000 }).catch(() => {});
  const toward = async () => {
    await pg.click('[data-testid=outing-where]');
    await pg.waitForSelector('[data-testid=atlas-search-field]', { timeout: 15000 }).catch(() => {});
    await pg.locator('[data-testid=atlas-search-field]').pressSequentially(END, { delay: 15 }).catch(() => {});
    await pg.waitForSelector('[data-testid=atlas-search-result]', { timeout: 60000 }).catch(() => {});
    // The search lists the nearest first (North Providence): take the row that is Providence itself.
    await pg.locator('[data-testid=atlas-search-result]').filter({ hasText: /^\s*Providence/ }).first().click().catch(() => {});
    await pg.waitForSelector('[data-testid=outing-away]', { timeout: 15000 }).catch(() => {});
    // The chips settle a moment after the page opens (they follow "What I'm into"): set them until only Books is on.
    for (let round = 0; round < 4; round++) {
      let changed = false;
      for (const el of await pg.locator('[data-testid^=outing-want-]').all()) {
        const id = ((await el.getAttribute('data-testid')) ?? '').replace('outing-want-', '');
        if (((await el.getAttribute('aria-pressed')) === 'true') !== (id === 'books')) {
          await el.click();
          changed = true;
        }
      }
      await pg.waitForTimeout(500);
      if (!changed) break;
    }
    if (process.env.E2E_DEBUG) console.log('CHIPS', JSON.stringify(await pg.locator('[data-testid^=outing-want-]').evaluateAll((els) => els.map((e) => e.getAttribute('data-testid').slice(12) + '=' + e.getAttribute('aria-pressed')))), (await pg.locator('[data-testid=outing-sheet]').innerText().catch(() => '')).replace(/\s+/g, ' ').slice(-120));
    await pg.waitForFunction(() => !document.querySelector('[data-testid=outing-reading]') && !document.querySelector('[data-testid=outing-reading-towns]') && !!document.querySelector('[data-testid=outing-journey-0]'), null, { timeout: 180000 }).catch(() => {});
    await pg.waitForTimeout(500);
  };
  await pg.waitForTimeout(1500);
  check(roadAsked.length === 0, `RE8: opening Explore and the page reads no road (${roadAsked.length} tiles asked)`);
  await toward();
  // RE1, RE2, RE11a, RE17, RE18, RE30: the road is found after the journeys are offered; the page then says how the way is chosen
  // in place of the straight-line caveat, and distances are by road.
  await pg.waitForFunction(() => /keeps to the roads/.test(document.querySelector('[data-testid=outing-road]')?.textContent ?? ''), null, { timeout: 90000 }).catch(() => {});
  {
    const said = ((await pg.locator('[data-testid=outing-road]').innerText().catch(() => '')) ?? '').trim();
    check((await pg.locator('[data-testid=outing-road-note]').count()) === 0, 'road-engine audit 11: among the chips the page says one line about the road, not three');
    check(said === 'The way keeps to the roads through the towns.' && (await pg.locator('[data-testid=outing-straight]').count()) === 0, `RE1, RE11a, RE18: with the road found the page says once how the way is chosen, and no longer that distances are straight lines (${said})`);
    const linkPoints = Number(await pg.locator('[data-testid=outing-map]').getAttribute('data-link-points'));
    check(linkPoints > 3 && linkPoints <= 400, `RE1, RE16: the line handed to the map is the road, not the towns joined straight (${linkPoints} points)`);
    const awayNow = ((await pg.locator('[data-testid=outing-away]').innerText().catch(() => '')) ?? '').trim();
    check(/^\d+(\.\d)?[ \u00a0](km|mi) by road$/.test(awayNow), `RE2, RE13: the place's distance is said by road, with no time (${awayNow})`);
    const hosts = [...new Set(roadAsked.map((u) => new URL(u).host))];
    check(roadAsked.length > 0 && roadAsked.length <= 60 && hosts.length === 1 && hosts[0] === 'tiles.openfreemap.org', `RE7, RE8, RE30: the road is read from the map's own tiles alone, a bounded strip of them, once a place is picked (${roadAsked.length} tiles, ${hosts.join(' ')})`);
  }
  if (process.env.E2E_DEBUG) console.log('SHEET', (await pg.locator('[data-testid=outing-sheet]').innerText().catch(() => '')).replace(/\s+/g, ' ').slice(0, 500), JSON.stringify(places.asked.map((x) => x.name + ':' + (x.range ?? '')).slice(-12)));
  const card = ((await pg.locator('[data-testid=outing-journey-0]').innerText().catch(() => '')) ?? '').replace(/\s+/g, ' ').trim();
  check(/^Among the shops North Scituate and Providence\. Books\. \d+(\.\d)?[ \u00a0](km|mi) by road\.$/.test(card), `OJ20, OJ21: toward a place a drive away, the journey names the towns in order and what they hold, with no distance on foot for single stops and its distance by road last (RE17) (${card})`);
  await shot(pg, '01-toward');
  // ---- The Towns view (specs/journey-pick, the owner's drawing B, approved 2026-12-01) ----------------------------------------------
  {
    const txt = async (sel) => ((await pg.locator(sel).innerText().catch(() => '')) ?? '').replace(/[\uE000-\uF8FF]/g, '').replace(/\s+/g, ' ').trim();
    const count = (sel) => pg.locator(sel).count();
    const nb = (t) => t.replace(/ /g, ' ');
    await pg.waitForSelector('[data-testid=outing-towns-entry]', { timeout: 30000 }).catch(() => {});
    check((await count('[data-testid=outing-towns-entry]')) === 1 && (await txt('[data-testid=outing-towns-entry]')) === 'Towns on the way', `JP29: with a destination and a town besides it on the way, a row under the journeys opens the Towns view (${await count('[data-testid=outing-towns-entry]')} rows, "${await txt('[data-testid=outing-towns-entry]')}", ${(await txt('[data-testid=outing-sheet]')).slice(-80)})`);
    check((await count('[data-testid=outing-reach]')) === 0 && (await count('[data-testid=outing-width]')) === 0, 'JP31: with a destination the page has no reach and, apart from the entry row, no new control');
    check(Number(await pg.locator('[data-testid=outing-map]').getAttribute('data-town-dots')) === 0 && Number(await pg.locator('[data-testid=outing-map]').getAttribute('data-town-band')) === 0, 'JP41, JP19: with the view closed the map draws no town dots and no band');
    check(!/Your way/.test(await pg.locator('[data-testid=outing-journeys]').innerText().catch(() => '')) && (await count('[data-testid=outing-journey-0]')) === 1, 'JP37: Your way is never a card among the proposals, and the proposals are the same');
    await shot(pg, '10-page-entry');
    await shot320(pg, '10-page-entry');
    const reqsBefore = tileReqs.length;
    await pg.click('[data-testid=outing-towns-entry]');
    await pg.waitForSelector('[data-testid=outing-towns-title]', { timeout: 15000 }).catch(() => {});
    await pg.waitForTimeout(1500);
    check(tileReqs.length === reqsBefore, `JP6: the list is made from the towns alone: opening the view reads no town's map (${tileReqs.length - reqsBefore} tiles asked)`);
    const rowTexts = await pg.locator('[data-testid^=outing-town-open-]').evaluateAll((els) => els.map((e) => (e.innerText ?? '').split('\n').map((x) => x.replace(/[\uE000-\uF8FF]/g, '').trim()).filter(Boolean)));
    const names = rowTexts.map((r) => r[0]);
    check(rowTexts.length >= 3 && names[names.length - 1] === END && names[0] !== END, `JP1, JP3, JP7: every town on the way is a row, the line's order, the destination's town last (${rowTexts.length} rows, ending ${names[names.length - 1]})`);
    check(rowTexts.every((r) => r.length === 2 && /^\d+(\.\d)?[  ](km|mi|m) away$/.test(r[1])), `JP4: a closed row is a name and a straight-line distance, nothing else (${nb(rowTexts[0]?.join(' / ') ?? '')})`);
    const whole = nb(await pg.locator('[data-testid=outing-town-rows]').innerText());
    check(!/New to you|visited|done|remaining|seen|passed/i.test(whole) && !/\d+ (towns|more)|of \d+/i.test(await pg.locator('[data-testid=outing-towns]').innerText()), 'JP35, JP11, JP24: no closed row says "New to you." or marks a town, and nothing counts the towns');
    check((await count('[data-testid^=outing-take-]')) === 0 && (await count('[data-testid=outing-undo]')) === 0 && (await pg.locator('[data-testid=outing-town-0] [role=button]').count()) === 1, 'JP4, JP12, JP36: a closed row has no control but the row itself; no take control and no Undo');
    const widths = await pg.locator('[data-testid^=outing-width-]').evaluateAll((els) => els.map((e) => ({ t: (e.textContent ?? '').replace(/ /g, ' ').trim(), on: e.getAttribute('aria-checked') })));
    check(widths.length === 3 && widths.every((w) => /^\d+ (km|mi)$/.test(w.t)) && widths[0].on === 'true' && (await count('[data-testid=outing-reach]')) === 0, `JP5, JP31: "How wide to look" is three steps named by distance, the first today's rule and chosen; no reach (${widths.map((w) => w.t).join(', ')})`);
    check(Number(await pg.locator('[data-testid=outing-map]').getAttribute('data-town-dots')) === rowTexts.length - 1 && Number(await pg.locator('[data-testid=outing-map]').getAttribute('data-town-band')) === 1, 'JP19, JP41, JP46: while the view is open the map draws one dot for each town but the destination, whose mark is its own, and the band');
    check(/^Open a town to take it along\.$/.test(await txt('[data-testid=outing-towns-hint]')) && (await count('[data-testid=outing-start]')) === 0 && (await count('[data-testid=outing-yours-summary]')) === 0, 'JP13: with none taken the footer says how to take a town and offers no Start');
    await shot(pg, '11-towns-closed');
    await shot320(pg, '11-towns-closed');
    // A town the way holds a shop in: open it; its read was made for the journeys, so it is said at once.
    const ns = names.indexOf(TOWN);
    const other = names.findIndex((n, i) => i !== ns && n !== END);
    check(ns >= 0, `JP1: the town the journey passes (${TOWN}) is one of the rows`);
    await pg.click(`[data-testid=outing-town-open-${ns}]`);
    await pg.waitForSelector(`[data-testid=outing-take-${ns}]`, { timeout: 15000 }).catch(() => {});
    await pg.waitForTimeout(800);
    {
      // The e2e's world holds places of other kinds too: the row says every chip the read shows, found or not, in the chips' own words (D10).
      const said = await txt(`[data-testid=outing-town-said-${ns}]`);
      check(/^[A-Z][a-z]+(, [a-z]+)*( and [a-z]+)? here\.$/.test(said) && /\bbooks\b/i.test(said) && !(await pg.locator('[data-testid=outing-towns]').innerText()).includes('Hollow Oak'), `JP8, JP10: an opened row says what the town holds in the chips' words, naming no place (${said})`);
    }
    check((await txt(`[data-testid=outing-take-${ns}]`)) === 'Take this town along' && (await pg.locator(`[data-testid=outing-take-${ns}]`).getAttribute('aria-label')) === `Take this town along: ${TOWN}`, 'JP12, JP36: the one control is in the opened row, its label is inside its spoken name with the town');
    check(!/New to you/.test(await txt(`[data-testid=outing-town-${ns}]`)), 'JP35: "New to you." is said only where there are recorded outings to read it from');
    await shot(pg, '12-towns-opened');
    await shot320(pg, '12-towns-opened');
    // Another town's row: its read settles (the journeys asked for most of the towns on this short way).
    await pg.click(`[data-testid=outing-town-open-${other}]`);
    await pg.waitForSelector(`[data-testid=outing-take-${other}]`, { timeout: 15000 }).catch(() => {});
    await pg.waitForFunction((i) => !document.querySelector(`[data-testid=outing-town-looking-${i}]`), other, { timeout: 60000 }).catch(() => {});
    check(!/\bbooks\b/i.test(await txt(`[data-testid=outing-town-said-${other}]`)) && (await count(`[data-testid=outing-town-nostop-${other}]`)) === 0, 'JP8, JP40: a town with no bookshop does not say it has one, and no stop is said missing before it is taken');
    // Take both: Your way is the footer, never a card; the line passes through each; the town with nothing is not a stop.
    await pg.click(`[data-testid=outing-take-${ns}]`);
    await pg.waitForTimeout(600);
    check((await txt(`[data-testid=outing-take-${ns}]`)) === 'Leave this town out' && (await pg.locator(`[data-testid=outing-take-${ns}]`).getAttribute('aria-label')) === `Leave this town out: ${TOWN}` && (await txt(`[data-testid=outing-town-through-${ns}]`)) === 'Your way goes through here.', 'JP12, JP36: taken, the label follows the action and the row says in words that Your way goes through it');
    await pg.click(`[data-testid=outing-take-${other}]`);
    await pg.waitForSelector(`[data-testid=outing-town-nostop-${other}]`, { timeout: 20000 }).catch(() => {});
    await pg.waitForTimeout(600);
    check((await txt(`[data-testid=outing-town-nostop-${other}]`)) === 'No stop is planned here.' && (await txt(`[data-testid=outing-town-through-${other}]`)) === 'Your way goes through here.', 'JP14, JP40: a taken town with nothing is gone through and says no stop is planned, after a whole read with a chip on');
    const summary = nb(await txt('[data-testid=outing-yours-summary]'));
    check(new RegExp(`^${TOWN} and ${END}\\. Books\\.`).test(summary) && !summary.includes(names[other]) && (await count('[data-testid=outing-start]')) === 1 && !/\b(minutes?|ETA|fastest)\b/.test(summary), `JP13, JP14, JP24: Your way's summary names the towns that are stops, in order, and Start is offered (${summary})`);
    check((await count('[data-testid=outing-start]')) === 1 && (await count('[data-testid=outing-later]')) === 0 && (await count('[data-testid=outing-later-line]')) === 0, 'OF1: the Towns view\'s footer holds Start alone, with no "When I get there"');
    const link = Number(await pg.locator('[data-testid=outing-map]').getAttribute('data-link-points'));
    check(link >= 4, `JP19, JP23: the faint line passes through every taken town, the one with nothing too (${link} points)`);
    check(Number(await pg.locator('[data-testid=outing-map]').getAttribute('data-town-dots')) === rowTexts.length - 1, 'JP41: taking a town adds no mark: the dots are the same plain ones');
    check(!(await pg.locator('[data-testid=outing-towns]').innerText()).includes('Hollow Oak') && !/Your way/.test(await pg.locator('[data-testid=outing-yours-summary]').innerText()), 'JP10, JP37: no place is named, and Your way is not given a name beside the proposals');
    await shot(pg, '14-towns-taken');
    await shot320(pg, '14-towns-taken');
    // JP13, OJ21 (ux 8): Your way's summary ends with its distance by road where the road is whole. A taken town off the road network
    // makes it not whole (RE13) and no distance is said; with only the town on the road taken it is said.
    {
      await pg.click(`[data-testid=outing-take-${other}]`);
      await pg.waitForFunction(() => /by road/.test(document.querySelector('[data-testid=outing-yours-summary]')?.textContent ?? ''), null, { timeout: 60000 }).catch(() => {});
      const withRoad = nb(await txt('[data-testid=outing-yours-summary]'));
      check(/\d+(\.\d)?[  ](km|mi) by road\.$/.test(withRoad), `JP13, OJ21, RE17: with the taken town on the road, Your way's summary ends with its distance by road (${withRoad})`);
      await shot(pg, '14b-towns-taken-by-road');
      await pg.click(`[data-testid=outing-take-${other}]`);
      await pg.waitForSelector(`[data-testid=outing-town-nostop-${other}]`, { timeout: 20000 }).catch(() => {});
    }
    // The picks are the page's memory: Back keeps them; a new width starts the look again.
    await pg.click('[data-testid=outing-towns-back]');
    await pg.waitForSelector('[data-testid=outing-towns-entry]', { timeout: 15000 }).catch(() => {});
    check(!(await pg.locator('[data-testid=outing-sheet]').innerText()).includes('Your way') && Number(await pg.locator('[data-testid=outing-map]').getAttribute('data-town-dots')) === 0, 'JP37, JP41: Back closes the view: no Your way among the journeys, and the map is as it was');
    await pg.click('[data-testid=outing-towns-entry]');
    await pg.waitForSelector('[data-testid=outing-yours-summary]', { timeout: 15000 }).catch(() => {});
    check((await count('[data-testid=outing-yours-summary]')) === 1 && (await txt(`[data-testid=outing-take-${ns}]`)) === 'Leave this town out', 'JP29, JP18: coming Back and in again keeps the taken towns and the opened rows');
    await pg.click('[data-testid=outing-width-1]');
    await pg.waitForTimeout(800);
    check((await count('[data-testid=outing-yours-summary]')) === 0 && /^Open a town to take it along\.$/.test(await txt('[data-testid=outing-towns-hint]')), 'JP5, JP18: a new width starts the look again: the taken towns go');
    const wider = await pg.locator('[data-testid^=outing-town-open-]').count();
    check(wider >= rowTexts.length, `JP5: a wider band lists the same towns and more, never fewer (${rowTexts.length} then ${wider})`);
    await pg.click('[data-testid=outing-width-0]');
    await pg.waitForTimeout(500);
    // A press on a dot on the map opens its row, and takes nothing along (JP20).
    {
      const at0 = (await pg.locator('[data-testid=outing-map]').getAttribute('data-town-at')) ?? '';
      const [lng0, lat0] = at0.split(',').map(Number);
      const xy = await pg.evaluate(([a, b]) => (window.__project ? window.__project([a, b]) : null), [lng0, lat0]);
      if (xy) {
        await pg.mouse.click(xy[0], xy[1]);
        await pg.waitForTimeout(900);
        await shot(pg, '16-dot-press');
        check((await count('[data-testid=outing-take-0]')) === 1 && (await pg.locator('[data-testid=outing-town-open-0]').getAttribute('aria-expanded')) === 'true' && (await count('[data-testid=outing-yours-summary]')) === 0, `JP20: a press on a town's dot on the map opens its row and takes nothing along (at ${at0} -> ${JSON.stringify(xy)}, expanded ${await pg.locator('[data-testid=outing-town-open-0]').getAttribute('aria-expanded')})`);
      } else check(false, 'JP20: the map\'s project() is there for the press');
    }
    // JP9: a town no journey asked for is read when its row is opened, and the row says "Looking." meanwhile: with the widest band there are
    // towns beyond the few the journeys read; open them in turn until one is being read.
    await pg.click('[data-testid=outing-width-2]');
    await pg.waitForTimeout(1200);
    {
      const total = await pg.locator('[data-testid^=outing-town-open-]').count();
      let looked = false;
      let asked = 0;
      for (let i = 0; i < total && !looked; i++) {
        const before = tileReqs.length;
        await pg.click(`[data-testid=outing-town-open-${i}]`);
        looked = await pg.waitForSelector(`[data-testid=outing-town-looking-${i}]`, { timeout: 1500 }).then(() => true, () => false);
        if (looked) {
          await shot(pg, '13-towns-looking');
          await pg.waitForFunction((k) => !document.querySelector(`[data-testid=outing-town-looking-${k}]`), i, { timeout: 60000 }).catch(() => {});
          asked = tileReqs.length - before;
        } else await pg.click(`[data-testid=outing-town-open-${i}]`);
      }
      check(looked, `JP9: a town no journey asked for is read when its row is opened, and the row says "Looking." meanwhile (${asked} tiles)`);
    }
    await pg.click('[data-testid=outing-width-0]');
    await pg.waitForTimeout(500);
    await pg.click('[data-testid=outing-towns-back]');
    await pg.waitForSelector('[data-testid=outing-towns-entry]', { timeout: 15000 }).catch(() => {});
    await shot(pg, '15-towns-closed-again');
    await shot320(pg, '15-towns-closed-again');
  }
  // ---- After the three reviews (specs/journey-pick JP42-JP55): written before the fixes, so each `check.todo` shows `not ok` on the old build ----
  {
    const txt = async (sel) => ((await pg.locator(sel).innerText().catch(() => '')) ?? '').replace(/[-]/g, '').replace(/\s+/g, ' ').trim();
    const count = (sel) => pg.locator(sel).count();
    const box = (sel) => pg.locator(sel).first().boundingBox().catch(() => null);
    const vp = pg.viewportSize() ?? { width: 390, height: 844 };
    // JP47 (ux 1): the entry row is in sight at first look, directly above the journey card, one line.
    {
      const e = await box('[data-testid=outing-towns-entry]');
      const j = await box('[data-testid=outing-journeys]');
      const inView = !!e && e.y >= 0 && e.y + e.height <= vp.height && e.x >= 0 && e.x + e.width <= vp.width;
      check(inView && !!j && e.y >= j.y + j.height - 2 && e.y - (j.y + j.height) <= 40 && e.height <= 56, `JP47, journey-pick ui 1: at ${vp.width} x ${vp.height} the entry row is in view at first look, directly under the journey card, one line (${JSON.stringify(e)} / ${JSON.stringify(j)})`);
    }
    {
      // The page at 320 x 720, scrolled to its end: the entry row is under the chips there (the drawing's own placement), below the first look.
      await pg.setViewportSize({ width: 320, height: 720 });
      await pg.waitForTimeout(700);
      await shot(pg, '30-page-entry-first-look-320');
      await pg.evaluate(() => { for (const e of document.querySelectorAll('[data-testid=outing-sheet] *')) if (e.scrollHeight > e.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(e).overflowY)) e.scrollTop = e.scrollHeight; });
      await pg.waitForTimeout(400);
      await shot(pg, '30-page-entry-scrolled-320');
      await pg.setViewportSize(vp);
      await pg.waitForTimeout(500);
    }
    await pg.click('[data-testid=outing-towns-entry]');
    await pg.waitForSelector('[data-testid=outing-towns-title]', { timeout: 15000 }).catch(() => {});
    await pg.waitForTimeout(1200);
    const rows = await pg.locator('[data-testid^=outing-town-open-]').count();
    const dots = Number(await pg.locator('[data-testid=outing-map]').getAttribute('data-town-dots'));
    const links = () => pg.locator('[data-testid=outing-map]').getAttribute('data-link-points').then(Number);
    // JP45 (steward S3), JP46 (ux 5/6): no line with none taken; the destination is not a town dot.
    check((await links()) === 0, `JP45, journey-pick audit 19: with none taken the Towns view draws no line (${await links()} points)`);
    check(dots >= 1 && dots <= rows - 1, `JP46, journey-pick ui 6: the destination is not a town dot (${dots} dots for ${rows} rows)`);
    await shot(pg, '32-towns-none-taken');
    await shot320(pg, '32-towns-none-taken');
    // JP55 (ux 15) and JP52 (ux 13): the sheet holds its height when a row opens; the controls are 48 high.
    const names = await pg.locator('[data-testid^=outing-town-open-]').evaluateAll((els) => els.map((e) => (e.innerText ?? '').split('\n').map((x) => x.replace(/[-]/g, '').trim()).filter(Boolean)[0]));
    const ns = names.indexOf(TOWN);
    const sheetBefore = await box('[data-testid=outing-sheet]');
    await pg.click(`[data-testid=outing-town-open-${ns}]`);
    await pg.waitForSelector(`[data-testid=outing-take-${ns}]`, { timeout: 15000 }).catch(() => {});
    await pg.waitForTimeout(800);
    const sheetAfter = await box('[data-testid=outing-sheet]');
    check(!!sheetBefore && !!sheetAfter && Math.abs(sheetBefore.height - sheetAfter.height) < 1, `JP55, journey-pick ui 15: opening a row does not change the sheet's height, so the map is not framed again (${sheetBefore?.height} then ${sheetAfter?.height})`);
    {
      const take = await box(`[data-testid=outing-take-${ns}]`);
      const wid = await box('[data-testid=outing-width-0]');
      const back = await box('[data-testid=outing-towns-back]');
      check(!!take && !!wid && !!back && take.height >= 48 && wid.height >= 48 && back.height >= 48, `JP52, journey-pick ui 13: the take control, a width step and Back are 48 high (${take?.height}, ${wid?.height}, ${back?.height})`);
    }
    // JP42 (steward S1): with only Books on, the opened row names that and no other kind.
    {
      const said = await txt(`[data-testid=outing-town-said-${ns}]`);
      check(said === 'Books here.', `JP42, journey-pick audit 1: with only Books on, an opened row names only what is on (${said})`);
    }
    await shot(pg, '31-opened-chips-on-only');
    await shot320(pg, '31-opened-chips-on-only');
    // JP45: taking a town: the line passes through it. JP53: opening another row re-renders no other row.
    await pg.click(`[data-testid=outing-take-${ns}]`);
    await pg.waitForTimeout(700);
    check((await links()) >= 3, `JP45: once a town is taken the line passes through it (${await links()} points)`);
    await shot(pg, '33-towns-one-taken');
    await shot320(pg, '33-towns-one-taken');
    {
      const other = names.findIndex((n, i) => i !== ns && n !== END);
      const before = await pg.evaluate(() => window.__perf['render:town-row'] ?? -1);
      await pg.click(`[data-testid=outing-town-open-${other}]`);
      await pg.waitForTimeout(600);
      const after = await pg.evaluate(() => window.__perf['render:town-row'] ?? -1);
      check(before >= 0 && after - before <= 2, `JP53, journey-pick audit 5: opening a row re-renders no other row (${after - before} row renders; ${rows} rows)`);
      await pg.click(`[data-testid=outing-town-open-${other}]`);
      // The destination's own row: where it ends, and no control (the destination is always in).
      const last = rows - 1;
      await pg.click(`[data-testid=outing-town-open-${last}]`);
      await pg.waitForSelector(`[data-testid=outing-town-ends-${last}]`, { timeout: 20000 }).catch(() => {});
      check((await txt(`[data-testid=outing-town-ends-${last}]`)) === 'Where it ends.' && (await count(`[data-testid=outing-take-${last}]`)) === 0, 'JP12, JP7: the destination\'s row says where it ends and has no control');
      await pg.locator(`[data-testid=outing-town-${last}]`).scrollIntoViewIfNeeded().catch(() => {});
      await pg.waitForTimeout(500);
      await shot(pg, '36-destination-opened');
      await shot320(pg, '36-destination-opened');
      await pg.click(`[data-testid=outing-town-open-${last}]`);
    }
    // JP44 (auditor 4): a taken town still being read: Start is not offered and the footer does not say "Open a town".
    await pg.click('[data-testid=outing-width-2]');
    await pg.waitForTimeout(1200);
    {
      // Slow tiles, so the read of an unread town is still going when it is taken (a read of tiles seen a moment ago returns at once).
      // A town already read is taken first, so Your way could be planned over it and the destination while the next taken town is unread.
      const names2 = await pg.locator('[data-testid^=outing-town-open-]').evaluateAll((els) => els.map((e) => (e.innerText ?? '').split('\n').map((x) => x.replace(/[\uE000-\uF8FF]/g, '').trim()).filter(Boolean)[0]));
      const ns2 = names2.indexOf(TOWN);
      await pg.click(`[data-testid=outing-town-open-${ns2}]`);
      await pg.waitForSelector(`[data-testid=outing-take-${ns2}]`, { timeout: 30000 }).catch(() => {});
      await pg.waitForFunction((k) => !document.querySelector(`[data-testid=outing-town-looking-${k}]`), ns2, { timeout: 30000 }).catch(() => {});
      await pg.click(`[data-testid=outing-take-${ns2}]`);
      h.tiles.delayMs = 4000;
      const total = await pg.locator('[data-testid^=outing-town-open-]').count();
      let unread = -1;
      for (let i = total - 1; i >= 0 && unread < 0; i--) {
        if (i === ns2) continue;
        await pg.click(`[data-testid=outing-town-open-${i}]`);
        if (await pg.waitForSelector(`[data-testid=outing-town-looking-${i}]`, { timeout: 1200 }).then(() => true, () => false)) unread = i;
        else await pg.click(`[data-testid=outing-town-open-${i}]`);
      }
      if (unread >= 0) {
        await shot(pg, '37-row-looking');
        await shot320(pg, '37-row-looking');
      }
      if (unread >= 0) {
        await pg.click(`[data-testid=outing-take-${unread}]`);
        await pg.waitForTimeout(150);
        const foot = await txt('[data-testid=outing-towns-footer]');
        await shot(pg, '34-taken-still-looking');
        await shot320(pg, '34-taken-still-looking');
        check((await count('[data-testid=outing-start]')) === 0 && !/Open a town to take it along|Little of that/.test(foot), `JP44, journey-pick audit 4: a taken town not yet read: no Start, and the footer does not say "Open a town to take it along." (${foot})`);
        h.tiles.delayMs = 0;
        await pg.waitForFunction((k) => !document.querySelector(`[data-testid=outing-town-looking-${k}]`), unread, { timeout: 60000 }).catch(() => {});
        await pg.waitForTimeout(500);
        check((await count('[data-testid=outing-yours-looking]')) === 0 && (await count('[data-testid=outing-start]')) === 1, `JP44: when the read lands the footer is Start again, never "Looking." for good (${await txt('[data-testid=outing-towns-footer]')})`);
      } else check(false, 'JP44: a town was found whose read could be watched');
      h.tiles.delayMs = 0;
    }
    // JP48 (auditor 1, 7): a failed read leaves "Looking." with Try again, and Try again asks that town alone.
    {
      await pg.click('[data-testid=outing-width-0]');
      await pg.waitForTimeout(500);
      await pg.click('[data-testid=outing-width-2]');
      await pg.waitForTimeout(1000);
      // The tiles that are refused here log a failed load: they are this check's doing, not a console error of the page.
      const errs0 = h.errors.length;
      let aborted = true;
      await pg.route(/\.pbf(\?|$)/, (r) => (aborted ? r.abort('failed') : r.fallback()));
      const total = await pg.locator('[data-testid^=outing-town-open-]').count();
      let failedAt = -1;
      for (let i = total - 1; i >= 0 && failedAt < 0; i--) {
        const open = (await pg.locator(`[data-testid=outing-town-open-${i}]`).getAttribute('aria-expanded')) === 'true';
        if (!open) await pg.click(`[data-testid=outing-town-open-${i}]`);
        if (await pg.waitForSelector(`[data-testid=outing-town-failed-${i}]`, { timeout: 2500 }).then(() => true, () => false)) failedAt = i;
        else if (!open) await pg.click(`[data-testid=outing-town-open-${i}]`);
      }
      aborted = false;
      const reqs0 = tileReqs.length;
      if (failedAt >= 0) {
        await shot(pg, '35-read-failed');
        await shot320(pg, '35-read-failed');
        await pg.click(`[data-testid=outing-town-retry-${failedAt}]`);
        await pg.waitForFunction((k) => !document.querySelector(`[data-testid=outing-town-looking-${k}]`) && !document.querySelector(`[data-testid=outing-town-failed-${k}]`), failedAt, { timeout: 30000 }).catch(() => {});
        check((await count(`[data-testid=outing-town-looking-${failedAt}]`)) === 0 && (await count(`[data-testid=outing-town-failed-${failedAt}]`)) === 0 && (await count(`[data-testid=outing-take-${failedAt}]`)) === 1, `JP48, journey-pick audit 1: Try again on a failed row leaves "Looking." with the row read (${tileReqs.length - reqs0} tiles asked)`);
      } else check(false, 'JP48, journey-pick audit 1: a row whose read failed was found (tiles aborted)');
      await pg.unroute(/\.pbf(\?|$)/);
      for (let k = h.errors.length - 1; k >= errs0; k--) if (/Failed to load resource/.test(h.errors[k])) h.errors.splice(k, 1);
    }
    // JP54 (auditor 10): a press on the same dot again brings its row into view again.
    {
      await pg.click('[data-testid=outing-width-0]');
      await pg.waitForTimeout(700);
      const at0 = (await pg.locator('[data-testid=outing-map]').getAttribute('data-town-at')) ?? '';
      const [lng0, lat0] = at0.split(',').map(Number);
      const xy = await pg.evaluate(([a, b]) => (window.__project ? window.__project([a, b]) : null), [lng0, lat0]);
      if (xy) {
        await pg.mouse.click(xy[0], xy[1]);
        await pg.waitForTimeout(700);
        await pg.locator('[data-testid=outing-towns]').evaluate((e) => e.scrollTo(0, e.scrollHeight));
        await pg.waitForTimeout(300);
        await pg.mouse.click(xy[0], xy[1]);
        await pg.waitForTimeout(900);
        const sc = await box('[data-testid=outing-towns]');
        const r0 = await box('[data-testid=outing-town-open-0]');
        check(!!sc && !!r0 && r0.y >= sc.y - 1 && r0.y + r0.height <= sc.y + sc.height + 1, `JP54, journey-pick audit 10: pressing the same dot again scrolls its row into view again (${JSON.stringify(r0)} in ${JSON.stringify(sc)})`);
      } else check(false, 'JP54: the map\'s project() is there for the press');
    }
    await pg.click('[data-testid=outing-width-0]');
    await pg.waitForTimeout(400);
    await pg.click('[data-testid=outing-towns-back]');
    await pg.waitForSelector('[data-testid=outing-towns-entry]', { timeout: 15000 }).catch(() => {});
  }
  // ---- After the re-check (specs/journey-pick JP44, JP45, JP48, JP56, JP57): written before the fixes, so each `check.todo` shows `not ok` on the build before ----
  {
    const txt = async (sel) => ((await pg.locator(sel).innerText().catch(() => '')) ?? '').replace(/[-]/g, '').replace(/\s+/g, ' ').trim();
    const count = (sel) => pg.locator(sel).count();
    const box = (sel) => pg.locator(sel).first().boundingBox().catch(() => null);
    const vp = pg.viewportSize() ?? { width: 390, height: 844 };
    const links = () => pg.locator('[data-testid=outing-map]').getAttribute('data-link-points').then(Number);
    const rowNames = () => pg.locator('[data-testid^=outing-town-open-]').evaluateAll((els) => els.map((e) => (e.innerText ?? '').split('\n').map((x) => x.replace(/[-]/g, '').trim()).filter(Boolean)[0]));
    await pg.click('[data-testid=outing-towns-entry]');
    await pg.waitForSelector('[data-testid=outing-towns-title]', { timeout: 15000 }).catch(() => {});
    await pg.waitForTimeout(1200);
    // A wider band, so the list is long enough to scroll.
    await pg.click('[data-testid=outing-width-2]');
    await pg.waitForTimeout(1200);
    const names = await rowNames();
    const ns = names.indexOf(TOWN);
    const other = names.findIndex((n, i) => i > Math.min(names.length - 3, 5) && i !== ns && n !== END);
    // JP56 (ux U1): at 320 with a town taken (the tallest footer) an opened row near the foot of the list comes into view whole, its control above the footer.
    await pg.click(`[data-testid=outing-town-open-${ns}]`);
    await pg.waitForSelector(`[data-testid=outing-take-${ns}]`, { timeout: 15000 }).catch(() => {});
    await pg.click(`[data-testid=outing-take-${ns}]`);
    await pg.waitForTimeout(500);
    await pg.setViewportSize({ width: 320, height: 720 });
    await pg.waitForTimeout(700);
    // The row's line is brought to the foot of the list window, where its body would open under the footer.
    await pg.evaluate((i) => {
      const c = document.querySelector('[data-testid=outing-towns]');
      const r = document.querySelector(`[data-testid=outing-town-open-${i}]`);
      const cb = c.getBoundingClientRect();
      const rb = r.getBoundingClientRect();
      c.scrollTop += rb.top - (cb.bottom - 70);
    }, other);
    await pg.waitForTimeout(300);
    await pg.click(`[data-testid=outing-town-open-${other}]`);
    await pg.waitForSelector(`[data-testid=outing-take-${other}]`, { timeout: 30000 }).catch(() => {});
    await pg.waitForTimeout(1000);
    {
      const t = await box(`[data-testid=outing-take-${other}]`);
      const f = await box('[data-testid=outing-towns-footer]');
      const l = await box('[data-testid=outing-towns]');
      check(!!t && !!f && !!l && t.y >= l.y - 1 && t.y + t.height <= f.y + 1, `JP56, journey-pick ui 23: at 320 x 720 with a town taken, an opened row's control is inside the list window, above the footer (${JSON.stringify(t)} / footer ${JSON.stringify(f)})`);
      await shot(pg, '40-opened-row-above-footer-320');
    }
    await pg.click(`[data-testid=outing-town-open-${other}]`);
    await pg.setViewportSize(vp);
    await pg.waitForTimeout(500);
    // JP45: leaving the last taken town out takes the line away at once.
    await pg.click(`[data-testid=outing-take-${ns}]`);
    await pg.waitForTimeout(600);
    check((await links()) === 0, `JP45: leaving the last taken town out takes the line away at once (${await links()} points)`);
    // JP44 (steward S1): with a town taken and no chip on, the footer says a chip is needed, offers no Start, and says it at 320 too.
    await pg.click(`[data-testid=outing-take-${ns}]`);
    await pg.waitForTimeout(400);
    await pg.click('[data-testid=outing-towns-back]');
    await pg.waitForSelector('[data-testid=outing-towns-entry]', { timeout: 15000 }).catch(() => {});
    await pg.click('[data-testid=outing-want-books]');
    await pg.waitForTimeout(500);
    await pg.click('[data-testid=outing-towns-entry]');
    await pg.waitForSelector('[data-testid=outing-towns-title]', { timeout: 15000 }).catch(() => {});
    await pg.waitForTimeout(800);
    {
      const foot = await txt('[data-testid=outing-towns-footer]');
      check(foot === 'Switch on a chip.' && (await count('[data-testid=outing-start]')) === 0, `JP44, journey-pick audit 21: with a town taken and no chip on the footer says a chip is needed and offers no Start (${foot})`);
      await shot(pg, '42-taken-no-chip');
      await pg.setViewportSize({ width: 320, height: 720 });
      await pg.waitForTimeout(700);
      const foot320 = await txt('[data-testid=outing-towns-footer]');
      check(foot320 === 'Switch on a chip.', `JP44: and says the same at 320 px (${foot320})`);
      await shot(pg, '42-taken-no-chip-320');
      await pg.setViewportSize(vp);
      await pg.waitForTimeout(400);
    }
    await pg.click('[data-testid=outing-towns-back]');
    await pg.waitForSelector('[data-testid=outing-towns-entry]', { timeout: 15000 }).catch(() => {});
    await pg.click('[data-testid=outing-want-books]');
    await pg.waitForTimeout(800);
    // JP57 (ux U2) and JP48 (auditor 5, 15): a failed read leads with Try again and offers no "take"; a taken town that failed makes the footer
    // say so with its own Try again, which asks that town and not another row's.
    {
      await pg.click('[data-testid=outing-towns-entry]');
      await pg.waitForSelector('[data-testid=outing-width-2]', { timeout: 15000 }).catch(() => {});
      await pg.click('[data-testid=outing-width-2]');
      await pg.waitForTimeout(1200);
      const errs0 = h.errors.length;
      let mode = 'fail';
      await pg.route(/\.pbf(\?|$)/, async (r) => {
        if (mode === 'fail') {
          await new Promise((res) => setTimeout(res, 1500));
          return r.abort('failed');
        }
        return r.fallback();
      });
      const total = await pg.locator('[data-testid^=outing-town-open-]').count();
      // Two rows whose reads fail: the first is left alone, the second is taken while it is being read.
      const failed = [];
      for (let i = 0; i < total && failed.length < 2; i++) {
        if ((await pg.locator(`[data-testid=outing-town-open-${i}]`).getAttribute('aria-expanded')) === 'true') continue;
        await pg.click(`[data-testid=outing-town-open-${i}]`);
        const looking = await pg.waitForSelector(`[data-testid=outing-town-looking-${i}]`, { timeout: 1500 }).then(() => true, () => false);
        if (!looking) {
          await pg.click(`[data-testid=outing-town-open-${i}]`);
          continue;
        }
        if (failed.length === 1) {
          await pg.click(`[data-testid=outing-take-${i}]`);
          await pg.waitForSelector('[data-testid=outing-yours-failed]', { timeout: 20000 }).catch(() => {});
        } else await pg.waitForSelector(`[data-testid=outing-town-failed-${i}]`, { timeout: 20000 }).catch(() => {});
        failed.push(i);
      }
      if (failed.length === 2) {
        const [free, taken] = failed;
        check((await count(`[data-testid=outing-town-failed-${free}]`)) === 1 && (await count(`[data-testid=outing-town-retry-${free}]`)) === 1 && (await count(`[data-testid=outing-take-${free}]`)) === 0, `JP57, journey-pick ui 22: a row whose read failed says so and leads with Try again; no "Take this town along" beside it`);
        const foot = await txt('[data-testid=outing-towns-footer]');
        check(foot.startsWith("Couldn't read the map there.") && (await count('[data-testid=outing-yours-retry]')) === 1 && (await count('[data-testid=outing-start]')) === 0, `JP57, journey-pick ui 22: a taken town whose read failed makes the footer say so, with its own Try again (${foot})`);
        await shot(pg, '41-taken-read-failed');
        await shot320(pg, '41-taken-read-failed');
        mode = 'ok';
        await pg.click('[data-testid=outing-yours-retry]');
        await pg.waitForSelector('[data-testid=outing-start]', { timeout: 60000 }).catch(() => {});
        check((await count('[data-testid=outing-start]')) === 1 && (await count(`[data-testid=outing-town-failed-${free}]`)) === 1, `JP48, journey-pick audit 15: the footer's Try again asks the taken town and no other row: the other failed row is still failed`);
      } else check(false, `JP57: two rows whose reads fail were found (${failed.length})`);
      mode = 'ok';
      await pg.unroute(/\.pbf(\?|$)/);
      for (let k = h.errors.length - 1; k >= errs0; k--) if (/Failed to load resource/.test(h.errors[k])) h.errors.splice(k, 1);
    }
    await pg.click('[data-testid=outing-width-0]');
    await pg.waitForTimeout(400);
    await pg.click('[data-testid=outing-towns-back]');
    await pg.waitForSelector('[data-testid=outing-towns-entry]', { timeout: 15000 }).catch(() => {});
  }
  await pg.click('[data-testid=outing-see]');
  await pg.waitForSelector('[data-testid=outing-chapter-0]', { timeout: 15000 }).catch(() => {});
  {
    const noteSaid = ((await pg.locator('[data-testid=outing-road-note]').innerText().catch(() => '')) ?? '').trim();
    check(noteSaid === 'The map holds no turn restrictions and no closures. Your maps app chooses its own road, which may not be this one.', `RE19, RE26, road-engine audit 11: with the journey's towns, at rest, the page says what the map cannot know and that the maps app takes its own road (${noteSaid})`);
  }
  const line = ((await pg.locator('[data-testid=outing-chapter-line-0]').innerText().catch(() => '')) ?? '').trim();
  check((await pg.locator('[data-testid=outing-chapter-name-0]').innerText().catch(() => '')).trim() === TOWN && line === 'Books here. One stop.', `OJ5, OJ24, outing-journey audit 49: the town's chapter says what it holds and that it is one stop, and nothing of being new with no recorded outing to read that from (${line})`);
  check((await pg.locator('[data-testid=outing-maps-0]').count()) === 1 && (await pg.locator('[data-testid=outing-leave-0]').count()) === 1 && (await pg.locator('[data-testid=outing-leave-1]').count()) === 0, 'OJ26, OJ29: each town has Open in Maps; a town on the way can be left out, the destination\'s cannot');
  check((await pg.locator('[data-testid=outing-chapter-name-1]').innerText().catch(() => '')).trim() === END && (await pg.locator('[data-testid=outing-start-line]').innerText().catch(() => '')).trim() === 'Start records from here, toward North Scituate.', 'OJ5, outing-journey audit 47: the towns are chapters in order; beside Start the page says recording begins here');
  {
    // OF1, OF4: far from the first town the footer is Start alone, and says where recording begins; nothing of "When I get there" is on the page.
    const gone = async () => (await pg.locator('[data-testid=outing-later], [data-testid=outing-later-line], [data-testid=outing-too-far]').count()) === 0 && !/When I get there|waits in Navigate/.test(await pg.locator('[data-testid=outing]').innerText());
    const footer = ((await pg.locator('[data-testid=outing-start-line]').innerText().catch(() => '')) ?? '').trim();
    check((await pg.locator('[data-testid=outing-start]').count()) === 1 && (await gone()) && footer === 'Start records from here, toward North Scituate.' && !/\b(min|minutes|ETA|fastest|km\/h|mph)\b/i.test(footer), `OF1, OF4, OJ28: far from the first town, the footer is Start alone with the line that says where recording begins (${footer})`);
    await shot(pg, '02-far-footer');
    const vp = pg.viewportSize();
    await pg.setViewportSize({ width: 320, height: 720 });
    await pg.waitForTimeout(600);
    const sb = await pg.locator('[data-testid=outing-start]').boundingBox().catch(() => null);
    const whole = await pg.locator('[data-testid=outing-start-line]').evaluate((e) => e.scrollWidth <= e.clientWidth + 1 && e.scrollHeight <= e.clientHeight + 1).catch(() => false);
    await shot(pg, '02-far-footer-320');
    check(!!sb && sb.height >= 43.5 && sb.x >= 0 && sb.x + sb.width <= 320 && whole && (await gone()), `OF1: at 320 px the line is whole and Start is whole, 44 pt, with nothing beside it (${sb ? `${Math.round(sb.width)} x ${Math.round(sb.height)}` : 'none'})`);
    if (vp) await pg.setViewportSize(vp);
    await pg.waitForTimeout(400);
  }
  // RE19: a town a drive away is handed to the maps app for driving directions, the point alone.
  // This page is a fresh one: the links it opens are recorded here, never followed.
  await pg.evaluate(() => { window.__opened = []; window.open = (u) => { window.__opened.push(String(u)); return null; }; });
  await pg.click('[data-testid=outing-maps-0]');
  await pg.waitForTimeout(500);
  {
    const opened = await pg.evaluate(() => window.__opened ?? []);
    check(opened.length === 1 && /(travelmode=driving|dirflg=d)/.test(opened[0]) && !/Scituate/i.test(decodeURIComponent(opened[0])), `RE19: Open in Maps for a town a drive away asks for driving directions, with the point alone (${opened[0]})`);
  }
  const page = await pg.locator('[data-testid=outing]').innerText();
  check(!page.includes('Hollow Oak'), 'QC24: the shop is not named on the page before a tap');
  await shot(pg, '02-town');
  await pg.click('[data-testid=outing-start]');
  await pg.waitForSelector('[data-testid=journey-bar]', { timeout: 90000 }).catch(() => {});
  // The town is said as soon as the session opens; its distance follows the first fix, asked for again here as the walk journeys do.
  await c.setGeolocation({ longitude: here[0], latitude: here[1], accuracy: 6 });
  await pg.waitForFunction(() => /away\.$/.test(document.querySelector('[data-testid=journey-next]')?.textContent ?? ''), null, { timeout: 60000 }).catch(() => {});
  const bar = ((await pg.locator('[data-testid=journey-next]').innerText().catch(() => '')) ?? '').trim();
  check(/^Toward North Scituate\. \d+(\.\d)?[ \u00a0](km|mi) away\.$/.test(bar), `OJ28, OJ29: Start begins a session at once and its bar says the town it is headed toward and how far away (${bar})`);
  {
    const navMeta = await h.metaOf(pg, 'nav').catch(() => null);
    let routed = false;
    try { routed = !!JSON.parse(navMeta ?? 'null')?.dest; } catch { routed = !!navMeta; }
    check(!routed && !/\b(min|minutes|ETA|fastest|km\/h|mph)\b/i.test(bar) && (await pg.locator('[data-testid=nav-bar]').count()) === 0, `OF2: Start begins at once, routes nothing on foot, and the bar carries the town with no minutes, speed or time (${bar})`);
  }
  check((await pg.locator('[data-testid=journey-maps]').getAttribute('aria-label')) === 'Open in Maps' && (await pg.locator('[data-testid=journey-pass]').getAttribute('aria-label')) === 'Pass by' && ((await pg.locator('[data-testid=journey-pass]').innerText()) ?? '').trim() === 'Pass by' && (await pg.locator('[data-testid=nav-bar]').count()) === 0, 'OJ29-OJ31, outing-journey audit 33: the bar hands the road to Maps and lets the town be passed by, spoken as it is written; no way on foot was started for you');
  // Guiding the drive (RE3, RE19-RE28): "Drive there" on the bar; nothing guides until it is tapped.
  {
    const text = async (id) => ((await pg.locator(`[data-testid=${id}]`).innerText().catch(() => '')) ?? '').replace(/\s+/g, ' ').trim();
    const z12Before = roadAsked.length;
    check((await pg.locator('[data-testid=journey-drive]').count()) === 1 && (await text('journey-drive')) === 'Drive there' && (await pg.locator('[data-testid=journey-turn]').count()) === 0, 'RE3, RE19: between towns the bar offers "Drive there" beside Open in Maps and Pass by, and guides nothing by itself');
    // What is spoken is recorded, never played (RE25).
    await pg.evaluate(() => { window.__said = []; window.speechSynthesis.speak = (u) => { window.__said.push(u.text); }; window.speechSynthesis.cancel = () => {}; });
    await pg.click('[data-testid=journey-drive]');
    await pg.waitForSelector('[data-testid=journey-turn]', { timeout: 15000 }).catch(() => {});
    const notice = await text('journey-turn');
    await shot(pg, '03c0-notice');
    check(notice === 'The map holds no turn restrictions and no closures.' && (await pg.evaluate(() => window.__said.length)) === 0, `RE26: at the tap, before any turn, the bar says what the map cannot know, and nothing is spoken (${notice})`);
    check((await pg.locator('[data-testid=journey-end]').count()) === 1 && (await text('journey-mute')) === 'Mute turns' && (await text('journey-end')) === 'End directions' && (await pg.locator('[data-testid=journey-maps], [data-testid=journey-pass], [data-testid=journey-drive]').count()) === 0, 'RE20a, RE25: while guiding the bar holds End and the mute, and nothing else to tap');
    {
      const b = await pg.locator('[data-testid=journey-bar]').boundingBox().catch(() => null);
      const caps = await pg.locator('[aria-label="Take a photo or video"], [aria-label="Record a voice memo"], [aria-label="Write a note"]').evaluateAll((els) => els.map((e) => { const q = e.getBoundingClientRect(); return { x: q.x, y: q.y, w: q.width, h: q.height }; }).filter((q) => q.w > 0));
      check(!!b && caps.length >= 3 && caps.every((q) => b.y + b.height <= q.y || q.y + q.h <= b.y || q.x >= b.x + b.width || q.x + q.w <= b.x), `RE27: the capture stack stays on the screen while guiding, never under the bar (${caps.length} controls)`);
    }
    // Along the road toward the junction: the turn there and how far, over the town.
    const p1 = await go(here, along(here, bend, 0.5));
    await pg.waitForFunction(() => /^(Left|Right)\./.test(document.querySelector('[data-testid=journey-turn]')?.textContent ?? ''), null, { timeout: 60000 }).catch(() => {});
    const turn = await text('journey-turn');
    const under = await text('journey-next');
    check(/^(Left|Right)\. \d+(\.\d)?[ \u00a0](km|mi|m|ft)\.$/.test(turn) && under === 'Toward North Scituate.', `RE20, RE21: moving, the bar says the turn coming and how far to it, and under it the town; no time, speed or count (${turn} / ${under})`);
    const said1 = await pg.evaluate(() => window.__said);
    check(said1.length === 1 && /^(Left|Right) ahead\.$/.test(said1[0]), `RE25: the turn is spoken once as it nears, the turn alone (${JSON.stringify(said1)})`);
    check(roadAsked.length > z12Before, 'RE8: the road for the drive is read on the tap on "Drive there"');
    await shot(pg, '03c-guiding');
    const drawn = Number(await pg.locator('[data-testid=journey-bar]').getAttribute('data-drive-points'));
    check(drawn > 1, `road-engine audit 12: the road being driven is handed to the map while guiding (${drawn} points)`);
    {
      const vp = pg.viewportSize();
      await pg.setViewportSize({ width: 320, height: 700 });
      await pg.waitForTimeout(400);
      const tb = await pg.locator('[data-testid=journey-turn]').boundingBox().catch(() => null);
      const whole = await pg.locator('[data-testid=journey-turn]').evaluate((e) => e.scrollWidth <= e.clientWidth + 1 && e.scrollHeight <= e.clientHeight + 1).catch(() => false);
      check(!!tb && tb.height <= 50 && whole, `RE20: at 320 px the turn reads whole in at most two lines (${tb ? Math.round(tb.height) : 0} px)`);
      if (vp) await pg.setViewportSize(vp);
    }
    // Past the junction on the road to the town: that turn is not said again; the road and what is left of it.
    await go(p1, bend);
    const p2 = await go(bend, along(bend, town, 200 / h.distanceM(bend, town)));
    await pg.waitForFunction(() => /^On this road\./.test(document.querySelector('[data-testid=journey-turn]')?.textContent ?? ''), null, { timeout: 60000 }).catch(() => {});
    const after = await text('journey-turn');
    await shot(pg, '03d-on-this-road');
    check(/^On this road\. \d+(\.\d)?[ \u00a0](km|mi|m|ft)\.$/.test(after), `RE23: a turn passed is not said again (${after})`);
    // The mute says what a tap does now, and is kept with the guiding.
    await pg.click('[data-testid=journey-mute]');
    await pg.waitForTimeout(600);
    await shot(pg, '03e-muted');
    check((await text('journey-mute')) === 'Say turns' && /muted/.test(JSON.stringify(await h.metaOf(pg, 'outing_journey').catch(() => null))), `RE25: muted, the control offers to say turns again, and the mute rides with the session (${await text('journey-mute')})`);
    // Off the way: no turn is shown, and nothing says so.
    const off = await go(p2, [p2[0] - ((d[1] / len) * (250 / 111320)) / k, p2[1] + (d[0] / len) * (250 / 111320)]);
    await pg.waitForFunction(() => !document.querySelector('[data-testid=journey-turn]'), null, { timeout: 60000 }).catch(() => {});
    await shot(pg, '03f-off-the-way');
    const body = await pg.locator('body').innerText();
    check((await pg.locator('[data-testid=journey-turn]').count()) === 0 && (await text('journey-next')) === 'Toward North Scituate.' && !/recalculat|off route|turn around|wrong way/i.test(body) && (await pg.evaluate(() => window.__said.length)) === 1, `RE22, RE25, road-engine audit 8: off the way the bar shows the town alone and no turn, nothing is flagged and nothing more is spoken (${await text('journey-next')})`);
    // Back on it, a reload finds the guiding again; End stops it and the other controls return.
    await go(off, p2);
    await pg.waitForFunction(() => /^On this road\./.test(document.querySelector('[data-testid=journey-turn]')?.textContent ?? ''), null, { timeout: 60000 }).catch(() => {});
    await pg.reload();
    await pg.waitForSelector('[data-testid=journey-bar]', { timeout: 90000 }).catch(() => {});
    await c.setGeolocation({ longitude: p2[0], latitude: p2[1], accuracy: 6 });
    await pg.waitForFunction(() => /^On this road\./.test(document.querySelector('[data-testid=journey-turn]')?.textContent ?? ''), null, { timeout: 90000 }).catch(() => {});
    check(/^On this road\./.test(await text('journey-turn')) && (await pg.locator('[data-testid=journey-end]').count()) === 1, `RE28: guiding rides with the open session across a reload (${await text('journey-turn')})`);
    const kept = JSON.stringify(await h.metaOf(pg, 'outing_journey').catch(() => null));
    check(/driving/.test(kept) && !/path|turn|Left|Right|nodes/.test(kept), `RE28: only the towns' points and that a drive is guided are kept: no way, turn or road (${String(kept).length} bytes)`);
    await pg.click('[data-testid=journey-end]');
    await pg.waitForSelector('[data-testid=journey-maps]', { timeout: 15000 }).catch(() => {});
    check((await pg.locator('[data-testid=journey-turn]').count()) === 0 && (await pg.locator('[data-testid=journey-maps]').count()) === 1 && (await pg.locator('[data-testid=journey-pass]').count()) === 1 && (await pg.locator('[data-testid=journey-drive]').count()) === 1, 'RE19, RE20a: End stops the guiding; Open in Maps, Pass by and Drive there return');
    await go(p2, bend);
    await go(bend, here);
  }
  const screen = await pg.locator('body').innerText();
  check(!screen.includes('Hollow Oak') && !/\b(min|minutes|ETA|next|first|last)\b/i.test(bar) && !/\bof \d|\d of\b/.test(bar), 'OJ31, OJ34, outing-journey audit 47: the bar names no stop, no time, no count and no ordinal');
  {
    const bg = await pg.locator('[data-testid=journey-bar]').evaluate((e) => getComputedStyle(e).backgroundColor);
    check(/rgb\(255, 255, 255\)/.test(bg), `outing-journey audit 47: the bar is on the surface's ground, not the route's colour (${bg})`);
  }
  {
    const b = await pg.locator('[data-testid=journey-bar]').boundingBox().catch(() => null);
    const caps = await pg.locator('[aria-label="Take a photo or video"], [aria-label="Record a voice memo"], [aria-label="Write a note"]').evaluateAll((els) => els.map((e) => { const q = e.getBoundingClientRect(); return { x: q.x, y: q.y, w: q.width, h: q.height }; }).filter((q) => q.w > 0));
    check(!!b && caps.length >= 3 && caps.every((q) => b.y + b.height <= q.y || q.y + q.h <= b.y || q.x >= b.x + b.width || q.x + q.w <= b.x), `OJ33: the bar never covers the capture stack (${caps.length} controls)`);
  }
  {
    // Audit 39: at 320 px the bar and its controls are inside the screen; with "Drive there" beside them they may take two rows (RE19).
    const vp = pg.viewportSize();
    await pg.setViewportSize({ width: 320, height: 700 });
    await pg.waitForTimeout(500);
    const bb = await pg.locator('[data-testid=journey-bar]').boundingBox().catch(() => null);
    const m = await pg.locator('[data-testid=journey-maps]').boundingBox().catch(() => null);
    const ps = await pg.locator('[data-testid=journey-pass]').boundingBox().catch(() => null);
    await shot(pg, '03b-bar-320');
    check(!!bb && !!m && !!ps && bb.x >= 0 && bb.x + bb.width <= 320 && m.x >= bb.x && ps.x + ps.width <= bb.x + bb.width + 1 && m.x + m.width <= bb.x + bb.width + 1 && ps.y + ps.height <= bb.y + bb.height + 1, `outing-journey audit 39: at 320 px the bar and its controls fit on the screen (${bb ? Math.round(bb.width) : 0} px)`);
    if (vp) await pg.setViewportSize(vp);
    await pg.waitForTimeout(300);
  }
  {
    // The line is whole on screen: not cut short by the controls beside it.
    const whole = await pg.locator('[data-testid=journey-next]').evaluate((e) => e.scrollWidth <= e.clientWidth + 1 && e.scrollHeight <= e.clientHeight + 1);
    const b = await pg.locator('[data-testid=journey-bar]').boundingBox().catch(() => null);
    check(whole && !!b && b.x + b.width <= (pg.viewportSize()?.width ?? 0), 'OJ29: the town and how far away it is read whole on the bar');
  }
  await shot(pg, '03-bar');
  // OJ48: a reload keeps the session's plan.
  await pg.reload();
  await pg.waitForSelector('[data-testid=journey-bar]', { timeout: 90000 }).catch(() => {});
  check((await pg.locator('[data-testid=journey-bar]').count()) === 1, 'OJ48: the plan rides with the open session across a reload');
  // OJ31: passed by, the town leaves the plan and the one after is ahead; it can be taken back.
  await pg.click('[data-testid=journey-pass]');
  await pg.waitForTimeout(500);
  const bar2 = ((await pg.locator('[data-testid=journey-next]').innerText().catch(() => '')) ?? '').trim();
  check(/^Toward Providence\./.test(bar2) && (await pg.locator('[data-testid=journey-undo]').count()) === 1, `OJ31, outing-journey audit 46: passed by, the town is let go and the one after is ahead, with Undo (${bar2})`);
  await shot(pg, '04-bar-next');
  await pg.click('[data-testid=journey-undo]');
  await pg.waitForTimeout(400);
  check(/^Toward North Scituate\./.test(((await pg.locator('[data-testid=journey-next]').innerText().catch(() => '')) ?? '').trim()), 'outing-journey audit 46: Undo brings the town back');
  await pg.click('[data-testid=journey-pass]');
  await pg.waitForTimeout(800);
  // Audit 46 (the steward's S1): a town passed by is not named again after a reload: the plan kept holds only what is ahead.
  await pg.reload();
  await pg.waitForSelector('[data-testid=journey-bar]', { timeout: 90000 }).catch(() => {});
  const bar3 = ((await pg.locator('[data-testid=journey-next]').innerText().catch(() => '')) ?? '').trim();
  check(/^Toward Providence\./.test(bar3), `outing-journey audit 46: a town passed by is not named again after a reload (${bar3})`);
  await pg.click('[data-testid=journey-pass]');
  await pg.waitForTimeout(800);
  await pg.reload();
  await pg.waitForSelector('[data-testid=walk-minimize]', { timeout: 90000 }).catch(() => {});
  await pg.waitForTimeout(1500);
  check((await pg.locator('[data-testid=journey-bar]').count()) === 0, 'OJ31: with no town ahead the plan is gone for the session and the bar with it, with no line');
  await shot(pg, '05-bar-gone');
  // OJ26, OJ39: the page opened again while the session records carries the capture stack, and a town on the way can be left out.
  // A person gets there by minimizing the session and going to Explore; the address alone leads back to the session.
  await pg.click('[data-testid=walk-minimize]');
  await pg.waitForSelector('[data-testid=tab-explore]', { timeout: 15000 }).catch(() => {});
  await pg.click('[data-testid=tab-explore]');
  await entry.waitFor({ state: 'visible', timeout: 60000 }).catch(() => {});
  await pg.waitForTimeout(1000);
  await entry.click({ timeout: 10000 }).catch(() => {});
  await pg.waitForSelector('[data-testid=outing-want-books]', { timeout: 30000 }).catch(() => {});
  await toward();
  await shot(pg, '06-page-recording');
  {
    const ids = ['plan-cap-photo', 'plan-cap-voice', 'plan-cap-note'];
    const boxes = [];
    for (const id of ids) boxes.push(await pg.locator(`[data-testid=${id}]`).boundingBox().catch(() => null));
    const rects = await pg.locator('[data-testid=outing-see], [data-testid=outing-journey-0], [data-testid^=outing-want-], [data-testid=outing-chains], [data-testid=outing-straight]').evaluateAll((els) => els.map((e) => { const b = e.getBoundingClientRect(); return { x: b.x, y: b.y, w: b.width, h: b.height }; }));
    const hit = (b, q) => b.x < q.x + q.w && q.x < b.x + b.width && b.y < q.y + q.h && q.y < b.y + b.height;
    const vw = pg.viewportSize()?.width ?? 0;
    check(boxes.every((b) => !!b && b.x >= 0 && b.x + b.width <= vw) && boxes.every((b) => rects.every((q) => !hit(b, q))), `outing-journey audit 32 (OJ39): while a session records the page carries the capture stack, one tap each, over none of the sheet's controls or its card (${boxes.filter(Boolean).length} of 3)`);
  }
  await pg.click('[data-testid=outing-see]');
  await pg.waitForSelector('[data-testid=outing-leave-0]', { timeout: 15000 }).catch(() => {});
  await shot(pg, '07-two-towns-recording');
  check(((await pg.locator('[data-testid=outing-start]').innerText().catch(() => '')) ?? '').trim() === 'Follow this', 'outing-journey audit 50: while a session records, the page\'s primary says what it does now');
  await pg.click('[data-testid=outing-leave-0]');
  await pg.waitForTimeout(800);
  check((await pg.locator('[data-testid=outing-said]').innerText().catch(() => '')).trim() === 'Left North Scituate out.' && (await pg.locator('[data-testid=outing-undo]').count()) === 1, 'outing-journey audit 43: leaving a town out says so once and can be undone');
  const left = await pg.locator('[data-testid^=outing-chapter-name-]').evaluateAll((els) => els.map((e) => (e.textContent ?? '').trim()));
  const leftCard = ((await pg.locator('[data-testid=outing-summary], [data-testid=outing-journey-0]').first().innerText().catch(() => '')) ?? '').replace(/\s+/g, ' ');
  check(JSON.stringify(left) === JSON.stringify([END]) || /Providence\. Books\./.test(leftCard) && !/North Scituate/.test(await pg.locator('[data-testid=outing-sheet]').innerText()), `OJ26: left out, the town is gone from the journey and the destination's stays (${left.join(',')})`);
  await shot(pg, '08-left-out');
  {
    // JP27: while a session records, the Towns view stays left of the capture stack, at 390 and 320 px.
    await pg.click('[data-testid=outing-back]');
    await pg.waitForSelector('[data-testid=outing-towns-entry]', { timeout: 15000 }).catch(() => {});
    await pg.click('[data-testid=outing-towns-entry]');
    await pg.waitForSelector('[data-testid=outing-towns-title]', { timeout: 15000 }).catch(() => {});
    await pg.click('[data-testid=outing-town-open-0]');
    await pg.waitForTimeout(800);
    const capture = async (label) => {
      const boxes = [];
      for (const id of ['plan-cap-photo', 'plan-cap-voice', 'plan-cap-note']) boxes.push(await pg.locator(`[data-testid=${id}]`).boundingBox().catch(() => null));
      const rects = await pg.locator('[data-testid=outing-towns-title], [data-testid=outing-width], [data-testid^=outing-town-open-], [data-testid^=outing-take-], [data-testid=outing-towns-footer] *').evaluateAll((els) => els.map((e) => { const b = e.getBoundingClientRect(); return { x: b.x, y: b.y, w: b.width, h: b.height }; }).filter((q) => q.w > 0 && q.h > 0));
      const hit = (b, q) => b.x < q.x + q.w && q.x < b.x + b.width && b.y < q.y + q.h && q.y < b.y + b.height;
      check(boxes.every((b) => !!b) && boxes.every((b) => rects.every((q) => !hit(b, q))), `JP27: while a session records the Towns view stays left of the capture stack, one tap each, at ${label} (${boxes.filter(Boolean).length} of 3)`);
    };
    await capture('390 px');
    await shot(pg, '20-towns-recording-390');
    await pg.setViewportSize({ width: 320, height: 720 });
    await pg.waitForTimeout(700);
    await capture('320 px');
    await shot(pg, '21-towns-recording-320');
    const wide = await pg.locator('[data-testid=outing-towns]').evaluate((e) => e.scrollWidth <= e.clientWidth + 1);
    check(wide && (await pg.locator('[data-testid=outing-towns-footer]').boundingBox().catch(() => null))?.x >= 0, 'JP28, JP36: at 320 px nothing in the view is cut at its side');
    await pg.setViewportSize({ width: 390, height: 844 });
    await pg.waitForTimeout(500);
  }
  // The worst cases (JP1, JP7): a way of some hundreds of kilometres with the widest band is a long list; opened at 320 px, the longest name.
  {
    await pg.click('[data-testid=outing-towns-back]');
    await pg.click('[data-testid=outing-where]');
    await pg.waitForSelector('[data-testid=atlas-search-field]', { timeout: 15000 }).catch(() => {});
    await pg.locator('[data-testid=atlas-search-field]').pressSequentially('Philadelphia', { delay: 15 }).catch(() => {});
    await pg.waitForSelector('[data-testid=atlas-search-result]', { timeout: 60000 }).catch(() => {});
    await pg.locator('[data-testid=atlas-search-result]').filter({ hasText: /^\s*Philadelphia/ }).first().click().catch(() => {});
    await pg.waitForSelector('[data-testid=outing-towns-entry]', { timeout: 60000 }).catch(() => {});
    await pg.click('[data-testid=outing-towns-entry]').catch(() => {});
    await pg.waitForSelector('[data-testid=outing-width-2]', { timeout: 15000 }).catch(() => {});
    await pg.click('[data-testid=outing-width-2]').catch(() => {});
    await pg.waitForTimeout(1500);
    const rows = await pg.locator('[data-testid^=outing-town-open-]').count();
    check(rows >= 60, `JP1: a long way with the widest band lists every town, with no cap (${rows} rows)`);
    // JP49 (auditor 2): opening rows one after another never discards a read in flight: no town is read twice. The tiles are slow, so the
    // read of one is still going when the next row is opened.
    {
      h.tiles.delayMs = 1500;
      for (const i of [8, 9, 10]) {
        await pg.click(`[data-testid=outing-town-open-${i}]`);
        await pg.waitForTimeout(150);
      }
      await pg.waitForFunction(() => !document.querySelector('[data-testid^=outing-town-looking-]'), null, { timeout: 120000 }).catch(() => {});
      h.tiles.delayMs = 0;
      const perKey = await pg.evaluate(() => Object.entries(window.__perf).filter(([k]) => k.startsWith('outing:read:')).map(([, v]) => v));
      check(perKey.length >= 3 && Math.max(...perKey) === 1, `JP49, journey-pick audit 2: rows opened in turn while a read is going discard none: ${perKey.length} towns read, none twice (most times read ${Math.max(0, ...perKey)})`);
      for (const i of [8, 9, 10]) await pg.click(`[data-testid=outing-town-open-${i}]`);
    }
    // JP53 (auditor 5): what a row costs with every town of a long way listed: rows drawn when the list opened, and what one tap draws.
    {
      const rr = () => pg.evaluate(() => window.__perf['render:town-row'] ?? 0);
      const nodes = await pg.locator('[data-testid=outing-towns] *').count();
      const r0 = await rr();
      const t0 = Date.now();
      await pg.click('[data-testid=outing-town-open-3]');
      await pg.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
      const ms = Date.now() - t0;
      await pg.waitForTimeout(400);
      const r1 = await rr();
      check(r1 - r0 <= 2, `JP53, journey-pick audit 5: with ${rows} rows opening one draws ${r1 - r0} of them (${ms} ms from tap to paint, Playwright's click included; ${nodes} nodes in the list)`);
      await pg.click('[data-testid=outing-town-open-3]');
    }
    const longest = await pg.locator('[data-testid^=outing-town-open-]').evaluateAll((els) => els.map((e, i) => ({ i, n: (e.innerText ?? '').split('\n')[0].trim() })).sort((a, b) => b.n.length - a.n.length)[0] ?? null);
    if (process.env.E2E_DEBUG) console.log('LONGEST', JSON.stringify(longest), 'rows', rows);
    await pg.setViewportSize({ width: 320, height: 720 });
    await pg.waitForTimeout(600);
    if (longest) {
      await pg.click(`[data-testid=outing-town-open-${longest.i}]`).catch(() => {});
      await pg.waitForSelector(`[data-testid=outing-take-${longest.i}]`, { timeout: 15000 }).catch(() => {});
      await pg.locator(`[data-testid=outing-town-${longest.i}]`).scrollIntoViewIfNeeded().catch(() => {});
      await pg.waitForTimeout(600);
      const box = await pg.locator(`[data-testid=outing-town-${longest.i}]`).evaluate((e) => ({ w: e.scrollWidth, c: e.clientWidth })).catch(() => ({ w: 0, c: 1 }));
      check(box.w <= box.c + 1, `JP4, JP28: the longest name (${longest.n.length} characters: ${longest.n}) is whole at 320 px, wrapped and never cut`);
      await shot(pg, '22-towns-longest-name-320');
    }
    await pg.setViewportSize({ width: 390, height: 844 });
    await pg.waitForTimeout(500);
    await shot(pg, '23-towns-long-list-390');
    await pg.click('[data-testid=outing-towns-back]').catch(() => {});
  }
  // JP29: a destination with no town besides its own in the band: no entry row, the page as it is today (a dead view is not offered).
  {
    let found = null;
    for (const name of ['Foster', 'Hope', 'Greene', 'Coventry', 'Scituate']) {
      await pg.click('[data-testid=outing-where]').catch(() => {});
      await pg.waitForSelector('[data-testid=atlas-search-field]', { timeout: 15000 }).catch(() => {});
      await pg.locator('[data-testid=atlas-search-field]').pressSequentially(name, { delay: 15 }).catch(() => {});
      await pg.waitForSelector('[data-testid=atlas-search-result]', { timeout: 30000 }).catch(() => {});
      await pg.locator('[data-testid=atlas-search-result]').filter({ hasText: new RegExp(`^\\s*${name}`) }).first().click().catch(() => {});
      await pg.waitForTimeout(4000);
      const dest = ((await pg.locator('[data-testid=outing-where-text]').innerText().catch(() => '')) ?? '').trim();
      if (dest.startsWith(name) && (await pg.locator('[data-testid=outing-towns-entry]').count()) === 0 && (await pg.locator('[data-testid=outing-towns-entry]').count()) === 0) {
        found = name;
        break;
      }
    }
    if (found) {
      await shot(pg, '38-no-town-besides-destination');
      await shot320(pg, '38-no-town-besides-destination');
    }
    console.log(found ? `info - JP29: ${found} has no town besides itself in its band: the page has no entry row` : 'info - JP29: no near destination without a town in its band was found in the e2e world (covered by the unit test)');
  }
  // JP30, JP31: with no destination the page is as it was: the reach, no entry row, no width, no dots.
  {
    const count = (sel) => pg.locator(sel).count();
    await pg.click('[data-testid=outing-nowhere]').catch(() => {});
    await pg.waitForTimeout(1500);
    check((await count('[data-testid=outing-towns-entry]')) === 0 && (await count('[data-testid=outing-reach]')) === 1 && (await count('[data-testid=outing-width]')) === 0 && Number(await pg.locator('[data-testid=outing-map]').getAttribute('data-town-dots')) === 0, 'JP30, JP31: with no destination the page has no entry row and no width: the reach and the page as before');
    await shot(pg, '24-no-destination');
  }
  await c.close();
  // ---- OF3: no position at all ---------------------------------------------------------------------------------------------------
  // A phone that has found no fix: the page proposes toward the place alone, Start begins the session at once (it does not wait on a read
  // of its own), the bar says the town without a distance, and the first fix, delivered late, brings the distance. A fix inside the town makes
  // the bar say so and nothing else: no route saved, nothing spoken, no notification, no vibration (OF2).
  for (const mode of ['hang', 'refused']) {
    const f = await freshPage(`journey-nofix-${mode}`);
    const fp = f.pg;
    await f.c.addInitScript((m) => {
      window.__geoHang = m === 'hang';
      window.__geoDenied = m === 'refused';
      const g = navigator.geolocation;
      const watch = g.watchPosition.bind(g);
      const clear = g.clearWatch.bind(g);
      const held = [];
      window.__watches = 0;
      g.watchPosition = (ok, err, o) => {
        window.__watches++;
        if (window.__geoDenied) {
          setTimeout(() => err && err({ code: 1, PERMISSION_DENIED: 1, message: 'User denied Geolocation' }), 30);
          return 9e6 + window.__watches;
        }
        if (!window.__geoHang) return watch(ok, err, o);
        const id = 1e6 + held.length;
        held.push({ id, ok, err, o, real: null, gone: false });
        return id;
      };
      g.clearWatch = (id) => {
        const w = held.find((x) => x.id === id);
        if (!w) return clear(id);
        w.gone = true;
        if (w.real != null) clear(w.real);
      };
      // The first fix, late: every watch held is let through, as the phone's would when it finds one.
      window.__geoRelease = () => {
        window.__geoHang = false;
        for (const w of held) if (!w.gone && w.real == null) w.real = watch(w.ok, w.err, w.o);
      };
      window.__noise = { said: 0, vibes: 0, notes: 0 };
      if (window.speechSynthesis) window.speechSynthesis.speak = () => { window.__noise.said++; };
      navigator.vibrate = () => { window.__noise.vibes++; return true; };
      const N = window.Notification;
      if (N) window.Notification = class extends N { constructor(...a) { super(...a); window.__noise.notes++; } };
      // Refused: the site's permission reads denied, as a person's Block does.
      const perms = navigator.permissions;
      if (perms && perms.query) {
        const q = perms.query.bind(perms);
        perms.query = (d) => (d && d.name === 'geolocation' && window.__geoDenied ? Promise.resolve({ state: 'denied', onchange: null, addEventListener() {}, removeEventListener() {} }) : q(d));
      }
    }, mode);
    await fp.goto(exploreUrl);
    const nf = fp.locator('[data-testid=outing-entry]');
    await nf.waitFor({ state: 'visible', timeout: 60000 }).catch(() => {});
    await nf.click().catch(() => {});
    await fp.waitForSelector('[data-testid=outing-search]', { timeout: 30000 }).catch(() => {});
    await fp.click('[data-testid=outing-search]').catch(() => {});
    await fp.waitForSelector('[data-testid=atlas-search-field]', { timeout: 15000 }).catch(() => {});
    await fp.locator('[data-testid=atlas-search-field]').pressSequentially(END, { delay: 15 }).catch(() => {});
    await fp.waitForSelector('[data-testid=atlas-search-result]', { timeout: 60000 }).catch(() => {});
    await fp.locator('[data-testid=atlas-search-result]').filter({ hasText: /^\s*Providence/ }).first().click().catch(() => {});
    await fp.waitForSelector('[data-testid=outing-want-books]', { timeout: 30000 }).catch(() => {});
    for (let round = 0; round < 4; round++) {
      let changed = false;
      for (const el of await fp.locator('[data-testid^=outing-want-]').all()) {
        const id = ((await el.getAttribute('data-testid')) ?? '').replace('outing-want-', '');
        if (((await el.getAttribute('aria-pressed')) === 'true') !== (id === 'books')) {
          await el.click();
          changed = true;
        }
      }
      await fp.waitForTimeout(500);
      if (!changed) break;
    }
    await fp.waitForSelector('[data-testid=outing-see]', { timeout: 180000 }).catch(() => {});
    await fp.click('[data-testid=outing-see]').catch(() => {});
    await fp.waitForSelector('[data-testid=outing-start]', { timeout: 30000 }).catch(() => {});
    const noLine = ((await fp.locator('[data-testid=outing-start-line]').innerText().catch(() => '')) ?? '').trim();
    const START_OFF_WEB = 'Location is off for this site. Turn it on in your browser’s or your phone’s settings to record a walk.';
    check(noLine === (mode === 'hang' ? 'Start records toward Providence.' : START_OFF_WEB) && (await fp.locator('[data-testid=outing-start]').count()) === 1 && (await fp.locator('[data-testid=outing-later], [data-testid=outing-later-line], [data-testid=outing-too-far]').count()) === 0, `OF1, OF3: with no position yet (${mode === 'hang' ? 'none found' : 'location refused'}) the footer is Start alone and its line says ${mode === 'hang' ? 'recording begins toward the town, never "from here"' : 'what the recorder says: location is off'} (${noLine})`);
    await shot(fp, `02-nofix-footer-${mode}`);
    {
      const vp = fp.viewportSize();
      await fp.setViewportSize({ width: 320, height: 720 });
      await fp.waitForTimeout(600);
      const whole = await fp.locator('[data-testid=outing-start-line]').evaluate((e) => e.scrollWidth <= e.clientWidth + 1 && e.scrollHeight <= e.clientHeight + 1).catch(() => false);
      const sb = await fp.locator('[data-testid=outing-start]').boundingBox().catch(() => null);
      await shot(fp, `02-nofix-footer-${mode}-320`);
      check(whole && !!sb && sb.height >= 43.5 && sb.y + sb.height <= 720, `OF1: at 320 px the no-position line is whole and Start is on the screen (${mode}: ${sb ? Math.round(sb.height) : 0} pt)`);
      if (vp) await fp.setViewportSize(vp);
      await fp.waitForTimeout(400);
    }
    if (mode === 'refused') {
      // outing-far-start audit 1: Start with location off starts nothing: the page stays with its journey, and says what the recorder says.
      await fp.click('[data-testid=outing-start]');
      await fp.waitForTimeout(3000);
      const after = ((await fp.locator('[data-testid=outing-start-said], [data-testid=outing-start-line]').first().innerText().catch(() => '')) ?? '').trim();
      await shot(fp, '03-nofix-refused-after-start');
      check((await fp.locator('[data-testid=outing-start]').count()) === 1 && (await fp.locator('[data-testid=journey-bar]').count()) === 0 && (await fp.locator('[data-testid=outing-where-text]').innerText().catch(() => '')).trim().startsWith('Providence') && !(await fp.locator('[data-testid=outing-start]').isDisabled()) && after === START_OFF_WEB, `outing-far-start audit 1: with location off Start starts nothing: the page stays open with its journey and Start ready again, and the recorder's own words are over it (${after.slice(0, 60)})`);
      await f.c.close();
      continue;
    }
    // The page's own read has timed out by now: its position is none, and Start reads no more (OF3). A read of its own would be a third watch.
    await fp.waitForFunction(() => /find your position/.test(document.querySelector('[data-testid=outing-position]')?.textContent ?? ''), null, { timeout: 40000 }).catch(() => {});
    const w0 = await fp.evaluate(() => window.__watches);
    await fp.click('[data-testid=outing-start]');
    await fp.waitForSelector('[data-testid=journey-bar]', { timeout: 90000 }).catch(() => {});
    const asked = (await fp.evaluate(() => window.__watches)) - w0;
    const toward = ((await fp.locator('[data-testid=journey-next]').innerText().catch(() => '')) ?? '').trim();
    const said = await fp.locator('body').innerText();
    await shot(fp, '03-nofix-bar');
    check(toward === 'Toward Providence.' && asked <= 2 && !/Not recording|Location is off/.test(said), `OF3: with no position Start begins the session at once, with no read of its own (${asked} watches, the recorder's and the screen's), and its bar says the town alone, with nothing new about the missing fix (${toward})`);
    // The first fix, late, 2.6 km short of the town (the reach is 2 km): the phone's own watch brings it, and the distance follows it.
    const first = along(end, here, 2600 / h.distanceM(end, here));
    await f.c.setGeolocation({ longitude: first[0], latitude: first[1], accuracy: 6 });
    await fp.evaluate(() => window.__geoRelease());
    await fp.waitForFunction(() => /away\.$/.test(document.querySelector('[data-testid=journey-next]')?.textContent ?? ''), null, { timeout: 90000 }).catch(() => {});
    const afar = ((await fp.locator('[data-testid=journey-next]').innerText().catch(() => '')) ?? '').trim();
    check(/^Toward Providence\. \d+(\.\d)?[  ](km|mi) away\.$/.test(afar), `OF3: the session records from its first fix with the plan carried: the distance follows it (${afar})`);
    // OF2: driven to the town (a fix a second at 12 m/s: a ride), the bar says so and offers the way; nothing is routed, said, sent or felt until that tap.
    {
      const goal = along(end, here, 1800 / h.distanceM(end, here));
      const n = Math.max(1, Math.round(h.distanceM(first, goal) / 12));
      for (let i = 1; i <= n; i++) {
        await f.c.setGeolocation({ longitude: first[0] + ((goal[0] - first[0]) * i) / n, latitude: first[1] + ((goal[1] - first[1]) * i) / n, accuracy: 6 });
        await fp.waitForTimeout(1000);
      }
    }
    await fp.waitForFunction(() => /is here\.$/.test(document.querySelector('[data-testid=journey-next]')?.textContent ?? ''), null, { timeout: 60000 }).catch(() => {});
    await fp.waitForTimeout(1500);
    const hereText = ((await fp.locator('[data-testid=journey-next]').innerText().catch(() => '')) ?? '').trim();
    const way = fp.locator('[data-testid=journey-walk]');
    const navNow = await h.metaOf(fp, 'nav').catch(() => null);
    let routed2 = false;
    try { routed2 = !!JSON.parse(navNow ?? 'null')?.dest; } catch { routed2 = !!navNow; }
    const noise = await fp.evaluate(() => window.__noise);
    await shot(fp, '03-nofix-here');
    check(hereText === 'Providence is here.' && (await way.count()) === 1 && (await way.getAttribute('aria-label')) === 'Show the way' && !routed2 && (await fp.locator('[data-testid=nav-bar]').count()) === 0 && noise.said === 0 && noise.vibes === 0 && noise.notes === 0, `OF2: reaching the town the bar says it is here and offers the way, and nothing is routed, spoken, felt or sent until the tap (${hereText}; ${JSON.stringify(noise)})`);
    await f.c.close();
  }
  places.files = {};
  places.manifest = JSON.stringify({ schema: 1, regions: [] });
}

module.exports = {
  name: 'journey',
  covers: ['src/lib/outing/**', 'src/components/outing/**', 'src/app/walk.tsx'],
  run,
};
