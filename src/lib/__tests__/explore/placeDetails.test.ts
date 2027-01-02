/// <reference types="node" />
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import type { Find, ChecklistItem } from '../../explore/explore';
import type { Kind, Place } from '../../discovery/types';
import type { PresenceClass } from '../../presence/presence';
import type { LngLat } from '../../types';

// Place details and a cleaner places pack (specs/place-details, decision 0314), the app's side: PD1-PD9, PD14, PD20, PD22.
// PD10-PD13, PD15-PD19 and PD21 are chronicles-data's, in its test/placeDetails.test.ts.

const ROOT = join(__dirname, '../../../..');
const src = (p: string) => readFileSync(join(ROOT, p), 'utf8');
const O: LngLat = [-71.4, 41.812];
const dLat = 1 / 111320;
const dLon = 1 / (111320 * Math.cos((O[1] * Math.PI) / 180));
const m = (x: number, y: number): LngLat => [O[0] + x * dLon, O[1] + y * dLat];

interface Card {
  makerLine: (o: { name: string; named: boolean; found: boolean; maker?: string | null; made?: string | null }) => string | null;
  cardCapture: (o: { name: string | null; found: boolean; riding?: boolean; reach?: string }) => { row: boolean; line: string | null };
}
const card = async () => (await import('../../explore/placeCard')) as unknown as Card;
interface Explore {
  withFinds: (items: ChecklistItem[], finds: Find[], box: [number, number, number, number]) => ChecklistItem[];
  passable: (items: ChecklistItem[], endedAt: number | null) => ChecklistItem[];
}
const explore = async () => (await import('../../explore/explore')) as unknown as Explore;

const item = (name: string, at: LngLat = O, more: Partial<ChecklistItem> & { gone_at?: number } = {}): ChecklistItem => ({
  key: `k:${name}`, area_key: 'A', name, category: 'art', kind: 'statues', at, generic: false, ...more,
});
const find = (name: string, at: LngLat = O, more: Partial<Find> = {}): Find => ({ ...item(name, at), walk_id: 'w1', capture_id: `c:${name}`, found_at: 1, ...more });
const place = (name: string, at: LngLat = O, kind: Kind = 'statues', classes: PresenceClass[] = ['statue'] as unknown as PresenceClass[]): Place => ({
  key: `p:${name}`, name, category: 'art', at, generic: false, build: 'v', kind, classes, markable: true,
});

test('PD1: a named place with a maker says By and the year, or By alone', { todo: 'test first' }, async () => {
  const { makerLine } = await card();
  assert.equal(makerLine({ name: 'Phoenix Rising', named: true, found: false, maker: 'Frank Boyden', made: '2002' }), 'By Frank Boyden, 2002');
  assert.equal(makerLine({ name: 'Sunlit Straw', named: true, found: false, maker: 'Harry Bertoia' }), 'By Harry Bertoia');
});

test('PD2: no maker, no line, whatever else is known; a year alone says nothing', { todo: 'test first' }, async () => {
  const { makerLine } = await card();
  for (const maker of [undefined, null, '', '  ']) assert.equal(makerLine({ name: 'X', named: true, found: false, maker, made: '1913' }), null);
});

test('PD3: a "?" has no line, whatever the place holds', { todo: 'test first' }, async () => {
  const { makerLine } = await card();
  assert.equal(makerLine({ name: 'Phoenix Rising', named: false, found: false, maker: 'Frank Boyden', made: '2002' }), null);
});

test('PD4: a found place keeps the line', { todo: 'test first' }, async () => {
  const { makerLine } = await card();
  assert.equal(makerLine({ name: 'Phoenix Rising', named: true, found: true, maker: 'Frank Boyden', made: '2002' }), 'By Frank Boyden, 2002');
});

