/// <reference types="node" />
/* eslint-disable @typescript-eslint/no-require-imports */
// specs/brought-back-date BD1-BD4 (G28): the slip under today's date wears the moment's own date as a small heading, over the
// reason; its spoken name carries the date. Written before the code: each is a todo until its wiring lands.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { dayPartLine } from '../../resurface/context';
import { labelFor, whenLine } from '../../resurface/lines';
import { at, NOW } from '../resurface/fixtures';

const ROOT = join(__dirname, '../../../..');
const SLIP = readFileSync(join(ROOT, 'src/components/journal/Slip.tsx'), 'utf8');
const core = () => require('../../journal/lines') as { slipHead: (t: number, now: number) => string; slipSpoken: (head: string, label: string, line: string) => string };
const todo = { todo: 'test first' };

test('BD1: the slip\'s head is the moment\'s own day in the day heading\'s words, a past year adding the year', todo, () => {
  assert.equal(core().slipHead(at(2026, 11, 2), NOW), 'Monday, November 2');
  assert.equal(core().slipHead(at(2025, 11, 5), NOW), 'Wednesday, November 5, 2025');
  assert.equal(core().slipHead(at(2024, 1, 1), NOW), 'Monday, January 1, 2024');
});

test('BD1: the longest date is whole, in full words (Wednesday, September 24, 2025)', todo, () => {
  assert.equal(core().slipHead(at(2025, 9, 24), NOW), 'Wednesday, September 24, 2025');
});

test('BD1: the head is drawn from the core line, above the reason and the words, and is no day heading', todo, () => {
  assert.match(SLIP, /slipHead/);
  assert.match(SLIP, /testID="resurfaced-date"/);
  assert.ok(SLIP.indexOf('resurfaced-date') < SLIP.indexOf('resurfaced-label'), 'the date comes before the reason');
  assert.ok(SLIP.indexOf('resurfaced-label') < SLIP.indexOf('styles.words'), 'the reason comes before the words');
  assert.ok(!/day-heading/.test(SLIP), 'JN2 counts day-heading: the slip\'s date is not one');
});

test('BD2: the reason\'s words are the feed\'s own, unchanged, and hold no digit; the head\'s only digits are the date\'s', todo, () => {
  const reasons = [
    labelFor({ kind: 'anniversary', years: 1 }, at(2025, 11, 5), NOW),
    labelFor({ kind: 'anniversary', years: 3 }, at(2023, 11, 5), NOW),
    labelFor({ kind: 'month' }, at(2025, 10, 9), NOW),
    labelFor({ kind: 'thread', name: 'Man' }, at(2026, 1, 1), NOW),
    labelFor({ kind: 'older' }, at(2026, 1, 1), NOW),
    labelFor({ kind: 'older' }, at(2026, 10, 15), NOW),
  ];
  assert.deepEqual(reasons, ['A year ago today', 'Three years ago today', 'Last October', 'You keep coming back to man', 'A while ago', 'Three weeks ago']);
  for (const r of reasons) assert.ok(!/\d/.test(r), r);
  const head = core().slipHead(at(2025, 9, 24), NOW);
  assert.equal(head.replace(/[A-Z][a-z]+ \d{1,2}, \d{4}$/, '').match(/\d/), null);
});

test('BD2: known, filed for the owner: a reason that is the day in words restates the date and the context line\'s day part', todo, () => {
  // Under five weeks old the reason is `whenLine`; the arrival line's day part (`dayPartLine`) leads with the same words. A change that
  // drops the repeat (DEFERRED, "A brought-back slip's reason can restate its own date") makes this test say so.
  const t = at(2026, 10, 15);
  assert.equal(labelFor({ kind: 'older' }, t, NOW), whenLine(t, NOW));
  assert.ok(dayPartLine(t, NOW).startsWith(whenLine(t, NOW)));
  assert.ok(core().slipHead(t, NOW).length > 0);
});

test('BD3: the slip keeps its two buttons, and the date and the reason are plain text inside the open button', todo, () => {
  assert.equal((SLIP.match(/<Pressable/g) ?? []).length, 2);
  const open = SLIP.slice(SLIP.indexOf('testID="resurfaced-open"'), SLIP.indexOf('testID="resurfaced-more"'));
  assert.match(open, /testID="resurfaced-date"/);
  assert.match(open, /testID="resurfaced-label"/);
  const dateLine = SLIP.split('\n').find((l) => l.includes('resurfaced-date')) ?? '';
  assert.ok(!/onPress|accessibilityRole/.test(dateLine), 'the date is not a control');
  assert.ok(core().slipHead(NOW - 40 * 86_400_000, NOW).length > 0);
});

test('BD4: the spoken name puts the date first, then the reason, then the moment\'s own line, and ends "Open"', todo, () => {
  const said = core().slipSpoken('Wednesday, November 5, 2025', 'A year ago today', 'Note, Waiting for someone, Fox Point · Wednesday evening');
  assert.equal(said, 'Wednesday, November 5, 2025. A year ago today. Note, Waiting for someone, Fox Point · Wednesday evening. Open');
});

test('BD4: the slip\'s button is named by the core function with the head and the reason', todo, () => {
  assert.match(SLIP, /slipSpoken\(/);
  assert.match(SLIP, /accessibilityLabel=\{slipSpoken\(/);
});
