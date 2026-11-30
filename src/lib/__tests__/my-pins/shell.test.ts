// Pins (specs/pins, PN1, PN17, PN20, PN21, PN24): the shell over fakePorts(), written before its code.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fakePorts } from '../fakes';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const shell = (): Promise<any> => import('../../myPins/shell' as string);
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

async function make(p = fakePorts()) {
  const { createMyPins } = await shell();
  const scheduled: unknown[] = [];
  const pins = createMyPins({ db: p.db, clock: p.clock, newId: p.newId, deletions: { schedule: (job: unknown) => void scheduled.push(job) } });
  return { p, pins, scheduled };
}

test('PN1 place is busy while saving: two calls keep one pin', { todo: 'test first' }, async () => {
  const { p, pins } = await make();
  const [a, b] = await Promise.all([pins.place([-75.2, 40.6]), pins.place([-75.2, 40.6])]);
  assert.equal((await (p.db as Any).listPins()).length, 1);
  assert.ok(a.ok !== b.ok || (a.ok && b.ok && a.pin.id === b.pin.id), 'the second call keeps no second pin');
});

test('PN1 placing keeps the point, the time and no name, and tells the screen reader once', { todo: 'test first' }, async () => {
  const { p, pins } = await make();
  const r = await pins.place([-75.2, 40.6]);
  assert.equal(r.ok, true);
  const [pin] = await (p.db as Any).listPins();
  assert.deepEqual([pin.lon, pin.lat, pin.name, pin.set_at], [-75.2, 40.6, null, p.clock.now()]);
  assert.equal(r.said, 'Spot pinned.');
});

test('PN17 setting a pin as the destination leaves the pin; clearing or reaching the destination leaves it too', { todo: 'test first' }, async () => {
  const { p, pins } = await make();
  const r = await pins.place([-75.2, 40.6]);
  // The destination is Navigate's meta; the pin store is separate and nothing there writes to it.
  await p.db.setMeta('nav', JSON.stringify({ walk_id: null, dest: { at: [-75.2, 40.6], label: 'Your spot', kind: 'point' } }));
  assert.equal((await (p.db as Any).listPins()).length, 1);
  await p.db.setMeta('nav', '');
  assert.deepEqual((await (p.db as Any).listPins()).map((x: { id: string }) => x.id), [r.pin.id]);
  assert.ok(!p.log.effects('db.').some((e: string) => e.includes('deletePin')), 'no delete came of the destination');
});

test('PN20 remove hands the delete to the pill: the pin is hidden at once and stored only when the pill lets go', { todo: 'test first' }, async () => {
  const { p, pins, scheduled } = await make();
  const r = await pins.place([-75.2, 40.6]);
  pins.remove(r.pin.id);
  assert.equal(scheduled.length, 1);
  assert.deepEqual(scheduled[0], { kind: 'pin', ids: [r.pin.id], spec: { type: 'pin', pinId: r.pin.id } });
  assert.equal((await (p.db as Any).listPins()).length, 1, 'still stored until the pill lets go');
});

test('PN21 a failed addPin or renamePin keeps nothing and says Couldn\'t pin that. Try again.; Retry writes once', { todo: 'test first' }, async () => {
  const { p, pins } = await make();
  (p.db as Any).failNext('addPin');
  const bad = await pins.place([-75.2, 40.6]);
  assert.equal(bad.ok, false);
  assert.equal(bad.words, "Couldn't pin that. Try again.");
  assert.equal((await (p.db as Any).listPins()).length, 0, 'nothing half-written');
  const good = await pins.place([-75.2, 40.6]);
  assert.equal(good.ok, true);
  assert.equal((await (p.db as Any).listPins()).length, 1);
  (p.db as Any).failNext('renamePin');
  const r = await pins.rename(good.pin.id, 'Camp');
  assert.equal(r.ok, false);
  assert.equal((await (p.db as Any).listPins())[0].name, null, 'the old name stands');
});

test('PN24 listPins is read at mount and on the change notice; no write but by place, rename, remove', { todo: 'test first' }, async () => {
  const { p, pins } = await make();
  assert.equal(p.log.calls('db.listPins').length, 0, 'nothing read before a map asks');
  let heard = 0;
  const off = pins.onChange(() => heard++);
  await pins.place([-75.2, 40.6]);
  assert.equal(heard, 1, 'the change notice');
  off();
  await pins.list();
  assert.deepEqual(p.log.effects('db.').filter((e: string) => /Pin/.test(e)), ['db.addPin']);
});