test('PD7: no card\'s line names the buttons; the "?" still says how to learn what it is', { todo: 'test first' }, async () => {
  const { cardCapture } = await card();
  assert.deepEqual(cardCapture({ name: 'Old Bridge', found: false }), { row: true, line: null });
  assert.deepEqual(cardCapture({ name: null, found: false }), { row: true, line: 'Walk within 60 m to see what it is.' });
  assert.deepEqual(cardCapture({ name: 'Old Bridge', found: true }), { row: true, line: null });
  const row = src('src/components/walk/PlaceCaptureRow.tsx');
  assert.ok(!/<Text\b/.test(row), 'the row draws no word');
  for (const spoken of ['Camera: a photo or video of', 'Voice: a voice memo about', 'Note: a note about']) assert.ok(row.includes(spoken), `${spoken} is still spoken`);
});

test('PD8: a maker already whole in the name is not said twice, whatever the case or accents', { todo: 'test first' }, async () => {
  const { makerLine } = await card();
  const line = (name: string, maker: string) => makerLine({ name, named: true, found: false, maker, made: '1980' });
  assert.equal(line('La Grande Vitesse by Alexander Calder', 'Alexander Calder'), null);
  assert.equal(line('FERNANDO BOTERO: Hand', 'Fernando Botero'), null);
  assert.equal(line('Joan Miro Woman', 'Joan Miró'), null);
  assert.equal(line('Calder Plaza', 'Alexander Calder'), 'By Alexander Calder, 1980', 'a surname alone is not the whole name');
  assert.equal(line('Annex', 'Ann'), 'By Ann, 1980', 'a part of a word is not the name');
});

test('PD9: of the screens and components, only the walk reads a maker, and no core sorts or filters by one', { todo: 'test first' }, () => {
  const reads: string[] = [];
  const walk = (d: string) => {
    for (const e of readdirSync(join(ROOT, d), { withFileTypes: true })) {
      if (e.isDirectory()) { if (e.name !== '__tests__') walk(join(d, e.name)); } else if (/\.tsx?$/.test(e.name) && /\bmakerLine\b|\.maker\b/.test(src(join(d, e.name)))) reads.push(join(d, e.name));
    }
  };
  walk('src');
  assert.deepEqual(reads.filter((f) => f.startsWith('src/app') || f.startsWith('src/components')), ['src/app/walk.tsx']);
  assert.ok(!reads.some((f) => /sort|filter|search|landing|route/i.test(f)), reads.join(', '));
});

test('PD14: a pack with the two fields reads as before, with its maker beside; a malformed one is none', { todo: 'test first' }, async () => {
  const { placesFromArchive } = await import('../../discovery/archivePois');
  const feature = (props: Record<string, unknown>) => ({ type: 'Feature', geometry: { type: 'Point', coordinates: O }, properties: { name: 'Phoenix Rising', class: 'statue', src: 'osm', id: 'p_1', ...props } });
  const read = (props: Record<string, unknown>) => placesFromArchive([feature(props)] as never, 'v')[0] as unknown as Place & { maker?: string; made?: string };
  const bare = read({});
  const { maker, made, ...rest } = read({ by: 'Frank Boyden', year: '2002' });
  assert.deepEqual(rest, bare);
  assert.deepEqual([maker, made], ['Frank Boyden', '2002']);
  for (const bad of [{ by: 7 }, { by: ' ' }, { by: null, year: '2002' }]) assert.deepEqual(read(bad), bare, JSON.stringify(bad));
  assert.equal(read({ by: 'Frank Boyden', year: 'c. 2002' }).made, undefined, 'a year that is not four digits is none');
});

test('PD14: a place\'s maker reaches its checklist row, and the row SQLite keeps', { todo: 'test first' }, async () => {
  const { buildChecklists } = await import('../../explore/explore');
  const { itemFromRow, itemToRow } = await import('../../db/exploreRow');
  const made = buildChecklists({ places: [{ ...place('Phoenix Rising'), maker: 'Frank Boyden', made: '2002' } as Place, place('Plain', m(200, 0))], candidates: [], centre: O, build: 'b', now: 1 }).items as (ChecklistItem & { maker?: string })[];
  assert.equal(made.find((i) => i.name === 'Phoenix Rising')?.maker, 'Frank Boyden');
  assert.ok(!('maker' in made.find((i) => i.name === 'Plain')!), 'none is absent, not empty');
  for (const i of made) assert.deepEqual(itemFromRow(itemToRow(i)), i);
});

