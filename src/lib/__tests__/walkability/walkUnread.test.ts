/// <reference types="node" />
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import ts from 'typescript';
import { layerNotes } from '../../layers/notes';
import { tileAt } from '../../tileMath';
import type { LngLat } from '../../types';
import { cellsFor } from '../../walk/cells';
import { drawNow, resultOf, type WalkStatus } from '../../walk/layer';
import { createWalkReader } from '../../walk/reader';
import type { WalkSource } from '../../walk/types';
import { fakePorts } from '../fakes';

// tend walkability T70 (the owner's yes, 2026-12-02, "Yes, amend UF19"): a walker in ground that could not be read is told so,
// in the Walkability layer's status line and in words only: "Some ground here couldn't be read" while any tile within the
// read failed, "Not available now" for a read that judges no cell. No number, nothing on the map.

const SOME = 'Some ground here couldn’t be read';
const NOTHING = 'Not available now';
const noteOf = (walkability: WalkStatus) => layerNotes({ walkability, storefrontsReading: false, storefrontsFailed: false }).walkability;

/** A source with a street in every tile it has, answering null for the tiles in `down`. */
const source = (down: string[]): WalkSource => ({
  async read(x, y) {
    if (down.includes(`${x}/${y}`)) return null;
    return { x, y, from: 'overture', ways: [], junctions: [] };
  },
});

/** The 3 x 3 tiles around a point: the middle one's cells have their whole neighbourhood inside them (UF1). */
const around = (c: LngLat): [number, number][] => {
  const { x, y } = tileAt(c);
  const out: [number, number][] = [];
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) out.push([x + dx, y + dy]);
  return out;
};

/** What the hook does with a read: the tiles, the cells they judge, and the result the map and the panel are given. */
async function readAt(c: LngLat, down: (t: [number, number]) => boolean, rows: number[] = [-1, 0, 1]) {
  const tiles = around(c).filter(([, y]) => rows.includes(y - tileAt(c).y));
  const reader = createWalkReader(fakePorts(), source(tiles.filter(down).map(([x, y]) => `${x}/${y}`)));
  const read = await reader.read(tiles, 'rel');
  const cells = cellsFor(read.tiles, read.junctions, null);
  return { read, cells, result: resultOf('k', read.failed, cells, () => ({ drawn: true })) };
}

test('tend walkability T70: a tile within the read that failed says "Some ground here couldn’t be read", in words only', async () => {
  const c: LngLat = [-75.19, 40.69];
  const corner = around(c)[8];
  const { read, cells, result } = await readAt(c, (t) => t[0] === corner[0] && t[1] === corner[1]);
  assert.equal(read.failed, 1, 'one tile could not be had');
  assert.ok(cells.length > 0, 'the tiles around the middle one still judge cells');
  const now = drawNow(true, result, 'k');
  assert.equal(now.status, 'partial');
  assert.ok(now.draw, 'the map keeps its drawing: nothing is added to it');
  assert.equal(noteOf(now.status), SOME);
  assert.ok(!/\d/.test(SOME), 'no number, no count of tiles');
});

test('tend walkability T70: a read whose tiles all came says nothing, and the previous drawing says "Reading…" while new tiles are read', async () => {
  const c: LngLat = [-75.19, 40.69];
  const { cells, result } = await readAt(c, () => false);
  assert.ok(cells.length > 0);
  assert.equal(result.failed, false);
  assert.equal(drawNow(true, result, 'k').status, 'ready');
  assert.equal(noteOf('ready'), null);
  const failed = { ...result, failed: true };
  assert.equal(drawNow(true, failed, 'other-tiles').status, 'reading', 'a failed read of other tiles is not this centre’s word');
  assert.equal(noteOf('reading'), 'Reading…');
  assert.equal(drawNow(false, failed, 'k').status, 'off', 'off says nothing');
});

test('tend walkability T70: a read that judges no cell says "Not available now", whether or not a tile failed', async () => {
  // One row of tiles at high latitude: a cell’s 450 m neighbourhood is wider than the row is tall, so no cell is judged (the auditor’s 3).
  const high: LngLat = [-75, 75];
  const ok = await readAt(high, () => false, [0]);
  assert.equal(ok.read.failed, 0);
  assert.equal(ok.cells.length, 0, 'the row judges nothing');
  assert.equal(ok.result.draw, null);
  assert.equal(drawNow(true, ok.result, 'k').status, 'unavailable');
  assert.equal(noteOf(drawNow(true, ok.result, 'k').status), NOTHING);
  // The same row with some tiles failed: still nothing was judged, so it is the whole read that is unavailable.
  const some = await readAt(high, (t) => t[0] === tileAt(high).x + 1, [0]);
  assert.ok(some.read.failed > 0);
  assert.equal(some.cells.length, 0);
  assert.equal(noteOf(drawNow(true, some.result, 'k').status), NOTHING);
  // Every tile failed: nothing at all was read.
  const none = await readAt(high, () => true);
  assert.equal(none.read.tiles.size, 0);
  assert.equal(none.result.draw, null);
  assert.equal(noteOf(drawNow(true, none.result, 'k').status), NOTHING);
});

/** Each `setResult(...)` call of a source, with whether what it sets is made by `resultOf` (written another way is not). */
export function resultsSet(src: string): { viaResultOf: boolean }[] {
  const sf = ts.createSourceFile('x.ts', src, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  const out: { viaResultOf: boolean }[] = [];
  const visit = (n: ts.Node) => {
    if (ts.isCallExpression(n) && n.expression.getText() === 'setResult') {
      const a = n.arguments[0];
      out.push({ viaResultOf: !!a && ts.isCallExpression(a) && a.expression.getText() === 'resultOf' });
    }
    n.forEachChild(visit);
  };
  visit(sf);
  return out;
}

test('tend walkability audit 3: every result the hook sets is made by resultOf, so an all-failed read says "Not available now" as the core test holds it', () => {
  // The scan is shown to fail on each way a result can bypass resultOf.
  assert.deepEqual(resultsSet('setResult({ key, draw: null });'), [{ viaResultOf: false }], 'an object literal');
  assert.deepEqual(resultsSet('return setResult({ key, draw: null, failed: true });'), [{ viaResultOf: false }], 'a literal that returns');
  assert.deepEqual(resultsSet('const r = resultOf(key, 1, [], f); setResult(r);'), [{ viaResultOf: false }], 'a value made elsewhere');
  assert.deepEqual(resultsSet('setResult(resultOf(key, read.failed, [], () => d));'), [{ viaResultOf: true }]);
  assert.deepEqual(resultsSet('const x = 1;'), [], 'nothing to scan');
  const found = resultsSet(readFileSync(join(__dirname, '../../walk/useWalkability.ts'), 'utf8'));
  assert.ok(found.length >= 2, 'the hook sets a result for an all-failed read and for a judged one');
  assert.deepEqual(found, found.map(() => ({ viaResultOf: true })), 'each result it sets is made by resultOf');
});
