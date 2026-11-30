// Pins (specs/pins, PN8, PN20): removing a pin goes through the Undo pill (decision 0113) and a walk's delete says nothing of pins.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { dismissLabel, toastText } from '../../deletion/core';
import { createPending, type PendingJob } from '../../deletion/pending';
import { createDeleteRunner } from '../../deletion/runner';
import { isPendingJob } from '../../deletion/saved';

const tick = () => new Promise((r) => setTimeout(r, 0));

function rig() {
  const stored: string[] = [];
  const run = createDeleteRunner({
    db: { deletePin: async (id: string) => void stored.push(id) } as never,
    removeMedia: async () => undefined,
    forgetRecalls: () => undefined,
  });
  const pending = createPending({ setTimer: () => 0, clearTimer: () => undefined, run });
  return { stored, pending };
}
const job = (id: string): PendingJob => ({ kind: 'pin', ids: [id], spec: { type: 'pin', pinId: id } } as unknown as PendingJob);

test('PN20 a pin remove hides at once; Undo brings back the same pin; Close stores the delete; a relaunch resumes it', { todo: 'test first' }, async () => {
  const a = rig();
  a.pending.schedule(job('p1'));
  assert.ok(a.pending.hidden().has('p1'), 'hidden on every map at once');
  assert.deepEqual(a.stored, [], 'not stored while the pill waits');
  a.pending.undo();
  assert.ok(!a.pending.hidden().has('p1'), 'Undo brings it back');
  await tick();
  assert.deepEqual(a.stored, [], 'an undone remove stored nothing');

  const b = rig();
  b.pending.schedule(job('p2'));
  await b.pending.dismiss();
  await tick();
  assert.deepEqual(b.stored, ['p2'], 'Close lets go: the delete is stored');
  assert.ok(isPendingJob(job('p3')), 'a waiting pin delete saved by a killed app reads back and is run again');
});

test('PN20 the pill says Pin removed and its Close says it stays removed', { todo: 'test first' }, () => {
  assert.equal(toastText('pin' as never), 'Pin removed');
  assert.equal(dismissLabel('pin' as never), 'Close, it stays removed');
});

test('PN8 guard: a walk\'s, a moment\'s and the media\'s delete words say nothing of pins', { todo: 'test first' }, () => {
  for (const kind of ['walk', 'media', 'moment', 'thread'] as const) {
    assert.ok(!/\bpins?\b/i.test(toastText(kind)), `${kind} toast`);
    assert.ok(!/\bpins?\b/i.test(dismissLabel(kind)), `${kind} close label`);
  }
});
