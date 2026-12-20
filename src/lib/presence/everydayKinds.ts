// @layer core
import type { LngLat } from '../types';

/*
 * Everyday places (specs/everyday-places EP1-EP10, G34; decisions 0294, 0302): the kinds of food and shop a person picks in What
 * I'm into, drawn on the maps as quiet unnamed signs, never a find. The tiles' own vocabulary (OpenMapTiles `poi` class and
 * subclass), so it is spelled here, in presence, beside every other table of a source's words (PS7). Presence's classes, weights,
 * `PRESENCE_CODE`, curation, the atlas and the landing never read this table (EP5): a sign is no place to find, and nothing here
 * makes one.
 */

export type EverydaySection = 'food' | 'shops';

export interface EverydayKind {
  id: string;
  label: string;
  section: EverydaySection;
  /**
   * An Ionicons name: no kind of find wears it, no button of the map screens, and no other everyday kind (decision 0302); the
   * owner picked the flagged ones from a sheet at G34's look pause. `own:<name>` only where Ionicons has no fair glyph (decision
   * 0306): a drawing of our own in `explore/ownGlyphs.ts` (Plants and gardening, once Garden centres; Bakeries); Pets keeps the fish and Florists the heart
   * by the owner's look check (2026-12-15).
   */
  icon: string;
  /** The tiles' subclasses that are this kind, under whatever class carries them. */
  subclasses: readonly string[];
  /** Classes that are this kind whatever their subclass, where no kind claims the subclass. */
  classes?: readonly string[];
}

/** The page's order: the drawing's sixteen first in each section, then the rest (the owner's "Every shop kind"). */
export const EVERYDAY_KINDS: readonly EverydayKind[] = [
  { id: 'cafes', label: 'Cafés', section: 'food', icon: 'cafe-outline', subclasses: ['cafe'], classes: ['cafe'] },
  { id: 'bakeries', label: 'Bakeries', section: 'food', icon: 'own:bakeries', subclasses: ['bakery', 'pastry'] },
  { id: 'ice_cream', label: 'Ice cream', section: 'food', icon: 'ice-cream-outline', subclasses: ['ice_cream'], classes: ['ice_cream'] },
  { id: 'restaurants', label: 'Restaurants', section: 'food', icon: 'restaurant-outline', subclasses: ['restaurant'], classes: ['restaurant'] },
  { id: 'pubs', label: 'Pubs and bars', section: 'food', icon: 'pint-outline', subclasses: ['pub', 'bar', 'biergarten'] },
  { id: 'wine', label: 'Wine shops', section: 'food', icon: 'wine-outline', subclasses: ['wine', 'alcohol', 'beverages'] },
  { id: 'quick_food', label: 'Fast food', section: 'food', icon: 'fast-food-outline', subclasses: ['fast_food'] },
  { id: 'delis', label: 'Delis and fine food', section: 'food', icon: 'egg-outline', subclasses: ['deli', 'delicatessen', 'coffee', 'tea', 'cheese', 'chocolate', 'confectionery'] },
  { id: 'groceries', label: 'Groceries', section: 'food', icon: 'bag-outline', subclasses: ['supermarket', 'convenience', 'greengrocer', 'butcher', 'seafood', 'general'] },
  { id: 'antiques', label: 'Antiques', section: 'shops', icon: 'archive-outline', subclasses: ['antiques'] },
  { id: 'books', label: 'Books', section: 'shops', icon: 'book-outline', subclasses: ['books'] },
  { id: 'thrift', label: 'Secondhand and thrift', section: 'shops', icon: 'repeat-outline', subclasses: ['second_hand', 'charity'] },
  { id: 'music', label: 'Records and music', section: 'shops', icon: 'disc-outline', subclasses: ['music', 'musical_instrument'] },
  { id: 'florists', label: 'Florists', section: 'shops', icon: 'heart-outline', subclasses: ['florist'] },
  { id: 'clothes', label: 'Clothes', section: 'shops', icon: 'shirt-outline', subclasses: ['clothes', 'shoes', 'boutique', 'fashion', 'bag'] },
  { id: 'gifts', label: 'Gifts', section: 'shops', icon: 'gift-outline', subclasses: ['gift', 'souvenir'] },
  { id: 'art', label: 'Art and crafts', section: 'shops', icon: 'shapes-outline', subclasses: ['art', 'craft', 'fabric', 'frame'] },
  { id: 'opticians', label: 'Opticians', section: 'shops', icon: 'glasses-outline', subclasses: ['optician'] },
  { id: 'bicycles', label: 'Bicycles', section: 'shops', icon: 'bicycle-outline', subclasses: ['bicycle'] },
  { id: 'jewellery', label: 'Jewelry and watches', section: 'shops', icon: 'diamond-outline', subclasses: ['jewelry', 'watches'] },
  { id: 'toys', label: 'Toys and games', section: 'shops', icon: 'game-controller-outline', subclasses: ['toys', 'games', 'video_games'] },
  { id: 'stationery', label: 'Stationery', section: 'shops', icon: 'attach-outline', subclasses: ['stationery'] },
  { id: 'sports', label: 'Sports and outdoor', section: 'shops', icon: 'football-outline', subclasses: ['sports', 'outdoor'] },
  { id: 'photo', label: 'Photo and cameras', section: 'shops', icon: 'film-outline', subclasses: ['photo', 'camera'] },
  { id: 'hardware', label: 'Hardware', section: 'shops', icon: 'build-outline', subclasses: ['hardware', 'doityourself', 'paint'] },
  { id: 'home', label: 'Home and furniture', section: 'shops', icon: 'file-tray-full-outline', subclasses: ['furniture', 'interior_decoration', 'houseware'] },
  { id: 'garden', label: 'Plants and gardening', section: 'shops', icon: 'own:plant', subclasses: ['garden_centre'] },
  { id: 'pets', label: 'Pets', section: 'shops', icon: 'fish-outline', subclasses: ['pet'] },
  { id: 'phones', label: 'Phones and electronics', section: 'shops', icon: 'phone-portrait-outline', subclasses: ['mobile_phone', 'electronics', 'computer'] },
  { id: 'chemists', label: 'Pharmacies and drugstores', section: 'shops', icon: 'bandage-outline', subclasses: ['chemist', 'pharmacy'] },
  { id: 'newsagents', label: 'Newsstands and kiosks', section: 'shops', icon: 'newspaper-outline', subclasses: ['newsagent', 'kiosk'] },
  { id: 'department', label: 'Department stores', section: 'shops', icon: 'bag-handle-outline', subclasses: ['department_store'] },
];

