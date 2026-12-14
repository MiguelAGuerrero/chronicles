// @layer view
import { useCallback, useEffect, useMemo, useState } from 'react';
import type { AreaPointPin } from '../../components/AreaPoint';
import { useOpenInMaps } from '../../components/OpenInMapsButton';
import { bordersFor, outlineOf, townFrame } from '../areas/borders';
import { BORDER_ZOOM } from '../areas/outlines';
import { useOutlineSet } from '../areas/useOutlineSet';
import { readsWanted } from '../complexes/kinds';
import { complexSection } from '../complexes/lines';
import { useComplexes, useHiddenKinds } from '../complexes/useComplexes';
import type { Find } from '../explore/explore';
import { boundsOf, distanceM as metresBetween, type Bounds } from '../geo';
import { getLastFix } from '../lastFix';
import { useLayers } from '../layers/useLayers';
import { perfCount } from '../perfCount';
import { exploreFront } from '../locate/front';
import type { Waypoint } from '../nav/types';
import { walkToChoice } from '../startPlan';
import type { LngLat } from '../types';
import { canWalkTo, familiarity, findsIn, nextDoor, storefrontsOf, waitingMarks, walkTarget, type Familiarity } from './atlas';
import { firstSelection, nearWords } from './carousel';
import { destinationFor, frameM, heldFrom, sheetMap, sheetRow, statusWords, youAndArea, youAndAreaLabel, youAndAreaShown } from './sheet';
import { sheetDraw } from './sheetRide';
import { useAtlas } from './useAtlas';

const NEW_FAM: Familiarity = { walks: 0, last: null };
const NONE: never[] = [];
/** The sheet's fits count up from here, apart from the ring's (100000 + its radius) and the route preview's keys. */
const FIT_KEY0 = 200000;

export type ExploreSheetHost = {
  /** The walker's fix: the live one while walking, the ready screen's own otherwise; null with none. */
  here: LngLat | null;
  /** A walk is open: Walk to routes it (NV10), asks nothing and offers no "When I get there" (the owner's Silent 6, 7). */
  walkOpen: boolean;
  /** The walk screen is in front: nothing reads under a page over it. */
  focused: boolean;
  /** Start is on its way (the ready screen starts a walk in place). */
  starting: boolean;
  /** The map's padding for a fit: what the sheet and the pill leave of it. */
  fitPadding: { top: number; right: number; bottom: number; left: number };
  /** The right padding of the fit of you and the area (you-and-the-area audit 2): the stack and the edge columns drawn, clear of your dot. */
  bothRight?: number;
  /** Set the ready screen's destination (near, fresh: Walk to; When I get there). */
  onSetDestination: (dest: Waypoint) => void;
  /** Start the walk in place toward it (the far question's Walk now, ready). */
  onStartHere: (dest: Waypoint) => void;
  /** Route the open walk (NV10). */
  onRoute: (dest: Waypoint) => void;
  /** Open in Maps failed: said by the screen. */
  onMapsFailed: () => void;
};

/**
 * The Explore sheet's state and reads (specs/explore-in-navigate, XN2-XN6, XN11): the atlas's areas around the walker as the row,
 * the selected one drawn on the walk's own map, an area's card, and Walk to by screen. It lives in the sheet, which exists only while raised,
 * so nothing is read, computed or subscribed while it is down (XN17). Not lifted out of `explore.tsx` (the tab keeps its own, unchanged until
 * slice 3 removes it): both are built on the same core (`rowOf`, `firstSelection`, `areaPins`, `familiarity`, `walkTarget`, `storefrontsOf`, `nextDoor`).
 */
