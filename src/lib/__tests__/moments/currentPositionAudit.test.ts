/// <reference types="node" />
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import type { LngLat } from '../../types';

// The diff review of current-position (G17; decisions 0273, 0275): the auditor's, the ux-reviewer's and the steward's
// accepted findings, each a regression test before its fix, with the owner's answers of Nov 27 ("After 5 minutes", "No ✕ on
// that line", "Around <town>", "Quiet, old fix ages").
const SRC = join(__dirname, '..', '..', '..');
const mod = () => import('../../locate/front');
const FOX: LngLat = [-71.39, 41.82];
const NOW = 1_800_000_000_000;
const MIN = 60_000;
const here = (at: LngLat, t = NOW) => ({ state: 'here' as const, at, t });
const none = { state: 'none' as const, refused: false };

/** A browser whose location permission reads `state`, counting the watches the read starts. */
function fakeBrowser(state: 'granted' | 'prompt' | 'denied') {
  let watches = 0;
  const nav = {
    geolocation: {
      watchPosition: (ok: (p: unknown) => void) => {
        watches++;
        setTimeout(() => ok({ coords: { longitude: FOX[0], latitude: FOX[1], accuracy: 5 }, timestamp: Date.now() }), 5);
        return watches;
      },
      clearWatch: () => {},
    },
    permissions: { query: async () => ({ state, onchange: null }) },
  };
  const was = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  Object.defineProperty(globalThis, 'navigator', { value: nav, configurable: true });
  return { watches: () => watches, restore: () => (was ? Object.defineProperty(globalThis, 'navigator', was) : undefined) };
}

test('current-position audit 1: a return read never asks for permission; undecided or blocked, it starts no watch', async () => {
  const { locateOnce } = await import('../../locate/index.web');
  for (const [state, reason] of [['prompt', 'unavailable'], ['denied', 'denied']] as const) {
    const b = fakeBrowser(state);
    try {
      const r = await locateOnce(1000, { fresh: true, ask: false });
      assert.deepEqual(r, { at: null, reason }, `${state}: answered without asking`);
      assert.equal(b.watches(), 0, `${state}: no watch, so no prompt`);
    } finally {
      b.restore();
    }
  }
  const g = fakeBrowser('granted');
  try {
    const r = await locateOnce(1000, { fresh: true, ask: false });
    assert.deepEqual(r.at, FOX, 'allowed: the fix is read');
    assert.equal(g.watches(), 1);
  } finally {
    g.restore();
  }
  // Undecided at a return is quiet (the owner's "Quiet, old fix ages"): the held fix stands in, muted, and nothing says location is off.
  const { exploreRead, exploreNotice } = await mod();
  const quiet = exploreRead(here(FOX, NOW - 2 * MIN), { at: null, reason: 'unavailable' }, { at: FOX, t: NOW - 2 * MIN }, NOW);
  assert.equal(quiet.pos.state, 'earlier');
  assert.notEqual(exploreNotice(quiet.pos, 'web').kind, 'off');
});

