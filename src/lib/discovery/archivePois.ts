// @layer core
import type { TileFeature } from '../areas/tilePlaces';
import { ARCHIVE_CLASS_NAMES, archiveClassOf, archiveUnnamedLabel, classDef, classesOfArchive, markClassOf, named } from '../presence/presence';
import type { LngLat } from '../types';
import { isMarkFor } from './curation';
import { placeKey } from './places';
import type { CategoryId, Kind, Place } from './types';

/*
 * The places archive's schema (decision 0103): the only file that knows it, as `tilePois.ts` knows the map
 * tiles'. Each feature is a point with `name`, `class` (the build script's own vocabulary, PW6), `src`, an
 * `id` for deduping (PW7), and since contract v10 perhaps `by` and `year` (specs/place-details). What each class is lives in presence (`classesOfArchive`, specs/presence-readers PS1).
 */

/**
 * PW5: the archive's classes, each to one category and kind, as presence reads them. A test pins it: a new class is a
 * deliberate change (in presence's archive table).
 */
export const ARCHIVE_CLASSES: Record<string, readonly [CategoryId, Kind]> = Object.fromEntries(
  ARCHIVE_CLASS_NAMES.map((cls) => {
    const def = classDef(markClassOf(classesOfArchive(cls))!);
    return [cls, [def.category!, def.kind!] as const];
  }),
);

/**
 * One archive place as the app's `Place`: its classes from presence, its mark from curation, tagged with the archive's version.
 * SP5: a small place may come unnamed (contract v3) and is named by its type, as an unnamed viewpoint is; any other unnamed
 * place is left out.
 */
export function archivePlace(name: string, cls: string, at: LngLat, version: string): Place | null {
  const raw = name.trim();
  const label = raw ? null : archiveUnnamedLabel(cls);
  const n = raw || label;
  const mark = markClassOf(classesOfArchive(cls));
  const category = mark ? classDef(mark).category : undefined;
  if (!mark || !category || !n || !Number.isFinite(at[0]) || !Number.isFinite(at[1])) return null;
  const classes = raw ? named(classesOfArchive(cls), raw) : classesOfArchive(cls);
  const kind = classDef(mark).kind;
  // SP6: an unnamed one keys by its words and its ~10 m cell, so two of one type in a cell are one place, two types two.
  return { key: placeKey(category, n, at), name: n, category, at: [at[0], at[1]], generic: !raw, build: version, markable: isMarkFor(classes), classes, ...(kind ? { kind } : {}) };
}

/** PD14 (specs/place-details, contract v10): a feature's maker and year, each only as the contract writes it; a year needs a maker. */
function makerOf(p: Record<string, unknown>): Pick<Place, 'maker' | 'made'> {
  const maker = typeof p.by === 'string' ? p.by.trim() : '';
  if (!maker) return {};
  return { maker, ...(typeof p.year === 'string' && /^\d{4}$/.test(p.year) ? { made: p.year } : {}) };
}

/** PW5, PW9: an archive tile's points as places; an unnamed place or an unknown class is left out. */
export function placesFromArchive(features: TileFeature[], version: string): Place[] {
  const out = new Map<string, Place>();
  for (const f of features) {
    if (f.geometry?.type !== 'Point') continue;
    const p = f.properties ?? {};
    const name = typeof p.name === 'string' ? p.name : '';
    // explore-subtypes audit 1: a class as its source meant it (a v3 pack's OSM plaques), presence's call.
    const cls = archiveClassOf(String(p.class ?? ''), String(p.src ?? ''));
    const place = archivePlace(name, cls, f.geometry.coordinates as LngLat, version);
    if (place && !out.has(place.key)) out.set(place.key, { ...place, ...makerOf(p) });
  }
  return [...out.values()];
}
