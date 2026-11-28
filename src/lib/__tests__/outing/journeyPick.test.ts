import assert from 'node:assert/strict';
import { test } from 'node:test';
import { distanceM } from '../../geo';
import type { Candidate } from '../../outing/candidates';
import type { AreaData } from '../../outing/journeys';
import { at, segs } from '../walk-planner/grid';
import { FROM, SHOPS } from './fixtures';

// Pick your own journey, the pure core (specs/journey-pick): the rows of the list, what a town holds, the picks, Your way, the plan it
// carries and the points of its road. Nothing here is a screen, and nothing here carries screen copy.

const BANNED = /\b(best|top|most|popular|rated|fast(er|est)?|short(er|est)?|long(er|est)?|recommended|quick(er|est)?|first|second|third|few|many|several)\b|\d/i;
const spot = (id: string, e: number, n: number, kind: string, unfound = false): Candidate => ({ id, at: at(e, n), facets: { kind: [kind] }, name: id, ...(unfound ? { unfound } : { seen: true }) });
const town = (name: string, e: number, n: number) => ({ name, at: at(e, n) });
const SPOTS = [spot('h1', 240, 120, 'history', true), spot('c1', 360, 360, 'culture')];

async function areas(withD = true) {
  const { legOver } = await import('../../walkPlanner/service');
  const leg = legOver(segs);
  const data = (name: string, e: number, cands: readonly Candidate[]): AreaData => ({ area: { name, at: at(e, 0) }, from: FROM, cands, leg });
  const A = data('A', 5000, SHOPS);
  const B = data('B', 10000, []);
  const C = data('C', 15000, SHOPS);
  const D = data('D', 20000, withD ? SHOPS : []);
  return { A, B, C, D, all: [A, B, C, D] };
}
const antiques = async () => (await import('../../outing/chips')).CHIPS.filter((c) => c.id === 'antiques');

test('JP4: a closed row is its name, its place and a straight-line distance, nothing else', { todo: 'test first' }, async () => {
  const { townRows } = await import('../../outing/journeyPick');
  const rows = townRows([{ name: 'A', at: at(5000, 0), alongM: 5000, isNew: true }], town('D', 20000, 0), FROM);
  assert.deepEqual(Object.keys(rows[0]).sort(), ['at', 'awayM', 'dest', 'key', 'name']);
  assert.equal(rows[0].awayM, Math.round(distanceM(FROM, at(5000, 0))));
  assert.deepEqual(rows.map((r) => r.dest), [false, true]);
});

test('JP35: new to you only on an opened row, and only with recorded outings to read it from', { todo: 'test first' }, async () => {
  const { townRows, openRow } = await import('../../outing/journeyPick');
  const [row] = townRows([{ name: 'A', at: at(5000, 0), alongM: 5000, isNew: true }], town('D', 20000, 0), FROM);
  assert.equal('isNew' in row, false, 'a closed row never says it');
  assert.equal(openRow(row, { isNew: true, recorded: false, cands: [], chips: [] }).isNew, false, 'with no recorded outing nothing is new');
  assert.equal(openRow(row, { isNew: true, recorded: true, cands: [], chips: [] }).isNew, true);
  assert.equal(openRow(row, { isNew: false, recorded: true, cands: [], chips: [] }).isNew, false);
});

test('JP8: offersOf names the chips a town\'s candidates match, found or not, in chip order, with no counts', { todo: 'test first' }, async () => {
  const { offersOf } = await import('../../outing/journeyPick');
  const { CHIPS } = await import('../../outing/chips');
  const r = offersOf([...SHOPS, ...SPOTS], CHIPS);
  assert.deepEqual(r.map((w) => w.id), CHIPS.filter((c) => ['antiques', 'books', 'history', 'culture'].includes(c.id)).map((c) => c.id), 'shops and attractions alike, an unfound place included (D10)');
  assert.deepEqual(offersOf([], CHIPS), [], 'a town that holds none says nothing');
  for (const w of r) assert.equal('count' in w, false);
  // Many places of one kind are still the one chip.
  assert.equal(offersOf(SHOPS, CHIPS).filter((w) => w.id === 'antiques').length, 1);
});

