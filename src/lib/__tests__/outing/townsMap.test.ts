import assert from 'node:assert/strict';
import { test } from 'node:test';
import { distanceM } from '../../geo';
import { at } from '../walk-planner/grid';

// What the Towns view puts on the map (specs/journey-pick JP19-JP21, JP41): one plain position per town and the faint band, only while the
// view is open, and the frame it asks for. Positions only: nothing here has a name, a kind, a count or a state.

const HERE = at(0, 0);
const END = at(38000, 0);
const TOWNS = [at(8000, 300), at(16000, -400), at(24000, 100), END];

test('JP19: the band is a ring of the given width either side of the way, drawn only while the view is open', async () => {
  const { townsLayer } = await import('../../outing/map');
  const open = townsLayer({ open: true, from: HERE, to: END, towns: TOWNS, widthM: 8000 });
  assert.equal(open.band?.length, 1);
  assert.equal(open.band?.[0].length, 4);
  const [a, b, c, d] = open.band![0];
  // The ring's long sides run beside the way: each corner is 8 km off the line, and the pair at each end is 16 km apart.
  assert.ok(Math.abs(distanceM(a, d) - 16000) < 200, `the end beside you is the band's width both sides (${distanceM(a, d)})`);
  assert.ok(Math.abs(distanceM(b, c) - 16000) < 200);
  assert.ok(distanceM(a, b) > 37000 && distanceM(a, b) < 40000, 'it runs the length of the way');
  const closed = townsLayer({ open: false, from: HERE, to: END, towns: TOWNS, widthM: 8000 });
  assert.deepEqual(closed, { towns: [], band: null });
  assert.deepEqual(townsLayer({ open: true, from: null, to: END, towns: TOWNS, widthM: 8000 }), { towns: [], band: null }, 'with no position nothing is drawn');
});

test('JP41: the dots are positions and nothing else: one per town, no name, kind, count or state, only while the view is open', async () => {
  const { townsLayer } = await import('../../outing/map');
  const open = townsLayer({ open: true, from: HERE, to: END, towns: TOWNS, widthM: 8000 });
  assert.deepEqual(Object.keys(open).sort(), ['band', 'towns']);
  assert.deepEqual(open.towns, TOWNS, 'every town, as it was given, and no more');
  for (const t of open.towns) {
    assert.equal(Array.isArray(t) && t.length === 2 && t.every((n) => typeof n === 'number'), true);
  }
  assert.deepEqual(townsLayer({ open: false, from: HERE, to: END, towns: TOWNS, widthM: 8000 }).towns, []);
});

test('JP21: the frame holds you, the taken towns and the destination, never the whole list', async () => {
  const { townsFit } = await import('../../outing/map');
  const none = townsFit({ you: HERE, dest: END, taken: [] })!;
  assert.ok(none[0] <= HERE[0] && none[2] >= END[0], 'with none taken, you and the destination');
  const far = at(20000, 90000);
  const withTaken = townsFit({ you: HERE, dest: END, taken: [at(16000, -400)] })!;
  assert.ok(withTaken[1] <= none[1], 'a town taken off the line widens the frame');
  assert.ok(withTaken[3] < far[1], 'a listed town that was not taken never does');
  assert.equal(townsFit({ you: null, dest: END, taken: [] }), null, 'with no position there is nothing to frame');
});

test('JP20: a press on the map means the nearest town within reach, else none', async () => {
  const { townNear, townRows } = await import('../../outing/journeyPick');
  const rows = townRows(TOWNS.slice(0, 3).map((t, i) => ({ name: `T${i}`, at: t, alongM: i, isNew: false })), { name: 'End', at: END }, HERE);
  assert.equal(townNear(rows, at(8100, 350), 300), rows[0].key);
  assert.equal(townNear(rows, at(8100, 350), 50), null, 'out of reach');
  assert.equal(townNear(rows, at(15900, -300), 5000), rows[1].key, 'the nearest of those in reach');
  assert.equal(townNear([], HERE, 5000), null);
});
