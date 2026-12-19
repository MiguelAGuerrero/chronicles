// @layer core
import { greenFromTiles, inRings, type GreenArea } from '../discovery/green';
import { isMarkable } from '../discovery/noise';
import { isKindHidden, kindChain } from '../discovery/refinements';
import type { CategoryId, Kind, Place } from '../discovery/types';
import { distanceM, projector, type Bounds } from '../geo';
import { streetKey } from '../streets';
import type { LngLat, StreetSegment } from '../types';
import { NAV, SCENIC } from './rules';
import { isSmallPlace, isSubtype } from '../discovery/subtypes';

/**
 * What a scenic route leans toward (specs/scenic-routes, SR6, SR15), from one read of the tiles
 * between the two ends: green areas, places worth seeing, and the graded storefront streets. Pure: the
 * read is the shell's (`scenicRead`), and these are only shapes and indexes over it.
 */

/** A place worth seeing, and whether it was found (only a found place is named, SR4). */
export interface Sight {
  key: string;
  at: LngLat;
  name: string;
  found: boolean;
}

/** A graded stretch of storefront street (activity density, AD12; specs/storefronts). */
export interface StorefrontLine {
  name: string;
  grade: 1 | 2 | 3;
  lines: LngLat[][];
}

export { greenFromTiles, type GreenArea };

/** A named street none of the walker's walks has been down, with its lines in the corridor (specs/new-to-you-route). */
export interface UnwalkedStreet {
  name: string;
  lines: LngLat[][];
}

/**
 * What the walker's own walks say of the corridor's streets (NU3, NU4): `none` when no street of it has been walked, `unread` when a
 * walk near the way was not read (nothing is called new), else `read`, with the named streets nobody walked and, to tell a crossing
 * from a way down, the lines of the named streets that were.
 */
export interface NewToYou {
  ground: 'none' | 'unread' | 'read';
  streets: UnwalkedStreet[];
  walked: LngLat[][];
  /** With ground `none` only: no stopped walk is held, so the walk under way is the first (its notice's words: tend navigation T90). */
  first?: true;
}

/** The read's constants (NU2-NU4): a sample is on a street within `probeM`, a run counts from `runM`; the open walk's own trace hides a street within `openTraceM`. */
export const NEW_TO_YOU = { probeM: 5, runM: 50, unreadCap: 8, readMs: 5000, openTraceM: 20 };

export interface Signals {
  green: GreenArea[];
  sights: Sight[];
  storefronts: StorefrontLine[];
  /** Absent: the switch was off (or the read failed), and nothing is offered on it. */
  newToYou?: NewToYou;
}

/**
 * NU3: the corridor's named streets nobody has walked, by the replay's own key (`streetKey`: the name, else the segment id), so
 * a street the replay calls familiar is never offered as new, whichever piece of it a walk was on. `openTrace` is the walk
 * under way, its walked runs (`liveRuns` of `readTrace`: no pause, ride or bad fix, no chord across a break): it has no visited rows until it is stopped, so a street within `openTraceM` of it counts as walked now.
 * `first`: no stopped walk is held (tend navigation T90), said on ground `none` only.
 */
export function newToYouFrom(segments: StreetSegment[], walkedKeys: ReadonlySet<string>, unread: boolean, openTrace: LngLat[][] = [], first = false): NewToYou {
  if (unread) return { ground: 'unread', streets: [], walked: [] };
  if (!segments.some((s) => walkedKeys.has(streetKey(s)))) return first ? { ground: 'none', streets: [], walked: [], first: true } : { ground: 'none', streets: [], walked: [] };
  const keys = new Set(walkedKeys);
  if (openTrace.some((r) => r.length)) for (const k of keysNear(segments, openTrace)) keys.add(k);
  const walked: LngLat[][] = [];
  const byName = new Map<string, LngLat[][]>();
  for (const s of segments) {
    if (!s.name) continue;
    if (keys.has(streetKey(s))) walked.push(...s.geometry);
    else (byName.get(s.name) ?? byName.set(s.name, []).get(s.name)!).push(...s.geometry);
  }
  return { ground: 'read', streets: [...byName].map(([name, lines]) => ({ name, lines })), walked };
}

