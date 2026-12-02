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

// The review of the diff (the auditor 1 and the ux-reviewer 1, one finding; Regression: 98559114): with location refused Start closed the
// page and lost the journey while the recorder refused; the page now closes only once the start is known to have happened.
test('outing-far-start audit 1: Explore closes the page only after the start happened, and a start that did not keeps the journey and says why in place', () => {
  const explore = read('app/(tabs)/explore.tsx');
  const at = explore.indexOf('onStart={async (dest, plan)', explore.indexOf('<OutingPage'));
  assert.ok(at > 0, 'the page is drawn by Explore with an onStart that answers');
  const block = explore.slice(at, explore.indexOf('/>', explore.indexOf('walkStart.start(dest', at)));
  const beforeStart = block.slice(0, block.indexOf('walkStart.start(dest'));
  assert.doesNotMatch(beforeStart, /setOutingOpen\(false\)/, 'the page is not closed before the recorder has answered');
  assert.match(block, /started !== null[\s\S]*setOutingOpen\(false\)|setOutingOpen\(false\)[\s\S]*started !== null/, 'it closes once the start happened');
  const page = read('components/outing/OutingPage.tsx');
  assert.match(page, /await props\.onStart\(/, 'the page waits for the answer, its Start busy meanwhile');
  assert.match(page, /outing-start-said/, 'a start that did not happen is said in place');
});

test('outing-far-start audit 1: the words of a refused start are the recorder\'s own, said in place of the line over Start', async () => {
  const { START_OFF } = await import('../../locate/notice');
  const w = await import('../../outing/journeyWords');
  assert.equal(w.startNote({ town: 'Emmaus', position: 'refused', platform: 'web' }), START_OFF.web, 'no new copy: the footer already says what the recorder says');
});
