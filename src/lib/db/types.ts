// @layer core
import type { Area, WalkArea } from '../areas/types';
import type { OutlineTile } from '../areas/outlines';
import type { WalkTile } from '../walk/types';
import type { AtlasArea } from '../atlas/atlas';
import type { Complex } from '../complexes/types';
import type { WalkLine } from '../pastLines/core';
import type { Mark, Offered, Place, Recall } from '../discovery/types';
import type { StoredReaction } from '../reactions/core';
import type { StoredPin } from '../myPins/core';
import type { Transcript } from '../transcript/core';
import type { ChecklistArea, ChecklistItem, ExploreRead, Find } from '../explore/explore';
import type { LandingRow } from '../landing/view';
import type { ThreadsChange, ThreadsData } from '../threads/types';
import type { Capture, GapDecision, LngLat, Moment, Pause, Still, StreetSegment, TracePoint, VisitedSegment, Walk, WalkSummary } from '../types';

/**
 * Local-only storage, mirroring the concept doc's tables. Native uses
 * expo-sqlite; web uses IndexedDB. Nothing leaves the device. Writes are
 * serialized so the background recorder and the UI never interleave.
 */

/** Street pieces written per transaction by `putSegments` (DC10): small enough that the page draws between batches. */
export const SEGMENT_BATCH = 150;

export interface Db {
  createWalk(walk: Walk): Promise<void>;
  updateWalk(id: string, patch: Partial<Omit<Walk, 'id'>>): Promise<void>;
  /** Marks every walk to snap again (a rule change, `tiles.ts`): one write, never one per walk (performance review, Nov 18). */
  clearSnappedBuilds(): Promise<void>;
  getWalk(id: string): Promise<Walk | null>;
  listWalks(): Promise<Walk[]>;
  getOpenWalk(): Promise<Walk | null>;

  appendPoints(points: TracePoint[]): Promise<void>;
  getPoints(walkId: string): Promise<TracePoint[]>;

  /**
   * Keeps a moment and its pieces in one write (MT3, decision 0123): a moment is never kept without a piece, and an
   * id is used once (the first stays).
   */
  addMoment(moment: Moment): Promise<void>;
  /** A moment's own fields: its place (MT5), and its walk. A piece's update never moves them. */
  updateMoment(id: string, patch: Partial<Pick<Moment, 'walk_id' | 'lat' | 'lon' | 'segment_id'>>): Promise<void>;
  /** One piece's media fields: its caption, edit, small copy or text. */
  updatePiece(id: string, patch: Partial<Omit<Capture, 'id' | 'moment_id'>>): Promise<void>;
  /**
   * Adds a piece to a moment that exists (moment stacks MS3): the moment's own place and time are untouched; the
   * piece keeps its own time; a piece id is used once. Rejects for a missing moment.
   */
  addPiece(momentId: string, piece: Capture): Promise<void>;
  /**
   * Deletes pieces by id, in one transaction (MS13): their moments stay, with their reminders, finds, threads and
   * links; the walks' counts follow. Rejects, deleting nothing, if that would leave a moment with no piece:
   * deleting a moment's last piece is `deleteMoments`. Media files are the caller's.
   */
  deletePieces(ids: string[]): Promise<void>;
  /**
   * Takes a piece out of its moment and keeps it as a moment of its own (moment stacks MS16), in one transaction: the
   * new moment's id, walk, time and place as given, the piece unchanged but for its moment. The original keeps its
   * other pieces, threads, links, reminder and find. Rejects, changing nothing, for a missing piece or a moment's last.
   */
  splitPiece(pieceId: string, moment: Omit<Moment, 'pieces'>): Promise<void>;
  /**
   * Stack with previous (decision 0197): the entry's pieces move into the previous moment, each keeping its own time
   * and media, and the emptied entry's moment row goes, in one transaction. The previous moment's own row (place, time,
   * threads, links, reminder, find) is never edited. Rejects, changing nothing, for a missing moment or two on different
   * walks, so a walk's counts never move. The caller offers it only for an entry nothing points at (`referencesTo`).
   */
  joinMoment(fromId: string, intoId: string): Promise<void>;
  /**
   * Whether a thread, a reply or link, a reminder, a find or a reaction points at a moment by its id (SW8). One entry
   * for every table that holds a moment id; a new table is added here with a decision, and the contract lists them.
   */
  referencesTo(id: string): Promise<{ thread: boolean; link: boolean; reminder: boolean; find: boolean; reaction: boolean }>;
  /** A walk's moments, with their pieces, in time order. */
  getMoments(walkId: string): Promise<Moment[]>;
  /** Every moment, loose or in a walk, with from <= t < to, in time order (days, M6). */
  momentsBetween(from: number, to: number): Promise<Moment[]>;
  /** The moments of no walk, with their pieces, in time order: the whole-app backup's read (BK5), never a screen's. */
  looseMoments(): Promise<Moment[]>;
  /** Moments by id, from any walk (a reminder notification's), skipping missing ones, in time order. */
  getMomentsByIds(ids: string[]): Promise<Moment[]>;
  /** Moments of every walk, and loose ones, whose place lies inside the bounds, in time order. */
  momentsIn(bounds: [number, number, number, number]): Promise<Moment[]>;

