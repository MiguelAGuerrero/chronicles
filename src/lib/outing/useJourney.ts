// @layer view
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { KINDS } from '../explore/explore';
import { loadSettings } from '../explore/settings';
import { indexOf } from '../gazetteer/loader';
import { bundledGazetteer } from '../gazetteer/source';
import { boundsOf, distanceM } from '../geo';
import { useKindWalkPrefs } from '../kindWalk/useKindWalk';
import { travelMode } from '../nav/handoff';
import type { Waypoint } from '../nav/types';
import { roads } from '../roads';
import type { RoadAnswer } from '../roads/service';
import { thinLine } from '../roads/thin';
import { GET_THERE_M } from '../startPlan';
import { startChoice } from './choice';
import type { LngLat } from '../types';
import { useStore } from '../useStore';
import { useUnits } from '../useUnits';
import { openWalkId } from '../walkPlanner/app';
import { ceilingFor } from '../walkPlanner/settings';
import { outingPrefs, outingService, walkedTowns } from './app';
import { areaKey, areasAround, areasToward, bandStepAt, bandSteps, bandWidthM, lineLenM, newTowns, townsAlong, withoutAreas, type Area, type TownRow } from './areas';
import { journeyPlan, type JourneyPlan } from './journeyPlan';
import type { Want } from './candidates';
import { canAnother, dotReachM, noStopHere, openRow, picksAfter, settleTaken, takenAreas, toggleTaken, townNear, townRows as rowsOfLine, townsOffered, wayPoints, YOURS, yoursState, type ClosedRow, type ReadState } from './journeyPick';
import { DOT_APART_PX, separateDots, townsFit, townsLayer, townsLine, townsMetersPerPixel } from './map';
import { essentialReading, failedAmong, HELD_MAX, nextRead, pruneHeld, wantedReads, without } from './readQueue';
import { perfCount } from '../perfCount';
import { CHIPS, defaultChips } from './chips';
import { outingDest } from './dest';
import type { Chapter, Journey } from './journeys';
import type { Outing } from './plan';
import type { Session } from './service';
import { ANOTHER_LINE, bandStepLabel, leftOutLine, NO_OTHER_LINE, reachSteps, YOURS_NAME } from './journeyWords';
import { NO_SWAP_LINE, SWAPPED_LINE } from './words';

/** A named place the outing heads toward; with none, the outing stays within a reach of where you stand. */
export interface JourneyDest {
  name: string;
  at: LngLat;
}

type Swap = { base: string; outing: Outing; offered: Record<number, string[]> };

/**
 * JP4, JP35, JP8: a row of the Towns view as the screen reads it. A closed row shows its name and distance and nothing else; `offers`,
 * `isNew` and the read's state are for an opened row only.
 */
export interface TownRowView extends ClosedRow {
  opened: boolean;
  taken: boolean;
  read: ReadState;
  isNew: boolean;
  offers: Want[];
  /** JP40: a taken town whose finished read held none of the chips that are on. */
  noStop: boolean;
}
const NO_POINTS: LngLat[] = [];

let loaded = false;
let townRows: Promise<TownRow[]> | null = null;
/** The gazetteer's towns as plain rows, built once and only when a reach or a destination asks for towns. */
function towns(): Promise<TownRow[]> {
  townRows ??= indexOf(bundledGazetteer).then(({ pack }) => pack.names.map((name, i) => ({ name, at: [pack.lon[i] / 1e4, pack.lat[i] / 1e4] as LngLat })));
  townRows.catch(() => (townRows = null));
  return townRows;
}
const stopsOf = (o: Outing) => o.stops.map((s) => s.id).join('|');
/** RE1: the points a journey's road passes through: where you stand, then its towns in order. */
const roadPoints = (origin: LngLat, j: Journey): LngLat[] => [origin, ...j.chapters.filter((c) => c.area.name).map((c) => c.area.at)];
const roadKey = (pts: readonly LngLat[]): string => pts.map((p) => `${p[0].toFixed(5)},${p[1].toFixed(5)}`).join(';');
/** RE16: the road reaches the map as at most this many points. */
const ROAD_POINTS = 400;

/**
 * The outing page's state (OJ1-OJ4, OJ7, OJ12, OJ14, OJ17, OJ20, OJ21, OJ25, OJ35, OJ41-OJ45; decision 0211). One machine: the areas to
 * look at (where you stand, the towns within the reach, or the towns toward a place) are each read once and planned as chapters; the
 * journeys are recomputed as each read lands and when the chips or "Include chains" change. The page proposes as it opens, around
 * where you stood then; towns are read only when the reach or a destination asks. Nothing here is stored.
 * `viewW` and `viewH` are the size the map frames the Towns view in (JP46: dots are kept apart for it).
 */
