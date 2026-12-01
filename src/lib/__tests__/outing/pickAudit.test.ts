import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Candidate, Want } from '../../outing/candidates';
import type { ClosedRow } from '../../outing/journeyPick';
import type { LngLat } from '../../types';
import { at, segs } from '../walk-planner/grid';
import { FROM, SHOPS } from './fixtures';

// The three reviews of the built Towns view (specs/journey-pick JP42-JP55): the pure decisions they asked for, each written before its
// code (`todo: 'test first'`; the imports are read as what they will be, so the file type-checks while they are missing). Names carry the
// reviewer's finding: `journey-pick audit N` is behaviour, `journey-pick ui N` is a screen.

const TODO = { todo: 'test first' };
const pick = async () =>
  (await import('../../outing/journeyPick')) as unknown as {
    pruneTaken(taken: ReadonlySet<string>, keys: Iterable<string>): ReadonlySet<string>;
    yoursState(i: { hasPicks: boolean; taken: readonly string[]; destKey: string | null; read: (key: string) => 'none' | 'reading' | 'read' | 'failed'; planned: boolean }): 'hint' | 'looking' | 'failed' | 'ready' | 'nothing';
    dotReachM(mPerPx: number): number;
    townNear(rows: readonly ClosedRow[], at: LngLat, radiusM: number): string | null;
    offersOf(cands: readonly Candidate[], chips: readonly Want[]): Want[];
  };
const queue = async () =>
  (await import('../../outing/readQueue')) as unknown as {
    wantedReads(w: { proposals: string[]; taken: string[]; opened: string[]; viewOpen: boolean }): string[];
    pruneHeld(order: readonly string[], keep: ReadonlySet<string>, max: number): string[];
    without<T>(reads: Readonly<Record<string, T>>, key: string): Record<string, T>;
    HELD_MAX: number;
  };
const mapMod = async () =>
  (await import('../../outing/map')) as unknown as {
    separateDots(points: readonly LngLat[], minM: number): number[];
    townsLine(o: { from: LngLat | null; to: LngLat | null; taken: boolean; through: readonly LngLat[] }): LngLat[][];
    townsLayer(o: { open: boolean; from: LngLat | null; to: LngLat | null; towns: readonly LngLat[]; widthM: number }): { towns: LngLat[]; band: LngLat[][] | null };
    townsMetersPerPixel(o: { from: LngLat | null; to: LngLat | null; viewW: number; viewH: number }): number;
  };
const row = (key: string, e: number, n = 0): ClosedRow => ({ key, name: key, at: at(e, n), awayM: 0, dest: false });

test('JP42: journey-pick audit 1 (steward S1): an opened row names only the chips that are on; with none on it names no kind', TODO, async () => {
  const { offersOf } = await pick();
  const { CHIPS } = await import('../../outing/chips');
  const cands: Candidate[] = [...SHOPS, { id: 'h1', at: at(240, 120), facets: { kind: ['history'] }, name: 'h1', unfound: true }];
  const books = CHIPS.filter((c) => c.id === 'books');
  assert.deepEqual(offersOf(cands, books).map((w) => w.id), ['books'], 'the chip that is on, and not every kind the town holds');
  assert.deepEqual(offersOf(cands, []), [], 'no chip on: no kind named');
});

test('JP43: journey-pick audit 5 (steward S5): the rows opened are wanted read only while the Towns view is open', TODO, async () => {
  const { wantedReads } = await queue();
  assert.deepEqual(wantedReads({ proposals: ['a'], taken: ['t'], opened: ['o'], viewOpen: true }), ['a', 't', 'o']);
  assert.deepEqual(wantedReads({ proposals: ['a'], taken: ['t'], opened: ['o'], viewOpen: false }), ['a', 't'], 'Back: the rows opened there ask nothing');
});

test('JP43: journey-pick audit 6: reads held are bounded; what is wanted is never let go, the oldest unwanted go first', TODO, async () => {
  const { pruneHeld, HELD_MAX } = await queue();
  const order = Array.from({ length: HELD_MAX + 5 }, (_, i) => `k${i}`);
  const dropped = pruneHeld(order, new Set(['k0', 'k1']), HELD_MAX);
  assert.equal(dropped.length, 5, 'down to the bound');
  assert.ok(!dropped.includes('k0') && !dropped.includes('k1'), 'wanted stays, however old');
  assert.deepEqual(dropped, ['k2', 'k3', 'k4', 'k5', 'k6'], 'oldest unwanted first');
  assert.deepEqual(pruneHeld(order.slice(0, 3), new Set(), HELD_MAX), [], 'within the bound nothing goes');
  assert.deepEqual(pruneHeld(['a', 'b', 'c'], new Set(['a', 'b', 'c']), 1), [], 'all wanted: nothing may go');
});

