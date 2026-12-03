/// <reference types="node" />
/* eslint-disable @typescript-eslint/no-require-imports */
// specs/offline-shell KS11 (decision 0283): when the app returns to the front it asks its own host for a new worker, quietly, at most
// once in a while. Written before the code: each is a todo until its wiring lands.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';

const ROOT = join(__dirname, '../../../..');
const TODO = { todo: 'test first' };
const core = () => require('../../notify/updateCheck') as { shouldAskForUpdate: (lastAskedAt: number | null, now: number) => boolean; UPDATE_ASK_MIN_MS: number };

test('KS11: the app asks for a new worker on a return, but not twice inside the throttle (5 minutes), and never on a clock that went backwards', TODO, () => {
  const { shouldAskForUpdate: ask, UPDATE_ASK_MIN_MS: MIN } = core();
  assert.equal(MIN, 5 * 60_000);
  assert.equal(ask(null, 1_000), true, 'nothing asked yet');
  assert.equal(ask(1_000, 1_000 + MIN - 1), false, 'a quick return does not ask twice');
  assert.equal(ask(1_000, 1_000 + MIN), true);
  assert.equal(ask(10_000, 5_000), false, 'a clock gone backwards does not ask');
});

test('KS11: transport.web.ts asks on visibilitychange when the page is visible and the core says yes, counts the registration as an ask, and swallows a failure', TODO, () => {
  const src = readFileSync(join(ROOT, 'src/lib/notify/transport.web.ts'), 'utf8');
  assert.match(src, /from '\.\/updateCheck'/);
  assert.match(src, /addEventListener\('visibilitychange'/);
  assert.match(src, /visibilityState !== 'visible'|visibilityState === 'visible'/);
  assert.match(src, /shouldAskForUpdate\(/);
  assert.match(src, /\.update\(\)/);
  assert.match(src, /\.update\(\)[^;]*catch|catch[^;]*update/s);
});
