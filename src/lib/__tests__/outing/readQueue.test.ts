import assert from 'node:assert/strict';
import { test } from 'node:test';

// Which town's map is read next (specs/journey-pick JP9; OJ37): only what a person asked for, one at a time, stopped when it is no longer
// wanted. The effect that runs the queue stays in the hook; these are its decisions.

const none = { held: new Set<string>(), running: new Set<string>(), failed: new Set<string>() };

test('JP9: only what was asked for is read: the proposals\', then the taken, then the opened; no row nobody opened', { todo: 'test first' }, async () => {
  const { wantedReads } = await import('../../outing/readQueue');
  assert.deepEqual(wantedReads({ proposals: ['a', 'b'], taken: ['c', 'a'], opened: ['d', 'b'] }), ['a', 'b', 'c', 'd'], 'each once, in that order');
  assert.deepEqual(wantedReads({ proposals: [], taken: [], opened: [] }), [], 'a list of towns asks for nothing to be read');
  assert.deepEqual(wantedReads({ proposals: [], taken: [], opened: ['x'] }), ['x']);
});

test('JP9: one at a time, in order, never what is held or has failed; Try again clears a failure', { todo: 'test first' }, async () => {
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

test('JP9: a read no longer wanted is stopped: when the destination, the width or the page changes', { todo: 'test first' }, async () => {
  const { staleReads } = await import('../../outing/readQueue');
  assert.deepEqual(staleReads(['a', 'b'], new Set(['b', 'z'])), ['z']);
  assert.deepEqual(staleReads(['a'], new Set()), []);
  assert.deepEqual(staleReads([], new Set(['a'])), ['a'], 'nothing wanted stops everything');
});
