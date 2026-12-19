// @layer shell
import type { CollectedFeatures } from '../../../components/map/types';
import type { ActivityPoint } from '../../activity/points';
import { activityFromTilePois, mergeSources } from '../../activity/points';
import { placesFromTilePois } from '../../discovery/tilePois';
import { parseHidden } from '../../explore/explore';
import { gradeStreets } from '../../landing/grade';
import { metaStore } from '../../meta';
import { withTimeout } from '../../placeAll';
import type { Ports } from '../../ports/types';
import { untilEnd } from '../../quietEnd/core';
import { deriveSegments } from '../../streets';
import { tilesIn } from '../../tileMath';
import type { LngLat, StreetSegment } from '../../types';
import { SCENIC } from '../rules';
import { corridorBounds, greenFromTiles, newToYouFrom, NEW_TO_YOU, sightsFrom, type Signals } from '../scenicSignals';

/** One read of the corridor: its streets, and what a scenic route leans toward. */
export interface ScenicRead {
  segments: StreetSegment[];
  signals: Signals;
}

/** The two reads it makes, passed in: both reach the network (and `fetchTiles` the db singleton). */
export interface ScenicIo {
  fetchTiles(url: string, tiles: [number, number][], zoom?: number, shouldStop?: () => boolean): Promise<CollectedFeatures>;
  readOverture(tiles: [number, number][], shouldStop?: () => boolean): Promise<{ release: string; points: ActivityPoint[] } | null>;
}

/** What a read is asked for besides the corridor: the walks (New to you is switched on) and the open walk's own trace. */
export interface ScenicOpts {
  newToYou?: boolean;
  openTrace?: LngLat[][];
}

/**
 * NU3, NU4: every walk's street keys (one `streetKeysBefore`, the replay's own read), unless a walk near the way has no visited rows
 * yet: a stopped walk not snapped (`snapped_build` null) with a fix in the corridor, or more than `unreadCap` of them (each would read
 * its trace; after a rules change every walk is one, until its replay opens). Then nothing is called new.
 */
async function readWalked(p: Pick<Ports, 'db'>, from: LngLat, to: LngLat): Promise<{ keys: Set<string>; unread: boolean; first: boolean }> {
  const stopped = (await p.db.listWalks()).filter((w) => !w.open);
  const unsnapped = stopped.filter((w) => w.snapped_build == null);
  if (unsnapped.length > NEW_TO_YOU.unreadCap) return { keys: new Set(), unread: true, first: false };
  const [w0, s0, e0, n0] = corridorBounds(from, to);
  for (const w of unsnapped) {
    const near = untilEnd(await p.db.getPoints(w.id), w.ended_at).some((q) => q.lon >= w0 && q.lon <= e0 && q.lat >= s0 && q.lat <= n0);
    if (near) return { keys: new Set(), unread: true, first: false };
  }
  // tend navigation T90: no stopped walk at all, so the walk under way is the first.
  return { keys: await p.db.streetKeysBefore(Number.MAX_SAFE_INTEGER), unread: false, first: stopped.length === 0 };
}

/** How often the read of the walks asks whether the find was cancelled (audit 3). */
const STOP_POLL_MS = 50;

/**
 * `p`'s answer, or null as soon as `shouldStop` says so (polled) or `p` fails: a read that cannot be cancelled (a store's `getAll`)
 * never holds a cancelled find up, so a new Go here is accepted at once (tend navigation 2, 3: Cancel holds wherever it lands).
 */
function whileGoing<T>(p: Promise<T>, shouldStop: () => boolean): Promise<T | null> {
  return new Promise((resolve) => {
    let done = false;
    const finish = (v: T | null) => {
      done = true;
      resolve(v);
    };
    const poll = () => {
      if (done) return;
      if (shouldStop()) finish(null);
      else setTimeout(poll, STOP_POLL_MS);
    };
    p.then(finish, () => finish(null));
    poll();
  });
}

/**
 * The read behind a scenic route (SR13, SR9): the z14 tiles of the corridor between the two ends
 * from the tile host, and Overture's places for the same tiles, as "What's here?" reads them.
 * Its streets and places join today's caches, tagged with the build; the green, the sights and the
 * graded storefront streets are made from it and never kept. Any failure, or a Cancel, gives null.
 * With `opts.newToYou` it also reads the walks, beside the tiles, bounded by `readMs`: a failure or a time-out there gives
 * `unread` (no New to you row), never a failed read of the corridor. Without it no walk, trace or visited row is read.
 */
export function createScenicRead(p: Pick<Ports, 'db'>, io: ScenicIo, readMs: number = NEW_TO_YOU.readMs) {
  const meta = metaStore(p.db);
  return {
    async read(from: LngLat, to: LngLat, shouldStop: () => boolean, opts: ScenicOpts = {}): Promise<ScenicRead | null> {
      try {
        const [url, build] = await Promise.all([meta.get('tile_url'), meta.get('tile_build')]);
        if (!url || !build) return null;
        const tiles = tilesIn(corridorBounds(from, to));
        if (tiles.length > SCENIC.maxTiles) return null;
        const [features, overture, walked] = await Promise.all([
          io.fetchTiles(url, tiles, undefined, shouldStop),
          io.readOverture(tiles, shouldStop).catch(() => null),
          opts.newToYou ? whileGoing(withTimeout(readWalked(p, from, to), readMs, 'The read of your walks').catch(() => null), shouldStop) : null,
        ]);
        if (shouldStop()) return null;
        const segments = deriveSegments(features.roads, features.names, build);
        const places = placesFromTilePois(features.pois, build);
        await p.db.putSegments(segments).catch(() => {});
        await p.db.putPlaces(places).catch(() => {});
        const points = mergeSources(activityFromTilePois(features.pois), overture?.points ?? []);
        const centre: LngLat = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2];
        const storefronts = gradeStreets({ centre, points, segments }).graded.map((g) => ({ name: g.name, grade: g.grade, lines: g.lines }));
        // PK18: read as the switches read it, so a choice saved before a kind existed hides what it hid.
        const [off, known] = await Promise.all([meta.get('explore_hidden').catch(() => null), meta.get('explore_kinds_known').catch(() => null)]);
        const hidden = parseHidden(off ? JSON.stringify(off) : null, known ? JSON.stringify(known) : null);
        const found = new Set((await p.db.listFinds().catch(() => [])).map((f) => f.key));
        const green = greenFromTiles(features.landcover ?? [], places.filter((x) => x.category === 'parks'));
        if (shouldStop()) return null;
        const signals: Signals = { green, sights: sightsFrom(places, hidden, found), storefronts };
        if (opts.newToYou) signals.newToYou = walked && !walked.unread ? newToYouFrom(segments, walked.keys, false, opts.openTrace, walked.first) : newToYouFrom([], new Set(), true);
        return { segments, signals };
      } catch {
        return null;
      }
    },
  };
}
