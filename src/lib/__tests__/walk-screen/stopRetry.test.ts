/// <reference types="node" />
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import ts from 'typescript';
import { endToWrite } from '../../quietEnd/core';

// tend walk-screen 17: a Stop retried after the recorder failed to stop ran `stopWalk` on a walk it had already closed,
// and wrote `ended_at = Date.now()` over the end "End it" had chosen (or, on Keep it all, moved the end on by the retry's
// own delay). `stopWalk`'s own doc says a late batch or a killed app can never extend the end; a retry is neither, and
// AGENTS.md has a walk's end moved only by the walker's tap. `session.ts` imports the singletons, so the real function is
// lifted from its syntax tree and run over fakes, as stopCleanup.test.ts runs Stop.

const SESSION = join(__dirname, '../../session.ts');

function stopWalkSource(): string {
  const sf = ts.createSourceFile(SESSION, readFileSync(SESSION, 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  let found: string | null = null;
  const visit = (n: ts.Node) => {
    if (ts.isFunctionDeclaration(n) && n.name?.text === 'stopWalk') found = n.getText(sf).replace(/^export\s+/, '');
    else ts.forEachChild(n, visit);
  };
  visit(sf);
  assert.ok(found, 'session.ts declares stopWalk');
  return found;
}

interface W { id: string; open: boolean; ended_at: number | null }

/** `stopWalk` run over a db holding `walk`: what the db was told to write as the walk's end, and whether the stop completed. */
async function run(walk: W | null, endAt?: number, stopFails = false) {
  const written: { ended_at?: number; open?: boolean }[] = [];
  const noop = () => Promise.resolve();
  const fakes: Record<string, unknown> = {
    stopping: null,
    db: {
      getWalk: () => Promise.resolve(walk),
      updateWalk: (_id: string, patch: { ended_at?: number; open?: boolean }) => { written.push(patch); return Promise.resolve(); },
      endPause: noop,
    },
    journeyPlans: { clear: noop },
    recorder: { stop: () => (stopFails ? Promise.reject(new Error('could not stop')) : Promise.resolve()) },
    notifier: { pauseEnded: noop, walkEnded: noop },
    pastLines: { build: noop },
    clearNav: noop,
    clearWayBack: noop,
    notifyWalkChanged: noop,
    endToWrite,
  };
  const code = ts.transpileModule(`(${stopWalkSource()})`, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText;
  const expr = code.replace(/^"use strict";\s*/, '').trim().replace(/;$/, '');
  const fn = new Function(...Object.keys(fakes), `"use strict"; return ${expr};`)(...Object.values(fakes)) as (id: string, endAt?: number) => Promise<void>;
  let failed = false;
  await fn('w1', endAt).catch(() => { failed = true; });
  return { written, failed };
}

test('tend walk-screen 17: a walk still open is ended where the Stop says, or now', () => {
  assert.equal(endToWrite({ open: true, ended_at: null }, 5_000, 9_000), 5_000);
  assert.equal(endToWrite({ open: true, ended_at: null }, undefined, 9_000), 9_000);
  assert.equal(endToWrite(null, undefined, 9_000), 9_000);
});

test('tend walk-screen 17: a walk already closed keeps the end it has when the retried Stop brings none', () => {
  assert.equal(endToWrite({ open: false, ended_at: 3_000 }, undefined, 9_000), 3_000);
});

test('tend walk-screen audit 37: a retried Stop the walker answers End it moves the end to where they chose, the tap wins', () => {
  // Keep it all closed the walk at 11:00 and the recorder refused; the retry asks again and the walker taps End it at 8:35.
  assert.equal(endToWrite({ open: false, ended_at: 11_000 }, 8_350, 12_000), 8_350);
});

test('tend walk-screen 17: a closed walk with no end (storage from before an end was written) is ended as an open one', () => {
  assert.equal(endToWrite({ open: false, ended_at: null }, undefined, 9_000), 9_000);
});

test('tend walk-screen 17: stopWalk writes the end of an open walk', async () => {
  const { written } = await run({ id: 'w1', open: true, ended_at: null }, 4_000);
  assert.deepEqual(written, [{ ended_at: 4_000, open: false }]);
});

test('tend walk-screen 17: a Stop retried after the recorder failed to stop does not move the end End it wrote', async () => {
  // The first Stop closed the walk at 3:10 and the recorder then refused; the walk stays on screen, closed in storage.
  const first = await run({ id: 'w1', open: true, ended_at: null }, 3_100, true);
  assert.equal(first.failed, true);
  assert.deepEqual(first.written, [{ ended_at: 3_100, open: false }]);
  const retry = await run({ id: 'w1', open: false, ended_at: 3_100 }, undefined);
  assert.equal(retry.failed, false);
  assert.deepEqual(retry.written, [{ ended_at: 3_100, open: false }], 'the retry writes the end it found, not the time it ran');
});

test('tend walk-screen audit 37: stopWalk on a walk closed by Keep it all writes the End it the walker taps on the retry', async () => {
  const { written } = await run({ id: 'w1', open: false, ended_at: 11_000 }, 8_350);
  assert.deepEqual(written, [{ ended_at: 8_350, open: false }]);
});
