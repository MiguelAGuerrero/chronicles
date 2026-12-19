import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { CollectedFeatures } from '../../../components/map/types';
import { createScenicRead } from '../../nav/scenicRead/shell';
import { corridorBounds } from '../../nav/scenicSignals';
import { tilesIn } from '../../tileMath';
import type { LngLat } from '../../types';
import { fakePorts } from '../fakes';
import { at, names, roads } from '../foxPoint';

// Scenic routes, SR9 and SR13: the corridor's read, a shell over fakes. It asks only the tile host
// and Overture for the tiles between the two ends; a failure or a Cancel gives nothing, so the
// walk screen goes the direct way.

const URL = 'https://tiles.example/{z}/{x}/{y}.pbf';
const park: LngLat[][] = [[at(0.5, 0.8), at(2.5, 0.8), at(2.5, 1.2), at(0.5, 1.2), at(0.5, 0.8)]];
const features = (): CollectedFeatures => ({
  roads,
  names,
  places: [],
  pois: [
    { geometry: { type: 'Point', coordinates: at(1.5, 1) }, properties: { class: 'park', subclass: 'park', name: 'Fox Point Park' }, zoom: 14 },
    { geometry: { type: 'Point', coordinates: at(2, 1.2) }, properties: { class: 'monument', subclass: 'monument', name: 'Old Bell' }, zoom: 14 },
  ],
  landcover: [{ geometry: { type: 'Polygon', coordinates: park }, properties: { class: 'grass', subclass: 'park' }, zoom: 14 }],
  complete: true,
});

async function setup() {
  const p = fakePorts();
  await p.db.setMeta('tile_url', URL);
  await p.db.setMeta('tile_build', 'b1');
  const calls: { host: string; tiles: [number, number][] }[] = [];
  const io = {
    fetchTiles: async (url: string, tiles: [number, number][], _zoom?: number, _stop?: () => boolean) => {
      calls.push({ host: url, tiles });
      return features();
    },
    readOverture: async (tiles: [number, number][], _stop?: () => boolean) => {
      calls.push({ host: 'overture', tiles });
      return null;
    },
  };
  return { p, io, calls };
}

const from = at(0, 0);
const to = at(3, 0);

test('SR13: only the tile host and Overture are asked, for the corridor\'s tiles', async () => {
  const { p, io, calls } = await setup();
  const r = await createScenicRead(p, io).read(from, to, () => false);
  assert.ok(r, 'a read');
  const want = tilesIn(corridorBounds(from, to));
  assert.deepEqual(calls.map((c) => c.host).sort(), [URL, 'overture'].sort());
  for (const c of calls) assert.deepEqual(c.tiles, want);
  assert.ok(r.segments.length > 0, 'the streets');
  assert.equal(r.signals.green.length, 1);
  assert.equal(r.signals.green[0].name, 'Fox Point Park', 'named by the park inside it');
  assert.ok(Array.isArray(r.signals.storefronts), 'no Overture: storefronts from the map alone');
});

test('SR13: Cancel during the read gives nothing', async () => {
  const { p, io } = await setup();
  let stop = false;
  const slow = { ...io, fetchTiles: async (...a: Parameters<typeof io.fetchTiles>) => { stop = true; return io.fetchTiles(...a); } };
  assert.equal(await createScenicRead(p, slow).read(from, to, () => stop), null);
});

test('SR9: a failed tile read, or no tile host yet, gives nothing', async () => {
  const { p, io } = await setup();
  const failing = { ...io, fetchTiles: async () => { throw new Error('offline'); } };
  assert.equal(await createScenicRead(p, failing).read(from, to, () => false), null);
  const bare = fakePorts();
  assert.equal(await createScenicRead(bare, io).read(from, to, () => false), null, 'no tile_url');
});

