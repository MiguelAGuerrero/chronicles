// @layer core
import { distanceM, projector } from '../geo';
import { formatDistance } from '../format';
import type { LngLat } from '../types';
import type { Units } from '../units';
import { SCENIC } from './rules';
import { inCorridor, NEW_TO_YOU, probeOf, type GreenArea, type Probe, type Signals } from './scenicSignals';
import type { EdgeCost, StreetSource } from './streetRoute';
import type { Route, RouteHint, RouteSource, Waypoint } from './types';

export { SCENIC };

/**
 * Scenic routes (specs/scenic-routes, SR2-SR12): beside the direct route, one route per leaning
 * switched on, each at most SCENIC.detour longer. Green and storefront streets are found by a search
 * where an appealing metre costs less, tried at a few strengths, the one that gains most within
 * the detour kept; sights by stopping on the way at the places that add the most for the least
 * extra walk. Pure: the streets and the signals are given. A fourth leaning, New to you (specs/new-to-you-route, decision 0293),
 * leans toward named streets none of the walker's walks has been down, as green leans toward parks.
 */

export type Leaning = 'green' | 'sights' | 'storefronts' | 'newToYou';
export const LEANINGS: readonly Leaning[] = ['green', 'sights', 'storefronts', 'newToYou'];
/** NU1: the leanings on for a person who never saved their switches; New to you is off until switched on. */
export const DEFAULT_LEANINGS: readonly Leaning[] = ['green', 'sights', 'storefronts'];

/** SF8: each leaning's switch, in words (the walk settings' Scenic routes); its icon is the view's. */
export const LEANING_WORDS: Record<Leaning, { label: string; note: string }> = {
  green: { label: 'Green', note: 'Through parks, gardens and woods' },
  sights: { label: 'Sights', note: 'Past places worth seeing, of the kinds you’re into' },
  storefronts: { label: 'Storefronts', note: 'Along streets of shops and cafés, the main street' },
  newToYou: { label: 'New to you', note: 'Through streets your walks haven’t been down' },
};

/** SF12: a leaning saved before specs/storefronts, under the old word. */
const SAVED_AS: Readonly<Record<string, Leaning>> = { busy: 'storefronts' };
export const isLeaning = (v: unknown): v is Leaning => typeof v === 'string' && (LEANINGS as readonly string[]).includes(v);
/** Known leanings, in leaning order, once each. */
/** The known leanings in a saved value, in leaning order; one saved under its old word reads as its new one (SF12). */
export const leaningsIn = (v: unknown): Leaning[] => {
  if (!Array.isArray(v)) return [];
  const read = new Set(v.map((x) => (typeof x === 'string' && Object.prototype.hasOwnProperty.call(SAVED_AS, x) ? SAVED_AS[x] : x)));
  return LEANINGS.filter((l) => read.has(l));
};

/** What a route passes, as the row will say it (SR4). */
export interface Passes {
  parks: { name: string | null; kind: GreenArea['kind'] }[];
  streets: string[];
  found: string[];
  unfound: number;
  /** New to you (NU2): the named streets run 50 m or more that no walk of the walker's has been down, in the order passed. */
  unwalked?: string[];
}

/** One row of the preview: Direct has no leanings. */
export interface RouteOption {
  leanings: Leaning[];
  route: Route;
  passes: Passes;
}

/** SR2, SR9, SR12: whether a destination gets the preview, and what to say when it can't. */
export function scenicPlan(dest: Waypoint, from: LngLat, leanings: readonly Leaning[], units: Units = 'km'): { scenic: true } | { scenic: false; notice: string | null } {
  if (dest.kind === 'start' || !leanings.length) return { scenic: false, notice: null };
  if (distanceM(from, dest.at) > SCENIC.maxM) {
    const reach = units === 'mi' ? formatDistance(SCENIC.maxM, units) : `${SCENIC.maxM / 1000}\u00a0km`; // bound, as formatDistance binds (tend map audit 46)
    return { scenic: false, notice: `Scenic routes reach ${reach}` };
  }
  return { scenic: true };
}

