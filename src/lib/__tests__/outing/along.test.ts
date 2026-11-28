import assert from 'node:assert/strict';
import { test } from 'node:test';
import { at } from '../walk-planner/grid';

// Every town on the way (specs/journey-pick JP1-JP3, JP5, JP7, JP34): the list of towns in the band toward a place, in the line's order,
// from the same function the proposals' areas are spread from.

const HERE = at(0, 0);
const town = (name: string, e: number, n: number) => ({ name, at: at(e, n) });
// 26 towns along 125 km with a small deterministic jitter off the line, a few that are behind, beyond or off, and a twin of T00.
const TOWNS = [
  ...Array.from({ length: 26 }, (_, i) => town(`T${String(i).padStart(2, '0')}`, 4500 * (i + 1), ((i * 7) % 5) * 1500 - 3000)),
  town('Behind', -8000, 0),
  town('Beyond', 150000, 0),
  town('Off', 60000, 30000),
  town('Twin00', 4500 + 900, 100),
];
const END = town('End', 125000, 0);
const WALKED = [TOWNS[3], TOWNS[10], TOWNS[11], TOWNS[20]];

test('JP1: every town in the band, none behind or beyond, the destination last, no cap', { todo: 'test first' }, async () => {
  const { townsAlong } = await import('../../outing/areas');
  const { townRows } = await import('../../outing/journeyPick');
  const along = townsAlong(TOWNS, HERE, END, WALKED);
  const names = along.map((t) => t.name);
  assert.equal(names.includes('Behind'), false);
  assert.equal(names.includes('Beyond'), false);
  assert.equal(names.includes('Off'), false);
  // Twin00 is within 2 km of T00 (JP34), the other twenty-five are rows: well past the seven a look reads.
  assert.deepEqual(names, Array.from({ length: 26 }, (_, i) => `T${String(i).padStart(2, '0')}`));
  assert.ok(names.length > 7, 'no cap: more rows than a look reads (OJ37)');
  // A town that holds nothing is still a row: the list knows nothing of what a town holds.
  assert.deepEqual(Object.keys(along[0]).sort(), ['alongM', 'at', 'isNew', 'name']);
  const rows = townRows(along, END, HERE);
  assert.equal(rows[rows.length - 1].name, 'End', 'the destination last');
  assert.equal(rows[rows.length - 1].dest, true);
  assert.equal(rows.length, 27);
});

test('JP34: two towns within 2 km are one row, the nearer along the line, whatever either holds', { todo: 'test first' }, async () => {
  const { townsAlong } = await import('../../outing/areas');
  const near = townsAlong(TOWNS, HERE, END, []).map((t) => t.name);
  assert.ok(near.includes('T00') && !near.includes('Twin00'), 'the nearer along the line is the row');
  // Whether either has been walked, and the order the towns arrive in, change nothing about which one is kept.
  const walkedTwin = townsAlong(TOWNS, HERE, END, [town('Twin00', 4500 + 900, 100)]).map((t) => t.name);
  const reversed = townsAlong([...TOWNS].reverse(), HERE, END, WALKED).map((t) => t.name);
  assert.deepEqual(walkedTwin, near);
  assert.deepEqual(reversed, near);
});

test('JP2: areasToward is the list spread to its bound, unchanged at the default width', { todo: 'test first' }, async () => {
  const { areasToward, townsAlong, AREA_RULES } = await import('../../outing/areas');
  // What areasToward answered before the list existed, for these towns (captured from the code as it stood).
  const before = areasToward(TOWNS, HERE, END, WALKED).map((a) => [a.name, !!a.isNew]);
  assert.deepEqual(before, [['T00', true], ['T04', true], ['T07', true], ['T12', true], ['T15', true], ['T19', true], ['T23', true], ['End', true]]);
  const few = TOWNS.slice(0, 5);
  const five = town('Five', 24000, 0);
  assert.deepEqual(areasToward(few, HERE, five, []).map((a) => [a.name, !!a.isNew]), [['T00', true], ['T01', true], ['T02', true], ['T03', true], ['T04', true], ['Five', true]]);
  // With no more towns than a look reads, the areas are the list, then the place.
  assert.deepEqual(areasToward(few, HERE, five, []).slice(0, -1).map((a) => a.name), townsAlong(few, HERE, five, []).map((t) => t.name));
  // With more, the areas are a spread of the list: each one is in it, in its order, and the bound holds.
  const list = townsAlong(TOWNS, HERE, END, WALKED).map((t) => t.name);
  const spread = areasToward(TOWNS, HERE, END, WALKED).slice(0, -1).map((a) => a.name);
  assert.ok(spread.length <= AREA_RULES.readMax - 1);
  assert.deepEqual(spread, list.filter((n) => spread.includes(n)));
});