test('SR6: a found place is said as found; a kind switched off is no sight', async () => {
  const { p, io } = await setup();
  const r = await createScenicRead(p, io).read(from, to, () => false);
  assert.deepEqual(r?.signals.sights.map((s) => [s.name, s.found]), [['Old Bell', false]]);
  await p.db.setMeta('explore_hidden', JSON.stringify(['monuments']));
  const off = await createScenicRead(p, io).read(from, to, () => false);
  assert.deepEqual(off?.signals.sights, []);
});

test('presence-and-kinds audit 6: a choice saved before Community spaces existed hides it from the sights too (PK18)', async () => {
  const { p, io } = await setup();
  await p.db.setMeta('explore_hidden', JSON.stringify(['museums']));
  const arts = { geometry: { type: 'Point', coordinates: at(2, 0.2) }, properties: { class: 'art_gallery', subclass: 'arts_centre', name: 'Banana Factory' }, zoom: 14 };
  const withArts = { ...io, fetchTiles: async () => ({ ...features(), pois: [...features().pois, arts] }) };
  const r = await createScenicRead(p, withArts).read(from, to, () => false);
  assert.ok(r);
  assert.ok(!r.signals.sights.some((s) => s.name === 'Banana Factory'), 'hidden with Museums and galleries');
  await p.db.setMeta('explore_kinds_known', JSON.stringify(['museums', 'community']));
  const again = await createScenicRead(p, withArts).read(from, to, () => false);
  assert.ok(again!.signals.sights.some((s) => s.name === 'Banana Factory'), 'saved since: the walker\'s own choice');
});

// specs/new-to-you-route NU3, NU3b, NU4 (G29), written before the code (todos first, commit a8744d26). The walks the
// row reads are the replay's own: `streetKeysBefore` for the walked keys, and an unsnapped stopped walk near the way is unread.
const summary = (walk_id: string) => ({
  walk_id, build: 'b1', distance_m: 100, duration_ms: 60_000, new_streets: 1, streets_walked: 1,
  photos: 0, videos: 0, voices: 0, notes: 0, streets_read: true,
});
/** A stopped walk, snapped (its visited rows say the streets it credited) or not, with fixes along `path`. */
async function walkOf(p: Awaited<ReturnType<typeof setup>>['p'], id: string, path: LngLat[], keys: string[] | null, more: { open?: boolean } = {}) {
  await p.db.createWalk({ id, started_at: 1000 * (1 + Number(id.replace(/\D/g, '') || 0)), ended_at: more.open ? null : 5_000_000, title: null, epilogue: null, open: !!more.open, area: null, snapped_build: null });
  await p.db.appendPoints(path.map((q, i) => ({ walk_id: id, t: 1000 + i * 5000, lat: q[1], lon: q[0], accuracy_m: 8, speed: 1.4, course: null })));
  if (keys) await p.db.saveSnap(id, [], keys.map((street_key, i) => ({ segment_id: `${id}-${i}`, walk_id: id, covered_fraction: 1, first_t: 1, street_key })), summary(id), null, true);
}
const nearTheWay = [at(0.2, 0.05), at(2.8, 0.05)];
const farAway = [at(500, 500), at(500.5, 500)];
const newNames = (r: Awaited<ReturnType<ReturnType<typeof createScenicRead>['read']>>) => r?.signals.newToYou?.streets.map((s) => s.name).sort();

test('NU3: the walked streets come from every walk, by street key; the rest of the corridor is new', async () => {
  const { p, io } = await setup();
  await walkOf(p, 'w1', nearTheWay, ['name:Wickenden Street']);
  const r = await createScenicRead(p, io).read(from, to, () => false, { newToYou: true });
  assert.equal(r?.signals.newToYou?.ground, 'read');
  assert.deepEqual(newNames(r), ['Transit Street'], 'Wickenden Street was walked; Transit Street was not');
  await walkOf(p, 'w2', farAway, ['name:Transit Street']);
  const both = await createScenicRead(p, io).read(from, to, () => false, { newToYou: true });
  assert.deepEqual(newNames(both), [], 'a walk far from the way credited Transit Street too: every walk counts');
  const open = await createScenicRead(p, io).read(from, to, () => false, { newToYou: true, openTrace: [[at(0, 1), at(3, 1)]] });
  assert.deepEqual(newNames(open), [], 'the open walk\'s own trace drops the street it has been down');
});

