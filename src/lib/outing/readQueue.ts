// @layer core

/*
 * Which town's map is read next (specs/journey-pick JP9; OJ37). Only what a person asked for is read: the towns the proposals look at (as
 * today), the towns taken, the rows opened; never a row nobody opened. One at a time, in that order, and a read that is no longer wanted is
 * stopped. A town is a key (`areaKey`). The effect that runs the queue is the hook's; these are its decisions, with no clock and no state.
 */

/** The keys wanted read, each once: the proposals', then the taken, then the opened. A list of towns alone asks for nothing. */
export function wantedReads(w: { proposals: readonly string[]; taken: readonly string[]; opened: readonly string[] }): string[] {
  return [...new Set([...w.proposals, ...w.taken, ...w.opened])];
}

export interface ReadsState {
  /** Read and kept. */
  held: ReadonlySet<string>;
  /** Being read now. */
  running: ReadonlySet<string>;
  /** Tried and failed: not asked again by itself; Try again clears it (the caller removes the key). */
  failed: ReadonlySet<string>;
}

/** The next key to read: the first wanted that is not held or failed, and nothing while one is running (one at a time). */
export function nextRead(wanted: readonly string[], s: ReadsState): string | null {
  if (s.running.size) return null;
  return wanted.find((k) => !s.held.has(k) && !s.failed.has(k)) ?? null;
}

/** The reads running that are no longer wanted: the destination, the width or the page changed, so they are stopped. */
export function staleReads(wanted: readonly string[], running: ReadonlySet<string>): string[] {
  const keep = new Set(wanted);
  return [...running].filter((k) => !keep.has(k));
}
