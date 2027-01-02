// @layer core
import { hoodAt } from '../areas/hoods';
import { townAt, withOutlines, type OutlineSet } from '../areas/outlines';
import type { AreaLevel, PlaceCandidate } from '../areas/types';
import { categoryOf } from '../discovery/categories';
import { isMarkable } from '../discovery/noise';
import { keepFindKeys, sameKept } from '../discovery/archiveMerge';
import { isOffered } from '../discovery/places';
import { isKindHidden, kindParent } from '../discovery/refinements';
import { DEFAULT_OFF, foundRows, keepTheLows, passedNames, RETIRED, SUBTYPES } from '../discovery/subtypes';
import type { CategoryId, Kind, Place } from '../discovery/types';
import { boundsOf, distanceM, nearPoints, projector, type Bounds } from '../geo';
import type { LngLat } from '../types';
import { spansCover, type Spans } from './placesSpans';
import { numberWord } from '../resurface/lines';

export type { Kind } from '../discovery/types';

/*
 * Explore (v1 slice 5), the pure part: every area walked gets a checklist of
 * its attractions, and a "?" shows only for those within your range. Nothing
 * here reads storage or the map; the runtime (`exploreRun.ts`) and the
 * screens call in.
 */

/** Meta, per walk recorded before decision 0234: it explored at some point, so its replay counts what it passed from then (E11). A newer walk's passes are read from `places_spans:<walk>`. */
export const exploredKey = (walkId: string) => `explored:${walkId}`;
/** The pass-by distance a walk was walked with (TC9), kept beside `explored:<walk>`. */
export const walkPassKey = (walkId: string) => `walk_pass:${walkId}`;

export const EXPLORE_RULES = {
  /** One read covers this much around its centre (E2), with the tile decoder. */
  readM: 1500,
  /** A fix this far from every read of the current build is read again (E5). */
  rereadM: 1000,
  /** The "?" range setting (E20). */
  rangeDefault: 100,
  rangeMin: 60,
  rangeMax: 300,
  rangeStep: 20,
  /** How close counts as passing a place (TC6, TC7): 4-20 m in steps of 2, about 8 m by default. */
  passDefault: 8,
  passMin: 4,
  passMax: 20,
  passStep: 2,
  /** At most this many "?" near you (E6), and along a route (E23). */
  cap: 8,
  routeCap: 20,
  /** A "?" is named within this of an accepted fix, and a capture this close finds it (E7, E8). */
  revealM: 60,
  /** A failed read waits this long and this far before trying again (E5). */
  retryMs: 120_000,
  retryM: 100,
} as const;

export interface KindInfo {
  id: Kind;
  label: string;
  /** Ionicons name. */
  icon: string;
  /** XS2: the heading it sits under in "What I'm into". */
  category: CategoryId;
}

/** SP3, XS3: each subtype's icon (small-places ui 1: an easel reads as art; a sheet with lines as a sign with words). */
const SUBTYPE_ICON: Partial<Record<Kind, string>> = {
  statues: 'body-outline', murals: 'brush-outline', fountains: 'water-outline', signs: 'megaphone-outline',
  markers: 'trail-sign-outline', plaques: 'document-text-outline', war_memorials: 'ribbon-outline', small_memorials: 'flower-outline',
  battlefields: 'shield-outline', archaeological_sites: 'hammer-outline',
  bridges: 'git-commit-outline', mills: 'aperture-outline', stations: 'train-outline', lighthouses: 'bulb-outline', civic_buildings: 'briefcase-outline',
  forts: 'shield-half-outline', clock_towers: 'time-outline', old_machines: 'construct-outline', taverns: 'beer-outline', old_stones: 'pin-outline',
  wayside_shrines: 'flame-outline', mausoleums: 'cube-outline',
  gardens: 'sunny-outline', community_gardens: 'nutrition-outline', waterfalls: 'rainy-outline', caves: 'triangle-outline', hot_springs: 'thermometer-outline',
  old_trees: 'git-network-outline', nature_reserves: 'binoculars-outline', piers: 'boat-outline', natural_monuments: 'prism-outline',
  observatories: 'planet-outline', concert_halls: 'musical-notes-outline', little_libraries: 'bookmarks-outline', carousels: 'sync-circle-outline',
  fire_towers: 'bonfire-outline', amusement_parks: 'rocket-outline', old_ruins: 'grid-outline', ghost_towns: 'moon-outline', natural_oddities: 'earth-outline', roadside_giants: 'balloon-outline',
  survey_marks: 'locate-outline', time_capsules: 'hourglass-outline',
};

/** SP3, XS5: the subtypes of a kind, as rows of "What I'm into", each with its own icon, under its parent's heading. */
function small(parent: Kind, category: CategoryId): KindInfo[] {
  return SUBTYPES.filter((s) => s.parent === parent).map((s) => ({ id: s.kind, label: s.label, icon: SUBTYPE_ICON[s.kind] ?? 'ellipse-outline', category }));
}

