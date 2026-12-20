/// <reference types="node" />
// Everyday places (specs/everyday-places, EP1-EP10, G34; decisions 0294, 0302): the kinds of shop and food a person picks, drawn as
// quiet unnamed signs on the maps with a Layers panel, never a find. The decisions, pure; written first, as todos (check:test-first), now held.
// The journey (`everyday`) holds what the screens show. The modules are loaded in each test, so the file runs before they exist.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import type { LngLat } from '../../types';

const SRC = join(__dirname, '..', '..', '..');
const read = (rel: string) => readFileSync(join(SRC, rel), 'utf8');
const IONS: Record<string, number> = JSON.parse(readFileSync(join(SRC, '..', 'node_modules', '@expo', 'vector-icons', 'build', 'vendor', 'react-native-vector-icons', 'glyphmaps', 'Ionicons.json'), 'utf8'));
const kinds = () => import('../../presence/everydayKinds');
const O: LngLat = [-71.4, 41.812];
const poi = (cls: string, subclass: string, at: LngLat = O, extra: Record<string, unknown> = {}) =>
  ({ geometry: { type: 'Point', coordinates: at }, properties: { class: cls, subclass, ...extra } }) as { geometry: { type: string; coordinates: unknown }; properties: Record<string, unknown> };
const files = (dir: string): string[] =>
  readdirSync(join(SRC, dir)).flatMap((f) => (statSync(join(SRC, dir, f)).isDirectory() ? (f === '__tests__' ? [] : files(join(dir, f))) : /\.tsx?$/.test(f) ? [join(dir, f)] : []));
/*
 * A style filter evaluated as MapLibre reads it, for the shapes the label filter can take: the old syntax (property names as strings)
 * or an expression, never the two mixed in one tree (MapLibre reads a mixed tree as old and fails on the expression in it).
 */
type F = unknown;
// The style spec's own classification (maplibre-gl-style-spec 26.5, `classifyFilter`), copied: the package is not the app's own dependency.
const CMP = ['==', '!=', '>', '>=', '<', '<='];
const isLegacy = (f: F): boolean => {
  if (!Array.isArray(f)) return false;
  if (['all', 'any'].includes(f[0])) return f.slice(1).every(isLegacy);
  if (['none', '!in', '!has'].includes(f[0])) return true;
  if (f[0] === 'has') return f.length <= 2 || f[1] === '$id' || f[1] === '$type';
  if (f[0] === 'in') return !(f.length >= 3 && (typeof f[1] !== 'string' || Array.isArray(f[2])));
  if (CMP.includes(f[0])) return f.length === 3 && !Array.isArray(f[1]) && !Array.isArray(f[2]);
  return false;
};
// An expression all the way down: no node in it that only the old syntax reads.
const isExpr = (f: F): boolean => !Array.isArray(f) || f[0] === 'literal' || (!['none', '!in', '!has'].includes(f[0])
  && !(f[0] === 'in' && typeof f[1] === 'string' && !Array.isArray(f[2])) && !(CMP.includes(f[0]) && f.length === 3 && !Array.isArray(f[1]) && !Array.isArray(f[2]))
  && f.slice(1).every(isExpr));
function legacyEval(f: F[], p: Record<string, unknown>): boolean {
  const [op, k, ...vs] = f as [string, ...unknown[]];
  const val = k === '$type' ? 'Point' : p[k as string];
  if (op === 'all') return f.slice(1).every((x) => legacyEval(x as F[], p));
  if (op === 'any') return f.slice(1).some((x) => legacyEval(x as F[], p));
  if (op === 'none') return !f.slice(1).some((x) => legacyEval(x as F[], p));
  if (op === '==') return val === vs[0];
  if (op === '!=') return val !== vs[0];
  if (op === 'in') return vs.includes(val);
  if (op === '!in') return !vs.includes(val);
  if (op === 'has') return k as string in p;
  if (op === '!has') return !((k as string) in p);
  throw new Error(`old op ${op}`);
}
function exprEval(e: F, p: Record<string, unknown>): unknown {
  if (!Array.isArray(e)) return e;
  const [op, ...a] = e as [string, ...unknown[]];
  if (op === 'literal') return a[0];
  if (op === 'get') return p[a[0] as string] ?? null;
  if (op === 'geometry-type') return 'Point';
  if (op === 'coalesce') return a.map((x) => exprEval(x, p)).find((v) => v != null) ?? null;
  if (op === 'in') return (exprEval(a[1], p) as unknown[]).includes(exprEval(a[0], p));
  if (op === '!') return !exprEval(a[0], p);
  if (op === 'all') return a.every((x) => exprEval(x, p));
  if (op === 'any') return a.some((x) => exprEval(x, p));
  if (op === '==') return exprEval(a[0], p) === exprEval(a[1], p);
  if (op === '!=') return exprEval(a[0], p) !== exprEval(a[1], p);
  throw new Error(`expression op ${op}`);
}
const keeps = (f: F, p: Record<string, unknown>): boolean => {
  assert.ok(isLegacy(f) || isExpr(f), `one syntax, never mixed: ${JSON.stringify(f)}`);
  return isLegacy(f) ? legacyEval(f as F[], p) : !!exprEval(f, p);
};
const NUMBER_WORDS = /\b(one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|dozen|several|many|few|all)\b/i;

