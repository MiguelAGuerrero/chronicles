import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Recall } from '../../discovery/types';
import type { MomentView } from '../../resurface/types';

// Reminders from anywhere, the pure list (specs/reminders-anywhere, RA3-RA5, RA11, RA14, RA24). Test first: each is a
// todo until its code lands, and each fails for the right reason (the module is not there yet).
const lens = () => import('../../reminders/lens' as string) as Promise<Record<string, any>>;

const DAY = 86_400_000;
const NOW = Date.UTC(2026, 10, 28, 12);
const recall = (id: string, o: Partial<Recall> = {}): Recall => ({ capture_id: id, frequency: 'once', until: null, last_fired_at: null, fired_count: 0, last_walk_id: null, ...o });
const view = (id: string, t: number, o: Partial<MomentView> = {}): MomentView => ({
  id, t, kind: 'text', walkId: null, words: id, place: null, hasMedia: true,
  capture: { id, t, piece_id: id, pieces: [{ id }] } as never,
  ...o,
});
const ids = (rows: { id: string }[]) => rows.map((r) => r.id);
const NONE: ReadonlySet<string> = new Set();

test('RA3: only a live reminder makes a row; one past its end does not', async () => {
  const { reminderMoments } = await lens();
  const moments = [view('a', NOW - 5 * DAY), view('b', NOW - 4 * DAY), view('c', NOW - 3 * DAY), view('d', NOW - 2 * DAY)];
  const recalls = [recall('a'), recall('b', { until: NOW - 1 }), recall('c', { until: NOW + DAY })];
  assert.deepEqual(ids(reminderMoments(recalls, moments, NONE, NOW)), ['a', 'c']);
});

test('RA3: a moment whose pieces carry more than one id is one row, and the moment\'s own id is the key', async () => {
  const { reminderMoments } = await lens();
  const stack = view('s', NOW - DAY, { capture: { id: 's', piece_id: 's', pieces: [{ id: 's' }, { id: 's2' }] } as never });
  assert.deepEqual(ids(reminderMoments([recall('s'), recall('s2')], [stack], NONE, NOW)), ['s']);
});

test('RA3: a moment waiting in Undo, or deleted, is not a row, and is one again when Undo brings it back', async () => {
  const { reminderMoments } = await lens();
  const moments = [view('a', NOW - 2 * DAY), view('b', NOW - DAY)];
  const recalls = [recall('a'), recall('b')];
  assert.deepEqual(ids(reminderMoments(recalls, moments, new Set(['a']), NOW)), ['b']);
  assert.deepEqual(ids(reminderMoments(recalls, moments, NONE, NOW)), ['a', 'b']);
});

test('RA4: oldest first by when the moment was kept, ties by id, and a moment kept years ago and flagged today is first', async () => {
  const { reminderMoments } = await lens();
  const moments = [view('new', NOW - DAY), view('old', NOW - 900 * DAY), view('tie-b', NOW - 5 * DAY), view('tie-a', NOW - 5 * DAY)];
  const recalls = [recall('new'), recall('old'), recall('tie-b'), recall('tie-a')];
  assert.deepEqual(ids(reminderMoments(recalls, moments, NONE, NOW)), ['old', 'tie-a', 'tie-b', 'new']);
});

test('RA4: the order and the rows are the same whatever the reminders\' frequency, end or fired fields; no location is taken', async () => {
  const { reminderMoments } = await lens();
  const moments = [view('a', NOW - 3 * DAY), view('b', NOW - 2 * DAY), view('c', NOW - DAY)];
  const plain = [recall('a'), recall('b'), recall('c')];
  const busy = [
    recall('c', { frequency: 'visit', fired_count: 9, last_fired_at: NOW - 60_000, last_walk_id: 'w' }),
    recall('a', { frequency: 'monthly', until: NOW + 400 * DAY }),
    recall('b', { frequency: 'weekly', fired_count: 1 }),
  ];
  assert.deepEqual(ids(reminderMoments(busy, moments, NONE, NOW)), ids(reminderMoments(plain, moments, NONE, NOW)));
  // (recalls, moments, hidden, now): no position, no clock but `now`.
  assert.equal(reminderMoments.length, 4);
});

test('RA5: a row is the moment\'s own view, unchanged', async () => {
  const { reminderMoments } = await lens();
  const m = view('a', NOW - DAY, { place: 'Fox Point', words: 'The bench by the fountain.' });
  const [row] = reminderMoments([recall('a')], [m], NONE, NOW);
  assert.equal(row, m);
});