export const EVERYDAY_SECTIONS: readonly { id: EverydaySection; label: string }[] = [
  { id: 'food', label: 'Food and drink' },
  { id: 'shops', label: 'Shops' },
];
export const EVERYDAY_HEADING = 'Everyday places';
export const EVERYDAY_LINE = 'On the map as a small sign, never as a place to find. Off until you pick one.';
/** Signs are read and drawn from this zoom in (the tiles' `poi` layer carries shops from z14). */
export const EVERYDAY_MIN_ZOOM = 14;

const BY_ID = new Map(EVERYDAY_KINDS.map((k, i) => [k.id, { kind: k, at: i }]));
const BY_SUBCLASS = new Map(EVERYDAY_KINDS.flatMap((k) => k.subclasses.map((s) => [s, k.id] as const)));
const BY_CLASS = new Map(EVERYDAY_KINDS.flatMap((k) => (k.classes ?? []).map((c) => [c, k.id] as const)));
const ALL_SUBCLASSES = [...BY_SUBCLASS.keys()];

/** A place's everyday kind, by its class and subclass alone: never its name, brand or rank (EP4). */
export function everydayKindOf(cls: unknown, sub: unknown): string | null {
  if (typeof sub === 'string' && BY_SUBCLASS.has(sub)) return BY_SUBCLASS.get(sub) ?? null;
  if (typeof cls === 'string' && BY_CLASS.has(cls)) return BY_CLASS.get(cls) ?? null;
  return null;
}

/** Known ids, each once, in the page's order. */
function known(ids: Iterable<unknown>): string[] {
  const seen = new Set<string>();
  for (const id of ids) if (typeof id === 'string' && BY_ID.has(id)) seen.add(id);
  return [...seen].sort((a, b) => (BY_ID.get(a)?.at ?? 0) - (BY_ID.get(b)?.at ?? 0));
}

