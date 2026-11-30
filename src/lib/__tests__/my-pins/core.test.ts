// Pins (specs/pins, PN1-PN28): the pure core: shape, words, grouping, what a card offers on each map, what a press may do.
import assert from 'node:assert/strict';
import { test } from 'node:test';

import * as c0 from '../../myPins/core';

const core = async () => c0;

const MIDDAY = (y: number, m: number, d: number) => Date.UTC(y, m, d, 12, 0, 0);
const NOW = MIDDAY(2026, 10, 28);
const P = (id: string, lon: number, lat: number, name: string | null = null, set_at = NOW - 3_600_000) => ({ id, lon, lat, name, set_at });

test('PN2 pinOffered: Explore at zoom 12 and over and not asking; the walk recording; nothing else', async () => {
  const c = await core();
  const base = { zoom: 14, asking: false, recording: false, onMark: false, onPin: false };
  assert.equal(c.pinOffered({ ...base, host: 'explore' }), true);
  assert.equal(c.pinOffered({ ...base, host: 'explore', zoom: 11.9 }), false, 'under zoom 12');
  assert.equal(c.pinOffered({ ...base, host: 'explore', asking: true }), false, 'while the far question is open');
  assert.equal(c.pinOffered({ ...base, host: 'walk', recording: true }), true);
  assert.equal(c.pinOffered({ ...base, host: 'walk', recording: false }), false);
  for (const host of ['ready', 'chronicle', 'outing', 'town', 'place'] as const) assert.equal(c.pinOffered({ ...base, host, recording: true }), false, host);
});

test('PN4 a StoredPin has exactly id, lat, lon, set_at, name', async () => {
  const c = await core();
  const p = c.newPin('p1', [-75.2, 40.6], 111);
  assert.deepEqual(Object.keys(p).sort(), ['id', 'lat', 'lon', 'name', 'set_at']);
  assert.deepEqual([p.id, p.lon, p.lat, p.set_at, p.name], ['p1', -75.2, 40.6, 111, null]);
});

test('PN6 a derivation-code bump and purgeDerived do not touch pins: pin is not a derived store', async () => {
  const { DERIVED_STORES } = await import('../../db/stores');
  assert.ok(!DERIVED_STORES.includes('pin'), 'not derived, so purgeDerived leaves it');
});

test('PN10 the screen reader line is Spot pinned., said once, and no pin word stands alone', async () => {
  const c = await core();
  assert.equal(c.SPOT_PINNED, 'Spot pinned.');
  assert.ok(!/\bpins?\b/i.test(c.SPOT_PINNED), 'the word pin never stands alone');
});

test('PN12 groupMyPins merges within the group distance, never counts, is order-free; at the maximum zoom nothing merges', async () => {
  const c = await core();
  const a = P('a', -75.2, 40.6);
  const b = P('b', -75.20003, 40.60003); // about 4 m away
  const far = P('far', -75.1, 40.6);
  const g = c.groupMyPins([a, b, far], 15, 40.6);
  assert.equal(g.length, 2, 'a and b merge at zoom 15');
  assert.deepEqual(c.groupMyPins([far, b, a], 15, 40.6).map((x: { pins: { id: string }[] }) => x.pins.map((p) => p.id).sort()).sort(), g.map((x: { pins: { id: string }[] }) => x.pins.map((p) => p.id).sort()).sort(), 'the same whatever the order');
  assert.ok(g.every((x: object) => !('count' in x) && !('n' in x)), 'no count on a group');
  assert.equal(c.groupMyPins([a, b, far], c.MAP_MAX_ZOOM, 40.6).length, 3, 'at the maximum zoom none merge');
});

test('PN15 pinSpoken is Your spot or the name, when set and Open; a merged pin says Your spots; no digit or count word; not a moment pin\'s pattern', async () => {
  const c = await core();
  const one = c.pinSpoken(P('a', 0, 0), NOW);
  assert.match(one, /^Your spot, set .+\. Open$/);
  assert.match(c.pinSpoken(P('a', 0, 0, 'Car park B'), NOW), /^Car park B, set .+\. Open$/);
  const merged = c.pinsSpoken([P('a', 0, 0), P('b', 0, 0)], NOW);
  assert.equal(merged, 'Your spots. Open');
  for (const s of [one, merged]) {
    assert.ok(!/\d/.test(s.replace(/, set .*/, '')), 'no digit in the name part');
    assert.ok(!/\b(few|several|many|all|one|two|three)\b/i.test(s), 'no count word');
    assert.ok(!/^(photo|video|voice memo|note|a photo|a video|a note)/i.test(s), 'not a moment pin\'s words');
  }
});

test('PN16 the set line: the part of the day within six whole local days, then the date, with the year when not this one', async () => {
  const c = await core();
  assert.match(c.pinSetLine(NOW - 3_600_000, NOW), /^Set /);
  assert.match(c.pinSetLine(NOW - 2 * 86_400_000, NOW), /^Set (Thursday|Wednesday|Friday) /, 'within six days: a weekday and the part of the day');
  assert.equal(c.pinSetLine(MIDDAY(2026, 10, 12), NOW), 'Set 12 Nov', 'past six days: the date');
  assert.equal(c.pinSetLine(MIDDAY(2025, 10, 12), NOW), 'Set 12 Nov 2025', 'another year: with the year');
});

