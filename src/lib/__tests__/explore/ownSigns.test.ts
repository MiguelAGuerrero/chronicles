// Everyday places: own signs where Ionicons has no fair glyph (specs/everyday-own-signs OS1-OS7, G41; decision 0306). Ionicons stays
// the set: the owner's "We fill in the gaps, not that we are trying to replace the icon set we're using".

import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';

const SRC = join(__dirname, '..', '..', '..');
const read = (rel: string) => readFileSync(join(SRC, rel), 'utf8');
const files = (dir: string): string[] =>
  readdirSync(join(SRC, dir)).flatMap((f) => (statSync(join(SRC, dir, f)).isDirectory() ? (f === '__tests__' ? [] : files(join(dir, f))) : /\.tsx?$/.test(f) ? [join(dir, f)] : []));
const IONS: Record<string, number> = JSON.parse(readFileSync(join(SRC, '..', 'node_modules', '@expo', 'vector-icons', 'build', 'vendor', 'react-native-vector-icons', 'glyphmaps', 'Ionicons.json'), 'utf8'));
const kinds = () => import('../../presence/everydayKinds');
const glyphs = () => import('../../explore/ownGlyphs');
const TODO = { todo: 'test first' };

const OWN: Record<string, string> = { pets: 'own:pets', florists: 'own:florists', garden: 'own:garden', bakeries: 'own:bakeries' };
// Every other kind's glyph as it stood at the base (e4d057e22): the rule keeps them (OS2).
const KEPT: Record<string, string> = {
  cafes: 'cafe-outline', ice_cream: 'ice-cream-outline', restaurants: 'restaurant-outline', pubs: 'pint-outline', wine: 'wine-outline',
  quick_food: 'fast-food-outline', delis: 'egg-outline', groceries: 'bag-outline', antiques: 'archive-outline', books: 'book-outline',
  thrift: 'repeat-outline', music: 'disc-outline', clothes: 'shirt-outline', gifts: 'gift-outline', art: 'shapes-outline',
  opticians: 'glasses-outline', bicycles: 'bicycle-outline', jewellery: 'diamond-outline', toys: 'game-controller-outline',
  stationery: 'attach-outline', sports: 'football-outline', photo: 'film-outline', hardware: 'build-outline',
  home: 'file-tray-full-outline', phones: 'phone-portrait-outline', chemists: 'bandage-outline', newsagents: 'newspaper-outline',
  department: 'bag-handle-outline',
};

test('OS1: Pets, Florists, Garden centres and Bakeries wear our own drawings', TODO, async () => {
  const { EVERYDAY_KINDS } = await kinds();
  const { ownGlyph } = await glyphs();
  for (const [id, icon] of Object.entries(OWN)) {
    const k = EVERYDAY_KINDS.find((x) => x.id === id);
    assert.equal(k?.icon, icon, `${id} wears ${icon}`);
    const g = ownGlyph(icon);
    assert.ok(g && g.stroke.length > 0, `${icon} is drawn`);
  }
  assert.equal(ownGlyph('cafe-outline'), null, 'an Ionicons name is no own drawing');
  assert.equal(ownGlyph('own:nothing'), null, 'an unknown own name draws nothing');
});

test('OS2: an own drawing only where Ionicons has none: the four, each with why; every other kind\'s glyph as it was', TODO, async () => {
  const { EVERYDAY_KINDS } = await kinds();
  const { OWN_GLYPHS, OWN_WHY } = await glyphs();
  assert.deepEqual(Object.keys(OWN_GLYPHS).sort(), ['bakeries', 'florists', 'garden', 'pets']);
  for (const name of Object.keys(OWN_GLYPHS)) assert.ok((OWN_WHY as Record<string, string>)[name]?.length > 20, `${name} says why Ionicons has none`);
  for (const k of EVERYDAY_KINDS) {
    if (OWN[k.id]) continue;
    assert.equal(k.icon, KEPT[k.id], `${k.label} keeps its Ionicons glyph`);
    assert.ok(k.icon in IONS, `${k.label}'s ${k.icon} is Ionicons'`);
  }
  assert.equal(EVERYDAY_KINDS.filter((k) => k.icon.startsWith('own:')).length, 4);
});

