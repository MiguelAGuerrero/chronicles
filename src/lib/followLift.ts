// @layer core
/**
 * The walk's map keeps you above its raised drawer (specs/walk-map-above-drawer, DR1-DR4, G9). The follow camera keeps the
 * walker `lift` pixels above the screen's middle: none with the drawer at rest, half the raised drawer's height once it is up,
 * so the walker is in the middle of the map left above it. The map keeps no padding (maplibre-gl counts a kept padding again in
 * every later fit: fix 2), so the follow's centre is offset instead.
 */
import type { LngLat } from './types';

/** The lift for the drawer's height now: 0 at rest, `fullH / 2` fully raised, in proportion between, never past either (DR1, DR2). */
export function followLift(p: { drawerH: number; restH: number; fullH: number }): number {
  if (!(p.fullH > p.restH)) return 0;
  const t = Math.min(1, Math.max(0, (p.drawerH - p.restH) / (p.fullH - p.restH)));
  return t * (p.fullH / 2);
}

/** maplibre's tiles, at both renderers: the world is 512 px across at zoom 0. */
const TILE = 512;

/**
 * The camera's centre that draws `at` `liftPx` above the screen's middle, at `zoom` and `bearing` (degrees clockwise, the screen's
 * up facing it), flat: Web Mercator, the centre moved along the screen's down. A lift of 0 is `at` itself (DR1, DR3).
 */
export function liftedCenter(at: LngLat, liftPx: number, zoom: number, bearing: number): LngLat {
  if (!liftPx) return at;
  const W = TILE * 2 ** zoom;
  const phi = (at[1] * Math.PI) / 180;
  const x = ((at[0] + 180) / 360) * W;
  const y = (0.5 - Math.log(Math.tan(Math.PI / 4 + phi / 2)) / (2 * Math.PI)) * W;
  const b = (bearing * Math.PI) / 180;
  // The screen's down, in the world's east and south.
  const cx = x - liftPx * Math.sin(b);
  const cy = y + liftPx * Math.cos(b);
  const lng = (cx / W) * 360 - 180;
  const lat = (Math.atan(Math.sinh(Math.PI * (1 - (2 * cy) / W))) * 180) / Math.PI;
  return [lng, lat];
}

/**
 * The ring's fit, in the part of the map above the raised drawer on a canvas that runs under it: `top` at both ends, so the box's
 * middle is where the lift keeps the walker and the follow takes over where the fit lands (DR4).
 */
export function aboveDrawer(p: { top: number; drawerH: number; side: number }): { top: number; bottom: number; left: number; right: number } {
  return { top: p.top, bottom: p.drawerH + p.top, left: p.side, right: p.side };
}

/** While the ring's fit has not landed, the follow waits, so no jump cuts its ease; a new range (a new key) fits again first (DR4). */
export function ringHolds(p: { ringKey: number; landedKey: number }): boolean {
  return p.ringKey !== 0 && p.ringKey !== p.landedKey;
}
