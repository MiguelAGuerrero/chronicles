import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

// What the Towns view must not do, read from its source (specs/journey-pick JP26, JP32, JP33): reach no host, announce no count, read no
// layer. Each check is shown to fail on a snippet that does what it forbids.

const SCREEN = ['components/outing/TownsOnTheWay.tsx'];
const LOGIC = ['lib/outing/journeyPick.ts', 'lib/outing/readQueue.ts', 'lib/outing/areas.ts', 'lib/outing/map.ts', 'lib/outing/useJourney.ts', ...SCREEN];
const src = (p: string) => readFileSync(new URL(`../../../${p}`, import.meta.url), 'utf8');

const NETWORK = /\bfetch\(|https?:\/\/|XMLHttpRequest|WebSocket|sendBeacon|\bdb\b\s*\.|from '\.\.\/(\.\.\/)?(db|ports|net)'/;
const LIST_ROLE = /accessibilityRole=["'](list|listitem|grid)["']|\brole=["'](list|listitem)["']|<FlatList|<SectionList|<VirtualizedList/;
const LAYERS = /from '[^']*\/layers[^']*'|from '[^']*explore\/placesSpans'|map_layers|useWalkLayers|layerOn\(|placesLayer/;

test('JP26: the Towns view reaches no new host and keeps nothing: no network call, no db, no ports in its files', () => {
  for (const f of LOGIC) assert.doesNotMatch(src(f).replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/[^\n]*/g, '$1'), NETWORK, f);
  assert.match("const x = await fetch('https://example.com');", NETWORK, 'the grep would catch a fetch');
  assert.match("import { db } from '../db';", NETWORK);
});

test('JP32: the Towns list has no role that announces a count of items: no list, listitem, grid or virtualized list', () => {
  for (const f of SCREEN) assert.doesNotMatch(src(f), LIST_ROLE, f);
  assert.match('<View accessibilityRole="list">', LIST_ROLE, 'the grep would catch a list role');
  assert.match('<FlatList data={rows} />', LIST_ROLE);
});

test('JP33: nothing in the Towns view reads Explore\'s Places layer', () => {
  for (const f of LOGIC) assert.doesNotMatch(src(f), LAYERS, f);
  assert.match("import { layerOn } from '../layers/store';", LAYERS, 'the grep would catch a layer import');
});
