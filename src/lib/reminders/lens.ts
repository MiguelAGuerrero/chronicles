// @layer core
/**
 * The reminders list (specs/reminders-anywhere, RA3-RA5, RA11, RA14, RA24): the moments flagged "Remind me here", as the
 * owner asks for them. The only code that gathers moments by a reminder (RA17). It takes what it is given and reads
 * nothing: no position, no clock but `now`, and nothing about a reminder but whether it is live.
 */
import type { Recall } from '../discovery/types';
import { liveRecalls } from '../discovery/recall';
import type { MomentView } from '../resurface/types';

/**
 * Every kept moment whose reminder is live, oldest first by when the moment was kept, ties by id (RA3, RA4). A reminder
 * is read by the moment's own id, the key the viewer, the bell and the firing check use, so a moment is a row exactly
 * when its viewer says the reminder is set (RA24); a reminder on any other id makes no row. `hidden` holds the moments
 * waiting in the Undo window: they are out until Undo brings them back. Nothing about how often a reminder fires, or
 * has fired, or when it ends orders the list or marks a row (RA4, RA6): a reminder records no date it was flagged.
 * A row is the moment's own view, unchanged (RA5).
 */
export function reminderMoments(recalls: readonly Recall[], moments: readonly MomentView[], hidden: ReadonlySet<string>, now: number): MomentView[] {
  const live = new Set(liveRecalls([...recalls], now).map((r) => r.capture_id));
  return moments
    .filter((m) => live.has(m.id) && !hidden.has(m.id))
    .sort((a, b) => a.t - b.t || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
}

/**
 * Where the walker lands when Back from the viewer shows the list read again (RA11): the moment they were viewing if
 * it is still a row, else the row beside it: the next that is still there, else the previous; null when none is.
 */
export function landing(before: readonly string[], after: readonly string[], viewed: string): string | null {
  const here = new Set(after);
  if (here.has(viewed)) return viewed;
  const at = before.indexOf(viewed);
  if (at < 0) return after[0] ?? null;
  for (let i = at + 1; i < before.length; i++) if (here.has(before[i])) return before[i];
  for (let i = at - 1; i >= 0; i--) if (here.has(before[i])) return before[i];
  return null;
}

/**
 * Whether the viewer offers When I get there (RA12, RA14): for a moment with a fix, with no walk open (a walk's
 * destination is the walk's, NV23) and only once the keeper knows whether one is.
 */
export function canGoLater(o: { walkOpen: boolean; walkKnown: boolean; hasFix: boolean }): boolean {
  return o.walkKnown && !o.walkOpen && o.hasFix;
}