export function useJourney(you: LngLat | null, viewW = 300, viewH = 300) {
  const prefs = useKindWalkPrefs();
  const units = useUnits();
  const ceilingM = ceilingFor(prefs.budgetM, units);
  const chains = useStore(outingPrefs.store, (s) => s.chains);
  const [pickedIds, setPicked] = useState<string[] | null>(null);
  const [dest, setDestState] = useState<JourneyDest | null>(null);
  const [reachM, setReachState] = useState(0);
  // Where the page's own read put you (fix outing-current-position): it changes only when the page reads again (the app back
  // at the front, Try again, Start) and finds you more than `PAGE_MOVE_M` away, or when the fix ages past use; not at every fix.
  const origin = you;
  // `walked` is null when the towns of the recorded outings could not be read: then nothing is said to be new (audit 49).
  const [rows, setRows] = useState<{ towns: TownRow[]; walked: TownRow[] | null } | null>(null);
  const [reads, setReads] = useState<Record<string, Session | null>>({});
  const [walkId, setWalkId] = useState<string | null>(null);
  const [ui, setUi] = useState<{ leaning: string | null; opened: boolean; open: string | null; said: string | null }>({ leaning: null, opened: false, open: null, said: null });
  const [salts, setSalts] = useState<Record<string, number>>({});
  const [swaps, setSwaps] = useState<Record<string, Swap>>({});
  // The last swap or "Another like this", so it can be taken back (ui 3).
  const [undo, setUndo] = useState<{ swaps: Record<string, Swap>; salts: Record<string, number>; left: ReadonlySet<string>; line: string } | null>(null);
  const [townsFailed, setTownsFailed] = useState(false);
  // OJ26: the towns left out of this look, by the page's own memory.
  const [left, setLeft] = useState<ReadonlySet<string>>(new Set());
  // The Towns view (specs/journey-pick): open or not, the towns taken, the width step, the rows opened. The page's memory only (JP18):
  // never stored, dropped with a new destination, reach or width, kept through a change of chips or chains, as `left` is.
  const [townsOpen, setTownsOpen] = useState(false);
  const [taken, setTaken] = useState<ReadonlySet<string>>(new Set());
  const [bandStep, setBandStep] = useState(0);
  const [openRows, setOpenRows] = useState<ReadonlySet<string>>(new Set());
  // JP20, JP54: the row a press on the map asked for, so the view brings it into sight; `n` counts the presses, so the same dot pressed
  // again scrolls again.
  const [focus, setFocus] = useState<{ key: string; n: number } | null>(null);
  // RE1: the way by road of each journey asked for, by its points; held by the page alone.
  const [ways, setWays] = useState<Record<string, RoadAnswer>>({});
  // Audit 1: what was asked of one set of journeys (other places, a swap) does not carry to the next set.
  const fresh = () => {
    setUi({ leaning: null, opened: false, open: null, said: null });
    setSalts({});
    setSwaps({});
    setUndo(null);
  };
  useEffect(() => {
    if (!loaded) {
      loaded = true;
      void outingPrefs.load();
    }
    // A new look: the traces visited is read from are read again (audit 6).
    outingService.forget();
    void openWalkId().then(setWalkId);
    // OJ12: the chips on at first follow "What I'm into"; a pick made before the settings arrive is kept.
    void loadSettings().then((s) => setPicked((p) => p ?? defaultChips(KINDS, s.hidden)));
  }, []);
  const needTowns = !!dest || reachM > 0;
  useEffect(() => {
    let live = true;
    if (!needTowns || rows || townsFailed) return;
    // Audit 8: a list of towns that cannot be read says so and can be asked again.
    void Promise.all([towns(), walkedTowns().then((w) => w as TownRow[] | null, () => null)]).then(([t, w]) => live && setRows({ towns: t, walked: w }), () => live && setTownsFailed(true));
    return () => {
      live = false;
    };
  }, [needTowns, rows, townsFailed]);
  const picked = useMemo(() => CHIPS.filter((c) => (pickedIds ?? []).includes(c.id)), [pickedIds]);
  const stepM = bandStepAt(units, bandStep);
  const areas: Area[] = useMemo(() => {
    const all: Area[] = dest
      ? origin && rows ? areasToward(rows.towns, origin, dest, rows.walked ?? [], stepM) : [{ name: dest.name, at: dest.at }]
      : !origin ? [] : reachM > 0 && rows ? areasAround(rows.towns, origin, reachM, rows.walked ?? []) : [{ name: null, at: origin }];
    return withoutAreas(all, left, dest ? areaKey(dest) : null);
  }, [dest, origin, reachM, rows, left, stepM]);
  const fresher = useMemo(() => newTowns(areas, rows ? (rows.walked ? rows.walked.length : null) : null), [areas, rows]);
  const hasPicks = picked.length > 0;
  // JP1: every town in the band, in the line's order, from the same function the proposals' areas are spread from; JP6: from the towns' list alone.
  const destRow: TownRow | null = useMemo(() => (dest ? { name: dest.name, at: dest.at } : null), [dest]);
  const along = useMemo(() => (destRow && origin && rows ? townsAlong(rows.towns, origin, destRow, rows.walked ?? [], stepM) : []), [rows, origin, destRow, stepM]);
  const lineRows = useMemo(() => (destRow && origin ? rowsOfLine(along, destRow, origin) : []), [along, origin, destRow]);
  const destKey = dest ? areaKey({ at: dest.at }) : null;
  const lineAreas: Area[] = useMemo(() => (dest ? [...along.map((t) => ({ name: t.name, at: t.at, isNew: t.isNew })), { name: dest.name, at: dest.at }] : []), [along, dest]);
  // JP51: a taken town whose row the list no longer has (a new position, a new list) is dropped for good, so it is not in the footer, the
  // line or the road, and does not come back taken if the list does. The settled set is written back while rendering (the one conditional
  // update React allows for a value derived from props and state); with no list for a moment nothing is dropped.
  const lineKeys = useMemo(() => lineRows.map((r) => r.key), [lineRows]);
  const settled = useMemo(() => settleTaken(taken, lineKeys), [taken, lineKeys]);
  if (settled !== taken) setTaken(settled);
  const takenNow = settled;
  // JP9, JP43: only what was asked for is read: the proposals', then the taken, then the opened rows while the Towns view is open.
  const wanted = useMemo(() => wantedReads({ proposals: areas.map(areaKey), taken: [...takenNow], opened: [...openRows], viewOpen: townsOpen }), [areas, takenNow, openRows, townsOpen]);
  const readAreas = useMemo(() => {
    const byKey = new Map([...areas, ...lineAreas].map((a) => [areaKey(a), a] as const));
    return wanted.flatMap((k) => (byKey.has(k) ? [byKey.get(k)!] : []));
  }, [wanted, areas, lineAreas]);
  // JP49: the road and the proposals' reasons wait for the essential reads only (the proposals', the taken towns' and the destination's),
  // never for a row opened: opening one must not cancel or restart Your way's road.
  const reading = hasPicks && essentialReading({ proposals: areas.map(areaKey), taken: [...takenNow], destKey }, Object.keys(reads));
  // JP49: the next read is the first wanted that is neither held nor failed. One runs at a time and it is never discarded for asking
  // something else: it lands and is kept; the queue goes on from what has landed (`reads` is a dependency).
  const nextKey = hasPicks
    ? nextRead(readAreas.map(areaKey), { held: new Set(Object.keys(reads)), running: new Set<string>(), failed: new Set<string>() })
    : null;
  const nextArea = nextKey ? readAreas.find((a) => areaKey(a) === nextKey) ?? null : null;
  const inflight = useRef<string | null>(null);
  // JP49: the keys whose read has landed, kept in a ref: a render between a read landing and its state committing still sees it, so the
  // read is not started a second time (the Session would be replaced, and every kept plan with it).
  const landed = useRef<Set<string>>(new Set());
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  // What is wanted, for the bound on what is held when a read lands.
  const keep = useRef<ReadonlySet<string>>(new Set());
  useEffect(() => {
    keep.current = new Set(wanted);
  }, [wanted]);
  useEffect(() => {
    if (!nextArea || inflight.current || landed.current.has(areaKey(nextArea))) return;
    const key = areaKey(nextArea);
    inflight.current = key;
    perfCount('outing:read');
    perfCount(`outing:read:${key}`);
    void outingService
      .open(nextArea.at, picked)
      .catch(() => null)
      .then((s) => {
        inflight.current = null;
        if (!alive.current) return;
        // JP43: what is held is bounded: past it, the oldest that is not wanted goes.
        landed.current.add(key);
        const drop = new Set(pruneHeld([...landed.current], keep.current, HELD_MAX));
        for (const k of drop) landed.current.delete(k);
        setReads((r) => Object.fromEntries(Object.entries({ ...r, [key]: s }).filter(([k]) => !drop.has(k))));
      });
  }, [nextArea, reads, picked]);
  const ready = useMemo(() => areas.flatMap((a) => (reads[areaKey(a)] ? [{ area: a, session: reads[areaKey(a)]! }] : [])), [areas, reads]);
  const request = useMemo(() => ({ reads: ready, origin: origin ?? dest?.at ?? null, picked, ceilingM, chains, toward: !!dest }), [ready, origin, dest, picked, ceilingM, chains]);
  const answer = useMemo(() => (ready.length && hasPicks ? outingService.journeys({ ...request, salts }) : null), [ready.length, hasPicks, request, salts]);
  const planned: Journey[] = useMemo(() => answer?.journeys ?? [], [answer]);
  const proposalBase: Journey | null = planned.find((j) => j.leaning === ui.leaning) ?? planned[0] ?? null;
  const cur = proposalBase ? planned.indexOf(proposalBase) : 0;
  // JP13, JP14: Your way, planned by the same machine over the taken towns and the destination's; only once a town is taken and read.
  const yoursAnswer = useMemo(() => {
    if (!townsOpen || !dest || !hasPicks || !takenNow.size) return null;
    const mine = lineAreas.filter((a) => takenNow.has(areaKey(a)) || areaKey(a) === destKey);
    // JP44: a plan is made only when every taken town and the destination's are read: never one that leaves a taken town out unread.
    if (mine.some((a) => !reads[areaKey(a)])) return null;
    return outingService.yours({ reads: mine.map((a) => ({ area: a, session: reads[areaKey(a)]! })), taken: takenNow, destKey, origin: origin ?? dest.at, picked, ceilingM, chains, name: YOURS_NAME });
  }, [townsOpen, dest, hasPicks, takenNow, lineAreas, reads, destKey, origin, picked, ceilingM, chains]);
  const base: Journey | null = townsOpen ? yoursAnswer?.journey ?? null : proposalBase;
  // A swap made in a chapter stands while that chapter is still the one it was made on.
  const journey: Journey | null = useMemo(() => {
    if (!base) return null;
    const chapters: Chapter[] = base.chapters.map((c) => {
      const sw = swaps[`${base.leaning}|${areaKey(c.area)}`];
      return sw && sw.base === stopsOf(c.outing) ? { ...c, outing: sw.outing } : c;
    });
    return { ...base, chapters, footM: chapters.reduce((m, c) => m + c.outing.lengthM, 0) };
  }, [base, swaps]);
  const first = journey?.chapters[0] ?? null;
  // RE8: roads are read only for a journey toward a place the person picked; the one in view first, then the other cards'.
  const yoursPoints = useMemo(() => (origin && dest ? wayPoints(origin, takenAreas(lineAreas, takenNow, destKey)) : NO_POINTS), [origin, dest, lineAreas, takenNow, destKey]);
  const asks = useMemo(() => {
    // Audit 7: not while the towns are still being read: each read changes the journeys, and a road asked for then is thrown away.
    if (!dest || !origin || reading) return [];
    // JP23: Your way asks for its road by its points: you, every taken town in the line's order, chapter or not, then the destination.
    if (townsOpen) return takenNow.size && yoursPoints.length > 1 ? [yoursPoints] : [];
    const order = proposalBase ? [proposalBase, ...planned.filter((j) => j !== proposalBase)] : planned;
    return order.map((j) => roadPoints(origin, j)).filter((p) => p.length > 1);
  }, [dest, origin, planned, proposalBase, reading, townsOpen, takenNow, yoursPoints]);
  const asksKey = asks.map(roadKey).join('|');
  // Audit 8: "Try again" asks for a failed road again, whatever else changed.
  const [roadTry, setRoadTry] = useState(0);
  useEffect(() => {
    let live = true;
    const todo = asks.filter((p) => !(roadKey(p) in ways));
    if (!todo.length) return;
    void (async () => {
      for (const p of todo) {
        const a = await roads.way(p, () => !live);
        if (!live || !a) return;
        setWays((w) => ({ ...w, [roadKey(p)]: a }));
      }
    })();
    return () => {
      live = false;
    };
    // The asks are read through their key; an answer already held is not asked for again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [asksKey, roadTry]);
  // The graph is the page's: dropped when it closes.
  useEffect(() => () => roads.forget(), []);
  const wayOf = (j: Journey | null): RoadAnswer | null => (j && dest && origin ? ways[roadKey(j.leaning === YOURS ? yoursPoints : roadPoints(origin, j))] ?? null : null);
  /** RE2, RE13: a journey's length by road, where every stretch of it is on the road. */
  const roadMOf = (j: Journey | null): number | null => {
    const a = wayOf(j);
    return a?.state === 'found' && a.way.whole ? a.way.lengthM : null;
  };
  const road = wayOf(journey);
  const asked = !!journey && !!dest && !!origin && (journey.leaning === YOURS ? yoursPoints : roadPoints(origin, journey)).length > 1;
  // OJ51, RE1, RE16: the towns joined by one faint line from where you stand: the road where it is known, else straight.
  const link = useMemo(() => {
    if (road?.state === 'found') return [thinLine(road.way.path, ROAD_POINTS)];
    // JP19, JP45: in the Towns view there is no line until a town is taken; then it passes through the taken towns, chapters or not.
    if (townsOpen) return townsLine({ from: origin, to: dest?.at ?? null, taken: takenNow.size > 0, through: yoursPoints });
    const pts = journey?.chapters.filter((c) => c.area.name).map((c) => c.area.at) ?? [];
    return origin && pts.length ? [[origin, ...pts]] : [];
  }, [journey, origin, road, townsOpen, takenNow, yoursPoints, dest]);
  const pins = useMemo(() => journey?.chapters.flatMap((c) => c.outing.stops.map((s) => s.at)) ?? [], [journey]);
  const route = first && first.outing.path.length > 1 ? first.outing.path : null;
  const fit = useMemo(() => {
    if (pins.length) return boundsOf([...pins, ...(route ?? []), ...(origin && journey && journey.chapters.length > 1 ? [origin, ...(road?.state === 'found' ? link[0] ?? [] : [])] : [])], 60);
    return dest ? boundsOf([dest.at], 1200) : null;
  }, [pins, route, origin, journey, dest, road, link]);
  const steps = reachSteps(units);
  // JP4, JP35, JP8, JP40: each row as the screen reads it.
  const recorded = !!rows?.walked?.length;
  // JP4, JP35, JP8, JP40, JP53: the rows are built only while the Towns view is open, and what a town holds is worked out only for a row
  // that is opened and read: a long way lists hundreds, and a closed row is a name and a distance.
  const readOf = useCallback(
    (key: string): ReadState => (!hasPicks || !wanted.includes(key) ? 'none' : !(key in reads) ? 'reading' : reads[key] ? 'read' : 'failed'),
    [hasPicks, wanted, reads],
  );
  const rowViews: TownRowView[] = useMemo(() => {
    if (!townsOpen) return [];
    // One lookup of which towns are new, not a search per row.
    const newByKey = new Map(along.map((t) => [areaKey(t), t.isNew] as const));
    return lineRows.map((r) => {
      const session = reads[r.key] ?? null;
      const read = readOf(r.key);
      const opened = openRows.has(r.key);
      const isNew = newByKey.get(r.key) ?? (r.dest ? areas.find((a) => areaKey(a) === r.key)?.isNew : undefined) ?? false;
      const o = openRow(r, { isNew, recorded, cands: opened && session ? outingService.candidates(session, chains) : [], chips: picked });
      const isTaken = takenNow.has(r.key);
      return { ...o, opened, taken: isTaken, read, noStop: isTaken && noStopHere({ read, chipsOn: picked.length, matched: o.offers.length }) };
    });
  }, [townsOpen, lineRows, along, reads, readOf, openRows, areas, recorded, chains, picked, takenNow]);
  const lineLen = origin && dest ? lineLenM(origin, dest.at) : 0;
  // JP46: the dots are the line's towns without the destination (its own mark, as today), kept apart for the framing the view is made
  // for; a press on the map is read against these dots alone.
  const mPerPx = townsMetersPerPixel({ from: origin, to: dest?.at ?? null, viewW, viewH });
  const dotRows = useMemo(() => {
    if (!townsOpen) return [];
    const towns = lineRows.filter((r) => !r.dest);
    return separateDots(towns.map((r) => r.at), DOT_APART_PX * mPerPx).map((i) => towns[i]);
  }, [townsOpen, lineRows, mPerPx]);
  const dotAts = useMemo(() => dotRows.map((r) => r.at), [dotRows]);
  const layer = useMemo(
    () => townsLayer({ open: townsOpen, from: origin, to: dest?.at ?? null, towns: dotAts, widthM: bandWidthM(lineLen, stepM) }),
    [townsOpen, origin, dest, dotAts, lineLen, stepM],
  );
  // JP46: in the Towns view the destination is drawn as it is today, the page's own mark for a place; the dots are the other towns.
  const destPin = useMemo(() => (dest ? [dest.at] : NO_POINTS), [dest]);
  const takenAts = takenAreas(lineAreas, takenNow, destKey).filter((a) => areaKey(a) !== destKey).map((a) => a.at);
  // JP44: what the footer says of Your way.
  const yoursNow = yoursState({ hasPicks, taken: [...takenNow], destKey, read: readOf, planned: !!yoursAnswer?.journey });
  // JP53: the controls of a row do not change from one render to the next, so a row that did not change is not drawn again.
  // JP56: opening a row asks the list to scroll to it, so it is whole above the footer.
  const toggleRow = useCallback((key: string, open: boolean) => {
    setOpenRows((o) => (open ? new Set([...o, key]) : new Set([...o].filter((k) => k !== key))));
    if (open) setFocus((f) => ({ key, n: (f?.n ?? 0) + 1 }));
  }, []);
  // JP51: taking a town toggles over the settled set, so a town that left the list is not kept by it.
  const takeTown = useCallback((key: string) => setTaken((t) => toggleTaken(settleTaken(t, lineKeys), key, destKey)), [destKey, lineKeys]);
  // JP48: Try again on a row asks that town and no other; the footer's asks the taken towns and the destination.
  const retryRow = useCallback((key: string) => {
    landed.current.delete(key);
    setReads((r) => without(r, key));
  }, []);
  const retryYours = useCallback(() => {
    const keys = failedAmong(reads, [...takenNow, ...(destKey ? [destKey] : [])]);
    for (const k of keys) landed.current.delete(k);
    setReads((r) => keys.reduce<Record<string, Session | null>>((acc, k) => without(acc, k), r));
  }, [reads, takenNow, destKey]);
  const failedKeys = areas.filter((a) => reads[areaKey(a)] === null).map(areaKey);
  const failed = hasPicks && !reading && failedKeys.length > 0;
  return {
    units,
    chips: CHIPS,
    pickedIds: pickedIds ?? [],
    toggle: (id: string) => {
      setPicked((p) => ((p ?? []).includes(id) ? (p ?? []).filter((x) => x !== id) : [...(p ?? []), id]));
      // The journeys change with the chips: the row starts again at its first card, from the first places.
      fresh();
    },
    chains,
    setChains: (on: boolean) => {
      fresh();
      void outingPrefs.setChains(on);
    },
    hasOrigin: !!origin,
    dest,
    /** How far the named place is in a straight line; null with none or with no position. */
    awayM: origin && dest ? distanceM(origin, dest.at) : null,
    /** RE2: how far the named place is by road, when the journey in view ends there and its road is known; else null. */
    awayRoadM: journey && dest && areaKey(journey.chapters[journey.chapters.length - 1].area) === areaKey(dest) ? roadMOf(journey) : null,
    /** RE17: a card's distance by road; null where the road is not known. */
    roadMOf,
    /** RE15, RE18: what the page says of the road: null when none was asked for. */
    road: !asked ? null : road ? road.state : ('reading' as const),
    /** RE19: how the maps app is asked to reach a town: by road when it is a drive away. */
    travel: (a: Area) => travelMode(origin ? distanceM(origin, a.at) : null),
    setDest: (d: JourneyDest | null) => {
      setDestState(d);
      // Audit 8: a road that could not be read is asked for again when a place is picked again.
      setWays((w) => Object.fromEntries(Object.entries(w).filter(([, a]) => a.state !== 'failed')));
      setLeft(new Set());
      setTaken(picksAfter('dest', taken));
      setOpenRows(new Set());
      setTownsOpen(false);
      setBandStep(0);
      fresh();
    },
    /** OJ41: the reach: 0 is close by (what a walk reaches), then the steps of `reachSteps`. */
    reachM,
    reachSteps: [0, ...steps],
    setReach: (m: number) => {
      setReachState(m);
      setLeft(new Set());
      setTaken(picksAfter('reach', taken));
      setOpenRows(new Set());
      fresh();
    },
    /** The next step out, or null at the last. */
    further: steps.find((s) => s > reachM) ?? null,
    reading,
    readingTowns: needTowns && !rows && !townsFailed,
    townsFailed: needTowns && townsFailed,
    /** Audit 7, 8: asks again for what could not be read: the list of towns, and each area whose read failed. */
    retry() {
      setTownsFailed(false);
      // A road that could not be read is asked for again with the rest.
      setWays((w) => Object.fromEntries(Object.entries(w).filter(([, a]) => a.state !== 'failed')));
      setRoadTry((n) => n + 1);
      for (const k of failedAmong(reads, Object.keys(reads))) landed.current.delete(k);
      setReads((r) => Object.fromEntries(Object.entries(r).filter(([, s]) => s !== null)));
    },
    /** OJ41 (ui 1): with a wider reach and its reads done, the towns that were looked at, by name; null otherwise. */
    looked: !dest && reachM > 0 && rows && !reading ? areas.flatMap((a) => (a.name && reads[areaKey(a)] ? [a.name] : [])) : null,
    failed,
    reasons: reading ? [] : answer?.reasons ?? [],
    journeys: planned,
    cur,
    setCur: (i: number) => planned[i] && setUi({ leaning: planned[i].leaning, opened: false, open: null, said: null }),
    journey,
    opened: ui.opened && !!journey,
    setOpened: (on: boolean) => setUi({ leaning: journey?.leaning ?? null, opened: on, open: null, said: null }),
    map: { route: townsOpen ? null : route, pins: townsOpen ? destPin : pins, fit: townsOpen ? townsFit({ you: origin, dest: dest?.at ?? null, taken: takenAts }) : fit, link, towns: layer.towns, band: layer.band },
    /** A key of what the Towns view frames, so the map frames again when a town is taken or left. */
    townsKey: townsOpen ? `t${[...takenNow].join('|')}` : '',
    /** JP29: the entry row under the journeys: a destination, the list read, and a town besides the destination's in the band. */
    townsOffered: !!dest && !!rows && townsOffered(lineRows, true),
    townsOpen,
    openTowns: () => setTownsOpen(true),
    // JP43: Back lets go of what was read only for the rows opened there: the proposals' reads and the taken towns' are kept.
    closeTowns: () => {
      setTownsOpen(false);
      const kept = new Set([...areas.map(areaKey), ...takenNow]);
      for (const k of [...landed.current]) if (!kept.has(k)) landed.current.delete(k);
      setReads((r) => Object.fromEntries(Object.entries(r).filter(([k]) => kept.has(k))));
    },
    townRows: rowViews,
    /** JP5: the steps of the band's width, named by distance; the first is today's rule at this way's length. */
    bandSteps: bandSteps(units).map((m, i) => ({ i, label: bandStepLabel(m, lineLen, units) })),
    bandStep,
    setBand: (i: number) => {
      setBandStep(i);
      setTaken(picksAfter('width', taken));
      setOpenRows(new Set());
      setLeft(new Set());
      fresh();
    },
    /** JP9: opens or closes a row; an opened row asks for its town to be read. A closed row's read is kept, so opening it again asks nothing. */
    toggleRow,
    focus,
    /** JP20, JP43: a press on the map: the nearest dot within its own reach (`mPerPx` is the map's, at the zoom it was pressed at) opens its row and is brought into view; nothing is taken along; no dot near, nothing opens. */
    pressTown: (at: LngLat, mPerPx: number): string | null => {
      if (!townsOpen) return null;
      const key = townNear(dotRows, at, dotReachM(mPerPx));
      if (key) {
        setOpenRows((o) => (o.has(key) ? o : new Set([...o, key])));
        setFocus((f) => ({ key, n: (f?.n ?? 0) + 1 }));
      }
      return key;
    },
    /** JP12: takes the town along or leaves it out; the destination's town is always in. */
    takeTown,
    /** JP44: what the footer says of Your way: the hint, looking, failed, ready (Start) or nothing planned. */
    yoursState: yoursNow,
    /** JP48: Try again on one row's read: that town is asked again and no other. */
    retryRow,
    /** JP48: the footer's Try again: the failed taken towns and the destination, and no other row. */
    retryYours,
    /** OJ26: leaves a town out of this look; never the destination's, never where you stand. */
    leaveOut: (a: Area) => {
      // It acts at once and can be taken back (the second audit); it holds across a change of chips, and goes with the place or the reach.
      setUndo({ swaps, salts, left, line: leftOutLine(a.name ?? '') });
      setLeft(new Set([...left, areaKey(a)]));
      setUi({ ...ui, open: null, said: leftOutLine(a.name ?? '') });
    },
    /** OJ50: a town that may say "New to you.". */
    isNewTown: (a: Area) => !!a.name && fresher.has(a.name),
    canLeaveOut: (a: Area) => !!a.name && (!dest || areaKey(a) !== areaKey(dest)) && (journey?.chapters.length ?? 0) > 1,
    walkId,
    open: ui.open,
    toggleOpen: (key: string) => setUi({ ...ui, open: ui.open === key ? null : key, said: null }),
    said: ui.said,
    /** QC21, OJ26: Swap within its chapter and the journey's own chips; closes any open card; none left says so and changes nothing. */
    swap(ci: number, i: number) {
      const c = journey?.chapters[ci];
      const session = c ? reads[areaKey(c.area)] : null;
      if (!journey || !base || !c || !session) return;
      const key = `${journey.leaning}|${areaKey(c.area)}`;
      const baseKey = stopsOf(base.chapters[ci].outing);
      const offered = swaps[key]?.base === baseKey ? swaps[key].offered : {};
      const mode = c.outing.loop ? 'loop' : 'oneway';
      const r = outingService.swap({ session, picked: journey.wants, mode, ceilingM, chains, outing: c.outing, cands: outingService.candidates(session, chains), index: i, offered: new Set(offered[i] ?? []) });
      setUi({ ...ui, open: null, said: r.outing ? SWAPPED_LINE : NO_SWAP_LINE });
      // Audit 13: an earlier change stays undoable when this one changed nothing.
      if (r.outing) setUndo({ swaps, salts, left, line: SWAPPED_LINE });
      setSwaps({ ...swaps, [key]: { base: baseKey, outing: r.outing ?? c.outing, offered: { ...offered, [i]: [...(offered[i] ?? []), ...r.offered] } } });
    },
    /** OJ45: the journey in view planned again from other places; with none it says so and stays as it is. */
    another() {
      // JP17: Your way is the person's own and has no other like it.
      if (!journey || !canAnother(journey)) return;
      const next = { ...salts, [journey.leaning]: (salts[journey.leaning] ?? 0) + 1 };
      const found = outingService.journeys({ ...request, salts: next }).journeys.some((j) => j.leaning === journey.leaning);
      if (found) setSalts(next);
      if (found) setUndo({ swaps, salts, left, line: ANOTHER_LINE });
      setUi({ ...ui, leaning: journey.leaning, open: null, said: found ? ANOTHER_LINE : NO_OTHER_LINE });
    },
    /** ui 3: takes back the last swap or "Another like this"; offered only right after one. */
    canUndo: !!undo,
    /** The line beside Undo: what was last said, or what the change that can be taken back was. */
    undoLine: ui.said ?? undo?.line ?? null,
    dismiss() {
      setUndo(null);
      setUi({ ...ui, said: null });
    },
    undo() {
      if (!undo) return;
      setSwaps(undo.swaps);
      setSalts(undo.salts);
      setLeft(undo.left);
      setUndo(null);
      setUi({ ...ui, open: null, said: null });
    },
    /** How Start is offered (0121): at once when near; with "When I get there" beside it when far; that alone past what can be walked. */
    startChoice: first ? startChoice({ origin, first: first.area.at, named: !!first.area.name }) : ('start' as const),
    /**
     * Start (QC22, OJ28): the way on foot for the first chapter when it is around you (routed again from where you are now), none
     * when it is far; and the plan the session carries when the journey names a town (OJ48). Positions only (QC24).
     */
    start(now: LngLat | null): { dest: Waypoint | null; plan: JourneyPlan | null } | null {
      const session = first ? reads[areaKey(first.area)] : null;
      if (!journey || !first || !session) return null;
      const plan = journey.chapters.some((c) => c.area.name) ? journeyPlan(journey) : null;
      const from = now ?? origin;
      if (first.area.name && (!from || distanceM(from, first.area.at) > GET_THERE_M)) return { dest: null, plan };
      if (first.outing.stops.length < 2) return { dest: outingDest(first.outing), plan };
      const mode = first.outing.loop ? 'loop' : 'oneway';
      const near = now && distanceM(now, session.from) <= GET_THERE_M ? now : session.from;
      return { dest: outingDest(outingService.again({ session, picked: journey.wants, mode, ceilingM, chains, stops: first.outing.stops, from: near }) ?? first.outing), plan };
    },
    /** "When I get there" (0121): the first chapter kept as Navigate's destination; nothing starts and no plan is carried. */
    later: (): Waypoint | null => (first ? outingDest(first.outing) : null),
  };
}
