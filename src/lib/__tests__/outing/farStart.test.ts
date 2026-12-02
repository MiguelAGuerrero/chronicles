import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { at } from '../walk-planner/grid';
import { FROM } from './fixtures';

// A far outing starts with the drive (specs/outing-far-start OF1-OF4, decision 0274): Plan an outing's footer is Start alone, and Start
// begins the session wherever you are: written first, as todos, each failing until its code.

const read = (p: string) => readFileSync(new URL(`../../../${p}`, import.meta.url), 'utf8');

test('OF1: the footer line says where recording begins: from here with a position, toward the town with none, the recorder\'s own words when refused', async () => {
  const w = await import('../../outing/journeyWords');
  const { START_OFF } = await import('../../locate/notice');
  assert.equal(w.startNote({ town: 'Emmaus', position: 'here', platform: 'web' }), 'Start records from here, toward Emmaus.');
  assert.equal(w.startNote({ town: 'Emmaus', position: 'none', platform: 'web' }), 'Start records toward Emmaus.');
  assert.equal(w.startNote({ town: 'Emmaus', position: 'refused', platform: 'web' }), START_OFF.web);
  assert.equal(w.startNote({ town: 'Emmaus', position: 'refused', platform: 'native' }), START_OFF.native);
  assert.equal(w.startLine('Emmaus'), 'Start records from here, toward Emmaus.', 'the Towns view, which has a position, calls it with the town alone');
  assert.doesNotMatch(w.startNote({ town: 'Emmaus', position: 'none', platform: 'web' }), /here|wait|keep|later|page|begins in/i);
});

test('OF1: the words of "When I get there" on the outing page are gone, and the footer offers Start alone', async () => {
  const w = (await import('../../outing/journeyWords')) as Record<string, unknown>;
  for (const name of ['LATER_LABEL', 'laterLine', 'TOO_FAR_LINE']) assert.equal(name in w, false, `${name} is gone`);
  const page = read('components/outing/OutingPage.tsx');
  for (const id of ['outing-later', 'outing-later-line', 'outing-too-far']) assert.equal(page.includes(id), false, `${id} is gone from the page`);
  assert.equal(page.includes('onLater'), false, 'the page has no onLater prop');
});

test('OF2: a named first town past 2 km begins the session with the plan and no way on foot', async () => {
  const { startFor } = await import('../../outing/choice');
  assert.equal(startFor({ at: FROM, first: at(5000, 0), named: true }), 'drive');
  assert.equal(startFor({ at: FROM, first: at(50000, 0), named: true }), 'drive', 'a session may begin wherever you are (OJ28, decision 0213)');
  assert.equal(startFor({ at: FROM, first: at(500, 0), named: true }), 'foot', 'within 2 km the first chapter is walked, as it was');
  assert.equal(startFor({ at: FROM, first: FROM, named: false }), 'foot', 'around here');
});

test('OF2: the arrival is a line on the session\'s bar and nothing else: no haptic, notification or opening', () => {
  const bar = read('lib/outing/useJourneyBar.ts');
  const imports = bar.split('\n').filter((l) => l.startsWith('import '));
  for (const l of imports) assert.doesNotMatch(l, /motion|notif|haptic|Linking|router|audioMode/i, l);
  assert.match(bar, /hereLine\(town\)/, 'the arrival line is the one hereLine');
  assert.doesNotMatch(bar, /feedback\(|announceForAccessibility/, 'the bar buzzes and announces nothing');
  assert.equal(bar.match(/o\.goTo\(/g)?.length, 1, 'the one route is the way\'s own tap (walk()), never a step of the arrival');
  assert.match(bar, /walk\(\) \{[^}]*o\.goTo\(/s, 'and it is inside walk()');
});

test('OF3: with no fix a named first town still begins, near or far, and an outing around here starts nothing', async () => {
  const { startFor } = await import('../../outing/choice');
  assert.equal(startFor({ at: null, first: at(5000, 0), named: true }), 'drive');
  assert.equal(startFor({ at: null, first: at(500, 0), named: true }), 'drive', 'a near town with no fix is recorded and the way offered on arrival');
  assert.equal(startFor({ at: null, first: FROM, named: false }), 'none');
});

test('OF3: Start reads no fix of its own when the page already has none, and reads in any other state', async () => {
  const { startReads } = await import('../../outing/choice');
  assert.equal(startReads('none'), false);
  for (const state of ['finding', 'here', 'earlier'] as const) assert.equal(startReads(state), true, state);
  const page = read('components/outing/OutingPage.tsx');
  assert.match(page, /startReads\(pos\.state\) \? await page\.startAt\(/, 'the page asks only when the rule says so');
});

test('OF4: Explore\'s far ask is unchanged: near starts, far asks, past what can be walked is still asked', async () => {
  const { walkToChoice, GET_THERE_M } = await import('../../startPlan');
  const now = 1_000_000;
  assert.equal(walkToChoice(GET_THERE_M, now - 60_000, now), 'start');
  assert.equal(walkToChoice(GET_THERE_M + 1, now - 60_000, now), 'ask');
  assert.equal(walkToChoice(12_000, now - 60_000, now), 'far');
});
