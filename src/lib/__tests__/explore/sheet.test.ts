/// <reference types="node" />
// Explore in Navigate, slice 1 (specs/explore-in-navigate, XN1-XN17): the sheet's decisions, pure. Written first, as todos
// (check:test-first); each id is the spec's. The view and the journey (`exploresheet`) hold what a screen shows.
import assert from 'node:assert/strict';
import { readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import ts from 'typescript';
import { ATLAS_CODE, ATLAS_RULES, type AtlasArea, type Listed } from '../../atlas/atlas';
import { nearWords, rowOf } from '../../atlas/carousel';
import {
  backDoes, DOWN, destinationFor, followWhile, frameM, fullTop, heldFrom, restoreAfter, walkFit, STACK_REACH, EDGE_REACH, MIN_ROW, BACK_TO_ROW, cardClearRight, pillDisabled, pillWords, ride, rowHeight, sheetHeight, sheetMap, sheetRow, sheetStep,
  statusWords, topClear, viewBounds, Z_ORDER,
} from '../../atlas/sheet';
import type { LngLat } from '../../types';

const O: LngLat = [-71.4, 41.812];
const east = (m: number, from: LngLat = O): LngLat => [from[0] + m / (111320 * Math.cos((from[1] * Math.PI) / 180)), from[1]];
const area = (name: string, at: LngLat, level: AtlasArea['level'] = 'neighborhood', reachM = 1000): AtlasArea => ({
  key: name, level, name, at, reachM, build: 'b1', code: ATLAS_CODE, listed_at: 1, read_at: null, failed_at: null, profile: null,
});
const listed = (name: string, m: number, level: AtlasArea['level'] = 'neighborhood', here = false): Listed => ({ area: area(name, east(m), level), distanceM: m, here });
const keys = (l: Listed[]) => l.map((x) => x.area.key);

test('XN1: the pill raises, a second tap, Back, Escape and a pull lower; a card closes first; nothing raises it', () => {
  const up = sheetStep(DOWN, 'pill');
  assert.deepEqual(up, { raised: true, card: null }, 'a tap raises');
  assert.deepEqual(sheetStep(up, 'pill'), DOWN, 'a second tap lowers');
  for (const e of ['back', 'escape', 'pull'] as const) assert.deepEqual(sheetStep(up, e), DOWN, `${e} lowers the row`);
  const card = sheetStep(up, { open: 'Fox Point' });
  assert.deepEqual(card, { raised: true, card: 'Fox Point' });
  for (const e of ['back', 'escape', 'pull'] as const) assert.deepEqual(sheetStep(card, e), up, `${e} closes the card first`);
  assert.deepEqual(sheetStep(card, 'pill'), DOWN, 'the pill lowers it all');
  // Nothing raises it by itself: no event but the pill raises, and a card opens only in a raised sheet.
  for (const e of ['back', 'escape', 'pull', 'lower', 'close-card', { open: 'x' }] as const) assert.deepEqual(sheetStep(DOWN, e), DOWN, `${JSON.stringify(e)} leaves it down`);
  assert.equal(backDoes(DOWN), 'none');
  assert.equal(backDoes(up), 'lower');
  assert.equal(backDoes(card), 'close-card');
  assert.equal(sheetHeight(up), 'row');
  assert.equal(sheetHeight(card), 'full');
  assert.deepEqual(pillWords(false), { label: 'Explore', expanded: false, icon: 'compass-outline' });
  assert.deepEqual(pillWords(true), { label: 'Close Explore', expanded: true, icon: 'compass' });
  // J8: disabled only while lowered; raised, it always lowers.
  assert.equal(pillDisabled({ raised: false, held: true }), true);
  assert.equal(pillDisabled({ raised: false, held: false }), false);
  assert.equal(pillDisabled({ raised: true, held: true }), false, 'a raised sheet is never left with a dead pill');
});

test('XN2: the row is rowOf\'s over the sheet\'s places; with no position nothing is "here" and no distance is said', () => {
  const hoods = [listed('Fox Point', 100, 'neighborhood', true), listed('College Hill', 400)];
  const towns = [listed('Cranston', 5000, 'town'), listed('Providence', 6000, 'town', true)];
  const input = { neighborhoods: hoods, towns, townsListed: true };
  assert.deepEqual(keys(sheetRow({ ...input, position: 'here' })), keys(rowOf({ ownTown: null, ...input })), 'the tab\'s order');
  assert.deepEqual(keys(sheetRow({ ...input, position: 'here' })), ['Providence', 'Cranston']);
  const earlier = sheetRow({ ...input, position: 'earlier' });
  assert.ok(earlier.every((l) => !l.here && !l.unplaced), 'an aged fix says no "You\'re here"');
  const none = sheetRow({ ...input, position: 'none' });
  assert.ok(none.every((l) => !l.here && l.unplaced), 'no position: no "here" and no distance (AT1, YH5)');
  assert.deepEqual(keys(none), ['Cranston', 'Providence'], 'with nothing "here" no town leads: the listed order');
});

test('XN3: a neighborhood draws its ring, a town its tinted border, one name only', () => {
  const hoods = [listed('Fox Point', 100, 'neighborhood'), listed('College Hill', 400), listed('Elmhurst', 900)];
  const n = sheetMap({ shown: hoods, selected: 'College Hill' });
  assert.deepEqual(n.ring, { center: hoods[1].area.at, radiusM: ATLAS_RULES.ringM });
  assert.equal(n.litKey, null);
  assert.deepEqual(n.pins.filter((p) => p.name).map((p) => p.name), ['College Hill'], 'only the selected is named');
  assert.equal(n.pins.length, 3, 'the others are dots');
  const towns = [listed('Providence', 100, 'town', true), listed('Cranston', 5000, 'town')];
  const t = sheetMap({ shown: towns, selected: 'Cranston' });
  assert.equal(t.ring, null, 'a town has its border, no ring');
  assert.equal(t.litKey, 'Cranston');
  assert.deepEqual(t.pins.filter((p) => p.name).map((p) => p.name), ['Cranston']);
  assert.deepEqual(sheetMap({ shown: [], selected: null }), { ring: null, litKey: null, pins: [] });
});

test('XN4: selecting frames the area by its level; the camera does not follow while raised; the ready view comes back within a zoom level', () => {
  assert.equal(frameM(area('Fox Point', O, 'neighborhood')), ATLAS_RULES.ringM, 'a neighborhood: its ring in view');
  assert.ok(frameM(area('Providence', O, 'town', 5000)) > ATLAS_RULES.ringM, 'a town: more of its reach');
  assert.equal(followWhile({ raised: true, following: true }), false, 'raised, nothing follows the walker');
  assert.equal(followWhile({ raised: false, following: true }), true, 'lowered, it follows again');
  assert.equal(followWhile({ raised: false, following: false }), false, 'a map the walker panned stays where it is until they follow');
  const size = { width: 390, height: 700 };
  const b = viewBounds({ center: O, zoom: 16 }, size);
  assert.ok(b && b[0] < O[0] && b[2] > O[0] && b[1] < O[1] && b[3] > O[1], 'the saved view is around its centre');
  const mpp = (40_075_016.686 * Math.cos((O[1] * Math.PI) / 180)) / (512 * 2 ** 16);
  const eastM = ((b as number[])[2] - (b as number[])[0]) * 111320 * Math.cos((O[1] * Math.PI) / 180);
  assert.ok(Math.abs(eastM - 390 * mpp) < 1, 'with no padding it spans the map\'s width on the ground');
  const wide = viewBounds({ center: O, zoom: 12 }, size);
  assert.ok(wide && wide[2] - wide[0] > (b as number[])[2] - (b as number[])[0], 'a lower zoom spans more');
  // A fit puts its bounds inside the padding: the padded rectangle's ground, its middle where the padding puts it, so the camera's centre returns to the canvas's middle.
  const pad = { top: 120, right: 80, bottom: 24, left: 24 };
  const p = viewBounds({ center: O, zoom: 16 }, size, pad) as number[];
  const eastP = (p[2] - p[0]) * 111320 * Math.cos((O[1] * Math.PI) / 180);
  assert.ok(Math.abs(eastP - (390 - 104) * mpp) < 1, 'padded: the span is the padded width on the ground');
  assert.ok(p[2] - p[0] < b![2] - b![0] && (p[0] + p[2]) / 2 < O[0], 'its middle sits west of the centre (more padding on the right)');
  assert.ok((p[1] + p[3]) / 2 < O[1], 'and south of it (more padding on top puts the padded middle lower on the screen)');
  assert.equal(viewBounds({ center: O, zoom: 16 }, { width: 0, height: 0 }), null, 'no size, no view');
  assert.equal(viewBounds({ center: O, zoom: 16 }, { width: 100, height: 100 }, { top: 0, right: 60, bottom: 0, left: 60 }), null, 'padding that leaves nothing, no view');
});

test('XN5: the stack rides at the row\'s height, floats at full with the edges covered, and the strip never moves', () => {
  assert.deepEqual(ride({ raised: false, card: false, rowH: 340, footer: 0 }), { up: false, lift: 0, full: false, footer: 0 });
  assert.deepEqual(ride({ raised: true, card: false, rowH: 340, footer: 90 }), { up: true, lift: 340, full: false, footer: 0 }, 'the row: its height above the strip');
  assert.deepEqual(ride({ raised: true, card: true, rowH: 340, footer: 90 }), { up: true, lift: 0, full: true, footer: 90 }, 'the card: the stack stays at its own place, over it');
});

test('XN13: the row gives way: the capture buttons stay below the pill row and above the sheet on a short phone', () => {
  const barTop = 69;
  for (const [w, h] of [[375, 667], [320, 568], [390, 844], [320, 700]] as const) {
    const clear = topClear(0);
    const rowH = rowHeight({ contentH: 340, screenH: h, barTop, topClear: clear, topColBottom: null });
    const sheetTop = h - barTop - rowH; // from the screen's top
    const capsTop = sheetTop - 12 - 168 - 24; // the stack rides above the sheet: the note's top
    assert.ok(capsTop >= clear, `${w}x${h}: the note's top (${capsTop}) is below the pill row (${clear})`);
    assert.ok(rowH <= 340 && rowH >= 0);
  }
  assert.equal(rowHeight({ contentH: 340, screenH: 844, barTop: 69, topClear: 56, topColBottom: null }), 340, 'a tall phone keeps the row whole');
  assert.ok(rowHeight({ contentH: 340, screenH: 568, barTop: 69, topClear: 56, topColBottom: null }) < 340, 'a short one caps it');
  assert.equal(topClear(47), 47 + 4 + 44 + 8, 'the pill row ends below the status bar');
});

test('XN14: at full height the card\'s top clears the top column: a navigation bar, the journey bar, a notice', () => {
  assert.equal(fullTop({ insetsTop: 0, topColBottom: null }), 72, 'as drawn with nothing in the column');
  assert.equal(fullTop({ insetsTop: 47, topColBottom: null }), 47 + 72);
  assert.equal(fullTop({ insetsTop: 0, topColBottom: 160 }), 168, 'below a 104 px bar and the pill under it');
  assert.equal(fullTop({ insetsTop: 0, topColBottom: 40 }), 72, 'never above the drawn top');
});

test('XN15: the pills ride above the card, with its footer clear; the ride carries the footer', () => {
  assert.ok(Z_ORDER.aboveSheet > Z_ORDER.sheet, 'the stack and the pills are over the sheet');
  const full = ride({ raised: true, card: true, rowH: 340, footer: 96 });
  assert.equal(full.footer, 96, 'the card\'s measured footer reaches the layout, which lifts the pills over it');
  assert.equal(ride({ raised: true, card: false, rowH: 340, footer: 96 }).footer, 0, 'at the row the pills ride above Layers as now');
});

test('XN6: Walk to by screen and distance: set the destination, ask, or route; the far place with a walk open offers no "When I get there"', () => {
  // Ready, near and fresh: set the destination (Silent 6). Far or aged: ask, Walk now starts in place, When I get there sets it.
  assert.deepEqual(destinationFor({ walkOpen: false, choice: 'start' }), { askFirst: false, walk: 'set', later: true });
  assert.deepEqual(destinationFor({ walkOpen: false, choice: 'ask' }), { askFirst: true, walk: 'start-here', later: true });
  assert.deepEqual(destinationFor({ walkOpen: false, choice: 'far' }), { askFirst: true, walk: 'start-here', later: true });
  // A walk open: route it (NV10), never ask, no "When I get there" (Silent 7: Open in Maps only for a far place).
  for (const choice of ['start', 'ask', 'far'] as const) assert.deepEqual(destinationFor({ walkOpen: true, choice }), { askFirst: false, walk: 'route', later: false }, choice);
});

test('XN7: the sheet\'s words carry no count, and no source of the sheet or the card\'s sections renders a number of places, areas or finds', () => {
  for (const n of [0, 1, 5, 12]) {
    const row = Array.from({ length: n }, (_, i) => listed(`Town ${i}`, 1000 * (i + 1), 'town'));
    const w = nearWords(row);
    assert.ok(!/\d/.test(`Near you ${w.subtitle} ${w.label}`), `no number in the sheet's words for ${n} areas`);
  }
  // A source scan (TypeScript's syntax tree): no JSX child draws a `.length` or a `.size`, or a template holding one, in the
  // sheet's files or the card's sections; "Walked 3 times" in words (familiarityWords) is the card's own and allowed.
  const counted = (file: string): string[] => {
    const src = ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
    const found: string[] = [];
    const bad = (n: ts.Node): boolean => {
      let hit = false;
      const walk = (m: ts.Node) => {
        if (ts.isPropertyAccessExpression(m) && (m.name.text === 'length' || m.name.text === 'size')) hit = true;
        ts.forEachChild(m, walk);
      };
      walk(n);
      return hit;
    };
    const visit = (n: ts.Node) => {
      if (ts.isJsxExpression(n) && n.expression && !ts.isJsxAttribute(n.parent)) {
        const e = n.expression;
        // `cond && <Jsx />` and `cond ? <A /> : <B />` decide, they draw nothing themselves.
        const decides = ts.isBinaryExpression(e) || ts.isConditionalExpression(e) || ts.isCallExpression(e);
        if (!decides && bad(e)) found.push(n.getText(src));
      }
      ts.forEachChild(n, visit);
    };
    visit(src);
    return found;
  };
  for (const f of ['ExploreSheet.tsx', '../atlas/AtlasCard.tsx']) {
    assert.deepEqual(counted(join(__dirname, '../../../components/walk', f)), [], `${f} draws no count`);
  }
  // The scan is shown to find what it looks for (a count drawn, written two ways), and to pass what only decides.
  const tmp = join(__dirname, 'sheetScanSample.tsx');
  const sampleOf = (body: string) => {
    writeFileSync(tmp, `export const A = () => (<View>${body}</View>);`);
    try { return counted(tmp); } finally { unlinkSync(tmp); }
  };
  assert.equal(sampleOf('<Text>{items.length}</Text>').length, 1, 'a drawn count is found');
  assert.equal(sampleOf('<Text>{`${items.length} places`}</Text>').length, 1, 'a count in a template is found');
  assert.equal(sampleOf('{items.length > 0 && <Text>x</Text>}').length, 0, 'a condition draws nothing');
});

test('XN11: the status words, one state each, in the tab\'s own words', () => {
  assert.equal(statusWords({ hasPosition: false, listing: false, offline: false }), 'Find where you are to see the areas around you.');
  assert.equal(statusWords({ hasPosition: true, listing: true, offline: false }), 'Reading the map around you…');
  assert.equal(statusWords({ hasPosition: true, listing: false, offline: true }), 'Couldn’t read the map. It will try again in a moment.');
  assert.equal(statusWords({ hasPosition: true, listing: false, offline: false }), 'No towns are named on the map here.');
});

test('XN12: lowered, everything resets; leaving the screen lowers; raised again it starts at the row', () => {
  const card = { raised: true, card: 'Fox Point' };
  assert.deepEqual(sheetStep(card, 'lower'), DOWN, 'leaving the screen lowers the card with it');
  assert.deepEqual(sheetStep(sheetStep(card, 'lower'), 'pill'), { raised: true, card: null }, 'raised again: the row, no card');
});

test('XN17: the z-order of the sheet against the walk screen\'s other layers, and nothing under it overlaps it', () => {
  const z = Z_ORDER;
  assert.ok(z.sheet > z.cards && z.sheet > z.drawer && z.sheet > z.layers, 'over the cards, the drawer and Layers');
  assert.ok(z.aboveSheet > z.sheet, 'the stack and the pills over it');
  assert.ok(z.quietAsk >= z.aboveSheet && z.gapDraw > z.aboveSheet, 'the quiet ask and a gap\'s drawing are over it, and lower it when they open');
  // Raising the sheet lowers the drawer and the cards; the drawer's raise lowers the sheet: never up together (the hook's rule).
  assert.deepEqual(sheetStep({ raised: true, card: null }, 'lower'), DOWN);
});

test('XN16: in the walk\'s top row the street chip is bounded between the chevron and the pill and ellipsizes; a notice with an action sits under the row', () => {
  const src = readFileSync(join(__dirname, '../../../app/walk.tsx'), 'utf8');
  const bounded = (t: string) => /pillInRow && \{ left: 52, right: pillW \+ 8 \}/.test(t) && /numberOfLines=\{1\}>On \{onStrip\}/.test(t);
  assert.ok(bounded(src), 'the chip cell is bounded by the pill\'s measured width and its words are one line');
  assert.ok(!bounded(src.replace('right: pillW + 8', 'right: 0')), 'the scan fails when the bound is taken out');
  assert.ok(!bounded(src.replace('numberOfLines={1}>On {onStrip}', '>On {onStrip}')), 'and when the chip\'s words may wrap');
  assert.ok(/notice && !navigation\.nav && !noticeUnder/.test(src) && /\(navigation\.nav \|\| noticeUnder\) && notice/.test(src) && /\|\| !!notice\.maps \|\| narrow\)/.test(src), 'a notice with an action, and any notice below 360 px, is drawn under the row');
});