test('JP10: a row\'s line names no place and holds no banned word', { todo: 'test first' }, async () => {
  const { offersOf } = await import('../../outing/journeyPick');
  const { CHIPS, chipWord } = await import('../../outing/chips');
  const { townLine } = await import('../../outing/journeyWords');
  const offers = offersOf([...SHOPS, ...SPOTS], CHIPS);
  const line = townLine(offers.map(chipWord));
  for (const c of [...SHOPS, ...SPOTS]) assert.equal(line.includes(c.name ?? '#'), false, `${c.name} is a place`);
  assert.doesNotMatch(line, BANNED);
  assert.match(line, new RegExp(chipWord(CHIPS.find((c) => c.id === 'history')!)), 'an unfound attraction\'s kind is said (D10)');
});

test('JP11: no row carries a seen, done, visited, passed or remaining field', { todo: 'test first' }, async () => {
  const { townRows, openRow } = await import('../../outing/journeyPick');
  const [row] = townRows([{ name: 'A', at: at(5000, 0), alongM: 5000, isNew: true }], town('D', 20000, 0), FROM);
  const opened = openRow(row, { isNew: true, recorded: true, cands: SHOPS, chips: [] });
  assert.deepEqual(Object.keys(opened).sort(), ['at', 'awayM', 'dest', 'isNew', 'key', 'name', 'offers']);
  for (const k of [...Object.keys(row), ...Object.keys(opened)]) assert.doesNotMatch(k, /seen|done|visited|passed|remaining|count|progress|rank|score|tick|check/i, k);
});

test('JP12: toggling takes a town and leaves it; the destination is always in', { todo: 'test first' }, async () => {
  const { toggleTaken } = await import('../../outing/journeyPick');
  const none: ReadonlySet<string> = new Set();
  const one = toggleTaken(none, 'a', 'dest');
  assert.deepEqual([...one], ['a']);
  assert.equal(none.size, 0, 'the old set is not changed');
  assert.deepEqual([...toggleTaken(one, 'a', 'dest')], [], 'taking it again leaves it out');
  assert.deepEqual([...toggleTaken(one, 'dest', 'dest')], ['a'], 'the destination\'s town is never toggled');
  assert.deepEqual([...toggleTaken(none, 'dest', 'dest')], []);
});

test('JP13: Your way is the taken towns and the destination\'s in line order, by planJourneys; with none taken there is none', { todo: 'test first' }, async () => {
  const { planYours, takenAreas } = await import('../../outing/journeyPick');
  const { planJourneys } = await import('../../outing/journeys');
  const { areaKey } = await import('../../outing/areas');
  const { A, B, D, all } = await areas();
  const picked = await antiques();
  const input = { areas: all, taken: new Set([areaKey(B.area), areaKey(A.area)]), destKey: areaKey(D.area), origin: FROM, picked, ceilingM: 3000, name: 'Yours' };
  const r = planYours(input);
  assert.ok(r.journey);
  assert.equal(r.journey.leaning, 'yours');
  assert.equal(r.journey.name, 'Yours');
  assert.deepEqual(r.journey.chapters.map((c) => c.area.name), ['A', 'D'], 'in the line\'s order; C was not taken');
  assert.deepEqual(r.journey.through?.map((a) => a.name), ['B']);
  // The same planner: planJourneys over the taken towns and the destination's gives the very journey.
  const mine = takenAreas(all.map((a) => a.area), input.taken, input.destKey);
  const direct = planJourneys({ areas: all.filter((a) => mine.some((m) => areaKey(m) === areaKey(a.area))), origin: FROM, picked, leanings: [{ id: 'yours', name: 'Yours', chips: picked.map((c) => c.id) }], mixed: { id: 'x', name: '' }, ceilingM: 3000, toward: true, keep: input.taken });
  assert.deepEqual(r.journey, direct.journeys[0]);
  // The order the towns were taken in changes nothing.
  assert.deepEqual(planYours({ ...input, taken: new Set([areaKey(A.area), areaKey(B.area)]) }), r);
  // None taken: no such journey, whatever the destination holds.
  assert.deepEqual(planYours({ ...input, taken: new Set() }), { journey: null, reasons: [] });
  // Taken, but none of the chips anywhere: no journey, and the reason is OJ22's.
  const { CHIPS } = await import('../../outing/chips');
  const none = planYours({ ...input, picked: CHIPS.filter((c) => c.id === 'parks') });
  assert.equal(none.journey, null);
  assert.deepEqual(none.reasons, ['few']);
});

