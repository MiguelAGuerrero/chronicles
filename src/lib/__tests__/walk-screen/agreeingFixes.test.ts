/// <reference types="node" />
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { distanceM } from '../../geo';
import { keptFixes, readTrace } from '../../rides';
import type { LngLat, TracePoint } from '../../types';

// G20, a capture is placed from fixes that agree (AF1-AF9, specs/capture-placed-from-agreeing-fixes), written before the
// code. The replay is the hook's own reading: the live trace is read again from the raw fixes so far (`readTrace`,
// `keptFixes`, `lineOf`), a capture is stamped from it (`stampFor`), and later the held ones are placed (`placedNow`).
// The new exports are reached by name, so a test fails for what it asserts on the base, not for a missing import.

type Line = { sure: { at: LngLat; t: number } | null; paused: boolean; seen: boolean; placeAt(t: number): LngLat | null };
type Stamp = { t: number; at: LngLat | null; locate: boolean; into: string | null; place: string | null; held?: true };
type Pos = { here: LngLat | null; lastFixAt: number | null; line?: Pick<Line, 'sure' | 'paused' | 'seen'> };
type Book = Map<string, Map<string, number>>;
type Mod = {
  lineOf?: (tr: ReturnType<typeof readTrace>, kept: TracePoint[], paused: boolean) => Line;
  stampFor(now: number, pos: Pos, into: string | null, place?: string | null): Stamp;
  knownPlace?: (pos: Pos, held: boolean) => LngLat | null;
  holdIn?: (book: Book, walk: string, id: string, t: number) => void;
  forgetIn?: (book: Book, walk: string, id: string) => void;
  placedNow?: (book: Book, walk: string, placeAt: (t: number) => LngLat | null) => { id: string; at: LngLat }[];
};
const mod = () => import('../../pieceStamp' + '') as Promise<Mod>;
const ridesMod = () => import('../../rides' + '') as Promise<{ lineOf?: Mod['lineOf'] }>;

const O: LngLat = [-71.4, 41.8];
const mLat = 1 / 111320;
const mLon = 1 / (111320 * Math.cos((O[1] * Math.PI) / 180));
const T0 = 1_000_000;
/** The walker's true place at time t: south at 1.4 m/s from O. */
const trueAt = (t: number): LngLat => [O[0], O[1] - ((t - T0) / 1000) * 1.4 * mLat];
const fix = (t: number, at: LngLat, acc = 5): TracePoint => ({ walk_id: 'w', t, lon: at[0], lat: at[1], accuracy_m: acc, speed: null, course: null });

/** Two minutes at a fix a second, five minutes with none, then the first fix back 200 m east at 35 m accuracy, and true places after. */
const BACK = T0 + 120_000 + 300_000;
function replay(until: number, afterBack = 12): TracePoint[] {
  const fixes: TracePoint[] = [];
  for (let s = 0; s < 120; s++) fixes.push(fix(T0 + s * 1000, trueAt(T0 + s * 1000)));
  fixes.push(fix(BACK, [trueAt(BACK)[0] + 200 * mLon, trueAt(BACK)[1]], 35));
  for (let s = 1; s <= afterBack; s++) fixes.push(fix(BACK + s * 1000, trueAt(BACK + s * 1000)));
  return fixes.filter((f) => f.t <= until);
}

/** What the live hook publishes at `now`: here, the newest kept fix's time and the line. */
async function live(now: number, paused = false, fixes = replay(now), pauses: { started_at: number; ended_at: number | null }[] = []) {
  const { lineOf } = await ridesMod();
  const tr = readTrace(fixes, T0 - 1000, pauses);
  const kept = keptFixes(tr);
  const last = kept[kept.length - 1];
  const line = lineOf?.(tr, kept, paused);
  const pos: Pos = { here: last ? [last.lon, last.lat] : null, lastFixAt: last?.t ?? null, ...(line ? { line } : {}) };
  return { pos, line };
}
const within = (a: LngLat, b: LngLat, m: number) => distanceM(a, b) <= m;

test('AF4: a capture begun in the first seconds after the first fix back is never placed at the fix the trace drops', async () => {
  const { stampFor, placedNow, holdIn } = await mod();
  for (const k of [0, 1, 2, 3]) {
    const c = BACK + k * 1000 + 100;
    const { pos } = await live(c);
    const stamp = stampFor(c, pos, null);
    if (stamp.at) assert.ok(within(stamp.at, trueAt(c), 30), `a capture at +${k} s was stamped ${Math.round(distanceM(stamp.at, trueAt(c)))} m from the walker`);
    else {
      assert.ok(stamp.held, `a capture at +${k} s with no fix must be held`);
      const book: Book = new Map();
      holdIn!(book, 'w', 'n', c);
      const later = await live(BACK + 12_000);
      const placed = placedNow!(book, 'w', later.line!.placeAt);
      assert.equal(placed.length, 1, `a capture at +${k} s is placed once the fixes agree`);
      assert.ok(within(placed[0].at, trueAt(c), 30), `a capture at +${k} s was placed ${Math.round(distanceM(placed[0].at, trueAt(c)))} m from the walker`);
    }
  }
});