/** The "What I'm into" switches, in their order under the five headings (E16, XS2). */
export const KINDS: readonly KindInfo[] = [
  { id: 'public_art', label: 'Public art', icon: 'color-palette-outline', category: 'art' },
  ...small('public_art', 'art'),
  { id: 'monuments', label: 'Monuments and memorials', icon: 'flag-outline', category: 'history' },
  // SP2, SP3, SP10 (decision 0183): small places, each a subset after its parent; XS3 (decision 0191): every subtype so.
  ...small('monuments', 'history'),
  // RP8, RP18: the archive's listed buildings and structures, named for what they are, never their listing (decision 0109).
  { id: 'structures', label: 'Buildings and structures', icon: 'home-outline', category: 'history' },
  ...small('structures', 'history'),
  { id: 'churches', label: 'Places of worship', icon: 'business-outline', category: 'history' },
  ...small('churches', 'history'),
  { id: 'cemeteries', label: 'Cemeteries', icon: 'rose-outline', category: 'history' },
  ...small('cemeteries', 'history'),
  { id: 'parks', label: 'Parks and gardens', icon: 'leaf-outline', category: 'parks' },
  // PC6: a subset of Parks the reader can switch off; the rest stay. Named only here and on a found place (PC16).
  { id: 'community_parks', label: 'Community parks', icon: 'people-outline', category: 'parks' },
  ...small('parks', 'parks'),
  // XS4 (decision 0191): waterfalls, caves, hot springs and old trees; named for what they are, never "wonders" (XS25).
  { id: 'nature', label: 'Nature', icon: 'partly-sunny-outline', category: 'parks' },
  ...small('nature', 'parks'),
  { id: 'museums', label: 'Museums and galleries', icon: 'images-outline', category: 'culture' },
  ...small('museums', 'culture'),
  { id: 'theatres', label: 'Theaters', icon: 'ticket-outline', category: 'culture' },
  ...small('theatres', 'culture'),
  // PK11-PK13: community centres (by a notable name), arts centres and libraries, in Culture (the owner, Nov 10).
  { id: 'community', label: 'Community spaces', icon: 'reader-outline', category: 'culture' },
  ...small('community', 'culture'),
  { id: 'viewpoints', label: 'Viewpoints and attractions', icon: 'eye-outline', category: 'viewpoints' },
  ...small('viewpoints', 'viewpoints'),
  // XS4, explore-subtypes audit 12: zoos and aquariums, named for what they are; the map's other attractions stay with
  // Viewpoints. more-attractions audit 1 (the owner, Nov 18): amusement, theme and water parks are its own row under it.
  { id: 'attractions', label: 'Zoos and aquariums', icon: 'paw-outline', category: 'viewpoints' },
  ...small('attractions', 'viewpoints'),
  // PW4: follies, roadside giants, natural oddities and the like, from the places archive (decision 0103).
  { id: 'curiosities', label: 'Curiosities', icon: 'telescope-outline', category: 'viewpoints' },
  ...small('curiosities', 'viewpoints'),
];

/** small-places ui 2: what a subset row tells a screen reader of its parent ("Part of Monuments and memorials"); none for a kind of its own. */
export function kindHint(id: Kind): string | undefined {
  const parent = kindParent(id);
  return parent ? `Part of ${kindOf(parent).label}` : undefined;
}

export const kindOf = (id: Kind): KindInfo => {
  const k = KINDS.find((x) => x.id === id);
  if (k) return k;
  // HK10: a kind retired by a split (a find of "Water and clock towers") keeps its old words, under its parent's heading.
  const old = RETIRED[id];
  return old ? { id, label: old.label, icon: 'ellipse-outline', category: kindOf(old.parent).category } : KINDS[0];
};

/** The checklist an area keeps: kept, never purged; rebuilt when its build is old (E4, E13). */
export interface ChecklistArea {
  key: string;
  level: Extract<AreaLevel, 'neighborhood' | 'town'>;
  name: string;
  /** The area's own map point: the home's Area rows carry the same one. */
  at: LngLat;
  build: string;
  built_at: number;
  count: number;
  /** The places archive version it was built with, or null without one (PW12); missing on rows from before. */
  archive: string | null;
}

/** One attraction on a checklist: a snapshot of the place, so a cache purge leaves it whole (E13). */
export interface ChecklistItem {
  key: string;
  /** Null for a place no area reaches (E3): shown as you pass, never counted. */
  area_key: string | null;
  name: string;
  category: CategoryId;
  kind: Kind;
  at: LngLat;
  generic: boolean;
  /** Who made it and when (specs/place-details), a cache of the places archive's; absent when it has none. */
  maker?: string;
  made?: string;
  /**
   * When a read of its area no longer had it (PD22): kept for the walks that ended before, read only when asked
   * (`checklistItemsIn`'s `gone`). Absent while it is there.
   */
  gone_at?: number;
}

/** A capture that found a place (E8): kept. */
export interface Find {
  key: string;
  area_key: string | null;
  walk_id: string | null;
  capture_id: string;
  found_at: number;
  name: string;
  category: CategoryId;
  kind: Kind;
  at: LngLat;
  generic: boolean;
}

/** Where a read happened, under which build (derived: a build change clears it, so areas are read again). */
export interface ExploreRead {
  key: string;
  centre: LngLat;
  build: string;
  read_at: number;
  candidates: PlaceCandidate[];
}

export type AreaRef = { level: ChecklistArea['level']; name: string; at: LngLat };

/** How far around its point an area's checklist reaches: its own reach, at most one read (E3, audit 2). */
const coverM = (c: { reachM: number }) => Math.min(c.reachM, EXPLORE_RULES.readM);