test('JP3: in the order of the line, never by what a town holds, whether it is new or its name', { todo: 'test first' }, async () => {
  const { townsAlong } = await import('../../outing/areas');
  // Names run against the line (Z first): the order is the line's, not the alphabet's.
  const named = Array.from({ length: 6 }, (_, i) => town(String.fromCharCode(90 - i), 5000 * (i + 1), (i % 2) * 800));
  const dest = town('Dest', 40000, 0);
  const base = townsAlong(named, HERE, dest, []);
  assert.deepEqual(base.map((t) => t.name), ['Z', 'Y', 'X', 'W', 'V', 'U']);
  assert.deepEqual(base.map((t) => t.alongM), [...base.map((t) => t.alongM)].sort((a, b) => a - b));
  // New or not, and the order the towns arrive in, change nothing.
  assert.deepEqual(townsAlong([...named].reverse(), HERE, dest, [named[1], named[4]]).map((t) => t.name), base.map((t) => t.name));
  assert.deepEqual(townsAlong(named, HERE, dest, []), townsAlong(named, HERE, dest, []), 'the same inputs, the same rows');
});

test('JP5: the steps in km and miles; the first is today\'s rule; a wider step adds towns, never removes one', { todo: 'test first' }, async () => {
  const { bandWidthM, bandSteps, townsAlong } = await import('../../outing/areas');
  // Today's rule: a fifth of the way, between 3 and 10 km.
  assert.equal(bandWidthM(100000), 10000);
  assert.equal(bandWidthM(10000), 3000);
  assert.equal(bandWidthM(30000), 6000);
  assert.equal(bandWidthM(100000, 0), bandWidthM(100000));
  assert.equal(bandWidthM(100000, 15000), 15000);
  assert.deepEqual(bandSteps('km'), [0, 15000, 40000]);
  assert.deepEqual(bandSteps('mi'), [0, 16093, 40234]);
  assert.equal(bandSteps('km')[0], 0, 'the first step is today\'s rule');
  const off = [town('A', 20000, 4000), town('B', 40000, 12000), town('C', 60000, 30000), town('Line', 80000, 0)];
  const dest = town('Dest', 100000, 0);
  const at0 = townsAlong(off, HERE, dest, []).map((t) => t.name);
  const at1 = townsAlong(off, HERE, dest, [], 15000).map((t) => t.name);
  const at2 = townsAlong(off, HERE, dest, [], 40000).map((t) => t.name);
  assert.deepEqual(at0, ['A', 'Line']);
  assert.deepEqual(at1, ['A', 'B', 'Line']);
  assert.deepEqual(at2, ['A', 'B', 'C', 'Line']);
});

test('JP7: with no town but the destination\'s in the band, the list is the destination alone', { todo: 'test first' }, async () => {
  const { townsAlong } = await import('../../outing/areas');
  const { townRows } = await import('../../outing/journeyPick');
  const dest = town('Dest', 30000, 0);
  const none = townsAlong([town('Behind', -5000, 0), town('Off', 15000, 20000)], HERE, dest, []);
  assert.deepEqual(none, []);
  const rows = townRows(none, dest, HERE);
  assert.deepEqual(rows.map((r) => [r.name, r.dest]), [['Dest', true]]);
});
