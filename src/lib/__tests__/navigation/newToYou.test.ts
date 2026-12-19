/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DEFAULT_LEANINGS, LEANINGS, LEANING_WORDS, newToYouNotice, passesLine, previewCardHeight, previewFitBottom, routeOptions, rowWords, scenicPlan, scenicRouteSource, type Leaning, type RouteOption } from '../../nav/scenic';
import { newToYouFrom, NEW_TO_YOU, type GreenArea, type Signals } from '../../nav/scenicSignals';
import { streetRouteSource } from '../../nav/streetRoute';
import type { Waypoint } from '../../nav/types';
import { snap } from '../../snapper';
import { streetKey } from '../../streets';
import type { LngLat, StreetSegment } from '../../types';
import { walkAlong } from '../foxPoint';

// specs/new-to-you-route NU2-NU8, NU10 (G29), written before the code (todos first, commit a8744d26).
// The ladder of scenic.test.ts: Wickenden Street (the direct way) along y=0 for 1 km, Transit Street 110 m north of it
// (a 22% detour), Brook Street 110 m south, unnamed rungs at the ends. Wickenden is the street the walker has been down.

const O: LngLat = [-71.4, 41.812];
const dLat = 100 / 111320;
const dLon = 100 / (111320 * Math.cos((O[1] * Math.PI) / 180));
/** x, y in units of 100 m east and north of O. */
const at = (x: number, y: number): LngLat => [O[0] + x * dLon, O[1] + y * dLat];

let n = 0;
const seg = (pts: LngLat[], name: string | null = null): StreetSegment => ({ id: `s${n++}`, name, kind_detail: 'minor', length_m: 0, geometry: [pts], build: 't' });
const along = (y: number, x0 = 0, x1 = 10, name: string | null = null) => seg(Array.from({ length: x1 - x0 + 1 }, (_, i) => at(x0 + i, y)), name);
const rung = (x: number, y0: number, y1: number) => seg([at(x, y0), at(x, y1)]);

const wick = () => along(0, 0, 10, 'Wickenden Street');
const transit = () => along(1.1, 0, 10, 'Transit Street');
const ladder = (...mid: StreetSegment[]) => [wick(), ...(mid.length ? mid : [transit()]), rung(0, 0, 1.1), rung(10, 0, 1.1)];
const brook = () => [along(-1.1, 0, 10, 'Brook Street'), rung(0, -1.1, 0), rung(10, -1.1, 0)];

const rect = (x0: number, x1: number, y0: number, y1: number, name: string | null = null, kind: GreenArea['kind'] = 'park'): GreenArea => ({
  rings: [[at(x0, y0), at(x1, y0), at(x1, y1), at(x0, y1), at(x0, y0)]], kind, name,
});
const none: Signals = { green: [], sights: [], storefronts: [] };
const from = at(0, 0);
const to = at(10, 0);
const WALKED_WICK = new Set(['name:Wickenden Street']);

/** The signals a read of `segs` gives when the walker has been down `walked` (street keys). */
const signalsFor = (segs: StreetSegment[], walked: Set<string>, extra: Partial<Signals> = {}, openTrace?: LngLat[][]): Signals => ({
  ...none,
  ...extra,
  newToYou: newToYouFrom(segs, walked, false, openTrace),
});
const offered = (segs: StreetSegment[], signals: Signals, leanings: Leaning[] = ['newToYou']) =>
  routeOptions({ streets: streetRouteSource(segs), signals, leanings, from, to });
const north = (p: LngLat[]) => Math.max(...p.map((q) => (q[1] - O[1]) / dLat));
const southmost = (p: LngLat[]) => Math.min(...p.map((q) => (q[1] - O[1]) / dLat));

test('NU2: a way down an unwalked named street is offered beside Direct, naming it, in words with no count', () => {
  const segs = ladder();
  const o = offered(segs, signalsFor(segs, WALKED_WICK));
  assert.deepEqual(o.map((x) => x.leanings), [[], ['newToYou']]);
  assert.ok(north(o[1].route.path) > 1, 'the way goes north, down Transit Street');
  assert.ok(north(o[0].route.path) < 0.1, 'Direct stays on Wickenden Street');
  assert.deepEqual(o[1].passes.unwalked, ['Transit Street']);
  const w = rowWords(o[1], 'km');
  assert.equal(w.title, 'New to you');
  assert.equal(w.passes, 'down Transit Street, not on your walks');
  assert.doesNotMatch(`${w.title} ${w.passes}`, /\d|%|\bmost\b|\ball\b|\bfirst\b|never walked|familiar|minute/i, 'no count, share, "most", "all", "first"');
});

