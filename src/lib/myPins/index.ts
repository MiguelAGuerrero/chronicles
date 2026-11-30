// @layer shell
// @instance: the walker's own pins, built from the app's ports and the Undo pill
import { deletions } from '../deletion';
import { ports } from '../ports';
import { createMyPins } from './shell';

/**
 * The app's pins (specs/pins): maps read `myPins.store`, the long press's card calls `place`, a pin's card `rename` and `remove`.
 * A remove waits in the Undo pill (decision 0113); once the pill stores it, the maps read again.
 */
export const myPins = createMyPins({ db: ports.db, clock: ports.clock, newId: ports.newId, deletions });

deletions.onCommitted((job) => {
  if (job.kind === 'pin') void myPins.refresh();
});