test('explore-in-navigate audit 1: the sheet\'s read position holds while the walker moves under 100 m, and moves with them after', () => {
  const held = O;
  assert.equal(heldFrom(held, east(30)), held, '30 m on: the same position, so the atlas\'s reads are not restarted');
  assert.equal(heldFrom(held, east(99)), held, 'under 100 m: held');
  const moved = east(120);
  assert.equal(heldFrom(held, moved), moved, 'past 100 m: the new fix');
  assert.equal(heldFrom(null, east(5)) !== null, true, 'no position held: the first one');
  assert.equal(heldFrom(held, null), held, 'no fix now: what was held');
  // Each fix is a new array (the keeper publishes one per fix): identity is what the reads key on, so a fix under 100 m returns the held one itself.
  for (let m = 1; m < 100; m += 7) assert.ok(heldFrom(held, [...east(m)] as LngLat) === held);
});

test('explore-in-navigate audit 2: a restore is cleared once its fit lands, so a later route preview\'s end never refits the map to the old view', () => {
  const view = [1, 2, 3, 4] as [number, number, number, number];
  const prev = [5, 6, 7, 8] as [number, number, number, number];
  const none = { draw: null, previewFit: null, previewKey: 0, ringFit: null, ring: false, ringKey: 0, restore: null };
  // Lowered the sheet walking: the restore is the camera's fit.
  const restore = { bounds: view, key: 400001 };
  assert.deepEqual(walkFit({ ...none, restore }), { bounds: view, key: 400001 });
  // Its fit lands: cleared; the base's keys are back (no fit, key 0).
  const cleared = restoreAfter(restore, 400001);
  assert.equal(cleared, null);
  assert.deepEqual(walkFit({ ...none, restore: cleared }), { bounds: null, key: 0 });
  // A preview comes and goes: its key, then the base's key again, never the restore's.
  assert.deepEqual(walkFit({ ...none, restore: cleared, previewFit: prev, previewKey: 300123 }), { bounds: prev, key: 300123 });
  assert.equal(walkFit({ ...none, restore: cleared }).key, 0, 'the end of the preview returns to the base\'s key');
  // A settle of another fit's key leaves a restore waiting; the sheet's own fit wins while it is up.
  assert.equal(restoreAfter(restore, 300123), restore);
  assert.deepEqual(walkFit({ ...none, restore, draw: { bounds: prev, key: 200003 } }), { bounds: prev, key: 200003 });
  // The range ring's fit outranks a waiting restore.
  assert.equal(walkFit({ ...none, restore, ringFit: prev, ring: true, ringKey: 100800 }).key, 100800);
});

