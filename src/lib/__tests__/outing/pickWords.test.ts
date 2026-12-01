import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

// The Towns view's words and controls (specs/journey-pick JP5, JP28, JP36): the words the owner approved as drawn, with no count, ordinal,
// tick or time; the one control's label follows the action and its spoken name carries the town.

const BANNED = /\b(minutes?|mins?|hours?|hrs?|ETA|pace|brisk|quick(er|est)?|fast(er|est)?|shorter|longer|more|most|best|top|popular|rated|few|many|several|lots|remaining|left|done|first|second|third|last|checkmark|tick)\b|\d/i;
const src = (p: string) => readFileSync(new URL(`../../../${p}`, import.meta.url), 'utf8');

test('JP28: every new line passes the banned-word grep and carries no digit, and a control\'s spoken name carries the town', async () => {
  const w = await import('../../outing/journeyWords');
  const lines = [w.TOWNS_ENTRY_LABEL, w.WIDTH_LINE, w.TAKE_LABEL, w.THROUGH_LINE, w.LOOKING_LINE, w.NO_STOP_LINE, w.WHERE_IT_ENDS_LINE, w.TAKE_HINT_LINE, w.YOURS_NAME, w.takeLabel(true), w.takeLabel(false)];
  for (const l of lines) assert.doesNotMatch(l, BANNED, l);
  // The approved words, exactly as drawn.
  assert.deepEqual(lines.slice(0, 9), ['Towns on the way', 'How wide to look', 'Take this town along', 'Your way goes through here.', 'Looking.', 'No stop is planned here.', 'Where it ends.', 'Open a town to take it along.', 'Your way']);
  for (const taken of [false, true]) assert.match(w.takeSpoken(taken, 'Emmaus'), /Emmaus/);
});

test('JP36: the one control\'s label follows the action and is inside its spoken name; no tick, check or filled mark is drawn', async () => {
  const w = await import('../../outing/journeyWords');
  assert.equal(w.takeLabel(false), 'Take this town along');
  assert.equal(w.takeLabel(true), 'Leave this town out');
  for (const taken of [false, true]) assert.ok(w.takeSpoken(taken, 'Topton').startsWith(w.takeLabel(taken)), 'the visible label is in the spoken name (WCAG 2.5.3)');
  const view = src('components/outing/TownsOnTheWay.tsx');
  // No glyph of a check, a tick or a filled circle, and no pressed or selected state announced on the take control.
  assert.doesNotMatch(view, /checkmark|check-circle|radio-button-on|ellipse|\btick\b|square-outline|checkbox/i);
  const take = view.split('\n').find((l) => l.includes('outing-take-')) ?? '';
  assert.ok(take.length > 0);
  assert.doesNotMatch(take, /aria-pressed|aria-checked|selected|checked/);
});

test('JP5: the band\'s steps are named by distance; the first is today\'s rule at this way\'s length, in whole units', async () => {
  const { bandStepLabel } = await import('../../outing/journeyWords');
  const nb = (s: string) => s.replace(/ /g, ' ');
  assert.equal(nb(bandStepLabel(0, 38000, 'km')), '8 km', 'a fifth of 38 km, whole');
  assert.equal(nb(bandStepLabel(0, 100000, 'km')), '10 km', 'the rule stops at 10 km');
  assert.equal(nb(bandStepLabel(0, 8000, 'km')), '3 km', 'and starts at 3 km');
  assert.equal(nb(bandStepLabel(15000, 38000, 'km')), '15 km');
  assert.equal(nb(bandStepLabel(40000, 38000, 'km')), '40 km');
  assert.match(nb(bandStepLabel(16093, 38000, 'mi')), /^10 mi$/);
  for (const m of [0, 15000, 40000]) assert.doesNotMatch(bandStepLabel(m, 38000, 'km'), /minute|hour|wide|narrow|wider|more/i);
});

test('JP28: the footer\'s other lines, the failed read and the start line pass the same words grep', async () => {
  const w = await import('../../outing/journeyWords');
  const NO_DIGITS = new RegExp(BANNED.source.replace('|\\d', ''), 'i');
  // Words with no digit in them; a distance is the one figure the page may say, so it is held to the words alone.
  for (const l of [w.READ_FAILED_LINE, w.RETRY_LABEL, w.nothingLine('Providence'), w.nothingLine(null), w.startLine('Emmaus'), w.awayLine(37000, 'km'), w.awayLine(5000, 'mi'), w.TOWNS_FAILED_LINE]) assert.doesNotMatch(l, NO_DIGITS, l);
  assert.match('9 minutes away', NO_DIGITS, 'the grep would catch a time');
  assert.doesNotMatch(w.READ_FAILED_LINE + w.startLine('X'), /\d/, 'and no figure in the lines that carry none');
});
