import assert from 'node:assert/strict';
import { test } from 'node:test';
import { at, segs } from '../walk-planner/grid';
import { FROM, SHOPS, shop } from './fixtures';

// The re-check of the built Towns view (specs/journey-pick JP44-JP51, JP56, JP57): the pure decisions its rulings asked for, each written
// before its code (`todo: 'test first'`; the imports are read as what they will be, so the file type-checks while they are missing).
// `journey-pick audit N` is behaviour, `journey-pick ui N` a screen.

const TODO = { todo: 'test first' };
type Read = 'none' | 'reading' | 'read' | 'failed';
const pick = async () =>
  (await import('../../outing/journeyPick')) as unknown as {
    yoursState(i: { hasPicks: boolean; taken: readonly string[]; destKey: string | null; read: (key: string) => Read; planned: boolean }): string;
    settleTaken(taken: ReadonlySet<string>, rowKeys: readonly string[]): ReadonlySet<string>;
    rowActions(r: { read: Read; taken: boolean; dest: boolean }): { retry: boolean; take: 'take' | 'leave' | null };
  };
const queue = async () =>
  (await import('../../outing/readQueue')) as unknown as {
    essentialReading(w: { proposals: readonly string[]; taken: readonly string[]; destKey: string | null }, held: Iterable<string>): boolean;
    failedAmong<T>(reads: Readonly<Record<string, T | null>>, keys: readonly string[]): string[];
  };
const r = (m: Record<string, Read>) => (k: string): Read => m[k] ?? 'none';

test('JP44: journey-pick audit 21 (steward S1): with a town taken and no chip on, the footer says a chip is needed and offers no Start', TODO, async () => {
  const { yoursState } = await pick();
  assert.equal(yoursState({ hasPicks: false, taken: ['t'], destKey: 'dest', read: r({}), planned: false }), 'chip', 'a town taken, no chip on');
  assert.equal(yoursState({ hasPicks: false, taken: ['t'], destKey: 'dest', read: r({ t: 'read', dest: 'read' }), planned: true }), 'chip', 'a plan held from before is not offered with no chip on');
  assert.equal(yoursState({ hasPicks: false, taken: [], destKey: 'dest', read: r({}), planned: false }), 'hint', 'nothing taken: the hint');
  assert.equal(yoursState({ hasPicks: true, taken: [], destKey: 'dest', read: r({}), planned: false }), 'hint');
  const { CHIP_NEEDED_LINE } = (await import('../../outing/journeyWords')) as unknown as { CHIP_NEEDED_LINE: string };
  assert.equal(CHIP_NEEDED_LINE, 'Switch on a chip.');
});

test('JP51: journey-pick audit 13: a taken town that left the list is dropped for good; an empty list changes nothing', TODO, async () => {
  const { settleTaken } = await pick();
  const taken = new Set(['a', 'b']);
  assert.deepEqual([...settleTaken(taken, ['a', 'c'])], ['a'], 'b left the list: it is gone');
  assert.equal(settleTaken(taken, ['a', 'b', 'c']), taken, 'nothing gone: the same set, so nothing is written');
  assert.equal(settleTaken(taken, []), taken, 'no list (no position for a moment): nothing is dropped');
  const gone = settleTaken(taken, ['a']);
  assert.deepEqual([...settleTaken(gone, ['a', 'b'])], ['a'], 'b back in the list is not taken again');
});

test('JP49: journey-pick audit 14: opening a row does not make Your way\'s road wait; only the proposals, the taken towns and the destination do', TODO, async () => {
  const { essentialReading } = await queue();
  const w = { proposals: ['p1', 'p2'], taken: ['t'], destKey: 'd' };
  assert.equal(essentialReading(w, ['p1', 'p2', 't', 'd']), false, 'all of them read: the road may be asked, whatever row is open and slow');
  assert.equal(essentialReading(w, ['p1', 'p2', 'd']), true, 'a taken town unread');
  assert.equal(essentialReading(w, ['p1', 't', 'd']), true, 'a proposal unread');
  assert.equal(essentialReading(w, ['p1', 'p2', 't']), true, 'the destination unread');
  assert.equal(essentialReading({ proposals: [], taken: [], destKey: null }, []), false, 'nothing wanted: nothing to wait for');
});

