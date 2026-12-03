// @layer core
// When the app returns to the front it asks its own host for a new service worker, quietly (specs/offline-shell KS11, decision 0283).
// A Home Screen app a phone keeps alive for days is not reloaded, so a deploy would not reach it; the browser's own check runs on a
// navigation, and this adds one on a return, at most once in a while so a person flicking between apps costs the host nothing.

/** The least time between two asks: a return inside it asks nothing. */
export const UPDATE_ASK_MIN_MS = 5 * 60_000;

/** Whether a return at `now` asks, given when the last ask was (`null` for none). A clock that went backwards does not ask. */
export function shouldAskForUpdate(lastAskedAt: number | null, now: number): boolean {
  if (lastAskedAt === null) return true;
  if (now < lastAskedAt) return false;
  return now - lastAskedAt >= UPDATE_ASK_MIN_MS;
}
