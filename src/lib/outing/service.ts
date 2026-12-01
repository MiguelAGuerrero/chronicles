// @layer shell
import { distanceM } from '../geo';
import type { StreetSegment, LngLat } from '../types';
import { matchesAny, type Candidate, type Want } from './candidates';
import { perfCount } from '../perfCount';
import { areaKey, type Area } from './areas';
import { planChapter, planJourneys, type Chapter, type Journey, type JourneysInput } from './journeys';
import { planYours } from './journeyPick';
import { LEANINGS, MIXED } from './leanings';
import { outingCandidates, type TileShop } from './storesMerge';
import { readStores, type StoresSource } from './storesRead';
import { planOuting, planStops, type Outing, type OutingReason } from './plan';
import { visitedIds, walksNear } from './visited';
import type { Leg } from '../walkPlanner/planner';
import { swapCandidate } from './swap';
import { legOver } from '../walkPlanner/service';

/*
 * The outing's reads and plans (QC7, QC21, QC24, QC29): when an entry is picked, the tiles around the walker and, only then, the stores
 * pack; the routes; a swap; and a stop's name looked up from the data at a tap or on arrival. Nothing is read before a pick and nothing
 * is kept: a session is the page's own memory and goes with it.
 */

/** How far around the walker is read: a loop's farthest stop is half the ceiling away, and the ceiling is at most 5 km. */
export const READ_M = 2600;

export interface OutingDeps {
  /** The shops (the tiles' places with their presence classes) and the streets around a point; null when there is no map. */
  read(at: LngLat, radiusM: number): Promise<{ shops: TileShop[]; segments: StreetSegment[]; spots?: Candidate[] } | null>;
  /** The stores pack by tile; null until a pack is published (QC14). */
  stores: StoresSource | null;
  /**
   * OJ47: what visited is read from: the rows that say which outing was where, one outing's fixes on foot, and the range within which
   * a place counts as visited. Each is asked once for a look over several areas (audit 6).
   */
  walked?: {
    rows(): Promise<{ walk_id: string; lon: number; lat: number; last_t: number }[]>;
    trace(walkId: string): Promise<{ lon: number; lat: number }[]>;
    rangeM(): Promise<number>;
  };
}

export interface Session {
  from: LngLat;
  shops: TileShop[];
  stores: Awaited<ReturnType<typeof readStores>>;
  segments: StreetSegment[];
  /** OJ38: the attractions around the same point, as candidates beside the shops. */
  spots: Candidate[];
  /** OJ47: the ids of the shops and attractions here that a recorded outing came within range of. */
  visited: ReadonlySet<string>;
}

export interface PlanRequest {
  session: Session;
  picked: readonly Want[];
  mode: 'loop' | 'oneway';
  ceilingM: number;
  chains: boolean;
}

export interface PlanAnswer {
  outing: Outing | null;
  reasons: OutingReason[];
  cands: Candidate[];
}

const candsOf = (s: Session, chains: boolean): Candidate[] =>
  [...outingCandidates(s.stores, s.shops, { chains }), ...s.spots].map((c) => (s.visited.has(c.id) && !c.seen ? { ...c, seen: true } : c));