test('PN16 the card has the name or Your spot, a set line, a way to go, Open in Maps, Remove and Close; Rename only on Explore; no Walk back here', async () => {
  const c = await core();
  const explore = c.pinCard(P('a', 0, 0), 'explore', NOW);
  assert.equal(explore.title, 'Your spot');
  assert.deepEqual(explore.actions, ['go', 'maps', 'rename', 'remove', 'close']);
  for (const host of ['walk', 'ready'] as const) assert.deepEqual(c.pinCard(P('a', 0, 0, 'Camp'), host, NOW).actions, ['go', 'maps', 'remove', 'close'], host);
  assert.equal(c.pinCard(P('a', 0, 0, 'Camp'), 'walk', NOW).title, 'Camp');
  for (const host of ['explore', 'walk', 'ready'] as const) {
    const k = c.pinCard(P('a', 0, 0), host, NOW);
    assert.ok(!(k.actions as string[]).includes('way-back') && !('photo' in k) && !('kind' in k) && !('count' in k), host);
  }
});

test('PN17 pinGo: the walk routes; Explore asks past 2 km or with no fresh fix and starts near; the ready map sets the destination', async () => {
  const c = await core();
  const fresh = NOW - 60_000;
  assert.equal(c.pinGo('walk', { distanceM: 5000, fixT: fresh, now: NOW, walkOpen: true }), 'route');
  assert.equal(c.pinGo('ready', { distanceM: 5000, fixT: fresh, now: NOW, walkOpen: false }), 'destination');
  assert.equal(c.pinGo('explore', { distanceM: 800, fixT: fresh, now: NOW, walkOpen: false }), 'start');
  assert.equal(c.pinGo('explore', { distanceM: 3000, fixT: fresh, now: NOW, walkOpen: false }), 'ask');
  assert.equal(c.pinGo('explore', { distanceM: 800, fixT: null, now: NOW, walkOpen: false }), 'ask', 'no fresh fix');
  assert.equal(c.pinGo('explore', { distanceM: 800, fixT: fresh, now: NOW, walkOpen: true }), 'route', 'a walk open routes that walk');
});

test('PN17 the destination label is the pin\'s name, or Your spot for an unnamed pin and an unnamed pressed spot alike', async () => {
  const c = await core();
  assert.equal(c.pinDestLabel(P('a', 0, 0, 'Camp')), 'Camp');
  assert.equal(c.pinDestLabel(P('a', 0, 0)), 'Your spot');
  assert.equal(c.PRESSED_SPOT_LABEL, c.YOUR_SPOT, 'the same words, by decision');
});

test('PN18 pinHandoff carries the neutral label, never the name', async () => {
  const c = await core();
  const h = c.pinHandoff(P('a', -75.2, 40.6, 'Grandma\'s bench'));
  assert.deepEqual(h, { at: [-75.2, 40.6], label: 'Your spot', kind: 'spot' });
});

test('PN19 pinName trims, caps at 80, turns empty into none, never invents a name', async () => {
  const c = await core();
  assert.equal(c.pinName('  Car park B  '), 'Car park B');
  assert.equal(c.pinName('   '), null);
  assert.equal(c.pinName(''), null);
  assert.equal(c.pinName('x'.repeat(200))?.length, 80);
  assert.equal(c.canRename('explore'), true);
  assert.equal(c.canRename('walk'), false);
  assert.equal(c.canRename('ready'), false);
});

test('PN23 no pin word holds a count, or says visited, done, near, passed, left, remaining or yet; a plural noun and a date are allowed', async () => {
  const c = await core();
  const words: string[] = Object.values(c.PIN_WORDS);
  assert.ok(words.length > 5, 'the words are exported to be checked');
  for (const w of words) {
    assert.ok(!/\d/.test(w), `no digit in "${w}"`);
    assert.ok(!/\b(visited|done|near|passed|left|remaining|yet|few|several|many|all|one|two|three|first|next)\b/i.test(w), `no banned word in "${w}"`);
  }
});

test('PN25 canPinFrom accepts only a pressed point', async () => {
  const c = await core();
  assert.equal(c.canPinFrom('press'), true);
  for (const s of ['place', 'mark', 'star', 'town', 'area', 'search']) assert.equal(c.canPinFrom(s), false, s);
});

test('PN25 pressOnMark: a press inside a drawn "?" head or on a place\'s dot offers no Pin this spot; one a head\'s width beside it does', async () => {
  const c = await core();
  const head: [number, number] = [-75.2, 40.6];
  assert.equal(c.pressOnMark(head, [head], 16, 40.6), true, 'on it');
  const mpp = (40075016.686 * Math.cos((40.6 * Math.PI) / 180)) / (512 * 2 ** 16);
  const beside: [number, number] = [-75.2 + (60 * mpp) / (111320 * Math.cos((40.6 * Math.PI) / 180)), 40.6];
  assert.equal(c.pressOnMark(beside, [head], 16, 40.6), false, '60 px beside');
});