test('AF4: a capture begun during the gap is placed at the corroborated fix nearest its time, one end of the gap', async () => {
  const { stampFor, placedNow, holdIn } = await mod();
  const lastBefore = trueAt(T0 + 119_000);
  for (const c of [T0 + 150_000, BACK - 30_000]) {
    const { pos } = await live(c);
    const stamp = stampFor(c, pos, null);
    assert.equal(stamp.held, true, 'no corroborated fix under 15 s old is at hand');
    assert.equal(stamp.locate, false, 'and no one-shot read is asked for');
    const book: Book = new Map();
    holdIn!(book, 'w', 'n', c);
    const before = await live(BACK + 100);
    assert.deepEqual(placedNow!(book, 'w', before.line!.placeAt), [], 'one fix back is not agreement');
    const later = await live(BACK + 12_000);
    const [placed] = placedNow!(book, 'w', later.line!.placeAt);
    assert.ok(placed, 'placed once the fixes agree');
    const ends = [lastBefore, trueAt(BACK + 1000), trueAt(BACK + 2000)];
    assert.ok(ends.some((e) => within(placed.at, e, 5)), 'at one end of the gap, never at the dropped fix');
  }
});

test('AF1: a capture on a recording walk with no corroborated fix under 15 s old is held and asks for no one-shot read', async () => {
  const { stampFor } = await mod();
  const sure = { at: [-71.4, 41.8] as LngLat, t: 1000 };
  const here: LngLat = [-71.39, 41.8];
  const held = (line: Pick<Line, 'sure' | 'paused' | 'seen'>) => stampFor(50_000, { here, lastFixAt: 49_000, line }, null);
  assert.deepEqual(held({ sure, paused: false, seen: true }), { t: 50_000, at: null, locate: false, into: null, place: null, held: true }, 'a stale corroborated fix: held');
  assert.deepEqual(held({ sure: null, paused: false, seen: true }), { t: 50_000, at: null, locate: false, into: null, place: null, held: true }, 'none corroborated yet: held');
  // As today: paused, a walk that has recorded no fix, and a place's card.
  const stale = (line: Pick<Line, 'sure' | 'paused' | 'seen'>) => stampFor(50_000, { here, lastFixAt: 1_000, line }, null);
  assert.deepEqual(stale({ sure, paused: true, seen: true }), { t: 50_000, at: null, locate: true, into: null, place: null }, 'paused: its own one read');
  assert.deepEqual(held({ sure, paused: true, seen: true }), { t: 50_000, at: here, locate: false, into: null, place: null }, 'paused, a fix under 15 s old: as before');
  assert.deepEqual(stampFor(50_000, { here: null, lastFixAt: null, line: { sure: null, paused: false, seen: false } }, null), { t: 50_000, at: null, locate: true, into: null, place: null }, 'no fix ever: its own one read');
  assert.deepEqual(stampFor(50_000, { here, lastFixAt: 49_000, line: { sure: null, paused: false, seen: true } }, null, 'k:Old Bridge'), { t: 50_000, at: here, locate: false, into: null, place: 'k:Old Bridge' }, 'a place\'s card: the stamp as before, never held');
});

test('AF2: a held capture\'s pin is the last corroborated position, or none', async () => {
  const { knownPlace } = await mod();
  const sure = { at: [-71.4, 41.8] as LngLat, t: 1000 };
  const here: LngLat = [-71.39, 41.8];
  assert.deepEqual(knownPlace!({ here, lastFixAt: 9, line: { sure, paused: false, seen: true } }, true), sure.at, 'held: the corroborated fix, not the newest');
  assert.equal(knownPlace!({ here, lastFixAt: 9, line: { sure: null, paused: false, seen: true } }, true), null, 'none corroborated: no pin');
  assert.deepEqual(knownPlace!({ here, lastFixAt: 9 }, false), here, 'not held: the newest fix as before');
});

test('AF3: a held capture is placed once, at the corroborated fix nearest its time', async () => {
  const { holdIn, placedNow } = await mod();
  const book: Book = new Map();
  holdIn!(book, 'w', 'a', 5000);
  const near: LngLat = [-71.4, 41.8];
  assert.deepEqual(placedNow!(book, 'w', () => null), [], 'not before a corroborated fix newer than it exists');
  assert.deepEqual(placedNow!(book, 'w', (t) => (t === 5000 ? near : null)), [{ id: 'a', at: near }]);
  assert.deepEqual(placedNow!(book, 'w', () => near), [], 'once: its place never moves after');
});

