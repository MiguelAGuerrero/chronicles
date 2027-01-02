// @layer shell
import { type Faced, facedAll } from './moment';
import type { CategoryId, Mark } from './discovery/types';
import { db } from './db';
import { exploredKey, passable, passedAlong, passFor, walkPassKey, type Kind } from './explore/explore';
import { decodeSpans, placesSpansKey } from './explore/placesSpans';
import { isNamedStreet } from './deletion/core';
import { loadSettings } from './explore/settings';
import { dwellsOf, splitAtGaps, type Bounds, smoothDwells, type PauseSpan } from './geo';
import { readTrace, rideRuns, smoothKept, timedRideRuns, traceDistances, withFilled } from './rides';
import type { TimedRun } from './replay';
import { walkBounds } from './finish';
import { fillsOf, walkStretches, type Stretch } from './gaps';
import { untilEnd } from './quietEnd/core';
import type { Gap } from './gaps/infer';
import type { LngLat, Pause, StreetSegment, TracePoint, Walk, WalkSummary } from './types';

export interface ReplayData {
  walk: Walk;
  /** Walked and ridden fixes, in time order: the dot follows these. */
  fixes: TracePoint[];
  /** Walked fixes only, and where they break (pauses and rides): the solid trace. */
  walkedFixes: TracePoint[];
  breaks: PauseSpan[];
  pauses: Pause[];
  /** The solid, walked trace. */
  runs: LngLat[][];
  /** Each ride, drawn dashed (R5), with times for drawing it as the dot goes. */
  rideRuns: LngLat[][];
  rideTimed: TimedRun[];
  /** Each ride's first and last fix, for the replay's clock (R10). */
  rides: { t0: number; t1: number }[];
  /** Ridden distance, from the trace: a summary written before rides has none (R6). */
  rideM: number;
  captures: Faced[];
  bounds: Bounds | null;
  /** Walked segments, ordered by when the trace first reached them. */
  walked: (StreetSegment & { first_t: number })[];
  fog: StreetSegment[];
  summary: WalkSummary | null;
  /** Places this walk found, each with its capture (E11): explore's finds, and marks found before explore. */
  found: { capture_id: string; name: string; category: CategoryId; generic: boolean; kind?: Kind }[];
  /** Places named on this walk (within 60 m) but not captured, for the card's low (E11), with where and when (RR15); none on a quiet walk. */
  passed: { name: string; generic: boolean; at: LngLat; t: number }[];
  /** Named streets this walk was the first down, in the order walked, for the card's clause (tabs audit U13). */
  newStreets: string[];
  /** Stretches across gaps (Filling gaps): filled and kept ones are already in the trace; offered ones are drawn faint. */
  stretches: Stretch[];
  /** Every gap worth reading, with a stretch or not (GW1, GW2). */
  gaps: Gap[];
  /** Standstills (0010), from arriving to leaving: in `fixes` as their two ends only. */
  stays: { t0: number; t1: number }[];
}

/**
 * Everything the replay draws. `summary` is null until the walk has been snapped.
 * With `readGaps`, a gap's streets are read from the network (Filling gaps, G8);
 * without, only what this session already inferred, so the walk opens from the
 * device first.
 */