test('PN28 pressOnPin: a press within an existing pin\'s drawn mark opens that pin; two pins are never kept within the group distance at the maximum zoom', async () => {
  const c = await core();
  const a = P('a', -75.2, 40.6);
  assert.equal(c.pressOnPin([-75.2, 40.6], [a], 17, 40.6)?.id, 'a');
  assert.equal(c.pressOnPin([-75.1, 40.6], [a], 17, 40.6), null);
  assert.equal(c.tooCloseToKeep([-75.2, 40.6], [a]), true, 'the same spot');
  assert.equal(c.tooCloseToKeep([-75.1, 40.6], [a]), false);
});

test('PN14 ownPinMarks: a mark with a moment\'s pin at its foot is beside it; one with none near, or a moment far off, is not; grouping is as PN12', async () => {
  const c = await core();
  const a = P('a', -75.2, 40.6);
  const b = P('b', -75.1, 40.6);
  const atA: [number, number] = [-75.2, 40.6];
  const farAway: [number, number] = [-75.0, 40.7];
  const marks = c.ownPinMarks([a, b], [atA, farAway], 16, 40.6);
  assert.deepEqual(marks.map((m: { id: string; beside: boolean }) => [m.id, m.beside]), [['a', true], ['b', false]]);
  assert.equal(c.ownPinMarks([a, b], [], 16, 40.6).every((m: { beside: boolean }) => !m.beside), true, 'no moment, no shift');
  // At the closest zoom a moment 3 m off is further than the mark's width, so it is not beside.
  const near: [number, number] = [-75.2 + 0.00003, 40.6];
  assert.equal(c.ownPinMarks([a], [near], 22, 40.6)[0].beside, false);
  assert.equal(c.ownPinMarks([a], [near], 16, 40.6)[0].beside, true);
});

// The ux-reviewer's pass over the first pictures (specs/pins, the triage in its record): "pins ui N" regression tests.
test('pins ui 12 goLabel names the outcome on each map: Walk here on Explore, Route here on the walk, Set as destination on the ready map', async () => {
  const c = await core();
  assert.equal(c.goLabel('explore'), 'Walk here');
  assert.equal(c.goLabel('walk'), 'Route here');
  assert.equal(c.goLabel('ready'), 'Set as destination');
});

test('pins ui 2, 3, 4 the card stacks its go-actions below a width where "Open in Maps" would wrap, and its height says so', async () => {
  const c = await core();
  // Explore at 390 (366), the walk at 390 (290, left of the capture column), Explore at 320 (296), the walk at 320 (224).
  assert.equal(c.pinCardStacked(366), false);
  assert.equal(c.pinCardStacked(290), true);
  assert.equal(c.pinCardStacked(296), true);
  assert.equal(c.pinCardStacked(224), true);
  assert.ok(c.pinCardH(true) > c.pinCardH(false), 'a stacked card is taller');
  assert.equal(c.pinCardH(false), c.PIN_CARD_H);
  assert.ok(c.pinCardH(true) <= 232, 'and still leaves the map room');
});

test('pins ui 14 after a failed keep the button says Retry, so "Try again" is said once, in the line', async () => {
  const c = await core();
  assert.equal(c.RETRY_LABEL, 'Retry');
  assert.ok(!c.PIN_FAILED.includes(c.RETRY_LABEL), 'the button\'s word is not repeated in the failure line');
});

test('pins audit 1 a press on a "?" blocks Pin this spot over its whole drawn head and stem, and so does a press on a place\'s dot', { todo: 'test first' }, async () => {
  const c = await core();
  assert.equal(c.MARK_PRESS_PX, 48, 'the head is a 48 px box standing above its point: 48 px around the point covers it');
  const mark = [-75.2, 40.6] as [number, number];
  const dot = [-75.19, 40.61] as [number, number];
  const heads = c.markHeads([{ at: mark }], [{ at: dot }]);
  assert.equal(heads.length, 2, 'the "?" and the dot both keep a press clear');
  const mPerPx = (40075016.686 * Math.cos((40.6 * Math.PI) / 180)) / (512 * 2 ** 17);
  const above = (px: number): [number, number] => [mark[0], mark[1] + (px * mPerPx) / 111320];
  assert.equal(c.pressOnMark(above(40), heads, 17, 40.6), true, 'a press 40 px up the head is on the "?"');
  assert.equal(c.pressOnMark(above(60), heads, 17, 40.6), false, 'and one well clear of it is not');
  assert.equal(c.pressOnMark(dot, heads, 17, 40.61), true, 'a press on the dot');
  // The walk's press carries its own reach (44 px of ground): the mark's reach is that scaled to the head.
  assert.ok(c.markReachM(44) > 44, 'the walk host reads the same head as Explore does');
});
