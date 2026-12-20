/// <reference types="node" />
// tend explore T91 (the proxy's yes under decision 0157, 2026-12-19): on the Explore tab the Everyday places line ends "Set in
// What I’m into.", those words a link that opens What I'm into over the tab, as Walk settings' row does (`openInto`), and Back
// returns to the map. Navigate's line keeps its words, plain, since its way to the page is Walk settings' row. The view's wiring
// is read from its source (nothing a test imports may import React Native); the `everyday` journey holds what the screen does.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';

const SRC = join(__dirname, '..', '..', '..');
const read = (rel: string) => readFileSync(join(SRC, rel), 'utf8');

test('tend explore T91: the Explore tab\'s Everyday places line ends with a link, "Set in What I’m into.", that opens What I\'m into', async () => {
  const { EVERYDAY_SET_IN, everydayLine } = await import('../../presence/everydayKinds');
  // The link's words are the ones Navigate's line ends with, one constant.
  assert.equal(EVERYDAY_SET_IN, 'Set in What I’m into.');
  assert.ok(everydayLine(['cafes', 'antiques'], true).endsWith(` ${EVERYDAY_SET_IN}`), 'Navigate\'s line ends with the same words');
  // The tab's line itself names the kinds alone; the link follows it.
  assert.equal(everydayLine(['cafes', 'antiques'], false), 'Cafés and Antiques.');
  const explore = read('app/(tabs)/explore.tsx');
  const host = explore.slice(explore.indexOf('<LayersControl map="explore"'));
  assert.match(host.slice(0, host.indexOf('/>')), /links=\{\{\s*everyday:\s*\{\s*label:\s*everydayLink\([^)]*\),\s*onOpen:\s*openExploreInto\s*\}\s*\}\}/, 'the tab hands the panel the link');
  assert.match(explore, /const openExploreInto = useCallback\(\(\) => openInto\([^)]*\), \[\]\)/, 'the link opens the page the way Walk settings\' row does (openInto)');
  // The panel draws a host's link under that layer's line, a link in ink at a target's size, only while the layer is on.
  const panel = read('components/LayersControl.tsx');
  assert.match(panel, /on && props\.links\?\.\[l\.id\]/, 'drawn only while the layer is on');
  assert.match(panel, /testID=\{`layer-link-\$\{l\.id\}`\}[^>]*accessibilityRole="link"/, 'a link, by its role');
  // react-native-web leaves Enter on a link to an `<a>`, which a Pressable is not: the panel opens it on Enter itself.
  assert.match(panel, /accessibilityRole="link"[^>]*\{\.\.\.linkKeys\(props\.links\[l\.id\]!\.onOpen\)\}/, 'Enter opens the link on the web');
  // Navigate's hosts hand no link: their line is plain words, and Walk settings' row is their way there.
  for (const nav of ['components/walk/useReady.tsx', 'app/walk.tsx']) assert.doesNotMatch(read(nav), /links=\{/, `${nav}: no link in Navigate's panel`);
});

test('tend explore T91: with no kind picked the Explore tab\'s link reads "Pick them in What I’m into." (the owner, 2026-12-20)', async () => {
  // The owner's answer in person, 2026-12-20: "Change the words now". The line with kinds keeps "Set in What I’m into.".
  const { everydayLink, everydayLine } = await import('../../presence/everydayKinds');
  assert.equal(everydayLink([]), 'Pick them in What I’m into.');
  assert.equal(everydayLink(['nonsense']), 'Pick them in What I’m into.', 'an unknown id is no pick');
  assert.equal(everydayLink(['cafes']), 'Set in What I’m into.');
  assert.equal(`${everydayLine([], false)} ${everydayLink([])}`, 'No kinds picked yet. Pick them in What I’m into.');
  const explore = read('app/(tabs)/explore.tsx');
  assert.match(explore, /links=\{\{\s*everyday:\s*\{\s*label:\s*everydayLink\(everydayPicked \?\? \[\]\),\s*onOpen:\s*openExploreInto\s*\}\s*\}\}/, 'the tab\'s link takes its words from the picks');
});

test('tend explore audit 61: the Explore tab\'s link opens What I\'m into at its Everyday places heading, not at its top', async () => {
  // The auditor's 1, the ux-reviewer's 1, the steward's 1; the owner's answer in person, 2026-12-20: "Open at Everyday places
  // (Recommended)". The page could open at a kind's row (HK6); it now opens at a section too: `?at=everyday`.
  const { intoAt, intoScrollY, intoSections, intoChildren } = await import('../../explore/intoPage');
  const { KINDS } = await import('../../explore/explore');
  assert.equal(intoAt('everyday'), 'everyday');
  assert.equal(intoAt('monuments'), 'monuments', 'a kind still reads as a kind (HK6)');
  const { children } = intoChildren(intoSections(KINDS, new Set()), [], { picked: new Set() });
  const heights = children.map((c) => (c.type === 'heading' ? 52 : 48));
  const h = children.findIndex((c) => c.type === 'heading' && c.id === 'everyday');
  assert.ok(h > 0, 'the section is drawn');
  assert.equal(intoScrollY(children, heights, 'everyday', () => 52), heights.slice(0, h).reduce((a, b) => a + b, 0), 'its heading at the page\'s top');
  assert.equal(intoScrollY(children, heights.map((x, i) => (i === h - 1 ? undefined : x)), 'everyday', () => 52), null, 'not until every child above has its height');
  assert.equal(intoScrollY(intoChildren(intoSections(KINDS, new Set()), []).children, heights, 'everyday', () => 52), null, 'no section, no scroll');
  const explore = read('app/(tabs)/explore.tsx');
  assert.match(explore, /const openExploreInto = useCallback\(\(\) => openInto\('ready', 'everyday'\), \[\]\)/, 'the tab\'s link asks for the section');
});