/** The keys of the named streets with a piece within `openTraceM` of the walked runs (a grid of their points, every 10 m). */
function keysNear(segments: StreetSegment[], runs: LngLat[][]): Set<string> {
  const proj = projector(runs.find((r) => r.length)![0]);
  const R = NEW_TO_YOU.openTraceM;
  const cells = new Map<string, XY[]>();
  const put = (q: XY) => {
    const k = `${Math.floor(q[0] / R)},${Math.floor(q[1] / R)}`;
    (cells.get(k) ?? cells.set(k, []).get(k)!).push(q);
  };
  // Each run on its own: a ride, a pause or a gap breaks the walked trace, and no chord is drawn across the break (audit 2).
  for (const run of runs) {
    const xy = run.map(proj);
    xy.forEach((q, i) => {
      put(q);
      if (i) for (const m of stepsOf(xy[i - 1], q)) put(m);
    });
  }
  const near = (q: XY) => {
    const cx = Math.floor(q[0] / R);
    const cy = Math.floor(q[1] / R);
    for (let dx = -1; dx <= 1; dx++)
      for (let dy = -1; dy <= 1; dy++) if (cells.get(`${cx + dx},${cy + dy}`)?.some((t) => Math.hypot(t[0] - q[0], t[1] - q[1]) <= R)) return true;
    return false;
  };
  const out = new Set<string>();
  for (const s of segments) {
    const k = streetKey(s);
    if (!s.name || out.has(k)) continue;
    for (const line of s.geometry) {
      const pts = line.map(proj);
      if (pts.some((q, i) => near(q) || (i > 0 && stepsOf(pts[i - 1], q).some(near)))) {
        out.add(k);
        break;
      }
    }
  }
  return out;
}

/** Points every 10 m along a stretch, ends left out. */
function stepsOf(a: XY, b: XY): XY[] {
  const n = Math.floor(Math.hypot(b[0] - a[0], b[1] - a[1]) / 10);
  return Array.from({ length: Math.max(0, n - 1) }, (_, j): XY => [a[0] + ((b[0] - a[0]) * (j + 1)) / n, a[1] + ((b[1] - a[1]) * (j + 1)) / n]);
}

/** Whether a point is inside any green area (a plain scan; routes use `greenProbe`). */
export const insideGreen = (p: LngLat, areas: GreenArea[]): boolean => areas.some((a) => inRings(p, a.rings));

/** The categories whose places are sights; parks are green instead, food and the rest are storefront streets. */
const SIGHT_CATEGORIES: readonly CategoryId[] = ['art', 'history', 'culture', 'viewpoints'];

/** XS17: Nature's places (a waterfall, a cave) are sights, though Nature sits under Parks & green spaces. */
const isSightKind = (p: Place): boolean => SIGHT_CATEGORIES.includes(p.category) || (!!p.kind && kindChain(p.kind).includes('nature'));

/** SR6: the places a Sights route leans toward: marks of a kind switched on in "What I'm into". */
export function sightsFrom(places: Place[], hidden: Set<Kind>, found: Set<string>): Sight[] {
  return places
    // SP16, XS17: a Sights route never leans on small places, on or off (decision 0183), nor on an unnamed place of a subtype (steward S4; explore-subtypes audit 6: the map's unnamed viewpoints and art stay).
    .filter((p) => isSightKind(p) && isMarkable(p) && !isKindHidden(hidden, p.kind) && !isSmallPlace(p) && !(p.generic && isSubtype(p.kind)))
    .map((p) => ({ key: p.key, at: p.at, name: p.name, found: found.has(p.key) }));
}

/**
 * The box that holds every route at most SCENIC.detour longer than the straight line: the
 * ellipse with the two ends as foci, plus the street join's reach at either end.
 */
export function corridorBounds(from: LngLat, to: LngLat): Bounds {
  const d = Math.max(1, distanceM(from, to));
  const a = (d * (1 + SCENIC.detour)) / 2;
  const b = Math.sqrt(Math.max(0, a * a - (d / 2) ** 2));
  const mid: LngLat = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2];
  const [ex0, ny0] = projector(mid)(to);
  const len = Math.hypot(ex0, ny0) || 1;
  const cos = ex0 / len;
  const sin = ny0 / len;
  const halfX = Math.sqrt((a * cos) ** 2 + (b * sin) ** 2) + NAV.joinM;
  const halfY = Math.sqrt((a * sin) ** 2 + (b * cos) ** 2) + NAV.joinM;
  const mLat = 111_320;
  const mLon = 111_320 * Math.cos((mid[1] * Math.PI) / 180);
  return [mid[0] - halfX / mLon, mid[1] - halfY / mLat, mid[0] + halfX / mLon, mid[1] + halfY / mLat];
}

/** A point is inside the detour's ellipse: its two distances to the ends add up to within the budget. */
export const inCorridor = (p: LngLat, from: LngLat, to: LngLat): boolean =>
  distanceM(from, p) + distanceM(p, to) <= distanceM(from, to) * (1 + SCENIC.detour);

type XY = [number, number];
const CELL = 100;

/** Lookups over one read's signals, in metres around `origin`; built once per routing, never kept. */
export interface Probe {
  /** The green area a point is inside, or null. */
  green(p: LngLat): GreenArea | null;
  /** The strongest storefront line within SCENIC.storefrontM, or null. */
  storefront(p: LngLat): StorefrontLine | null;
  /** The unwalked street a point is on (within NEW_TO_YOU.probeM) with no walked named street as near, or null (NU2). */
  unwalked(p: LngLat): UnwalkedStreet | null;
}