/** Points every SCENIC.sampleM along a path, each with the length it stands for. */
function samplesAlong(path: LngLat[], step = SCENIC.sampleM): [LngLat, number][] {
  const out: [LngLat, number][] = [];
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1];
    const b = path[i];
    const len = distanceM(a, b);
    if (len === 0) continue;
    const n = Math.max(1, Math.round(len / step));
    for (let k = 0; k < n; k++) {
      const f = (k + 0.5) / n;
      out.push([[a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f], len / n]);
    }
  }
  return out;
}

const lengthOf = (path: LngLat[]) => path.slice(1).reduce((m, q, i) => m + distanceM(path[i], q), 0);

/** The shortest distance from a point to a polyline, in metres (a local projection). */
function offPath(p: LngLat, xy: [number, number][], proj: (q: LngLat) => [number, number]): number {
  const [px, py] = proj(p);
  let best = Infinity;
  for (let i = 1; i < xy.length; i++) {
    const [ax, ay] = xy[i - 1];
    const [bx, by] = xy[i];
    const dx = bx - ax;
    const dy = by - ay;
    const len2 = dx * dx + dy * dy;
    const t = len2 ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len2)) : 0;
    best = Math.min(best, Math.hypot(px - ax - t * dx, py - ay - t * dy));
  }
  if (xy.length === 1) best = Math.hypot(px - xy[0][0], py - xy[0][1]);
  return best;
}

const sightsPassed = (path: LngLat[], signals: Signals): number[] => {
  if (!path.length) return [];
  const proj = projector(path[0]);
  const xy = path.map(proj);
  return signals.sights.flatMap((s, i) => (offPath(s.at, xy, proj) <= SCENIC.sightM ? [i] : []));
};

const greenM = (path: LngLat[], probe: Probe) => samplesAlong(path).reduce((m, [p, w]) => m + (probe.green(p) ? w : 0), 0);
const unwalkedM = (path: LngLat[], probe: Probe) => samplesAlong(path).reduce((m, [p, w]) => m + (probe.unwalked(p) ? w : 0), 0);
const storefrontMetres = (path: LngLat[], probe: Probe) => samplesAlong(path).reduce((m, [p, w]) => m + ((probe.storefront(p)?.grade ?? 0) / 3) * w, 0);

/** How much of what each leaning wants a path has (SR6): metres of green, graded metres of storefront street, places passed. */
export const measure = {
  green: (path: LngLat[], signals: Signals) => (path.length ? greenM(path, probeOf(signals, path[0])) : 0),
  storefronts: (path: LngLat[], signals: Signals) => (path.length ? storefrontMetres(path, probeOf(signals, path[0])) : 0),
  sights: (path: LngLat[], signals: Signals) => sightsPassed(path, signals).length,
};

/** The share of `a`'s length that lies on `b` (within SCENIC.sharedM). */
function shareOn(a: LngLat[], b: LngLat[]): number {
  const s = samplesAlong(a);
  if (!s.length || b.length < 1) return 0;
  const proj = projector(b[0]);
  const xy = b.map(proj);
  let on = 0;
  let all = 0;
  for (const [p, w] of s) {
    all += w;
    if (offPath(p, xy, proj) <= SCENIC.sharedM) on += w;
  }
  return all ? on / all : 0;
}

/** SR7: how alike two routes are: the smaller of the shares each has on the other. */
export const shared = (a: LngLat[], b: LngLat[]): number => Math.min(shareOn(a, b), shareOn(b, a));

interface Context {
  streets: StreetSource;
  signals: Signals;
  probe: Probe;
  hint?: RouteHint;
}