test('explore-in-navigate audit 3: the row gives way to the whole riding column (Locate, Walk me back and the captures) and to the top column\'s bottom', () => {
  const barTop = 69;
  // The riding column's top is the sheet's top less its reach (the captures, then the two edge slots), less the 12 above it.
  const columnTop = (screenH: number, rowH: number) => screenH - barTop - rowH - (STACK_REACH + EDGE_REACH) + 12;
  for (const [w, h] of [[375, 667], [320, 568], [320, 700], [390, 844]] as const) {
    const clear = topClear(0);
    const rowH = rowHeight({ contentH: 340, screenH: h, barTop, topClear: clear, topColBottom: null });
    assert.ok(columnTop(h, rowH) >= clear || rowH === MIN_ROW, `${w}x${h}: the top edge button (${columnTop(h, rowH)}) is below the pill's row (${clear})`);
  }
  // A navigation bar and the pill under it (the column's bottom at 160): the column starts below them.
  for (const h of [667, 568, 844]) {
    const rowH = rowHeight({ contentH: 340, screenH: h, barTop, topClear: topClear(0), topColBottom: 160 });
    assert.ok(columnTop(h, rowH) >= 168 || rowH === MIN_ROW, `${h}: with the bar up the column starts below it (${columnTop(h, rowH)})`);
  }
  assert.equal(rowHeight({ contentH: 340, screenH: 844, barTop, topClear: 56, topColBottom: null }), 340, 'a tall phone keeps the row whole');
  assert.equal(rowHeight({ contentH: 340, screenH: 480, barTop, topClear: 56, topColBottom: 300 }), MIN_ROW, 'never below the grabber and the header');
  assert.ok(rowHeight({ contentH: 80, screenH: 844, barTop, topClear: 56, topColBottom: null }) <= 80, 'a short row stays its own height');
});