test('OS3: each drawing is on Ionicons\' grid and stroke, unfilled but for dots', TODO, async () => {
  const { OWN_GLYPHS, OWN_GRID, OWN_STROKE } = await glyphs();
  assert.equal(OWN_GRID, 512);
  assert.equal(OWN_STROKE, 32);
  for (const [name, g] of Object.entries(OWN_GLYPHS)) {
    for (const d of [...g.stroke, ...(g.fill ?? [])]) {
      assert.match(d, /^M[\d\s,.MLCZalcz-]+$/, `${name}: path data only`);
      for (const n of d.match(/-?\d+(\.\d+)?/g) ?? []) assert.ok(Math.abs(Number(n)) <= 512, `${name}: ${n} inside the grid`);
    }
    // A fill is a dot: a circle or ellipse drawn with arcs, its radii under 40 units (an eye, a nose).
    for (const d of g.fill ?? []) for (const m of d.matchAll(/a(\d+),(\d+)/g)) assert.ok(Number(m[1]) <= 40 && Number(m[2]) <= 40, `${name}: a fill is a small dot (${m[0]})`);
  }
});

test('OS4: no drawing is a find\'s, a button\'s or another kind\'s, and the four leave audit 5\'s exceptions', TODO, async () => {
  const { EVERYDAY_KINDS } = await kinds();
  const { OWN_GLYPHS } = await glyphs();
  const worn = EVERYDAY_KINDS.map((k) => k.icon.replace(/-(outline|sharp)$/, ''));
  for (const g of ['fish', 'heart', 'cut', 'pizza']) assert.ok(!worn.includes(g), `${g} is no longer worn`);
  // No two drawings alike, and none an Ionicons name (so no find, button or other kind wears it).
  const drawn = Object.values(OWN_GLYPHS).map((g) => JSON.stringify(g));
  assert.equal(new Set(drawn).size, drawn.length, 'no two drawings alike');
  for (const name of Object.keys(OWN_GLYPHS)) assert.ok(!(name in IONS) && !(`own:${name}` in IONS), `${name} is not an Ionicons name`);
  // Florists' bouquet has no cone (the look pause): no closed three-point path pointing down below its heads.
  for (const d of OWN_GLYPHS.florists.stroke) assert.ok(!/^M\d+,\d+ L\d+,4\d\d L\d+,\d+ Z$/.test(d), `no cone: ${d}`);
});

test('OS5: SwitchRow draws an own glyph with the drawing and an Ionicons name as before', TODO, () => {
  assert.match(read('components/SwitchRow.tsx'), /<Glyph name=\{props\.icon\}/);
  const icons = read('components/icons.tsx');
  assert.match(icons, /export function Glyph\(/);
  assert.match(icons, /ownGlyph\(/);
  assert.match(icons, /from 'react-native-svg'/);
});

test('OS6: the phone\'s sign draws Glyph, the same paths', TODO, () => {
  const native = read('components/map/WalkMap.native.tsx');
  const markers = native.slice(native.indexOf('const EverydayMarkers'), native.indexOf('const ComplexLabelMarkers'));
  assert.match(markers, /<Glyph name=\{sign\.icon\}/);
  assert.doesNotMatch(markers, /<Icon /);
});

test('OS7: nothing loads a second icon font', TODO, () => {
  for (const dir of ['lib', 'components', 'app']) for (const f of files(dir)) {
    for (const m of read(f).matchAll(/from '@expo\/vector-icons(?:\/([A-Za-z0-9]+))?'/g)) assert.ok(m[1] === 'Ionicons' || (!m[1] && /\{\s*Ionicons\s*\}/.test(read(f))), `${f} loads ${m[0]}`);
    assert.doesNotMatch(read(f), /MaterialCommunityIcons/, `${f} names Material Community Icons`);
  }
  const web = read('components/map/WalkMap.web.tsx');
  const sign = web.slice(web.indexOf('async function signImages'));
  assert.match(sign, /ownGlyph\(/, 'the web sign draws an own icon from its paths');
  assert.match(sign, /new Path2D\(/);
});