export async function loadReplay(walkId: string, opts: { readGaps?: boolean } = {}): Promise<ReplayData | null> {
  const walk = await db.getWalk(walkId);
  if (!walk) return null;
  // Standstills are drawn and replayed as a still dot, not GPS jitter.
  const pauses = await db.getPauses(walkId);
  const stills = await db.getStills(walkId).catch(() => []);
  // Up to its end: readings after a walk ended where it went quiet stay stored, never drawn (QE5, decision 0272).
  const points = untilEnd(await db.getPoints(walkId), walk.ended_at);
  const plain = readTrace(points, walk.started_at, pauses, stills);
  // Filled and kept stretches are walked trace; offered ones are drawn apart, faint (G6, G11).
  const { stretches, gaps } = await walkStretches(walkId, plain, { read: !!opts.readGaps }).catch(() => ({ stretches: [] as Stretch[], gaps: [] as Gap[] }));
  const fills = fillsOf(stretches);
  const tr = withFilled(plain, fills);
  const fixes = smoothKept(tr);
  const walkedFixes = smoothDwells(tr.walked);
  // The stands the smoothing keeps as their two ends, so the replay knows them from a gap (replay-rhythm audit 5).
  const stays = dwellsOf(tr.walked).map((d) => ({ t0: d.t0, t1: d.t1 }));
  const captures = await db.getMoments(walkId).then(facedAll);
  // The view takes in the rides; streets and fog are only where you walked (R7).
  const bounds = walkBounds(fixes);
  const streetBounds = walkBounds(walkedFixes);
  const segments = streetBounds ? await db.getSegmentsIn(streetBounds) : [];
  const visited = await db.getVisited(walkId);
  const byId = new Map(segments.map((s) => [s.id, s]));
  const visitedIds = new Set(visited.map((v) => v.segment_id));
  const walked = visited
    .map((v) => {
      const s = byId.get(v.segment_id);
      return s ? { ...s, first_t: v.first_t } : null;
    })
    .filter((s): s is StreetSegment & { first_t: number } => s != null)
    .sort((a, b) => a.first_t - b.first_t);
  const summary = await db.getSummary(walkId);
  // Marks found before explore stay in their walks' replays (E14).
  const marks = await db.listMarks(walkId).catch(() => [] as Mark[]);
  const finds = await db.listFinds(walkId).catch(() => []);
  const found = [
    ...marks.filter((x) => x.state === 'found' && x.capture_id).map((x) => ({ capture_id: x.capture_id!, name: x.name, category: x.category, generic: x.generic })),
    ...finds.map((f) => ({ capture_id: f.capture_id, name: f.name, category: f.category, generic: f.generic, kind: f.kind })),
  ];
  // What it passed without stopping (E11, audit 9): only once it was exploring, only kinds shown, minus its own finds.
  let passed: ReplayData['passed'] = [];
  const explored = await db.getMeta(exploredKey(walkId)).catch(() => null);
  // A walk since decision 0234 counts passes only within the spans Places was on (MD9); one before it, from `explored:` on.
  const spansRaw = await db.getMeta(placesSpansKey(walkId)).catch(() => null);
  const spans = spansRaw ? decodeSpans(spansRaw) : undefined;
  if (streetBounds && (explored || spans)) {
    // '1' from before the audit: count from the start.
    const since = Number(explored) > 1 ? Number(explored) : 0;
    const hidden = (await loadSettings().catch(() => null))?.hidden ?? new Set<Kind>();
    // PD22: a place its area's list has dropped since this walk ended is still one it passed.
    const items = passable(await db.checklistItemsIn(streetBounds, { gone: true }).catch(() => []), walk.ended_at);
    const passM = passFor(await db.getMeta(walkPassKey(walkId)).catch(() => null));
    passed = passedAlong({
      items, since, spans, hidden, passM,
      // Riding past names nothing (R12).
      fixes: walkedFixes.map((p) => ({ at: [p.lon, p.lat] as LngLat, t: p.t })),
      foundHere: new Set(finds.map((f) => f.key)),
    });
  }
  // The streets first walked here, as the summary counts them (named, none walked on an earlier walk).
  const earlier = await db.streetKeysBefore(walk.started_at).catch(() => null);
  const newStreets = earlier
    ? [...new Set(visited.filter((v) => isNamedStreet(v.street_key) && !earlier.has(v.street_key)).sort((a, b) => a.first_t - b.first_t).map((v) => v.street_key))]
        .map((k) => k.slice('name:'.length))
    : [];
  return {
    found,
    passed,
    newStreets,
    stretches,
    gaps,
    walk,
    fixes,
    walkedFixes,
    breaks: tr.breaks,
    pauses,
    runs: splitAtGaps(walkedFixes, 60_000, tr.breaks),
    rideRuns: rideRuns(tr),
    rideTimed: timedRideRuns(tr),
    rides: tr.rides.map((r) => ({ t0: r.t0, t1: r.t1 })),
    rideM: traceDistances(tr).rideM,
    captures,
    bounds,
    walked,
    fog: segments.filter((s) => !visitedIds.has(s.id)),
    summary,
    stays,
  };
}

export { suggestTitle } from './walkTitle';
export { formatCaptures, formatDistance, formatDuration, formatElapsed } from './format';
