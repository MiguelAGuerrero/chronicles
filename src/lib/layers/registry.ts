// @layer core
import { bandWhy } from '../walk/bandWords';

/*
 * Map layers (specs/map-layers, ML1, ML2): a layer puts some graphics on the base map. A layer is data: its name,
 * icon, default and legend. The panel, the store and the defaults are built from this list and never from a
 * layer's name, so adding a layer is one entry here and its drawing on the map.
 */

/** Which colour a legend row's swatch wears; the view maps these to the map's own colours (`components/map/types`). */
export type SwatchKey = 'car' | 'hotspot' | 'border-tint' | 'border-line' | 'past' | 'mark';

/** The maps that have a Layers panel (specs/places-layer PL9): a layer lists only on the maps it can draw on. */
export type LayerMap = 'explore' | 'navigate' | 'walk';

/** SF1, storefronts ui 2: what counts as a storefront, one sentence: the layer's tip and the line under the card's Storefronts heading. */
export const STOREFRONTS_WHAT = 'Streets lined with shops, food, drink, services and offices you walk into.';

export interface LegendRow {
  key: string;
  /** In words, never a number (ML6). */
  text: string;
  /** What it means, in a tooltip; a clause with no number (specs/walkability WK22, WK23). */
  tip?: string;
  swatch: SwatchKey;
  /** A walkability band whose icon (the pedestrian, with its badge) stands beside the swatch. */
  band?: 'foot' | 'car';
  /** A short route cased as the map cases it, beside the swatch (G5, CG5: the owner's "Add a cased route sample"). */
  route?: boolean;
}

export interface LayerDef {
  id: string;
  name: string;
  /** An Ionicons name, chosen by the view. */
  icon: string;
  defaultOn: boolean;
  legend: readonly LegendRow[];
  /** The maps whose panel lists it; absent, every map (a layer is listed only where it can draw). */
  maps?: readonly LayerMap[];
  /** One quiet line under the legend, in words (where the data is from, what it can't say). */
  note?: string;
  /** T71: the words of `note` that a short sample of the line they name stands before; the view draws it from the map's own look. */
  noteSample?: string;
}

/** T71: the clause of Walkability's note that names the read's dashed edge, and what its sample stands before. */
export const WALK_READ_CLAUSE = 'the dashed line is as far as it has read';

/** A note cut before its sampled clause, so a view can draw the sample between the two; null when there is none to draw. Nothing is lost: `before + after` is the note. */
export function noteParts(layer: Pick<LayerDef, 'note' | 'noteSample'>): { before: string; after: string } | null {
  const { note, noteSample } = layer;
  if (!note || !noteSample) return null;
  const at = note.indexOf(noteSample);
  return at < 0 ? null : { before: note.slice(0, at), after: note.slice(at) };
}

export const LAYERS: readonly LayerDef[] = [
  {
    id: 'walkability',
    name: 'Walkability',
    icon: 'walk-outline',
    defaultOn: false,
    legend: [
      { key: 'car', text: 'Built around cars', swatch: 'car', band: 'car', route: true, tip: bandWhy('car') ?? undefined },
    ],
    note: `From OpenStreetMap and Overture. Judged from how the ground is built, so an area can read differently from how it feels. Ground left plain is easy on foot, mixed, or not read yet; ${WALK_READ_CLAUSE}.`,
    noteSample: WALK_READ_CLAUSE,
  },
  {
    id: 'storefronts',
    name: 'Storefronts',
    icon: 'storefront-outline',
    defaultOn: false,
    legend: [{ key: 'places', text: 'Storefronts', swatch: 'hotspot', tip: STOREFRONTS_WHAT }],
  },
  {
    id: 'borders',
    name: 'Town borders',
    icon: 'map-outline',
    defaultOn: false,
    legend: [
      { key: 'yours', text: 'Your town', swatch: 'border-tint' },
      { key: 'nearby', text: 'Nearby towns', swatch: 'border-line' },
    ],
  },
  {
    // Where I've been (specs/where-ive-been WB4, WB11; decision 0222): earlier walks' lines, one even tone, never a count.
    id: 'past',
    name: 'Where I\u2019ve been',
    icon: 'footsteps-outline',
    defaultOn: false,
    legend: [{ key: 'earlier', text: 'Your earlier walks', swatch: 'past' }],
  },
  {
    // Places layer (specs/places-layer PL1, decision 0230; every map since decision 0234): the "?" and dots for places worth the
    // stop, local information over the map, on by default, and the live walk draws what the ready map shows (decision 0260).
    // Named for what it draws, never a task.
    id: 'places',
    name: 'Places',
    icon: 'help-circle-outline',
    defaultOn: true,
    legend: [{ key: 'worth', text: 'A place worth the stop', swatch: 'mark' }],
  },
  {
    // Everyday places (specs/everyday-places EP1, decisions 0294, 0302): the kinds picked in What I'm into as quiet unnamed signs,
    // never a find. On at first, last in the panel as drawn; with no kind picked it draws nothing, and its line says where to pick.
    id: 'everyday',
    name: 'Everyday places',
    icon: 'cafe-outline',
    defaultOn: true,
    // Its key is a line, not a swatch: the signs wear each kind's own glyph.
    legend: [],
    note: 'A small grey sign for each kind you pick in What I’m into, never a find.',
  },
];

/** PL9, PL12: the layers a map's panel and key list, in the registry's order. */
export const layersFor = (map: LayerMap, layers: readonly LayerDef[] = LAYERS): readonly LayerDef[] => layers.filter((l) => !l.maps || l.maps.includes(map));