test('NU2: an unnamed piece never counts as a new street', () => {
  const segs = [wick(), along(1.1, 0, 10, null), rung(0, 0, 1.1), rung(10, 0, 1.1)];
  const ny = newToYouFrom(segs, WALKED_WICK, false);
  assert.equal(ny.ground, 'read');
  assert.deepEqual(ny.streets, [], 'an unnamed street is no unwalked street');
  assert.equal(offered(segs, { ...none, newToYou: ny }).length, 1, 'only Direct');
});

test('NU2: a walked street crossing or beside an unwalked one counts none of it (a bridge, a service road)', () => {
  // Bridge Street, walked, lies 2 m beside Transit Street over its whole length: every metre of Transit has a walked named line within 5 m.
  const bridge = seg(Array.from({ length: 11 }, (_, i) => at(i, 1.12)), 'Bridge Street');
  const segs = ladder(transit(), bridge);
  const o = offered(segs, signalsFor(segs, new Set(['name:Wickenden Street', 'name:Bridge Street'])));
  assert.equal(o.length, 1, 'a walked bridge over an unwalked street counts none of it: no row');
});

test('NU2: a way that gains under 100 m of new street is no row, and Direct already down unwalked streets gets none unless it gains', () => {
  // Transit Street is unnamed but for its last 60 m.
  const short = [along(1.1, 0, 9, null), seg([at(9, 1.1), at(9.4, 1.1)]), seg([at(9.4, 1.1), at(10, 1.1)], 'Short Street')];
  const segs = ladder(...short);
  assert.equal(offered(segs, signalsFor(segs, WALKED_WICK)).length, 1, 'a 60 m gain is under the floor');
  // Wickenden and Transit both unwalked (Brook Street is the street walked): Transit gains nothing on Direct.
  const all = [...ladder(), ...brook()];
  assert.equal(offered(all, signalsFor(all, new Set(['name:Brook Street']))).length, 1, 'Direct is as new as the other way: no row');
});

test('NU2: with no street read, or only the other leanings on, the options are Direct and the other rows alone', () => {
  const segs = ladder();
  const park = rect(2, 8, 0.95, 1.25, 'Prospect Park');
  const o = offered(segs, signalsFor(segs, WALKED_WICK, { green: [park] }), ['green']);
  assert.deepEqual(o.map((x) => x.leanings), [[], ['green']], 'New to you off: no fourth row');
  assert.equal(offered(segs, { ...none }, ['newToYou']).length, 1, 'no newToYou signal: nothing offered');
  assert.equal(offered(segs, { ...none, newToYou: { ground: 'unread', streets: [], walked: [] } }, ['newToYou']).length, 1, 'an unread walk near the way: no row (NU4)');
});

test('NU3: a street the open walk has been down is not offered as new', () => {
  const segs = ladder();
  const trace = walkAlong([at(0, 1.1), at(10, 1.1)], 'open').map((p): LngLat => [p.lon, p.lat]);
  const ny = newToYouFrom(segs, WALKED_WICK, false, [trace]);
  assert.ok(!ny.streets.some((s) => s.name === 'Transit Street'), 'the open walk has just been down Transit Street');
  assert.equal(offered(segs, { ...none, newToYou: ny }).length, 1, 'no row down it');
  const elsewhere = newToYouFrom(segs, WALKED_WICK, false, [walkAlong([at(0, 8), at(10, 8)], 'open').map((p): LngLat => [p.lon, p.lat])]);
  assert.ok(elsewhere.streets.some((s) => s.name === 'Transit Street'), 'a trace far away drops nothing');
});

test('NU3: the keys snapWalk writes are the keys the row reads', () => {
  const segs = ladder(transit(), ...brook());
  const visited = snap('w', walkAlong([at(0, 0), at(10, 0)], 'w'), segs, 0);
  assert.ok(visited.length > 0, 'the snap credited the street');
  for (const v of visited) assert.equal(v.street_key, streetKey(segs.find((s) => s.id === v.segment_id)!), 'a visited row carries the street key the row reads');
  const walked = new Set(visited.map((v) => v.street_key));
  const ny = newToYouFrom(segs, walked, false);
  assert.deepEqual(ny.streets.map((s) => s.name).sort(), ['Brook Street', 'Transit Street'], 'what the snap credited is walked, the rest is new');
});

