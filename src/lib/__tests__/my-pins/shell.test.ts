// Pins (specs/pins, PN1, PN17, PN20, PN21, PN24): the shell over fakePorts(), written before its code.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fakePorts } from '../fakes';

import { createMyPins, type PlaceResult } from '../../myPins/shell';

/** A place that kept its pin: fails the test when it did not. */
function kept(r: PlaceResult) {
  if (!r.ok) throw new Error(`not kept: ${r.words}`);
  return r;
}
/** A place that failed: fails the test when it kept. */
function failed(r: PlaceResult) {
  if (r.ok) throw new Error('kept');
  return r;
}


async function make(p = fakePorts()) {
  const scheduled: unknown[] = [];
  const waiting = new Set<string>();
  const dismissed: number[] = [];
  const pins = createMyPins({
    db: p.db, clock: p.clock, newId: p.newId,
    deletions: {
      schedule: (job) => { scheduled.push(job); for (const id of job.ids) waiting.add(id); },
      hidden: () => waiting,
      // The pill's Close: the waiting delete is stored now, and nothing waits (decision 0113).
      dismiss: async () => { for (const id of [...waiting]) { await p.db.deletePin(id); waiting.delete(id); } dismissed.push(1); },
    },
  });
  return { p, pins, scheduled, waiting, dismissed };
}

test('PN1 place is busy while saving: two calls keep one pin', async () => {
  const { p, pins } = await make();
  const [a, b] = await Promise.all([pins.place([-75.2, 40.6]), pins.place([-75.2, 40.6])]);
  assert.equal((await p.db.listPins()).length, 1);
  assert.ok(a.ok !== b.ok || (a.ok && b.ok && a.pin.id === b.pin.id), 'the second call keeps no second pin');
});

test('PN1 placing keeps the point, the time and no name, and tells the screen reader once', async () => {
  const { p, pins } = await make();
  const r = kept(await pins.place([-75.2, 40.6]));
  assert.equal(r.ok, true);
  const [pin] = await p.db.listPins();
  assert.deepEqual([pin.lon, pin.lat, pin.name, pin.set_at], [-75.2, 40.6, null, p.clock.now()]);
  assert.equal(r.said, 'Spot pinned.');
});

test('PN17 setting a pin as the destination leaves the pin; clearing or reaching the destination leaves it too', async () => {
  const { p, pins } = await make();
  const r = kept(await pins.place([-75.2, 40.6]));
  // The destination is Navigate's meta; the pin store is separate and nothing there writes to it.
  await p.db.setMeta('nav', JSON.stringify({ walk_id: null, dest: { at: [-75.2, 40.6], label: 'Your spot', kind: 'point' } }));
  assert.equal((await p.db.listPins()).length, 1);
  await p.db.setMeta('nav', '');
  assert.deepEqual((await p.db.listPins()).map((x: { id: string }) => x.id), [r.pin.id]);
  assert.ok(!p.log.effects('db.').some((e: string) => e.includes('deletePin')), 'no delete came of the destination');
});

test('PN20 remove hands the delete to the pill: the pin is hidden at once and stored only when the pill lets go', async () => {
  const { p, pins, scheduled } = await make();
  const r = kept(await pins.place([-75.2, 40.6]));
  pins.remove(r.pin.id);
  assert.equal(scheduled.length, 1);
  assert.deepEqual(scheduled[0], { kind: 'pin', ids: [r.pin.id], spec: { type: 'pin', pinId: r.pin.id } });
  assert.equal((await p.db.listPins()).length, 1, 'still stored until the pill lets go');
});

test('PN21 a failed addPin or renamePin keeps nothing and says Couldn\'t pin that. Try again.; Retry writes once', async () => {
  const { p, pins } = await make();
  p.db.failNext('addPin');
  const bad = failed(await pins.place([-75.2, 40.6]));
  assert.equal(bad.ok, false);
  assert.equal(bad.words, "Couldn't pin that. Try again.");
  assert.equal((await p.db.listPins()).length, 0, 'nothing half-written');
  const good = kept(await pins.place([-75.2, 40.6]));
  assert.equal(good.ok, true);
  assert.equal((await p.db.listPins()).length, 1);
  p.db.failNext('renamePin');
  const r = await pins.rename(good.pin.id, 'Camp');
  assert.equal(r.ok, false);
  assert.equal((await p.db.listPins())[0].name, null, 'the old name stands');
});

test('PN24 listPins is read at mount and on the change notice; no write but by place, rename, remove', async () => {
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

test('pins audit 4 a pin placed at the spot of one waiting in Undo is kept, and the waiting removal is stored silently', { todo: 'test first' }, async () => {
  const { p, pins, dismissed } = await make();
  const old = kept(await pins.place([-75.2, 40.6]));
  pins.remove(old.pin.id);
  // Hidden on every map while it waits: the long press's card offers Pin this spot again.
  const again = kept(await pins.place([-75.2, 40.6]));
  assert.notEqual(again.pin.id, old.pin.id, 'a new pin, not the removed one');
  assert.equal(dismissed.length, 1, 'the pending removal was dismissed, with no pill and no words of its own');
  assert.deepEqual((await p.db.listPins()).map((x) => x.id), [again.pin.id], 'the removed pin is gone and the new one stands');
});

test('pins audit 4 a pin that is not waiting in Undo still refuses a second pin on it, and dismisses nothing', async () => {
  const { pins, dismissed } = await make();
  kept(await pins.place([-75.2, 40.6]));
  assert.equal(failed(await pins.place([-75.2, 40.6])).words, null);
  assert.equal(dismissed.length, 0);
});