const src = (rel: string) => readFileSync(join(__dirname, '../../..', rel), 'utf8');

test('explore-in-navigate audit 4: the raised pill wears the filled compass and keeps its word, as Main.dc.html draws it', () => {
  assert.deepEqual(pillWords(false), { label: 'Explore', expanded: false, icon: 'compass-outline' });
  assert.deepEqual(pillWords(true), { label: 'Close Explore', expanded: true, icon: 'compass' });
  assert.ok(/name=\{words\.icon\}/.test(src('components/walk/ExploreSheet.tsx')) && />Explore<\/Text>/.test(src('components/walk/ExploreSheet.tsx')), 'the pill draws that glyph and the word "Explore"');
});

test('explore-in-navigate audit 5: the inline card\'s top control is named "Back to the row"; the tab\'s card is still "Close"', () => {
  assert.equal(BACK_TO_ROW, 'Back to the row');
  const card = src('components/atlas/AtlasCard.tsx');
  assert.ok(/accessibilityLabel=\{inline \? BACK_TO_ROW : 'Close'\}/.test(card), 'the inline layout alone says it');
  assert.ok(!/accessibilityLabel=\{inline \? BACK_TO_ROW : 'Close'\}/.test(card.replace('inline ? BACK_TO_ROW', 'inline ? X')), 'the scan fails when the label is taken out');
});