test('AF3: a capture held when Pause is tapped is placed by the first corroborated fix newer than it after Resume', async () => {
  const { placedNow, holdIn } = await mod();
  const c = BACK + 500;
  // Pause tapped at +2 s, resumed 60 s later; the fixes after Resume are at the walker's place.
  const pause = { started_at: BACK + 2000, ended_at: BACK + 62_000 };
  const post = [1, 2, 3, 4].map((s) => fix(BACK + 62_000 + s * 1000, trueAt(BACK + 62_000 + s * 1000)));
  const base = replay(BACK + 1000);
  const paused = await live(BACK + 10_000, true, base, [{ started_at: pause.started_at, ended_at: null }]);
  const book: Book = new Map();
  holdIn!(book, 'w', 'n', c);
  assert.deepEqual(placedNow!(book, 'w', paused.line!.placeAt), [], 'held through the pause');
  const resumed = await live(BACK + 70_000, false, [...base, ...post], [pause]);
  const [placed] = placedNow!(book, 'w', resumed.line!.placeAt);
  assert.ok(placed && within(placed.at, trueAt(BACK + 63_000), 5), 'placed by a fix after Resume, never the dropped one');
});

test('AF5: a capture made with a corroborated fix under 15 s old is placed at once, as today', async () => {
  const { stampFor } = await mod();
  const c = T0 + 60_000 + 500;
  const { pos } = await live(c);
  const stamp = stampFor(c, pos, null);
  assert.equal(stamp.held, undefined);
  assert.equal(stamp.locate, false);
  assert.ok(stamp.at && within(stamp.at, trueAt(c), 5));
});

test('AF6: a capture whose stretch never agrees stays held and unplaced; a walk with no fix ever reads once as today', async () => {
  const { holdIn, placedNow, stampFor } = await mod();
  // Two fixes back, then fixes that jump: no corroborated fix newer than the capture ever arrives.
  const jump = (s: number) => fix(BACK + s * 1000, [O[0] + ((s % 2) * 300) * mLon, O[1] - 600 * mLat - s * 400 * mLat], 5);
  const fixes = [...replay(T0 + 119_000), jump(0), jump(1), jump(2), jump(3), jump(4), jump(5)].filter((f) => f.t <= BACK + 5000);
  const c = BACK + 500;
  const book: Book = new Map();
  holdIn!(book, 'w', 'n', c);
  const { line } = await live(BACK + 6000, false, fixes);
  assert.deepEqual(placedNow!(book, 'w', line!.placeAt), [], 'not placed by a stretch that never agrees');
  assert.equal(book.get('w')?.size, 1, 'still held, for Stop\'s trace');
  const none = await live(T0, false, []);
  assert.equal(none.line!.seen, false);
  assert.deepEqual(stampFor(T0, none.pos, null), { t: T0, at: null, locate: true, into: null, place: null });
});

test('AF7: the stamp of a capture with a fix, a piece or a place is as before', async () => {
  const { stampFor } = await mod();
  const sure = { at: [-71.4, 41.8] as LngLat, t: 9_000 };
  const line = { sure, paused: false, seen: true };
  const pos = { here: sure.at, lastFixAt: 9_000, line };
  assert.deepEqual(stampFor(10_000, pos, null), { t: 10_000, at: sure.at, locate: false, into: null, place: null });
  assert.deepEqual(stampFor(10_000, { here: null, lastFixAt: null, line: { sure: null, paused: false, seen: true } }, 'm1'), { t: 10_000, at: null, locate: false, into: 'm1', place: null }, 'a piece takes no fix and is never held');
  assert.deepEqual(stampFor(10_000, { here: sure.at, lastFixAt: 9_000 }, null), { t: 10_000, at: sure.at, locate: false, into: null, place: null }, 'a path with no line');
});

test('AF9: the held captures are the walk\'s: one screen keeps, another places, once', async () => {
  const { holdIn, forgetIn, placedNow } = await mod();
  const book: Book = new Map();
  holdIn!(book, 'w', 'a', 100);
  holdIn!(book, 'w', 'b', 200);
  holdIn!(book, 'other', 'c', 100);
  forgetIn!(book, 'w', 'b');
  const at: LngLat = [-71.4, 41.8];
  assert.deepEqual(placedNow!(book, 'w', () => at), [{ id: 'a', at }], 'the walk\'s, not another walk\'s, and not one dropped');
  assert.deepEqual(placedNow!(book, 'w', () => at), []);
  assert.equal(book.get('other')?.size, 1);
});

