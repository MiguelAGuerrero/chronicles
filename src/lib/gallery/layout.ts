// @layer core
import { dayKey, dayLabel } from '../days';
import { faced, facedAt, type Faced } from '../moment';
import type { CapturePatch } from '../captureBus';
import { partOfDay } from '../resurface/context';
import type { Walk } from '../types';
import { capFirst, KIND_WORD, listed, morePlaces, moreWalks, NOT_ON_A_WALK, OTHER_STREETS, OUTSIDE_A_WALK, untitledWalk } from './copy';
import type { Order, Show, Size } from './types';

/**
 * Media gallery (specs/media-gallery): what the grid shows, worked out from the moments and walks it is given.
 * One tile per photo, video or memo piece; a header per day; a block per month or year; rows whose offsets are
 * known before anything is drawn. Pure: the time zone is read only through `dayKey` and `dayLabel` (days.ts).
 */

export type TileKind = 'photo' | 'video' | 'voice';

export interface Tile {
  /** The piece's id: one tile per piece (MG3). */
  key: string;
  momentId: string;
  kind: TileKind;
  /** The piece's own time. */
  t: number;
  walkId: string | null;
  /** The moment, faced at this piece: its small copy, edits and media (MG4, MG11). */
  face: Faced;
  /** A memo's or a video's length, in ms; null when unknown. */
  lengthMs: number | null;
}

const KINDS = new Set<string>(['photo', 'video', 'voice']);

/**
 * Every photo, video and memo piece of every kept moment, loose or in a finished walk, in the Sort's order, ties
 * by id (MG3, MG18). Notes have no tile. A moment of an open walk, or of a walk not read, is left out (0098).
 * `show` keeps one kind (MG9).
 */
export function galleryTiles(moments: Faced[], walks: Walk[], show: Show, order: Order): Tile[] {
  const byId = new Map(walks.map((w) => [w.id, w]));
  const out: Tile[] = [];
  for (const m of moments) {
    if (m.walk_id) {
      const w = byId.get(m.walk_id);
      if (!w || w.open) continue;
    }
    for (const p of m.pieces) {
      if (!KINDS.has(p.kind)) continue;
      if (show !== 'all' && p.kind !== show) continue;
      const len = p.kind === 'photo' ? null : Number(p.body);
      out.push({
        key: p.id,
        momentId: m.id,
        kind: p.kind as TileKind,
        t: p.t,
        walkId: m.walk_id,
        face: facedAt(m, p.id),
        lengthMs: len != null && Number.isFinite(len) && len > 0 ? len : null,
      });
    }
  }
  const dir = order === 'newest' ? -1 : 1;
  return out.sort((a, b) => (a.t !== b.t ? dir * (a.t - b.t) : dir * (a.key < b.key ? -1 : a.key > b.key ? 1 : 0)));
}

