// @layer shell
import type { Ports } from '../ports/types';
import { createStore } from '../store';
import type { LngLat } from '../types';
import { newPin, pinName, PIN_FAILED, RENAME_FAILED, SPOT_PINNED, tooCloseToKeep, type StoredPin } from './core';

/** A waiting delete handed to the Undo pill (decision 0113): data, never a closure, so a killed app stores it at the next launch. */
export interface PinDeleteJob {
  kind: 'pin';
  ids: string[];
  spec: { type: 'pin'; pinId: string };
}

export type PlaceResult = { ok: true; pin: StoredPin; said: string } | { ok: false; words: string | null };
export type RenameResult = { ok: true } | { ok: false; words: string };

export interface PinsState {
  /** Every pin kept, oldest first; replaced (never mutated) each time it is read again. */
  pins: StoredPin[];
}

/**
 * The walker's own pins (specs/pins, PN1, PN17, PN20, PN21, PN24): keeps a pressed point, renames it, hands a remove to the
 * Undo pill, and tells the maps when it changed. Nothing is read until a map asks (`refresh`), nothing is written but by the
 * walker's tap, and nothing here reads a place, a route, a clock for anything but the time a pin is set, or a location.
 * A save is one at a time, so a second tap while it runs keeps no second pin (PN1).
 */
export function createMyPins(p: Pick<Ports, 'db' | 'clock' | 'newId'> & { deletions: { schedule(job: PinDeleteJob): void; hidden(): ReadonlySet<string>; dismiss(): Promise<void> } }) {
  const store = createStore<PinsState>({ pins: [] });
  const listeners = new Set<() => void>();
  let saving: Promise<PlaceResult> | null = null;

  const list = (): Promise<StoredPin[]> => p.db.listPins();

  /** Reads the pins again and tells everyone who listens; a failed read leaves what is shown as it is. */
  async function refresh(): Promise<void> {
    try {
      store.set({ pins: await list() });
    } catch {
      return;
    }
    for (const l of [...listeners]) l();
  }

  async function keep(at: LngLat): Promise<PlaceResult> {
    try {
      // Two pins are never kept within the pin group distance at the map's closest zoom (PN28): the press would have opened that pin's card.
      const stored = await list();
      const waiting = p.deletions.hidden();
      // A pin waiting in Undo is already gone from every map: a pin placed on its spot is a new one, and the removal is stored now, with
      // no pill, toast or line of its own (the owner, Nov 30: "just auto undo, auto dismissed the undo", pins audit 4).
      if (stored.some((x) => waiting.has(x.id) && tooCloseToKeep(at, [x]))) await p.deletions.dismiss();
      const live = (await list()).filter((x) => !waiting.has(x.id));
      if (tooCloseToKeep(at, live)) return { ok: false, words: null };
      const pin = newPin(p.newId(), at, p.clock.now());
      await p.db.addPin(pin);
      await refresh();
      return { ok: true, pin, said: SPOT_PINNED };
    } catch {
      // Nothing half-written: a failed add leaves no row (PN21).
      return { ok: false, words: PIN_FAILED };
    }
  }

  return {
    store,
    refresh,
    list,
    /** Keeps a pressed point as a pin with no name; the same call while one is being kept returns that one (PN1). */
    place(at: LngLat): Promise<PlaceResult> {
      if (saving) return saving;
      saving = keep(at).finally(() => {
        saving = null;
      });
      return saving;
    },
    /** The walker's own words for a pin; empty clears it (PN19). A failure keeps the old name and says so (PN21). */
    async rename(id: string, raw: string): Promise<RenameResult> {
      try {
        await p.db.renamePin(id, pinName(raw));
        await refresh();
        return { ok: true };
      } catch {
        return { ok: false, words: RENAME_FAILED };
      }
    },
    /** Hands the remove to the Undo pill: the pin hides at once on every map and is stored when the pill lets go (PN20). */
    remove(id: string): void {
      p.deletions.schedule({ kind: 'pin', ids: [id], spec: { type: 'pin', pinId: id } });
    },
    /** Told after a pin was kept, renamed or its delete was stored; returns what stops listening. */
    onChange(cb: () => void): () => void {
      listeners.add(cb);
      return () => {
        listeners.delete(cb);
      };
    },
  };
}

export type MyPins = ReturnType<typeof createMyPins>;
