// @layer core
import { distanceM } from '../geo';
import type { LngLat } from '../types';
import { normalizeName } from './places';
import { ARTWORK_WORDS, isArtworkClass, UNNAMED_ARTWORK, type PresenceClass } from '../presence/presence';
import type { Kind, Place } from './types';

/*
 * The places archive beside the map's own places (decision 0103): one mark per place (PW8). The owner's removals
 * and adds are applied when the archive is built, in chronicles-data (`edits.json`, decision 0108), never here.
 */

/** PW8: two sources' places are one within this distance, by name, whatever category each gives. */
export const SAME_PLACE_M = 50;

const same = (a: { name: string; at: LngLat }, b: { name: string; at: LngLat }) =>
  normalizeName(a.name) === normalizeName(b.name) && distanceM(a.at, b.at) <= SAME_PLACE_M;

/**
 * Remarkable-and-public audit 5 (the owner, Nov 9): a large place's two points can sit apart (Wikidata's at a
 * cemetery's gate, the map's mid-grounds), so the same name and category are one place within this.
 */
export const SAME_KIND_M = 200;

const samePlace = (t: Place, a: Place) =>
  same(t, a) || (t.category === a.category && normalizeName(t.name) === normalizeName(a.name) && distanceM(t.at, a.at) <= SAME_KIND_M);

/**
 * XS14 (the second review, Nov 17): an unnamed map place and an unnamed archive place of one category within this are one
 * place: the map's untyped artwork reads "Public art", the archive's statue "A statue", so their names never match.
 */
export const SAME_UNNAMED_M = 20;

/** XS14, explore-subtypes audit 3: only an unnamed artwork and an unnamed statue, mural or sculpture are one thing. */
const isArtwork = (p: { classes?: readonly PresenceClass[] }) => !!p.classes && isArtworkClass(p.classes);
const twins = (t: Place, a: Place) => t.generic && a.generic && isArtwork(t) && isArtwork(a) && distanceM(t.at, a.at) <= SAME_UNNAMED_M;

/** PW8: the map's places and the archive's, a place in both kept once, with the archive's category and kind. */
export function mergePlaces(tiles: Place[], archive: Place[]): Place[] {
  if (!archive.length) return tiles;
  // Indexed by name (performance.md: never a scan of one list inside a loop over the other); unnamed ones by category.
  const byName = new Map<string, Place[]>();
  const unnamed = new Map<string, Place[]>();
  for (const a of archive) {
    const k = normalizeName(a.name);
    byName.set(k, [...(byName.get(k) ?? []), a]);
    if (a.generic && isArtwork(a)) unnamed.set(a.category, [...(unnamed.get(a.category) ?? []), a]);
  }
  const kept = tiles.filter((t) => {
    if ((byName.get(normalizeName(t.name)) ?? []).some((a) => samePlace(t, a))) return false;
    return !(t.generic && (unnamed.get(t.category) ?? []).some((a) => twins(t, a)));
  });
  return [...kept, ...archive];
}

/** PD19, PD20: the kinds that are a statue, a sculpture or a mural, the only ones whose names are ever matched loosely. */
const ART_KINDS: ReadonlySet<Kind> = new Set<Kind>(['public_art', 'statues', 'murals']);

/** PD19: an artwork's name less the words that only say what it is; '' when nothing else is left. */
export const artName = (name: string): string => normalizeName(normalizeName(name).replace(ARTWORK_WORDS, ' '));

type Artish = { name: string; at: LngLat; kind?: Kind; generic?: boolean };
/** PD19, PD20: two artworks whose names differ only by those words, within 50 m. */
function sameArt(a: Artish, b: Artish): boolean {
  if (a.generic || b.generic || !a.kind || !b.kind || !ART_KINDS.has(a.kind) || !ART_KINDS.has(b.kind)) return false;
  const n = artName(a.name);
  return !!n && n === artName(b.name) && distanceM(a.at, b.at) <= SAME_PLACE_M;
}

/** Two kept rows that are one place read at two times: one name, or one artwork, within 50 m (specs/place-details PD22). */
export const sameKept = (a: Artish, b: Artish): boolean => same(a, b) || sameArt(a, b);

/**
 * places-worth-the-stop audit 1-2: a place that matches a find (same name within 50 m, any category) carries the
 * find's key, so a place found under the map's key, or under an earlier archive's position, stays found and is
 * never found twice when the archive's version of it replaces it.
 */
export function keepFindKeys<T extends { key: string; name: string; at: LngLat; generic?: boolean; kind?: Kind; classes?: readonly PresenceClass[] }>(
  places: T[],
  finds: { key: string; name: string; at: LngLat; generic?: boolean; kind?: Kind }[],
): T[] {
  if (!finds.length) return places;
  // PD20: a find matched by its own name is that place's; only one no place matches so is looked for under an artwork's other name.
  const loose = finds.filter((x) => x.kind && ART_KINDS.has(x.kind) && !x.generic && !places.some((p) => p.key === x.key || same(p, x)));
  return places.map((p) => {
    // explore-subtypes audit 4: a found unnamed map artwork stays found as the archive's unnamed statue or mural it merged into.
    const art = p.generic && isArtwork(p);
    const f = finds.find((x) => same(p, x) || (art && x.generic && x.name === UNNAMED_ARTWORK && distanceM(p.at, x.at) <= SAME_UNNAMED_M));
    if (!f && loose.length) {
      const i = loose.findIndex((x) => sameArt(p, x));
      // One find is one place: the first that matches takes it.
      if (i >= 0) return { ...p, key: loose.splice(i, 1)[0].key };
    }
    return f && f.key !== p.key ? { ...p, key: f.key } : p;
  });
}
