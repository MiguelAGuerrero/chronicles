// Everyday places (specs/everyday-places EP1-EP10, G34; decisions 0294, 0302): the kinds of shop and food a person picks in What I'm
// into, drawn as quiet unnamed signs on the maps with a Layers panel, never a find. Navigate ready and the Explore tab, at 390 and 320 px;
// the café and antiques shop near the start are the harness's world, with a chain's café and an unpicked restaurant added here.
// E2E_ONLY=everyday runs it alone.

const INTO = 'What I’m into';

async function run(h) {
  const { navUrl, exploreUrl, at, check, shot, freshPage, features, style, openInto, closeInto, intoScrollTo, intoSettled, drawerTo } = h;
  // A chain's café (EP4), an antiques shop and a restaurant no one picks, each a short walk from the start.
  features.push({ type: 'Feature', properties: { class: 'cafe', subclass: 'cafe', name: 'Starbucks', brand: 'Starbucks' }, geometry: { type: 'Point', coordinates: at(-0.9, -0.7) } });
  features.push({ type: 'Feature', properties: { class: 'shop', subclass: 'antiques', name: 'Old Things' }, geometry: { type: 'Point', coordinates: at(-0.2, -0.3) } });
  features.push({ type: 'Feature', properties: { class: 'restaurant', subclass: 'restaurant', name: 'Supper Room' }, geometry: { type: 'Point', coordinates: at(-0.3, -0.8) } });
  // Degenerate geometry (the diff review): a crowd of twelve cafés 10 m apart east of the start, and an antiques shop on one café's own point.
  const crowd = at(1.5, -0.5);
  for (let i = 0; i < 12; i++) features.push({ type: 'Feature', properties: { class: 'cafe', subclass: 'cafe', name: `Crowd ${i}` }, geometry: { type: 'Point', coordinates: at(1.5 + (i % 4) * 0.1, -0.5 + Math.floor(i / 4) * 0.1) } });
  features.push({ type: 'Feature', properties: { class: 'shop', subclass: 'antiques', name: 'Same Spot' }, geometry: { type: 'Point', coordinates: crowd } });
  // Own signs (everyday-own-signs OS1, OS5): a garden centre and a bakery west of the start, a street apart; a bookshop beside them, an
  // Ionicons kind drawn in the same batch (everyday-own-signs audit 1).
  const OWN_AT = { garden: at(-1.4, 1.0), bakeries: at(-1.0, 1.0), books: at(-1.4, 0.6) };
  features.push({ type: 'Feature', properties: { class: 'shop', subclass: 'garden_centre', name: 'Green Fingers' }, geometry: { type: 'Point', coordinates: OWN_AT.garden } });
  features.push({ type: 'Feature', properties: { class: 'shop', subclass: 'bakery', name: 'Crumb' }, geometry: { type: 'Point', coordinates: OWN_AT.bakeries } });
  features.push({ type: 'Feature', properties: { class: 'shop', subclass: 'books', name: 'Pages' }, geometry: { type: 'Point', coordinates: OWN_AT.books } });
  // A base label layer for points of interest, as the real style has: EP3 hides a picked kind's names from it.
  style.layers.push({ id: 'poi-label', type: 'symbol', source: 'openmaptiles', 'source-layer': 'poi', filter: ['==', '$type', 'Point'],
    layout: { 'text-field': ['get', 'name'], 'text-font': ['Noto Sans Bold'], 'text-size': 11 }, paint: { 'text-color': '#596273' } });

  const id = (t) => `[data-testid=${t}]`;
  const attr = (pg, name) => pg.locator(`[${name}]`).last().getAttribute(name).catch(() => null);
  const signs = async (pg) => ((await attr(pg, 'data-everyday')) || '').split('|').filter(Boolean);
  const drawn = (pg) => pg.evaluate(() => {
    const r = document.querySelectorAll('canvas.maplibregl-canvas');
    const c = r[r.length - 1].getBoundingClientRect();
    return (window.__renderedIn?.([[0, 0], [c.width, c.height]]) ?? []).filter((s) => s.startsWith('everyday'));
  });
  const openPanel = async (pg) => {
    if (!(await pg.locator(`${id('layers-panel')}:visible`).count())) await pg.locator(`${id('layers')}:visible`).first().click();
    await pg.waitForSelector(id('layers-panel'), { timeout: 5000 }).catch(() => {});
  };
  const layerOn = async (pg) => (await pg.locator(`${id('layer-everyday')}:visible`).first().getAttribute('aria-checked').catch(() => null)) === 'true';
  const panelLine = (pg) => pg.locator(`${id('layer-status-everyday')}:visible`).first().innerText({ timeout: 2500 }).catch(() => null);
  const pick = async (pg, kind) => {
    await intoScrollTo(pg, `everyday-kind-${kind}`);
    await pg.locator(`${id('into-page')} ${id(`everyday-kind-${kind}`)}`).first().click().catch(() => {});
    await pg.waitForTimeout(300);
  };

  const { c, pg } = await freshPage('everyday');
  await c.addInitScript(() => { window.__perf = window.__perf || {}; });
  await pg.goto(navUrl);
  await pg.waitForSelector(id('layers'), { timeout: 30000 }).catch(() => {});
  await pg.waitForTimeout(2500);

  // EP1: the layer is last in the panel, on at first, and with no kind picked its line says where to pick one; nothing is drawn.
  await openPanel(pg);
  const order = await pg.locator(`${id('layers-panel')} [data-testid^=layer-]:not([data-testid^=layer-status]):not([data-testid^=layer-legend])`).evaluateAll((els) => els.map((e) => e.getAttribute('data-testid')));
  check(order[order.length - 1] === 'layer-everyday', `EP1: Everyday places is the panel's last layer (${order.join(', ')})`);
  check(await layerOn(pg), 'EP1: on at first');
  check((await panelLine(pg)) === `Pick the kinds in Walk settings, ${INTO}.`, `EP1: with no kind picked, the line says where to pick one (${await panelLine(pg)})`);
  check((await signs(pg)).length === 0 && (await drawn(pg)).length === 0, 'EP7: no kind picked, no sign drawn');
  await shot(pg, 'everyday-panel-none');
  // everyday-places audit 2: before a pick, the base map's label layer names the antiques shop and the café (MapLibre's own reading).
  const before = await pg.evaluate(() => window.__labelsDrawn?.('poi-label'));
  check(before && ['Old Things', 'Starbucks', 'Supper Room'].every((n) => before.names.includes(n)), `everyday-places audit 2: before a pick the base labels are drawn (${before && before.names.join(', ')})`);
  await pg.keyboard.press('Escape');

  // EP2: the section after Complexes: its heading pinned, its line, Food and drink then Shops, every row off.
  const shown = await openInto(pg);
  check(shown && (await intoScrollTo(pg, 'kind-heading-everyday')), 'EP2: What I\'m into has an Everyday places section');
  const section = await pg.evaluate(() => {
    const page = document.querySelector('[data-testid=into-page]');
    const ids = [...page.querySelectorAll('[data-testid^=kind-heading-], [data-testid^=everyday-]')].map((e) => e.getAttribute('data-testid'));
    const rows = [...page.querySelectorAll('[data-testid^=everyday-kind-]')];
    return { ids, off: rows.every((r) => r.getAttribute('aria-checked') === 'false'), n: rows.length, text: page.innerText };
  });
  const at0 = section.ids.indexOf('kind-heading-everyday');
  check(at0 > section.ids.indexOf('kind-heading-complexes') && section.ids.indexOf('kind-heading-complexes') >= 0, `EP2: after Complexes (${section.ids.slice(-4).join(', ')})`);
  check(section.n >= 16 && section.off, `EP2: every kind, each off at first (${section.n})`);
  check(section.text.includes('On the map as a small sign, never as a place to find. Off until you pick one.') && section.text.includes('Food and drink') && section.text.includes('Shops'),
    'EP2: the line and the two subheads, in the drawing\'s words');
  check(!/\d/.test(section.text.slice(section.text.indexOf('Everyday places'))), 'EP6: no number in the section');
  await shot(pg, 'everyday-into');

  // EP1, EP3: the first pick turns the layer on and names the kinds; the signs stand where the café and the antiques shop are.
  await pick(pg, 'antiques');
  await pick(pg, 'cafes');
  check((await pg.locator(`${id('into-page')} ${id('everyday-kind-cafes')}`).first().getAttribute('aria-checked')) === 'true', 'EP2: Cafés is picked');
  await closeInto(pg);
  await drawerTo(pg, 'peek');
  await pg.waitForTimeout(2500);
  await openPanel(pg);
  check((await panelLine(pg)) === `Cafés and Antiques. Set in ${INTO}.`, `EP1: the line names the kinds in the page's order (${await panelLine(pg)})`);
  await pg.keyboard.press('Escape');
  await pg.waitForTimeout(600);
  const now = await signs(pg);
  check(now.some((s) => s.startsWith('cafes')) && now.some((s) => s.startsWith('antiques')) && !now.some((s) => s.startsWith('restaurants')),
    `EP3, EP7: a sign for each picked kind, none for the restaurant (${now.join(' ')})`);
  check(now.filter((s) => s.startsWith('cafes')).length >= 2, `EP4: the chain's café is a café like the other (${now.join(' ')})`);
  const rendered = await drawn(pg);
  check(rendered.length > 0 && rendered.every((s) => /^everyday:(cafes|antiques)$/.test(s)), `EP3: the map draws them (${rendered.join(' ')})`);
  check(!(await pg.locator('.maplibregl-map').last().innerText()).includes('Old Things'), 'EP3: the sign is never named');
  check(/cafes/.test((await attr(pg, 'data-label-filter')) || ''), `EP3: the base map's name for a picked kind is hidden (${await attr(pg, 'data-label-filter')})`);
  // everyday-places audit 2: the filter MapLibre holds, and what it draws: no name of a picked kind, the restaurant's still.
  const after = await pg.evaluate(() => window.__labelsDrawn?.('poi-label'));
  check(after && JSON.stringify(after.filter).includes('antiques') && !after.names.includes('Old Things') && !after.names.includes('Starbucks') && after.names.includes('Supper Room'),
    `everyday-places audit 2: the base map draws no name of a picked kind (${after && after.names.join(', ')}; ${after && JSON.stringify(after.filter).slice(0, 120)})`);
  check(((await attr(pg, 'data-layer-order')) || '').indexOf('everyday') < ((await attr(pg, 'data-layer-order')) || '').indexOf('waiting-dots'), 'EP3: the signs lie under the waiting dots and every pin');
  await shot(pg, 'everyday-signs-390');

  // EP4: where signs would overlap, MapLibre places some and not others, by key alone; two kinds on one point stay two signs (two keys).
  await pg.evaluate((c) => window.__zoomTo(c, 17), crowd);
  await pg.waitForTimeout(2500);
  const crowdData = (await signs(pg)).filter((x) => /@-71\.3(8|9)/.test(x));
  const crowdDrawn = await pg.evaluate((c) => {
    const [x, y] = window.__project(c);
    const r = document.querySelectorAll('canvas.maplibregl-canvas');
    const b = r[r.length - 1].getBoundingClientRect();
    return (window.__renderedIn?.([[x - b.left - 60, y - b.top - 60], [x - b.left + 60, y - b.top + 60]]) ?? []).filter((v) => v.startsWith('everyday'));
  }, crowd);
  check((await signs(pg)).some((x) => x.startsWith('antiques@')) && (await signs(pg)).filter((x) => x.startsWith('antiques@')).length >= 2,
    `EP4: an antiques shop on a café's own point is its own sign (${(await signs(pg)).filter((x) => x.startsWith('antiques@')).join(' ')})`);
  await shot(pg, 'everyday-crowd-390');
  // everyday-places audit 1: at z16 over the crowd, no two drawn signs' boxes meet (MapLibre never thins them: they ignore placement).
  await pg.evaluate((c) => window.__zoomTo(c, 16), crowd);
  await pg.waitForTimeout(2500);
  const boxes = await pg.evaluate(() => window.__everydayDrawn?.() ?? []);
  const meet = [];
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++)
    if (Math.abs(boxes[i].x - boxes[j].x) < 22 && Math.abs(boxes[i].y - boxes[j].y) < 22) meet.push(`${boxes[i].kind}/${boxes[j].kind}`);
  check(boxes.length >= 2 && meet.length === 0, `everyday-places audit 1: at z16 over the crowd no two signs overlap (${boxes.length} drawn; ${meet.slice(0, 4).join(' ')})`);
  await shot(pg, 'everyday-crowd-z16-390');
  await pg.evaluate((c) => window.__zoomTo(c, 13.5), crowd);
  await pg.waitForTimeout(2000);
  check((await drawn(pg)).length === 0, `EP3: below zoom 14 no sign is drawn (${(await drawn(pg)).join(' ')})`);
  await shot(pg, 'everyday-z13-390');
  await pg.evaluate((c) => window.__zoomTo(c, 16), h.start);
  await pg.waitForTimeout(2000);
  console.log(`# crowd: ${crowdData.length} signs in the data, drawn near it: ${JSON.stringify(crowdDrawn)}`);

  // EP5: a sign is never a find: no "?" or mark for a café or the antiques shop, and a tap on one opens nothing.
  const pins = await pg.locator('[data-testid=mark-pin], [data-testid=discovery-pin]').count();
  check(pins === 0, `EP5: no pin for a picked kind (${pins})`);

  // EP1: off in the panel, the signs are gone; on again they return; a reload keeps both the picks and the switch.
  await openPanel(pg);
  await pg.locator(`${id('layer-everyday')}:visible`).first().click().catch(() => {});
  await pg.waitForTimeout(700);
  check((await signs(pg)).length === 0 && (await drawn(pg)).length === 0, 'EP1: switched off, no sign is drawn');
  await pg.locator(`${id('layer-everyday')}:visible`).first().click().catch(() => {});
  await pg.waitForTimeout(700);
  check(await layerOn(pg) && (await signs(pg)).some((s) => s.startsWith('cafes')), 'EP1: on again, the signs return');
  await pg.keyboard.press('Escape');
  await pg.waitForTimeout(500);
  await pg.reload();
  await pg.waitForSelector(id('layers'), { timeout: 30000 }).catch(() => {});
  await pg.waitForTimeout(3000);
  check((await signs(pg)).some((s) => s.startsWith('cafes')), `EP1: a reload keeps the picks and the layer (${(await signs(pg)).length}, ${await pg.evaluate(() => [...document.querySelectorAll('[data-everyday]')].map((e) => e.getAttribute('data-everyday')).join(' / '))})`);

  // EP1, tend explore T91: the Explore tab's line names the kinds, then "Set in What I’m into.", a link that opens the page over the
  // tab, as Walk settings' row does; Back, or Escape on the web, returns to the map.
  await pg.goto(exploreUrl);
  await pg.waitForSelector(id('layers'), { timeout: 30000 }).catch(() => {});
  await pg.waitForTimeout(2500);
  await openPanel(pg);
  const tabLine = await panelLine(pg);
  check(tabLine === 'Cafés and Antiques.', `EP1: the Explore tab's line names the kinds (${tabLine})`);
  // tend explore audit 61: the Everyday places heading stands at the top of the page's view, its line under it (the owner, 2026-12-20).
  const headingInView = () => pg.evaluate(() => {
    const page = document.querySelector('[data-testid=into-page]');
    const head = page && page.querySelector('[data-testid=kind-heading-everyday]');
    if (!page || !head) return null;
    const p = page.getBoundingClientRect();
    const r = head.getBoundingClientRect();
    const line = [...page.querySelectorAll('*')].find((e) => e.childElementCount === 0 && (e.textContent || '').startsWith('On the map as a small sign'));
    const l = line && line.getBoundingClientRect();
    return { top: Math.round(r.top - p.top), inView: r.top >= p.top - 1 && r.top <= p.top + 24 && !!l && l.top >= r.top && l.bottom <= p.bottom, line: !!l };
  }).catch(() => null);
  const linkOf = () => pg.locator(`${id('layers-panel')} ${id('layer-link-everyday')}:visible`).first();
  const linkSaid = () => linkOf().evaluate((e) => {
    const r = e.getBoundingClientRect();
    const t = e.querySelector('*') || e;
    return { text: e.innerText, role: e.getAttribute('role'), h: Math.round(r.height), color: getComputedStyle(t).color, line: getComputedStyle(t).textDecorationLine };
  }).catch(() => null);
  const said = await linkSaid();
  check(said && said.text === `Set in ${INTO}.` && said.role === 'link' && said.h >= 44 && /underline/.test(said.line),
    `tend explore T91: the Explore tab's Everyday places line ends "Set in What I’m into.", an underlined link 44 px tall (${JSON.stringify(said)})`);
  await shot(pg, 'everyday-explore-panel');
  await linkOf().click().catch(() => {});
  const opened = await pg.waitForSelector(id('into-page'), { state: 'visible', timeout: 8000 }).then(() => true, () => false);
  const overTab = opened && (await pg.evaluate(() => location.pathname.endsWith('/into')));
  check(opened && overTab, `tend explore T91: the link opens What I'm into over the Explore tab (${opened}, ${await pg.evaluate(() => location.pathname)})`);
  await intoSettled(pg);
  const atHeading = await headingInView();
  check(atHeading && atHeading.inView, `tend explore audit 61: the line's link opens What I'm into with the Everyday places heading in view, at the page's top (${JSON.stringify(atHeading)})`);
  await shot(pg, 'everyday-explore-into');
  const back = await closeInto(pg);
  const home = back && (await pg.evaluate(() => location.pathname.endsWith('/explore'))) && (await pg.locator(`${id('layers')}:visible`).count()) > 0;
  check(home, `tend explore T91: Back from the page returns to the Explore map (${back}, ${await pg.evaluate(() => location.pathname)})`);
  // The keyboard: the link takes focus and Enter opens the page; Escape there comes back.
  await openPanel(pg);
  await linkOf().focus().catch(() => {});
  const focusedOn = await pg.evaluate(() => document.activeElement?.getAttribute('data-testid') ?? document.activeElement?.tagName);
  await pg.keyboard.press('Enter');
  const byKey = await pg.waitForSelector(id('into-page'), { state: 'visible', timeout: 8000 }).then(() => true, () => false);
  const escaped = byKey && (await closeInto(pg, 'escape'));
  check(byKey && escaped && (await pg.evaluate(() => location.pathname.endsWith('/explore'))), `tend explore T91: on the web Enter on the link opens the page and Escape returns to the map (${focusedOn}, ${byKey}, ${escaped})`);
  await pg.keyboard.press('Escape');

  // OS1, OS5 (everyday-own-signs): Garden centres and Bakeries, which Ionicons has no fair glyph for, wear our own drawings, on the
  // page and on the map (Pets keeps the fish and Florists the heart: the owner, 2026-12-15).
  await pg.goto(navUrl);
  await pg.waitForSelector(id('layers'), { timeout: 30000 }).catch(() => {});
  await pg.waitForTimeout(2500);
  // everyday-own-signs audit 1: the icon font never finishes loading from here on, so an own sign must be drawn without it, even in
  // a batch beside an Ionicons kind (Books, picked with them and drawn by the font).
  await pg.evaluate(() => { document.fonts.load = () => new Promise(() => {}); });
  const OWN_KINDS = ['garden', 'bakeries'];
  if (await openInto(pg)) {
    for (const k of [...OWN_KINDS, 'books']) await pick(pg, k);
    const rows = await pg.evaluate((ks) => ks.map((k) => {
      const row = document.querySelector(`[data-testid=into-page] [data-testid=everyday-kind-${k}]`);
      return row ? row.querySelectorAll('svg path').length : -1;
    }), OWN_KINDS);
    check(rows.every((n) => n >= 3), `OS5: What I'm into's Garden centres and Bakeries rows show the drawing beside the switch (${rows.join(', ')})`);
    await intoScrollTo(pg, 'everyday-kind-garden');
    await shot(pg, 'everyday-into-own');
    await intoScrollTo(pg, 'everyday-kind-bakeries');
    await shot(pg, 'everyday-into-own-bakeries');
    await closeInto(pg);
    await drawerTo(pg, 'peek');
  } else check(false, 'OS5: the page opens');
  await pg.evaluate((c) => window.__zoomTo(c, 17), at(-1.2, 0.8));
  await pg.waitForTimeout(3000);
  const own = await signs(pg);
  const inks = await pg.evaluate(() => ['own:plant', 'own:bakeries'].map((i) => window.__everydayInk?.(i) ?? null));
  check(inks.every((x) => x) && OWN_KINDS.every((k) => own.some((s) => s.startsWith(`${k}@`))),
    `everyday-own-signs audit 1: an own sign is drawn without awaiting the icon font, even beside an Ionicons kind (${own.filter((s) => !s.startsWith('cafes')).join(' ')})`);
  check(OWN_KINDS.every((k) => own.some((s) => s.startsWith(`${k}@`))) && inks.every((x) => x && x.ink >= 12) && new Set(inks.map((x) => x && x.sig)).size === 2,
    `OS1: Garden centres and Bakeries are drawn as signs, each glyph inked, none blank (${inks.map((x) => x && x.ink).join(', ')})`);
  await shot(pg, 'everyday-own-390');
  await pg.setViewportSize({ width: 320, height: 640 });
  await pg.waitForTimeout(1500);
  await shot(pg, 'everyday-own-320');
  await pg.setViewportSize({ width: 390, height: 844 });

  // EP9: at 320 px every row's label is whole, on one line.
  await pg.setViewportSize({ width: 320, height: 640 });
  await pg.goto(navUrl);
  await pg.waitForSelector(id('layers'), { timeout: 30000 }).catch(() => {});
  await pg.waitForTimeout(2000);
  if (await openInto(pg)) {
    await intoScrollTo(pg, 'kind-heading-everyday');
    await intoSettled(pg);
    await shot(pg, 'everyday-into-320');
    const wrapped = await pg.evaluate(() => [...document.querySelectorAll('[data-testid=into-page] [data-testid^=everyday-kind-]')].map((e) => {
      const leaf = [...e.querySelectorAll('*')].find((x) => x.childElementCount === 0 && /[A-Za-z]{3}/.test(x.textContent || ''));
      if (!leaf) return null;
      const range = document.createRange();
      range.selectNodeContents(leaf);
      return new Set([...range.getClientRects()].map((r) => Math.round(r.top))).size > 1 ? leaf.textContent : null;
    }).filter(Boolean));
    check(wrapped.length === 0, `EP9: every label on one line at 320 px (${wrapped.join(', ')})`);
    await closeInto(pg);
    await drawerTo(pg, 'peek');
  } else check(false, 'EP9: the page opens at 320 px');
  await pg.waitForTimeout(1500);
  await shot(pg, 'everyday-signs-320');
  await openPanel(pg);
  await shot(pg, 'everyday-panel-320');

  // fix kind-names (the owner, 2026-12-15): each renamed row ("Pharmacies and drugstores", the longest label, "Newsstands and kiosks",
  // "Plants and gardening", "Jewelry and watches") whole on one line beside its switch at 320 and 390 px, and the Layers line naming
  // them, three kinds by name (the line's longest case), in two sets. Since fix us-spelling, "Secondhand and thrift" (decision 0307) too.
  const RENAMED = { chemists: 'Pharmacies and drugstores', newsagents: 'Newsstands and kiosks', garden: 'Plants and gardening', jewellery: 'Jewelry and watches', thrift: 'Secondhand and thrift' };
  const roomOf = (kind) => pg.evaluate((k) => {
    const row = document.querySelector(`[data-testid=into-page] [data-testid=everyday-kind-${k}]`);
    const leaf = row && [...row.querySelectorAll('*')].find((x) => x.childElementCount === 0 && /[A-Za-z]{3}/.test(x.textContent || ''));
    if (!leaf) return null;
    const range = document.createRange();
    range.selectNodeContents(leaf);
    const rects = [...range.getClientRects()];
    const sw = [...row.querySelectorAll('*')].map((x) => x.getBoundingClientRect()).filter((r) => r.left > rects[0].right - 1 && r.width > 20);
    return { text: leaf.textContent, lines: new Set(rects.map((r) => Math.round(r.top))).size, right: Math.round(rects[rects.length - 1].right),
      switchLeft: sw.length ? Math.round(Math.min(...sw.map((r) => r.left))) : null };
  }, kind);
  const lineAt = async (picks, want, name) => {
    await pg.keyboard.press('Escape');
    await pg.waitForTimeout(500);
    await pg.setViewportSize({ width: 320, height: 640 });
    if (!(await openInto(pg))) return check(false, 'fix kind-names: the page opens');
    const on = await pg.evaluate(() => [...document.querySelectorAll('[data-testid=into-page] [data-testid^=everyday-kind-]')]
      .filter((e) => e.getAttribute('aria-checked') === 'true').map((e) => e.getAttribute('data-testid').slice('everyday-kind-'.length)));
    for (const k of [...on.filter((k) => !picks.includes(k)), ...picks.filter((k) => !on.includes(k))]) await pick(pg, k);
    for (const w of [320, 390]) {
      await pg.setViewportSize({ width: w, height: w === 320 ? 640 : 844 });
      for (const k of picks.filter((k) => RENAMED[k])) {
        await intoScrollTo(pg, `everyday-kind-${k}`);
        await intoSettled(pg);
        await shot(pg, `everyday-into-${k}-${w}`);
        const r = await roomOf(k);
        check(r && r.text === RENAMED[k] && r.lines === 1 && (r.switchLeft == null || r.right <= r.switchLeft),
          `fix kind-names: at ${w} px the row reads "${RENAMED[k]}", whole on one line, clear of its switch (${JSON.stringify(r)})`);
      }
    }
    await pg.setViewportSize({ width: 320, height: 640 });
    await closeInto(pg);
    await drawerTo(pg, 'peek');
    await pg.waitForTimeout(1500);
    await openPanel(pg);
    const line = await panelLine(pg);
    check(line === `${want} Set in ${INTO}.`, `fix kind-names: the Layers line names the kinds by their new names (${line})`);
    await pg.locator(`${id('layer-status-everyday')}:visible`).first().scrollIntoViewIfNeeded().catch(() => {});
    await pg.waitForTimeout(300);
    await shot(pg, `everyday-panel-${name}-320`);
    await pg.setViewportSize({ width: 390, height: 844 });
    await pg.waitForTimeout(800);
    await shot(pg, `everyday-panel-${name}-390`);
  };
  await lineAt(['antiques', 'thrift', 'chemists'], 'Antiques, Secondhand and thrift and Pharmacies and drugstores.', 'pharmacies');
  await lineAt(['jewellery', 'garden', 'newsagents'], 'Jewelry and watches, Plants and gardening and Newsstands and kiosks.', 'renamed');

  // tend explore T91, the worst case: the Explore tab's longest line (three kinds by their longest names) and then none picked, each
  // with its link after the line ("Set in What I’m into.", or with none "Pick them in What I’m into."), whole at 320 and 390 px, nothing clipped.
  const explorePanel = async (want, name, link = `Set in ${INTO}.`) => {
    for (const w of [320, 390]) {
      await pg.setViewportSize({ width: w, height: w === 320 ? 640 : 844 });
      await pg.goto(exploreUrl);
      await pg.waitForSelector(id('layers'), { timeout: 30000 }).catch(() => {});
      await pg.waitForTimeout(2000);
      await openPanel(pg);
      const line = await panelLine(pg);
      const room = await pg.evaluate(() => {
        const panel = document.querySelector('[data-testid=layers-panel]')?.getBoundingClientRect();
        const link = document.querySelector('[data-testid=layer-link-everyday]');
        const words = link && (link.querySelector('*') || link);
        const r = words && words.getBoundingClientRect();
        return panel && r ? { inside: r.left >= panel.left - 0.5 && r.right <= panel.right + 0.5, oneLine: r.height <= 20, text: link.innerText } : null;
      });
      check(line === want && room && room.inside && room.oneLine && room.text === link,
        `tend explore T91: at ${w} px the Explore tab's line reads "${want}" and its link "${link}" sits whole inside the panel (${line}; ${JSON.stringify(room)})`);
      await pg.locator(`${id('layer-link-everyday')}:visible`).first().scrollIntoViewIfNeeded().catch(() => {});
      await pg.waitForTimeout(300);
      await shot(pg, `everyday-explore-${name}-${w}`);
      if (w === 320 && name === 'none') {
        await pg.locator(`${id('layer-link-everyday')}:visible`).first().click().catch(() => {});
        const up = await pg.waitForSelector(id('into-page'), { state: 'visible', timeout: 8000 }).then(() => true, () => false);
        if (up) await intoSettled(pg);
        const seen = up && (await headingInView());
        check(seen && seen.inView, `tend explore audit 61: at 320 px the link opens the page at its Everyday places heading (${JSON.stringify(seen)})`);
        await shot(pg, 'everyday-explore-into-320');
        await closeInto(pg);
        continue;
      }
      await pg.keyboard.press('Escape');
    }
  };
  await explorePanel('Jewelry and watches, Plants and gardening and Newsstands and kiosks.', 'longest');
  await pg.goto(navUrl);
  await pg.waitForSelector(id('layers'), { timeout: 30000 }).catch(() => {});
  await pg.waitForTimeout(2000);
  if (await openInto(pg)) {
    const on = await pg.evaluate(() => [...document.querySelectorAll('[data-testid=into-page] [data-testid^=everyday-kind-]')]
      .filter((e) => e.getAttribute('aria-checked') === 'true').map((e) => e.getAttribute('data-testid').slice('everyday-kind-'.length)));
    for (const k of on) await pick(pg, k);
    await closeInto(pg);
  }
  // With none picked the link says where to pick them (the owner's answer in person, 2026-12-20: "Change the words now").
  await explorePanel('No kinds picked yet.', 'none', `Pick them in ${INTO}.`);
  await c.close();
}

module.exports = { name: 'everyday', covers: ['EP1', 'EP2', 'EP3', 'EP4', 'EP5', 'EP6', 'EP7', 'EP9', 'OS1', 'OS5'], run };