test('JP14: a taken town with nothing of the chips is not a chapter; it is through, in order', { todo: 'test first' }, async () => {
  const { planYours } = await import('../../outing/journeyPick');
  const { areaKey } = await import('../../outing/areas');
  const { A, B, C, D, all } = await areas(false);
  const r = planYours({ areas: all, taken: new Set([areaKey(A.area), areaKey(B.area), areaKey(C.area)]), destKey: areaKey(D.area), origin: FROM, picked: await antiques(), ceilingM: 3000, name: 'Yours' });
  assert.deepEqual(r.journey?.chapters.map((c) => c.area.name), ['A', 'C'], 'B holds nothing; D holds nothing and is not a chapter either (OJ44)');
  assert.deepEqual(r.journey?.through?.map((a) => a.name), ['B'], 'B stays as a place the line passes; D is the destination, not kept');
});

test('JP15: taking a town never reorders the others; the line\'s order, whatever the order taken', { todo: 'test first' }, async () => {
  const { takenAreas } = await import('../../outing/journeyPick');
  const { areaKey } = await import('../../outing/areas');
  const { A, C, D, all } = await areas();
  const rows = all.map((a) => a.area);
  const one = takenAreas(rows, new Set([areaKey(C.area), areaKey(A.area)]), areaKey(D.area)).map((a) => a.name);
  const two = takenAreas(rows, new Set([areaKey(A.area), areaKey(C.area)]), areaKey(D.area)).map((a) => a.name);
  assert.deepEqual(one, ['A', 'C', 'D']);
  assert.deepEqual(two, one);
  assert.deepEqual(takenAreas(rows, new Set(), areaKey(D.area)), [], 'none taken, none');
});

test('JP18: picks drop with a new destination, reach or width, and stay through chips and chains', { todo: 'test first' }, async () => {
  const { picksAfter } = await import('../../outing/journeyPick');
  const taken: ReadonlySet<string> = new Set(['a', 'b']);
  for (const c of ['dest', 'reach', 'width'] as const) assert.equal(picksAfter(c, taken).size, 0, c);
  for (const c of ['chips', 'chains'] as const) assert.deepEqual([...picksAfter(c, taken)], ['a', 'b'], c);
});

test('JP22: Your way\'s plan holds its chapters in order with their points and stops, nothing of which were taken', { todo: 'test first' }, async () => {
  const { planYours } = await import('../../outing/journeyPick');
  const { journeyPlan, isJourneyPlan } = await import('../../outing/journeyPlan');
  const { areaKey } = await import('../../outing/areas');
  const { A, B, D, all } = await areas();
  const r = planYours({ areas: all, taken: new Set([areaKey(A.area), areaKey(B.area)]), destKey: areaKey(D.area), origin: FROM, picked: await antiques(), ceilingM: 3000, name: 'Yours' });
  const plan = journeyPlan(r.journey!);
  assert.deepEqual(plan.chapters.map((c) => c.town), ['A', 'D']);
  for (const [i, c] of plan.chapters.entries()) {
    assert.deepEqual(Object.keys(c).sort(), ['at', 'loop', 'stops', 'town']);
    assert.deepEqual(c.stops, r.journey!.chapters[i].outing.stops.map((s) => s.at));
  }
  assert.equal(isJourneyPlan(plan), true);
  assert.doesNotMatch(JSON.stringify(plan), /taken|through|yours/i);
});