/** The same area seen twice: one level and name, points within 1 km (audit 5: a town's point moves with the zoom it came from). */
export const SAME_AREA_M = 1000;
export const sameArea = (a: { level: string; name: string; at: LngLat }, b: { level: string; name: string; at: LngLat }) =>
  a.level === b.level && a.name === b.name && distanceM(a.at, b.at) <= SAME_AREA_M;

/** Candidates with each area once, the first seen standing for the rest. */
export function uniqueAreas(cs: PlaceCandidate[]): PlaceCandidate[] {
  const out: PlaceCandidate[] = [];
  for (const c of cs) if (!out.some((o) => sameArea(o, c))) out.push(c);
  return out;
}

/** The key of an area's checklist: level, name and its point to 4 decimals, as the home's Area rows have them. */
export const checklistKey = (a: AreaRef): string => JSON.stringify([a.level, a.name, a.at[0].toFixed(4), a.at[1].toFixed(4)]);

/**
 * The area a point belongs to (E3): the nearest neighborhood within its
 * reach, inside the point's town (TO6); else its town: the one whose outline
 * holds it (TO11), else the town or city within reach, the closer for its
 * size; else none. Only as far as a checklist can see (audit 2): a city's
 * 10 km outskirts, or a place inside a town's outline but past its list's
 * reach, are orphans, never the neighbor's.
 */
export function areaFor(at: LngLat, candidates: PlaceCandidate[], outlines: OutlineSet | null = null): AreaRef | null {
  const cands = withOutlines(candidates, outlines);
  const town = townAt(at, cands, outlines, { within: coverM });
  // HB8: the neighborhood is decided as placing decides it, by the town at its own reach; the cap above is for the town returned.
  const hood = hoodAt(at, cands, townAt(at, cands, outlines), outlines, coverM);
  // A shape's far corner is past what its checklist reads around its point: that is the town's, or no one's, never dropped (audit 3).
  const seen = hood && distanceM(at, hood.at) <= coverM(hood) ? hood : null;
  if (seen) return { level: 'neighborhood', name: seen.name, at: seen.at };
  if (!town || distanceM(at, town.c.at) > coverM(town.c)) return null;
  return { level: 'town', name: town.c.name, at: town.c.at };
}


/** Whether a read around `centre` saw all of the area, so its checklist is whole. */
const covers = (centre: LngLat, c: PlaceCandidate) => distanceM(centre, c.at) + coverM(c) <= EXPLORE_RULES.readM + 1;

/**
 * PW12: an area built without the places archive while this read has one, or with an older version, is rebuilt.
 * With no archive in this read (offline, outside every region), what was built stays.
 */
export function archiveStale(builtWith: string | null | undefined, now: string | null): boolean {
  return now != null && (builtWith ?? null) !== now;
}

/**
 * tend explore T65 (decision 0267, amending E4): the areas whose checklist items hold a kind a split retired (`RETIRED`,
 * `discovery/subtypes.ts`), less those in `tried`. Such an area counts as stale on entry, beside `archiveStale`: read
 * again, its places take their own kinds. An orphan (no area) is left as it is.
 */
export function retiredAreas(items: Pick<ChecklistItem, 'area_key' | 'kind'>[], tried?: ReadonlySet<string>): Set<string> {
  const out = new Set<string>();
  for (const i of items) if (i.area_key && RETIRED[i.kind] && !tried?.has(i.area_key)) out.add(i.area_key);
  return out;
}

/** The places archive's tag for a point: one for the whole read, or, with the pipeline's blocks, per point (PP13). */
export type ArchiveAt = string | null | ((at: LngLat) => string | null);
export const archiveTagAt = (archive: ArchiveAt | undefined, at: LngLat): string | null =>
  typeof archive === 'function' ? archive(at) : (archive ?? null);

/**
 * One read's checklists (E2, E3): each attraction (markable, with a kind)
 * goes to its area; only areas the read saw whole are built, with 0 when they
 * hold nothing, so they aren't read again. Places no area reaches are kept as
 * orphans (area null), shown but never counted. Areas already built for this
 * build are never rebuilt or stolen from (audit 3): `built` holds them, and
 * `known` the candidates earlier reads found, so a place keeps its area even
 * when this read can't see that area's point.
 */