test('NU3: a street is walked by any piece of it, as the replay counts it; no walked street at all is ground none', () => {
  const halves = [along(0, 0, 5, 'Wickenden Street'), along(0, 5, 10, 'Wickenden Street'), transit(), rung(0, 0, 1.1), rung(10, 0, 1.1)];
  const ny = newToYouFrom(halves, WALKED_WICK, false);
  assert.deepEqual(ny.streets.map((s) => s.name), ['Transit Street'], 'both pieces of Wickenden Street are walked by the key');
  assert.equal(newToYouFrom(halves, new Set(), false).ground, 'none', 'no corridor street walked');
  assert.deepEqual(newToYouFrom(halves, WALKED_WICK, true), { ground: 'unread', streets: [], walked: [] }, 'unread says nothing is new');
});

test('NU5: newToYouNotice says why only for New to you alone and only Direct back, by ground (words: tend navigation T90)', () => {
  const direct: RouteOption[] = [{ leanings: [], route: { path: [from, to], lengthM: 1000, source: 's' }, passes: { parks: [], streets: [], found: [], unfound: 0 } }];
  const sigs = (ground: 'none' | 'read' | 'unread'): Signals => ({ ...none, newToYou: { ground, streets: [], walked: [] } });
  assert.equal(newToYouNotice(['newToYou'], sigs('none'), direct), 'None of your walks are near here');
  assert.equal(newToYouNotice(['newToYou'], sigs('read'), direct), null, 'a walk near, nothing gaining: today\'s "No scenic way nearby"');
  assert.equal(newToYouNotice(['newToYou'], sigs('unread'), direct), 'Your walks aren’t read yet', 'an unread walk near: its own words (T90)');
  assert.equal(newToYouNotice(['green', 'newToYou'], sigs('none'), direct), null, 'with other leanings on, today\'s notices');
  assert.equal(newToYouNotice(['newToYou'], none, direct), null, 'no signal: today\'s words');
  assert.equal(newToYouNotice(['newToYou'], sigs('none'), [...direct, ...direct]), null, 'a row was offered: no notice');
});

test('tend navigation T90: the notice says why in the owner\'s words: walks not read, a first walk, the plain none; nothing else changes', () => {
  const direct: RouteOption[] = [{ leanings: [], route: { path: [from, to], lengthM: 1000, source: 's' }, passes: { parks: [], streets: [], found: [], unfound: 0 } }];
  const sigs = (ny: Signals['newToYou']): Signals => ({ ...none, newToYou: ny });
  // Case 1: a rules change, more than eight unsnapped walks, one near the way, or a read that failed: not "No scenic way nearby".
  assert.equal(newToYouNotice(['newToYou'], sigs({ ground: 'unread', streets: [], walked: [] }), direct), 'Your walks aren’t read yet');
  // Case 2: no stopped walk at all; the walk under way is the first (its streets are not credited until it stops).
  assert.equal(newToYouNotice(['newToYou'], sigs({ ground: 'none', streets: [], walked: [], first: true }), direct), 'None of your walks went down streets here');
  // Case 4: stopped walks, none crediting a street of the corridor (case 3 is not told apart by the read: these words).
  assert.equal(newToYouNotice(['newToYou'], sigs({ ground: 'none', streets: [], walked: [] }), direct), 'None of your walks are near here');
  // Every other case keeps today's words: a walk near and nothing gaining, another leaning on, a row offered.
  assert.equal(newToYouNotice(['newToYou'], sigs({ ground: 'read', streets: [], walked: [] }), direct), null);
  assert.equal(newToYouNotice(['green', 'newToYou'], sigs({ ground: 'unread', streets: [], walked: [] }), direct), null);
  assert.equal(newToYouNotice(['newToYou'], sigs({ ground: 'none', streets: [], walked: [], first: true }), [...direct, ...direct]), null);
  const segs = ladder();
  assert.equal(newToYouFrom(segs, new Set(), false, [], true).first, true, 'no stopped walk: the first');
  assert.equal(newToYouFrom(segs, new Set(), false).first, undefined, 'stopped walks, none crediting the corridor: not the first');
  assert.equal(newToYouFrom(segs, WALKED_WICK, false, [], true).ground, 'read', 'a walked street of the corridor is read whatever is said of the first');
});

