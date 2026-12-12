/// <reference types="node" />
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { test } from 'node:test';
import { assignAreas } from '../../areas/assign';
import { outlineTileFrom } from '../../areas/divisionTiles';
import {
  COMMUNITY, hoodAllowed, inOutline, outlineSet, outlineTileKey, outlineTileOf, townAt, withCommunities, withOutlines,
  type OutlineTile,
} from '../../areas/outlines';
import { AREA_REACH_M, AREA_RULES } from '../../areas/rules';
import type { BoundarySource, PlaceCandidate } from '../../areas/types';
import type { TileFeature } from '../../areas/tilePlaces';
import { distanceM, stepToward } from '../../geo';
import type { LngLat, TracePoint } from '../../types';

// Fix community-in-township: a walk in Lake Hiawatha, NJ, was placed and titled "Parsippany-Troy Hills".
// Lake Hiawatha is a community (a census-designated place, mapped as a village) with no border of its own,
// inside the township's border, so the township's border decided every piece and the village's label never counted.
// The real case runs against Overture's own divisions tile (release 2026-11-18.0, cut by scripts/fixture-outlines.mjs);
// the rules run against small squares.

const require = createRequire(import.meta.url);
const fixture = require('./communityOutlines.json') as {
  release: string;
  tiles: { x: number; y: number; division_area: TileFeature[]; division: TileFeature[] }[];
};
const realTiles = (): OutlineTile[] =>
  fixture.tiles.map((t) => outlineTileFrom(t.x, t.y, fixture.release, 1, { division_area: t.division_area, division: t.division }));

// Overture's points (the map's labels sit within metres of them).
const LAKE_HIAWATHA: LngLat = [-74.382162, 40.880717];
const PARSIPPANY_TROY_HILLS: LngLat = [-74.415786, 40.864653];
const TROY_HILLS: LngLat = [-74.392097, 40.852871];
const LAKE_PARSIPPANY: LngLat = [-74.428768, 40.850096];
// North Beverwyck Road through Lake Hiawatha, south to north.
const BEVERWYCK: LngLat[] = [[-74.3827, 40.8775], [-74.3822, 40.8805], [-74.3815, 40.8840]];

const town = (name: string, at: LngLat, kind = 'town'): PlaceCandidate => ({ level: 'town', name, at, reachM: AREA_REACH_M.town, kind });
const hamlet = (name: string, at: LngLat): PlaceCandidate => ({ level: 'neighborhood', name, at, reachM: AREA_REACH_M.neighborhood, kind: 'hamlet' });

/** The map's labels around Lake Hiawatha: the village, the township, and the township's hamlets. */
const labels = (): PlaceCandidate[] => [
  town('Lake Hiawatha', LAKE_HIAWATHA, 'village'),
  town('Parsippany-Troy Hills', PARSIPPANY_TROY_HILLS),
  hamlet('Troy Hills', TROY_HILLS),
  hamlet('Lake Parsippany', LAKE_PARSIPPANY),
];

function walk(path: LngLat[]): TracePoint[] {
  const pts: TracePoint[] = [{ walk_id: 'w', t: 0, lon: path[0][0], lat: path[0][1], accuracy_m: 8, speed: 1.4, course: null }];
  let pos = path[0];
  let t = 0;
  for (const target of path.slice(1)) {
    while (distanceM(pos, target) > 0.1) {
      pos = stepToward(pos, target, 7);
      t += 5000;
      pts.push({ walk_id: 'w', t, lon: pos[0], lat: pos[1], accuracy_m: 8, speed: 1.4, course: null });
    }
  }
  return pts;
}

const nj: BoundarySource = {
  id: 'test-boundaries',
  containing: () => ({ country: { name: 'United States', code: 'US', at: [-98, 39] }, state: { name: 'New Jersey', code: 'US-NJ', at: [-74.5, 40.2] } }),
};

test('fix community-in-township 1: a walk along North Beverwyck Road is titled Lake Hiawatha, filed under Parsippany-Troy Hills', () => {
  const set = outlineSet(realTiles());
  const ptH = set.towns.find((t) => t.name === 'Parsippany-Troy Hills')!;
  assert.ok(ptH, 'the township has a border');
  assert.equal(set.towns.some((t) => t.name === 'Lake Hiawatha'), false, 'Lake Hiawatha has none of its own');
  for (const p of [...BEVERWYCK, LAKE_HIAWATHA]) assert.ok(inOutline(p, ptH), 'the walk is inside the township');

  // Before: the township's border decided every piece, and the title was the township's.
  const before = assignAreas('w', walk(BEVERWYCK), [], labels(), nj, null, [], [], null);
  assert.equal(before.title, 'Lake Hiawatha', 'by points alone, the village was the town');
  const r = assignAreas('w', walk(BEVERWYCK), [], labels(), nj, null, [], [], set);
  assert.equal(r.title, 'Lake Hiawatha');
  const areas = r.rows.map((x) => r.areas.get(x.area_key)!);
  const lh = areas.find((a) => a.name === 'Lake Hiawatha')!;
  const twp = areas.find((a) => a.level === 'town')!;
  assert.equal(twp.name, 'Parsippany-Troy Hills', 'the town is the township');
  assert.equal(lh.parent_key, twp.key, 'Lake Hiawatha is filed under the township');
  assert.equal(areas.filter((a) => a.level === 'town').length, 1, 'Lake Hiawatha is no town of its own');
  assert.notEqual(lh.level, 'town');
});

