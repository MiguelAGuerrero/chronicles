/// <reference types="node" />
// brought-back-date audit 1-6 (G28, the diff review's findings): regression tests, each written before its fix. They read the
// journeys' source, because the finding is about what a journey reaches before it stops at a red check on main.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';

const ROOT = join(__dirname, '../../../..');
const read = (p: string) => readFileSync(join(ROOT, p), 'utf8');
const JOURNAL = read('scripts/e2e/journeys/journal.js');
const RESURFACE = read('scripts/e2e/journeys/resurface.js');

test('brought-back-date audit 1: the long-date scene runs before the stale Contents-order check, and Another\'s date check before audit 12', () => {
  // A journey ends at its first red check (scripts/e2e/check.js), and two checks on main are red at rest: tend memories T53 (journal)
  // and audit 12's 836 px card (resurface). The slice's own evidence has to be reached first.
  const call = JOURNAL.indexOf('await longDateSlip(h);');
  const stale = JOURNAL.indexOf('tend memories T53: Contents is grouped');
  assert.ok(call > 0 && stale > 0, 'both found');
  assert.ok(call < stale, 'longDateSlip(h) is called before the T53 check');
  const another = RESURFACE.indexOf('BD3: Another brings one slip again');
  const shots = RESURFACE.indexOf("'bd-04-thread-320'");
  const audit12 = RESURFACE.indexOf('audit 12: a 4,000-character note');
  assert.ok(another > 0 && shots > 0 && audit12 > 0, 'all three found');
  assert.ok(another < audit12 && shots < audit12, 'Another\'s date check and its pictures come before audit 12');
});

test('brought-back-date audit 3: BD1 asserts the date in the ink at weight 500, and BD2 asserts the reason in the sans', () => {
  const block = (id: string) => { const i = RESURFACE.indexOf(`\`${id}`); return RESURFACE.slice(RESURFACE.lastIndexOf('check(', i), i); };
  const bd1 = block('BD1: the slip wears');
  const bd2 = block('BD2: the reason stays');
  assert.ok(bd1.length > 20 && bd2.length > 20, 'both checks found');
  assert.match(bd1, /dateWeight === '500'/);
  assert.match(bd1, /dateColor === INK/);
  assert.match(bd2, /!serifOf\(bd\.labelFamily\)/);
  assert.match(RESURFACE, /const INK = 'rgb\(29, 36, 48\)'/);
  assert.match(RESURFACE, /labelFamily: cs\(l\)\?\.fontFamily/);
});

test('brought-back-date audit 2: with an entry kept today, the slip is scrolled into view above it and pictured at 390 and 320', () => {
  const scene = JOURNAL.slice(JOURNAL.indexOf('async function longDateSlip'));
  for (const name of ['bd-09-longdate-slip-above-entry-390', 'bd-10-longdate-slip-above-entry-320']) assert.ok(scene.includes(`'${name}'`), name);
  assert.match(scene, /BD5: with an entry kept today the slip scrolled into view above it shows its date whole at 390 and 320/);
  assert.ok(scene.indexOf("'bd-10-") > scene.indexOf("'bd-08-"), 'after the page at rest');
});

test('brought-back-date audit 7: E-journal-5\'s evidence taps the slip: BD4 opens the moment with one click and the line is not focused', () => {
  const i = RESURFACE.indexOf('`BD4: the slip\'s name');
  const bd4 = RESURFACE.slice(RESURFACE.lastIndexOf('const nameOk', i), i);
  assert.match(bd4, /resurfaced-open/);
  assert.match(bd4, /activeElement/);
  assert.match(bd4, /line-input/);
  assert.match(bd4, /check\(nameOk && opened && !keyboard/);
  const exp = read('docs/expectations/journal.md');
  assert.match(exp, /E-journal-5[\s\S]*?Check: resurface:"BD4: the slip's name is its date, its reason and its moment's line, then Open, and a click on it opens the moment \("/);
});