// ---- EP1: the layer and its line

test('EP1: Everyday places is in the registry, last, on at first, with a cup', async () => {
  const { LAYERS, layersFor } = await import('../../layers/registry');
  const last = LAYERS[LAYERS.length - 1];
  assert.equal(last.id, 'everyday');
  assert.equal(last.name, 'Everyday places');
  assert.equal(last.icon, 'cafe-outline');
  assert.equal(last.defaultOn, true);
  for (const map of ['explore', 'navigate', 'walk'] as const) assert.ok(layersFor(map).some((l) => l.id === 'everyday'), `listed on ${map}`);
});

test('EP1: the line names up to three kinds, then "and others", and says to pick one with none; no digit', async () => {
  const { everydayLine } = await kinds();
  assert.equal(everydayLine([], true), 'Pick the kinds in Walk settings, What I’m into.');
  assert.equal(everydayLine(['cafes'], true), 'Cafés. Set in What I’m into.');
  assert.equal(everydayLine(['cafes', 'antiques'], true), 'Cafés and Antiques. Set in What I’m into.');
  assert.equal(everydayLine(['cafes', 'antiques', 'books'], true), 'Cafés, Antiques and Books. Set in What I’m into.');
  assert.equal(everydayLine(['cafes', 'antiques', 'books', 'florists'], true), 'Cafés, Antiques and others. Set in What I’m into.');
  assert.equal(everydayLine(['nonsense'], true), 'Pick the kinds in Walk settings, What I’m into.', 'an unknown id names nothing');
});

test('EP1: the line names kinds in the page\'s order, whatever the map shows', async () => {
  const { everydayLine } = await kinds();
  // Picked in another order, the line reads them as the page lists them: Food and drink first, Cafés before Restaurants.
  assert.equal(everydayLine(['antiques', 'restaurants', 'cafes'], true), 'Cafés, Restaurants and Antiques. Set in What I’m into.');
  assert.equal(everydayLine(new Set(['books', 'cafes']), true), everydayLine(['cafes', 'books'], true));
});

test('EP1: every map whose Layers line names What I\'m into has a way to it', async () => {
  const { everydayLine } = await kinds();
  // The Explore tab's line names the kinds alone, or says none is picked; its panel draws the way to the page after it as a link (tend explore T91).
  assert.equal(everydayLine(['cafes', 'antiques'], false), 'Cafés and Antiques.');
  assert.equal(everydayLine([], false), 'No kinds picked yet.');
  for (const n of [0, 1, 2, 5]) assert.doesNotMatch(everydayLine(['cafes', 'antiques', 'books', 'florists', 'clothes'].slice(0, n), false), /What I’m into/);
  const explore = read('app/(tabs)/explore.tsx');
  assert.match(explore, /everydayLine\([^)]*,\s*false\)/, 'the Explore tab asks for the line without the page');
  for (const host of ['components/walk/useReady.tsx', 'app/walk.tsx']) assert.match(read(host), /everydayLine\([^)]*,\s*true\)/, `${host}: Navigate's line names the page, whose row it has`);
});