test('current-position audit 2: with no position, Walk there asks and never saves a destination', async () => {
  const { exploreYou } = await mod();
  const { walkToChoice } = await import('../../startPlan');
  const listed: LngLat = [-71.5, 41.8];
  assert.equal(exploreYou(none, listed), null, 'no position: the point Explore lists from is not you');
  assert.equal(exploreYou({ state: 'none', refused: true }, listed), null);
  assert.deepEqual(exploreYou(here(FOX), FOX), FOX);
  // The tile's choice from no position asks (the card opens with its question); it is never `later` or `far`.
  assert.equal(walkToChoice(null, null, NOW), 'ask');
  const src = readFileSync(join(SRC, 'app', '(tabs)', 'explore.tsx'), 'utf8');
  assert.ok(!/walkToChoice\(you \?/.test(src), 'every Walk there and Walk to measures from `exploreYou`, never the listing point');
  assert.ok(!/walkable: !!you &&/.test(src), 'storefront and complex rows say walkable only from a position');
});

test('current-position audit 3: refused, a look says no distance from you', async () => {
  const { lookYou } = await mod();
  assert.equal(lookYou(none), null);
  assert.equal(lookYou({ state: 'none', refused: true }), null);
  assert.deepEqual(lookYou(here(FOX)), FOX);
  assert.deepEqual(lookYou({ state: 'earlier', at: FOX, t: NOW - 20 * MIN, agoMs: 20 * MIN }), FOX);
  const src = readFileSync(join(SRC, 'app', '(tabs)', 'explore.tsx'), 'utf8');
  assert.ok(!src.includes('youFresh(getLastFix()'), 'a look and a search take Explore\'s own position, never the fix the app holds');
});

test('current-position audit 4: at a front with no fresh read, a fix twenty minutes old stands in and never says "You\'re here"', async () => {
  const { exploreFront, exploreSeen, exploreNotice, HERE_FOR_MS } = await mod();
  assert.equal(HERE_FOR_MS, 5 * MIN, 'the owner\'s "After 5 minutes"');
  const read = here(FOX, NOW);
  assert.equal(exploreFront(read, NOW + 4 * MIN), read);
  const old = exploreFront(read, NOW + 20 * MIN);
  assert.deepEqual(exploreSeen(old), { dot: 'muted', here: false, distances: true });
  assert.deepEqual(exploreNotice(old, 'web'), { kind: 'earlier', message: 'From where you were twenty minutes ago.' });
  assert.deepEqual(exploreNotice(exploreFront(read, NOW + 5 * MIN + 1000), 'web'), { kind: 'earlier', message: 'From where you were five minutes ago.' });
  assert.equal(exploreFront(read, NOW + 31 * MIN).state, 'none');
  // Applied at each front before the read, and on focus at once: the view calls it there.
  const src = readFileSync(join(SRC, 'app', '(tabs)', 'explore.tsx'), 'utf8');
  assert.ok(/const front = \(\) => \{\n\s+const aged = exploreFront\(posRef\.current, Date\.now\(\)\);/.test(src), 'the front ages the fix before it reads');
});

test('current-position audit 5: the stand-in\'s line has no ✕ and leaves on its own', async () => {
  const src = readFileSync(join(SRC, 'app', '(tabs)', 'explore.tsx'), 'utf8');
  const banner = src.match(/earlierLine \? \(\n\s+<Banner[^>]*>/)?.[0] ?? '';
  assert.ok(banner && !banner.includes('onDismiss'), `no ✕ on the stand-in's line (${banner})`);
});

test('current-position audit 6: the stand-in line is announced once, not each minute', async () => {
  const src = readFileSync(join(SRC, 'app', '(tabs)', 'explore.tsx'), 'utf8');
  const banner = src.match(/earlierLine \? \(\n\s+<Banner[^>]*>/)?.[0] ?? '';
  assert.ok(/live=\{false\}/.test(banner), `the counting words are out of the banner's live region (${banner})`);
  const ui = readFileSync(join(SRC, 'components', 'ui.tsx'), 'utf8');
  assert.ok(/live\?: boolean/.test(ui), 'the Banner can stand outside a live region');
});

test('current-position audit 7: with no position, the title and the row say "Around <town>", never near or around you', async () => {
  const { exploreNamed } = await mod();
  const { lookWords, lookRowLabel } = await import('../../atlas/freeLook');
  const named = exploreNamed(none, 'Cranston');
  assert.deepEqual(named, { name: 'Cranston', region: '' });
  assert.equal(lookWords(named ?? undefined).title, 'Around Cranston');
  assert.equal(lookRowLabel(true, named ?? undefined), 'Towns around Cranston');
  assert.equal(exploreNamed(here(FOX), 'Cranston'), null, 'with a position: "Near you"');
  assert.equal(exploreNamed(none, null), null, 'nothing listed: no town to name, so no "Around <town>" (tend explore T79 says what the title reads then)');
});

test('tend explore T79: with no fix and no town the title is "Explore" with no subtitle; "Around <town>" takes two lines; with a fix nothing changes', async () => {
  // The owner, in person, 2026-12-02 (AskUserQuestion): T79 "\"Explore\", two-line town (Recommended)". The words that pinned
  // "Near you" over "Areas around you" here (audit 7's last line, and `carousel.test.ts`'s nearWords) are the ones it replaces
  // for the page with no position; with a position they stand.
  const { exploreHeading, exploreNamed } = await mod();
  const bare = exploreHeading(none, null, 'Areas around you');
  assert.deepEqual(bare, { title: 'Explore', subtitle: '', lines: 1 }, 'no fix, nothing listed: "Explore" and no subtitle');
  assert.ok(!/near|around|you/i.test(`${bare.title} ${bare.subtitle}`), 'it places the reader nowhere');
  assert.deepEqual(exploreHeading({ state: 'none', refused: true }, null, 'Towns around you'), bare, 'refused is the same page');
  const town = exploreHeading(none, exploreNamed(none, 'Cranston'), 'Areas around you');
  assert.deepEqual(town, { title: 'Around Cranston', subtitle: '', lines: 2 }, 'a town named from the last listing: "Around <town>", two lines');
  const long = exploreHeading(none, exploreNamed(none, 'Saint-Jean-Pied-de-Port-et-les-Hautes-Collines'), 'Areas around you');
  assert.equal(long.title, 'Around Saint-Jean-Pied-de-Port-et-les-Hautes-Collines', 'a long name is the whole name, never shortened in the words');
  assert.equal(long.lines, 2, 'and the two lines a look\'s title has: a name that does not fit two lines at 320 px is cut with "…" at the end of the second (tend explore audit 60)');
  assert.deepEqual(exploreHeading(here(FOX), null, 'Towns around you'), { title: 'Near you', subtitle: 'Towns around you', lines: 1 }, 'with a fix: unchanged');
  assert.equal(exploreHeading({ state: 'earlier', at: FOX, t: NOW, agoMs: 6 * MIN }, null, 'Areas around you').title, 'Near you', 'a held fix measures too, so it is unchanged');
});

test('tend explore T79: Explore draws the heading in the two lines a look\'s title takes', () => {
  const src = readFileSync(join(SRC, 'app', '(tabs)', 'explore.tsx'), 'utf8');
  assert.ok(/exploreHeading\(pos, nameless, words\.subtitle\)/.test(src), 'the title and subtitle come from exploreHeading');
  assert.ok(!/: 'Near you'\)/.test(src), 'no "Near you" typed in the screen');
  assert.ok(/numberOfLines=\{titleLines\}/.test(src) && /const titleLines = .*heading\.lines/.test(src), 'the title takes the lines the heading allows');
});

test('current-position audit 11: Navigate\'s focus read accepts a 15 s cached fix; its return read does not', async () => {
  const { readyRead } = await mod();
  assert.deepEqual(readyRead('focus'), { fresh: false, ask: true }, 'the focus read as before (NV17)');
  assert.deepEqual(readyRead('return'), { fresh: true, ask: false }, 'the return: fresh, and never a prompt');
});

test('current-position audit 12: Explore\'s own front asks once per launch; the tick never reads; the dot and the launch flag', async () => {
  const { frontAsk, exploreDot } = await mod();
  const { createLaunchFix, createLaunchFlag } = await import('../../lastFix');
  const launch = createLaunchFix();
  const asks = [frontAsk('prompt', launch), frontAsk('prompt', launch), frontAsk('unknown', launch)];
  assert.deepEqual(asks, [true, false, false], 'one ask a launch');
  assert.equal(frontAsk('granted', createLaunchFix()), false, 'allowed: a read that asks nothing');
  assert.equal(frontAsk('denied', createLaunchFix()), false, 'blocked: never asks');
  assert.deepEqual(exploreDot(here(FOX)), FOX);
  assert.deepEqual(exploreDot({ state: 'earlier', at: FOX, t: NOW, agoMs: 0 }), FOX);
  assert.equal(exploreDot(none), null);
  const flag = createLaunchFlag();
  assert.equal(flag.get(), false);
  flag.set();
  assert.equal(flag.get(), true, 'dismissed until the next launch');
  const src = readFileSync(join(SRC, 'app', '(tabs)', 'explore.tsx'), 'utf8');
  const tick = src.match(/setInterval\(([^\n]*), POSITION_AGE_TICK_MS\)/)?.[1] ?? '';
  assert.equal(tick, '() => setPos((p) => exploreFront(p, Date.now()))', `the age tick only ages (${tick})`);
  assert.ok(src.includes('const ask = frontAsk(permissionNow.current?.state ?? null, launchFix);'), 'the view asks through frontAsk');
});

test('current-position audit 13: the stand-in\'s line never takes the place of "Looking around…" and its Cancel', async () => {
  const src = readFileSync(join(SRC, 'app', '(tabs)', 'explore.tsx'), 'utf8');
  const looking = src.indexOf(') : looking ? (');
  const line = src.indexOf(') : earlierLine ? (');
  assert.ok(looking > 0 && line > looking, `the overlay's order: a look in progress, then the stand-in's line (${looking}, ${line})`);
});

test('tend explore audit 60: what ships says the name is whole only when it fits two lines, and is cut at the end of the second otherwise', () => {
  // The auditor's 1 and the ux-reviewer's 1 on `tend explore T79` (medium): two lines at 320 px hold about 13 characters each, so
  // "Around Colorado Springs" ends "Colorado…". The owner's shape is the two lines a look's title takes ("\"Explore\", two-line
  // town"); a third line is a look change, the owner's. The words that said "whole at 320 px" for every name said more than is true.
  const rule = readFileSync(join(SRC, '..', '.claude', 'rules', 'explore-atlas.md'), 'utf8').split('\n').find((l) => l.includes('Since `tend explore T79`')) ?? '';
  assert.ok(rule, 'the rule line that says what T79 ships');
  assert.ok(!/so the name is whole at 320 px/.test(rule), 'it does not promise every name whole at 320 px');
  assert.ok(/whole when it fits (the )?two lines/.test(rule) && /…/.test(rule) && /second line/.test(rule), 'it says the name is whole when it fits two lines and cut with "…" at the end of the second otherwise');
  const front = readFileSync(join(SRC, 'lib', 'locate', 'front.ts'), 'utf8');
  assert.ok(!/the name is whole at 320 px/.test(front), 'the heading\'s doc says no more than that');
  const screen = readFileSync(join(SRC, 'app', '(tabs)', 'explore.tsx'), 'utf8');
  assert.ok(/const titleLines = lookOn && !town \? 2 : town \? 1 : heading\.lines/.test(screen), 'a named town\'s title has the two lines a look\'s title has, no more');
});
