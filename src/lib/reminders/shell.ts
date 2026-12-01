// @layer shell
/**
 * The reminders list's shell (specs/reminders-anywhere, RA10, RA13, RA15, RA25): it reads, and it writes nothing. It reads
 * the reminders whole each time the list is shown, and whether a destination is already saved, so the menu can say
 * When I get there replaces it. Takes its effects as ports, so a Node test runs it over `fakePorts()`.
 */
import type { Recall } from '../discovery/types';
import { createNavStore } from '../nav/store/shell';
import type { Waypoint } from '../nav/types';
import type { Ports } from '../ports/types';

export function createReminders(p: Pick<Ports, 'db'>) {
  const nav = createNavStore(p);
  let seq = 0;
  return {
    /**
     * Every reminder as stored, or null when a newer read overtook this one (the newest read wins, RA10). A failed
     * read rejects: the screen says so, and never shows an empty list for it.
     */
    async read(): Promise<Recall[] | null> {
      const mine = ++seq;
      const all = await p.db.listRecalls();
      return mine === seq ? all : null;
    },
    /**
     * When I get there (RA12, reminders audit 1): keeps the place as Navigate's destination, and nothing else. False
     * when the write fails, so the viewer can say so and stay up instead of leaving with nothing kept.
     */
    async keepPlace(dest: Waypoint): Promise<boolean> {
      try {
        await nav.saveForLater(dest);
        return true;
      } catch {
        return false;
      }
    },
    /** Whether the drawer already holds a destination, which When I get there would replace (RA25). */
    async savedDestination(): Promise<boolean> {
      return (await nav.loadPendingDest()) != null;
    },
  };
}
