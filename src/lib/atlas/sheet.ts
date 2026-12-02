// @layer core
import type { Bounds } from '../geo';
import type { LngLat } from '../types';
import { areaPins, ATLAS_RULES, townReachM, type AreaPin, type AtlasArea, type Listed } from './atlas';
import { rowOf } from './carousel';
import { metresPerPx } from './waitingPins';

/**
 * Explore as a sheet over the walk's own map (specs/explore-in-navigate, XN1-XN17, decision 0258): the decisions, pure. The view
 * (`components/walk/ExploreSheet.tsx`, `useExploreSheet`) draws them; the walk screen (`app/walk.tsx`) hosts them.
 */

/** The sheet: raised or not, and the area whose card is open in it (the sheet is then at full height). */
export type SheetState = { raised: boolean; card: string | null };
export const DOWN: SheetState = { raised: false, card: null };

export type SheetEvent = 'pill' | 'back' | 'escape' | 'pull' | 'lower' | 'close-card' | { open: string };

/**
 * What happens to the sheet (XN1, XN12). Only the pill raises it: nothing else does, and a card opens only in a raised one. A second
 * tap, Back, Escape and a pull lower it, the card first; `lower` is the walk screen going (Minimize, a tab, a page over it).
 */
export function sheetStep(s: SheetState, e: SheetEvent): SheetState {
  if (typeof e === 'object') return s.raised ? { raised: true, card: e.open } : s;
  switch (e) {
    case 'pill':
      return s.raised ? DOWN : { raised: true, card: null };
    case 'back':
    case 'escape':
    case 'pull':
      return !s.raised ? s : s.card ? { raised: true, card: null } : DOWN;
    case 'close-card':
      return s.raised ? { raised: true, card: null } : s;
    case 'lower':
      return DOWN;
  }
}

/** What Back or Escape does to the sheet itself: the card's own handler closes a card, so only a sheet with none is lowered here. */
export function backDoes(s: SheetState): 'close-card' | 'lower' | 'none' {
  return !s.raised ? 'none' : s.card ? 'close-card' : 'lower';
}

/** The row's height, or full for an area's card (XN6). */
export function sheetHeight(s: SheetState): 'row' | 'full' {
  return s.card ? 'full' : 'row';
}

/** The pill's spoken name and its `aria-expanded` (XN1). */
export function pillWords(raised: boolean): { label: string; expanded: boolean } {
  return raised ? { label: 'Close Explore', expanded: true } : { label: 'Explore', expanded: false };
}

/**
 * The pill is dead only while the sheet is down and something else holds the screen (a route found or previewed, a gap's way drawn, the
 * walk stopping); raised, it always lowers (J8, steward 7): those states lower the sheet instead.
 */
export function pillDisabled(p: { raised: boolean; held: boolean }): boolean {
  return !p.raised && p.held;
}

/** Where the walk screen's layers stand, by `zIndex` (steward 8): the sheet over the cards, the drawer and Layers; the stack and the pills over it. */
export const Z_ORDER = { cards: 2, drawer: 3, layers: 3, sheet: 4, aboveSheet: 5, quietAsk: 5, gapDraw: 6 } as const;

/** What the sheet's row is made of (XN2): the tab's order over the sheet's places; with no position, nothing is "here" and no distance is said. */
export function sheetRow(p: { neighborhoods: Listed[]; towns: Listed[]; townsListed: boolean; position: 'here' | 'earlier' | 'none' }): Listed[] {
  const around = (l: Listed[]): Listed[] =>
    p.position === 'none' ? l.map((x) => ({ ...x, here: false, unplaced: true })) : p.position === 'earlier' ? l.map((x) => ({ ...x, here: false })) : l;
  return rowOf({ ownTown: null, neighborhoods: around(p.neighborhoods), towns: around(p.towns), townsListed: p.townsListed });
}

/**
 * What the walk's map draws for the selected area (XN3): a neighborhood's ring, a town's tinted border (`litKey`), and the points of one level with
 * the selected one named, never another.
 */
export function sheetMap(p: { shown: Listed[]; selected: string | null }): { ring: { center: LngLat; radiusM: number } | null; litKey: string | null; pins: AreaPin[] } {
  const sel = p.shown.find((l) => l.area.key === p.selected) ?? null;
  return {
    ring: sel && sel.area.level === 'neighborhood' ? { center: sel.area.at, radiusM: ATLAS_RULES.ringM } : null,
    litKey: sel && sel.area.level === 'town' ? sel.area.key : null,
    pins: areaPins(p.shown, p.selected, false),
  };
}

/** How much ground a selected area frames around its point (XN4): a neighborhood's ring, a town's reach as the tab frames a town's page. */
export function frameM(area: AtlasArea): number {
  return area.level === 'town' ? townReachM(area) * 0.6 : ATLAS_RULES.ringM;
}