export function useExploreSheet(o: ExploreSheetHost) {
  const [picked, setPicked] = useState<string | null>(null);
  // The area whose card is open in the sheet (full height), by key.
  const [open, setOpen] = useState<string | null>(null);
  // Counts the reader's selections and card changes: each is a fit of the walk's map.
  const [nonce, setNonce] = useState(0);
  const [footer, setFooter] = useState(0);
  // A fix read this visit or held under thirty minutes is "here"; an older one stands in; none, no distance (AT1, YH5).
  const [last] = useState(() => getLastFix());
  const [lastFresh] = useState(() => (last ? exploreFront({ state: 'here', at: last.at, t: last.t }, Date.now()).state === 'here' : false));
  // The live fix (the walker's, for distances) and the position the atlas reads around, held until the walker is 100 m on (audit 1).
  const live = o.here ?? last?.at ?? null;
  const [held, setHeld] = useState<LngLat | null>(live);
  const next = heldFrom(held, live);
  if (next !== held) setHeld(next);
  const from = held;
  // Walking, the live fix is here; on the ready screen the fix the screen read or held is here while it is under thirty minutes old.
  const position: 'here' | 'earlier' | 'none' = !from ? 'none' : (o.walkOpen && o.here) || lastFresh ? 'here' : 'earlier';
  const youAt = position === 'none' ? null : live;

  // Counted for the e2e: how often the atlas's read position moves while the sheet is up.
  useEffect(() => {
    perfCount('sheet:read-from');
  }, [from]);
  const fresh = useAtlas(o.focused, from, null, false);
  const shown = useMemo(() => sheetRow({ neighborhoods: fresh.neighborhoods, towns: fresh.towns, townsListed: fresh.townsListed, position }), [fresh.neighborhoods, fresh.towns, fresh.townsListed, position]);
  const order = useMemo(() => shown.map((l) => l.area.key), [shown]);
  const selected = useMemo(() => firstSelection(order, picked), [order, picked]);
  const sel = shown.find((l) => l.area.key === selected) ?? null;
  const words = useMemo(() => nearWords(shown), [shown]);
  const famOf = useMemo(() => {
    const m = new Map<string, Familiarity>();
    for (const l of shown) m.set(l.area.key, familiarity(l.area, fresh.areas, fresh.walkAreas));
    return m;
  }, [shown, fresh.areas, fresh.walkAreas]);
  const status = shown.length ? null : statusWords({ hasPosition: !!from, listing: fresh.status === 'listing' || (fresh.status === 'idle' && !fresh.build), offline: fresh.status === 'offline' });

  // What the walk's map draws (XN3): the selected neighborhood's ring, the selected town's tinted border, its name alone.
  const map = useMemo(() => sheetMap({ shown, selected }), [shown, selected]);
  const lit = map.litKey ? shown.find((l) => l.area.key === map.litKey)?.area ?? null : null;
  const drawn = useOutlineSet([from, lit?.at], BORDER_ZOOM, o.focused && !!lit);
  const tintedId = useMemo(() => (lit ? outlineOf({ name: lit.name, at: lit.at }, drawn)?.id ?? null : null), [lit, drawn]);
  const borders = useMemo(() => (lit ? bordersFor(drawn, { tinted: tintedId ? [tintedId] : [], near: lit.at }) : null), [lit, drawn, tintedId]);
  const areaPoints = useMemo<AreaPointPin[]>(() => map.pins, [map.pins]);

  // The camera: the selected area's frame, each time it is chosen or its card opens or closes (XN4). The key counts up, so the map fits
  // once per change; the first listed area frames itself once it is known (the key moves with it).
  // "Show you and <the area>" (YA2, YA3): one more fit by the same nonce, its box held only for that nonce, so the next selection or card
  // change frames the area as before; a second tap fits the same box again.
  const [both, setBoth] = useState<{ nonce: number; box: Bounds } | null>(null);
  const areaFrame = useMemo<Bounds | null>(() => (sel ? boundsOf([sel.area.at], frameM(sel.area)) : null), [sel]);
  const bothOn = !!both && both.nonce === nonce;
  const frame = both && bothOn ? both.box : areaFrame;
  const fitKey = FIT_KEY0 + nonce * 2 + (frame ? 1 : 0);
  const { top: padTop, bottom: padBottom, left: padLeft } = o.fitPadding;
  const padRight = bothOn ? Math.max(o.fitPadding.right, o.bothRight ?? 0) : o.fitPadding.right;
  useEffect(() => {
    sheetDraw.set({ areaPoints, ring: map.ring, borders: borders ?? undefined, fitBounds: frame, fitKey, fitPadding: { top: padTop, right: padRight, bottom: padBottom, left: padLeft } });
  }, [areaPoints, map.ring, borders, frame, fitKey, padTop, padRight, padBottom, padLeft]);
  useEffect(() => () => sheetDraw.set(null), []);

  const select = useCallback((key: string) => {
    setOpen(null);
    setPicked(key);
    setNonce((n) => n + 1);
  }, []);
  // A tap on a card: another only selects; the selected one opens its card (XN6).
  const onCard = useCallback((key: string) => {
    if (key !== selected) return select(key);
    setOpen(key);
    setNonce((n) => n + 1);
  }, [selected, select]);
  const closeCard = useCallback(() => {
    setOpen(null);
    setNonce((n) => n + 1);
  }, []);
  const pick = useCallback((key: string) => {
    setPicked(key);
    setOpen(key);
    setNonce((n) => n + 1);
  }, []);

  // The button (YA1, YA5): drawn with an area selected and your position known, never with the card at full height.
  const youBox = useMemo<Bounds | null>(
    () => (youAt && sel ? youAndArea(youAt, sel.area, sel.area.level === 'town' ? townFrame(drawn, tintedId)?.bounds ?? null : null) : null),
    [youAt, sel, drawn, tintedId],
  );
  const frameBoth = useCallback(() => {
    if (!youBox) return;
    setBoth({ nonce: nonce + 1, box: youBox });
    setNonce((n) => n + 1);
  }, [youBox, nonce]);
  const youAndAreaBtn = youBox && sel && youAndAreaShown({ you: youAt, selected: true, card: !!open, spot: false })
    ? { box: youBox, label: youAndAreaLabel(sel.area.name), onPress: frameBoth }
    : null;

  // The card (XN6, XN7): one of the areas shown, with its real distance; the same sections as the tab's, in the tab's words.
  const card = open ? shown.find((l) => l.area.key === open) ?? null : null;
  const layers = useLayers();
  const placesOn = !!layers.on.places;
  const found = useMemo(() => new Set(fresh.finds.map((f) => f.key)), [fresh.finds]);
  const { hidden: hiddenKinds } = useHiddenKinds();
  const { complexes: areaComplexes, partial: complexPartial } = useComplexes(o.focused && !!card && readsWanted(hiddenKinds), card ? { key: card.area.key, at: card.area.at, reachM: card.area.reachM } : null);
  const openMaps = useOpenInMaps(o.onMapsFailed);
  const choiceTo = (to: LngLat) => walkToChoice(youAt ? metresBetween(youAt, to) : null, position === 'here' ? last?.t ?? Date.now() : null, Date.now());
  const goTo = (dest: Waypoint) => {
    const walk = destinationFor({ walkOpen: o.walkOpen, choice: choiceTo(dest.at) }).walk;
    if (walk === 'route') o.onRoute(dest);
    else if (walk === 'start-here') o.onStartHere(dest);
    else o.onSetDestination(dest);
  };
  const cardProps = card && {
    area: card.area,
    parent: card.area.level === 'neighborhood' ? fresh.home?.area.name ?? null : null,
    distanceM: card.distanceM,
    here: card.here,
    unplaced: card.unplaced,
    fam: famOf.get(card.area.key) ?? NEW_FAM,
    walked: fresh.walked,
    waiting: placesOn && card.area.profile ? waitingMarks(card.area.profile.marks, found, card.area.profile.sketchAt ?? card.area.at, fresh.hidden) : NONE,
    finds: findsIn(fresh.finds as Find[], card.area.profile?.sketchAt ?? card.area.at),
    you: youAt,
    nextDoor: nextDoor(card.area, shown.map((l) => l.area), fresh.build),
    walkTo: !card.here ? walkTarget(card.area) : null,
    farOff: !card.unplaced && !canWalkTo(card.distanceM),
    storefronts: storefrontsOf(card.area, youAt).map((b) => ({ ...b, walkable: !!youAt && !!b.at && canWalkTo(metresBetween(youAt, b.at)) })),
    complexSection: (expanded: boolean) => {
      const s = complexSection(areaComplexes, { from: card.area.at, partial: complexPartial, hidden: hiddenKinds, expanded });
      return s && { ...s, rows: s.rows.map((r) => ({ ...r, walkable: !!youAt && canWalkTo(metresBetween(youAt, r.at)) })) };
    },
    // The far question, as the tab asks it (0121); with a walk open, none (the owner's Silent 6).
    askFirst: (to: LngLat) => destinationFor({ walkOpen: o.walkOpen, choice: choiceTo(to) }).askFirst,
    // "When I get there" only on the ready screen (the owner's Silent 7); the outing's "Start now" for a place past walking is slice 2's.
    onLater: o.walkOpen ? undefined : (at: LngLat, label: string) => o.onSetDestination({ at, label, kind: 'point' }),
    onWalk: () => {
      const t = walkTarget(card.area);
      goTo({ at: t.at, label: t.label, kind: 'point' });
    },
    onWalkAt: (at: LngLat, label: string) => goTo({ at, label, kind: 'point' }),
    onMaps: openMaps,
    starting: o.starting,
    onPick: pick,
    onClose: closeCard,
    onFooterHeight: setFooter,
  };

  return { shown, selected, words, famOf, status, card, cardProps, select, onCard, closeCard, footer, youAndArea: youAndAreaBtn };
}
