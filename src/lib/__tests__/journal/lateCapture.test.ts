/// <reference types="node" />
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import ts from 'typescript';
import type { Walk } from '../../types';
import { memoryDb } from '../fakes';

// fix journal-capture-place audit 1 (the auditor's 1, medium; Regression: a6bda772b, a journal memo on a walk read one
// fix at its start and was placed by it): a capture kept into a walk that has ended (a memo the bar's Stop saved after
// the snap) marks the walk unsnapped, so its next replay snaps it again and places the capture by its time. The snap is
// a cache: recomputed, never patched (AGENTS.md, "Truth vs cache"; DEFERRED, "A capture that lands in a walk after its
// replay snapped it").

type Mod = { keptAfterEnd(db: Pick<import('../../db/types').Db, 'getWalk' | 'updateWalk'>, walkId: string): Promise<boolean> };
const mod = () => import('../../pieceStamp' + '') as unknown as Promise<Mod>;

const walk = (over: Partial<Walk>): Walk => ({
  id: 'w1', started_at: 1_000, ended_at: 9_000, title: null, epilogue: null, open: false, area: null, snapped_build: 'b7', ...over,
});

test('fix journal-capture-place audit 1: a capture kept into an ended, snapped walk marks it unsnapped for its next replay', async () => {
  const { keptAfterEnd } = await mod();
  const db = memoryDb();
  await db.createWalk(walk({}));
  assert.equal(await keptAfterEnd(db, 'w1'), true);
  assert.equal((await db.getWalk('w1'))?.snapped_build, null, 'the next replay snaps it again (replay/[id].tsx: no build)');

  await db.createWalk(walk({ id: 'open', open: true, ended_at: null, snapped_build: null }));
  assert.equal(await keptAfterEnd(db, 'open'), false, 'a walk still open is snapped at its Stop');
  await db.createWalk(walk({ id: 'never', snapped_build: null }));
  assert.equal(await keptAfterEnd(db, 'never'), false, 'an unsnapped walk is left as it is');
  assert.equal(await keptAfterEnd(db, 'gone'), false, 'a walk no longer kept');
});

test('fix journal-capture-place audit 1: every moment or piece kept into a walk tells the walk', () => {
  const src = readFileSync(join(__dirname, '../../useCaptures.ts'), 'utf8');
  const bodies: Record<string, string> = {};
  const visit = (n: ts.Node) => {
    if (ts.isFunctionDeclaration(n) && n.name && (n.name.text === 'add' || n.name.text === 'addPiece')) bodies[n.name.text] = n.getText();
    ts.forEachChild(n, visit);
  };
  visit(ts.createSourceFile('useCaptures.ts', src, ts.ScriptTarget.ES2022, true, ts.ScriptKind.TS));
  for (const name of ['add', 'addPiece']) {
    const body = bodies[name] ?? '';
    assert.ok(body, `${name} is found`);
    assert.match(body, /if \(stamp\.walk\) void keptAfterEnd\(db, stamp\.walk\)\.catch\(\(\) => \{\}\);/, `${name} tells an ended walk its snap is stale`);
  }
});