/** The stored picks read back: an unknown id dropped, in the page's order. */
export function parsePicked(raw: string | null | undefined): string[] {
  if (!raw) return [];
  try {
    const v: unknown = JSON.parse(raw);
    return Array.isArray(v) ? known(v) : [];
  } catch {
    return [];
  }
}

export const pickedToMeta = (picked: Iterable<string>): string => JSON.stringify(known(picked));

/** EP1: the first kind picked turns the layer on; a later pick or an unpick leaves the switch as the person set it. */
export const firstPick = (before: Iterable<string>, after: Iterable<string>): boolean => known(before).length === 0 && known(after).length > 0;

/** Where the kinds are set: the end of Navigate's line, and the Explore tab's link after its line (tend explore T91). */
export const EVERYDAY_SET_IN = 'Set in What I’m into.';
/** The Explore tab's link with no kind picked (the owner's answer in person, 2026-12-20: "Change the words now"). */
export const EVERYDAY_PICK_IN = 'Pick them in What I’m into.';

/** The Explore tab's link after its line: where the kinds are set, or, with none picked, where to pick them (tend explore T91). */
export const everydayLink = (picked: Iterable<string>): string => (known(picked).length ? EVERYDAY_SET_IN : EVERYDAY_PICK_IN);

/**
 * EP1, EP6: the Layers line, in words: up to three kinds by name in the page's order, then "and others"; no number. `reach`: the map
 * has a way to What I'm into in Walk settings, so the line can send the person there. The Explore tab's line names the kinds alone
 * and its panel draws `EVERYDAY_SET_IN` after it as a link to the page (steward 3; tend explore T91).
 */
export function everydayLine(picked: Iterable<string>, reach: boolean): string {
  const names = known(picked).map((id) => BY_ID.get(id)?.kind.label ?? id);
  if (!names.length) return reach ? 'Pick the kinds in Walk settings, What I’m into.' : 'No kinds picked yet.';
  const shown = names.length > 3 ? [...names.slice(0, 2), 'others'] : names;
  const said = shown.length === 1 ? shown[0] : `${shown.slice(0, -1).join(', ')} and ${shown[shown.length - 1]}`;
  return reach ? `${said}. ${EVERYDAY_SET_IN}` : `${said}.`;
}

export interface EverydaySign {
  /** The place's key: its kind and where it stands, so the same place in two tiles is one sign (EP7). */
  id: string;
  at: LngLat;
  kind: string;
  icon: string;
}

interface TileFeature {
  geometry?: { type?: string; coordinates?: unknown } | null;
  properties?: Record<string, unknown> | null;
}

/** EP3, EP4, EP7: the signs of the picked kinds among a map's loaded `poi` points, one per place, ordered by key; no name kept. */
export function everydaySigns(features: readonly TileFeature[], picked: Iterable<string>): EverydaySign[] {
  const want = new Set(known(picked));
  if (!want.size) return [];
  const out = new Map<string, EverydaySign>();
  for (const f of features) {
    if (f.geometry?.type !== 'Point') continue;
    const c = f.geometry.coordinates;
    if (!Array.isArray(c) || typeof c[0] !== 'number' || typeof c[1] !== 'number') continue;
    const kind = everydayKindOf(f.properties?.class, f.properties?.subclass);
    if (!kind || !want.has(kind)) continue;
    const at: LngLat = [c[0], c[1]];
    const id = `${kind}@${at[0].toFixed(5)},${at[1].toFixed(5)}`;
    if (!out.has(id)) out.set(id, { id, at, kind, icon: BY_ID.get(kind)?.kind.icon ?? '' });
  }
  return [...out.values()].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
}

/** The phone's signs (EP10): the `max` nearest the map's centre, ties by key, since each is a view of its own. */
export function nearestSigns(signs: readonly EverydaySign[], centre: LngLat, max: number): EverydaySign[] {
  const k = Math.cos((centre[1] * Math.PI) / 180);
  const d = (s: EverydaySign) => ((s.at[0] - centre[0]) * k) ** 2 + (s.at[1] - centre[1]) ** 2;
  return [...signs].sort((a, b) => d(a) - d(b) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)).slice(0, max);
}

/** A sign's box on the map, in CSS pixels (the web's disc and the phone's marker). */
export const EVERYDAY_SIGN_PX = 22;

