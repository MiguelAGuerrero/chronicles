// @layer core
import type { PresenceClass } from '../presence/presence';
import type { LngLat } from '../types';

export type CategoryId =
  | 'art' | 'food' | 'shops' | 'history' | 'parks' | 'culture' | 'viewpoints' | 'nightlife';

/** The finer kinds of attraction the "What I'm into" filter switches (E16). */
export type Kind =
  | 'public_art' | 'museums' | 'theatres' | 'monuments' | 'churches' | 'cemeteries' | 'parks' | 'viewpoints'
  /** Listed buildings and structures of the places archive: a bridge, a mill, a station, a courthouse (RP8, decision 0109). */
  | 'structures'
  /** Odd places of the Views & oddities category, from the places archive (PW4, decision 0103). */
  | 'curiosities'
  /** Community centres (by a notable name), arts centres and libraries, in Culture (PK11-PK13). */
  | 'community'
  /** Parks whose name says a playground or the like and nothing notable lies in them: a subset of Parks the reader can switch off (community-parks, PC1). */
  | 'community_parks'
  /** Small places of the places archive, each a subset of its kind with a switch of its own (specs/small-places, decision 0183). */
  | 'plaques' | 'small_memorials' | 'old_stones' | 'wayside_shrines' | 'time_capsules' | 'little_libraries'
  /** Waterfalls, caves, hot springs and old trees, in Green (specs/explore-subtypes XS4, decision 0191). */
  | 'nature'
  /**
   * Zoos and aquariums, in Views & oddities (XS4; the map's other attractions stay with Viewpoints, explore-subtypes
   * audit 12), with amusement, theme and water parks as its subtype (more-attractions audit 1).
   */
  | 'attractions'
  /** Subtypes of contract v4, each a switch under its kind (XS3, decision 0191). */
  | 'statues' | 'murals' | 'fountains' | 'signs'
  | 'markers' | 'war_memorials' | 'battlefields' | 'archaeological_sites'
  | 'bridges' | 'mills' | 'stations' | 'lighthouses' | 'civic_buildings' | 'forts' | 'old_machines' | 'taverns' | 'mausoleums'
  /** Clock towers apart from water towers (specs/poi-hide-from-card HK9, decision 0254). */
  | 'clock_towers' | 'water_towers'
  /**
   * Retired at p12 (HK9, HK10): "Water and clock towers", the two towers' one row before. No row, no switch: a checklist item
   * or a find kept before the split may still carry it (`RETIRED`, `discovery/subtypes.ts`).
   */
  | 'towers'
  | 'gardens' | 'community_gardens' | 'waterfalls' | 'caves' | 'hot_springs' | 'old_trees'
  | 'observatories' | 'concert_halls' | 'carousels'
  | 'nature_reserves' | 'piers' | 'amusement_parks' | 'natural_monuments'
  | 'fire_towers' | 'old_ruins' | 'ghost_towns' | 'natural_oddities' | 'roadside_giants' | 'survey_marks';

/** A place worth offering, from whatever source; cache, tagged with the build it came from. */
export interface Place {
  /** category + normalized name + position rounded to 4 decimals (`placeKey`). */
  key: string;
  name: string;
  category: CategoryId;
  at: LngLat;
  /** Unnamed art or viewpoint, shown with a generic label. */
  generic: boolean;
  build: string;
  /**
   * False for a place that counts toward storefront streets but is never a mark
   * (S19, S20): a cinema, a dog park, a church without a notable name.
   * Missing on rows cached before it: judged by category alone.
   */
  markable?: boolean;
  /**
   * The attraction's kind (E16), set by the tiles adapter on a fresh read. Not
   * kept in the place cache: checklists are built from fresh reads only.
   */
  kind?: Kind;
  /**
   * What the place is: presence's classes (decision 0140, specs/presence-readers), from which its category, kind, mark and
   * bars are read. Set by an adapter on a fresh read and never stored (web's `putPlaces` leaves it out; native stores columns).
   */
  classes?: PresenceClass[];
  /** Who made it and the year, from the places archive's `by` and `year` (specs/place-details, contract v10); absent when it has none. */
  maker?: string;
  made?: string;
}

/** Truth: a place the app has offered. Never cleared. */
export interface Offered {
  key: string;
  name: string;
  category: CategoryId;
  at: LngLat;
  generic: boolean;
  offered_at: number;
  origin: MarkOrigin;
}

export type MarkOrigin = 'scan' | 'ambient';
export type MarkState = 'open' | 'found' | 'dismissed' | 'replaced';

/** Truth: a mark offered on (or before) a walk. The place is a snapshot, so a cache purge leaves it whole. */
export interface Mark {
  id: string;
  /** Null when scanned from the home; the next walk adopts it. */
  walk_id: string | null;
  key: string;
  name: string;
  category: CategoryId;
  at: LngLat;
  generic: boolean;
  origin: MarkOrigin;
  state: MarkState;
  created_at: number;
  resolved_at: number | null;
  capture_id: string | null;
}

export type RecallFrequency = 'once' | 'visit' | 'weekly' | 'monthly';

/** Truth: "remind me here" on a capture. */
export interface Recall {
  capture_id: string;
  frequency: RecallFrequency;
  until: number | null;
  last_fired_at: number | null;
  fired_count: number;
  /** The walk it last fired in: at most once per walk. */
  last_walk_id: string | null;
}

/** Where places come from: map tiles first; a richer source plugs in later. */
export interface PlaceSource {
  placesIn(bounds: [number, number, number, number]): Promise<Place[]>;
}