  /**
   * Deletes a walk and everything tied to it, in one transaction (D1): its
   * trace, pauses, captures, summary, visited and area rows (areas no walk
   * uses go too), finds, reminders, marks, gap decisions (G14) and meta; later walks' new streets
   * are counted again without it (D7). Media files are the caller's.
   */
  deleteWalk(walkId: string): Promise<void>;
  /**
   * Deletes moments by id, in one transaction (D2, D3, MT6): their pieces and
   * reminders, and their finds unless `keepFinds`; their walks' counts drop
   * (D9). Media files are the caller's.
   */
  deleteMoments(ids: string[], opts?: { keepFinds?: boolean }): Promise<void>;

  /**
   * The owner's threads (OT18, decision 0104): threads, memberships and replies. Truth, never derived; a moment's
   * own row is never touched by them.
   */
  listThreads(): Promise<ThreadsData>;
  /**
   * Applies one change in one transaction: puts replace a row of the same key, a deleted thread takes its memberships
   * (never a moment or a link), and a thread the change leaves with fewer than two members is dissolved with it (OT15).
   * `deleteMoments` and `deleteWalk` take the memberships and links of the moments they delete the same way (OT16, OT17).
   */
  applyThreads(change: ThreadsChange): Promise<void>;

  /** Starts a pause; at most one pause is open per walk. */
  startPause(walkId: string, at: number): Promise<void>;
  /** Ends the walk's open pause, if any. */
  endPause(walkId: string, at: number): Promise<void>;
  getPauses(walkId: string): Promise<Pause[]>;

  /** Starts a still spell (Motion, MO8); at most one is open per walk. */
  startStill(walkId: string, at: number): Promise<void>;
  /** Ends the walk's open still spell, if any. */
  endStill(walkId: string, at: number): Promise<void>;
  getStills(walkId: string): Promise<Still[]>;

  /** A walk's kept and dismissed stretches across gaps (Filling gaps, G10): truth, kept with the walk. */
  getGapDecisions(walkId: string): Promise<GapDecision[]>;
  /** Keeps or dismisses a stretch; the same walk and t0 replaces it. */
  putGapDecision(d: GapDecision): Promise<void>;

  /** Caches street segments derived outside a snap (streets around the walker). */
  /**
   * Caches street pieces. Written in batches of `SEGMENT_BATCH`, the page drawing between them (DC10). If `shouldStop`
   * says so before the write starts, nothing is written; a write once started finishes, so no tile is half stored (audit 5).
   */
  putSegments(segments: StreetSegment[], shouldStop?: () => boolean): Promise<void>;

  /**
   * Stores freshly derived segments, the walk's visited rows and summary in one
   * transaction. With `placed`, the walk's area rows are replaced too, and
   * areas no walk refers to any more are dropped; without it (the place points
   * could not be read) the walk keeps the areas it had.
   */
  saveSnap(
    walkId: string,
    segments: StreetSegment[],
    visited: VisitedSegment[],
    summary: WalkSummary,
    placed?: { areas: Area[]; rows: WalkArea[] } | null,
    /** False leaves the walk unmarked (snapped_build null), so its next replay snaps it again. */
    complete?: boolean,
  ): Promise<void>;
  /** Every area any walk was placed in. */
  listAreas(): Promise<Area[]>;
  /** Every walk's area rows: what the places view is built from. */
  listWalkAreas(): Promise<WalkArea[]>;
  /** Cached segments whose geometry touches the bounds. */
  getSegmentsIn(bounds: [number, number, number, number]): Promise<StreetSegment[]>;
  getVisited(walkId: string): Promise<VisitedSegment[]>;
  /** Every segment id any walk has credited. */
  visitedSegmentIds(): Promise<Set<string>>;
  /** Street keys visited by walks that started before `startedAt`. */
  streetKeysBefore(startedAt: number): Promise<Set<string>>;
  listSummaries(): Promise<WalkSummary[]>;
  /** One walk's summary, or null: a replay reads its own, never the whole table (performance review, Nov 18). */
  getSummary(walkId: string): Promise<WalkSummary | null>;

  /** Caches places read from the tiles (v1 discovery); same key, newer row. */
  putPlaces(places: Place[]): Promise<void>;
  /** Cached places inside the bounds. */
  placesIn(bounds: [number, number, number, number]): Promise<Place[]>;
  /** A walk's marks, kept from the retired scan (read by old walks' replays); `null` gives the home's. */
  listMarks(walkId: string | null): Promise<Mark[]>;
  /** The retired scan's offered places (truth, `KEPT_STORES`), as an older app kept them; nothing writes them now. The backup's read (BK2). */
  listOffered(): Promise<Offered[]>;
  /** Remind me here on a capture (R1): sets or replaces its flag. */
  setRecall(r: Recall): Promise<void>;
  /** Stop reminding me, or a "once" that fired (R6, R8). */
  clearRecall(captureId: string): Promise<void>;
  listRecalls(): Promise<Recall[]>;

