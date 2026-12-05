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