export function buildChecklists(o: {
  places: Place[];
  candidates: PlaceCandidate[];
  centre: LngLat;
  build: string;
  now: number;
  built?: Pick<ChecklistArea, 'level' | 'name' | 'at'>[];
  known?: PlaceCandidate[];
  /** Town borders read around the centre (TO11): an outline-only town gets a list too. */
  outlines?: OutlineSet | null;
  /** The places archive version this read used, or null (PW12); per point with blocks (PP13). */
  archive?: ArchiveAt;
  /** Finds so far: a place matching one keeps its key (places-worth-the-stop audit 1-2). */
  finds?: (Pick<Find, 'key' | 'name' | 'at'> & Partial<Pick<Find, 'kind' | 'generic'>>)[];
}): { areas: ChecklistArea[]; items: ChecklistItem[] } {
  const built = o.built ?? [];
  const outlines = o.outlines ?? null;
  const candidates = withOutlines(o.candidates, outlines);
  const all = uniqueAreas([...candidates, ...(o.known ?? [])]);
  const areas = new Map<string, ChecklistArea>();
  for (const c of uniqueAreas(candidates)) {
    if ((c.level !== 'neighborhood' && c.level !== 'town') || !covers(o.centre, c)) continue;
    if (built.some((b) => sameArea(b, c))) continue;
    const ref: AreaRef = { level: c.level, name: c.name, at: c.at };
    areas.set(checklistKey(ref), { key: checklistKey(ref), ...ref, build: o.build, built_at: o.now, count: 0, archive: archiveTagAt(o.archive, ref.at) });
  }
  const items: ChecklistItem[] = [];
  for (const p of keepFindKeys(o.places, o.finds ?? [])) {
    if (!p.kind || !isMarkable(p)) continue;
    // A place keyed twice (it straddles a rounding line) is one place.
    if (isOffered(p, items)) continue;
    const ref = areaFor(p.at, all, outlines);
    let key: string | null = null;
    if (ref) {
      const mine = [...areas.values()].find((x) => sameArea(x, ref));
      // Its area is built already (it holds it), or not seen whole here (its own read builds it).
      if (!mine) continue;
      key = mine.key;
    } else if (distanceM(p.at, o.centre) > EXPLORE_RULES.readM) continue;
    items.push({ key: p.key, area_key: key, name: p.name, category: p.category, kind: p.kind, at: p.at, generic: p.generic, ...(p.maker ? { maker: p.maker } : {}), ...(p.maker && p.made ? { made: p.made } : {}) });
    if (key) areas.get(key)!.count++;
  }
  return { areas: [...areas.values()], items };
}

/**
 * tend explore audit 58: the box of kept items a read looks at for a retired kind. Every item of an area the read sees whole
 * lies within 1.5 km of the area's point, itself within 1.5 km of the centre (`covers`).
 */
export const heldBounds = (centre: LngLat): Bounds => boundsOf([centre], EXPLORE_RULES.readM * 2)!;

/**
 * One read's checklists over what is stored (E4, PW12, PP13; tend explore T65, audit 58): the areas of this build stay as
 * built (audit 3), less one built with another archive version (`archiveStale`) and one whose items in `held` (the kept
 * items in `heldBounds`) hold a retired kind; those are built again, and their items replaced.
 */
export function checklistsOfRead(
  o: Omit<Parameters<typeof buildChecklists>[0], 'built'> & { done: ChecklistArea[]; held: Pick<ChecklistItem, 'area_key' | 'kind'>[] },
): { areas: ChecklistArea[]; items: ChecklistItem[] } {
  const { done, held, ...read } = o;
  const retired = retiredAreas(held);
  const built = done.filter((a) => a.build === o.build && !archiveStale(a.archive, archiveTagAt(o.archive, a.at)) && !retired.has(a.key));
  return buildChecklists({ ...read, built });
}

/**
 * Where to read next, or null (E2, E4, E5): around the fix's area point when
 * that area has no checklist of this build; around the fix itself when no
 * read of this build is within 1 km of it.
 */
export type ReadAsk = {
  fix: LngLat;
  candidates: PlaceCandidate[];
  areas: (Pick<ChecklistArea, 'level' | 'name' | 'at' | 'build'> & { key?: string; archive?: string | null })[];
  reads: Pick<ExploreRead, 'centre' | 'build'>[];
  build: string;
  outlines?: OutlineSet | null;
  /**
   * The places archive version known here (audit 3): an area built with an older one, or none, is read again. With
   * blocks it is asked at the area's own point, never the fix's, so an area by a block's edge isn't read on every fix (PP13).
   */
  archive?: ArchiveAt;
  /** tend explore T65: the keys of areas whose items hold a retired kind (`retiredAreas`): read again too. */
  retired?: ReadonlySet<string>;
};
export function readCentre(o: ReadAsk): LngLat | null {
  return aimOf(o).centre;
}

/** Where `readCentre` reads, and the area holding a retired kind it reads around for that, if any (tend explore audit 56). */
function aimOf(o: ReadAsk): { centre: LngLat | null; retired: string | null } {
  const near = o.reads.some((r) => r.build === o.build && distanceM(r.centre, o.fix) <= EXPLORE_RULES.rereadM);
  if (!near) return { centre: o.fix, retired: null };
  const ref = areaFor(o.fix, uniqueAreas(o.candidates), o.outlines ?? null);
  if (!ref) return { centre: null, retired: null };
  const kept = (a: ReadAsk['areas'][number]) => a.build === o.build && !archiveStale(a.archive, archiveTagAt(o.archive, a.at)) && !(a.key != null && o.retired?.has(a.key));
  if (o.areas.some((a) => kept(a) && sameArea(a, ref))) return { centre: null, retired: null };
  // tend explore audit 55: one stale for a retired kind is read around its own stored point, the only one a read can see it
  // whole from (a town's z11 and z14 points differ), so the read builds it again and it heals.
  const stale = retiredOf(ref, o);
  return { centre: stale?.at ?? ref.at, retired: stale?.key ?? null };
}

/**
 * tend explore audit 56: the key of the area holding a retired kind that a read around `centre` (what `readCentre` gave for
 * `o`) was aimed at, or null: a read around the fix for another reason, or none, aims at no area.
 */
export function retiredAimed(o: ReadAsk, centre: LngLat | null): string | null {
  return centre ? aimOf(o).retired : null;
}

/** tend explore audit 56: the aimed area, when the items around you after its read still hold a retired kind of it, else null. */
export function retiredToMark(aimed: string | null, items: Pick<ChecklistItem, 'area_key' | 'kind'>[]): string | null {
  return aimed != null && retiredAreas(items).has(aimed) ? aimed : null;
}