/** Whether the walk map follows the walker (XN4): never while the sheet is up; lowered, as it was. */
export function followWhile(p: { raised: boolean; following: boolean }): boolean {
  return !p.raised && p.following;
}

/**
 * Where the map was, as bounds a fit can go back to (XN4, J5): the saved camera's ground as the fit will see it. A fit places its bounds inside the
 * map's padding, so the bounds are the padded rectangle's ground, centred where the padded rectangle's middle falls, and the camera's centre ends up
 * at the canvas's middle again. Within a zoom level of the camera it was, not the camera itself: the renderers expose a fit and a point, no set-camera.
 */
export function viewBounds(
  cam: { center: LngLat; zoom: number },
  size: { width: number; height: number },
  pad: { top: number; right: number; bottom: number; left: number } = { top: 0, right: 0, bottom: 0, left: 0 },
): Bounds | null {
  const availW = size.width - pad.left - pad.right;
  const availH = size.height - pad.top - pad.bottom;
  if (size.width <= 0 || size.height <= 0 || availW <= 0 || availH <= 0) return null;
  const mpp = metresPerPx(cam.zoom, cam.center[1]);
  // The padded rectangle's middle, from the canvas's middle (right and down are positive).
  const dx = (pad.left - pad.right) / 2;
  const dy = (pad.top - pad.bottom) / 2;
  const lat = cam.center[1] - (dy * mpp) / 111320;
  const lon = cam.center[0] + (dx * mpp) / (111320 * Math.cos((lat * Math.PI) / 180));
  const halfLat = (availH * mpp) / 2 / 111320;
  const halfLon = (availW * mpp) / 2 / (111320 * Math.cos((lat * Math.PI) / 180));
  return [lon - halfLon, lat - halfLat, lon + halfLon, lat + halfLat];
}

/** From the screen's top: the pill's row (the status bar, the 4 px gutter, the 44 pt pill, 8 px) is the first thing the sheet and the stack keep clear of (XN13). */
export const topClear = (insetsTop: number): number => insetsTop + 4 + 44 + 8;

/** The stack's reach above its own slot: 12 to the strip, three 56 pt buttons with 12 between, 12 above (`components/walk/layout.ts`: CAP 56, STACK_GAP 12). */
export const STACK_REACH = 12 + 3 * 56 + 2 * 12 + 12;

/**
 * The row's height (XN13, the owner's "The row gives"): its content's, never so tall that the capture stack riding above it would meet the pill's
 * row; a short phone scrolls the row inside.
 */
export function rowHeight(p: { contentH: number; screenH: number; barTop: number; topClear: number }): number {
  return Math.max(0, Math.min(p.contentH, p.screenH - p.barTop - p.topClear - STACK_REACH));
}

/** The card's top at full height (XN14): the drawn 72 below the status bar, or below the top column's bottom (a navigation bar, the journey bar, a notice), 8 clear. */
export function fullTop(p: { insetsTop: number; topColBottom: number | null }): number {
  return Math.max(p.insetsTop + 72, (p.topColBottom ?? 0) + 8);
}

/** How the stack rides (XN5, XN15): at the row, its height above the strip; at full, where it always is, over the card, the edges covered and the pills over the footer. */
export type Ride = { up: boolean; lift: number; full: boolean; footer: number };
export const NO_RIDE: Ride = { up: false, lift: 0, full: false, footer: 0 };
export function ride(p: { raised: boolean; card: boolean; rowH: number; footer: number }): Ride {
  if (!p.raised) return NO_RIDE;
  return p.card ? { up: true, lift: 0, full: true, footer: p.footer } : { up: true, lift: p.rowH, full: false, footer: 0 };
}

/**
 * What the card's Walk to does here (XN6; the owner's Silent 6 and 7): with a walk open it routes the walk at once, asks nothing and offers no "When I
 * get there"; on the ready screen a near place with a fresh fix sets the destination, a far or aged one asks as the tab does (0121): Walk now starts in
 * place with it, When I get there sets it.
 */
export function destinationFor(p: { walkOpen: boolean; choice: 'start' | 'ask' | 'far' }): { askFirst: boolean; walk: 'route' | 'set' | 'start-here'; later: boolean } {
  if (p.walkOpen) return { askFirst: false, walk: 'route', later: false };
  return p.choice === 'start' ? { askFirst: false, walk: 'set', later: true } : { askFirst: true, walk: 'start-here', later: true };
}

/** The row's one status card (XN11), in the Explore tab's own words, when there is no area to show. */
export function statusWords(p: { hasPosition: boolean; listing: boolean; offline: boolean }): string {
  if (!p.hasPosition) return 'Find where you are to see the areas around you.';
  if (p.listing) return 'Reading the map around you…';
  if (p.offline) return 'Couldn’t read the map. It will try again in a moment.';
  return 'No towns are named on the map here.';
}