test('PD20: a found place the list no longer holds is still there, under its name; one never found is not', { todo: 'test first' }, async () => {
  const { withFinds } = await explore();
  const box: [number, number, number, number] = [...m(-1000, -1000), ...m(1000, 1000)] as never;
  const got = withFinds([item('Kept')], [find('Kept'), find('F-86 Sabre', m(50, 0), { kind: 'old_machines', category: 'history' }), find('Far', m(5000, 0))], box);
  assert.deepEqual(got.map((i) => i.name), ['Kept', 'F-86 Sabre'], 'once each, and only around here');
  assert.deepEqual(got[1], item('F-86 Sabre', m(50, 0), { kind: 'old_machines', category: 'history' }), 'a list row, nothing of the find');
  assert.match(src('src/lib/explore/useExplore.ts'), /withFinds\(/, 'the walk\'s marks are read through it');
});

test('PD20: a statue found under one of two joined names stays found under the other; nothing else matches loosely', { todo: 'test first' }, async () => {
  const { keepFindKeys } = await import('../../discovery/archiveMerge');
  const keys = (ps: Place[], fs: Find[]) => keepFindKeys(ps, fs).map((p) => p.key);
  assert.deepEqual(keys([place('Abraham Lincoln')], [find('Statue of Abraham Lincoln', m(20, 0))]), ['k:Statue of Abraham Lincoln']);
  assert.deepEqual(keys([place('The Kiss Mural', O, 'murals', ['mural'] as never)], [find('The Kiss', m(20, 0), { kind: 'murals' })]), ['k:The Kiss']);
  assert.deepEqual(keys([place('Abraham Lincoln')], [find('Statue of Abraham Lincoln', m(80, 0))]), ['p:Abraham Lincoln'], 'past 50 m');
  assert.deepEqual(keys([place('Lincoln', O, 'taverns', ['tavern'] as never)], [find('Lincoln Statue', m(5, 0))]), ['p:Lincoln'], 'a tavern is not a statue');
  assert.deepEqual(keys([place('Lincoln')], [find('Lincoln Statue', m(5, 0), { kind: 'taverns', category: 'history' })]), ['p:Lincoln'], 'nor is a find of one');
  assert.deepEqual(keys([place('Mural', O, 'murals', ['mural'] as never)], [find('Statue', m(5, 0))]), ['p:Mural'], 'a name of only those words matches nothing');
  assert.deepEqual(keys([place('Lincoln'), place('Lincoln Statue', m(5, 0))], [find('Lincoln Statue', m(5, 0))]), ['p:Lincoln', 'k:Lincoln Statue'], 'the exact name wins, and one find is one place');
});

test('PD22: a walk finished before a place left the pack still passes it; a later walk does not', { todo: 'test first' }, async () => {
  const { passable } = await explore();
  const items = [item('Here'), item('F-86 Sabre', m(50, 0), { kind: 'old_machines', gone_at: 1000 })];
  assert.deepEqual(passable(items, 900).map((i) => i.name), ['Here', 'F-86 Sabre']);
  assert.deepEqual(passable(items, 1100).map((i) => i.name), ['Here']);
  assert.deepEqual(passable(items, null).map((i) => i.name), ['Here'], 'a walk still open has only what is there');
  assert.match(src('src/lib/summary.ts'), /passable\(/, 'the replay reads through it');
});

test('PD22: a place that only changed its name, its spot or its pin is not passed twice', { todo: 'test first' }, async () => {
  const { passable } = await explore();
  const names = (items: ChecklistItem[]) => passable(items, 1).map((i) => i.name);
  assert.deepEqual(names([item('Old Mill', m(12, 0), { key: 'new', kind: 'mills' }), item('Old Mill', O, { key: 'old', kind: 'mills', gone_at: 9 })]), ['Old Mill']);
  assert.deepEqual(names([item('Abraham Lincoln'), item('Statue of Abraham Lincoln', m(10, 0), { gone_at: 9 })]), ['Abraham Lincoln']);
  assert.deepEqual(names([item('Old Mill', O, { key: 'a', kind: 'mills', gone_at: 9 }), item('Old Mill', m(12, 0), { key: 'b', kind: 'mills', gone_at: 12 })]), ['Old Mill'], 'nor twice from two lists');
});