export function createOutingService(deps: OutingDeps) {
  // One street graph per read (audit 5), held only as long as the read is.
  const legs = new WeakMap<Session, Leg>();
  const legFor = (s: Session): Leg => {
    let leg = legs.get(s);
    if (!leg) legs.set(s, (leg = legOver(s.segments)));
    return leg;
  };
  // JP50: a chapter's plan is kept for its read, town, chips, ceiling, chains and salt, so taking a town plans only that town and a read
  // that lands elsewhere replans no proposal. The street graph is the read's own (`legFor`), so a read made again has a new one.
  const plans = new WeakMap<Leg, Map<string, Chapter | null>>();
  const stats = { planned: 0, reused: 0 };
  const planKept =
    (chains: boolean): NonNullable<JourneysInput['plan']> =>
    (data, wants, ceilingM, salt) => {
      let held = plans.get(data.leg);
      if (!held) plans.set(data.leg, (held = new Map()));
      const key = `${areaKey(data.area)}|${wants.map((w) => w.id).join(',')}|${ceilingM}|${chains ? 1 : 0}|${salt}`;
      if (held.has(key)) {
        stats.reused++;
        perfCount('plan:reused');
        const c = held.get(key) ?? null;
        return c ? { ...c, area: data.area } : null;
      }
      const c = planChapter(data, wants, ceilingM, salt);
      held.set(key, c);
      stats.planned++;
      perfCount('plan:planned');
      return c;
    };
  // One look's reads of the traces (audit 6): asked once each until `forget`.
  let rowsP: ReturnType<NonNullable<OutingDeps['walked']>['rows']> | null = null;
  let rangeP: Promise<number> | null = null;
  const traces = new Map<string, Promise<{ lon: number; lat: number }[]>>();
  async function walkedNear(at: LngLat): Promise<{ fixes: { lon: number; lat: number }[]; rangeM: number } | null> {
    const w = deps.walked;
    if (!w) return null;
    const [rows, rangeM] = await Promise.all([(rowsP ??= w.rows()), (rangeP ??= w.rangeM())]);
    const fixes: { lon: number; lat: number }[] = [];
    for (const id of walksNear(rows, at)) {
      let t = traces.get(id);
      if (!t) traces.set(id, (t = w.trace(id)));
      fixes.push(...(await t));
    }
    return { fixes, rangeM };
  }
  return {
    legFor,
    /** JP50: how many chapters were planned and how many were kept from before, since the service was made; for the tests and the harness. */
    planStats: (): { planned: number; reused: number } => ({ ...stats }),
    /** A new look (the page opened): the traces are read again when next asked. */
    forget() {
      rowsP = null;
      rangeP = null;
      traces.clear();
    },
    /** QC29: reads only when something is picked; with nothing, nothing is read and no session exists. */
    async open(from: LngLat | null, picked: readonly Want[]): Promise<Session | null> {
      if (!from || !picked.length) return null;
      const read = await deps.read(from, READ_M).catch(() => null);
      if (!read) return null;
      const stores = await readStores(deps.stores, from, READ_M);
      const bare: Session = { from, shops: read.shops, stores, segments: read.segments, spots: read.spots ?? [], visited: new Set() };
      // OJ47: visited is read from the trace now, over every candidate here whatever the chains switch says, and never kept.
      const walked = await walkedNear(from).catch(() => null);
      return walked ? { ...bare, visited: visitedIds(candsOf(bare, true), walked.fixes, walked.rangeM) } : bare;
    },

    plan(req: PlanRequest): PlanAnswer {
      const cands = candsOf(req.session, req.chains);
      if (!req.session.segments.length) return { outing: null, reasons: ['noRoute'], cands };
      const r = planOuting({ cands, match: (c) => matchesAny(req.picked, c), from: req.session.from, mode: req.mode, ceilingM: req.ceilingM }, legFor(req.session));
      return { ...r, cands };
    },

    /**
     * OJ17, OJ38, OJ44: the journeys for the picked chips over every area read, each with its own shops, attractions and streets:
     * around where you stand is one area, a reach or a way toward a place several, and the planner is the same.
     */
    journeys(req: { reads: readonly { area: Area; session: Session }[]; origin: LngLat | null; picked: readonly Want[]; ceilingM: number; chains: boolean; toward: boolean; salts?: Readonly<Record<string, number>> }): { journeys: Journey[]; reasons: OutingReason[] } {
      const areas = req.reads.map((r) => ({ area: r.area, from: r.session.from, cands: candsOf(r.session, req.chains), leg: legFor(r.session) }));
      return planJourneys({ areas, origin: req.origin, picked: req.picked, leanings: LEANINGS, mixed: MIXED, ceilingM: req.ceilingM, toward: req.toward, salts: req.salts, plan: planKept(req.chains) });
    },

    /**
     * JP13, JP14: Your way, over the towns the person took and the destination's (each already read), by the same planner. A taken town
     * that holds nothing of the chips comes back as `through`, never a chapter.
     */
    yours(req: { reads: readonly { area: Area; session: Session }[]; taken: ReadonlySet<string>; destKey: string | null; origin: LngLat | null; picked: readonly Want[]; ceilingM: number; chains: boolean; name: string }): { journey: Journey | null; reasons: OutingReason[] } {
      const areas = req.reads.map((r) => ({ area: r.area, from: r.session.from, cands: candsOf(r.session, req.chains), leg: legFor(r.session) }));
      return planYours({ areas, taken: req.taken, destKey: req.destKey, origin: req.origin, picked: req.picked, ceilingM: req.ceilingM, name: req.name, plan: planKept(req.chains) });
    },

    /** The candidates of one read, for a swap in its chapter. */
    candidates: (session: Session, chains: boolean): Candidate[] => candsOf(session, chains),

    /**
     * QC21: the stop at `index` replaced by the nearest other store not held and not offered for that slot, the stops routed again; a
     * store that no longer fits the ceiling is passed over and counted as offered. None left: null, and the caller says so.
     */
    swap(req: PlanRequest & { outing: Outing; cands: readonly Candidate[]; index: number; offered: ReadonlySet<string> }): { outing: Outing | null; offered: string[] } {
      const leg = legFor(req.session);
      const offered = new Set(req.offered);
      const single = req.outing.stops.length === 1;
      const gone: string[] = [];
      for (;;) {
        const next = swapCandidate(req.outing.stops[req.index], req.outing.stops, req.cands, (c) => matchesAny(req.picked, c), req.session.from, req.ceilingM, offered);
        if (!next) return { outing: null, offered: gone };
        offered.add(next.id);
        gone.push(next.id);
        // Audit 18: a chapter of one stop stays one stop, with no path to it.
        if (single) return { outing: { stops: [next], path: [next.at], lengthM: 0, loop: false }, offered: gone };
        const stops = req.outing.stops.map((s, i) => (i === req.index ? next : s));
        const outing = planStops(stops, req.session.from, req.mode, req.ceilingM, leg);
        if (outing) return { outing, offered: gone };
      }
    },

    /** Start (QC22; as WP24): the same stops ordered and routed again from where the walker is now; null when they no longer fit. */
    again(req: PlanRequest & { stops: readonly Candidate[]; from: LngLat }): Outing | null {
      return planStops(req.stops, req.from, req.mode, req.ceilingM, legFor(req.session));
    },

    /** QC24: the name of the shop at a stop's position, from the data now (a tap or arrival); never stored. */
    async nameNear(at: LngLat, chains: boolean): Promise<string | null> {
      const read = await deps.read(at, 150).catch(() => null);
      const stores = await readStores(deps.stores, at, 150);
      const cands = [...outingCandidates(stores, read?.shops ?? [], { chains }), ...(read?.spots ?? [])];
      let best: Candidate | null = null;
      for (const c of cands) if (distanceM(c.at, at) <= 60 && (!best || distanceM(c.at, at) < distanceM(best.at, at))) best = c;
      return best?.name ?? null;
    },
  };
}

export type OutingService = ReturnType<typeof createOutingService>;