/** An edge's appeal for a leaning, 0 to 1: its share inside green, its grade of storefront street, or its share on a street not walked. */
function appealOf(ctx: Context, leaning: 'green' | 'storefronts' | 'newToYou'): EdgeCost {
  const cache = new Map<string, number>();
  return (a, b, m, key) => {
    let v = key != null ? cache.get(key) : undefined;
    if (v === undefined) {
      const s = samplesAlong([a, b]);
      const total = s.reduce((x, [, w]) => x + w, 0) || 1;
      v = s.reduce((x, [p, w]) => x + w * (leaning === 'green' ? (ctx.probe.green(p) ? 1 : 0) : leaning === 'newToYou' ? (ctx.probe.unwalked(p) ? 1 : 0) : (ctx.probe.storefront(p)?.grade ?? 0) / 3), 0) / total;
      if (key != null) cache.set(key, v);
    }
    return v;
  };
}

/** The route of one leaning from `from` to `to`, or null when none gains enough within the detour. */
function bestFor(ctx: Context, leaning: Leaning, from: LngLat, to: LngLat, direct: Route): Route | null {
  const budget = direct.lengthM * (1 + SCENIC.detour) + 1e-6;
  const id = `scenic:${leaning}`;
  if (leaning === 'sights') return viaSights(ctx, from, to, direct, budget, id);
  // New to you leans only on a read of the walks that found streets: none, or an unread walk near the way, offers nothing (NU4, NU5).
  if (leaning === 'newToYou' && ctx.signals.newToYou?.ground !== 'read') return null;
  const score = (path: LngLat[]) => (leaning === 'green' ? greenM(path, ctx.probe) : leaning === 'newToYou' ? unwalkedM(path, ctx.probe) : storefrontMetres(path, ctx.probe));
  const base = score(direct.path);
  const appeal = appealOf(ctx, leaning);
  let best: { route: Route; gain: number } | null = null;
  for (const s of SCENIC.strengths) {
    const r = ctx.streets.routeWith(from, to, ctx.hint, (a, b, m, key) => m * (1 - s * appeal(a, b, m, key)), 1 - s);
    if (!r || r.lengthM > budget) continue;
    const gain = score(r.path) - base;
    if (!best || gain > best.gain + 1e-6 || (Math.abs(gain - best.gain) <= 1e-6 && r.lengthM < best.route.lengthM)) best = { route: { ...r, source: id }, gain };
  }
  if (!best || best.gain < SCENIC.minGainM) return null;
  // A row never claims what it cannot name (NU2).
  if (leaning === 'newToYou' && !passesOf(best.route.path, ['newToYou'], ctx).unwalked?.length) return null;
  return best.route;
}

/**
 * Sights: stops on the way at the places worth seeing that cost the least extra walk, one at a
 * time, while the route stays within the budget (SR6). One bounded search from each end gives a
 * stop's whole walk at once; legs already walked are kept for the next round.
 */
