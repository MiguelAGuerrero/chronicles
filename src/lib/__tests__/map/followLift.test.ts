/// <reference types="node" />
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';

// The walk's map keeps you above its raised drawer (specs/walk-map-above-drawer, DR1-DR4, G9). The lift and the lifted centre
// are core; the maps can't render under `npm test`, so their wiring is read from their source, as followNorth.test.ts does, and
// the `drawerfollow` journey holds the behaviour on the web build.

type Mod = typeof import('../../followLift');
const load = (): Promise<Mod> => import('../../followLift');

const ROOT = join(__dirname, '../../..');
const src = (rel: string) => readFileSync(join(ROOT, rel), 'utf8');
const WEB = 'components/map/WalkMap.web.tsx';
const NATIVE = 'components/map/WalkMap.native.tsx';

// An independent Web Mercator at maplibre's 512 px tiles: where a point is drawn, in screen pixels from the middle, for a camera
// centred on `c` at `zoom` and `bearing` (degrees clockwise; the screen's up faces the bearing).
function world([lng, lat]: [number, number], zoom: number): [number, number] {
  const W = 512 * 2 ** zoom;
  const phi = (lat * Math.PI) / 180;
  return [((lng + 180) / 360) * W, (0.5 - Math.log(Math.tan(Math.PI / 4 + phi / 2)) / (2 * Math.PI)) * W];
}
function onScreen(p: [number, number], c: [number, number], zoom: number, bearing: number): [number, number] {
  const [px, py] = world(p, zoom);
  const [cx, cy] = world(c, zoom);
  const e = px - cx;
  const s = py - cy;
  const b = (bearing * Math.PI) / 180;
  return [e * Math.cos(b) + s * Math.sin(b), -e * Math.sin(b) + s * Math.cos(b)];
}

const DRAWER = { restH: 69, fullH: 506 };

test('DR1: fully raised, the lift is half the drawer\'s height, so the walker is in the middle of the map above it', { todo: 'test first' }, async () => {
  const { followLift } = await load();
  assert.equal(followLift({ drawerH: 506, ...DRAWER }), 253);
  // On an 844 px canvas the walker is then drawn at 422 - 253 = 169, the middle of the 338 px above the drawer.
  assert.equal(844 / 2 - followLift({ drawerH: 506, ...DRAWER }), (844 - 506) / 2);
});

test('DR1: lowered, the lift is 0 and the camera\'s centre is the walker\'s own point', { todo: 'test first' }, async () => {
  const { followLift, liftedCenter } = await load();
  assert.equal(followLift({ drawerH: 69, ...DRAWER }), 0);
  const at: [number, number] = [-71.4, 41.82];
  assert.deepEqual(liftedCenter(at, 0, 16, 37), at);
});

test('DR1: the lifted centre draws the walker the lift\'s pixels above the middle, at any bearing', { todo: 'test first' }, async () => {
  const { liftedCenter } = await load();
  for (const at of [[-71.4, 41.82], [10.5, -33.9]] as [number, number][]) {
    for (const bearing of [0, 90, 200]) {
      for (const zoom of [14, 16.4]) {
        const c = liftedCenter(at, 120, zoom, bearing);
        const [x, y] = onScreen(at, c, zoom, bearing);
        assert.ok(Math.abs(x) < 0.01 && Math.abs(y + 120) < 0.01, `${at} bearing ${bearing} zoom ${zoom}: drawn at ${x}, ${y}`);
      }
    }
  }
});

test('DR2: the lift moves in proportion with the drawer\'s height, from 0 at rest to half the raised height, never past either', { todo: 'test first' }, async () => {
  const { followLift } = await load();
  const mid = followLift({ drawerH: (69 + 506) / 2, ...DRAWER });
  assert.ok(Math.abs(mid - 253 / 2) <= 0.5, `mid-travel ${mid}`);
  let last = -1;
  for (let h = 69; h <= 506; h += 23) {
    const l = followLift({ drawerH: h, ...DRAWER });
    assert.ok(l >= last, `monotone at ${h}`);
    last = l;
  }
  assert.equal(followLift({ drawerH: 20, ...DRAWER }), 0);
  assert.equal(followLift({ drawerH: 700, ...DRAWER }), 253);
  // A drawer with no travel (a screen too short to raise it) lifts nothing.
  assert.equal(followLift({ drawerH: 69, restH: 69, fullH: 69 }), 0);
});

test('DR3: no follow jump of either map passes a padding, and the web map never sets one', { todo: 'test first' }, () => {
  const web = src(WEB);
  const native = src(NATIVE);
  assert.ok(!/setPadding\s*\(/.test(web) && !/setPadding\s*\(/.test(native), 'no map sets a padding it would keep');
  // Both follows go to the lifted centre, a centre only.
  assert.ok((web.match(/liftedCenter\(/g) ?? []).length >= 2, 'the web follow (the glide frame and the recenter) jumps to the lifted centre');
  assert.ok(/liftedCenter\(/.test(native), 'the native follow jumps to the lifted centre');
  for (const m of web.matchAll(/jumpTo\(([^;]*liftedCenter[^;]*)\)/g)) assert.ok(!/padding/.test(m[1]), `a follow jump with a padding: ${m[1]}`);
  assert.ok(/liftFollow\s*\(/.test(web) && /liftFollow\s*\(/.test(native), 'both maps take the lift through their handle');
  assert.ok(/onHeight=\{[^}]*liftFollow\(followLift\(/.test(src('app/walk.tsx')), 'the walk\'s drawer tells the map its lift');
});

test('DR4: the ring\'s fit padding has its middle where the lift keeps the walker', { todo: 'test first' }, async () => {
  const { aboveDrawer, followLift } = await load();
  const pad = aboveDrawer({ top: 24, drawerH: 506, side: 24 });
  const H = 844;
  const middle = (pad.top + (H - pad.bottom)) / 2;
  assert.equal(middle, H / 2 - followLift({ drawerH: 506, ...DRAWER }));
  assert.deepEqual([pad.left, pad.right], [24, 24]);
  // The box's lowest edge stays above the drawer's top, by the top's own padding.
  assert.equal(H - pad.bottom, H - 506 - 24);
});

test('DR4: the follow waits while the ring\'s fit has not landed, and follows once it has', { todo: 'test first' }, async () => {
  const { ringHolds } = await load();
  assert.equal(ringHolds({ ringKey: 0, landedKey: 0 }), false, 'no ring: nothing holds the follow');
  assert.equal(ringHolds({ ringKey: 100800, landedKey: 0 }), true, 'the ring\'s fit is on its way');
  assert.equal(ringHolds({ ringKey: 100800, landedKey: 100800 }), false, 'landed: the follow takes over');
  assert.equal(ringHolds({ ringKey: 101200, landedKey: 100800 }), true, 'a new range fits again first');
  assert.ok(/ringHolds\(/.test(src('app/walk.tsx')) && !/!ring && !isDrawing/.test(src('app/walk.tsx')), 'the walk follows with the ring, held only while its fit lands');
});