test('JP43: journey-pick audit 10 (steward S5): a press opens a row only within a dot\'s own reach; none where no dot is near', TODO, async () => {
  const { dotReachM, townNear } = await pick();
  const rows = [row('a', 5000), row('b', 20000)];
  const mpp = 400; // a zoomed-out view: a dot is a few pixels across and 400 m a pixel
  const reach = dotReachM(mpp);
  assert.ok(reach >= 5 * mpp && reach <= 20 * mpp, `a dot's reach is a few pixels (${reach} m)`);
  assert.equal(townNear(rows, at(5000 + reach / 2, 0), reach), 'a', 'on the dot');
  assert.equal(townNear(rows, at(5000 + 40 * mpp, 0), reach), null, 'forty pixels off is no press on a dot');
  assert.equal(townNear(rows, at(12000, 0), reach), null, 'between two dots nothing opens');
});

test('JP44: journey-pick audit 4 (steward S2): Your way\'s footer says what is true of the reads', TODO, async () => {
  const { yoursState } = await pick();
  const r = (m: Record<string, 'none' | 'reading' | 'read' | 'failed'>) => (k: string) => m[k] ?? 'none';
  const base = { hasPicks: true, destKey: 'dest' };
  assert.equal(yoursState({ ...base, taken: [], read: r({}), planned: false }), 'hint', 'nothing taken: the hint');
  assert.equal(yoursState({ ...base, hasPicks: false, taken: ['t'], read: r({ t: 'read', dest: 'read' }), planned: false }), 'hint', 'no chip on: the hint, the chips line is the cue');
  assert.equal(yoursState({ ...base, taken: ['t'], read: r({ t: 'reading', dest: 'read' }), planned: false }), 'looking', 'a taken town still read');
  assert.equal(yoursState({ ...base, taken: ['t'], read: r({ t: 'read', dest: 'reading' }), planned: false }), 'looking', 'the destination still read');
  assert.equal(yoursState({ ...base, taken: ['t'], read: r({ t: 'read' }), planned: false }), 'looking', 'the destination not asked yet counts as still read');
  assert.equal(yoursState({ ...base, taken: ['t', 'u'], read: r({ t: 'read', u: 'failed', dest: 'reading' }), planned: false }), 'failed', 'a failed read first: it can be tried again');
  assert.equal(yoursState({ ...base, taken: ['t'], read: r({ t: 'read', dest: 'read' }), planned: true }), 'ready');
  assert.equal(yoursState({ ...base, taken: ['t'], read: r({ t: 'read', dest: 'read' }), planned: false }), 'nothing', 'all read, nothing to plan: "No stop is planned here."');
  assert.notEqual(yoursState({ ...base, taken: ['t'], read: r({ t: 'reading', dest: 'read' }), planned: true }), 'ready', 'Start is never offered over an unread taken town, whatever else planned');
});

test('JP45: journey-pick audit 19 (steward S3): no line until a town is taken; then the line passes through it', TODO, async () => {
  const { townsLine } = await mapMod();
  const from = at(0, 0);
  const to = at(20000, 0);
  assert.deepEqual(townsLine({ from, to, taken: false, through: [] }), [], 'none taken: band and dots alone');
  const via = [from, at(5000, 800), to];
  assert.deepEqual(townsLine({ from, to, taken: true, through: via }), [via], 'taken: the line through them');
  assert.deepEqual(townsLine({ from: null, to, taken: true, through: via }), [], 'with no position there is no line');
});