/** The area holding a retired kind that `ref` names (`sameArea`), of this build, or null (tend explore audit 55). */
function retiredOf<A extends { key?: string; level: string; name: string; at: LngLat; build: string }>(
  ref: AreaRef,
  o: { areas: A[]; build: string; retired?: ReadonlySet<string> },
): A | null {
  if (!o.retired?.size) return null;
  return o.areas.find((a) => a.key != null && o.retired!.has(a.key) && a.build === o.build && sameArea(a, ref)) ?? null;
}

/** After a failed read, the next waits 2 min and 100 m walked (E5). */
export function retryAllowed(fail: { at: LngLat; t: number } | null, fix: LngLat, now: number): boolean {
  if (!fail) return true;
  return now - fail.t >= EXPLORE_RULES.retryMs && distanceM(fail.at, fix) >= EXPLORE_RULES.retryM;
}

/** Points every 500 m along a route, each checked with `readCentre`, so each area on the way is read once (E23). */
export function routeProbes(route: LngLat[], stepM = EXPLORE_RULES.readM / 3): LngLat[] {
  if (!route.length) return [];
  const out: LngLat[] = [route[0]];
  let carried = 0;
  for (let i = 1; i < route.length; i++) {
    const a = route[i - 1];
    const b = route[i];
    const len = distanceM(a, b);
    let along = stepM - carried;
    while (along <= len) {
      const f = along / len;
      out.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]);
      along += stepM;
    }
    carried = len - (along - stepM);
  }
  // The destination too: its own area matters most.
  const end = route[route.length - 1];
  if (distanceM(out[out.length - 1], end) > stepM / 5) out.push(end);
  return out;
}

/** The pass-by setting, clamped to 4-20 m in 2 m steps (TC7). */
export function clampPass(m: number): number {
  const r = EXPLORE_RULES;
  if (!Number.isFinite(m)) return r.passDefault;
  const stepped = r.passMin + Math.round((m - r.passMin) / r.passStep) * r.passStep;
  return Math.max(r.passMin, Math.min(r.passMax, stepped));
}

/**
 * A walk's stored pass-by distance (TC9). A walk with none was walked before the setting, when passing was
 * naming (60 m): it keeps that, so its replay's lines stay (the lows stay in; audit 7).
 */
export function passFor(raw: string | null): number {
  if (raw == null || raw === '') return EXPLORE_RULES.revealM;
  return clampPass(Number(raw));
}

/** The meta write that gives an open walk its pass-by distance: at the start, and when the drawer's slider moves (audit 1). */
export const passMeta = (walkId: string, passM: number): [string, string] => [walkPassKey(walkId), String(clampPass(passM))];

/** The range setting, clamped to 60-300 m in 20 m steps (E20). */
export function clampRange(m: number): number {
  const r = EXPLORE_RULES;
  if (!Number.isFinite(m)) return r.rangeDefault;
  const stepped = r.rangeMin + Math.round((m - r.rangeMin) / r.rangeStep) * r.rangeStep;
  return Math.max(r.rangeMin, Math.min(r.rangeMax, stepped));
}

export type MarkState = 'unknown' | 'named' | 'found';
export interface ShownMark {
  item: ChecklistItem;
  state: MarkState;
}

/**
 * The marks to draw on an exploring walk (E6-E8, E17): found places at any
 * distance; unfound ones of shown kinds within range, nearest first, at most
 * 8, named within 60 m or once revealed on this walk.
 */
export function visibleMarks(o: {
  items: ChecklistItem[];
  here: LngLat | null;
  rangeM: number;
  found: Set<string>;
  hidden: Set<Kind>;
  revealed: Set<string>;
}): ShownMark[] {
  const out: ShownMark[] = [];
  const near: { item: ChecklistItem; d: number }[] = [];
  for (const item of o.items) {
    if (o.found.has(item.key)) {
      out.push({ item, state: 'found' });
      continue;
    }
    if (!o.here || isKindHidden(o.hidden, item.kind)) continue;
    const d = distanceM(o.here, item.at);
    if (d <= o.rangeM) near.push({ item, d });
  }
  near.sort((a, b) => a.d - b.d);
  for (const { item, d } of near.slice(0, EXPLORE_RULES.cap)) {
    out.push({ item, state: d <= EXPLORE_RULES.revealM || o.revealed.has(item.key) ? 'named' : 'unknown' });
  }
  return out;
}

/** The unfound places within 60 m of a capture at `at`, whatever their kind, nearest first (E8, E18). */
export function findCandidates(at: LngLat, items: ChecklistItem[], found: Set<string>): ChecklistItem[] {
  const near: { item: ChecklistItem; d: number }[] = [];
  for (const x of items) {
    if (found.has(x.key) || near.some((n) => n.item.key === x.key)) continue;
    const d = distanceM(at, x.at);
    if (d <= EXPLORE_RULES.revealM) near.push({ item: x, d });
  }
  near.sort((a, b) => a.d - b.d);
  return near.map((n) => n.item);
}

/**
 * The place a capture finds by itself: the one unfound place within 60 m. With two or more in reach
 * the nearest is only a guess (a park's marker can sit farther than a statue in it), so nothing is
 * found: the walker taps a mark to make a moment about it.
 */
export function findFor(at: LngLat, items: ChecklistItem[], found: Set<string>): ChecklistItem | null {
  const c = findCandidates(at, items, found);
  return c.length === 1 ? c[0] : null;
}

