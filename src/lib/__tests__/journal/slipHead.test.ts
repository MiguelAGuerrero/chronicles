/// <reference types="node" />
/* eslint-disable @typescript-eslint/no-require-imports */
// specs/brought-back-date BD1-BD4 (G28): the slip under today's date wears the moment's own date as a small heading, over the
// reason; its spoken name carries the date. Written before the code: each is a todo until its wiring lands.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import ts from 'typescript';
import { dayPartLine } from '../../resurface/context';
import { labelFor, whenLine } from '../../resurface/lines';
import { at, NOW } from '../resurface/fixtures';

const ROOT = join(__dirname, '../../../..');
const SLIP = readFileSync(join(ROOT, 'src/components/journal/Slip.tsx'), 'utf8');

/** The arguments of every call to `name` in a TSX source, as written (brought-back-date audit 4: the wiring is read from the syntax tree, not scanned for a word). */
const callsOf = (src: string, name: string): string[][] => {
  const out: string[][] = [];
  const visit = (n: ts.Node) => {
    if (ts.isCallExpression(n) && ts.isIdentifier(n.expression) && n.expression.text === name) out.push(n.arguments.map((a) => a.getText()));
    ts.forEachChild(n, visit);
  };
  const file = ts.createSourceFile('Slip.tsx', src, ts.ScriptTarget.ES2022, true, ts.ScriptKind.TSX);
  visit(file);
  return out;
};
/** The attribute names of the JSX element whose testID is `id`, and its tag. */
const elementOf = (src: string, id: string): { tag: string; attrs: string[] } | null => {
  let found: { tag: string; attrs: string[] } | null = null;
  const visit = (n: ts.Node) => {
    if (ts.isJsxOpeningElement(n) || ts.isJsxSelfClosingElement(n)) {
      const attrs = n.attributes.properties.filter(ts.isJsxAttribute);
      if (attrs.some((a) => a.name.getText() === 'testID' && a.initializer?.getText() === `"${id}"`)) found = { tag: n.tagName.getText(), attrs: attrs.map((a) => a.name.getText()) };
    }
    ts.forEachChild(n, visit);
  };
  visit(ts.createSourceFile('Slip.tsx', src, ts.ScriptTarget.ES2022, true, ts.ScriptKind.TSX));
  return found;
};
const core = () => require('../../journal/lines') as { slipHead: (t: number, now: number) => string; slipSpoken: (head: string, label: string, line: string) => string };

test('BD1: the slip\'s head is the moment\'s own day in the day heading\'s words, a past year adding the year', () => {
  assert.equal(core().slipHead(at(2026, 11, 2), NOW), 'Monday, November 2');
  assert.equal(core().slipHead(at(2025, 11, 5), NOW), 'Wednesday, November 5, 2025');
  assert.equal(core().slipHead(at(2024, 1, 1), NOW), 'Monday, January 1, 2024');
});

test('BD1: the longest date is whole, in full words (Wednesday, September 24, 2025)', () => {
  assert.equal(core().slipHead(at(2025, 9, 24), NOW), 'Wednesday, September 24, 2025');
});

test('BD1: the head is drawn from the core line, above the reason and the words, and is no day heading', () => {
  assert.deepEqual(callsOf(SLIP, 'slipHead'), [['m.t', 'props.now']], 'the head is the moment\'s own time against now');
  assert.equal(elementOf(SLIP, 'resurfaced-date')?.tag, 'Text');
  assert.match(SLIP, /\{head\}/);
  assert.ok(SLIP.indexOf('resurfaced-date') < SLIP.indexOf('resurfaced-label'), 'the date comes before the reason');
  assert.ok(SLIP.indexOf('resurfaced-label') < SLIP.indexOf('styles.words'), 'the reason comes before the words');
  assert.ok(!/day-heading/.test(SLIP), 'JN2 counts day-heading: the slip\'s date is not one');
});

test('BD2: the reason\'s words are the feed\'s own, unchanged, and hold no digit; the head\'s only digits are the date\'s', () => {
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

test('BD2: known, filed for the owner: a reason that is the day in words restates the date and the context line\'s day part', () => {
  // Under five weeks old the reason is `whenLine`; the arrival line's day part (`dayPartLine`) leads with the same words. A change that
  // drops the repeat (DEFERRED, "A brought-back slip's reason can restate its own date") makes this test say so.
  const t = at(2026, 10, 15);
  assert.equal(labelFor({ kind: 'older' }, t, NOW), whenLine(t, NOW));
  assert.ok(dayPartLine(t, NOW).startsWith(whenLine(t, NOW)));
});

test('BD3: the slip keeps its two buttons, and the date and the reason are plain text inside the open button', () => {
  assert.equal((SLIP.match(/<Pressable/g) ?? []).length, 2);
  const open = SLIP.slice(SLIP.indexOf('testID="resurfaced-open"'), SLIP.indexOf('testID="resurfaced-more"'));
  assert.match(open, /testID="resurfaced-date"/);
  assert.match(open, /testID="resurfaced-label"/);
  const date = elementOf(SLIP, 'resurfaced-date');
  assert.ok(date, 'the date element is found');
  assert.equal(date.tag, 'Text');
  assert.ok(!date.attrs.some((a) => /^(onPress|accessibilityRole|onLongPress)$/.test(a)), 'the date is not a control');
});

test('BD4: the spoken name puts the date first, then the reason, then the moment\'s own line, and ends "Open"', () => {
  const said = core().slipSpoken('Wednesday, November 5, 2025', 'A year ago today', 'Note, Waiting for someone, Fox Point · Wednesday evening');
  assert.equal(said, 'Wednesday, November 5, 2025. A year ago today. Note, Waiting for someone, Fox Point · Wednesday evening. Open');
});

test('BD4: the slip\'s button is named by slipSpoken(head, label, momentSpoken(...)), in that order', () => {
  assert.deepEqual(callsOf(SLIP, 'slipSpoken').map((a) => [a[0], a[1], a[2]?.replace(/\s+/g, ' ').split('(')[0]]), [['head', 'label', 'momentSpoken']]);
  assert.match(SLIP, /accessibilityLabel=\{slipSpoken\(/);
});

test('brought-back-date audit 4: the wiring reads arguments in order, and fails on swapped or wrong ones', () => {
  const ok = 'const head = slipHead(m.t, props.now); const a = slipSpoken(head, label, momentSpoken(m, props.now, props.context));';
  assert.deepEqual(callsOf(ok, 'slipHead'), [['m.t', 'props.now']]);
  assert.deepEqual(callsOf(ok, 'slipSpoken')[0]?.slice(0, 2), ['head', 'label']);
  assert.notDeepEqual(callsOf('const head = slipHead(props.now, props.now);', 'slipHead'), [['m.t', 'props.now']]);
  assert.notDeepEqual(callsOf('const a = slipSpoken(label, head, line);', 'slipSpoken')[0]?.slice(0, 2), ['head', 'label']);
  assert.equal(callsOf('const x = 1;', 'slipHead').length, 0, 'a missing call is none, never a pass');
});
