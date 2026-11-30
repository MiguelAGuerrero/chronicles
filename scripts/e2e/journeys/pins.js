// Pins (specs/pins, PN1-PN3, PN10-PN14, PN16, PN19, PN20, PN22, PN25, PN26, PN28): the walker's own marks on the maps, a pin kept
// from the long press's card, its card, Rename on Explore, Remove with Undo, and the maps that draw none. E2E_ONLY=pins runs it alone.
// The mark is the owner's approved candidate A (specs/pins/mark.png, the ink teardrop 26 by 34, its tip the point). Pictures: E2E_SHOTS.

const ACCENT = 'rgb(194, 65, 12)';
const idsOf = (pg) => pg.evaluate(() => document.querySelector('[data-pins]')?.getAttribute('data-pins') ?? null);
const countOf = async (pg) => {
  const s = await idsOf(pg);
  return s ? s.split('|').length : 0;
};
const marks = (pg) => pg.locator('[data-testid=own-pin]');
const box = (loc) => loc.boundingBox().catch(() => null);

/** A long press on the map's canvas at an offset from its centre, as a finger holds (700 ms). Returns where. */
async function press(pg, dx, dy) {
  const b = await box(pg.locator('canvas.maplibregl-canvas').last());
  return pressAt(pg, b.x + b.width / 2 + dx, b.y + b.height / 2 + dy);
}
async function pressAt(pg, x, y) {
  // The map ignores a long press within a second of the last one (its guard against the click that ends a press).
  await pg.waitForTimeout(1100);
  await pg.mouse.move(x, y);
  await pg.mouse.down();
  await pg.waitForTimeout(700);
  await pg.mouse.up();
  return { x, y };
}

/** Whether the buttons of a card are each 44 px tall, whole inside the window, and not wrapped (PN26). */
async function cardFits(pg, rootTestId, ids) {
  return pg.evaluate(({ root, list }) => {
    const r = document.querySelector(`[data-testid=${root}]`)?.getBoundingClientRect();
    if (!r) return { ok: false, why: 'no card' };
    const bad = [];
    for (const id of list) {
      const el = document.querySelector(`[data-testid=${root}] [data-testid=${id}]`);
      if (!el) { bad.push(`${id} missing`); continue; }
      const b = el.getBoundingClientRect();
      if (b.height < 44) bad.push(`${id} under 44 (${Math.round(b.height)})`);
      if (b.height > 60) bad.push(`${id} wraps (${Math.round(b.height)})`);
      if (b.left < 0 || b.right > window.innerWidth) bad.push(`${id} off screen`);
    }
    if (r.left < 0 || r.right > window.innerWidth || r.bottom > window.innerHeight) bad.push('card off screen');
    return { ok: bad.length === 0, why: bad.join('; '), card: { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) } };
  }, { root: rootTestId, list: ids });
}