/** An explore read's key: its centre to five places (about a metre). */
export const readKey = (centre: LngLat): string => `${centre[0].toFixed(5)},${centre[1].toFixed(5)}`;

/**
 * What an explore read asked for while another may run does (E5, E22; tend explore 15): with none running it starts; for
 * the running read's own centre it shares that read; for another centre it waits for that read to end, then reads its own,
 * never told that the running read was its area's.
 */
export function readJoin(runningAt: LngLat | null, centre: LngLat): 'start' | 'join' | 'wait' {
  if (!runningAt) return 'start';
  return readKey(runningAt) === readKey(centre) ? 'join' : 'wait';
}

/** The places an accepted fix came within 60 m of: named, never found, by walking past (E7). */
export function revealedKeys(items: ChecklistItem[], fixes: LngLat[]): Set<string> {
  const near = nearPoints(fixes, EXPLORE_RULES.revealM);
  return new Set(items.filter((x) => near(x.at)).map((x) => x.key));
}

/**
 * Faint marks on the way (E22, E23): unfound places of shown kinds within
 * range of the route ahead, in the order the route reaches them, at most 20,
 * leaving out the ones already shown near you.
 */
export function routeMarks(o: {
  items: ChecklistItem[];
  route: LngLat[];
  rangeM: number;
  exclude: Set<string>;
  found: Set<string>;
  hidden: Set<Kind>;
}): ChecklistItem[] {
  if (o.route.length < 2) return [];
  const proj = projector(o.route[0]);
  const pts = o.route.map(proj);
  const starts: number[] = [0];
  for (let i = 1; i < pts.length; i++) starts.push(starts[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const hits: { item: ChecklistItem; along: number }[] = [];
  for (const item of o.items) {
    if (o.exclude.has(item.key) || o.found.has(item.key) || isKindHidden(o.hidden, item.kind)) continue;
    const p = proj(item.at);
    let best = Infinity;
    let along = 0;
    for (let i = 1; i < pts.length; i++) {
      const [ax, ay] = pts[i - 1];
      const dx = pts[i][0] - ax;
      const dy = pts[i][1] - ay;
      const len2 = dx * dx + dy * dy;
      const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, ((p[0] - ax) * dx + (p[1] - ay) * dy) / len2));
      const d = Math.hypot(p[0] - (ax + t * dx), p[1] - (ay + t * dy));
      if (d < best) [best, along] = [d, starts[i - 1] + t * Math.sqrt(len2)];
    }
    if (best <= o.rangeM) hits.push({ item, along });
  }
  return hits.sort((a, b) => a.along - b.along).slice(0, EXPLORE_RULES.routeCap).map((h) => h.item);
}

/** The places that just came into range, each alerting once a walk (E19). */
export const alertsDue = (unknownKeys: string[], alerted: Set<string>): string[] => unknownKeys.filter((k) => !alerted.has(k));

/**
 * The places the pocket alert counts: every unfound mark in range, a "?" or
 * one already named within 60 m (audit 1, 5: at the 60 m range, or a fix
 * landing inside 60 m, a place is never a bare "?").
 */
/** MD17: storefront streets are remembered while Places or Storefronts is on, never otherwise (what Explore mode's `remember` did). */
export const rememberStorefronts = (o: { places: boolean; storefronts: boolean }): boolean => o.places || o.storefronts;

/** MD18: the "What I'm into" row shows while Places or the Sights route leaning is on, or Everyday places (EP1: its kinds are there). */
export const intoRowShown = (o: { places: boolean; sights: boolean; everyday?: boolean }): boolean => o.places || o.sights || !!o.everyday;

export const alertKeys = (shown: ShownMark[]): string[] => shown.filter((s) => s.state !== 'found').map((s) => s.item.key);

/**
 * The pocket alert's decision (E19, PA2, PA3): which places to mark as alerted,
 * and whether to nudge, once for all of them. Nothing with the switch off, with Places
 * off (nothing is shown to alert about), on a ride, or while a range is previewed in settings (audit 2:
 * the preview's places would use up their alert).
 */
export function pocketAlert(o: { places: boolean; haptic: boolean; riding: boolean; previewing: boolean; nearKeys: string[]; alerted: Set<string> }): { mark: string[]; nudge: boolean } {
  if (!o.places || !o.haptic || o.riding || o.previewing) return { mark: [], nudge: false };
  const mark = alertsDue(o.nearKeys, o.alerted);
  return { mark, nudge: mark.length > 0 };
}

/**
 * The places a walk has alerted, from a map the walk screen keeps for the
 * app's life, so closing the walk screen (minimize) and opening it again
 * doesn't alert them twice (audit 3). Only the latest few walks are kept. A
 * reload starts again (deferred).
 */
export function alertedFor(byWalk: Map<string, Set<string>>, walkId: string | null): Set<string> {
  if (!walkId) return new Set();
  let s = byWalk.get(walkId);
  if (!s) {
    s = new Set();
    byWalk.set(walkId, s);
    for (const k of byWalk.keys()) if (byWalk.size > 4) byWalk.delete(k);
  }
  return s;
}

/** The pocket alert switch's note, in the Start dialog and the Explore settings (PA5). */
export const POCKET_ALERT_NOTE = 'Two soft taps when a “?” comes into range. Needs Places on.';