  /**
   * A moment's reactions (RX28, decision 0176): truth, one row per moment and family, never a field of the moment.
   * `reaction: null` deletes the family's row. `deleteMoments` and `deleteWalk` take a moment's rows; a piece split out takes none.
   */
  setReaction(r: StoredReaction): Promise<void>;
  /** A moment's changed rows in one transaction (RL10): every one is kept, or none; a row with `reaction: null` deletes. */
  setReactions(rows: StoredReaction[]): Promise<void>;
  listReactions(): Promise<StoredReaction[]>;

  /**
   * The walker's own pins (specs/pins, PN6, decision 0277): truth, never derived, not part of any walk. `addPin` keeps a row
   * (an id already there is replaced, so an Undo can put one back); `renamePin` sets or clears its name; `deletePin` of a
   * missing id does nothing. `deleteWalk`, `deleteMoments` and `purgeDerived` never touch them (PN8).
   */
  addPin(pin: StoredPin): Promise<void>;
  renamePin(id: string, name: string | null): Promise<void>;
  deletePin(id: string): Promise<void>;
  listPins(): Promise<StoredPin[]>;

  /** A memo's words, read on the phone (decision 0169): one per capture, replaced by capture. A cache beside the memo. */
  setTranscript(t: Transcript): Promise<void>;
  clearTranscript(captureId: string): Promise<void>;
  listTranscripts(): Promise<Transcript[]>;

  /** Remembers an analyzed area (L11); the same key replaces it (L12). */
  putLanding(row: LandingRow): Promise<void>;
  listLandings(): Promise<LandingRow[]>;

  /** Explore atlas (AT12): areas listed near you and their ring reads, a cache; the same key replaces a row. */
  putAtlasAreas(rows: AtlasArea[]): Promise<void>;
  listAtlasAreas(): Promise<AtlasArea[]>;

  /** Complexes (CX14): derived rows, one per building; the same id replaces; cleared with the derived stores. */
  putComplexes(rows: Complex[]): Promise<void>;
  /** The complexes whose bounding box meets the box of `spanDeg` degrees around a point. */
  complexesNear(at: LngLat, spanDeg: number): Promise<Complex[]>;

  /** Town outlines (TO12): what each read tile held, a cache keyed `x/y`; the same key replaces a tile. */
  putOutlineTiles(tiles: OutlineTile[]): Promise<void>;
  /** The tiles of these keys that were read, in key order. */
  getOutlineTiles(keys: string[]): Promise<OutlineTile[]>;

  /**
   * Where I've been (WB14): each walk's walked line, a cache of its trace keyed by walk, with the z12 tiles it crosses;
   * the same walk replaces its line and its tiles. Not tied to the tile build, so `purgeDerived` keeps it; `deleteWalk` takes it.
   */
  putWalkLine(line: WalkLine): Promise<void>;
  /** The lines crossing any of these tiles, each once, in walk order. */
  getWalkLinesIn(tiles: string[]): Promise<WalkLine[]>;
  /** Every kept line's walk and rule code, never its runs: what is stale is decided from this. */
  listWalkLineCodes(): Promise<{ walk_id: string; code: string }[]>;
  /** Removes a walk's line and its tiles; a walk with none is a no-op. */
  deleteWalkLine(walkId: string): Promise<void>;

  /** Walkability (WK2): what each read z14 tile held, a cache keyed `x/y`; the same key replaces a tile. */
  putWalkTiles(tiles: WalkTile[]): Promise<void>;
  /** The tiles of these keys that were read, in key order. */
  getWalkTiles(keys: string[]): Promise<WalkTile[]>;

  /**
   * One explore read in one transaction (E2, E4): each built area's items are
   * replaced and its checklist stored; orphan items are added; where the read
   * happened is recorded. Finds are never touched.
   */
  saveChecklists(r: { areas: ChecklistArea[]; items: ChecklistItem[]; read: ExploreRead }): Promise<void>;
  listChecklistAreas(): Promise<ChecklistArea[]>;
  /** Checklist items (and orphans) inside the bounds. */
  checklistItemsIn(bounds: [number, number, number, number]): Promise<ChecklistItem[]>;
  /** Where explore reads happened, under which build (derived). */
  listExploreReads(): Promise<ExploreRead[]>;
  /** A capture found a place (E8); the first find of a place stands. */
  addFind(f: Find): Promise<void>;
  /** Removes a place's find only when that moment made it (a tie undone, PO12); the moment stays, the place can be found again. */
  removeFind(key: string, captureId: string): Promise<void>;
  /** Every find, or one walk's. */
  listFinds(walkId?: string): Promise<Find[]>;

  getMeta(key: string): Promise<string | null>;
  setMeta(key: string, value: string): Promise<void>;
  /**
   * Drops the derived stores (`DERIVED_STORES`: street segments, places, explore reads, atlas areas) and marks every walk for re-snapping. Run
   * when the tile build changes: history is recomputed from the trace, never
   * patched. Each walk's visited rows and summary stay until its re-snap
   * replaces them, so the log and new-street counts keep working meanwhile.
   */
  purgeDerived(): Promise<void>;
}