test('JP46: journey-pick audit 20 (steward S4): no dot where it would overlap another; the first of a crowd is kept', TODO, async () => {
  const { separateDots } = await mapMod();
  const pts = [at(0, 0), at(100, 0), at(200, 0), at(5000, 0), at(5100, 0), at(9000, 0)];
  assert.deepEqual(separateDots(pts, 1000), [0, 3, 5], 'the first of each crowd stays, in the line\'s order');
  assert.deepEqual(separateDots(pts, 10), [0, 1, 2, 3, 4, 5], 'all separate: all drawn');
  assert.deepEqual(separateDots([], 1000), []);
  assert.deepEqual(separateDots(pts, 1e9), [0], 'never none while there is one');
});

test('JP46: journey-pick audit 20: the metres a pixel of the framed view, from the way\'s own length and the view\'s size', TODO, async () => {
  const { townsMetersPerPixel } = await mapMod();
  const from = at(0, 0);
  const short = townsMetersPerPixel({ from, to: at(10000, 0), viewW: 300, viewH: 300 });
  const long = townsMetersPerPixel({ from, to: at(100000, 0), viewW: 300, viewH: 300 });
  assert.ok(short > 25 && short < 45, `about 10 km over 300 px (${short})`);
  assert.ok(Math.abs(long / short - 10) < 0.5, 'ten times the way, ten times the metres a pixel');
  assert.ok(townsMetersPerPixel({ from: null, to: from, viewW: 300, viewH: 300 }) > 0, 'always a positive number');
});

test('JP48: journey-pick audit 7: Try again asks that town again and only that town', TODO, async () => {
  const { without } = await queue();
  const reads = { a: null, b: null, c: { s: 1 } };
  assert.deepEqual(Object.keys(without(reads, 'a')).sort(), ['b', 'c'], 'one failure is cleared, the other is left as it was');
  assert.deepEqual(reads.a, null, 'the old object is untouched');
  assert.deepEqual(without(reads, 'zz'), reads, 'a key not held changes nothing');
});

test('JP51: journey-pick audit 9: a taken town whose row the list no longer has is dropped', TODO, async () => {
  const { pruneTaken } = await pick();
  const taken = new Set(['a', 'b']);
  const kept = pruneTaken(taken, ['a', 'c']);
  assert.deepEqual([...kept], ['a']);
  assert.equal(pruneTaken(taken, ['a', 'b', 'c']), taken, 'nothing gone: the same set, so nothing re-renders');
  assert.deepEqual([...taken].sort(), ['a', 'b'], 'the old set is untouched');
});

// JP50: the chapter plans are kept (auditor 3). Four towns read; the counters are the service's own.
test('JP50: journey-pick audit 3: taking a town plans only that town; a read that lands replans no proposal', TODO, async () => {
  const { createOutingService } = await import('../../outing/service');
  const { CHIPS } = await import('../../outing/chips');
  const { areaKey } = await import('../../outing/areas');
  const svc = createOutingService({ read: async () => ({ shops: [], segments: segs, spots: SHOPS }), stores: null }) as unknown as ReturnType<typeof createOutingService> & { planStats(): { planned: number; reused: number } };
  const picked = CHIPS.filter((c) => c.id === 'antiques');
  const sessions = await Promise.all(Array.from({ length: 5 }, () => svc.open(FROM, picked)));
  const area = (i: number) => ({ name: `T${i}`, at: at(1000 * (i + 1), 0) });
  const reads = sessions.map((session, i) => ({ area: area(i), session: session! }));
  const base = { origin: FROM, picked, ceilingM: 3000, chains: false };
  const yours = (n: number) => svc.yours({ ...base, reads: reads.slice(0, n + 1), taken: new Set(reads.slice(0, n).map((r) => areaKey(r.area))), destKey: areaKey(reads[n].area), name: 'Your way' });

  yours(2);
  const a = svc.planStats().planned;
  yours(3);
  assert.equal(svc.planStats().planned - a, 1, 'a town taken: only that town is planned; the others are kept');
  const b = svc.planStats().planned;
  yours(3);
  assert.equal(svc.planStats().planned - b, 0, 'the same ask again plans nothing');

  const props = (n: number) => svc.journeys({ ...base, reads: reads.slice(0, n), toward: true });
  props(3);
  const c = svc.planStats().planned;
  props(3);
  assert.equal(svc.planStats().planned - c, 0, 'a read that lands elsewhere replans no proposal');
  props(4);
  assert.equal(svc.planStats().planned - c, 1, 'a new area planned once');
  assert.equal(props(4).journeys.length > 0, true, 'and the journeys are still there');
});
