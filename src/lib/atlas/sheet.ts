// @layer core
import { boundsOf, distanceM, type Bounds } from '../geo';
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
export function pillWords(raised: boolean): { label: string; expanded: boolean; icon: 'compass' | 'compass-outline' } {
  return raised ? { label: 'Close Explore', expanded: true, icon: 'compass' } : { label: 'Explore', expanded: false, icon: 'compass-outline' };
}

/** The inline card's top control, which closes the card back to the row (`Full-card.dc.html`: "Back to the row"); the tab's card says "Close". */
export const BACK_TO_ROW = 'Back to the row';

/** How far the card's body and footer keep from the screen's right edge: the capture column (its right inset and its width) and 16 pt, as the canvas draws. */
export function cardClearRight(p: { right: number; cap: number }): number {
  return p.right + p.cap + 16;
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

/** The edge buttons above the captures: the 16 lift, then `slots` 44 pt slots with 12 between. */
export const edgeReach = (slots: number): number => 16 + slots * 44 + (slots - 1) * 12;

/**
 * The edge column's real top while the sheet is up, in slots (YA5; the plan review's steward 1): Locate or Recenter (0), the frame button
 * (1), Walk me back (2) and the compass (3 above Walk me back, else 2); four while walking with Walk me back and the compass both drawn,
 * never fewer than the two the row always kept clear. `back` is Walk me back drawn (walking only), `turned` the compass drawn.
 */
export function sheetEdgeSlots(p: { frame: boolean; back: boolean; turned: boolean }): number {
  const top = Math.max(p.frame ? 1 : 0, p.back ? 2 : 0, p.turned ? (p.back ? 3 : 2) : 0);
  return Math.max(2, top + 1);
}

/** Two slots' reach, the least the row keeps clear: Locate or Recenter and the slot above it. */
export const EDGE_REACH = edgeReach(2);

/** The least a row can be: its grabber and header, so the cards peek and scroll inside it. */
export const MIN_ROW = 88;

/** The edge column's top while the sheet is up: under the pill's row, or 8 under the top column (a navigation bar, the journey bar, a notice). */
export function columnTop(p: { topClear: number; topColBottom: number | null }): number {
  return Math.max(p.topClear, p.topColBottom == null ? 0 : p.topColBottom + 8);
}

/**
 * The row's height (XN13, the owner's "The row gives"; explore-in-navigate audit 3): its content's, never so tall that the whole riding column above it
 * (the captures and the two edge slots) would meet the pill's row or the top column (a navigation bar, a notice, the pill under them); a short phone
 * scrolls the row inside.
 */
export function rowHeight(p: { contentH: number; screenH: number; barTop: number; topClear: number; topColBottom: number | null; edgeSlots?: number }): number {
  const top = columnTop(p);
  return Math.min(p.contentH, Math.max(MIN_ROW, p.screenH - p.barTop - top - STACK_REACH - edgeReach(p.edgeSlots ?? 2)));
}

/** The card's top at full height (XN14): the drawn 72 below the status bar, or below the top column's bottom (a navigation bar, the journey bar, a notice), 8 clear. */
export function fullTop(p: { insetsTop: number; topColBottom: number | null }): number {
  return Math.max(p.insetsTop + 72, (p.topColBottom ?? 0) + 8);
}

/** How the stack rides (XN5, XN15): at the row, its height above the strip; at full, where it always is, over the card, the edges covered and the pills over the footer. */
export type Ride = {
  up: boolean; lift: number; full: boolean; footer: number;
  /** The edge column's top from the screen's top (`columnTop`), which the sheet sets beside the ride: no slot stands above it (you-and-the-area audit 1). */
  top?: number;
};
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

/** How far the walker goes before the sheet's reads follow them (explore-in-navigate audit 1). */
export const HELD_M = 100;

/**
 * The position the sheet's atlas reads around (explore-in-navigate audit 1): the one it held, until the walker is 100 m from it, then the new fix. The
 * keeper publishes a new array per fix, and the reads restart on any new one: holding the old one itself, not a copy, keeps them running. The live fix is
 * still the walker's for the distances Walk to measures.
 */
export function heldFrom(held: LngLat | null, now: LngLat | null): LngLat | null {
  if (!now) return held;
  if (!held) return now;
  return distanceM(held, now) >= HELD_M ? now : held;
}

type Fit = [number, number, number, number];

/**
 * The walking map's fit (explore-in-navigate audit 2): the sheet's while it is up, else a route preview's, the range ring's, a waiting restore's (the
 * camera going back as the sheet was lowered), else none. Each has its own key; the map refits when the key changes, so the restore is kept only until
 * its fit lands (`restoreAfter`): left behind, the end of a preview flipped the key to it and refitted the map to the old view.
 */
export function walkFit(p: {
  draw: { bounds: Fit | null; key: number } | null;
  previewFit: Fit | null;
  previewKey: number;
  ringFit: Fit | null;
  ring: boolean;
  ringKey: number;
  restore: { bounds: Fit; key: number } | null;
}): { bounds: Fit | null; key: number } {
  if (p.draw) return p.draw;
  if (p.previewFit) return { bounds: p.previewFit, key: p.previewKey };
  if (p.ring) return { bounds: p.ringFit, key: p.ringKey };
  if (p.restore) return p.restore;
  return { bounds: null, key: p.ringKey };
}

/** The restore once the map reports a fit settled: gone when it is its own, kept otherwise. */
export function restoreAfter(restore: { bounds: Fit; key: number } | null, settledKey: number): { bounds: Fit; key: number } | null {
  return restore && restore.key === settledKey ? null : restore;
}

/**
 * One tap frames you and the selected area together (specs/you-and-the-area, YA2): one box around your position and the area's frame,
 * a neighborhood's ring frame, a town's border when known, else its frame (`frameM`). The screen fits it with its own padding.
 */
export function youAndArea(you: LngLat, area: AtlasArea, border: Bounds | null): Bounds {
  const own = (area.level === 'town' ? border : null) ?? boundsOf([area.at], frameM(area)) ?? [area.at[0], area.at[1], area.at[0], area.at[1]];
  return [Math.min(own[0], you[0]), Math.min(own[1], you[1]), Math.max(own[2], you[0]), Math.max(own[3], you[1])];
}

/**
 * Whether the button is drawn (YA1): only with something to frame, an area selected and your position known; never while the sheet's
 * card is open at full height (the edge column is under it) or while the tab's long-pressed spot is open (its card holds Locate's place).
 */
export function youAndAreaShown(p: { you: LngLat | null; selected: boolean; card: boolean; spot: boolean }): boolean {
  return !!p.you && p.selected && !p.card && !p.spot;
}

/** Its spoken name (YA5): what the tap will frame, in words. */
export const youAndAreaLabel = (name: string): string => `Show you and ${name}`;