/** Explore: the long press's card offers Pin this spot, a pin is drawn at once, merges, opens its card, renames, removes and comes back. */
async function explore(h) {
  const { exploreUrl, check, shot, freshPage } = h;
  const { c, pg } = await freshPage('pins-explore');
  await pg.setViewportSize({ width: 390, height: 844 });
  await pg.goto(exploreUrl);
  await pg.waitForSelector('[data-testid=atlas-carousel]', { timeout: 60000 }).catch(() => {});
  await pg.waitForTimeout(2500);

  // PN1: the card of a long press offers Pin this spot beside its other actions; one tap keeps a pin and closes the card.
  await press(pg, 30, -40);
  await pg.waitForSelector('[data-testid=atlas-spot]', { timeout: 8000 }).catch(() => {});
  const offered = await pg.locator('[data-testid=spot-pin]').count();
  const sb = await box(pg.locator('[data-testid=spot-pin]'));
  check(offered === 1 && !!sb && sb.height >= 44 && (await pg.locator('[data-testid=spot-maps]').count()) === 1 && (await pg.locator('[data-testid=walk-here]').count()) === 1
    && (await pg.locator('[data-testid=spot-pin]').innerText()) === 'Pin this spot',
    `PN1: the long press's card offers "Pin this spot" beside Walk here and Open in Maps, 44 px tall (${offered}, ${sb && Math.round(sb.height)})`);
  await shot(pg, 'pins-1-spot-card');
  check((await countOf(pg)) === 0 && (await idsOf(pg)) === '', 'PN13: Explore\'s map carries the data-pins attribute, empty with no pin kept');
  await pg.click('[data-testid=spot-pin]');
  await pg.waitForSelector('[data-testid=own-pin]', { timeout: 8000 }).catch(() => {});
  check((await pg.locator('[data-testid=atlas-spot]').count()) === 0 && (await countOf(pg)) === 1 && (await marks(pg).count()) === 1,
    'PN1, PN10: one tap keeps a pin, closes the card and draws the mark at once on the map the card was opened on');

  // PN11: the mark's shape, size and colour: an ink teardrop, 26 by 34, no text, never the accent; spoken as the pin.
  const look = await pg.evaluate(() => {
    const el = document.querySelector('[data-testid=own-pin]');
    const svg = el.querySelector('svg');
    const path = el.querySelector('svg path');
    const r = svg.getBoundingClientRect();
    const t = el.getBoundingClientRect();
    return {
      w: Math.round(r.width), h: Math.round(r.height), target: [Math.round(t.width), Math.round(t.height)],
      fill: getComputedStyle(path).fill, text: el.innerText.trim(), role: el.tagName, label: el.getAttribute('aria-label'),
      tipOffset: Math.round(t.bottom - r.bottom), tipX: Math.round((r.left + r.right) / 2 - (t.left + t.right) / 2),
    };
  });
  const rgb = (look.fill.match(/\d+/g) ?? []).map(Number);
  check(look.w === 26 && look.h === 34 && look.text === '' && look.fill !== ACCENT && rgb.length >= 3 && rgb.every((v) => v < 80) && look.tipOffset === 0 && look.tipX === 0,
    `PN11: the mark is a 26 by 34 ink teardrop with no text, never the accent, its tip at the point (${JSON.stringify(look)})`);
  check(look.target[0] >= 44 && look.target[1] >= 44 && /^Your spot, set .+\. Open$/.test(look.label ?? '') && look.role === 'BUTTON',
    `PN11, PN12: the mark is a 44 px target spoken as "Your spot, set …. Open" (${look.label})`);
  const dot = await box(marks(pg).first());
  await shot(pg, 'pins-2-explore-mark');

  // PN28: a long press on the pin opens its card and offers no Pin this spot, so no second pin is kept on it.
  const tip = await box(marks(pg).first());
  const hitAt = await pg.evaluate(({ x, y }) => { const e = document.elementFromPoint(x, y); return e ? `${e.tagName}.${(e.className || '').toString().slice(0, 40)}` : null; }, { x: tip.x + tip.width / 2, y: tip.y + tip.height + 6 });
  await pressAt(pg, tip.x + tip.width / 2, tip.y + tip.height + 6);
  await pg.waitForSelector('[data-testid=atlas-pin]', { timeout: 8000 }).catch(() => {});
  const pin28 = { card: await pg.locator('[data-testid=atlas-pin]').count(), spotPin: await pg.locator('[data-testid=spot-pin]').count(), spot: await pg.locator('[data-testid=atlas-spot]').count(), pins: await countOf(pg), hitAt, tip };
  check(pin28.card === 1 && pin28.spotPin === 0 && pin28.pins === 1,
    `PN28: a long press on a pin opens that pin's card and offers no Pin this spot, and keeps no second pin (${JSON.stringify(pin28)})`);
  await pg.click('[data-testid=pin-close]');

  // PN1: a second tap keeps no second pin: a double tap on Pin this spot keeps one.
  const B = await press(pg, -100, 60);
  await pg.waitForSelector('[data-testid=spot-pin]', { timeout: 8000 }).catch(() => {});
  await pg.dblclick('[data-testid=spot-pin]').catch(() => {});
  await pg.waitForTimeout(900);
  check((await countOf(pg)) === 2, `PN1: a double tap on Pin this spot keeps one pin, not two (${await countOf(pg)} pins in all)`);

  // PN12: a pin close to another draws as one mark, no count; a tap on the merged mark zooms until they come apart.
  await press(pg, 30 + 34, -40);
  await pg.waitForSelector('[data-testid=spot-pin]', { timeout: 8000 }).catch(() => {});
  await pg.click('[data-testid=spot-pin]');
  await pg.waitForFunction(() => (document.querySelector('[data-pins]')?.getAttribute('data-pins') ?? '').split('|').length === 3, null, { timeout: 8000 }).catch(() => {});
  await pg.waitForTimeout(500);
  const merged = pg.locator('[data-testid=own-pin][aria-label^="Your spots"]');
  const idsBefore = await idsOf(pg);
  check((await countOf(pg)) === 3 && (await marks(pg).count()) === 2 && (await merged.count()) === 1 && !/\d/.test((await merged.innerText()) || ''),
    `PN12: two close pins draw as one mark, said "Your spots", no count; the third stands alone (${await marks(pg).count()} marks for ${await countOf(pg)} pins)`);
  await shot(pg, 'pins-3-merged');
  await merged.click();
  await pg.waitForFunction(() => document.querySelectorAll('[data-testid=own-pin]').length === 3, null, { timeout: 8000 }).catch(() => {});
  check((await marks(pg).count()) === 3 && (await idsOf(pg)) === idsBefore && (await pg.locator('[data-testid=atlas-pin]').count()) === 0,
    `PN12: a tap on a merged mark zooms until its pins come apart, and opens no card (${await marks(pg).count()} marks)`);

  // PN16: a tap on a single pin opens its card: Your spot, when it was set, a way to go, Open in Maps, Rename (Explore), Remove, Close.
  await marks(pg).last().click();
  await pg.waitForSelector('[data-testid=atlas-pin]', { timeout: 8000 }).catch(() => {});
  const card = await pg.evaluate(() => ({
    title: document.querySelector('[data-testid=pin-title]')?.textContent, set: document.querySelector('[data-testid=pin-set]')?.textContent,
    go: document.querySelector('[data-testid=pin-go]')?.textContent, maps: document.querySelector('[data-testid=pin-maps]')?.textContent,
    rename: !!document.querySelector('[data-testid=pin-rename]'), remove: !!document.querySelector('[data-testid=pin-remove]'), close: !!document.querySelector('[data-testid=pin-close]'),
    photo: !!document.querySelector('[data-testid=atlas-pin] img'), digits: /\d/.test(document.querySelector('[data-testid=pin-title]')?.textContent ?? ''),
  }));
  check(card.title === 'Your spot' && /^Set /.test(card.set ?? '') && card.go === 'Walk here' && /Open in Maps/.test(card.maps ?? '') && card.rename && card.remove && card.close && !card.photo && !card.digits,
    `PN16: a pin's card has Your spot, its set line, Walk here, Open in Maps, Rename, Remove and Close (${JSON.stringify(card)})`);
  const fits = await cardFits(pg, 'atlas-pin', ['pin-go', 'pin-maps', 'pin-rename', 'pin-remove', 'pin-close']);
  check(fits.ok, `PN26: at 390 px every action of the card fits, 44 px tall and not wrapped (${fits.why || JSON.stringify(fits.card)})`);
  await shot(pg, 'pins-4-explore-card');

  // PN19: Rename on Explore: the field is 16 px or more, Cancel keeps the old name, Done keeps the new.
  await pg.click('[data-testid=pin-rename]');
  await pg.waitForSelector('[data-testid=pin-name]', { timeout: 5000 }).catch(() => {});
  const fs = await pg.evaluate(() => parseFloat(getComputedStyle(document.querySelector('[data-testid=pin-name]')).fontSize));
  await pg.fill('[data-testid=pin-name]', 'Grandma bench');
  await pg.click('[data-testid=pin-rename-cancel]');
  const afterCancel = await pg.locator('[data-testid=pin-title]').textContent().catch(() => '');
  await pg.click('[data-testid=pin-rename]');
  await pg.fill('[data-testid=pin-name]', 'Grandma bench');
  await shot(pg, 'pins-5-rename');
  await pg.click('[data-testid=pin-rename-done]');
  await pg.waitForSelector('[data-testid=pin-title]', { timeout: 5000 }).catch(() => {});
  const afterDone = await pg.locator('[data-testid=pin-title]').textContent().catch(() => '');
  await pg.click('[data-testid=pin-close]');
  await pg.waitForTimeout(400);
  const named = await pg.locator('[data-testid=own-pin][aria-label^="Grandma bench"]').count();
  check(fs >= 16 && afterCancel === 'Your spot' && afterDone === 'Grandma bench' && named === 1,
    `PN19: Rename's field is ${fs} px, Cancel keeps the old name (${afterCancel}), Done keeps the new (${afterDone}), the mark says it (${named})`);

  // PN20: Remove hides the pin at once, the Undo pill brings back the same pin, and the card has no second end button.
  await pg.locator('[data-testid=own-pin][aria-label^="Grandma bench"]').click();
  await pg.waitForSelector('[data-testid=pin-remove]', { timeout: 5000 }).catch(() => {});
  const ends = await pg.evaluate(() => [...document.querySelectorAll('[data-testid=atlas-pin] button, [data-testid=atlas-pin] [role=button]')].map((e) => e.textContent.trim()));
  await pg.click('[data-testid=pin-remove]');
  await pg.waitForSelector('[data-testid=undo-toast]', { timeout: 5000 }).catch(() => {});
  check((await countOf(pg)) === 2 && (await marks(pg).count()) === 2 && (await pg.locator('[data-testid=undo-toast]').count()) === 1 && !ends.some((t) => /delete|forget|erase/i.test(t)),
    `PN20: Remove hides the pin at once and the Undo pill stands (${await marks(pg).count()} marks; card buttons ${JSON.stringify(ends)})`);
  await shot(pg, 'pins-6-removed');
  await pg.click('[data-testid=undo]');
  await pg.waitForTimeout(700);
  check((await countOf(pg)) === 3 && (await idsOf(pg)) === idsBefore && (await pg.locator('[data-testid=own-pin][aria-label^="Grandma bench"]').count()) === 1,
    'PN20: Undo brings back the same pin, with its name');

  // The wording and the other maps: no list, count or notification; Chronicle's and the replay's maps carry no pin.
  check(dot !== null, 'PN11: the mark was measured');
  await pg.setViewportSize({ width: 320, height: 640 });
  await pg.waitForTimeout(800);
  await marks(pg).last().click().catch(() => {});
  await pg.waitForSelector('[data-testid=atlas-pin]', { timeout: 5000 }).catch(() => {});
  const fits320 = await cardFits(pg, 'atlas-pin', ['pin-go', 'pin-maps', 'pin-rename', 'pin-remove', 'pin-close']);
  check(fits320.ok, `PN26: at 320 px every action of the card fits, 44 px tall and not wrapped (${fits320.why || JSON.stringify(fits320.card)})`);
  await shot(pg, 'pins-7-explore-card-320');
  await c.close();
}

