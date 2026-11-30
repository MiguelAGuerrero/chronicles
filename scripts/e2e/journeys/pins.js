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
  // PN21: a pin that cannot be kept says so and the same button tries again; the store refuses a write while window.__failPin is set.
  await c.addInitScript(() => {
    window.__failPin = false;
    for (const m of ['add', 'put']) {
      const was = IDBObjectStore.prototype[m];
      IDBObjectStore.prototype[m] = function (...a) {
        if (window.__failPin && this.name === 'pin') throw new DOMException('refused', 'AbortError');
        return was.apply(this, a);
      };
    }
  });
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
  check((await pg.locator('[data-testid=spot-pin] [data-testid=pin-glyph]').count()) === 1,
    'pins ui 5: Pin this spot carries the pin\'s own small glyph before its label, as Open in Maps carries its arrow');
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
  await pg.setViewportSize({ width: 320, height: 640 });
  await pg.waitForTimeout(900);
  await shot(pg, 'pins-3b-merged-320');
  await pg.setViewportSize({ width: 390, height: 844 });
  await pg.waitForTimeout(900);
  await merged.click();
  await pg.waitForFunction(() => document.querySelectorAll('[data-testid=own-pin]').length === 3, null, { timeout: 8000 }).catch(() => {});
  check((await marks(pg).count()) === 3 && (await idsOf(pg)) === idsBefore && (await pg.locator('[data-testid=atlas-pin]').count()) === 0,
    `PN12: a tap on a merged mark zooms until its pins come apart, and opens no card (${await marks(pg).count()} marks)`);

  await shot(pg, 'pins-3c-zoomed-apart');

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
  check((await pg.locator('[data-testid=locate]:visible').count()) === 0 && (await pg.locator('[data-testid=atlas-move-map]:visible').count()) === 0,
    'pins ui 1: with a pin card open on Explore the Locate and Move map buttons step aside, so nothing sits under Close');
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
  await pg.waitForTimeout(3000);
  const rest = await pg.evaluate(() => { let a = document.querySelector('[data-testid=undo-toast]'); let o = 1; while (a && a !== document.body) { o = Math.min(o, Number(getComputedStyle(a).opacity)); a = a.parentElement; } const u = document.querySelector('[data-testid=undo]')?.getBoundingClientRect(); return { o, undo: !!u && u.width >= 44 && u.height >= 44 }; });
  check(rest.o === 1 && rest.undo, `pins ui 7: three seconds on, the Undo pill is fully opaque with a 44 px Undo within reach (${JSON.stringify(rest)})`);
  await shot(pg, 'pins-6b-removed-at-rest');
  await pg.click('[data-testid=undo]');
  await pg.waitForTimeout(700);
  check((await countOf(pg)) === 3 && (await idsOf(pg)) === idsBefore && (await pg.locator('[data-testid=own-pin][aria-label^="Grandma bench"]').count()) === 1,
    'PN20: Undo brings back the same pin, with its name');

  // pins audit 4: Remove a pin, then long-press its spot and Pin this spot: the new pin is kept and the waiting removal is stored with no
  // pill, toast or line of its own (the owner: "just auto undo, auto dismissed the undo, not notification").
  {
    const named = pg.locator('[data-testid=own-pin][aria-label^="Grandma bench"]');
    const tip = await box(named.first());
    const idsAll = await idsOf(pg);
    await named.first().click();
    await pg.waitForSelector('[data-testid=pin-remove]', { timeout: 5000 }).catch(() => {});
    await pg.click('[data-testid=pin-remove]');
    await pg.waitForSelector('[data-testid=undo-toast]', { timeout: 5000 }).catch(() => {});
    await pressAt(pg, tip.x + tip.width / 2, tip.y + tip.height - 2);
    await pg.waitForSelector('[data-testid=spot-pin]', { timeout: 8000 }).catch(() => {});
    const offeredAgain = await pg.locator('[data-testid=spot-pin]').count();
    await pg.click('[data-testid=spot-pin]').catch(() => {});
    await pg.waitForTimeout(1200);
    const after = await idsOf(pg);
    const changed = idsAll.split('|').filter((i) => !after.split('|').includes(i));
    check(offeredAgain === 1 && (await countOf(pg)) === 3 && changed.length === 1 && (await pg.locator('[data-testid=undo-toast]').count()) === 0 && (await pg.locator('[data-testid=spot-pin-failed]').count()) === 0,
      `pins audit 4: a pin placed on one waiting in Undo is kept (3 pins, the removed id gone), and the pill goes quietly (offered ${offeredAgain}, ${await countOf(pg)} pins, removed ${changed.length}, pill ${await pg.locator('[data-testid=undo-toast]').count()})`);
  }

  // The wording and the other maps: no list, count or notification; Chronicle's and the replay's maps carry no pin.
  check(dot !== null, 'PN11: the mark was measured');
  await pg.setViewportSize({ width: 320, height: 640 });
  await pg.waitForTimeout(800);
  await marks(pg).last().click().catch(() => {});
  await pg.waitForSelector('[data-testid=atlas-pin]', { timeout: 5000 }).catch(() => {});
  const fits320 = await cardFits(pg, 'atlas-pin', ['pin-go', 'pin-maps', 'pin-rename', 'pin-remove', 'pin-close']);
  check(fits320.ok, `PN26: at 320 px every action of the card fits, 44 px tall and not wrapped (${fits320.why || JSON.stringify(fits320.card)})`);
  await shot(pg, 'pins-7-explore-card-320');
  const clash = await pg.evaluate(() => {
    const card = document.querySelector('[data-testid=atlas-pin]')?.getBoundingClientRect();
    const hit = (id) => { const e = [...document.querySelectorAll(`[data-testid=${id}]`)].find((x) => x.getBoundingClientRect().width > 0); const b = e?.getBoundingClientRect(); return !!(card && b && b.left < card.right && b.right > card.left && b.top < card.bottom && b.bottom > card.top); };
    return ['atlas-title-card', 'outing-entry', 'scale-bar', 'atlas-move-map', 'locate', 'compass', 'layers'].filter(hit);
  });
  check(clash.length === 0, `pins ui 2: at 320 by 640 the pin card covers none of Explore's controls, the scale bar or the title (${clash.join(',') || 'none'})`);
  // pins ui 2: a long name stops at two lines with an ellipsis and every button stays whole; Rename's field at 320.
  await pg.click('[data-testid=pin-rename]');
  await pg.waitForSelector('[data-testid=pin-name]', { timeout: 5000 }).catch(() => {});
  await pg.fill('[data-testid=pin-name]', 'Grandma bench at the corner of the old orchard by the river bend, left of the gate');
  await shot(pg, 'pins-7b-rename-320');
  await pg.click('[data-testid=pin-rename-done]');
  await pg.waitForSelector('[data-testid=pin-title]', { timeout: 5000 }).catch(() => {});
  await pg.waitForTimeout(500);
  const longFits = await cardFits(pg, 'atlas-pin', ['pin-go', 'pin-maps', 'pin-rename', 'pin-remove', 'pin-close']);
  const titleH = await pg.evaluate(() => Math.round(document.querySelector('[data-testid=pin-title]').getBoundingClientRect().height));
  check(longFits.ok && titleH <= 44, `pins ui 2: an 80-character name stops at two lines and the buttons still fit at 320 (title ${titleH} px; ${longFits.why || 'fits'})`);
  await shot(pg, 'pins-7c-long-name-320');
  await pg.click('[data-testid=pin-close]');
  // PN1, PN21 at 320: the long press's card with Pin this spot, a failed keep with its words and the same button as Retry.
  await press(pg, -60, 20);
  await pg.waitForSelector('[data-testid=spot-pin]', { timeout: 8000 }).catch(() => {});
  const spot320 = await pg.evaluate(() => { const r = (id) => document.querySelector(`[data-testid=${id}]`)?.getBoundingClientRect(); const b = r('spot-pin'); const m = r('spot-maps'); const look = r('look-here'); const walkHere = r('walk-here'); const lines = (id) => { const e = document.querySelector(`[data-testid=${id}]`); return e ? [...e.querySelectorAll('div')].filter((d) => d.children.length === 0 && d.textContent.trim()).map((d) => Math.round(d.getBoundingClientRect().height)) : []; }; return { pin: b && [Math.round(b.width), Math.round(b.height), Math.round(b.right)], maps: m && [Math.round(m.width), Math.round(m.height)], text: [...lines('spot-pin'), ...lines('spot-maps')], first: [...lines('look-here'), ...lines('walk-here')], firstBoxes: [look && Math.round(look.width), walkHere && Math.round(walkHere.width)], w: window.innerWidth }; });
  check(!!spot320.pin && spot320.pin[1] <= 56 && spot320.pin[1] >= 44 && spot320.pin[2] <= spot320.w && !!spot320.maps && spot320.maps[1] <= 56 && spot320.text.length > 0 && spot320.text.every((t) => t <= 20),
    `PN1, PN26: at 320 the long press's card keeps Pin this spot and Open in Maps whole, 44 px tall and not wrapped (${JSON.stringify(spot320)})`);
  check(spot320.first.length === 2 && spot320.first.every((t) => t <= 20), `pins ui 13: at 320 "What's here?" and "Walk here" on the long press's card stay on one line (${JSON.stringify(spot320.first)}, boxes ${JSON.stringify(spot320.firstBoxes)})`);
  await shot(pg, 'pins-7d-spot-card-320');
  await shot(pg, 'pins-7d-spot-card-320-b');
  const before = await countOf(pg);
  await pg.evaluate(() => { window.__failPin = true; });
  await pg.click('[data-testid=spot-pin]');
  await pg.waitForSelector('[data-testid=spot-pin-failed]', { timeout: 6000 }).catch(() => {});
  const failedText = await pg.locator('[data-testid=spot-pin-failed]').innerText().catch(() => '');
  const retryLabel = await pg.locator('[data-testid=spot-pin]').innerText().catch(() => '');
  await shot(pg, 'pins-7e-pin-failed-320');
  await shot(pg, 'pins-7e-pin-failed-320-b');
  check(/Couldn.t pin that/.test(failedText) && retryLabel.trim() === 'Retry' && (await countOf(pg)) === before, `PN21: a pin that could not be kept says so and keeps the card with Retry, which does not repeat the line's "Try again" (pins ui 14) (${failedText} | ${retryLabel})`);
  await pg.evaluate(() => { window.__failPin = false; });
  await pg.click('[data-testid=spot-pin]');
  await pg.waitForFunction((n) => (document.querySelector('[data-pins]')?.getAttribute('data-pins') ?? '').split('|').length === n + 1, before, { timeout: 8000 }).catch(() => {});
  check((await countOf(pg)) === before + 1 && (await pg.locator('[data-testid=atlas-spot]').count()) === 0, 'PN21: Try again keeps the pin and closes the card');
  // PN17: from a pin too far to start from, Walk here asks the way the long press does: Start now / When I get there (the picture the
  // review needed, at 390 and 320). The map is zoomed out to about 12 so a press is a few kilometres from you.
  await pg.setViewportSize({ width: 390, height: 844 });
  await pg.waitForTimeout(900);
  await pg.locator('canvas.maplibregl-canvas').last().focus();
  for (let i = 0; i < 8; i++) {
    const z = await pg.evaluate(() => Number(document.querySelector('[data-zoom]')?.getAttribute('data-zoom') ?? '16'));
    if (z < 13) break;
    await pg.keyboard.press('Minus');
    await pg.waitForTimeout(800);
  }
  const farBefore = await countOf(pg);
  await press(pg, 170, -190);
  await pg.waitForSelector('[data-testid=spot-pin]', { timeout: 8000 }).catch(() => {});
  await pg.click('[data-testid=spot-pin]').catch(() => {});
  await pg.waitForFunction((n) => (document.querySelector('[data-pins]')?.getAttribute('data-pins') ?? '').split('|').length === n + 1, farBefore, { timeout: 8000 }).catch(() => {});
  await pg.waitForTimeout(500);
  const centres = await marks(pg).evaluateAll((els) => els.map((e) => { const r = e.getBoundingClientRect(); return r.x + r.width / 2; }));
  await marks(pg).nth(centres.indexOf(Math.max(...centres))).click();
  await pg.waitForSelector('[data-testid=pin-go]', { timeout: 8000 }).catch(() => {});
  await pg.click('[data-testid=pin-go]').catch(() => {});
  await pg.waitForSelector('[data-testid=spot-walk-later]', { timeout: 8000 }).catch(() => {});
  const far = {
    later: await pg.locator('[data-testid=spot-walk-later]').count(), now: await pg.locator('[data-testid=spot-walk-now]').count(),
    ways: await pg.locator('text=/^Ways to /').count(), card: await pg.locator('[data-testid=atlas-pin]').count(),
    look: await pg.locator('[data-testid=look-here]').count(), name: await pg.locator('[data-testid=spot-ask-name]').innerText().catch(() => ''),
  };
  check(far.later === 1 && far.ways === 0 && far.card === 0 && far.look === 0 && far.name === 'Your spot' && (await countOf(pg)) === farBefore + 1,
    `PN17, pins audit 11: Walk here on a pin too far to start from asks "When I get there" (and Start now where it can), under the pin's name, with no "What's here?", starts no route and keeps the pin (${JSON.stringify(far)})`);
  await shot(pg, 'pins-3a-far-question-390-b');
  await pg.setViewportSize({ width: 320, height: 640 });
  await pg.waitForTimeout(900);
  const farFit = await pg.evaluate(() => [...document.querySelectorAll('[data-testid=atlas-spot] [data-testid]')].map((e) => { const b = e.getBoundingClientRect(); return b.width > 0 && (b.left < 0 || b.right > window.innerWidth); }).some(Boolean));
  check(!farFit, 'PN26: at 320 the far question stays inside the screen');
  await shot(pg, 'pins-7f-far-question-320-b');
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
  await pg.setViewportSize({ width: 320, height: 640 });
  await pg.waitForTimeout(800);
  await shot(pg, 'pins-8b-walk-spot-card-320');
  await pg.setViewportSize({ width: 390, height: 844 });
  await pg.waitForTimeout(800);
  check((await pg.locator('[data-testid=spot-pin] [data-testid=pin-glyph]').count()) === 1, 'pins ui 5: on the walk Pin this spot carries the pin glyph too');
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
  // PN11: the mark's drawn shape is told from every other marker on this map by size: no other marker is 26 by 34.
  const sizes = await pg.evaluate(() => [...document.querySelectorAll('button[data-ids]:not([data-testid=own-pin]), [data-testid=walker-puck] svg, [data-testid=memory-pin]')].map((e) => { const r = e.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; }));
  check(sizes.length >= 1 && sizes.every(([w, hh]) => !(Math.abs(w - 26) <= 2 && Math.abs(hh - 34) <= 2)), `PN11: no other marker on the walk map is the mark's 26 by 34 (${JSON.stringify(sizes)})`);
  await pg.setViewportSize({ width: 320, height: 640 });
  await pg.waitForTimeout(900);
  await shot(pg, 'pins-9b-walk-beside-moment-320');
  await pg.setViewportSize({ width: 390, height: 844 });
  await pg.waitForTimeout(900);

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
  await pg.setViewportSize({ width: 320, height: 640 });
  await pg.waitForTimeout(900);
  await shot(pg, 'pins-12b-ready-mark-320');
  await marks(pg).first().click();
  await pg.waitForSelector('[data-testid=ready-pin]', { timeout: 8000 }).catch(() => {});
  const rfits320 = await cardFits(pg, 'ready-pin', ['pin-go', 'pin-maps', 'pin-remove', 'pin-close']);
  const rb320 = await box(pg.locator('[data-testid=ready-pin]'));
  const rstack320 = await Promise.all(['moment-photo', 'moment-voice', 'moment-note'].map((id) => box(pg.locator(`[data-testid=${id}]`).filter({ visible: true }).first())));
  check(rfits320.ok && rstack320.every((b) => !!b && !overlap(b, rb320)), `PN26, pins ui 3: at 320 the ready map's pin card fits and meets none of the capture stack (${rfits320.why || JSON.stringify(rb320)})`);
  await shot(pg, 'pins-13b-ready-card-320');
  await pg.click('[data-testid=pin-close]');
  await pg.setViewportSize({ width: 390, height: 844 });
  await pg.waitForTimeout(900);
  {
    const tip = await box(marks(pg).first());
    await pressAt(pg, tip.x + tip.width / 2, tip.y + tip.height + 6);
    await pg.waitForSelector('[data-testid=ready-pin]', { timeout: 8000 }).catch(() => {});
    check((await pg.locator('[data-testid=ready-pin]').count()) === 1, 'PN28, pins audit 9: on the ready map a long press on a pin opens that pin\'s card, as on Explore and the walk');
    await pg.click('[data-testid=pin-close]').catch(() => {});
  }
  await marks(pg).first().click();
  await pg.waitForSelector('[data-testid=ready-pin]', { timeout: 8000 }).catch(() => {});
  const rcard = await pg.evaluate(() => ({
    title: document.querySelector('[data-testid=pin-title]')?.textContent, go: document.querySelector('[data-testid=pin-go]')?.textContent,
    rename: !!document.querySelector('[data-testid=pin-rename]'), layers: !!document.querySelector('[data-testid=layers]'),
  }));
  const rfits = await cardFits(pg, 'ready-pin', ['pin-go', 'pin-maps', 'pin-remove', 'pin-close']);
  const rb = await box(pg.locator('[data-testid=ready-pin]'));
  const rstack = await Promise.all(readyStack.map((id) => box(pg.locator(`[data-testid=${id}]`).filter({ visible: true }).first())));
  check(rcard.title === 'Your spot' && rcard.go === 'Set as destination' && !rcard.rename && rfits.ok && !rcard.layers && rstack.every((b) => !!b && !overlap(b, rb)),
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

/** What a long press near a "?" or a dot does, on Explore: the card offers Walk here and no Pin this spot, and keeps no pin (PN25, pins audit 1). */
async function places(h) {
  const { exploreUrl, check, shot, freshPage, snapWorld, divisions, wholeWorld, areaTile } = h;
  snapWorld.serve = true;
  divisions.serve = true;
  wholeWorld.serve = true;
  try {
    const { c, pg } = await freshPage('pins-places');
    await c.addInitScript(() => { window.__perf = {}; });
    await pg.setViewportSize({ width: 390, height: 844 });
    await pg.goto(exploreUrl);
    await pg.waitForFunction(() => !!document.querySelector('[data-testid=atlas-tile][data-name="Allentown"][data-selected="1"]'), null, { timeout: 60000 }).catch(() => {});
    await pg.waitForTimeout(4000);
    await (await areaTile(pg, 'Wickenden')).click().catch(() => {});
    // A tile tapped twice opens its card over the map: close it, so the map takes the press.
    if (await pg.locator('[data-testid=atlas-card]').count()) {
      await pg.locator('[data-testid=atlas-card-close]').click({ timeout: 5000 }).catch(() => {});
      await pg.waitForTimeout(1000);
    }
    await pg.waitForFunction(() => document.querySelectorAll('[data-testid=mark-pin]').length > 0, null, { timeout: 60000 }).catch(() => {});
    await pg.waitForTimeout(1500);
    const world = await pg.evaluate(() => ({
      dots: JSON.parse(document.querySelector('[data-waiting-dots]')?.getAttribute('data-waiting-dots') ?? '[]'),
      pins: document.querySelectorAll('[data-testid=mark-pin]').length,
      zoom: Number(document.querySelector('[data-zoom]')?.getAttribute('data-zoom') ?? 0),
    }));
    check(world.pins >= 1 && world.dots.length >= 1 && world.zoom >= 12, `PN25: the world has a "?" and a place's dot to press, at a zoom where Pin this spot is offered (${world.pins} "?", ${world.dots.length} dots, zoom ${world.zoom})`);
    const offer = async (label) => {
      await pg.waitForSelector('[data-testid=atlas-spot]', { timeout: 8000 }).catch(() => {});
      const r = { card: await pg.locator('[data-testid=atlas-spot]').count(), walk: await pg.locator('[data-testid=walk-here]').count(), pin: await pg.locator('[data-testid=spot-pin]').count(), pins: await countOf(pg) };
      await pg.click('[aria-label=Close]').catch(() => {});
      await pg.waitForTimeout(400);
      return { label, ...r };
    };
    // On a "?": 12 px below its point, on the map's own pixels (its drawn head is a button above the point).
    const markBox = await box(pg.locator('[data-testid=mark-pin]').first());
    await pressAt(pg, markBox.x + markBox.width / 2, markBox.y + markBox.height + 6);
    const onMark = await offer('"?"');
    // On a dot no "?" covers.
    const dotAt = await pg.evaluate((dots) => {
      const rects = [...document.querySelectorAll('[data-testid=mark-pin], [data-testid=area-point]')].map((e) => e.getBoundingClientRect());
      const canvas = document.querySelector('canvas.maplibregl-canvas').getBoundingClientRect();
      for (const d of dots) {
        const [x, y] = window.__project(d);
        if (x < 20 || x > 360 || y < 150 || y > 400) continue;
        if (!rects.some((r) => x > r.left - 8 && x < r.right + 8 && y > r.top - 8 && y < r.bottom + 8)) return [x, y];
      }
      // This world's dots lie under its "?" (a cluster at one place): the press is then 12 px below the lowest dot, on the map's own pixels.
      const seen = dots.map((d) => window.__project(d)).filter(([x, y]) => x > 20 && x < 360 && y > 150 && y < 400).sort((a, b) => b[1] - a[1]);
      return seen.length ? [seen[0][0], seen[0][1] + 12] : null;
    }, world.dots);
    check(!!dotAt, `PN25: a place's dot to press (${JSON.stringify(await pg.evaluate((dots) => dots.map((d) => window.__project(d).map(Math.round)), world.dots))})`);
    let onDot = null;
    if (dotAt) {
      await pressAt(pg, dotAt[0], dotAt[1]);
      onDot = await offer('dot');
    }
    // A control: well clear of every mark and dot, the same card does offer Pin this spot (so the checks above are not vacuous).
    const clear = await pg.evaluate((dots) => {
      const canvas = document.querySelector('canvas.maplibregl-canvas').getBoundingClientRect();
      const at = [...document.querySelectorAll('[data-testid=mark-pin]')].map((e) => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.bottom - 6]; }).concat(dots.map((d) => window.__project(d)));
      for (let y = 150; y < 400; y += 20) for (let x = 30; x < 330; x += 20) {
        if (at.every(([a, b]) => Math.hypot(a - x, b - y) > 90)) return [x, y];
      }
      return null;
    }, world.dots);
    let control = null;
    if (clear) {
      await pressAt(pg, clear[0], clear[1]);
      control = await offer('clear');
    }
    check(onMark.card === 1 && onMark.walk === 1 && onMark.pin === 0 && onMark.pins === 0, `PN25, pins audit 1: a long press on a "?" offers Walk here and no Pin this spot, and keeps no pin (${JSON.stringify(onMark)})`);
    check(!!onDot && onDot.card === 1 && onDot.walk === 1 && onDot.pin === 0 && onDot.pins === 0, `PN25, pins audit 1: a long press on a place's dot offers Walk here and no Pin this spot, and keeps no pin (${JSON.stringify(onDot)})`);
    check(!!control && control.pin === 1, `PN25: well clear of every "?" and dot the same card offers Pin this spot (${JSON.stringify(control)})`);
    await shot(pg, 'pins-14-places-explore');
    await c.close();
  } finally {
    snapWorld.serve = false;
    divisions.serve = false;
    wholeWorld.serve = false;
  }
}

