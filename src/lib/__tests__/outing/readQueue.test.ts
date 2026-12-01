import assert from 'node:assert/strict';
import { test } from 'node:test';

// Which town's map is read next (specs/journey-pick JP9; OJ37): only what a person asked for, one at a time, and never discarded for
// asking something else. The effect that runs the queue stays in the hook; these are its decisions.

const none = { held: new Set<string>(), running: new Set<string>(), failed: new Set<string>() };

test('JP9: only what was asked for is read: the proposals\', then the taken, then the opened; no row nobody opened', async () => {
  const { wantedReads } = await import('../../outing/readQueue');
  assert.deepEqual(wantedReads({ proposals: ['a', 'b'], taken: ['c', 'a'], opened: ['d', 'b'], viewOpen: true }), ['a', 'b', 'c', 'd'], 'each once, in that order');
  assert.deepEqual(wantedReads({ proposals: [], taken: [], opened: [], viewOpen: true }), [], 'a list of towns asks for nothing to be read');
  assert.deepEqual(wantedReads({ proposals: [], taken: [], opened: ['x'], viewOpen: true }), ['x']);
});

test('JP9: one at a time, in order, never what is held or has failed; Try again clears a failure', async () => {
  const { nextRead } = await import('../../outing/readQueue');
  const wanted = ['a', 'b', 'c'];
  assert.equal(nextRead(wanted, none), 'a');
  assert.equal(nextRead(wanted, { ...none, held: new Set(['a']) }), 'b');
  assert.equal(nextRead(wanted, { ...none, held: new Set(['a']), failed: new Set(['b']) }), 'c', 'a failed read is not asked again by itself');
  assert.equal(nextRead(wanted, { ...none, running: new Set(['a']) }), null, 'one at a time');
  assert.equal(nextRead(wanted, { ...none, held: new Set(wanted) }), null);
  assert.equal(nextRead([], none), null);
  // Try again: the failure is cleared by the caller and the town is next.
  assert.equal(nextRead(wanted, { ...none, held: new Set(['a']), failed: new Set() }), 'b');
});

test('JP49: a town already read is never read again, whatever is opened or closed around it', async () => {
  const { nextRead } = await import('../../outing/readQueue');
  // A row closed and opened again: its key is wanted again and is held, so nothing is asked.
  assert.equal(nextRead(['a'], { ...none, held: new Set(['a']) }), null);
  // A second row opened while the first is read: nothing new starts until it lands, and it is not asked again then.
  assert.equal(nextRead(['a', 'b'], { ...none, running: new Set(['a']) }), null);
  assert.equal(nextRead(['a', 'b'], { ...none, held: new Set(['a']) }), 'b');
});
