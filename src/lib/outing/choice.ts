// @layer core
import { distanceM } from '../geo';
import { GET_THERE_M } from '../startPlan';
import type { LngLat } from '../types';

/**
 * What Start does for a journey's first chapter (OF2, OF3; decision 0274, amending 0121's far ask and DO6 on this page): with a fix
 * within `GET_THERE_M` of it, the way on foot is routed as it was (`foot`). A named first town with no fix, or past it, begins the
 * session where you are with the whole journey as its plan and no way on foot (`drive`): the ride is recorded inside it and the bar
 * carries the towns (OJ28, DO7); a near town with no fix takes this path too, and the way is offered on arrival, never routed for
 * you. An outing around here with no fix has nothing to begin from and starts nothing (`none`): the page's position line says why.
 */
export function startFor(o: { at: LngLat | null; first: LngLat; named: boolean }): 'foot' | 'drive' | 'none' {
  if (o.named && (!o.at || distanceM(o.at, o.first) > GET_THERE_M)) return 'drive';
  return o.at ? 'foot' : 'none';
}

/**
 * Whether Start reads the position once more before it begins (OF3): not when the page already knows it has none, so Start
 * begins at once and the session records from its first fix; in any other state the page asks for a fresh one, as before
 * (decision 0273, audit 1).
 */
export const startReads = (state: 'finding' | 'here' | 'earlier' | 'none'): boolean => state !== 'none';