test('JP39: the plan carries the chapters alone, never a town gone through', { todo: 'test first' }, async () => {
  const { planYours } = await import('../../outing/journeyPick');
  const { journeyPlan } = await import('../../outing/journeyPlan');
  const { areaKey } = await import('../../outing/areas');
  const { A, B, D, all } = await areas();
  const r = planYours({ areas: all, taken: new Set([areaKey(A.area), areaKey(B.area)]), destKey: areaKey(D.area), origin: FROM, picked: await antiques(), ceilingM: 3000, name: 'Yours' });
  const plan = journeyPlan(r.journey!);
  assert.equal(r.journey!.through?.length, 1);
  assert.equal(plan.chapters.some((c) => c.town === 'B' || distanceM(c.at, B.area.at) < 1 || c.stops.some((s) => distanceM(s, B.area.at) < 1)), false, 'B is not in the plan; the bar never leads to it');
});

test('JP23: the road\'s points are you, every taken town in the line\'s order, chapter or not, then the destination', { todo: 'test first' }, async () => {
  const { takenAreas, wayPoints } = await import('../../outing/journeyPick');
  const { areaKey } = await import('../../outing/areas');
  const { A, B, D, all } = await areas();
  const mine = takenAreas(all.map((a) => a.area), new Set([areaKey(B.area), areaKey(A.area)]), areaKey(D.area));
  assert.deepEqual(wayPoints(FROM, mine), [FROM, A.area.at, B.area.at, D.area.at]);
  assert.deepEqual(wayPoints(FROM, [{ name: null, at: FROM }, A.area]), [FROM, A.area.at], 'where you stand is not a town');
});

test('JP29: the Towns view is offered only with a destination and a town besides the destination\'s', { todo: 'test first' }, async () => {
  const { townRows, townsOffered } = await import('../../outing/journeyPick');
  const dest = town('D', 30000, 0);
  const some = townRows([{ name: 'A', at: at(5000, 0), alongM: 5000, isNew: false }], dest, FROM);
  assert.equal(townsOffered(some, true), true);
  assert.equal(townsOffered(some, false), false, 'with no destination there is no view');
  assert.equal(townsOffered(townRows([], dest, FROM), true), false, 'a dead one-row view is not offered');
});

test('JP38: with no keep, the journeys are exactly what OJ17 and OJ18 say', { todo: 'test first' }, async () => {
  const { planJourneys } = await import('../../outing/journeys');
  const { CHIPS } = await import('../../outing/chips');
  const { LEANINGS, MIXED } = await import('../../outing/leanings');
  const { all } = await areas();
  const r = planJourneys({ areas: [all[0]], origin: FROM, picked: CHIPS.filter((c) => ['antiques', 'history'].includes(c.id)), leanings: LEANINGS, mixed: MIXED, ceilingM: 3000, toward: false });
  assert.ok(r.journeys.length >= 1 && r.journeys.length <= 3);
  for (const j of r.journeys) {
    assert.deepEqual(Object.keys(j).sort(), ['chapters', 'footM', 'leaning', 'name', 'wants']);
    assert.notEqual(j.leaning, 'yours');
  }
});

test('JP40: no stop is planned here is said only after a finished read with a chip on and none matching', { todo: 'test first' }, async () => {
  const { noStopHere } = await import('../../outing/journeyPick');
  assert.equal(noStopHere({ read: 'done', chipsOn: 2, matched: 0 }), true);
  assert.equal(noStopHere({ read: 'done', chipsOn: 0, matched: 0 }), false, 'with no chip on it never says what a town lacks (0115)');
  assert.equal(noStopHere({ read: 'done', chipsOn: 2, matched: 1 }), false);
  for (const read of ['none', 'reading', 'failed'] as const) assert.equal(noStopHere({ read, chipsOn: 2, matched: 0 }), false, read);
});

test('JP30: without a keep, planJourneys gives what it gave; an empty keep changes nothing', { todo: 'test first' }, async () => {
  const { planJourneys } = await import('../../outing/journeys');
  const { CHIPS } = await import('../../outing/chips');
  const { LEANINGS, MIXED } = await import('../../outing/leanings');
  const { all } = await areas();
  const input = { areas: all, origin: FROM, picked: CHIPS.filter((c) => ['antiques', 'books'].includes(c.id)), leanings: LEANINGS, mixed: MIXED, ceilingM: 3000, toward: true };
  assert.deepEqual(planJourneys({ ...input, keep: new Set<string>() }), planJourneys(input));
});