test('RA14: a moment whose place is unread is listed with no place claim', async () => {
  const { reminderMoments } = await lens();
  const rows = reminderMoments([recall('a')], [view('a', NOW - DAY, { place: null })], NONE, NOW);
  assert.deepEqual(ids(rows), ['a']);
  assert.equal(rows[0].place, null);
});

test('reminders audit 2: When I get there is offered with no walk open and the keeper knowing, and for nothing else', { todo: 'test first' }, async () => {
  const { walkAllowsLater } = await lens();
  assert.equal(walkAllowsLater({ walkOpen: false, walkKnown: true }), true);
  assert.equal(walkAllowsLater({ walkOpen: true, walkKnown: true }), false, 'a walk open: its destination is the walk\'s');
  assert.equal(walkAllowsLater({ walkOpen: false, walkKnown: false }), false, 'until the keeper knows whether a walk is open');
});

test('reminders audit 2: the place is named by its read place or "Your reminder", and there is none with a walk open, an unknown walk or no fix', { todo: 'test first' }, async () => {
  const { laterTarget } = await lens();
  const here: [number, number] = [-71.4, 41.812];
  const done = (place: string | null) => ({ state: 'done', line: 'x', place, into: null });
  assert.deepEqual(laterTarget({ walkOpen: false, walkKnown: true, at: here, context: done('Fox Point') }), { at: here, label: 'Fox Point' });
  assert.deepEqual(laterTarget({ walkOpen: false, walkKnown: true, at: here, context: done(null) }), { at: here, label: 'Your reminder' }, 'an unread place name');
  assert.deepEqual(laterTarget({ walkOpen: false, walkKnown: true, at: here, context: { state: 'failed' } }), { at: here, label: 'Your reminder' });
  assert.deepEqual(laterTarget({ walkOpen: false, walkKnown: true, at: here }), { at: here, label: 'Your reminder' });
  assert.equal(laterTarget({ walkOpen: true, walkKnown: true, at: here, context: done('Fox Point') }), null);
  assert.equal(laterTarget({ walkOpen: false, walkKnown: false, at: here }), null);
  assert.equal(laterTarget({ walkOpen: false, walkKnown: true, at: null }), null);
});

test('reminders ui 1 (RA5b): a placed moment\'s row claims no place it did not read; a moment with no fix keeps "No place kept"', { todo: 'test first' }, async () => {
  const { placedContext } = await lens();
  const none = { state: 'done', line: 'No place kept · In October, late night · On its own', place: null, into: null };
  assert.equal(placedContext(none, true).line, 'In October, late night · On its own');
  assert.equal(placedContext(none, false), none, 'no fix: it stays');
  const read = { state: 'done', line: 'Fox Point · Monday evening · On its own', place: 'Fox Point', into: null };
  assert.equal(placedContext(read, true), read);
  assert.equal(placedContext(undefined, true), undefined);
  assert.deepEqual(placedContext({ state: 'pending' }, true), { state: 'pending' });
  assert.equal(placedContext({ state: 'done', line: 'No place kept', place: null, into: null }, true), undefined, 'nothing left to say: the card falls back to its time');
});

test('RA11: after Back the walker lands on the row beside one that left: the next, the previous when it was last, none when it was the only one', async () => {
  const { landing } = await lens();
  assert.equal(landing(['a', 'b', 'c'], ['a', 'b', 'c'], 'b'), 'b');
  assert.equal(landing(['a', 'b', 'c'], ['a', 'c'], 'b'), 'c');
  assert.equal(landing(['a', 'b', 'c'], ['a', 'b'], 'c'), 'b');
  assert.equal(landing(['a'], [], 'a'), null);
  assert.equal(landing(['a', 'b', 'c'], ['b'], 'a'), 'b', 'the next that is still there');
});

test('RA24: a reminder kept on a piece that is not the moment\'s own id is not a row, because the viewer would not say it is set', async () => {
  const { reminderMoments } = await lens();
  const stack = view('s', NOW - DAY, { capture: { id: 's', piece_id: 's', pieces: [{ id: 's' }, { id: 's2' }] } as never });
  assert.deepEqual(ids(reminderMoments([recall('s2')], [stack], NONE, NOW)), []);
});
