// @layer core
import type { Db } from './db/types';
import type { LngLat } from './types';

/** A fix newer than this, at the moment of a capture, places it at once (no wait for a new one). */
export const FRESH_FIX_MS = 15_000;

/** What the stamp needs of the live line (G20): see `Line` in rides.ts. */
export interface LineNow {
  sure: { at: LngLat; t: number } | null;
  paused: boolean;
  seen: boolean;
}

/**
 * A capture's stamp (moment stacks MS3; 0036): its time, its place if a fresh fix is at hand, and whether to ask
 * for one. A piece added to an open moment (`into`) takes no fix and carries no place: the moment's one place,
 * kept already, is its place.
 *
 * `place` is the key of the place whose card started the capture (capture-at-a-place CA2-CA4): the moment kept with
 * this stamp finds it. A piece never carries one (CA6): it joins its moment, never a place.
 *
 * With a live `line` (a capture on a recording walk; G20, AF1), the place is taken only from a corroborated fix under
 * 15 s old; with none, the capture is `held`: stamped with no place and asking for no one-shot read, placed once the
 * fixes agree (`placedNow`). A paused walk, a walk that has kept no fix, and a place's card are as without a line.
 */
export function stampFor(
  now: number,
  pos: { here: LngLat | null; lastFixAt: number | null; line?: LineNow },
  into: string | null,
  place: string | null = null,
): { t: number; at: LngLat | null; locate: boolean; into: string | null; place: string | null; held?: true } {
  if (into) return { t: now, at: null, locate: false, into, place: null };
  const line = pos.line;
  if (line && !line.paused && line.seen && place == null) {
    const at = line.sure && now - line.sure.t <= FRESH_FIX_MS ? line.sure.at : null;
    return at ? { t: now, at, locate: false, into: null, place } : { t: now, at: null, locate: false, into: null, place, held: true };
  }
  const at = pos.here && pos.lastFixAt != null && now - pos.lastFixAt <= FRESH_FIX_MS ? pos.here : null;
  return { t: now, at, locate: !at, into: null, place };
}

/**
 * Whether a capture with no fresh fix asks for a one-shot read (0036): an entry begun from the journal, the line's or a
 * page opened from the line, a note, photo or voice note (chronicle journal JN12, JN25; audit 7; fix note-page-place,
 * fix journal-capture-place; decisions 0303, 0304), reads none on a live walk, where the walk's own fixes or, at Stop,
 * its trace place it; the pencil anywhere else reads one, at its tap (NP1, S9). While the walk is `paused` the recorder
 * is stopped and nothing would place it but the pause's start, so it reads one too (the owner, 2026-12-14: "Paused
 * reads a location (Recommended)"; fix journal-capture-place audit 3).
 */
export function asksForFix(walk: string | null, fromJournal: boolean, paused = false): boolean {
  return !fromJournal || walk == null || paused;
}

/**
 * A capture kept into a walk that has ended (a memo the bar's Stop saved after the walk's snap; fix journal-capture-place
 * audit 1): the snap is a cache of where the walk's moments are and what it kept, so the walk is marked unsnapped and its
 * next replay snaps it again, placing the capture by its time; never patched (AGENTS.md, "Truth vs cache"). It only calls
 * the store it is given. Says whether it marked the walk.
 */
export async function keptAfterEnd(db: Pick<Db, 'getWalk' | 'updateWalk'>, walkId: string): Promise<boolean> {
  const w = await db.getWalk(walkId);
  if (!w || w.open || w.snapped_build == null) return false;
  await db.updateWalk(walkId, { snapped_build: null });
  return true;
}

/** The pin shown while a capture is made and unplaced: the last corroborated position when it is held (or none), else the newest fix. */
export function knownPlace(pos: { here: LngLat | null; line?: LineNow }, held: boolean): LngLat | null {
  return held ? pos.line?.sure?.at ?? null : pos.here;
}

/** The held captures of every walk, as each screen's hook sees them: walk id, then moment id, then the capture's time (G20, AF9). */
export type HeldBook = Map<string, Map<string, number>>;

/** A capture kept with no place, waiting for the line. */
export function holdIn(book: HeldBook, walk: string, id: string, t: number): void {
  const of = book.get(walk) ?? new Map<string, number>();
  of.set(id, t);
  book.set(walk, of);
}

/** A capture that is gone or placed. */
export function forgetIn(book: HeldBook, walk: string, id: string): void {
  const of = book.get(walk);
  if (!of) return;
  of.delete(id);
  if (!of.size) book.delete(walk);
}

/**
 * The walk's held captures the line now places (AF3): each at the corroborated fix nearest its time, once: a capture is
 * taken out of the book as it is chosen, so two screens never place it twice.
 */
export function placedNow(book: HeldBook, walk: string, placeAt: (t: number) => LngLat | null): { id: string; at: LngLat }[] {
  const out: { id: string; at: LngLat }[] = [];
  for (const [id, t] of [...(book.get(walk) ?? [])]) {
    const at = placeAt(t);
    if (!at) continue;
    forgetIn(book, walk, id);
    out.push({ id, at });
  }
  return out;
}

/**
 * Where a photo taken while a memo records goes (T44, decision 0233, amending NR10): with the memo, never where the
 * camera alone would put it (an open moment under Group captures, tend walk-screen audit 22). A memo begun for an open
 * moment takes the photo into that moment; a memo of its own has no moment yet, so the photo is kept as the moment,
 * finding the place the memo was begun for, and the memo joins it when saved (`memoJoins`). No memo: the camera's own.
 */
export function photoMidMemo(
  memo: { into?: string | null; place?: string | null } | null,
  into: string | null,
  place: string | null,
): { into: string | null; place: string | null } {
  if (!memo) return { into, place };
  return memo.into ? { into: memo.into, place: null } : { into: null, place: memo.place ?? null };
}

/**
 * The memo still recording, once a photo taken during it is kept in `momentId`: it is saved into that moment, as MS2's
 * `into` saves any piece. Its own fix, place and reply stay, so a moment gone meanwhile keeps it as a moment of its own
 * (UN11). A memo already going to a moment keeps it.
 */
export function memoJoins<S extends { into?: string | null }>(memo: S, momentId: string): S {
  return memo.into ? memo : { ...memo, into: momentId };
}