test('NU3: with no walk at all, the ground is none', async () => {
  const { p, io } = await setup();
  const r = await createScenicRead(p, io).read(from, to, () => false, { newToYou: true });
  assert.equal(r?.signals.newToYou?.ground, 'none');
});

test('tend navigation T90: with no stopped walk the walk under way is the first; one stopped walk, near or far, makes it not', async () => {
  const { p, io } = await setup();
  await walkOf(p, 'open', nearTheWay, null, { open: true });
  const r = await createScenicRead(p, io).read(from, to, () => false, { newToYou: true });
  assert.deepEqual(r?.signals.newToYou, { ground: 'none', streets: [], walked: [], first: true }, 'only the open walk: none, and the first');
  await walkOf(p, 'w1', farAway, ['name:Elsewhere Street']);
  const later = await createScenicRead(p, io).read(from, to, () => false, { newToYou: true });
  assert.deepEqual(later?.signals.newToYou, { ground: 'none', streets: [], walked: [] }, 'a stopped walk far from the way: none, not the first');
});

test('NU3b: with the switch off nothing is read: no walk, no trace, no visited row, and no signal', async () => {
  const { p, io } = await setup();
  await walkOf(p, 'w1', nearTheWay, ['name:Wickenden Street']);
  p.log.clear();
  const r = await createScenicRead(p, io).read(from, to, () => false);
  assert.ok(r, 'the corridor is read as before');
  assert.equal(r.signals.newToYou, undefined);
  const asked = p.log.calls('db.');
  for (const call of ['db.listWalks', 'db.getPoints', 'db.streetKeysBefore', 'db.visitedSegmentIds']) assert.ok(!asked.includes(call), `${call} is not asked`);
  const off = await createScenicRead(p, io).read(from, to, () => false, { newToYou: false });
  assert.equal(off?.signals.newToYou, undefined);
});

test('NU3b: with it on, one streetKeysBefore and one listWalks; a read that never answers gives unread after its time, the rest untouched', async () => {
  const { p, io } = await setup();
  await walkOf(p, 'w1', nearTheWay, ['name:Wickenden Street']);
  p.log.clear();
  await createScenicRead(p, io).read(from, to, () => false, { newToYou: true });
  const asked = p.log.calls('db.');
  assert.equal(asked.filter((c) => c === 'db.streetKeysBefore').length, 1);
  assert.equal(asked.filter((c) => c === 'db.listWalks').length, 1);
  assert.ok(!asked.includes('db.getPoints'), 'a snapped walk is not read by its trace');
  (p.db as unknown as { streetKeysBefore: () => Promise<Set<string>> }).streetKeysBefore = () => new Promise(() => {});
  const r = await createScenicRead(p, io, 20).read(from, to, () => false, { newToYou: true });
  assert.deepEqual(r?.signals.newToYou, { ground: 'unread', streets: [], walked: [] }, 'past its time: no row, nothing called new');
  assert.equal(r?.signals.green.length, 1, 'the other leanings are untouched');
});

test('NU3b: a failed read of the walks gives unread, never a failed corridor read', async () => {
  const { p, io } = await setup();
  p.db.failNext('listWalks', new Error('disk'));
  const r = await createScenicRead(p, io).read(from, to, () => false, { newToYou: true });
  assert.ok(r, 'the corridor is read');
  assert.equal(r.signals.newToYou?.ground, 'unread');
});

test('NU4: an unsnapped stopped walk with a fix in the corridor is unread; one far from the way changes nothing', async () => {
  const { p, io } = await setup();
  await walkOf(p, 'w1', nearTheWay, ['name:Wickenden Street']);
  await walkOf(p, 'w2', farAway, null);
  const far = await createScenicRead(p, io).read(from, to, () => false, { newToYou: true });
  assert.equal(far?.signals.newToYou?.ground, 'read', 'an unsnapped walk far from the way');
  assert.ok(p.log.calls('db.getPoints').length >= 1, 'its trace was read to see');
  await walkOf(p, 'w3', nearTheWay, null);
  const near = await createScenicRead(p, io).read(from, to, () => false, { newToYou: true });
  assert.deepEqual(near?.signals.newToYou, { ground: 'unread', streets: [], walked: [] }, 'an unsnapped walk near the way: no row, nothing called new');
});