test('NU5: Direct itself down unwalked streets never says "No new streets on the way", nor "familiar", "nothing new", a count', () => {
  const segs = [...ladder(), ...brook()];
  const signals = signalsFor(segs, new Set(['name:Brook Street']));
  const o = offered(segs, signals);
  assert.equal(o.length, 1, 'Direct only');
  const notice = newToYouNotice(['newToYou'], signals, o);
  assert.equal(notice, null, 'a walk is near: the generic notice, true in every case');
  assert.doesNotMatch(String(notice), /no new streets|nothing new|familiar|\d/i);
});

test('NU5: a walk that credited only an unnamed path near the way gives its named streets as new, not "No walks of yours near here"', () => {
  const segs = ladder();
  const unnamed = segs.find((s) => s.name === null)!;
  const ny = newToYouFrom(segs, new Set([streetKey(unnamed)]), false);
  assert.equal(ny.ground, 'read', 'a walked piece of the corridor: the corridor is read');
  assert.deepEqual(ny.streets.map((s) => s.name).sort(), ['Transit Street', 'Wickenden Street']);
});

test('NU6: a way New to you shares with Green is one row naming both, with a line its closing clause cannot cover whole', () => {
  const segs = ladder();
  const park = rect(2, 8, 0.95, 1.25, 'Prospect Park');
  const o = offered(segs, signalsFor(segs, WALKED_WICK, { green: [park] }), ['green', 'newToYou']);
  assert.deepEqual(o.map((x) => x.leanings), [[], ['green', 'newToYou']], 'one row');
  const w = rowWords(o[1], 'km');
  assert.equal(w.title, 'Through green, new to you');
  assert.equal(w.passes, 'down Transit Street, not on your walks, and through Prospect Park');
  assert.ok(!w.passes!.endsWith('not on your walks'), 'the clause is not the last words of a line that is partly about the park');
});

test('NU6: two ways that are not alike are two rows; Green\'s way through no new street is no claim of New to you', () => {
  const segs = [...ladder(), ...brook()];
  const park = rect(2, 8, 0.95, 1.25, 'Prospect Park');
  // New to you goes south down Brook Street only: the walked street is Wickenden and Transit is walked too.
  const o = offered(segs, signalsFor(segs, new Set(['name:Wickenden Street', 'name:Transit Street']), { green: [park] }), ['green', 'newToYou']);
  assert.deepEqual(o.map((x) => x.leanings), [[], ['green'], ['newToYou']]);
  assert.ok(southmost(o[2].route.path) < -1, 'New to you goes south down Brook Street');
  assert.deepEqual(o[2].passes.unwalked, ['Brook Street']);
  assert.deepEqual(o[1].passes.unwalked ?? [], [], 'Green\'s row names no new street');
});

test('NU6: passesLine says the unwalked clause on its own, and the words are the leaning\'s', () => {
  const p = { parks: [], streets: [], found: [], unfound: 0 };
  assert.equal(passesLine({ ...p, unwalked: ['Hope Street', 'Wickenden Street'] }), 'down Hope Street and Wickenden Street, not on your walks');
  assert.equal(passesLine({ ...p, unwalked: [] }), null);
  assert.deepEqual(LEANING_WORDS.newToYou, { label: 'New to you', note: 'Through streets your walks haven’t been down' });
});

test('NU7: a re-route keeps the leaning from where you are, and goes Direct when none gains; Walk me back never gets it', () => {
  const segs = ladder();
  const signals = signalsFor(segs, WALKED_WICK);
  const src = scenicRouteSource(streetRouteSource(segs), signals, ['newToYou']);
  assert.equal(src.id, 'scenic:newToYou');
  assert.ok(north(src.route(from, to)!.path) > 1, 'the re-route goes down Transit Street');
  const bare = scenicRouteSource(streetRouteSource(segs), { ...none }, ['newToYou']);
  assert.ok(north(bare.route(from, to)!.path) < 0.1, 'nothing gains: the direct way');
  const back: Waypoint = { at: to, label: 'Where you started', kind: 'start' };
  assert.deepEqual(scenicPlan(back, from, ['newToYou']), { scenic: false, notice: null }, 'Walk me back is never offered a leaning');
  assert.deepEqual(scenicPlan(back, from, DEFAULT_LEANINGS), { scenic: false, notice: null });
});