function viaSights(ctx: Context, from: LngLat, to: LngLat, direct: Route, budget: number, id: string): Route | null {
  const passedByDirect = new Set(sightsPassed(direct.path, ctx.signals));
  const base = passedByDirect.size;
  const fromHere = ctx.streets.reach(from, budget);
  const toThere = ctx.streets.reach(to, budget);
  const proj = projector(from);
  const [tx, ty] = proj(to);
  const len2 = tx * tx + ty * ty || 1;
  const along = (p: LngLat) => {
    const [x, y] = proj(p);
    return (x * tx + y * ty) / len2;
  };
  const straight = distanceM(from, to);
  const candidates = ctx.signals.sights
    .map((s, i) => ({ s, i, extra: distanceM(from, s.at) + distanceM(s.at, to) - straight }))
    .filter((c) => !passedByDirect.has(c.i) && inCorridor(c.s.at, from, to))
    // A snap scans the streets: only the nearest the straight way are snapped and measured.
    .sort((a, b) => a.extra - b.extra)
    .slice(0, SCENIC.candidates * 3)
    .flatMap(({ s, i }) => {
      const j = ctx.streets.snap(s.at);
      if (!j || j.m > SCENIC.sightM) return [];
      const a = fromHere(j.on);
      const b = toThere(j.on);
      return a != null && b != null && a + b <= budget ? [{ i, on: j.on, t: along(j.on), walk: a + b }] : [];
    })
    .sort((a, b) => a.walk - b.walk)
    .slice(0, SCENIC.candidates);
  const legs = new Map<string, Route | null>();
  const leg = (a: LngLat, b: LngLat, first: boolean) => {
    const k = `${a.join()}>${b.join()}`;
    if (!legs.has(k)) legs.set(k, ctx.streets.route(a, b, first ? ctx.hint : undefined));
    return legs.get(k)!;
  };
  const via = (stops: { on: LngLat; t: number }[]): Route | null => {
    const pts = [from, ...[...stops].sort((a, b) => a.t - b.t).map((s) => s.on), to];
    const path: LngLat[] = [];
    let m = 0;
    for (let k = 1; k < pts.length; k++) {
      const r = leg(pts[k - 1], pts[k], k === 1);
      if (!r) return null;
      path.push(...(k === 1 ? r.path : r.path.slice(1)));
      m += r.lengthM;
    }
    return { path, lengthM: m, source: id };
  };
  let current = direct;
  let count = base;
  const stops: typeof candidates = [];
  for (let round = 0; round < SCENIC.maxStops; round++) {
    const now = new Set(sightsPassed(current.path, ctx.signals));
    // The cheapest first: the first round takes the cheapest single stop, later ones try the next few.
    const tries = candidates.filter((c) => !now.has(c.i) && !stops.includes(c)).slice(0, 3);
    let pick: { c: (typeof candidates)[number]; r: Route; n: number; score: number } | null = null;
    for (const c of tries) {
      const r = via([...stops, c]);
      if (!r || r.lengthM > budget) continue;
      const n = sightsPassed(r.path, ctx.signals).length;
      if (n <= count) continue;
      const score = (n - count) / Math.max(1, r.lengthM - current.lengthM);
      if (!pick || score > pick.score) pick = { c, r, n, score };
    }
    if (!pick) break;
    stops.push(pick.c);
    current = pick.r;
    count = pick.n;
  }
  return current !== direct && count - base >= SCENIC.minSights ? current : null;
}

/** What a path passes, for the leanings it was chosen for (SR4). */
function passesOf(path: LngLat[], leanings: Leaning[], ctx: Context): Passes {
  const out: Passes = { parks: [], streets: [], found: [], unfound: 0 };
  if (leanings.includes('green')) {
    const inside = new Map<GreenArea, number>();
    for (const [p, w] of samplesAlong(path)) {
      const g = ctx.probe.green(p);
      if (g) inside.set(g, (inside.get(g) ?? 0) + w);
    }
    // A park cut by tile edges is several areas of one name: named once.
    const named = new Set<string>();
    for (const [g, m] of inside) {
      if (m < SCENIC.greenRunM) continue;
      if (g.name) {
        if (!named.has(g.name)) out.parks.push({ name: g.name, kind: g.kind });
        named.add(g.name);
      } else out.parks.push({ name: null, kind: g.kind });
    }
  }
  if (leanings.includes('storefronts')) {
    const along = new Map<string, { m: number }>();
    for (const [p, w] of samplesAlong(path)) {
      const b = ctx.probe.storefront(p);
      if (!b?.name) continue;
      along.set(b.name, { m: (along.get(b.name)?.m ?? 0) + w });
    }
    // SF8 (steward S1): in the order you pass them, never by how many storefronts.
    out.streets = [...along].filter(([, v]) => v.m >= SCENIC.storefrontRunM).map(([n]) => n);
  }
  if (leanings.includes('newToYou')) {
    const along = new Map<string, number>();
    for (const [p, w] of samplesAlong(path)) {
      const u = ctx.probe.unwalked(p);
      if (u) along.set(u.name, (along.get(u.name) ?? 0) + w);
    }
    // In the order you pass them, never by how much (as storefronts, SF8).
    out.unwalked = [...along].filter(([, m]) => m >= NEW_TO_YOU.runM).map(([n]) => n);
  }
  if (leanings.includes('sights')) {
    for (const i of sightsPassed(path, ctx.signals)) {
      const s = ctx.signals.sights[i];
      if (s.found) out.found.push(s.name);
      else out.unfound++;
    }
  }
  return out;
}

