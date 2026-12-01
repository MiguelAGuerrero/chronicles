// @layer core
import { distanceM } from '../geo';
import type { LngLat } from '../types';
import { areaKey, type AlongTown, type Area, type TownRow } from './areas';
import { matches, type Candidate, type Want } from './candidates';
import { planJourneys, type AreaData, type Journey } from './journeys';
import type { OutingReason } from './plan';

/*
 * Pick your own journey, the decisions (specs/journey-pick): the rows of the list of towns on the way, what a town holds, the picks and
 * what changes them. A row is a town and how far away it is, and nothing about the town's history or what it holds until it is opened;
 * a pick is a key in a set the page keeps for itself and never stores. The core holds no word of a kind of place and no screen copy:
 * chips are handed in, and so is the name of a journey.
 */

/** JP4: a closed row, a plain line: the town, where it is and how far away in a straight line. No control, no state, no history. */
export interface ClosedRow {
  key: string;
  name: string;
  at: LngLat;
  awayM: number;
  /** The destination's own town: always in, never taken or left. */
  dest: boolean;
}

/** JP8, JP35: an opened row: what the town holds (chips, found or not) and, only with recorded outings to read it from, that it is new. */
export interface OpenedRow extends ClosedRow {
  isNew: boolean;
  offers: Want[];
}

/** JP1, JP7: the rows of the list: every town in the band in the line's order, the destination's town last. */
export function townRows(along: readonly AlongTown[], dest: TownRow, from: LngLat): ClosedRow[] {
  const row = (name: string, at: LngLat, isDest: boolean): ClosedRow => ({ key: areaKey({ at }), name, at, awayM: Math.round(distanceM(from, at)), dest: isDest });
  return [...along.map((t) => row(t.name, t.at, false)), row(dest.name, dest.at, true)];
}

/**
 * JP8, JP10: which of the chips a town holds, in the chips' own order, found or not (decision 0230 does not govern the outing). The
 * chips only: no place, no name, no count of how many places matched.
 */
export function offersOf(cands: readonly Candidate[], chips: readonly Want[]): Want[] {
  return chips.filter((w) => cands.some((c) => matches(w.match, c)));
}

/** JP35, JP8: a row opened. "New to you." is true only when there are recorded outings to read it from (OJ50). */
export function openRow(row: ClosedRow, o: { isNew: boolean; recorded: boolean; cands: readonly Candidate[]; chips: readonly Want[] }): OpenedRow {
  return { ...row, isNew: o.recorded && o.isNew, offers: offersOf(o.cands, o.chips) };
}

/** JP12: takes a town along or leaves it out; the destination's town is always in and is never toggled. A new set, the old one untouched. */
export function toggleTaken(taken: ReadonlySet<string>, key: string, destKey: string | null): Set<string> {
  const next = new Set(taken);
  if (key === destKey) return next;
  if (!next.delete(key)) next.add(key);
  return next;
}

export type PicksChange = 'dest' | 'reach' | 'width' | 'chips' | 'chains';

/** JP18: what is taken after a change. A new place, reach or width starts the look again; a change of chips or chains keeps the towns. */
export function picksAfter(change: PicksChange, taken: ReadonlySet<string>): ReadonlySet<string> {
  return change === 'chips' || change === 'chains' ? taken : new Set();
}

/** JP29: the Towns view is offered with a destination and at least one town besides the destination's; else it is a dead view. */
export function townsOffered(rows: readonly ClosedRow[], hasDest: boolean): boolean {
  return hasDest && rows.some((r) => !r.dest);
}

/**
 * JP20: the town a press on the map means: the nearest within `radiusM` of the press, else none. A press opens that row and takes nothing
 * along. Straight-line distance; the same rows as the list.
 */
export function townNear(rows: readonly ClosedRow[], at: LngLat, radiusM: number): string | null {
  let best: { key: string; d: number } | null = null;
  for (const r of rows) {
    const d = distanceM(r.at, at);
    if (d <= radiusM && (!best || d < best.d)) best = { key: r.key, d };
  }
  return best?.key ?? null;
}

export type ReadState = 'none' | 'reading' | 'read' | 'failed';

/**
 * JP40: whether an opened row may say that no stop is planned in a taken town: only after the read finished, with at least one chip on
 * and none matching. Else the row says the read's state or nothing, and never what a town lacks (decision 0115).
 */
export function noStopHere(o: { read: ReadState; chipsOn: number; matched: number }): boolean {
  return o.read === 'read' && o.chipsOn > 0 && o.matched === 0;
}

/**
 * JP15, JP23: the areas a person took, and the destination's, in the order of `rows` (the line's): the order they were taken in changes
 * nothing. With none taken, none: the destination alone is not a journey of one's own.
 */
export function takenAreas(rows: readonly Area[], taken: ReadonlySet<string>, destKey: string | null): Area[] {
  if (!rows.some((a) => taken.has(areaKey(a)))) return [];
  return rows.filter((a) => taken.has(areaKey(a)) || areaKey(a) === destKey);
}

/** JP23: the points a road is asked for: where you stand, then every town of the areas given in their order, chapter or not. */
export function wayPoints(origin: LngLat, areas: readonly Area[]): LngLat[] {
  return [origin, ...areas.filter((a) => a.name).map((a) => a.at)];
}

/** The id of Your way, the one leaning that holds every chip that is on. It is not a proposal and is never offered among them. */
export const YOURS = 'yours';

/** JP17: "Another like this" is offered on the proposals only: Your way is the person's own and has no other like it. */
export const canAnother = (journey: { leaning: string }): boolean => journey.leaning !== YOURS;

/** JP13: the one leaning of Your way: every chip that is on, under the name handed in (the words are the screen's). */
export function yoursLeaning(picked: readonly Want[], name: string): { id: string; name: string; chips: readonly string[] } {
  return { id: YOURS, name, chips: picked.map((w) => w.id) };
}

export interface YoursInput {
  /** Every area of the line with its read, in the line's order, the destination's last. */
  areas: readonly AreaData[];
  taken: ReadonlySet<string>;
  destKey: string | null;
  origin: LngLat | null;
  picked: readonly Want[];
  ceilingM: number;
  name: string;
}

/**
 * JP13, JP14: Your way, by the same `planJourneys` the proposals come from, over the taken towns and the destination's in the line's
 * order. A taken town that holds nothing of the chips is `through`, never a chapter (OJ44). With none taken there is none; with towns
 * taken and no stop anywhere, none and the reason of OJ22.
 */
export function planYours(i: YoursInput): { journey: Journey | null; reasons: OutingReason[] } {
  if (!i.areas.some((a) => i.taken.has(areaKey(a.area)))) return { journey: null, reasons: [] };
  const mine = i.areas.filter((a) => i.taken.has(areaKey(a.area)) || areaKey(a.area) === i.destKey);
  const r = planJourneys({
    areas: mine,
    origin: i.origin,
    picked: i.picked,
    leanings: [yoursLeaning(i.picked, i.name)],
    mixed: { id: `${YOURS}-mixed`, name: '' },
    ceilingM: i.ceilingM,
    toward: true,
    keep: i.taken,
  });
  return { journey: r.journeys[0] ?? null, reasons: r.reasons };
}
