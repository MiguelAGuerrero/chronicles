// @layer core
import { distanceM } from '../geo';
import type { LngLat } from '../types';
import { areaKey, type AlongTown, type TownRow } from './areas';
import { matches, type Candidate, type Want } from './candidates';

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

export type ReadState = 'none' | 'reading' | 'done' | 'failed';

/**
 * JP40: whether an opened row may say that no stop is planned in a taken town: only after the read finished, with at least one chip on
 * and none matching. Else the row says the read's state or nothing, and never what a town lacks (decision 0115).
 */
export function noStopHere(o: { read: ReadState; chipsOn: number; matched: number }): boolean {
  return o.read === 'done' && o.chipsOn > 0 && o.matched === 0;
}