test('JP48: journey-pick audit 15: the footer\'s Try again asks the failed taken towns and the destination only', TODO, async () => {
  const { failedAmong } = await queue();
  const reads = { a: null, b: null, t: null, d: { s: 1 }, e: null };
  assert.deepEqual(failedAmong(reads, ['t', 'd']), ['t'], 'a taken town that failed, not the read that landed');
  assert.deepEqual(failedAmong(reads, ['t', 'e']).sort(), ['e', 't']);
  assert.deepEqual(failedAmong(reads, ['zz']), [], 'a key not held is not asked');
});

test('JP57: journey-pick ui 22 (ux U2): a failed row leads with Try again and offers no "take" until it is read; a taken one keeps "leave"', TODO, async () => {
  const { rowActions } = await pick();
  assert.deepEqual(rowActions({ read: 'failed', taken: false, dest: false }), { retry: true, take: null });
  assert.deepEqual(rowActions({ read: 'failed', taken: true, dest: false }), { retry: true, take: 'leave' });
  assert.deepEqual(rowActions({ read: 'read', taken: false, dest: false }), { retry: false, take: 'take' });
  assert.deepEqual(rowActions({ read: 'reading', taken: false, dest: false }), { retry: false, take: 'take' }, 'while it is read the town may be taken');
  assert.deepEqual(rowActions({ read: 'read', taken: true, dest: false }), { retry: false, take: 'leave' });
  assert.deepEqual(rowActions({ read: 'failed', taken: false, dest: true }), { retry: true, take: null }, 'the destination is always in and has no take');
  assert.deepEqual(rowActions({ read: 'read', taken: false, dest: true }), { retry: false, take: null });
});

// JP50 (audit 18): every part of a chapter's key is in the key: a change of the ceiling, the chains, the chips or the salt plans again.
test('JP50: journey-pick audit 18: a changed ceiling, chains, chips or salt plans the chapter again', TODO, async () => {
  const { createOutingService } = await import('../../outing/service');
  const { CHIPS } = await import('../../outing/chips');
  const many = [...SHOPS, shop('a5', 720, 120, ['antiques']), shop('a6', 960, 240, ['antiques']), shop('a7', 240, 840, ['antiques'])];
  const svc = createOutingService({ read: async () => ({ shops: [], segments: segs, spots: many }), stores: null });
  const antiques = CHIPS.filter((c) => c.id === 'antiques');
  const both = CHIPS.filter((c) => ['antiques', 'books'].includes(c.id));
  const session = (await svc.open(FROM, antiques))!;
  const reads = [{ area: { name: 'T', at: at(1000, 0) }, session }];
  const ask = (o: { picked?: typeof antiques; ceilingM?: number; chains?: boolean; salts?: Record<string, number> }) =>
    svc.journeys({ reads, origin: FROM, picked: o.picked ?? antiques, ceilingM: o.ceilingM ?? 3000, chains: o.chains ?? false, toward: true, salts: o.salts });
  const planned = () => svc.planStats().planned;
  ask({});
  const base = planned();
  ask({});
  assert.equal(planned(), base, 'the same ask plans nothing');
  ask({ ceilingM: 2500 });
  assert.ok(planned() > base, 'a changed ceiling plans again');
  const afterCeiling = planned();
  ask({ chains: true });
  assert.ok(planned() > afterCeiling, 'a changed chains setting plans again');
  const afterChains = planned();
  ask({ picked: both });
  assert.ok(planned() > afterChains, 'changed chips plan again');
  const afterChips = planned();
  ask({ salts: { shops: 1 } });
  assert.ok(planned() > afterChips, 'a changed salt plans again');
});