/**
 * A home place's finds (E10): its checklist is found by the area's level, name
 * and point, which the home's Area rows carry too. Only the finds themselves,
 * never how many there are or how many remain (the owner, Nov 5, decision 0099).
 * Null where the place has no checklist.
 */
export function placeFinds(
  a: { level: AreaLevel; name: string; lon: number; lat: number },
  areas: ChecklistArea[],
  finds: Find[],
): Find[] | null {
  if (a.level !== 'neighborhood' && a.level !== 'town') return null;
  const here = { level: a.level, name: a.name, at: [a.lon, a.lat] as LngLat };
  // The nearest same-named list: a town's point differs with the zoom it was read at (audit 5).
  const list = areas.filter((x) => sameArea(x, here)).sort((x, y) => distanceM(x.at, here.at) - distanceM(y.at, here.at))[0];
  if (!list) return null;
  return finds.filter((f) => f.area_key === list.key);
}

type Found = { name: string; category: CategoryId; generic: boolean; kind?: Kind };

/**
 * At a capture's stop in the replay: the place it found (E11); an unnamed one
 * by its label alone. Labelled by its kind, as on the walk's card (audit, UI);
 * a mark found before explore has only its category.
 */
export const foundLine = (f: Found): string =>
  f.generic ? `Found: ${f.name}` : `Found: ${f.name} · ${f.kind ? kindOf(f.kind).label : categoryOf(f.category).label}`;

/** explore-subtypes audit 10: the replay's finds, unnamed ones of one type folded into their plural (SP21), as the card's list. */
export const replayFound = (found: readonly { name: string; generic: boolean }[]): string | null => foundList(foundRows(found).map((f) => f.name));

/**
 * The card's finds by name (E11): "Found RISD Museum · Old North Church", three at most, then how many more, in words,
 * "and two more" (tend replay T31).
 */
export function foundList(names: string[]): string | null {
  if (!names.length) return null;
  const shown = names.slice(0, names.length > 4 ? 3 : 4).join(' · ');
  const more = names.length - (names.length > 4 ? 3 : names.length);
  return `Found ${shown}${more > 0 ? ` and ${numberWord(more)} more` : ''}`;
}

/**
 * What a walk passed without stopping (E11, audit 9): places of shown kinds
 * named by a fix after exploring began, not found on this walk.
 */
/** Fixes further apart in time than this are a gap, not a walk between them (audit 6). */
const SEGMENT_MS = 15_000;

/**
 * When the walk first came within `passM` of a place: at a fix, or along the line between two fixes close in time
 * (a walker at 1.4 m/s still crosses a 4 m disc between fixes after a thin-out, audit 6). Null if it never did.
 */
function firstPass(fixes: { at: LngLat; t: number }[], at: LngLat, passM: number): number | null {
  const p = projector(at);
  for (let i = 0; i < fixes.length; i++) {
    const b = p(fixes[i].at);
    if (Math.hypot(b[0], b[1]) <= passM) return fixes[i].t;
    const prev = fixes[i - 1];
    if (!prev || fixes[i].t - prev.t > SEGMENT_MS) continue;
    const a = p(prev.at);
    const dx = b[0] - a[0], dy = b[1] - a[1];
    const len2 = dx * dx + dy * dy;
    const u = len2 === 0 ? 0 : Math.max(0, Math.min(1, -(a[0] * dx + a[1] * dy) / len2));
    if (Math.hypot(a[0] + u * dx, a[1] + u * dy) <= passM) return fixes[i].t;
  }
  return null;
}

/**
 * PD20: the places around you, with every one you found in `box` that the list no longer holds (a pack dropped it): its
 * find is a snapshot, so its pin and card stay. A find taken back leaves nothing here.
 */
export function withFinds(items: ChecklistItem[], finds: Find[], [w, s, e, n]: Bounds): ChecklistItem[] {
  const have = new Set(items.map((i) => i.key));
  const lost = finds.filter((f) => !have.has(f.key) && f.at[0] >= w && f.at[0] <= e && f.at[1] >= s && f.at[1] <= n);
  return lost.length
    ? [...items, ...lost.map(({ key, area_key, name, category, kind, at, generic }) => ({ key, area_key, name, category, kind, at, generic }))]
    : items;
}

/**
 * PD22: the places a walk could have passed: those there now, and those gone since it ended, each once (one that only moved
 * or changed its name is there already). A walk still open has only what is there.
 */
export function passable(items: ChecklistItem[], endedAt: number | null): ChecklistItem[] {
  const out = items.filter((i) => i.gone_at == null);
  const gone = endedAt == null ? [] : items.filter((i) => i.gone_at != null && i.gone_at >= endedAt);
  if (!gone.length) return out;
  // Indexed by a ~110 m cell, never one list inside the other (performance.md).
  const cell = (x: number, y: number) => `${x},${y}`;
  const at = (i: ChecklistItem): [number, number] => [Math.floor(i.at[0] / 0.001), Math.floor(i.at[1] / 0.001)];
  const grid = new Map<string, ChecklistItem[]>();
  const put = (i: ChecklistItem) => {
    const k = cell(...at(i));
    grid.set(k, [...(grid.get(k) ?? []), i]);
  };
  out.forEach(put);
  for (const g of gone.sort((a, b) => b.gone_at! - a.gone_at!)) {
    const [x, y] = at(g);
    let twin = false;
    // Two cells across: 0.001 of a degree of longitude is under 50 m past 63 degrees north.
    for (let dx = -2; dx <= 2 && !twin; dx++) for (let dy = -1; dy <= 1 && !twin; dy++) twin = (grid.get(cell(x + dx, y + dy)) ?? []).some((o) => sameKept(o, g));
    if (twin) continue;
    out.push(g);
    put(g);
  }
  return out;
}

