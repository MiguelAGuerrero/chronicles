// @layer shell
// @instance: stores (lib/store) how the capture stack rides above the Explore sheet (`sheetRide`) and what the sheet draws on the walk's map (`sheetDraw`), set by the sheet while it is raised and cleared as it goes
import type { WalkMapProps } from '../../components/map/types';
import { createStore } from '../store';
import { NO_RIDE, type Ride } from './sheet';

/**
 * How far the walk screen's capture stack, Layers and pills ride above the strip while the sheet is up (XN5, XN15). `useStackLayout` reads it; only the
 * sheet writes it, and clears it as it unmounts, so the planner's stack and the ready screen's never keep a lift.
 */
export const sheetRide = createStore<Ride>(NO_RIDE);

/** The part of the walk map's props the sheet decides while it is raised (XN3, XN4): the selected area's points, ring and border, and the camera's fit. */
export type SheetDraw = Pick<WalkMapProps, 'areaPoints' | 'ring' | 'borders' | 'fitBounds' | 'fitKey' | 'fitPadding'>;

/** `null` while the sheet is down: the walk screen's merged map props are then `undefined`, so they never change (XN17). */
export const sheetDraw = createStore<SheetDraw | null>(null);