test('NU8: previewFitBottom keeps 160 px of map above five rows at 390 x 844, and never pads past the canvas at 320 x 568', () => {
  const card = { cardBottom: 24, cardHeight: 440, top: 120 };
  const roomy = previewFitBottom({ ...card, canvasHeight: 844 });
  assert.ok(844 - card.top - roomy >= 160, 'at least 160 px of map between the top padding and the card');
  assert.ok(roomy >= card.cardBottom + card.cardHeight, 'and the whole card is cleared');
  for (const h of [568, 480, 320]) {
    const b = previewFitBottom({ ...card, canvasHeight: h });
    assert.ok(b >= 0 && card.top + b <= h, `the padding never exceeds a ${h} px canvas`);
  }
  assert.equal(previewFitBottom({ cardBottom: 24, cardHeight: 120, top: 120, canvasHeight: 844 }), 24 + 300, 'a card under 292 px keeps today\'s 300');
});

test('NU1: the leanings are four, the fourth last, and the defaults are the first three', () => {
  assert.deepEqual(LEANINGS, ['green', 'sights', 'storefronts', 'newToYou']);
  assert.deepEqual(DEFAULT_LEANINGS, ['green', 'sights', 'storefronts']);
});

test('NU3b: the constants of the read are the plan\'s', () => {
  assert.deepEqual(NEW_TO_YOU, { probeM: 5, runM: 50, unreadCap: 8, readMs: 5000, openTraceM: 20 });
});

test('NU10: with the switch off the signals and the rows are as they were, over a seeded set of ladders', () => {
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const three: Leaning[] = ['green', 'sights', 'storefronts'];
  for (let k = 0; k < 12; k++) {
    const y = 0.6 + rnd() * 1.5;
    const segs = [wick(), along(y, 0, 10, 'Transit Street'), rung(0, 0, y), rung(10, 0, y), ...(rnd() > 0.5 ? brook() : [])];
    const park = rect(1 + rnd() * 3, 6 + rnd() * 3, y - 0.2, y + 0.2, 'Park');
    const street = { name: 'Transit Street', grade: 3 as const, lines: [[at(1, y), at(9, y)]] };
    const base: Signals = { ...none, green: [park], storefronts: [street] };
    const walked = new Set(rnd() > 0.5 ? ['name:Wickenden Street'] : ['name:Brook Street']);
    const subset = three.filter(() => rnd() > 0.3);
    const without = routeOptions({ streets: streetRouteSource(segs), signals: base, leanings: subset, from, to });
    const withSignal = routeOptions({ streets: streetRouteSource(segs), signals: { ...base, newToYou: newToYouFrom(segs, walked, false) }, leanings: subset, from, to });
    assert.deepEqual(withSignal, without, `a read newToYou signal changes nothing while the switch is off (ladder ${k})`);
    assert.deepEqual(withSignal.map((o) => rowWords(o, 'km')), without.map((o) => rowWords(o, 'km')));
    const a = scenicRouteSource(streetRouteSource(segs), base, subset).route(from, to);
    const b = scenicRouteSource(streetRouteSource(segs), { ...base, newToYou: newToYouFrom(segs, walked, false) }, subset).route(from, to);
    assert.deepEqual(b, a, 'and so does a re-route');
  }
  assert.equal(passesLine({ parks: [{ name: 'Prospect Park', kind: 'park' }], streets: ['Thayer Street'], found: [], unfound: 0 }), 'through Prospect Park, along Thayer Street', 'a Passes without the new field reads as before');
});

test('NU9: nothing the leaning says is a tally: no count of streets, no percent, no "never walked"', () => {
  const segs = [...ladder(), ...brook()];
  const o = offered(segs, signalsFor(segs, new Set(['name:Wickenden Street'])));
  const row = o.find((x) => x.leanings.includes('newToYou'));
  assert.ok(row, 'a New to you row to read');
  const said = [
    LEANING_WORDS.newToYou.label,
    LEANING_WORDS.newToYou.note,
    rowWords(row!, 'km').title,
    rowWords(row!, 'km').passes ?? '',
    passesLine({ parks: [{ name: 'Prospect Park', kind: 'park' }], streets: [], found: [], unfound: 0, unwalked: ['Transit Street', 'Brook Street', 'Hope Street'] }) ?? '',
    newToYouNotice(['newToYou'], { ...none, newToYou: newToYouFrom(segs, new Set(), false) }, [o[0]]) ?? '',
  ].join('\n');
  assert.match(said, /not on your walks/);
  assert.doesNotMatch(said, /\d|%|never walked|\bmost\b|\ball\b|\bfirst\b|familiar|minute|\bnew streets\b/i);
});