export interface PassedInput {
  items: ChecklistItem[];
  fixes: { at: LngLat; t: number }[];
  since: number;
  hidden: Set<Kind>;
  foundHere: Set<string>;
  /** How close counts as passing (TC6); the default when absent. */
  passM?: number;
  /** Modes to layers MD9: the spans Places was on; a pass counts only inside one. Absent, `since` decides (a walk before decision 0234). */
  spans?: Spans;
}
export function passedPlaces(o: PassedInput): ChecklistItem[] {
  const shown = o.items.filter((i) => !isKindHidden(o.hidden, i.kind));
  const passM = o.passM ?? EXPLORE_RULES.passDefault;
  const fixes = o.fixes.filter((f) => (o.spans ? spansCover(o.spans, f.t) : f.t >= o.since));
  const named = new Set(shown.filter((x) => firstPass(fixes, x.at, passM) != null).map((x) => x.key));
  const seen = new Set<string>();
  // SP20: small places only when nothing else was passed.
  return keepTheLows(shown.filter((i) => named.has(i.key) && !o.foundHere.has(i.key) && !seen.has(i.key) && !!seen.add(i.key)));
}
export const passedCount = (o: PassedInput): number => passedPlaces(o).length;

/**
 * The places `passedPlaces` names, each with when the walk first came within
 * reach of it (RR15): the replay whispers one or two by name as the walker gets there, more than two once, at the
 * last, as the card says them (RP19, remarkable-and-public audit 14).
 */
export function passedAlong(o: PassedInput): (ChecklistItem & { t: number })[] {
  const fixes = o.fixes.filter((f) => (o.spans ? spansCover(o.spans, f.t) : f.t >= o.since));
  return passedPlaces(o).flatMap((i) => {
    const t = firstPass(fixes, i.at, o.passM ?? EXPLORE_RULES.passDefault);
    return t != null ? [{ ...i, t }] : [];
  });
}

/**
 * The card's low (E11), said in words (tabs audit U13): one or two places by
 * name, else "a few places", never a count. A generic name ("A viewpoint")
 * reads in the sentence's case.
 */
export function passedLine(places: { name: string; generic: boolean }[]): string | null {
  // SP22: two unnamed of one type in the plural ("Passed plaques without stopping").
  const names = passedNames(places);
  return names ? `Passed ${names} without stopping` : null;
}

/** The retired kinds a stored list names (HK9): `kindsIn` drops them, since no row holds them. */
const retiredIn = (raw: string | null): Kind[] => {
  try {
    const v = raw ? JSON.parse(raw) : [];
    return (Array.isArray(v) ? v : []).filter((k): k is Kind => typeof k === 'string' && Object.prototype.hasOwnProperty.call(RETIRED, k));
  } catch {
    return [];
  }
};

const kindsIn = (raw: string | null): Kind[] => {
  try {
    const v = raw ? JSON.parse(raw) : [];
    return (Array.isArray(v) ? v : []).filter((k): k is Kind => KINDS.some((x) => x.id === k));
  } catch {
    return [];
  }
};

/**
 * The "What I'm into" filter as stored (meta `explore_hidden`): the kinds switched off. `known` is the kinds there were
 * when it was saved (meta `explore_kinds_known`). PK18: a choice saved before Community spaces existed keeps hiding the
 * libraries and arts centres it hid under Museums and galleries.
 */
export function parseHidden(raw: string | null, known: string | null = null): Set<Kind> {
  const out = new Set(kindsIn(raw));
  const knew = kindsIn(known);
  // HK9 (decision 0254): "Water and clock towers" off before the split keeps both towers off; a reader who has seen the new
  // rows keeps their own choice.
  for (const [old, r] of Object.entries(RETIRED) as [Kind, NonNullable<(typeof RETIRED)[Kind]>][]) {
    if (retiredIn(raw).includes(old) && !r.now.some((k) => knew.includes(k))) for (const k of r.now) out.add(k);
  }
  if (out.has('museums') && !knew.includes('community')) out.add('community');
  // XS7: zoos and attractions were under "Viewpoints and attractions": off there keeps them off in their own kind.
  if (out.has('viewpoints') && !knew.includes('attractions')) out.add('attractions');
  // more-attractions audit 1: the map's theme parks were under Viewpoints and the archive's amusement parks under the zoos
  // kind: either off before keeps every such park off in its own row.
  if ((out.has('viewpoints') || out.has('attractions')) && !knew.includes('amusement_parks')) out.add('amusement_parks');
  // explore-subtypes audit 5: statues were Monuments, markers "Plaques and markers": a switch off before keeps them off.
  if (out.has('monuments') && !knew.includes('statues')) out.add('statues');
  if ((out.has('monuments') || out.has('plaques')) && knew.includes('plaques') && !knew.includes('markers')) out.add('markers');
  // SP7, SP8: a subset that starts off is off until the reader has seen it (a save writes every kind as known), fresh or updated.
  for (const k of DEFAULT_OFF) if (!knew.includes(k)) out.add(k);
  return out;
}