/** The same on the walk: a "?" it draws blocks Pin this spot, and it draws no dots (PN25, pins audit 1). */
async function walkPlaces(h) {
  const { navUrl, BASE, at, check, freshPage, switchLayer } = h;
  const { c, pg } = await freshPage('pins-walk-places');
  await pg.setViewportSize({ width: 390, height: 844 });
  await pg.goto(navUrl);
  await pg.waitForSelector('[data-testid=start]', { timeout: 60000 });
  await pg.click('[data-testid=start]');
  await pg.waitForURL((u) => u.pathname === `${BASE}/walk`, { timeout: 15000 });
  await switchLayer(pg, 'places');
  const s0 = at(-0.5, -0.5);
  await c.setGeolocation({ longitude: s0[0], latitude: s0[1] + 0.000002, accuracy: 6 });
  await pg.waitForTimeout(2500);
  for (let k = 0; k <= 23; k++) {
    const q = at(-0.5 + k * 0.05, -0.5);
    await c.setGeolocation({ longitude: q[0], latitude: q[1], accuracy: 6 });
    await pg.waitForTimeout(1000);
    if (k >= 8 && (await pg.locator('.maplibregl-map').last().locator('[data-testid=mark-pin]').count()) > 0) break;
  }
  const marksOn = pg.locator('.maplibregl-map').last().locator('[data-testid=mark-pin]');
  const n = await marksOn.count();
  const dots = await pg.evaluate(() => [...document.querySelectorAll('[data-waiting-dots]')].map((e) => JSON.parse(e.getAttribute('data-waiting-dots') || '[]').length));
  check(n >= 1 && dots.every((d) => d === 0), `PN25: the walk draws "?" marks and no place dots (${n} "?", dots ${JSON.stringify(dots)})`);
  if (n >= 1) {
    const mb = await box(marksOn.first());
    await pressAt(pg, mb.x + mb.width / 2, mb.y + mb.height + 6);
    await pg.waitForSelector('[data-testid=go-here]', { timeout: 8000 }).catch(() => {});
    const r = { card: await pg.locator('[data-testid=go-here]').count(), pin: await pg.locator('[data-testid=spot-pin]').count(), pins: await countOf(pg) };
    check(r.card === 1 && r.pin === 0 && r.pins === 0, `PN25, pins audit 1: on the walk a long press on a "?" offers Route here and no Pin this spot, and keeps no pin (${JSON.stringify(r)})`);
    await pg.click('[data-testid=spot-close]').catch(() => {});
    await pg.waitForTimeout(500);
    // A control well clear of every "?" on this walk: Pin this spot is offered.
    const clear = await pg.evaluate(() => {
      const canvas = [...document.querySelectorAll('canvas.maplibregl-canvas')].pop().getBoundingClientRect();
      const at = [...document.querySelectorAll('[data-testid=mark-pin]')].map((e) => { const q = e.getBoundingClientRect(); return [q.left + q.width / 2, q.bottom - 6]; });
      const keep = [...document.querySelectorAll('[data-testid=walker-puck], [data-testid=cap-photo], [data-testid=cap-voice], [data-testid=cap-note]')].map((e) => { const q = e.getBoundingClientRect(); return [q.left + q.width / 2, q.top + q.height / 2]; });
      for (let y = canvas.top + 120; y < canvas.bottom - 160; y += 25) for (let x = canvas.left + 30; x < canvas.right - 90; x += 25) {
        if (at.every(([a, b]) => Math.hypot(a - x, b - y) > 90) && keep.every(([a, b]) => Math.hypot(a - x, b - y) > 70)) return [x, y];
      }
      return null;
    });
    if (clear) {
      await pressAt(pg, clear[0], clear[1]);
      await pg.waitForSelector('[data-testid=go-here]', { timeout: 8000 }).catch(() => {});
      check((await pg.locator('[data-testid=spot-pin]').count()) === 1, 'PN25: well clear of every "?" the walk\'s card does offer Pin this spot');
    }
  }
  await c.close();
}

async function run(h) {
  const { check } = h;
  // PINS_PART=places runs the two places worlds alone, to iterate on them (the full journey runs without it).
  if (process.env.PINS_PART === 'places') {
    await places(h);
    await walkPlaces(h);
    return;
  }
  await explore(h);
  await walkAndReady(h);
  await places(h);
  await walkPlaces(h);
  // The rest hold by their unit tests (guards read the source: src/lib/__tests__/my-pins/isolation.test.ts, decision.test.ts) and wait on the pictures:
  check.todo(false, 'PN22: the outing page\'s map carries no pin id and its copy says nothing of "on your way", "along", "near" or "passes" about a pin (a unit guard holds it; the journey needs a planned outing)');
}

module.exports = {
  name: 'pins',
  covers: [
    'src/lib/myPins/**',
    'src/components/{MyPinView,PinActions,PinThisSpotButton}.tsx',
    'src/components/map/{types,WalkMap.web,WalkMap.native}.ts*',
    'src/components/walk/useReady.tsx',
    'src/app/(tabs)/explore.tsx',
    'src/app/walk.tsx',
  ],
  run,
};