test('new-to-you-route audit 1: after a tap on a row the routes stay above a tall card (the measured height is kept while the preview is open)', () => {
  const options = [{}, {}] as RouteOption[];
  const stored = { options, h: 372 };
  assert.equal(previewCardHeight(stored, { options }, true), 372, 'the card as measured');
  assert.equal(previewCardHeight(stored, { options, selected: 1 } as { options: RouteOption[] }, true), 372, 'a tap on a row makes a new preview object over the same ways: the height stays');
  assert.equal(previewCardHeight(stored, { options: [{}, {}] as RouteOption[] }, true), 0, 'another Go here is another card: nothing is known until it is laid out');
  assert.equal(previewCardHeight(stored, null, true), 0, 'closed: reset');
  assert.equal(previewCardHeight(stored, { options }, false), 0, 'no New to you row: the old 300 px fit');
  assert.equal(previewCardHeight(null, { options }, true), 0, 'not laid out yet');
});

test('new-to-you-route audit 2: a ride and the chord across a pause drop no street', () => {
  // Transit Street (y 1.1) lies between two stretches of the walk 1.1 km apart on the same rung: a chord from one to the other would cross it.
  const segs = ladder();
  const rungX = at(5, -0.5);
  const beyond = at(5, 2.5);
  const asOneRun = newToYouFrom(segs, WALKED_WICK, false, [[rungX, beyond]]);
  assert.deepEqual(asOneRun.streets, [], 'as one raw trace the chord hides Transit Street (what the walker never walked)');
  const asRuns = newToYouFrom(segs, WALKED_WICK, false, [[rungX], [beyond]]);
  assert.deepEqual(asRuns.streets.map((s) => s.name), ['Transit Street'], 'two runs: a break is not walked, Transit Street stays new');
  assert.deepEqual(newToYouFrom(segs, WALKED_WICK, false, [[at(5, 1.0), at(5, 1.2)]]).streets, [], 'a run that does go down it hides it');
});

test('new-to-you-route audit 4: Green\'s way that goes down no new street is not given New to you\'s word at 80% shared', () => {
  // A 2 km straight street with a 300 m middle that can be taken 40 m north (Hope Street, unwalked) or 40 m south (Brook Street, walked,
  // through Brook Park): the two ways share their first and last 850 m, about 82% of each. Without the guard they would merge into one
  // row on Green's path, "new to you" on a way that goes down no new street.
  const one = (a: LngLat, b: LngLat, name: string | null = null) => seg([a, b], name);
  const segs = [
    one(at(0, 0), at(8.5, 0)), one(at(8.5, 0), at(11.5, 0)), one(at(11.5, 0), at(20, 0)),
    one(at(8.5, 0), at(8.5, 0.4)), one(at(11.5, 0), at(11.5, 0.4)), one(at(8.5, 0), at(8.5, -0.4)), one(at(11.5, 0), at(11.5, -0.4)),
    one(at(8.5, 0.4), at(11.5, 0.4), 'Hope Street'),
    one(at(8.5, -0.4), at(11.5, -0.4), 'Brook Street'),
  ];
  const park = rect(8.5, 11.5, -0.6, -0.2, 'Brook Park');
  const signals = { ...none, green: [park], newToYou: newToYouFrom(segs, new Set(['name:Brook Street']), false) };
  const o = routeOptions({ streets: streetRouteSource(segs), signals, leanings: ['green', 'newToYou'], from: at(0, 0), to: at(20, 0) });
  assert.deepEqual(o.map((x) => x.leanings), [[], ['green'], ['newToYou']], 'three ways: Green\'s is not New to you\'s');
  assert.equal(o[1].passes.unwalked, undefined, 'Green\'s way names no unwalked street');
  assert.deepEqual(o[2].passes.unwalked, ['Hope Street']);
  assert.match(rowWords(o[1], 'km').label, /Brook Park/);
  assert.doesNotMatch(rowWords(o[1], 'km').label, /not on your walks/, 'and never says it');
});
