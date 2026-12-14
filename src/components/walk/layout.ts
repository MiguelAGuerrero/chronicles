import { useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { topClear, Z_ORDER } from '../../lib/atlas/sheet';
import { sheetRide } from '../../lib/atlas/sheetRide';
import { DOT_CLEAR, edgeIndex, edgePlace, layersCorner, pillsBottom, type ColumnSlot, type EdgeSlot } from '../../lib/stackSlots';
import { useStore } from '../../lib/useStore';

/**
 * The walk screen's geometry, shared by its ready state and the walk (NR5,
 * NR6, NR9): the bottom strip, the capture stack at the right edge and the
 * small edge buttons above it. Both states place everything from these, so
 * Start records in place and nothing moves under the thumb.
 */

/** The bottom strip above the safe area: 10 + 48 (its buttons) + 10, and its 1 px top line. */
export const BAR_H = 69;
/** The capture buttons (camera, mic, note): a thumb's target, smaller than the old row's 68. */
export const CAP = 56;
/** The memo's Discard, set apart from Save by size. */
export const CAP_SMALL = 48;
/** Between the stack's buttons, and between the stack and the strip. */
export const STACK_GAP = 12;
/** The small round edge buttons (Locate or Recenter, walk me back, the compass). */
export const EDGE = 44;
/** Between the captures and the first edge button above them. */
const EDGE_LIFT = 16;

/** The floating UI's gap to the screen's edge (4-point grid): banners, toasts, pills, cards and the capture stack. */
export const GUTTER = 16;

/** The map's scale bar sits in the bottom-left corner, just above the strip (Nov 4, the owner). */
export const SCALE_BOTTOM = 12;
/** The scale bar's height (4 + 14 + 2 + 8 + 4): pills stack above it, so one never covers it (audit 11). */
const SCALE_H = 32;

/**
 * The ready bar pulled up (NR7): 60% of the screen, so the map above it still shows the range
 * ring around you (audit 1: at 88% the ring was under the bar).
 */
export function raisedHeight(areaH: number, rest: number): number {
  return Math.max(rest, Math.round(areaH * 0.6));
}

/** Capture slots, from the strip up: the camera nearest the thumb. */
export type CapSlot = 'photo' | 'voice' | 'note';
const CAP_INDEX: Record<CapSlot, number> = { photo: 0, voice: 1, note: 2 };
/** Edge slots above the captures, from the bottom up (`lib/stackSlots`): the compass is the column's top. */
export type { ColumnSlot, EdgeSlot };

/** The stack's column: its right edge inside the 640 column on wide screens, and every slot's bottom. */
export function useStackLayout() {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const right = Math.max(GUTTER, (width - 640) / 2 + GUTTER);
  const sideInset = Math.max(GUTTER, (width - 640) / 2);
  /** The strip's top, from the screen's bottom. */
  const barTop = insets.bottom + BAR_H;
  // The Explore sheet (XN5, XN15): at the row's height the stack, the edge buttons, Layers and the pills ride this far above the strip, which never
  // moves; at full height they stay at their own places over the card, the edges covered, the pills lifted over its footer. Zero while it is down.
  const lift = useStore(sheetRide, (r) => r.lift);
  const sheetUp = useStore(sheetRide, (r) => r.up);
  const sheetFull = useStore(sheetRide, (r) => r.full);
  const footer = useStore(sheetRide, (r) => r.footer);
  // The column's top: under the pill's row, or under the top column (a notice, a navigation bar) when that reaches lower (audit 1).
  const rideTop = useStore(sheetRide, (r) => r.top ?? 0);
  const colTop = Math.max(topClear(insets.top), rideTop);
  const capBottom = (s: CapSlot) => barTop + lift + STACK_GAP + CAP_INDEX[s] * (CAP + STACK_GAP);
  const capsTop = capBottom('note') + CAP;
  // With the sheet up the frame button (YA1) takes the slot above Locate's, and Walk me back and the compass step one up (`edgeIndex`);
  // on a phone too short for the whole column at the row's least height, the slots past the column's top (the pill's row, or a notice or a navigation
  // bar under it) stand beside it (`edgePlace`, YA5).
  const fits = sheetUp ? Math.floor((height - colTop - capsTop - EDGE_LIFT + STACK_GAP) / (EDGE + STACK_GAP)) : 4;
  const place = (s: ColumnSlot) => edgePlace(edgeIndex(s, sheetUp), fits);
  const edgeRightOf = (s: ColumnSlot) => right + (CAP - EDGE) / 2 + place(s).col * (EDGE + STACK_GAP);
  const edgeBottom = (s: ColumnSlot) => capsTop + EDGE_LIFT + place(s).index * (EDGE + STACK_GAP);
  /** The Layers button (ML3): the bottom-left corner above the scale bar, clear of the top's navigation bar. */
  const layers = layersCorner({ barTop: barTop + lift, sideInset, scaleBottom: SCALE_BOTTOM, scaleH: SCALE_H, edge: EDGE });
  return {
    insets,
    sideInset,
    barTop,
    /** The captures' right edge. */
    right,
    /** An edge button's right edge: centred on the captures' column. */
    edgeRight: right + (CAP - EDGE) / 2,
    /** A slot's right edge: the column's, or a column to its left when the slot stands beside it on a short phone (YA5). */
    edgeRightOf,
    /** What a fit of you and the area pads on the right (you-and-the-area audit 2): the capture stack and the columns of the slots drawn, clear of your dot. */
    fitClearRight: (drawn: ColumnSlot[]) => Math.max(right + CAP, ...drawn.map((s) => edgeRightOf(s) + EDGE)) + DOT_CLEAR,
    capBottom,
    edgeBottom,
    layers,
    /** What the Layers panel keeps clear on the right: the capture column and its gap. */
    layersRightClear: right + CAP + STACK_GAP,
    /** The pills' area: left of the stack, above the Layers button in the corner (and so above the scale bar). */
    pills: {
      left: sideInset + 12,
      right: right + CAP + STACK_GAP,
      bottom: sheetFull ? barTop + footer + STACK_GAP : pillsBottom(layers),
      // Over the sheet, as the stack is: Undo, Retry and Add to this moment stay one tap above a card (XN15).
      ...(sheetUp ? { zIndex: Z_ORDER.aboveSheet } : null),
    },
    /** The sheet's lift, for what is placed from the strip's top apart from this (the scale bar). */
    lift,
    /** The sheet is up: the stack and the pills draw over it. */
    sheetUp,
    /** The sheet is at full height: the edge buttons and Layers are under it. */
    sheetFull,
  };
}
