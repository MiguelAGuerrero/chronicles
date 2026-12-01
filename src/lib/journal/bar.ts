// @layer core
/**
 * What the sheet keeps free at its foot under the journal's toolbar (JN41, decision 0178; audit 40, 43;
 * chronicle-journal audit 63): the toolbar's own height and the messages that stand above it, both (tend tabs audit
 * 34; the owner's answer of Nov 18, decision 0208, in place of audit 62's taller of the two), plus, while the keyboard
 * is up, the room an iPhone keeps for its own row (`under`, never part of `barH`) and the keyboard's lift.
 */
export function footRoom(r: { barH: number; aboveH: number; under: number; lift: number }): number {
  return r.barH + r.aboveH + r.under + r.lift;
}

/**
 * How tall the field is drawn (fix reaction-panel-ground). One line while empty; in the toolbar as tall as its words up
 * to `max`; in the composer's sheet as tall as its words up to the room the sheet's body leaves it (`room`, measured; 0
 * until it is), never under one line, so a long entry scrolls inside its own area and never runs under the reactions or
 * the tools below it.
 */
export function fieldHeight(f: { chars: number; grown: number; inBar: boolean; room: number; min: number; max: number }): number {
  if (f.chars === 0) return f.min;
  if (f.inBar) return Math.min(f.max, f.grown);
  return f.room > 0 ? Math.min(f.grown, Math.max(f.min, f.room)) : f.grown;
}
