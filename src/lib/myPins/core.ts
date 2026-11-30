// @layer core
import { distanceM } from '../geo';
import { metersPerPixel, PIN_GROUP_PX } from '../pins';
import { dayPartLine } from '../resurface/context';
import { daysAgo } from '../resurface/lines';
import { walkToChoice } from '../startPlan';
import type { LngLat } from '../types';

/*
 * Pins (specs/pins, decision 0277): the walker's own marks, a place they mean to go. A pin is its own record, not a moment
 * and not a layer; the planner, presence and Walk me back never read one. This is the pure side: the shape, the words,
 * the grouping on screen, what a card offers on each map and what a press may do. Time is an argument; nothing here reads a
 * clock, a place or a store.
 */

/** A pin as stored (PN4): its point, when it was set and a name that is the walker's, none until given. Nothing else. */
export interface StoredPin {
  id: string;
  lat: number;
  lon: number;
  set_at: number;
  name: string | null;
}

/** The maps and cards a pin may meet (PN2, PN16). */
export type PinHost = 'explore' | 'walk' | 'ready' | 'chronicle' | 'outing' | 'town' | 'place';
/** The hosts whose long press card offers Pin this spot, and whose maps draw pins (PN2, PN13). */
export type PinCardHost = 'explore' | 'walk' | 'ready';

/** A pin made now, from a pressed point, with no name (PN1, PN4). */
export const newPin = (id: string, at: LngLat, now: number): StoredPin => ({ id, lat: at[1], lon: at[0], set_at: now, name: null });

/** The map's closest zoom: at it no two pins merge, so any pin can be reached (PN12). MapLibre's own default. */
export const MAP_MAX_ZOOM = 22;
/** The longest name (PN19). */
export const PIN_NAME_MAX = 80;

// The words. Said in words, never a number; "pin" never stands alone where it could read as a moment's pin (PN10).
export const PIN_THIS_SPOT = 'Pin this spot';
/** An unnamed pin, and an unnamed pressed spot: the same words by decision (PN17). */
export const YOUR_SPOT = 'Your spot';
export const PRESSED_SPOT_LABEL = YOUR_SPOT;
export const SPOT_PINNED = 'Spot pinned.';
export const PIN_FAILED = "Couldn't pin that. Try again.";
/** The card's button after a failed keep (PN21): the line above already says "Try again", so the button is Retry (pins ui 14). */
export const RETRY_LABEL = 'Retry';
export const RENAME_FAILED = "Couldn't rename that. Try again.";
export const PIN_REMOVED = 'Pin removed';
export const PIN_CLOSE_STAYS = 'Close, it stays removed';
export const ROUTE_HERE = 'Route here';
export const SET_AS_DESTINATION = 'Set as destination';
export const WALK_HERE = 'Walk here';
export const OPEN_IN_MAPS_LABEL = 'Open in Maps';
export const RENAME_LABEL = 'Rename';
export const REMOVE_LABEL = 'Remove';
export const CLOSE_LABEL = 'Close';
export const NAME_LABEL = 'Name';
export const MANY_SPOTS = 'Your spots';

/** Every word a pin says, for the test that holds them to the rules (PN23). Buttons the app shares (Done, Cancel) are theirs, not listed. */
export const PIN_WORDS = {
  PIN_THIS_SPOT, YOUR_SPOT, SPOT_PINNED, PIN_FAILED, RENAME_FAILED, PIN_REMOVED, PIN_CLOSE_STAYS, ROUTE_HERE, WALK_HERE, OPEN_IN_MAPS_LABEL, RENAME_LABEL, REMOVE_LABEL, CLOSE_LABEL, NAME_LABEL, MANY_SPOTS,
} as const;

/** What the walker typed, as the name kept: trimmed, at most `PIN_NAME_MAX`, empty is none (PN19). The app never suggests or fills one. */
export function pinName(raw: string): string | null {
  const t = raw.trim().slice(0, PIN_NAME_MAX).trim();
  return t ? t : null;
}

/** A card's title: the walker's name, or "Your spot" (PN16). */
export const pinTitle = (pin: Pick<StoredPin, 'name'>): string => (pin.name && pin.name.trim() ? pin.name : YOUR_SPOT);

/** A destination's name in the app: the pin's name, or "Your spot", the same words as an unnamed pressed spot (PN17). */
export const pinDestLabel = pinTitle;

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const WEEKDAY = /^(Sunday|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday)\b/;

/**
 * When a pin was set, in words (PN16): within six whole local days the part of the day, as a moment's line says it
 * ("Set Tuesday evening", "Set yesterday morning"); after that the date ("Set 12 Nov", with the year when it is not this one).
 */
