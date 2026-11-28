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

test('RA3: only a live reminder makes a row; one past its end does not', { todo: 'test first' }, async () => {
  const { reminderMoments } = await lens();
  const moments = [view('a', NOW - 5 * DAY), view('b', NOW - 4 * DAY), view('c', NOW - 3 * DAY), view('d', NOW - 2 * DAY)];
  const recalls = [recall('a'), recall('b', { until: NOW - 1 }), recall('c', { until: NOW + DAY })];
  assert.deepEqual(ids(reminderMoments(recalls, moments, NONE, NOW)), ['a', 'c']);
});

test('RA3: a moment whose pieces carry more than one id is one row, and the moment\'s own id is the key', { todo: 'test first' }, async () => {
  const { reminderMoments } = await lens();
  const stack = view('s', NOW - DAY, { capture: { id: 's', piece_id: 's', pieces: [{ id: 's' }, { id: 's2' }] } as never });
  assert.deepEqual(ids(reminderMoments([recall('s'), recall('s2')], [stack], NONE, NOW)), ['s']);
});

test('RA3: a moment waiting in Undo, or deleted, is not a row, and is one again when Undo brings it back', { todo: 'test first' }, async () => {
  const { reminderMoments } = await lens();
  const moments = [view('a', NOW - 2 * DAY), view('b', NOW - DAY)];
  const recalls = [recall('a'), recall('b')];
  assert.deepEqual(ids(reminderMoments(recalls, moments, new Set(['a']), NOW)), ['b']);
  assert.deepEqual(ids(reminderMoments(recalls, moments, NONE, NOW)), ['a', 'b']);
});

test('RA4: oldest first by when the moment was kept, ties by id, and a moment kept years ago and flagged today is first', { todo: 'test first' }, async () => {
  const { reminderMoments } = await lens();
  const moments = [view('new', NOW - DAY), view('old', NOW - 900 * DAY), view('tie-b', NOW - 5 * DAY), view('tie-a', NOW - 5 * DAY)];
  const recalls = [recall('new'), recall('old'), recall('tie-b'), recall('tie-a')];
  assert.deepEqual(ids(reminderMoments(recalls, moments, NONE, NOW)), ['old', 'tie-a', 'tie-b', 'new']);
});

test('RA4: the order and the rows are the same whatever the reminders\' frequency, end or fired fields; no location is taken', { todo: 'test first' }, async () => {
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

test('RA5: a row is the moment\'s own view, unchanged', { todo: 'test first' }, async () => {
  const { reminderMoments } = await lens();
  const m = view('a', NOW - DAY, { place: 'Fox Point', words: 'The bench by the fountain.' });
  const [row] = reminderMoments([recall('a')], [m], NONE, NOW);
  assert.equal(row, m);
});

test('RA14: a moment whose place is unread is listed with no place claim', { todo: 'test first' }, async () => {
  const { reminderMoments } = await lens();
  const rows = reminderMoments([recall('a')], [view('a', NOW - DAY, { place: null })], NONE, NOW);
  assert.deepEqual(ids(rows), ['a']);
  assert.equal(rows[0].place, null);
});

test('RA14: When I get there is offered for a moment with a fix and no walk open, and for nothing else', { todo: 'test first' }, async () => {
  const { canGoLater } = await lens();
  assert.equal(canGoLater({ walkOpen: false, walkKnown: true, hasFix: true }), true);
  assert.equal(canGoLater({ walkOpen: true, walkKnown: true, hasFix: true }), false);
  assert.equal(canGoLater({ walkOpen: false, walkKnown: false, hasFix: true }), false, 'until the keeper knows whether a walk is open');
  assert.equal(canGoLater({ walkOpen: false, walkKnown: true, hasFix: false }), false);
});

test('RA11: after Back the walker lands on the row beside one that left: the next, the previous when it was last, none when it was the only one', { todo: 'test first' }, async () => {
  const { landing } = await lens();
  assert.equal(landing(['a', 'b', 'c'], ['a', 'b', 'c'], 'b'), 'b');
  assert.equal(landing(['a', 'b', 'c'], ['a', 'c'], 'b'), 'c');
  assert.equal(landing(['a', 'b', 'c'], ['a', 'b'], 'c'), 'b');
  assert.equal(landing(['a'], [], 'a'), null);
  assert.equal(landing(['a', 'b', 'c'], ['b'], 'a'), 'b', 'the next that is still there');
});

test('RA24: a reminder kept on a piece that is not the moment\'s own id is not a row, because the viewer would not say it is set', { todo: 'test first' }, async () => {
  const { reminderMoments } = await lens();
  const stack = view('s', NOW - DAY, { capture: { id: 's', piece_id: 's', pieces: [{ id: 's' }, { id: 's2' }] } as never });
  assert.deepEqual(ids(reminderMoments([recall('s2')], [stack], NONE, NOW)), []);
});
