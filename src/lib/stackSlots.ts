// @layer core
/**
 * The walk screen's edge slots and the Layers button's corner (fix layers-corner). Pure, so `npm test`
 * covers them; `components/walk/layout.ts` places everything from these.
 */

/** Edge slots in the right column above the captures, from the bottom up. The Layers button is not one: it sits in the left corner. */
export type EdgeSlot = 'locate' | 'back' | 'compass';
/** No gap where the unwalked-streets button was (decision 0222, WB2): the ready screen's compass sits in `back`, above Locate. */
export const EDGE_INDEX: Record<EdgeSlot, number> = { locate: 0, back: 1, compass: 2 };

/** The column's slots with the Explore sheet up (specs/you-and-the-area, YA1): "Show you and <the area>" (`frame`) beside the rest. */
export type ColumnSlot = EdgeSlot | 'frame';

/**
 * An edge slot's index (YA1): with the sheet down, `EDGE_INDEX`; with it up, the button that frames you and the selected area sits
 * right above Locate's slot (Locate on the ready screen, Recenter on the walk, drawn or not), and Walk me back and the compass step
 * one slot up for as long as the sheet is up, so the column does not shift as a selection or a fix comes and goes.
 */
export function edgeIndex(slot: ColumnSlot, sheetUp: boolean): number {
  if (slot === 'frame') return 1;
  return EDGE_INDEX[slot] + (sheetUp && slot !== 'locate' ? 1 : 0);
}

/**
 * Where a slot stands when only `fits` slots fit under the pill's row (YA5; the plan review's steward 1): in the column while it fits;
 * past it, in a second column to its left (a third past that), filled from the top slot down, so nothing goes under the pill's row
 * and no two buttons share a place. At 320 x 568 with the sheet up two slots fit: Walk me back and the compass stand beside them.
 */
export function edgePlace(index: number, fits: number): { index: number; col: number } {
  const n = Math.max(1, fits);
  if (index < n) return { index, col: 0 };
  const k = index - n;
  return { index: n - 1 - (k % n), col: 1 + Math.floor(k / n) };
}

/** The Explore tab's column above Locate (which sits at 8), as bottoms: a 44 pt button and 12 between. */
const TAB_LOCATE = 8;
const TAB_STEP = 44 + 12;

/** The tab's column's right inset, and how far a column beside it stands. */
const TAB_RIGHT = 12;

/**
 * The Explore tab's edge column (YA1; the owner's "Steady once selected", Dec 14): whenever an area is selected and Locate is in the
 * column, the slot right above Locate is the frame button's, whether it is drawn or not (it waits on your dot), and the compass and
 * Move map step one slot up; so they hold their place when the position arrives after a selection. Otherwise the column as it was.
 * `fits` is how many slots the map's height holds under the Layers button (YA5): on a short phone the slots past it stand in a
 * column to the left (`edgePlace`), so Move map never goes off the map's top. Bottoms and right insets.
 */
export function exploreColumn(p: { selected: boolean; locate: boolean; fits?: number }): {
  frame: number; compass: number; moveMap: number; frameRight: number; compassRight: number; moveMapRight: number;
} {
  const lift = p.selected && p.locate ? 1 : 0;
  const at = (index: number) => {
    const placed = edgePlace(index, p.fits ?? 4);
    return { bottom: TAB_LOCATE + placed.index * TAB_STEP, right: TAB_RIGHT + placed.col * TAB_STEP };
  };
  const frame = at(1);
  const compass = at(1 + lift);
  const moveMap = at(2 + lift);
  return { frame: frame.bottom, compass: compass.bottom, moveMap: moveMap.bottom, frameRight: frame.right, compassRight: compass.right, moveMapRight: moveMap.right };
}

/** What a fit of you and the area keeps clear of your dot beside a button (you-and-the-area audit 2): 8, and the dot's 9 (7 and a 2 px ring) rounded up. */
export const DOT_CLEAR = 8 + 12;

/** The tab's fit of you and the area pads its right side by this (audit 2): the widest column drawn, its 44 pt button, and clear of your dot. */
export function exploreClearRight(c: { frameRight: number; compassRight: number; moveMapRight: number }): number {
  return Math.max(TAB_RIGHT, c.frameRight, c.compassRight, c.moveMapRight) + 44 + DOT_CLEAR;
}

/** How many of the tab's edge slots the map's height holds: from Locate's 8 up to 12 under the Layers button at the map's top. */
export function exploreFits(mapH: number, topInset: number): number {
  return Math.max(1, Math.floor((mapH - TAB_LOCATE - (topInset + 8 + 44 + 12) + 12) / TAB_STEP));
}

/** The row of cards under the tab's map on the web at the default text size (measured at 320 x 568, 375 x 667, 320 x 700 and 390 x 844: 300), and its 1 px line. */
const CARD_ROW = 300 + 1;

/**
 * The tab's slots for its screen (you-and-the-area audit 3): counted for the row of cards from the first frame, so Move map and the compass do not
 * jump columns as the cards arrive under a status card and the press hint; a row taller than that (larger text) is read from the map's own height.
 */
export function exploreFitsOn(p: { mapH: number; screenH: number; topInset: number }): number {
  return exploreFits(Math.min(p.mapH, p.screenH - CARD_ROW), p.topInset);
}

/** The gap between the Layers button and what sits above it (the pills). */
const CORNER_GAP = 8;

export type Corner = { left: number; bottom: number; top: number };

/**
 * The Layers button's place (ML3): the bottom-left corner, above the scale bar, so the navigation bar at the top
 * never reaches it and its panel opens upward over open map. Distances from the screen's bottom.
 */
export function layersCorner(o: { barTop: number; sideInset: number; scaleBottom: number; scaleH: number; edge: number }): Corner {
  const bottom = o.barTop + o.scaleBottom + o.scaleH + CORNER_GAP;
  return { left: o.sideInset + 12, bottom, top: bottom + o.edge };
}

/** The pills' bottom: above the Layers button, which shares their corner. */
export function pillsBottom(corner: Corner): number {
  return corner.top + CORNER_GAP;
}

/**
 * The scale bar's inset from the map's own bottom. On the walk the map runs under the strip, so the bar clears the strip's height; on the
 * ready screen a spacer holds the strip's place and the map ends at the strip's top, so only the gap is left (fix layers-pad). Either way
 * the bar is `scaleBottom` above the strip, where `layersCorner` expects it.
 */
export function scaleInsetBottom(o: { barTop: number; scaleBottom: number; mapEndsAtStrip: boolean }): number {
  return o.mapEndsAtStrip ? o.scaleBottom : o.barTop + o.scaleBottom;
}