/** The walk and the ready map: a pin kept on a recording walk, beside a moment's pin, its card without Rename, and the ready map's card. */
async function walkAndReady(h) {
  const { navUrl, url, BASE, at, check, shot, freshPage, toStop } = h;
  const { c, pg } = await freshPage('pins-walk');
  await pg.setViewportSize({ width: 390, height: 844 });
  await pg.goto(navUrl);
  await pg.waitForSelector('[data-testid=start]', { timeout: 60000 });
  await pg.waitForTimeout(2000);

  // PN13: the ready map carries the attribute, with no pin kept yet.
  check((await idsOf(pg)) === '', 'PN13: the ready map carries the data-pins attribute, empty with no pin kept');

  // A moment made before Start sits at your place: a pin on the ready map, for the mark to stand beside (PN14).
  await pg.click('[data-testid=moment-note]');
  await pg.fill('[data-testid=note-input]', 'Before the walk');
  await pg.click('[data-testid=note-done]');
  await pg.waitForTimeout(1200);
  const momentPin = pg.locator('button[data-ids]:not([data-testid=own-pin])');
  await momentPin.first().waitFor({ timeout: 15000 }).catch(() => {});

  // PN2: a long press on the ready map sets the destination and offers no Pin this spot.
  await press(pg, -90, -150);
  await pg.waitForSelector('[data-testid=ready-dest]', { timeout: 6000 }).catch(() => {});
  check((await pg.locator('[data-testid=spot-pin]').count()) === 0 && (await pg.locator('text=Pin this spot').count()) === 0 && (await pg.locator('[data-testid=ready-dest]').count()) === 1,
    'PN2: a long press on the ready map sets the destination and offers no "Pin this spot"');

  await pg.click('[data-testid=start]');
  await pg.waitForURL((u) => u.pathname === `${BASE}/walk`, { timeout: 15000 });
  const s0 = at(0, 0);
  await c.setGeolocation({ longitude: s0[0], latitude: s0[1] + 0.000002, accuracy: 6 });
  await pg.waitForSelector('[data-testid=cap-photo]', { timeout: 30000 });
  await pg.waitForTimeout(2500);

  // PN1: on a recording walk, the long press's card offers Pin this spot; the pin is drawn at once.
  const mb = await box(momentPin.first());
  check(!!mb, 'PN14: the moment made before Start is a pin on the walk map');
  // 20 px under the moment pin's foot: inside the mark's 26 px reach, outside the moment pin's own target.
  const footX = mb.x + mb.width / 2;
  const footY = mb.y + mb.height + 14;
  await pg.mouse.move(footX, footY);
  await pg.mouse.down();
  await pg.waitForTimeout(700);
  await pg.mouse.up();
  await pg.waitForSelector('[data-testid=spot-pin]', { timeout: 8000 }).catch(() => {});
  const wOffered = await pg.locator('[data-testid=spot-pin]').count();
  check(wOffered === 1 && (await pg.locator('[data-testid=go-here]').count()) === 1 && (await pg.locator('[data-testid=spot-handoff]').count()) === 1,
    `PN1: on a recording walk the long press's card offers "Pin this spot" beside Route here and Open in Maps (${wOffered})`);
  await shot(pg, 'pins-8-walk-spot-card');
  await pg.click('[data-testid=spot-pin]');
  await pg.waitForSelector('[data-testid=own-pin]', { timeout: 8000 }).catch(() => {});
  await pg.waitForTimeout(500);
  check((await pg.locator('[data-testid=spot-pin]').count()) === 0 && (await countOf(pg)) === 1 && (await marks(pg).count()) === 1,
    'PN1, PN10: on the walk, one tap keeps a pin, closes the card and draws the mark at once');

  // PN14: the mark stands beside the moment's pin; each takes its own tap; neither covers the dot or the stack.
  const own = await box(marks(pg).first());
  const mom = await box(momentPin.first());
  const dbg = await marks(pg).first().evaluate((e) => `beside=${e.dataset.beside}`);
  const hit = await pg.evaluate(({ o, m }) => {
    const at = (b, dy) => document.elementFromPoint(b.x + b.width / 2, b.y + dy);
    const ownHit = at(o, o.height - 12)?.closest('[data-testid=own-pin]') ? 'own' : (at(o, o.height - 12)?.closest('button[data-ids]') ? 'moment' : 'other');
    const momHit = at(m, m.height / 2 - 4)?.closest('[data-testid=own-pin]') ? 'own' : (at(m, m.height / 2 - 4)?.closest('button[data-ids]') ? 'moment' : 'other');
    return { ownHit, momHit };
  }, { o: own, m: mom });
  // The walker's puck is a 100 px box with the dot at its middle: the dot is its middle 16 px.
  const puck = await box(pg.locator('[data-testid=walker-puck]'));
  const dotBox = puck && { x: puck.x + puck.width / 2 - 8, y: puck.y + puck.height / 2 - 8, width: 16, height: 16 };
  const stackBox = await box(pg.locator('[data-testid=cap-photo]'));
  const overlap = (a, b) => !!a && !!b && a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
  check(own.x + own.width / 2 - (mom.x + mom.width / 2) >= 20 && hit.ownHit === 'own' && hit.momHit === 'moment',
    `PN14: the mark stands beside the moment's pin, each taking its own tap (dbg ${dbg}; own ${JSON.stringify(own)}, moment ${JSON.stringify(mom)}, ${JSON.stringify(hit)})`);
  // The mark's drawn 26 by 34 sits in its 44 px target, bottom centre: it covers neither the walker's dot nor the stack.
  const drawn = { x: own.x + 9, y: own.y + own.height - 34, width: 26, height: 34 };
  check(!overlap(drawn, stackBox) && !overlap(drawn, dotBox),
    `PN14: the mark covers neither the walker's dot nor the capture stack (${JSON.stringify(drawn)}, dot ${JSON.stringify(dotBox)})`);
  await shot(pg, 'pins-9-walk-beside-moment');

  // PN16, PN19: a tap on the mark opens its card, with Route here and no Rename; the stack stays one tap away (PN3, PN26).
  await marks(pg).first().click();
  await pg.waitForSelector('[data-testid=walk-pin]', { timeout: 8000 }).catch(() => {});
  const stackIds = ['cap-photo', 'cap-voice', 'cap-note'];
  const readyStack = ['moment-photo', 'moment-voice', 'moment-note'];
  const stackVisible = async () => {
    const out = [];
    for (const id of stackIds) {
      const b = await box(pg.locator(`[data-testid=${id}]`).filter({ visible: true }).first());
      out.push(b);
    }
    return out;
  };
  const wcard = await pg.evaluate(() => ({
    title: document.querySelector('[data-testid=pin-title]')?.textContent, go: document.querySelector('[data-testid=pin-go]')?.textContent,
    rename: !!document.querySelector('[data-testid=pin-rename]'), maps: !!document.querySelector('[data-testid=pin-maps]'), remove: !!document.querySelector('[data-testid=pin-remove]'),
    layers: !!document.querySelector('[data-testid=layers]'),
  }));
  const wfits = await cardFits(pg, 'walk-pin', ['pin-go', 'pin-maps', 'pin-remove', 'pin-close']);
  const cb = await box(pg.locator('[data-testid=walk-pin]'));
  const stack = await stackVisible();
  check(wcard.title === 'Your spot' && wcard.go === 'Route here' && !wcard.rename && wcard.maps && wcard.remove,
    `PN16, PN19: the walk's pin card has Route here, Open in Maps and Remove, and no Rename (${JSON.stringify(wcard)})`);
  check(wfits.ok && stack.every((b) => !!b && !overlap(b, cb)) && !wcard.layers,
    `PN3, PN26: at 390 px the walk's card fits, meets none of the capture stack and hides the Layers button, the stack still shown (${wfits.why || JSON.stringify(cb)}; ${JSON.stringify(stack)})`);
  await shot(pg, 'pins-10-walk-card');
  await pg.setViewportSize({ width: 320, height: 640 });
  await pg.waitForTimeout(800);
  const wfits320 = await cardFits(pg, 'walk-pin', ['pin-go', 'pin-maps', 'pin-remove', 'pin-close']);
  const cb320 = await box(pg.locator('[data-testid=walk-pin]'));
  const stack320 = await stackVisible();
  check(wfits320.ok && stack320.every((b) => !!b && !overlap(b, cb320)),
    `PN3, PN26: at 320 px the walk's card fits and meets none of the capture stack (${wfits320.why || JSON.stringify(cb320)}; ${JSON.stringify(stack320)})`);
  await shot(pg, 'pins-11-walk-card-320');
  await pg.setViewportSize({ width: 390, height: 844 });
  await pg.waitForTimeout(600);
  await pg.click('[data-testid=pin-close]').catch(() => {});

  // PN28: a long press on the pin, on the walk, opens its card and offers no Pin this spot.
  const own2 = await box(marks(pg).first());
  await pg.mouse.move(own2.x + own2.width / 2, own2.y + own2.height + 6);
  await pg.mouse.down();
  await pg.waitForTimeout(700);
  await pg.mouse.up();
  await pg.waitForSelector('[data-testid=walk-pin]', { timeout: 8000 }).catch(() => {});
  check((await pg.locator('[data-testid=walk-pin]').count()) === 1 && (await pg.locator('[data-testid=spot-pin]').count()) === 0 && (await countOf(pg)) === 1,
    'PN28: a long press on a pin on the walk opens its card and offers no Pin this spot');
  await pg.click('[data-testid=pin-close]').catch(() => {});

  // PN14, PN20: the pin under a moment's pin is removable from its own card; Undo brings it back.
  await marks(pg).first().click();
  await pg.waitForSelector('[data-testid=pin-remove]', { timeout: 5000 }).catch(() => {});
  const idsBefore = await idsOf(pg);
  await pg.click('[data-testid=pin-remove]');
  await pg.waitForSelector('[data-testid=undo-toast]', { timeout: 5000 }).catch(() => {});
  check((await countOf(pg)) === 0 && (await marks(pg).count()) === 0 && (await pg.locator('[data-testid=undo-toast]').count()) === 1,
    'PN14, PN20: the pin beside a moment\'s pin is removed from its card, at once, with the Undo pill');
  await pg.click('[data-testid=undo]');
  await pg.waitForTimeout(700);
  check((await idsOf(pg)) === idsBefore && (await marks(pg).count()) === 1, 'PN20: on the walk, Undo brings back the same pin');
  await pg.waitForTimeout(500);

  // The walk ends; the ready map draws the pin, opens its card with Route here as the destination and no Rename (PN16, PN17, PN19).
  await toStop(pg);
  const sb = await box(pg.locator('[data-testid=stop]'));
  await pg.mouse.move(sb.x + sb.width / 2, sb.y + sb.height / 2);
  await pg.mouse.down();
  await pg.waitForTimeout(1500);
  await pg.mouse.up();
  await pg.waitForTimeout(2500);
  await pg.goto(navUrl);
  await pg.waitForSelector('[data-testid=start]', { timeout: 60000 });
  await pg.waitForSelector('[data-testid=own-pin]', { timeout: 20000 }).catch(() => {});
  await pg.waitForTimeout(800);
  check((await countOf(pg)) === 1 && (await marks(pg).count()) === 1, `PN13: the ready map draws the pin kept on the walk (${await countOf(pg)})`);
  await shot(pg, 'pins-12-ready-mark');
  await marks(pg).first().click();
  await pg.waitForSelector('[data-testid=ready-pin]', { timeout: 8000 }).catch(() => {});
  const rcard = await pg.evaluate(() => ({
    title: document.querySelector('[data-testid=pin-title]')?.textContent, go: document.querySelector('[data-testid=pin-go]')?.textContent,
    rename: !!document.querySelector('[data-testid=pin-rename]'), layers: !!document.querySelector('[data-testid=layers]'),
  }));
  const rfits = await cardFits(pg, 'ready-pin', ['pin-go', 'pin-maps', 'pin-remove', 'pin-close']);
  const rb = await box(pg.locator('[data-testid=ready-pin]'));
  const rstack = await Promise.all(readyStack.map((id) => box(pg.locator(`[data-testid=${id}]`).filter({ visible: true }).first())));
  check(rcard.title === 'Your spot' && rcard.go === 'Route here' && !rcard.rename && rfits.ok && !rcard.layers && rstack.every((b) => !!b && !overlap(b, rb)),
    `PN16, PN19, PN26: the ready map's pin card has no Rename, fits at 390 px and meets none of the capture stack (${JSON.stringify(rcard)}; ${rfits.why || JSON.stringify(rb)})`);
  await shot(pg, 'pins-13-ready-card');
  await pg.click('[data-testid=pin-go]');
  await pg.waitForSelector('[data-testid=ready-dest]', { timeout: 6000 }).catch(() => {});
  check(/^To Your spot/.test(await pg.locator('[data-testid=ready-dest]').innerText().catch(() => '')) && (await pg.locator('[data-testid=ready-pin]').count()) === 0,
    'PN17: on the ready map the pin\'s way to go sets it as the destination, under "Your spot", and closes the card');
  // PN20 on the ready map.
  await marks(pg).first().click();
  await pg.waitForSelector('[data-testid=pin-remove]', { timeout: 5000 }).catch(() => {});
  await pg.click('[data-testid=pin-remove]');
  await pg.waitForSelector('[data-testid=undo-toast]', { timeout: 5000 }).catch(() => {});
  check((await countOf(pg)) === 0 && (await marks(pg).count()) === 0, 'PN20: on the ready map Remove hides the pin at once, with the Undo pill');
  await pg.click('[data-testid=undo]');
  await pg.waitForTimeout(600);
  check((await marks(pg).count()) === 1, 'PN20: on the ready map Undo brings the pin back');

  // PN13: Chronicle's tab and the day carry no pin attribute (a map there draws none).
  await pg.goto(url);
  await pg.waitForTimeout(2500);
  check((await pg.locator('[data-pins]').count()) === 0 && (await pg.locator('[data-testid=own-pin]').count()) === 0, 'PN13: Chronicle\'s tab carries no pin id and draws no mark');
  await c.close();
}

async function run(h) {
  const { check } = h;
  await explore(h);
  await walkAndReady(h);
  // The rest hold by their unit tests (guards read the source: src/lib/__tests__/my-pins/isolation.test.ts, decision.test.ts) and wait on the pictures:
  check.todo(false, 'PN11: the mark told from the eight look-alikes in one picture at 390 px (the pictures of this run; the parent\'s ux-reviewer and steward judge them)');
  check.todo(false, 'PN22: the outing page\'s map carries no pin id and its copy says nothing of "on your way", "along", "near" or "passes" about a pin (a unit guard holds it; the journey needs a planned outing)');
  check.todo(false, 'PN25: a long press on a "?" offers Route here and no Pin this spot (a unit test holds it; this world has no "?" to press)');
}

module.exports = {
  name: 'pins',
  covers: [
    'src/lib/myPins/**',
    'src/components/{MyPinView,PinActions}.tsx',
    'src/components/map/{types,WalkMap.web,WalkMap.native}.ts*',
    'src/components/walk/useReady.tsx',
    'src/app/(tabs)/explore.tsx',
    'src/app/walk.tsx',
  ],
  run,
};
