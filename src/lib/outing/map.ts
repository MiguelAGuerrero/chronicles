// @layer core
import { boundsOf, distanceM, projector, type Bounds } from '../geo';
import type { LngLat } from '../types';
import type { Outing } from './plan';

/**
 * What the outing's map is given (QC24): the route and plain points for the stops. It has no field for a label, a name or a place's
 * kind, so nothing here can say what a stop is; the basemap's own labels are the map style's concern.
 */
export interface OutingMap {
  route: LngLat[] | null;
  /** The stops, plain and unlabelled. */
  pins: LngLat[];
  fit: Bounds | null;
}

export function outingMap(o: Outing | null): OutingMap {
  if (!o) return { route: null, pins: [], fit: null };
  return { route: o.path, pins: o.stops.map((s) => s.at), fit: boundsOf(o.path, 40) };
}

/** The scale row's height over the sheet: the scale bar's label and line, and the credits (i) beside them (tend map audit 50). */
export const SCALE_ROW_H = 28;
/** The room under the field over the map (its foot is about 58 px below the safe area) and around the frame's sides. */
const FIELD_ROOM = 64;
const SIDE = 24;

/**
 * The outing map's frame over its sheet (tend map 24, tend map audit 50): the scale bar and the credits (i) 12 px above
 * the sheet, and the journey framed below the field and above that row, so no stop lies under the bar or the (i).
 */
export function outingFrame(o: { sheetH: number; insetTop: number }): {
  padding: { top: number; right: number; bottom: number; left: number };
  scaleInset: { bottom: number; left: number };
} {
  const scaleBottom = o.sheetH + 12;
  return {
    padding: { top: o.insetTop + FIELD_ROOM, right: SIDE, bottom: scaleBottom + SCALE_ROW_H + 8, left: SIDE },
    scaleInset: { bottom: scaleBottom, left: 12 },
  };
}

/**
 * The sheet's height and the page's width a frame is made for (tend map audit 49): the ones the page has now, unless the
 * person moved the map by hand since this journey was framed (`hand`, for the content it was moved over), when the frame
 * keeps the ones it had then, so a change of the sheet never takes their move back.
 */
export function outingHeld(
  hand: { content: string; sheetH: number; width: number } | null,
  content: string,
  now: { sheetH: number; width: number },
): { sheetH: number; width: number } {
  return hand && hand.content === content ? { sheetH: hand.sheetH, width: hand.width } : now;
}

/**
 * What the outing map frames (tend map audit 52): what the journey asks (`useJourney`'s fit: the journey, or with a
 * destination and no journey yet the destination's town), or with neither, where you stand, so the page's subject shows
 * in the band above the sheet rather than whatever the map last showed.
 */
export function outingFrameBounds(o: { fit: Bounds | null; you: LngLat | null }): Bounds | null {
  if (o.fit) return o.fit;
  return o.you ? boundsOf([o.you], 250) : null;
}

/** JP19, JP41: what the Towns view adds to the map: one position per town and the band's rings. Positions only: no name, kind, count or state. */
export interface TownsLayer {
  towns: LngLat[];
  band: LngLat[][] | null;
}

const NO_TOWNS: TownsLayer = { towns: [], band: null };

/**
 * JP19, JP41: the band along the straight line from you to the destination, a ring of the given width either side, and the towns as
 * plain positions, only while the Towns view is open (`open`): closed, or with no position or destination, nothing is drawn.
 */
export function townsLayer(o: { open: boolean; from: LngLat | null; to: LngLat | null; towns: readonly LngLat[]; widthM: number }): TownsLayer {
  const from = o.from;
  if (!o.open || !from || !o.to) return NO_TOWNS;
  const proj = projector(from);
  const kx = proj([from[0] + 1, from[1]])[0];
  const ky = proj([from[0], from[1] + 1])[1];
  const [tx, ty] = proj(o.to);
  const len = Math.hypot(tx, ty) || 1;
  const nx = (-ty / len) * o.widthM;
  const ny = (tx / len) * o.widthM;
  const at = (x: number, y: number): LngLat => [from[0] + x / kx, from[1] + y / ky];
  const band: LngLat[] = [at(nx, ny), at(tx + nx, ty + ny), at(tx - nx, ty - ny), at(-nx, -ny)];
  return { towns: o.towns.map((t) => [t[0], t[1]] as LngLat), band: [band] };
}

/** JP46: how far apart two dots are drawn, in pixels: a dot is 10 px across with its edge, so nearer than this they overlap. */
export const DOT_APART_PX = 14;

/**
 * JP46: which of the dots are drawn so that none overlaps another: the first of a crowd stays, in the order given (the line's), and
 * the rest of it is left to the list. `minM` is the distance apart in metres at the zoom the map is framed at. Never none while there is
 * one.
 */
export function separateDots(points: readonly LngLat[], minM: number): number[] {
  const kept: number[] = [];
  for (let i = 0; i < points.length; i++) {
    if (kept.every((k) => distanceM(points[k], points[i]) >= minM)) kept.push(i);
  }
  return kept;
}

/**
 * JP46: the metres a pixel of the map as the Towns view frames it: the straight way from you to the destination fills the view, so its
 * longer side over the view's size. Always positive. The map frames the way, and a person can zoom after: the dots are kept apart for the
 * framing the view is made for.
 */
export function townsMetersPerPixel(o: { from: LngLat | null; to: LngLat | null; viewW: number; viewH: number }): number {
  if (!o.from || !o.to) return 1;
  const dx = distanceM(o.from, [o.to[0], o.from[1]]);
  const dy = distanceM(o.from, [o.from[0], o.to[1]]);
  return Math.max(1, dx / Math.max(1, o.viewW), dy / Math.max(1, o.viewH));
}

/**
 * JP45, OJ51: the faint line of the Towns view: none until a town is taken, then the one through the taken towns (`through`, you first and
 * the destination last), a town gone through included. With no position or no destination there is none.
 */
export function townsLine(o: { from: LngLat | null; to: LngLat | null; taken: boolean; through: readonly LngLat[] }): LngLat[][] {
  return o.from && o.to && o.taken ? [[...o.through]] : [];
}

/**
 * JP21: what the map frames while the Towns view is open: you, the taken towns and the destination, never the whole list because a
 * town was listed. With none taken, you and the destination.
 */
export function townsFit(o: { you: LngLat | null; dest: LngLat | null; taken: readonly LngLat[] }): Bounds | null {
  const pts = [o.you, ...o.taken, o.dest].filter((p): p is LngLat => !!p);
  return pts.length >= 2 ? boundsOf(pts, 60) : null;
}