/**
 * SR2, SR5-SR7: Direct, then one option per leaning switched on that gains enough within the
 * detour; one like Direct is dropped, and two alike are one row naming both. Empty when there
 * is no route at all.
 */
export function routeOptions(o: { streets: StreetSource; signals: Signals; leanings: readonly Leaning[]; from: LngLat; to: LngLat; hint?: RouteHint }): RouteOption[] {
  const direct = o.streets.route(o.from, o.to, o.hint);
  if (!direct) return [];
  const ctx: Context = { streets: o.streets, signals: o.signals, probe: probeOf(o.signals, o.from), hint: o.hint };
  const scenic: { leanings: Leaning[]; route: Route }[] = [];
  for (const l of LEANINGS) {
    if (!o.leanings.includes(l)) continue;
    const r = bestFor(ctx, l, o.from, o.to, direct);
    if (!r || shared(r.path, direct.path) >= SCENIC.directShare) continue;
    const same = scenic.find((s) => shared(s.route.path, r.path) >= SCENIC.sameShare);
    // NU6: a way is New to you's second leaning only if that row's own path names a street not on the walker's walks.
    if (same && (l !== 'newToYou' || passesOf(same.route.path, ['newToYou'], ctx).unwalked?.length)) same.leanings.push(l);
    else scenic.push({ leanings: [l], route: r });
  }
  return [
    { leanings: [], route: direct, passes: { parks: [], streets: [], found: [], unfound: 0 } },
    ...scenic.map((s) => ({ ...s, route: { ...s.route, source: `scenic:${s.leanings.join('+')}` }, passes: passesOf(s.route.path, s.leanings, ctx) })),
  ];
}

/**
 * SR10: a route source that keeps a leaning, for re-routes: from wherever you are, the first of
 * its leanings that gains enough within the detour of the direct way from there, else the
 * direct way.
 */
export function scenicRouteSource(streets: StreetSource, signals: Signals, leanings: readonly Leaning[]): RouteSource {
  const id = `scenic:${leanings.join('+')}`;
  return {
    id,
    route(from, to, hint) {
      const direct = streets.route(from, to, hint);
      if (!direct) return null;
      const ctx: Context = { streets, signals, probe: probeOf(signals, from), hint };
      for (const l of LEANINGS) {
        if (!leanings.includes(l)) continue;
        const r = bestFor(ctx, l, from, to, direct);
        if (r) return { ...r, source: id };
      }
      return direct;
    },
  };
}