/** A memo's or a video's length (MG4): "0:42", "12:05", "1:02:09". */
export function lengthLabel(ms: number): string {
  const s = Math.max(0, Math.round(ms / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const ss = String(s % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`;
}

/** Streets of loose moments, by moment id, as the shell reads them: a name, null for none near, absent while unread. */
export type Streets = Readonly<Record<string, string | null | undefined>>;

/** A walk named as every other screen names it (MG6): its own title, else its time of day and area. */
function walkName(w: Walk): { text: string; own: boolean } {
  const title = w.title?.trim();
  if (title) return { text: title, own: true };
  return { text: untitledWalk(partOfDay(w.started_at), w.area?.trim() || null), own: false };
}

/** A tile's own place (MG15): its walk, else its street, else "Not on a walk". Lowercase, for the middle of a sentence. */
export function tilePlace(tile: Pick<Tile, 'walkId' | 'momentId'>, walks: ReadonlyMap<string, Walk>, streets: Streets): string {
  const w = tile.walkId ? walks.get(tile.walkId) : undefined;
  if (w) return walkName(w).text;
  const street = streets[tile.momentId];
  return street ? `on ${street}` : NOT_ON_A_WALK.toLowerCase();
}

/** A tile, spoken (MG15): "Photo, 9:41 AM, a morning walk in Alfama". `time` is the time of day as the view writes it. */
export function tileLabel(tile: Tile, time: string, walks: ReadonlyMap<string, Walk>, streets: Streets): string {
  return `${KIND_WORD[tile.kind]}, ${time}, ${tilePlace(tile, walks, streets)}`;
}

/** Distinct, in first-seen order. */
function distinct<T>(xs: T[]): T[] {
  return [...new Set(xs)];
}

/** A walk's own title is never shortened to less than this many characters before its "…" (T73). */
const MIN_TITLE = 12;

/** Full-width and wide scripts (Hangul, CJK, kana, full-width forms, emoji): two letters wide. */
const WIDE = [[0x1100, 0x115f], [0x2e80, 0xa4cf], [0xac00, 0xd7a3], [0xf900, 0xfaff], [0xfe30, 0xfe6f], [0xff00, 0xff60], [0xffe0, 0xffe6], [0x1f300, 0x1faff], [0x20000, 0x3fffd]] as const;

/**
 * A character's width in a day's place line, in lower-case Latin letters (T73; the unit `dayLineBudget` counts in).
 * Core cannot measure text, so classes stand in for the font: capitals and "m", "w" are wider than the rest of the
 * alphabet, digits a little, Greek and Cyrillic lower case wider, wide scripts twice. Narrow letters are not
 * credited, to stay on the short side.
 */
export function charWidth(ch: string): number {
  const c = ch.codePointAt(0) ?? 0;
  if (WIDE.some(([lo, hi]) => c >= lo && c <= hi)) return 2;
  if (ch === 'W' || ch === 'M') return 1.8;
  if (ch === 'w' || ch === 'm') return 1.4;
  if (ch !== ch.toLowerCase()) return 1.35;
  if (c >= 0x370 && c <= 0x52f) return 1.3;
  if (c >= 0x30 && c <= 0x39) return 1.1;
  return 1;
}

/** A text's width in a day's place line, in lower-case letters (T73). */
export const lineWidth = (text: string): number => [...text].reduce((w, ch) => w + charWidth(ch), 0);

/**
 * A walk's own title shown shorter (T73): a whole-word prefix of at least twelve characters, then "…", the longest that
 * keeps the title within `max` (a width, `lineWidth`), else the shortest there is. Its words and case are as typed; a
 * title with no such prefix (one long word, or a short one) is returned whole.
 */
export function shortTitle(title: string, max: number): string {
  const prefixes: string[] = [];
  for (const m of title.matchAll(/\S+/g)) {
    const prefix = title.slice(0, (m.index ?? 0) + m[0].length).replace(/[\s,;:.]+$/, '');
    if (prefix.length >= MIN_TITLE && prefix.length + 1 < title.length) prefixes.push(prefix);
  }
  const fits = prefixes.filter((p) => lineWidth(p) + 1 <= max);
  const pick = fits.length ? fits[fits.length - 1] : prefixes[0];
  return pick === undefined ? title : `${pick}…`;
}

/**
 * A day's place line (MG6), from the tiles under it, in their order: its walks by name (three at most; with more, the
 * first two and the rest in words), and its loose moments by street once read. Where the walks part and the clause
 * after it, ", and outside a walk", are wider than `budget` (what the line's lines hold, `dayLineBudget`, in
 * `lineWidth` units), the longest walk titles that have words after them are shown shorter, so the clause is not cut
 * off, and only when that brings them within the budget; a title that ends the line, and the streets' list, are never
 * measured (T73).
 */
export function dayLine(tiles: Tile[], walks: ReadonlyMap<string, Walk>, streets: Streets, budget = Infinity): string {
  const walkIds = distinct(tiles.filter((t) => t.walkId && walks.has(t.walkId)).map((t) => t.walkId as string));
  const loose = tiles.filter((t) => !t.walkId || !walks.has(t.walkId));
  const names = walkIds.map((id) => walkName(walks.get(id) as Walk));
  const streetNames = distinct(loose.map((t) => streets[t.momentId]).filter((s): s is string => !!s));
  const streetList = streetNames.length > 2 ? listed([...streetNames.slice(0, 2), OTHER_STREETS]) : listed(streetNames);
  if (!names.length) return streetList ? `${NOT_ON_A_WALK}, on ${streetList}` : NOT_ON_A_WALK;
  const shown = Math.min(names.length, names.length > 3 ? 2 : 3);
  const compose = (texts: string[], withStreets: boolean): string => {
    const items = names.length > 3 ? [...texts.slice(0, 2), moreWalks(names.length - 2)] : texts;
    const line = loose.length ? `${listed(items)}, ${OUTSIDE_A_WALK}${withStreets && streetList ? ` on ${streetList}` : ''}` : listed(items);
    return names[0].own ? line : capFirst(line);
  };
  const widthOf = (texts: string[]): number => lineWidth(compose(texts, false));
  let texts = names.map((n) => n.text);
  // A title gives way only with words after it: another walk, the rest in words, or the clause.
  const followed = (k: number): boolean => k < shown - 1 || shown < names.length || loose.length > 0;
  const order = texts.slice(0, shown).map((_, k) => k).filter((k) => names[k].own && followed(k)).sort((a, b) => lineWidth(texts[b]) - lineWidth(texts[a]));
  let cut = texts;
  for (const k of order) {
    const over = widthOf(cut) - budget;
    if (over <= 0) break;
    cut = cut.map((t, i) => (i === k ? shortTitle(t, lineWidth(t) - over) : t));
  }
  // A cut that does not bring the clause in is worse than none (a large text size): the titles stay whole.
  if (widthOf(cut) <= budget) texts = cut;
  return compose(texts, true);
}

/** A day header's side padding, the view's: the day's line has the width inside it (T73). */
export const HEADER_PAD_X = 16;
/** About how wide a lower-case letter of a day's place line is, in ems: English in the system fonts, 0.44 to 0.5 (T73). */
const LINE_EM = 0.5;
/** What a line loses at its end when a word wraps whole, in lower-case letters. */
const WRAP_LOSS = 4;

/**
 * About how much a day's place line holds in its lines at this width and text size, in `lineWidth` units (lower-case
 * letters), on the short side of ordinary text, so the clause that ends the walks part is not cut (T73). Text is not
 * measured here: the view draws it.
 */
export function dayLineBudget(width: number, fontScale = 1): number {
  const perLine = Math.floor((width - 2 * HEADER_PAD_X) / (HEADER_TYPE.lineSize * LINE_EM * Math.max(1, fontScale)));
  return Math.max(MIN_TITLE * 2, HEADER_TYPE.lines * (perLine - WRAP_LOSS));
}

/** A day's title (MG6): "Today", "Yesterday", "Tue, Nov 3", with the year when it is not this year's. */
export function dayTitle(key: string, now: number): string {
  const label = dayLabel(key, now);
  return key.slice(0, 4) === dayKey(now).slice(0, 4) ? label : `${label}, ${key.slice(0, 4)}`;
}

export interface DaySection {
  key: string;
  title: string;
  line: string;
  /** The line before any title is shown shorter: what a screen reader says (T73). */
  lineFull: string;
  tiles: Tile[];
}

/** Tiles under a header for each local day, in the tiles' order (MG6, MG18); `budget` is `dayLine`'s (T73). */
export function galleryDays(tiles: Tile[], walks: ReadonlyMap<string, Walk>, streets: Streets, now: number, budget = Infinity): DaySection[] {
  const groups = new Map<string, Tile[]>();
  for (const t of tiles) {
    const k = dayKey(t.t);
    const g = groups.get(k);
    if (g) g.push(t);
    else groups.set(k, [t]);
  }
  return [...groups].map(([key, ts]) => {
    const lineFull = dayLine(ts, walks, streets);
    return { key, title: dayTitle(key, now), line: budget === Infinity ? lineFull : dayLine(ts, walks, streets, budget), lineFull, tiles: ts };
  });
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export interface Block {
  /** "2025-11" for a month, "2025" for a year. */
  key: string;
  title: string;
  /** The block's first photo in the Sort's order, else its first piece (MG19): a plain rule, never a "best" one. */
  cover: Tile;
  /** Where, in words, the cover's place first (MG19); never blank: with nothing named, the cover's walk by time of day, or the first walk in the Sort's order when the cover is itself outside a walk (T74). */
  line: string;
  /** The cover's own place, for the spoken label (MG15, MG19). */
  coverPlace: string;
  /** The first day in the Sort's order (a month opens Days there) and the first month (a year opens Months there). */
  firstDay: string;
  firstMonth: string;
}

/** A tile's name on a month or a year (MG19): its walk's title or area, else its street; null with neither. */
function blockName(t: Tile, walks: ReadonlyMap<string, Walk>, streets: Streets): string | null {
  const w = t.walkId ? walks.get(t.walkId) : undefined;
  if (w) return w.title?.trim() || w.area?.trim() || null;
  return streets[t.momentId] || null;
}

/** A block per month or per year, in the tiles' order (MG19). */
export function galleryBlocks(tiles: Tile[], walks: ReadonlyMap<string, Walk>, streets: Streets, unit: 'month' | 'year', now: number): Block[] {
  const groups = new Map<string, Tile[]>();
  for (const t of tiles) {
    const day = dayKey(t.t);
    const k = unit === 'month' ? day.slice(0, 7) : day.slice(0, 4);
    const g = groups.get(k);
    if (g) g.push(t);
    else groups.set(k, [t]);
  }
  const thisYear = dayKey(now).slice(0, 4);
  return [...groups].map(([key, ts]) => {
    const cover = ts.find((t) => t.kind === 'photo') ?? ts[0];
    const ordered = [cover, ...ts.filter((t) => t !== cover)];
    const isLoose = (t: Tile) => !t.walkId || !walks.has(t.walkId);
    // Moments outside a walk with no street named are said, so a line never reads as if every picture were a walk's.
    const unnamedLoose = ts.some((t) => isLoose(t) && !streets[t.momentId]);
    // The places in first-seen order, the cover's first (MG19), and where among them the first untitled walk with no
    // area stands: it has no name but its time of day (MG6), so it is said as a day's line says it, and it is one of the
    // three names, so it never leaves the line; the other untitled walks are said in words after the names, as a day's
    // line ends, then the places past the names (T87, T88).
    const places: string[] = [];
    const bareWalks = new Set<string>();
    let walkAt = -1;
    for (const t of ordered) {
      const n = blockName(t, walks, streets);
      if (n) {
        if (!places.includes(n)) places.push(n);
      } else if (t.walkId && walks.has(t.walkId) && !bareWalks.has(t.walkId)) {
        if (!bareWalks.size) walkAt = places.length;
        bareWalks.add(t.walkId);
      }
    }
    const first = [...bareWalks][0];
    const shown = Math.min(places.length, first ? 2 : 3);
    const items = places.slice(0, shown);
    if (first) items.splice(Math.min(walkAt, shown), 0, walkName(walks.get(first) as Walk).text);
    if (bareWalks.size > 1) items.push(moreWalks(bareWalks.size - 1));
    if (shown < places.length) items.push(morePlaces(places.length - shown));
    // With nothing to name but untitled walks, the cover's own walk (T74), else the first walk in the Sort's order
    // when the cover is itself outside a walk; never blank. A line that starts with the walk's words starts with a capital.
    const said = listed(items);
    const named = unnamedLoose && shown === places.length ? `${said}, ${OUTSIDE_A_WALK}` : said;
    const line = !items.length ? NOT_ON_A_WALK : walkAt === 0 ? capFirst(named) : named;
    const year = key.slice(0, 4);
    const title = unit === 'year' ? year : `${MONTHS[Number(key.slice(5, 7)) - 1]}${year === thisYear ? '' : ` ${year}`}`;
    const firstDay = dayKey(ts[0].t);
    return { key, title, cover, line, coverPlace: tilePlace(cover, walks, streets), firstDay, firstMonth: firstDay.slice(0, 7) };
  });
}

/** Rows (MG12): each with its offset and height, known before anything is drawn. */
export type Row =
  | { kind: 'header'; key: string; day: DaySection; offset: number; height: number }
  | { kind: 'tiles'; key: string; tiles: Tile[]; day: string; offset: number; height: number }
  | { kind: 'block'; key: string; block: Block; offset: number; height: number };

/**
 * A day's header type (MG6): its title and up to two lines of place. The view draws with these numbers and the row's
 * height is made from them, so the row always holds what it draws (fix gallery-header: a hand-picked 64 held one line
 * of place, and a second line crushed the title on the web).
 */
export const HEADER_TYPE = { padTop: 10, padBottom: 8, titleSize: 17, titleLine: 22, lineSize: 13, lineLine: 17, lines: 2 } as const;
/** A day header's height at the device's text size (1 on the web; larger with a phone's larger text). */
export const headerHeight = (fontScale = 1): number =>
  Math.ceil(HEADER_TYPE.padTop + HEADER_TYPE.padBottom + (HEADER_TYPE.titleLine + HEADER_TYPE.lines * HEADER_TYPE.lineLine) * Math.max(1, fontScale));
/** The hairline between tiles (MG5). */
export const GAP = 1;
/** Tiles across on a 390 pt phone, by size (MG20). */
export const STEPS: readonly number[] = [3, 5, 7];
const PHONE_W = 390;
/** Never a tile under a thumb's target (MG20). */
export const MIN_TILE = 44;

/** Tiles across (MG5, MG20): the size's step on a phone, more as the screen widens so a tile keeps about its size. */
export function columnsFor(width: number, size: Size): number {
  const step = STEPS[size];
  let cols = Math.max(step, Math.round(width / (PHONE_W / step)));
  while (cols > 1 && cellSize(width, cols) < MIN_TILE) cols -= 1;
  return cols;
}

/** A square cell's side. */
export const cellSize = (width: number, cols: number): number => (width - GAP * (cols - 1)) / cols;

/** Days as rows: a header, then rows of tiles (MG5, MG12, MG16). */
export function dayRows(days: DaySection[], width: number, size: Size, fontScale = 1): { rows: Row[]; cols: number; cell: number } {
  const cols = columnsFor(width, size);
  const cell = cellSize(width, cols);
  const rows: Row[] = [];
  let offset = 0;
  const headerH = headerHeight(fontScale);
  for (const d of days) {
    rows.push({ kind: 'header', key: `h:${d.key}`, day: d, offset, height: headerH });
    offset += headerH;
    for (let i = 0; i < d.tiles.length; i += cols) {
      const height = cell + GAP;
      rows.push({ kind: 'tiles', key: `r:${d.key}:${i}`, tiles: d.tiles.slice(i, i + cols), day: d.key, offset, height });
      offset += height;
    }
  }
  return { rows, cols, cell };
}

/** A month's or a year's title and one line above its cover, made from the type the view draws with (as the header). */
export const BLOCK_TYPE = { padTop: 10, padBottom: 8, titleSize: 22, titleLine: 28, lineSize: 14, lineLine: 18 } as const;
export const blockTextHeight = (fontScale = 1): number =>
  Math.ceil(BLOCK_TYPE.padTop + BLOCK_TYPE.padBottom + (BLOCK_TYPE.titleLine + BLOCK_TYPE.lineLine) * Math.max(1, fontScale));
/** A cover's height: two thirds of the width, at most 420. */
export const coverHeight = (width: number): number => Math.round(Math.min(420, (width * 2) / 3));

/** Months or years as rows, one per block (MG12, MG19). */
export function blockRows(blocks: Block[], width: number, fontScale = 1): Row[] {
  const height = blockTextHeight(fontScale) + coverHeight(width) + 12;
  return blocks.map((block, i) => ({ kind: 'block', key: `b:${block.key}`, block, offset: i * height, height }));
}

/** The row at a scroll offset (MG12, MG20): the last whose offset is not past it. */
export function rowAt(rows: Row[], offset: number): number {
  let lo = 0;
  let hi = rows.length - 1;
  let found = 0;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (rows[mid].offset <= offset) {
      found = mid;
      lo = mid + 1;
    } else hi = mid - 1;
  }
  return found;
}

/** The day a row belongs to. */
export const dayOfRow = (row: Row): string | null => (row.kind === 'header' ? row.day.key : row.kind === 'tiles' ? row.day : null);

/** An edit saved on one piece (MG14): that piece changes, and its moment is faced again; nothing else moves. */
export function withPiecePatch(moments: Faced[], pieceId: string, patch: CapturePatch): Faced[] {
  const i = moments.findIndex((m) => m.pieces.some((p) => p.id === pieceId));
  if (i < 0) return moments;
  const m = moments[i];
  // A place belongs to the moment (MT5); the rest is the piece's own.
  const { lat, lon, ...media } = patch;
  const pieces = m.pieces.map((p) => (p.id === pieceId ? { ...p, ...media } : p));
  const out = moments.slice();
  out[i] = faced({ id: m.id, walk_id: m.walk_id, t: m.t, lat: lat !== undefined ? lat : m.lat, lon: lon !== undefined ? lon : m.lon, segment_id: m.segment_id, pieces });
  return out;
}