export function pinSetLine(setAt: number, now: number): string {
  if (daysAgo(setAt, now) <= 6) {
    const part = dayPartLine(setAt, now);
    return `Set ${WEEKDAY.test(part) ? part : part.charAt(0).toLowerCase() + part.slice(1)}`;
  }
  const d = new Date(setAt);
  const year = d.getFullYear() !== new Date(now).getFullYear() ? ` ${d.getFullYear()}` : '';
  return `Set ${d.getDate()} ${MONTHS[d.getMonth()]}${year}`;
}

/** What a screen reader hears of one pin (PN15): "Your spot, set Tuesday evening. Open". */
export const pinSpoken = (pin: StoredPin, now: number): string => `${pinTitle(pin)}, ${pinSetLine(pin.set_at, now).replace(/^Set/, 'set')}. Open`;

/** Of a merged pin (PN15): a plural noun, never a number or a count word. */
export const pinsSpoken = (pins: readonly StoredPin[], now: number): string => (pins.length > 1 ? `${MANY_SPOTS}. Open` : pinSpoken(pins[0], now));

/** Pins drawn as one mark (PN12): the first's id and point, and who is in it. No count is ever drawn or said. */
export interface PinGroup {
  id: string;
  at: LngLat;
  pins: StoredPin[];
}

/**
 * Pins closer than the pin group distance on screen at this zoom draw as one mark with no count; at the map's closest zoom none
 * merge (PN12). The same groups whatever order they come in: pins are taken by time set, then id.
 */
export function groupMyPins(pins: readonly StoredPin[], zoom: number, lat: number, maxZoom = MAP_MAX_ZOOM): PinGroup[] {
  const ordered = [...pins].sort((a, b) => a.set_at - b.set_at || (a.id < b.id ? -1 : 1));
  const groups: PinGroup[] = [];
  const reachM = zoom >= maxZoom ? 0 : metersPerPixel(zoom, lat) * PIN_GROUP_PX;
  for (const p of ordered) {
    const at: LngLat = [p.lon, p.lat];
    const into = reachM > 0 ? groups.find((g) => distanceM(g.at, at) <= reachM) : undefined;
    if (into) into.pins.push(p);
    else groups.push({ id: p.id, at, pins: [p] });
  }
  return groups;
}

/** One mark the own pins draw: the pins merged into it, and whether a moment's pin stands at its foot (PN14). */
export interface OwnPinMark extends PinGroup {
  beside: boolean;
}

/**
 * The marks the own pins draw at this zoom (PN12), each told whether a moment's pin is within the mark's width of its foot, so
 * the map draws it that far to the right and each takes its own tap (PN14). The zoom is the map's, in half levels, as the moment pins'.
 */
export function ownPinMarks(pins: readonly StoredPin[], momentAts: readonly LngLat[], zoom: number, lat: number): OwnPinMark[] {
  const reachM = MY_PIN_BESIDE_PX * metersPerPixel(zoom, lat);
  return groupMyPins(pins, zoom, lat).map((g) => ({ ...g, beside: momentAts.some((m) => distanceM(m, g.at) <= reachM) }));
}

/** Which actions a pin's card holds on each map, in order (PN16); Rename only on Explore (PN19, PN26), never Walk back here. */
export type PinAction = 'go' | 'maps' | 'rename' | 'remove' | 'close';

export const canRename = (host: PinHost): boolean => host === 'explore';

/** The card's way to go carries the long press's own word on that map (PN17): Explore walks there, the walk and the ready map route. */
/** The way to go, labelled by its outcome on each map (pins ui 12): a walk on Explore, a route on the walk, the destination on the ready map. */
export const goLabel = (host: PinCardHost): string => (host === 'explore' ? WALK_HERE : host === 'ready' ? SET_AS_DESTINATION : ROUTE_HERE);

export interface PinCard {
  title: string;
  setLine: string;
  actions: PinAction[];
}

/** A pin's card: the name or "Your spot", when it was set, and what can be done (PN16). No photo, kind or count. */
export function pinCard(pin: StoredPin, host: PinHost, now: number): PinCard {
  return {
    title: pinTitle(pin),
    setLine: pinSetLine(pin.set_at, now),
    actions: ['go', 'maps', ...(canRename(host) ? (['rename'] as const) : []), 'remove', 'close'],
  };
}

/** Whether a long press's card offers Pin this spot (PN1, PN2, PN25, PN28). */
export function pinOffered(o: { host: PinHost; zoom: number; asking: boolean; recording: boolean; onMark: boolean; onPin: boolean }): boolean {
  if (o.onMark || o.onPin) return false;
  if (o.host === 'explore') return o.zoom >= 12 && !o.asking;
  if (o.host === 'walk') return o.recording;
  return false;
}