test('NU4 (QE5): a fix after a stopped walk\'s end is not the walk\'s: it makes the walk neither near the way nor unread', async () => {
  const { p, io } = await setup();
  await p.db.createWalk({ id: 'w9', started_at: 1000, ended_at: 20_000, title: null, epilogue: null, open: false, area: null, snapped_build: null });
  await p.db.appendPoints([
    { walk_id: 'w9', t: 1000, lat: farAway[0][1], lon: farAway[0][0], accuracy_m: 8, speed: 1.4, course: null },
    { walk_id: 'w9', t: 900_000, lat: nearTheWay[0][1], lon: nearTheWay[0][0], accuracy_m: 8, speed: 1.4, course: null },
  ]);
  const r = await createScenicRead(p, io).read(from, to, () => false, { newToYou: true });
  assert.equal(r?.signals.newToYou?.ground, 'none', 'read up to the walk\'s end, the late fix is not counted: not unread, and no walked street near');
});

test('new-to-you-route audit 3: Cancel during a read of the walks that never answers ends the find at once', async () => {
  const { p, io } = await setup();
  await walkOf(p, 'w1', nearTheWay, ['name:Wickenden Street']);
  (p.db as unknown as { streetKeysBefore: () => Promise<Set<string>> }).streetKeysBefore = () => new Promise(() => {});
  let cancelled = false;
  setTimeout(() => { cancelled = true; }, 30);
  const started = Date.now();
  // The read's own time-out is far off (a minute): only the cancel can end it.
  const r = await Promise.race([
    createScenicRead(p, io, 60_000).read(from, to, () => cancelled, { newToYou: true }),
    new Promise<'hung'>((res) => setTimeout(() => res('hung'), 1500)),
  ]);
  assert.notEqual(r, 'hung', 'the find ended when Cancel landed, not when the walks answered');
  assert.equal(r, null, 'a cancelled read gives nothing');
  assert.ok(Date.now() - started < 1000, 'within a poll or two of the cancel');
});

test('NU4: an open walk is not one of the walks read', async () => {
  const { p, io } = await setup();
  await walkOf(p, 'w1', nearTheWay, ['name:Wickenden Street']);
  await walkOf(p, 'w2', nearTheWay, null, { open: true });
  const r = await createScenicRead(p, io).read(from, to, () => false, { newToYou: true });
  assert.equal(r?.signals.newToYou?.ground, 'read');
});

test('NU4: more than eight unsnapped stopped walks are not looked at one by one: unread, no trace read', async () => {
  const { p, io } = await setup();
  for (let i = 1; i <= 9; i++) await walkOf(p, `w${i}`, farAway, null);
  p.log.clear();
  const r = await createScenicRead(p, io).read(from, to, () => false, { newToYou: true });
  assert.equal(r?.signals.newToYou?.ground, 'unread');
  assert.ok(!p.log.calls('db.getPoints').length, 'no trace was read');
});

test('NU4: after clearSnappedBuilds, nine unsnapped walks far from the way give unread (the cap, documented)', async () => {
  const { p, io } = await setup();
  for (let i = 1; i <= 9; i++) await walkOf(p, `w${i}`, farAway, ['name:Wickenden Street']);
  const before = await createScenicRead(p, io).read(from, to, () => false, { newToYou: true });
  assert.equal(before?.signals.newToYou?.ground, 'read', 'snapped: read');
  await p.db.clearSnappedBuilds();
  const after = await createScenicRead(p, io).read(from, to, () => false, { newToYou: true });
  assert.equal(after?.signals.newToYou?.ground, 'unread', 'a rules change leaves every walk unsnapped: no row until the walks are read again');
});