/** The zoom the signs are thinned at: half levels, floored, so between two steps the signs only draw further apart. */
export const signStep = (zoom: number): number => Math.floor(zoom * 2) / 2;

/**
 * EP4 (everyday-places audit 1): signs whose boxes would meet at the settled zoom's step are thinned to one, the first by key; the
 * rest stay in key order. A grid of sign-sized cells, so a crowd costs no more than its own signs. Thinned again at each step.
 */
export function thinSigns(signs: readonly EverydaySign[], zoom: number, px: number = EVERYDAY_SIGN_PX): EverydaySign[] {
  const world = 512 * 2 ** signStep(zoom);
  const grid = new Map<string, [number, number][]>();
  const out: EverydaySign[] = [];
  for (const s of signs) {
    const sin = Math.min(0.9999, Math.max(-0.9999, Math.sin((s.at[1] * Math.PI) / 180)));
    const x = ((s.at[0] + 180) / 360) * world;
    const y = (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * world;
    const cx = Math.floor(x / px);
    const cy = Math.floor(y / px);
    let meets = false;
    for (let i = cx - 1; i <= cx + 1 && !meets; i++)
      for (let j = cy - 1; j <= cy + 1 && !meets; j++)
        meets = (grid.get(`${i},${j}`) ?? []).some(([kx, ky]) => Math.abs(kx - x) < px && Math.abs(ky - y) < px);
    if (meets) continue;
    out.push(s);
    const cell = `${cx},${cy}`;
    grid.set(cell, [...(grid.get(cell) ?? []), [x, y]]);
  }
  return out;
}

type Filter = readonly unknown[];

/**
 * A style filter written the old way (property names as strings), which cannot be joined with an expression in one `all`. As
 * MapLibre's style spec (26.5) classifies a filter (everyday-places audit 2): an expression may carry a string second argument
 * (`['in', 'subclass', ['literal', [...]]]`, `['==', 'Point', ['geometry-type']]`); a two-element `has` reads the same in both.
 */
export function isLegacyFilter(f: unknown): boolean {
  if (!Array.isArray(f) || typeof f[0] !== 'string') return false;
  switch (f[0]) {
    case 'all':
    case 'any':
      return f.slice(1).every(isLegacyFilter);
    case 'none':
    case '!in':
    case '!has':
      return true;
    case 'has':
      return f.length <= 2 || f[1] === '$id' || f[1] === '$type';
    case 'in':
      return !(f.length >= 3 && (typeof f[1] !== 'string' || Array.isArray(f[2])));
    case '==':
    case '!=':
    case '>':
    case '>=':
    case '<':
    case '<=':
      return f.length === 3 && !Array.isArray(f[1]) && !Array.isArray(f[2]);
    default:
      return false;
  }
}

/**
 * EP3 (the owner's "Hide them on web"): a base `poi` label layer's filter, its own joined to one that leaves out the places of the
 * picked kinds, as `everydayKindOf` judges them. Written the way the layer's own filter is (old or expression), so MapLibre accepts
 * the join. `null` with nothing picked: the layer's own filter, as it was.
 */
export function everydayLabelFilter(picked: Iterable<string>, own?: unknown): Filter | null {
  const kinds = known(picked).map((id) => BY_ID.get(id)?.kind).filter((k): k is EverydayKind => !!k);
  if (!kinds.length) return null;
  const subs = kinds.flatMap((k) => k.subclasses);
  const classes = kinds.flatMap((k) => k.classes ?? []);
  const legacy = own == null || isLegacyFilter(own);
  let ours: Filter;
  if (legacy) {
    const hit: Filter[] = [['in', 'subclass', ...subs]];
    if (classes.length) hit.push(['all', ['in', 'class', ...classes], ['!in', 'subclass', ...ALL_SUBCLASSES]]);
    ours = ['none', ...hit];
  } else {
    const sub = ['coalesce', ['get', 'subclass'], ''];
    const cls = ['coalesce', ['get', 'class'], ''];
    const hit: Filter[] = [['in', sub, ['literal', subs]]];
    if (classes.length) hit.push(['all', ['in', cls, ['literal', classes]], ['!', ['in', sub, ['literal', ALL_SUBCLASSES]]]]);
    ours = ['!', ['any', ...hit]];
  }
  return own == null ? ours : ['all', own, ours];
}