/** The only way a pin is made (PN25): from a pressed point, never from a place, a "?", a star, a card or a search result. */
export type PinSource = 'press' | 'place' | 'mark' | 'star' | 'town' | 'area' | 'search';
export const canPinFrom = (source: PinSource | string): boolean => source === 'press';

/** The pin card's height on the maps (title, set line, two rows of 44 px buttons, 8 px gaps and padding): the host keeps the stack, pills and the back pill above it (PN26). */
export const PIN_CARD_H = 172;
/**
 * Below this card width "Open in Maps" cannot share a row with the way to go without wrapping (pins ui 2-4): Explore's card at 390 is
 * 366 wide and shares; the walk's, which stops left of the capture column (about 290), and any card on a 320 px phone stack.
 */
export const PIN_STACK_W = 340;
export const pinCardStacked = (cardWidth: number): boolean => cardWidth < PIN_STACK_W;
/** The card's height: title, set line and two rows of buttons, or three when stacked (8 px padding and gaps). */
export const pinCardH = (stacked: boolean): number => (stacked ? PIN_CARD_H + 52 : PIN_CARD_H);
/** A mark whose foot has a moment's pin within this many screen pixels is moved this far to the right, so each takes its own tap (PN14). */
export const MY_PIN_BESIDE_PX = 26;
/** A press lands on a "?" or a place's dot when it is within its drawn head and stem (PN25): the head is a 48 px box standing above its point, so 48 px round the point covers it, whichever way the map is turned. */
export const MARK_PRESS_PX = 48;
/** The reach a long press carries on a map (`pressRadiusM`: 44 px of ground). */
export const PRESS_REACH_PX = 44;
/** The points a press must keep clear of (PN25, pins audit 1): every "?" a map draws and every place's dot, held by the host's own inputs. */
export const markHeads = (marks: readonly { at: LngLat }[], dots: readonly { at: LngLat }[]): LngLat[] => [...marks.map((m) => m.at), ...dots.map((d) => d.at)];
/** The walk host knows only the press's own reach in metres: the same head as Explore reads, at that scale. */
export const markReachM = (pressRadiusM: number): number => (pressRadiusM * MARK_PRESS_PX) / PRESS_REACH_PX;
/** A press lands on a pin when it is within its drawn mark (PN28). */
export const PIN_PRESS_PX = 24;

/** A press is on one of these points when it is within `reachM` of it: what a host knows is the press's own reach (`onLongPress`'s `radiusM`). */
export const pressOnMarkWithin = (press: LngLat, heads: readonly LngLat[], reachM: number): boolean => heads.some((h) => distanceM(press, h) <= reachM);

export const pressOnMark = (press: LngLat, heads: readonly LngLat[], zoom: number, lat: number, px = MARK_PRESS_PX): boolean =>
  pressOnMarkWithin(press, heads, metersPerPixel(zoom, lat) * px);

/** The pin a press lands on, if any (PN28): the nearest within `reachM`. */
export function pressOnPinWithin(press: LngLat, pins: readonly StoredPin[], reachM: number): StoredPin | null {
  let best: StoredPin | null = null;
  let bestM = Infinity;
  for (const p of pins) {
    const m = distanceM(press, [p.lon, p.lat]);
    if (m <= reachM && m < bestM) {
      best = p;
      bestM = m;
    }
  }
  return best;
}

export const pressOnPin = (press: LngLat, pins: readonly StoredPin[], zoom: number, lat: number, px = PIN_PRESS_PX): StoredPin | null =>
  pressOnPinWithin(press, pins, metersPerPixel(zoom, lat) * px);

/** Two pins are never kept within the pin group distance of each other at the map's closest zoom (PN28). */
export function tooCloseToKeep(at: LngLat, pins: readonly StoredPin[], maxZoom = MAP_MAX_ZOOM): boolean {
  const reach = metersPerPixel(maxZoom, at[1]) * PIN_GROUP_PX;
  return pins.some((p) => distanceM(at, [p.lon, p.lat]) <= reach);
}

/** What the card's way to go does (PN17): the long press's own way on that map, with the pin as the place. */
export type PinGo = 'route' | 'destination' | 'start' | 'ask' | 'far';

export function pinGo(host: PinCardHost, o: { distanceM: number | null; fixT: number | null; now: number; walkOpen: boolean }): PinGo {
  if (host === 'walk') return 'route';
  if (host === 'ready') return 'destination';
  if (o.walkOpen) return 'route';
  return walkToChoice(o.distanceM, o.fixT, o.now);
}

/** Open in Maps carries the pin's point and a neutral label, never its name (PN18; 0058; go-here-everywhere audit 2). */
export const pinHandoff = (pin: Pick<StoredPin, 'lon' | 'lat'>): { at: LngLat; label: string; kind: 'spot' } => ({ at: [pin.lon, pin.lat], label: YOUR_SPOT, kind: 'spot' });