export function probeOf(signals: Signals, origin: LngLat): Probe {
  const proj = projector(origin);
  const key = (x: number, y: number) => `${Math.floor(x / CELL)},${Math.floor(y / CELL)}`;
  // Green: each area under the cells its box covers.
  const greenCells = new Map<string, number[]>();
  const greenXY = signals.green.map((g) => g.rings.map((r) => r.map(proj)));
  greenXY.forEach((rings, i) => {
    const xs = rings[0].map((q) => q[0]);
    const ys = rings[0].map((q) => q[1]);
    for (let cx = Math.floor(Math.min(...xs) / CELL); cx <= Math.floor(Math.max(...xs) / CELL); cx++)
      for (let cy = Math.floor(Math.min(...ys) / CELL); cy <= Math.floor(Math.max(...ys) / CELL); cy++) {
        const k = `${cx},${cy}`;
        (greenCells.get(k) ?? greenCells.set(k, []).get(k)!).push(i);
      }
  });
  const inXY = (p: XY, rings: XY[][]) => inRings(p as unknown as LngLat, rings as unknown as LngLat[][]);
  // Storefronts: each stretch of line under the cells within reach of it.
  const storefrontCells = new Map<string, { a: XY; b: XY; i: number }[]>();
  signals.storefronts.forEach((line, i) => {
    for (const l of line.lines) {
      const pts = l.map(proj);
      for (let k = 1; k < pts.length; k++) {
        const a = pts[k - 1];
        const b = pts[k];
        const pad = SCENIC.storefrontM;
        for (let cx = Math.floor((Math.min(a[0], b[0]) - pad) / CELL); cx <= Math.floor((Math.max(a[0], b[0]) + pad) / CELL); cx++)
          for (let cy = Math.floor((Math.min(a[1], b[1]) - pad) / CELL); cy <= Math.floor((Math.max(a[1], b[1]) + pad) / CELL); cy++) {
            const c = `${cx},${cy}`;
            (storefrontCells.get(c) ?? storefrontCells.set(c, []).get(c)!).push({ a, b, i });
          }
      }
    }
  });
  // New to you: the unwalked lines and the walked named lines, each stretch under the cells within `probeM` of it; built only for a read.
  const nty = signals.newToYou?.ground === 'read' ? signals.newToYou : null;
  const index = (lines: LngLat[][][]) => {
    const cells = new Map<string, { a: XY; b: XY; i: number }[]>();
    lines.forEach((group, i) => {
      for (const l of group) {
        const pts = l.map(proj);
        for (let k = 1; k < pts.length; k++) {
          const a = pts[k - 1];
          const b = pts[k];
          const pad = NEW_TO_YOU.probeM;
          for (let cx = Math.floor((Math.min(a[0], b[0]) - pad) / CELL); cx <= Math.floor((Math.max(a[0], b[0]) + pad) / CELL); cx++)
            for (let cy = Math.floor((Math.min(a[1], b[1]) - pad) / CELL); cy <= Math.floor((Math.max(a[1], b[1]) + pad) / CELL); cy++) {
              const c = `${cx},${cy}`;
              (cells.get(c) ?? cells.set(c, []).get(c)!).push({ a, b, i });
            }
        }
      }
    });
    return cells;
  };
  const unwalkedCells = nty && nty.streets.length ? index(nty.streets.map((u) => u.lines)) : null;
  const walkedCells = nty && unwalkedCells ? index([nty.walked]) : null;
  const segDist = (p: XY, a: XY, b: XY) => {
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const len2 = dx * dx + dy * dy;
    const t = len2 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / len2)) : 0;
    return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy);
  };
  return {
    green(p) {
      const xy = proj(p);
      for (const i of greenCells.get(key(xy[0], xy[1])) ?? []) if (inXY(xy, greenXY[i])) return signals.green[i];
      return null;
    },
    storefront(p) {
      const xy = proj(p);
      let best: StorefrontLine | null = null;
      for (const s of storefrontCells.get(key(xy[0], xy[1])) ?? []) {
        const line = signals.storefronts[s.i];
        if ((!best || line.grade > best.grade) && segDist(xy, s.a, s.b) <= SCENIC.storefrontM) best = line;
      }
      return best;
    },
    unwalked(p) {
      if (!nty || !unwalkedCells) return null;
      const xy = proj(p);
      const k = key(xy[0], xy[1]);
      // A walked named street as near makes the sample walked: a bridge, a service road or a crossing is not a way down (NU2).
      if (walkedCells?.get(k)?.some((s) => segDist(xy, s.a, s.b) <= NEW_TO_YOU.probeM)) return null;
      for (const s of unwalkedCells.get(k) ?? []) if (segDist(xy, s.a, s.b) <= NEW_TO_YOU.probeM) return nty.streets[s.i];
      return null;
    },
  };
}