test('fix community-in-township 2: a settlement label with no border inside another town\'s border is a community of that town, not a town', () => {
  const set = outlineSet(realTiles());
  const cands = withCommunities(withOutlines(labels(), set), set);
  const lh = cands.filter((c) => c.name === 'Lake Hiawatha');
  assert.equal(lh.length, 1);
  assert.equal(lh[0].kind, COMMUNITY);
  assert.equal(lh[0].level, 'neighborhood');
  assert.equal(lh[0].reachM, AREA_REACH_M.neighborhood);
  assert.deepEqual(lh[0].at, LAKE_HIAWATHA, 'at its own label');
  // The township, joined to its border, stays the town; hamlets stay as they were.
  assert.equal(cands.find((c) => c.name === 'Parsippany-Troy Hills')?.level, 'town');
  assert.equal(cands.find((c) => c.name === 'Troy Hills')?.kind, 'hamlet');
  // The town a point is in is still the township, by its border.
  const pick = townAt(LAKE_HIAWATHA, cands, set);
  assert.equal(pick?.c.name, 'Parsippany-Troy Hills');
  assert.equal(pick?.by, 'outline');
});

// ---- small squares, for the rules

const O: LngLat = [-75.0, 40.6];
const dLat = 100 / 111320;
const dLon = 100 / (111320 * Math.cos((O[1] * Math.PI) / 180));
/** x, y in units of 100 m east and north of O. */
const at = (x: number, y: number): LngLat => [O[0] + x * dLon, O[1] + y * dLat];
const square = (x0: number, y0: number, x1: number, y1: number): LngLat[][][] => [[[at(x0, y0), at(x1, y0), at(x1, y1), at(x0, y1), at(x0, y0)]]];
function squaresTile(towns: { id: string; name: string; polygons: LngLat[][][] }[]): OutlineTile {
  const [x, y] = outlineTileOf(O);
  return { key: outlineTileKey(x, y), z: 12, x, y, release: 'test', read_at: 1, pieces: towns, points: [] };
}

test('fix community-in-township 3: a village with its own border, or outside every border, or in a tile not read, stays a town', () => {
  const set = outlineSet([squaresTile([
    { id: 't', name: 'Township', polygons: square(-20, -20, 0, 20) },
    { id: 'v', name: 'Borough', polygons: square(-10, -5, -5, 5) },
  ])]);
  const cands = withCommunities(withOutlines([
    town('Borough', at(-7, 0), 'village'), // its own border, inside the township's
    town('Open Country', at(5, 0), 'village'), // read, but in no border
    town('Far Away', [O[0] + 1, O[1] + 1], 'village'), // its tile not read
  ], set), set);
  const kind = (name: string) => cands.find((c) => c.name === name);
  assert.equal(kind('Borough')?.level, 'town');
  assert.ok(kind('Borough')?.outline, 'joined to its own border');
  assert.equal(kind('Open Country')?.level, 'town');
  assert.equal(kind('Far Away')?.level, 'town');
  // With no borders read at all, nothing changes.
  const plain = [town('Lake', at(-7, 0), 'village')];
  assert.equal(withCommunities(plain, null), plain);
  assert.equal(withCommunities(plain, outlineSet([])), plain);
});

test('fix community-in-township 4: a community counts only inside the border that decided the piece\'s town', () => {
  const set = outlineSet([squaresTile([
    { id: 'a', name: 'A', polygons: square(-20, -20, 0, 20) },
    { id: 'b', name: 'B', polygons: square(0, -20, 20, 20) },
  ])]);
  const cands = withCommunities(withOutlines([town('Hamlet Town', at(-3, 0), 'village')], set), set);
  const community = cands.find((c) => c.name === 'Hamlet Town')!;
  assert.equal(community.kind, COMMUNITY);
  // Within its reach, but across the border in B: never B's.
  assert.equal(hoodAllowed(community, townAt(at(2, 0), cands, set), set), false);
  assert.equal(hoodAllowed(community, townAt(at(-1, 0), cands, set), set), true);
  // Never by a town's point, never with no town.
  assert.equal(hoodAllowed(community, { c: town('P', at(0, 0)), by: 'point' }, set), false);
  assert.equal(hoodAllowed(community, null, set), false);
  // In a walk across the border: Hamlet Town in A, and B's metres under no community.
  const r = assignAreas('w', walk([at(-2, 0), at(3, 0)]), [], [town('Hamlet Town', at(-3, 0), 'village')], nj, null, [], [], set);
  const rows = r.rows.map((x) => ({ a: r.areas.get(x.area_key)!, m: x.metres }));
  const hood = rows.find((x) => x.a.name === 'Hamlet Town')!;
  assert.equal(hood.a.parent_key, rows.find((x) => x.a.name === 'A')!.a.key);
  assert.ok(Math.abs(hood.m - 200) <= 50, `about 200 m in Hamlet Town, got ${hood.m}`);
  assert.equal(r.title, 'Hamlet Town');
});

test('fix community-in-township 5: AREA_RULES is 6, so every walk is placed again', () => {
  assert.equal(AREA_RULES, '6');
});