test('explore-in-navigate audit 6: the card\'s footer clears the capture column by 16 pt, as Full-card.dc.html draws it, with Walk to and Open in Maps side by side', () => {
  // The canvas: the footer ends at x 302 on a 390 screen, the captures start at 318.
  assert.equal(390 - cardClearRight({ right: 16, cap: 56 }), 302, 'the footer ends 16 pt short of the captures');
  assert.equal(cardClearRight({ right: 16, cap: 56 }), 88);
  const card = src('components/atlas/AtlasCard.tsx');
  assert.ok(/props\.walkTo && inline \? \(/.test(card) && /styles\.footRow/.test(card), 'in the inline layout the footer\'s two buttons share a row');
  assert.ok(/cardClearRight\(/.test(src('components/walk/ExploreSheet.tsx')), 'the sheet gives the card that clearance');
});

test('explore-in-navigate audit 7: the strip\'s handle is hidden while the sheet is up, as the raised boards draw no strip grabber', () => {
  const bar = src('components/walk/ReadyBar.tsx');
  assert.ok(/!props\.hideHandle && <View style=\{styles\.handle\}/.test(bar), 'the bar draws its handle unless told to hide it');
  assert.ok(/hideHandle=\{exploreUp\}/.test(src('app/walk.tsx')), 'the walk\'s strip hides it');
  assert.ok(/hideHandle=\{exploreUp\}/.test(src('components/walk/useReady.tsx')), 'the ready strip hides it');
});
