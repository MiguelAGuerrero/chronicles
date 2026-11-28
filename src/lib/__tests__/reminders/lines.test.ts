import assert from 'node:assert/strict';
import { test } from 'node:test';

// Every sentence and label the reminders list writes (specs/reminders-anywhere, RA1, RA7, RA8, RA10, RA12, RA20-RA23,
// RA25). Test first: each is a todo until `lib/reminders/lines` lands.
const lines = () => import('../../reminders/lines' as string) as Promise<Record<string, any>>;

test('RA1: the contents row\'s name and hint are the words the spec gives, and the title is the noun', { todo: 'test first' }, async () => {
  const L = await lines();
  assert.equal(L.REMINDERS, 'Reminders');
  assert.equal(L.REMINDERS_HINT, 'Moments you asked to be reminded of');
});

test('RA7: no line holds a digit or says how many', { todo: 'test first' }, async () => {
  const { REMINDER_LINES } = await lines();
  assert.ok(REMINDER_LINES.length >= 8, 'every line the screen writes is listed');
  for (const l of REMINDER_LINES as string[]) {
    assert.ok(!/\d/.test(l), `a digit in "${l}"`);
    assert.ok(!/\b(a few|several|many|none|all|both|every|each|one|two|three|four|five|six|seven|eight|nine|ten)\b/i.test(l), `a quantity in "${l}"`);
  }
});

test('RA8: the empty line states and does not instruct', { todo: 'test first' }, async () => {
  const { REMINDERS_EMPTY } = await lines();
  assert.equal(REMINDERS_EMPTY, 'No moment has a reminder.');
  assert.ok(!/\b(flag|set|add|tap|press|remind me|try|start|make|create)\b/i.test(REMINDERS_EMPTY), 'no imperative and no verb for setting one');
});

test('RA10: the failed line, and the way to try again', { todo: 'test first' }, async () => {
  const { REMINDERS_FAILED, TRY_AGAIN } = await lines();
  assert.equal(REMINDERS_FAILED, 'Couldn’t read your reminders.');
  assert.equal(TRY_AGAIN, 'Try again');
});

test('RA12: the destination\'s fallback name and the menu\'s words', { todo: 'test first' }, async () => {
  const L = await lines();
  assert.equal(L.WHEN_I_GET_THERE, 'When I get there');
  assert.equal(L.FLAGGED_MOMENT, 'Your flagged moment');
});

test('RA25: the menu says a saved destination is replaced, in words, only when one is saved', { todo: 'test first' }, async () => {
  const { goLabel } = await lines();
  assert.equal(goLabel(false), 'When I get there');
  assert.equal(goLabel(true), 'When I get there: replaces the place you saved');
});

test('RA21: no to-do, remainder or urging word in any line or label', { todo: 'test first' }, async () => {
  const { REMINDER_LINES, REMINDER_LABELS } = await lines();
  const banned = /\b(outstanding|pending|to do|left|remain|remains|remaining|still|yet|waiting|unread|overdue|due|back to|next|first)\b|don.t forget|you have|catch up/i;
  for (const l of [...REMINDER_LINES, ...REMINDER_LABELS] as string[]) assert.ok(!banned.test(l), `"${l}" reads as a to-do or a remainder`);
});

test('RA22: no line says a reminder was cleared, done or gone', { todo: 'test first' }, async () => {
  const { REMINDER_LINES, REMINDER_LABELS } = await lines();
  for (const l of [...REMINDER_LINES, ...REMINDER_LABELS] as string[]) assert.ok(!/\b(cleared|done|removed|gone|dismissed|completed|marked|seen)\b/i.test(l), `"${l}"`);
});

test('RA20: no label names a list or a number of items', { todo: 'test first' }, async () => {
  const { REMINDER_LABELS } = await lines();
  assert.ok(REMINDER_LABELS.length >= 2);
  for (const l of REMINDER_LABELS as string[]) assert.ok(!/\d|\b(list|items?)\b/i.test(l), `"${l}"`);
});