test('EP1: picking the first kind turns Everyday places on', async () => {
  const { firstPick } = await kinds();
  assert.equal(firstPick([], ['cafes']), true);
  assert.equal(firstPick(['cafes'], ['cafes', 'antiques']), false, 'a second kind leaves the switch as the person set it');
  assert.equal(firstPick(['cafes'], []), false, 'the last kind off leaves the switch alone');
  assert.match(read('components/IntoPage.tsx'), /firstPick\(/);
});

test('EP1: with Places and Sights off and Everyday places on, the walk\'s settings show What I\'m into', async () => {
  const { intoRowShown } = await import('../../explore/explore');
  assert.equal(intoRowShown({ places: false, sights: false, everyday: true }), true);
  assert.equal(intoRowShown({ places: false, sights: false, everyday: false }), false);
  assert.equal(intoRowShown({ places: true, sights: false, everyday: false }), true);
  for (const host of ['components/StartSettings.tsx', 'app/walk.tsx']) assert.match(read(host), /intoRowShown\(\{[^}]*everyday:/, `${host} passes the layer`);
});

// ---- EP2: the kinds and the page

test('EP2: every kind is food or shops, with a label and a glyph the font has, no id twice', async () => {
  const { EVERYDAY_KINDS } = await kinds();
  assert.ok(EVERYDAY_KINDS.length >= 16);
  const ids = new Set<string>();
  for (const k of EVERYDAY_KINDS) {
    assert.ok(k.section === 'food' || k.section === 'shops', k.id);
    assert.ok(k.label.length > 0, k.id);
    // An Ionicons glyph, or an own drawing where Ionicons has none (decision 0306, everyday-own-signs OS2).
    assert.ok(k.icon in IONS || /^own:[a-z]+$/.test(k.icon), `${k.id}: ${k.icon} is an Ionicons glyph or an own drawing`);
    assert.ok(!ids.has(k.id), `${k.id} once`);
    ids.add(k.id);
  }
  // The page's order: every food kind before every shop kind.
  const first = EVERYDAY_KINDS.findIndex((k) => k.section === 'shops');
  assert.ok(EVERYDAY_KINDS.slice(first).every((k) => k.section === 'shops'));
});

test('EP2: the drawing\'s sixteen are there in its words', async () => {
  const { EVERYDAY_KINDS } = await kinds();
  const labels = (s: string) => EVERYDAY_KINDS.filter((k) => k.section === s).map((k) => k.label);
  for (const l of ['Cafés', 'Bakeries', 'Ice cream', 'Restaurants', 'Pubs and bars', 'Wine shops']) assert.ok(labels('food').includes(l), l);
  // Art supplies is Art and crafts since the diff review (the owner, 2026-12-14): it holds shop=art and shop=craft.
  for (const l of ['Antiques', 'Books', 'Secondhand and thrift', 'Records and music', 'Florists', 'Clothes', 'Gifts', 'Art and crafts', 'Opticians', 'Bicycles'])
    assert.ok(labels('shops').includes(l), l);
  assert.deepEqual(labels('food').slice(0, 6), ['Cafés', 'Bakeries', 'Ice cream', 'Restaurants', 'Pubs and bars', 'Wine shops'], 'in the drawing\'s order');
});

test('EP2: no everyday glyph is a kind of place worth the stop\'s, and no two everyday kinds share one', async () => {
  const { EVERYDAY_KINDS } = await kinds();
  const { KINDS } = await import('../../explore/explore');
  const { COMPLEX_ICON } = await import('../../complexes/kinds');
  const finds = new Set([...KINDS.map((k) => k.icon), ...Object.values(COMPLEX_ICON)]);
  const seen = new Map<string, string>();
  for (const k of EVERYDAY_KINDS) {
    assert.ok(!finds.has(k.icon), `${k.label}'s ${k.icon} is a kind of find's or a complex's`);
    assert.ok(!seen.has(k.icon), `${k.label} and ${seen.get(k.icon)} share ${k.icon}`);
    seen.set(k.icon, k.label);
  }
});

test('EP2: the section follows Complexes: a pinned heading, its line, Food and drink, then Shops, every row off at first', async () => {
  const { intoChildren, intoSections } = await import('../../explore/intoPage');
  const { KINDS } = await import('../../explore/explore');
  const { EVERYDAY_KINDS } = await kinds();
  const { children, sticky } = intoChildren(intoSections(KINDS, new Set()), ['shopping', 'markets'], { picked: new Set() });
  const at = children.findIndex((c) => c.type === 'heading' && c.id === 'everyday');
  const complexes = children.findIndex((c) => c.type === 'heading' && c.id === 'complexes');
  assert.ok(at > complexes && complexes >= 0, 'after Complexes');
  assert.ok(sticky.includes(at), 'pinned as the other headings');
  assert.deepEqual(children[at], { type: 'heading', id: 'everyday', label: 'Everyday places' });
  assert.deepEqual(children[at + 1], { type: 'line', id: 'everyday', text: 'On the map as a small sign, never as a place to find. Off until you pick one.' });
  assert.deepEqual(children[at + 2], { type: 'subhead', id: 'food', label: 'Food and drink' });
  const rows = children.slice(at).filter((c) => c.type === 'everyday');
  assert.equal(rows.length, EVERYDAY_KINDS.length, 'every kind');
  assert.ok(rows.every((r) => r.type === 'everyday' && !r.on), 'all off at first');
  const shops = children.findIndex((c) => c.type === 'subhead' && c.id === 'shops');
  assert.ok(shops > at + 2);
  assert.ok(children.slice(at, children.length).every((c) => c.type !== 'row'), 'no kind of find inside it');
  const picked = intoChildren(intoSections(KINDS, new Set()), [], { picked: new Set(['cafes']) }).children;
  assert.ok(picked.some((c) => c.type === 'everyday' && c.kind.id === 'cafes' && c.on), 'a picked kind is on');
});

test('EP2: picked kinds are read back, an unknown id dropped', async () => {
  const { parsePicked, pickedToMeta } = await kinds();
  assert.deepEqual(parsePicked(null), []);
  assert.deepEqual(parsePicked('not json'), []);
  assert.deepEqual(parsePicked(pickedToMeta(['antiques', 'cafes'])), ['cafes', 'antiques'], 'in the page\'s order');
  assert.deepEqual(parsePicked(JSON.stringify(['cafes', 'gone', 'cafes', 3])), ['cafes']);
  const settings = read('lib/explore/settings.ts');
  assert.match(settings, /everyday_kinds/);
  assert.match(read('lib/meta.ts'), /everyday_kinds:/);
});

// ---- EP3, EP4, EP7: the signs

test('EP3: a sign carries its kind and glyph and no name', async () => {
  const { everydaySigns } = await kinds();
  const signs = everydaySigns([poi('cafe', 'cafe', O, { name: 'Coffee Exchange', rank: 1 })], ['cafes']);
  assert.equal(signs.length, 1);
  assert.deepEqual(Object.keys(signs[0]).sort(), ['at', 'icon', 'id', 'kind']);
  assert.equal(signs[0].kind, 'cafes');
  assert.equal(signs[0].icon, 'cafe-outline');
  assert.ok(!JSON.stringify(signs).includes('Coffee Exchange'), 'no name anywhere in a sign');
});

test('EP3: the label filter hides a picked kind\'s base labels and keeps the rest', async () => {
  const { everydayLabelFilter } = await kinds();
  assert.equal(everydayLabelFilter([]), null, 'nothing picked: the labels as they are');
  // The layer's own filter, written the old way (the base styles') or as an expression, joined so MapLibre accepts it.
  for (const own of [undefined, ['==', '$type', 'Point'], ['has', 'name'], ['==', ['geometry-type'], 'Point']]) {
    const expr = everydayLabelFilter(['cafes', 'antiques'], own);
    const shows = (cls: string, subclass: string) => keeps(expr, { class: cls, subclass, name: 'X' });
    const before = (cls: string, subclass: string) => (own ? keeps(own, { class: cls, subclass, name: 'X' }) : true);
    const at = JSON.stringify(own);
    assert.equal(shows('cafe', 'cafe'), false, `${at}: a café's label hidden`);
    assert.equal(shows('cafe', 'something'), false, `${at}: a café of an odd subclass too`);
    assert.equal(shows('shop', 'antiques'), false, `${at}: an antiques shop's label hidden`);
    assert.equal(shows('restaurant', 'restaurant'), before('restaurant', 'restaurant'), `${at}: an unpicked kind keeps its label`);
    assert.equal(shows('museum', 'museum'), before('museum', 'museum'), `${at}: a museum keeps its label`);
    assert.equal(shows('cafe', 'ice_cream'), before('cafe', 'ice_cream'), `${at}: an ice cream parlour the tiles class a café is Ice cream, not picked`);
  }
});

test('EP4: a chain\'s café is a café, whatever its name or brand', async () => {
  const { everydaySigns, everydayKindOf } = await kinds();
  assert.equal(everydayKindOf('cafe', 'cafe'), 'cafes');
  const signs = everydaySigns([poi('cafe', 'cafe', O, { name: 'Starbucks', brand: 'Starbucks' }), poi('cafe', 'cafe', [O[0] + 0.001, O[1]], { name: 'Little Corner' })], ['cafes']);
  assert.equal(signs.length, 2);
  assert.ok(signs.every((s) => s.kind === 'cafes'));
});

test('EP4: overlapping signs are thinned by key, never by rank or name', async () => {
  const { everydaySigns, nearestSigns } = await kinds();
  const a = poi('cafe', 'cafe', O, { name: 'Zed', rank: 1 });
  const b = poi('cafe', 'cafe', [O[0] + 0.00001, O[1]], { name: 'Able', rank: 90 });
  const one = everydaySigns([a, b], ['cafes']).map((s) => s.id);
  const two = everydaySigns([{ ...b, properties: { ...b.properties, rank: 1, name: 'Zed' } }, { ...a, properties: { ...a.properties, rank: 90, name: 'Able' } }], ['cafes']).map((s) => s.id);
  assert.deepEqual(one, two, 'the same order whatever the rank, name or tile order');
  assert.deepEqual(one, [...one].sort(), 'by key');
  // The phone's forty: nearest to the centre, ties by key.
  const many = Array.from({ length: 60 }, (_, i) => poi('cafe', 'cafe', [O[0] + i * 0.0005, O[1]]));
  const near = nearestSigns(everydaySigns(many, ['cafes']), O, 40);
  assert.equal(near.length, 40);
  assert.ok(near.every((s) => s.at[0] <= O[0] + 39 * 0.0005 + 1e-9));
  const web = read('components/map/WalkMap.web.tsx');
  assert.doesNotMatch(web.slice(web.indexOf("id: 'everyday'"), web.indexOf("id: 'everyday'") + 600), /rank|name/, 'the layer sorts by nothing the tiles rank');
});

test('EP7: signs come only from poi points of a picked kind, one per place', async () => {
  const { everydaySigns } = await kinds();
  const line = { geometry: { type: 'LineString', coordinates: [O, [O[0] + 0.001, O[1]]] }, properties: { class: 'cafe', subclass: 'cafe' } };
  const signs = everydaySigns([poi('cafe', 'cafe'), poi('cafe', 'cafe'), poi('restaurant', 'restaurant'), poi('museum', 'museum'), line], ['cafes']);
  assert.equal(signs.length, 1, 'one café, however many tiles carried it; no restaurant (not picked), no museum, no line');
  assert.deepEqual(everydaySigns([poi('cafe', 'cafe')], []), [], 'nothing picked, nothing drawn');
  // Read from the map's own loaded tiles: no fetch, no stored row.
  const kindsSrc = read('lib/presence/everydayKinds.ts');
  assert.doesNotMatch(kindsSrc, /fetch|db\b|getMeta|setMeta/);
});

// ---- EP5, EP6: never a find, never counted

test('EP5: no sign is markable: presence and curation unchanged', async () => {
  const { PRESENCE_CODE } = await import('../../presence/presence');
  const { ATLAS_CODE } = await import('../../atlas/atlas');
  assert.equal(PRESENCE_CODE, 'p12');
  assert.match(ATLAS_CODE, /\.p12$/);
  const { placesFromTilePois } = await import('../../discovery/tilePois');
  const places = placesFromTilePois([{ ...poi('cafe', 'cafe', O, { name: 'Coffee Exchange' }), zoom: 14 }, { ...poi('shop', 'antiques', O, { name: 'Old Things' }), zoom: 14 }] as never, 'b');
  assert.ok(places.every((p) => !p.markable), 'a café and an antiques shop are no marks, as before');
});

test('EP5: presence, curation and the atlas never import the everyday table', async () => {
  for (const dir of ['lib/atlas', 'lib/landing', 'lib/discovery', 'lib/outing']) for (const f of files(dir)) assert.doesNotMatch(read(f), /everydayKinds/, f);
  for (const f of ['lib/presence/presence.ts', 'lib/presence/notable.ts']) assert.doesNotMatch(read(f), /everydayKinds/, f);
});

test('EP5: a sign never alerts, never bends a route, never changes once passed', async () => {
  // Only the two maps, the page and its core, the settings and the hosts' lines read the table.
  const allowed = new Set([
    'components/map/WalkMap.web.tsx', 'components/map/WalkMap.native.tsx', 'components/IntoPage.tsx', 'lib/explore/intoPage.ts',
    'lib/explore/settings.ts', 'components/walk/useReady.tsx', 'app/walk.tsx', 'app/(tabs)/explore.tsx', 'lib/presence/everydayKinds.ts',
  ]);
  for (const dir of ['lib', 'components', 'app']) for (const f of files(dir)) if (/everydayKinds|everydaySigns/.test(read(f))) assert.ok(allowed.has(f), `${f} reads the everyday table`);
  // The signs' look reads no state: no feature-state, no passed or found property.
  const web = read('components/map/WalkMap.web.tsx');
  const at = web.indexOf("id: 'everyday'");
  assert.ok(at > 0, 'the web map draws an everyday layer');
  assert.doesNotMatch(web.slice(at, at + 600), /feature-state|passed|found|seen/);
});

test('EP6: no word of the layer or the section counts', async () => {
  const { EVERYDAY_KINDS, EVERYDAY_HEADING, EVERYDAY_LINE, everydayLine } = await kinds();
  const ids = EVERYDAY_KINDS.map((k) => k.id);
  for (const reach of [true, false])
    for (let n = 0; n <= ids.length; n++) {
      const line = everydayLine(ids.slice(0, n), reach);
      assert.doesNotMatch(line, /\d/, line);
      assert.doesNotMatch(line, NUMBER_WORDS, line);
    }
  for (const s of [EVERYDAY_HEADING, EVERYDAY_LINE, ...EVERYDAY_KINDS.map((k) => k.label)]) assert.doesNotMatch(s, /\d/, s);
});

// ---- EP8, EP9: where, and whole

test('EP8: the maps with a Layers panel pass the kinds; no other WalkMap does', async () => {
  assert.match(read('components/walk/useReady.tsx'), /everyday:\s*layers\.on\.everyday/);
  assert.match(read('app/walk.tsx'), /everyday=\{layers\.on\.everyday/);
  assert.match(read('app/(tabs)/explore.tsx'), /everyday=\{layers\.on\.everyday/);
  for (const dir of ['app', 'components']) for (const f of files(dir)) {
    if (['app/walk.tsx', 'app/(tabs)/explore.tsx', 'components/walk/useReady.tsx'].includes(f) || f.startsWith('components/map/')) continue;
    assert.doesNotMatch(read(f), /everyday=/, `${f} draws no signs`);
  }
});

test('EP9: the longest label fits a 320 px row', async () => {
  const { EVERYDAY_KINDS } = await kinds();
  // The drawing's longest row was "Second-hand and thrift"; since fix kind-names the longest is "Pharmacies and drugstores", which the
  // `everyday` journey shows whole on one line at 320 px, 19 px clear of its switch (Chromium's font): no label is longer.
  const longest = 'Pharmacies and drugstores'.length;
  for (const k of EVERYDAY_KINDS) assert.ok(k.label.length <= longest, `${k.label} fits`);
});

// ---- The diff review's accepted findings (everyday-places audit 1-4)

test('everyday-places audit 1: signs closer than a sign\'s width at the settled zoom are thinned to one, chosen by key', async () => {
  const { everydaySigns, thinSigns, signStep, EVERYDAY_SIGN_PX } = await kinds();
  // The world in a sign's own pixels at zoom z (512 px tiles, as MapLibre draws): where two boxes would meet.
  const px = (at: LngLat, z: number): [number, number] => {
    const w = 512 * 2 ** z;
    const s = Math.sin((at[1] * Math.PI) / 180);
    return [((at[0] + 180) / 360) * w, (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * w];
  };
  const meets = (a: LngLat, b: LngLat, z: number) => {
    const [ax, ay] = px(a, z);
    const [bx, by] = px(b, z);
    return Math.abs(ax - bx) < EVERYDAY_SIGN_PX && Math.abs(ay - by) < EVERYDAY_SIGN_PX;
  };
  // The journey's crowd: twelve cafés about 8 m apart, and an antiques shop on one café's own point.
  const crowd = Array.from({ length: 12 }, (_, i) => poi('cafe', 'cafe', [O[0] + (i % 4) * 0.0001, O[1] + Math.floor(i / 4) * 0.0001]));
  const all = everydaySigns([...crowd, poi('shop', 'antiques', O)], ['cafes', 'antiques']);
  for (const z of [14, 15, 16, 16.4, 17, 18.7]) {
    const kept = thinSigns(all, z);
    for (let i = 0; i < kept.length; i++) for (let j = i + 1; j < kept.length; j++)
      assert.ok(!meets(kept[i].at, kept[j].at, z), `z${z}: ${kept[i].id} and ${kept[j].id} would overlap`);
    // Chosen by key: each sign dropped meets one kept before it in key order.
    for (const s of all) if (!kept.includes(s)) assert.ok(kept.some((k) => k.id < s.id && meets(k.at, s.at, signStep(z))), `z${z}: ${s.id} was dropped for an earlier key`);
    assert.deepEqual(kept.map((s) => s.id), [...kept.map((s) => s.id)].sort(), 'still in key order');
  }
  assert.equal(thinSigns(all, 16)[0].id, all[0].id, 'the first key always stays');
  assert.ok(thinSigns(all, 14).length < thinSigns(all, 18).length, 'nearer in, more of the crowd shows');
  // The same signs whatever the tile order, and the same within a zoom step.
  assert.deepEqual(thinSigns([...all].reverse().sort((a, b) => (a.id < b.id ? -1 : 1)), 16), thinSigns(all, 16));
  assert.equal(signStep(16.2), signStep(16.4));
  assert.notEqual(signStep(16.4), signStep(16.6));
  // Far apart, nothing is thinned.
  const apart = everydaySigns(Array.from({ length: 5 }, (_, i) => poi('cafe', 'cafe', [O[0] + i * 0.01, O[1]])), ['cafes']);
  assert.equal(thinSigns(apart, 16).length, 5);
  // Both maps thin before they draw: web sends the thinned signs, and the phone thins before its forty nearest.
  assert.match(read('components/map/WalkMap.web.tsx'), /thinSigns\(everydaySigns\(/);
  assert.match(read('components/map/WalkMap.native.tsx'), /nearestSigns\(thinSigns\(everydaySigns\(/);
});

test('everyday-places audit 2: a label layer\'s own expression is joined as an expression, whatever its second argument', async () => {
  const { everydayLabelFilter, isLegacyFilter } = await kinds();
  // auditor 3: an expression whose second argument is a string read as the old syntax, and the join mixed the two.
  const exprs = [['in', 'subclass', ['literal', ['cafe', 'bar']]], ['in', 'name', ['get', 'brand']], ['==', 'Point', ['geometry-type']]];
  for (const own of exprs) {
    assert.equal(isLegacyFilter(own), false, `${JSON.stringify(own)} is an expression`);
    const f = everydayLabelFilter(['cafes'], own);
    assert.ok(!isLegacy(f) && isExpr(f), `${JSON.stringify(own)}: joined as an expression, never mixed`);
  }
  for (const own of [['==', '$type', 'Point'], ['in', 'class', 'shop', 'cafe'], ['all', ['has', 'name'], ['!=', 'class', 'park']]]) assert.equal(isLegacyFilter(own), true, `${JSON.stringify(own)} is old`);
  const own = ['!=', 'park', ['get', 'class']];
  const f = everydayLabelFilter(['cafes'], own);
  assert.equal(keeps(f, { class: 'cafe', subclass: 'cafe' }), false, 'a café hidden');
  assert.equal(keeps(f, { class: 'shop', subclass: 'antiques' }), true, 'an unpicked kind its own filter keeps stays');
  assert.equal(keeps(f, { class: 'park', subclass: 'park' }), false, 'what its own filter left out stays out');
});

test('everyday-places audit 3: the kind holding art and craft shops is called Art and crafts', async () => {
  const { EVERYDAY_KINDS, everydayKindOf } = await kinds();
  const art = EVERYDAY_KINDS.find((k) => k.id === 'art');
  assert.equal(art?.label, 'Art and crafts');
  assert.equal(everydayKindOf('shop', 'art'), 'art');
  assert.equal(everydayKindOf('shop', 'craft'), 'art');
});

test('everyday-places audit 4: with no kind picked, Navigate\'s line names the way to the page', async () => {
  const { everydayLine } = await kinds();
  assert.equal(everydayLine([], true), 'Pick the kinds in Walk settings, What I’m into.');
  assert.equal(everydayLine([], false), 'No kinds picked yet.');
  assert.equal(everydayLine(['cafes'], true), 'Cafés. Set in What I’m into.');
});

// The owner's picks at G34's look pause (2026-12-14, in person; decision 0302): "Take all seven (Recommended)", "Pizza, egg,
// bag-handle (Recommended)", "Drawer (Recommended)". At G41's look pause (2026-12-15; decision 0306) Pets, Florists, Garden centres
// Garden centres and Bakeries took our own drawings ("Yes, our scored loaf (Recommended)", the owner's rule, "Ship both (Recommended)");
// Pets and Florists did not read at the look check and keep theirs: "Pets keeps the fish for now (Recommended)", "Fall back to the heart
// (Recommended)".
const PICKED: Record<string, string> = {
  antiques: 'archive-outline', thrift: 'repeat-outline', art: 'shapes-outline', pubs: 'pint-outline', photo: 'film-outline',
  stationery: 'attach-outline', chemists: 'bandage-outline', department: 'bag-handle-outline', home: 'file-tray-full-outline',
  bakeries: 'own:bakeries', delis: 'egg-outline', pets: 'fish-outline', florists: 'heart-outline', garden: 'own:plant',
};
// Glyphs judged alike at 13 px, or read as something else (the ux-reviewer's 2 and 3): none may be an everyday glyph, unless the
// owner kept it having seen it beside its worst case (the look pause's sheet).
const LOOK_ALIKE: [string, string][] = [
  ['key', 'build'], ['albums', 'images'], ['pricetag', 'ticket'], ['fish', 'paw'], ['bag-handle', 'bag'], ['pizza', 'fast-food'],
  ['repeat', 'sync-circle'], ['shapes', 'triangle'], ['pint', 'beer'], ['film', 'videocam'], ['attach', 'link'], ['archive', 'cube'],
  ['file-tray-full', 'archive'], ['bandage', 'medkit'],
];
const READS_AS: Record<string, string> = { bed: 'a hotel', cut: 'a hairdresser', heart: 'a like', egg: 'nothing at 13 px', flask: 'a laboratory', 'color-fill': 'a paint shop' };
// The scissors and the pizza left with G41's own drawings (everyday-own-signs OS4); the fish and the heart stay by the owner's fallbacks.
const KEPT_BY_OWNER: Record<string, string> = {
  fish: 'Pets keeps the fish for now (Recommended)', heart: 'Fall back to the heart (Recommended)',
  'file-tray-full': 'Drawer (Recommended)', egg: 'Pizza, egg, bag-handle (Recommended)', 'bag-handle': 'Pizza, egg, bag-handle (Recommended)',
};

test('everyday-places audit 5: no everyday glyph is one a map screen\'s button wears, and none is half of a look-alike pair but by the owner\'s pick', async () => {
  const { EVERYDAY_KINDS } = await kinds();
  const base = (s: string) => s.replace(/-(outline|sharp)$/, '');
  for (const [id, icon] of Object.entries(PICKED)) assert.equal(EVERYDAY_KINDS.find((k) => k.id === id)?.icon, icon, `${id} wears the owner's pick`);
  // The buttons of the screens the signs are drawn on, read from their code: the capture kinds, the walk's actions, the moment
  // viewer's Responses, the map controls.
  const screens = ['components/icons.tsx', 'components/WalkActions.tsx', 'components/LayersControl.tsx', 'components/atlas/FreeLookControls.tsx',
    'components/atlas/YouAndAreaButton.tsx', 'components/walk/ReadyBar.tsx', 'app/walk.tsx', 'app/(tabs)/explore.tsx'];
  const actions = new Set(['chatbubbles', 'camera', 'videocam', 'mic', 'create', 'pencil', 'document', 'document-text', 'locate', 'layers', 'compass', 'move', 'scan']);
  for (const f of screens) for (const m of read(f).matchAll(/(?:name|icon)=["']([a-z-]+)["']|:\s*'([a-z-]+)'/g)) {
    const n = m[1] ?? m[2];
    if (IONS[n] != null) actions.add(base(n));
  }
  const mine = EVERYDAY_KINDS.map((k) => base(k.icon));
  for (const k of EVERYDAY_KINDS) assert.ok(!actions.has(base(k.icon)), `${k.label}'s ${k.icon} is a button's glyph on the map screens`);
  // No pair is two everyday glyphs; a flagged glyph (the first of a pair the review named, or one that reads as something else)
  // stays only where the owner kept it, seeing its worst case beside it. The picks' own worst cases (repeat beside Carousels'
  // sync-circle and the rest) were on the sheet the owner chose from.
  for (const [a, b] of LOOK_ALIKE) assert.ok(!(mine.includes(a) && mine.includes(b)) || !!KEPT_BY_OWNER[a], `${a} and ${b} are both everyday glyphs`);
  for (const g of ['key', 'albums', 'pricetag', 'fish', 'bag-handle', 'pizza']) assert.ok(!mine.includes(g) || KEPT_BY_OWNER[g], `${g} was flagged and no pick keeps it`);
  for (const [g, as] of Object.entries(READS_AS)) assert.ok(!mine.includes(g) || KEPT_BY_OWNER[g], `${g} reads as ${as}`);
});

// fix kind-names (the owner, 2026-12-15: "I don't think anyone thinks in that term"): "Chemists" is a British word, and the kind holds
// pharmacies too; the owner's name, "Pharmacies and drugstores (Recommended)". The id stays: it is a stored pick.
test('fix kind-names: the chemists kind is called Pharmacies and drugstores, its id and its places kept', async () => {
  const { EVERYDAY_KINDS, everydayKindOf, parsePicked, everydayLine } = await kinds();
  const k = EVERYDAY_KINDS.find((x) => x.id === 'chemists');
  assert.equal(k?.label, 'Pharmacies and drugstores');
  assert.equal(everydayKindOf('shop', 'chemist'), 'chemists');
  assert.equal(everydayKindOf('pharmacy', 'pharmacy'), 'chemists');
  assert.deepEqual(parsePicked('["chemists"]'), ['chemists'], 'a pick stored before the rename still reads');
  assert.equal(everydayLine(['chemists'], false), 'Pharmacies and drugstores.');
});

// The sweep the owner asked for (2026-12-15, the words pause): the other one-country words. "Newsstands and kiosks (Recommended)",
// "Plants and gardening (Recommended)", "Jewelry and watches" (the owner's own pick, the US spelling); Wine shops kept. Ids kept.
test('fix kind-names: Newsagents, Garden centres and Jewellery are renamed by the owner\'s picks, their ids and places kept', async () => {
  const { EVERYDAY_KINDS, everydayKindOf, parsePicked } = await kinds();
  const label = (id: string) => EVERYDAY_KINDS.find((x) => x.id === id)?.label;
  assert.equal(label('newsagents'), 'Newsstands and kiosks');
  assert.equal(label('garden'), 'Plants and gardening');
  assert.equal(label('jewellery'), 'Jewelry and watches');
  assert.equal(label('wine'), 'Wine shops');
  assert.equal(everydayKindOf('shop', 'kiosk'), 'newsagents');
  assert.equal(everydayKindOf('shop', 'garden_centre'), 'garden');
  assert.equal(everydayKindOf('shop', 'watches'), 'jewellery');
  assert.deepEqual(parsePicked('["jewellery","garden","newsagents"]'), ['jewellery', 'garden', 'newsagents'], 'picks stored before the rename still read');
  for (const old of ['Chemists', 'Newsagents', 'Garden centres', 'Jewellery']) assert.ok(!EVERYDAY_KINDS.some((k) => k.label === old), `no row reads ${old}`);
});
