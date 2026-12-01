// @layer core

/*
 * Which town's map is read next (specs/journey-pick JP9, JP43, JP48, JP49; OJ37). Only what a person asked for is read: the towns the
 * proposals look at (as today), the towns taken, the rows opened while the Towns view is open; never a row nobody opened. One at a time, in
 * that order. A read is never discarded for being asked something else: it lands and is kept, and what is no longer wanted is let go of
 * afterwards, oldest first, past a bound. A town is a key (`areaKey`). The effect that runs the queue is the hook's; these are its
 * decisions, with no clock and no state.
 */

/** How many reads are kept beyond what is wanted: the proposals' are eight at most (`AREA_RULES.readMax`), the rest are rows opened. */
export const HELD_MAX = 12;

/**
 * The keys wanted read, each once: the proposals', then the taken, then the opened. The rows opened are wanted only while the Towns view is
 * open (`viewOpen`): Back lets them go. A list of towns alone asks for nothing.
 */
export function wantedReads(w: { proposals: readonly string[]; taken: readonly string[]; opened: readonly string[]; viewOpen: boolean }): string[] {
  return [...new Set([...w.proposals, ...w.taken, ...(w.viewOpen ? w.opened : [])])];
}

export interface ReadsState {
  /** Read and kept. */
  held: ReadonlySet<string>;
  /** Being read now. */
  running: ReadonlySet<string>;
  /** Tried and failed: not asked again by itself; Try again clears it (`without`). */
  failed: ReadonlySet<string>;
}

/** The next key to read: the first wanted that is not held or failed, and nothing while one is running (one at a time). */
export function nextRead(wanted: readonly string[], s: ReadsState): string | null {
  if (s.running.size) return null;
  return wanted.find((k) => !s.held.has(k) && !s.failed.has(k)) ?? null;
}

/**
 * JP43: the reads to let go of, in the order they were made (`order`): the oldest that are not wanted, only down to `max` held; what is
 * wanted is never let go, however many.
 */
export function pruneHeld(order: readonly string[], keep: ReadonlySet<string>, max: number): string[] {
  const out: string[] = [];
  let over = order.length - max;
  for (const k of order) {
    if (over <= 0) break;
    if (!keep.has(k)) {
      out.push(k);
      over--;
    }
  }
  return out;
}

/**
 * JP49: whether Your way's road (and the proposals' reasons) must still wait: only for the reads they are made from, the proposals', the taken
 * towns' and the destination's. A row opened and still being read changes none of them, so it never makes the road wait or start again. A
 * failed read is held (a `null`), so it is not waited for.
 */
export function essentialReading(w: { proposals: readonly string[]; taken: readonly string[]; destKey: string | null }, held: Iterable<string>): boolean {
  const have = new Set(held);
  return [...w.proposals, ...w.taken, ...(w.destKey ? [w.destKey] : [])].some((k) => !have.has(k));
}

/** JP48: the keys among `keys` whose read failed (held as `null`): what the footer's Try again asks, and no other row's. */
export function failedAmong<T>(reads: Readonly<Record<string, T | null>>, keys: readonly string[]): string[] {
  return keys.filter((k) => k in reads && reads[k] === null);
}

/** JP48: the reads without one key: Try again asks that town again and no other. A new object; the old one is untouched. */
export function without<T>(reads: Readonly<Record<string, T>>, key: string): Record<string, T> {
  return Object.fromEntries(Object.entries(reads).filter(([k]) => k !== key));
}