// The screens that give `useCaptures` the live line (a source scan, which fails when it finds no call at all).
const SRC = path.join(__dirname, '..', '..', '..');
const callOf = (file: string): string | null => {
  const text = fs.readFileSync(path.join(SRC, file), 'utf8');
  const i = text.indexOf('useCaptures(');
  if (i < 0) return null;
  let depth = 0;
  for (let j = i + 'useCaptures'.length; j < text.length; j++) {
    if (text[j] === '(') depth++;
    else if (text[j] === ')' && --depth === 0) return text.slice(i, j + 1);
  }
  return null;
};

/** A call's text without its comments: a comment that says "line" is no property. */
const withoutComments = (call: string) => call.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
/** Whether a `useCaptures(` call passes the live line as a property (`line: ...`) or by shorthand. */
const passesLine = (call: string) => /[{,\s]line(\s*:|\s*[,}])/.test(withoutComments(call));

test('AF9: each useCaptures call on a walk path passes the live line, and the others pass none', () => {
  for (const f of ['app/walk.tsx', 'components/RecordingBar.tsx', 'components/journal/OpenLine.tsx']) {
    const call = callOf(f);
    assert.ok(call, `${f} calls useCaptures`);
    assert.ok(passesLine(call), `${f} passes the live line`);
  }
  for (const f of ['components/planner/PlannerCapture.tsx', 'components/threads/ReplyDock.tsx', 'components/MomentBar.tsx']) {
    const call = callOf(f);
    assert.ok(call, `${f} calls useCaptures`);
    assert.ok(!passesLine(call), `${f} reads no live line`);
  }
});

test('capture-placed-from-agreeing-fixes audit 2: the scan fails on a call that only mentions the line in a comment', () => {
  const real = 'useCaptures(id, here, at, onError, {\n    discardStays: true,\n    // The line the walk is recorded on.\n    line: live.line,\n    onKept: () => {},\n  })';
  const commentOnly = 'useCaptures(id, here, at, onError, {\n    discardStays: true,\n    // The line the walk is recorded on: held until it agrees.\n    onKept: () => {},\n  })';
  const blockComment = 'useCaptures(id, here, at, onError, { /* line: live.line */ discardStays: true })';
  assert.equal(passesLine(real), true);
  assert.equal(passesLine(commentOnly), false, 'a comment is not the property');
  assert.equal(passesLine(blockComment), false);
  assert.equal(passesLine('useCaptures(id, here, at, onError, { line })'), true, 'shorthand passes');
});

test('capture-placed-from-agreeing-fixes audit 1: a capture whose stretch never agrees reaches Stop with no place, and Stop places it by its time', async () => {
  const { placeAt } = await import('../../moment' + '');
  const { holdIn, placedNow } = await mod();
  // The first fix back and then fixes that jump: no run of three, so nothing is corroborated after the capture.
  const jump = (s: number) => fix(BACK + s * 1000, [O[0] + ((s % 2) * 300) * mLon, O[1] - 600 * mLat - s * 400 * mLat], 5);
  const fixes = [...replay(T0 + 119_000), jump(0), jump(1), jump(2), jump(3), jump(4), jump(5)].filter((f) => f.t <= BACK + 5000);
  const c = BACK + 500;
  const book: Book = new Map();
  holdIn!(book, 'w', 'n', c);
  const { line } = await live(BACK + 6000, false, fixes);
  assert.deepEqual(placedNow!(book, 'w', line!.placeAt), [], 'no place is made live');
  const tr = readTrace(fixes, T0 - 1000, []);
  const at = placeAt({ t: c, lat: null, lon: null }, keptFixes(tr), [], []);
  assert.ok(at && Number.isFinite(at.lat) && Number.isFinite(at.lon), 'Stop places it by its time on the trace, as a capture with no fix is today');
});

test('AF8: a place offer is made from a placed capture, never from a held pin', () => {
  const walk = fs.readFileSync(path.join(SRC, 'app/walk.tsx'), 'utf8');
  assert.ok(/onKept: \(id, piece, place, held\) =>/.test(walk), 'onKept is told whether the capture is held');
  assert.ok(/if \(!piece && !held\) offerAfter\.current\(id, !!place\)/.test(walk), 'a held capture is not offered at keep time');
  assert.ok(/onPlaced: \(id\) => offerAfter\.current\(id, false\)/.test(walk), 'it is offered once placed');
  const caps = fs.readFileSync(path.join(SRC, 'lib/useCaptures.ts'), 'utf8');
  assert.ok(/onPlaced\.current\?\.\(/.test(caps), 'the hook tells onPlaced when a held capture is placed');
});
