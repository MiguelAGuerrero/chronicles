// @layer core
/**
 * How far the page's foot must lift for a browser's keyboard (chronicle journal JN19): the part of the layout
 * viewport the visual viewport no longer shows at its bottom. Never negative; nothing while the page is zoomed.
 */
export function keyboardLift(layoutHeight: number, visualHeight: number, visualTop: number, scale = 1): number {
  if (scale > 1.01) return 0;
  return Math.max(0, Math.round(layoutHeight - visualHeight - visualTop));
}

/**
 * How far down the layout viewport the part of the page the person can see begins (fix notes-expand-keyboard): iOS
 * scrolls the layout viewport to keep a focused field above the keyboard, so the visual viewport's top is below it
 * (`offsetTop`) and whatever is pinned to the layout viewport's top, the note page's head, is drawn that far above the
 * screen, under the status bar. With `keyboardLift` it fits a pinned page into what shows. Never negative (a rubber
 * band's overscroll); nothing while the page is zoomed, as the lift is.
 */
export function viewportTop(visualTop: number, scale = 1): number {
  if (scale > 1.01) return 0;
  return Math.max(0, Math.round(visualTop));
}

/**
 * How far the open line rises for a keyboard (audit 1): what the keyboard covers above whatever sits between the
 * line and the screen's foot (the tab bar, the recording bar), which the keyboard covers first.
 */
export function lineLift(keyboard: number, below: number): number {
  return Math.max(0, Math.round(keyboard - below));
}

/**
 * Room under the bar's controls for the keyboard's own floating row (fix keyboard-accessory, the owner's iPhone,
 * Nov 13): previous, next and a tick, which the phone draws as a pill over the page just above the keys. The page
 * is not told about it, it cannot be turned off from a web page, and the keyboard's measured height does not
 * include it, so it sat on the bar's camera, mic and Done. An estimate from the owner's screenshot.
 */
export const ACCESSORY_ROOM = 56;

/**
 * Whether this browser floats that row over the page: an iPhone or iPad (an iPad asking for the desktop site says
 * Macintosh, with touch) on the engine that began to. The Home Screen app's agent names no version and the system's
 * is frozen, so the engine is asked for something it gained in the same release.
 */
export function floatsAccessory(o: { ua: string; touchPoints: number; supports: (query: string) => boolean }): boolean {
  const apple = /iPhone|iPad|iPod/.test(o.ua) || (/Macintosh/.test(o.ua) && o.touchPoints > 1);
  return apple && o.supports('anchor-name: --a');
}

/** The room the bar keeps beneath its controls: only while the keyboard is up, and only where the row floats. */
export function accessoryRoom(o: { keyboard: number; floating: boolean }): number {
  return o.floating && o.keyboard > 0 ? ACCESSORY_ROOM : 0;
}

/**
 * What the note page's writing field keeps at the least (fix notes-expand-keyboard audit 1): the head's own space, its
 * day over two lines at 320 px wide with its line and padding (about 116 px), and two lines of writing (about 52).
 */
export const FIELD_FLOOR = 180;

/**
 * The room the note page's bar keeps for the keyboard's floating row, clamped so the writing field keeps `FIELD_FLOOR`
 * (the auditor's F3: at 320 x 568 the whole 56 left the field no height). `room` is `accessoryRoom`'s; `field` is the
 * height the field would have with none of it, null before it is measured.
 */
export function noteAccessoryRoom(o: { room: number; field: number | null }): number {
  if (o.field === null) return o.room;
  return Math.max(0, Math.min(o.room, Math.round(o.field - FIELD_FLOOR)));
}

/**
 * The room above a card drawn over a screen (Add to a thread; fix picker-keyboard audit 1, 4): what is left of the top
 * safe-area inset once the host's own top (`at`, in the window) has cleared it, then a margin, smaller while the keys are
 * up so the rows get the room. Chronicle's section bar already clears the inset in Memories; the viewer's Modal does not.
 */
export function overlayTop(o: { inset: number; at: number; keys: boolean }): number {
  return Math.max(0, o.inset - o.at) + (o.keys ? 8 : 56);
}