const TITLES: Record<Leaning, string> = { green: 'Through green', sights: 'Past the sights', storefronts: 'Along storefronts', newToYou: 'New to you' };
const WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
const both = (names: string[]) => (names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}` : names[0]);

/** SR4: "through Prospect Park, along Thayer Street, past Old Bell and two places to find", or null. */
export function passesLine(p: Passes): string | null {
  const parts: string[] = [];
  const named = p.parks.flatMap((x) => (x.name ? [x.name] : []));
  if (named.length) parts.push(`through ${both(named.slice(0, 2))}`);
  else if (p.parks.some((x) => x.kind === 'park')) parts.push(p.parks.filter((x) => x.kind === 'park').length > 1 ? 'through parks' : 'through a park');
  else if (p.parks.length) parts.push('through woods');
  if (p.streets.length) parts.push(`along ${both(p.streets.slice(0, 2))}`);
  const past = [...p.found.slice(0, 2)];
  if (p.unfound === 1) past.push('a place to find');
  else if (p.unfound > 1) past.push(p.unfound < WORDS.length ? `${WORDS[p.unfound]} places to find` : 'places to find');
  if (past.length) parts.push(`past ${both(past)}`);
  // NU2, NU6: "down Hope Street, not on your walks"; beside other parts it comes first, closed by "and", so the clause cannot read as covering them.
  if (p.unwalked?.length) {
    const down = `down ${both(p.unwalked.slice(0, 2))}, not on your walks`;
    return parts.length ? `${down}, and ${parts.join(', ')}` : down;
  }
  return parts.length ? parts.join(', ') : null;
}

/**
 * NU5: what to say when New to you is the only leaning on and only Direct came back, or null (today's "No scenic way nearby").
 * The words are the owner's (tend navigation T90, 2026-12-19): the walks not read yet; no street of the corridor walked, on the
 * first walk and otherwise. Never a claim about streets left, which is false in some cases (Direct itself goes down unwalked
 * streets) and, heard often, would read as a completion message.
 */
export function newToYouNotice(leanings: readonly Leaning[], signals: Signals, options: readonly RouteOption[]): string | null {
  if (leanings.length !== 1 || leanings[0] !== 'newToYou' || options.length > 1) return null;
  const ny = signals.newToYou;
  if (ny?.ground === 'unread') return 'Your walks aren’t read yet';
  if (ny?.ground === 'none') return ny.first ? 'None of your walks went down streets here' : 'None of your walks are near here';
  return null;
}

/**
 * NU8 (audit 1): the card's measured height while the same Go here's preview is open. A tap on a row or a route line makes a new
 * preview object over the same ways, so the height is kept by the ways, and reset only when the preview closes or is another one; a
 * card with no New to you row keeps the old fit.
 */
export function previewCardHeight(stored: { options: readonly unknown[]; h: number } | null, preview: { options: readonly unknown[] } | null, wraps: boolean): number {
  return wraps && stored && preview && stored.options === preview.options ? stored.h : 0;
}

/** NU8: the least map the fit leaves above a preview's card, in px. */
const FIT_MAP_MIN_PX = 160;

/**
 * NU8: the bottom padding that frames the routes above the preview's card: today's `cardBottom + 300`, or the card's own height
 * and a margin when it is taller (a New to you row wraps whole), but never so much that less than `FIT_MAP_MIN_PX` of map is left
 * between the top padding and the card, nor more than the canvas holds. On a phone too short for five rows the floor wins over the
 * card (a recorded limit).
 */
export function previewFitBottom(o: { cardBottom: number; cardHeight: number; top: number; canvasHeight: number }): number {
  const wanted = o.cardBottom + Math.max(300, o.cardHeight + 8);
  return Math.max(0, Math.min(wanted, o.canvasHeight - o.top - FIT_MAP_MIN_PX));
}

/**
 * SR3, SR14: one row in words, and its label for a screen reader. Each row says its own distance in
 * the units setting (the owner, Nov 5: distance over minutes, so you still know how long it is); never
 * a time, minutes compared or a difference (VISION.md, Never), and never a score.
 */
export function rowWords(o: RouteOption, units: Units): { title: string; distance: string; passes: string | null; label: string } {
  const title = o.leanings.length
    ? o.leanings.map((l, i) => (i ? TITLES[l][0].toLowerCase() + TITLES[l].slice(1) : TITLES[l])).join(', ')
    : 'Direct';
  const distance = formatDistance(o.route.lengthM, units);
  const passes = o.leanings.length ? passesLine(o.passes) : null;
  return { title, distance, passes, label: [title, distance, passes].filter(Boolean).join(', ') };
}

/** SR8: the offered route whose line a map tap landed on (within `maxM`), or null. */
export function optionAt(options: RouteOption[], at: LngLat, maxM: number): number | null {
  let best: { i: number; d: number } | null = null;
  const proj = projector(at);
  options.forEach((o, i) => {
    const d = offPath(at, o.route.path.map(proj), proj);
    if (d <= maxM && (!best || d < best.d)) best = { i, d };
  });
  return (best as { i: number } | null)?.i ?? null;
}

export { lengthOf as pathLength };
