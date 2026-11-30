import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { AccessibilityInfo, ActivityIndicator, BackHandler, Linking, Platform, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { AreaPointPin } from '../../components/AreaPoint';
import { AtlasCard, type CardLayout } from '../../components/atlas/AtlasCard';
import { AtlasCarousel } from '../../components/atlas/AtlasCarousel';
import { AtlasTile } from '../../components/atlas/AtlasTile';
import { CentreMark, MoveMapToggle, ShowAreasPill } from '../../components/atlas/FreeLookControls';
import { focusOn } from '../../lib/focus';
import { SearchButton, SearchSheet } from '../../components/atlas/PlaceSearch';
import { centreOf, emptyLook, listedAround, lookPage, lookRowLabel, lookWords, lookedList, type NamedLook } from '../../lib/atlas/freeLook';
import type { Place } from '../../lib/gazetteer/pack';
import { searchAvailable } from '../../lib/gazetteer/words';
import { BLOCKED_LINE, exploreBanner, findYou, refusalLifted, type PermissionSeen } from '../../lib/atlas/findYou';
import { cancelLook, endLook, IDLE, isLive, LOOK_LABEL, runLook, startLook, type Look } from '../../lib/atlas/look';
import { exploreSlots, pressHintUp, SCALE_LEFT } from '../../lib/atlas/overlaySlots';
import { createStore } from '../../lib/store';
import { barOfferUp, barReminderUp, modalsUp, tabsHidden } from '../../lib/tabsHidden';
import { useStore } from '../../lib/useStore';
import { KIND_COLOR, KIND_ICON_OF } from '../../components/atlas/kinds';
import type { MarkPin } from '../../components/MarkPinView';
import { CATEGORIES } from '../../lib/discovery/categories';
import { LocateButton } from '../../components/LocateButton';
import { CompassButton } from '../../components/CompassButton';
import { LayersControl } from '../../components/LayersControl';
import { layerNotes } from '../../lib/layers/notes';
import { createMotion } from '../../lib/layers/motion';
import { storefrontsHold } from '../../lib/layers/state';
import { useStorefrontsLayer } from '../../lib/layers/useStorefrontsLayer';
import { usePastLines } from '../../lib/pastLines/usePastLines';
import { useLayers } from '../../lib/layers/useLayers';
import { useWalkability } from '../../lib/walk/useWalkability';
import { WalkMap } from '../../components/map/WalkMap';
import { OutingPage } from '../../components/outing/OutingPage';
import { journeyPlans } from '../../lib/outing/plans';
import { placePlan } from '../../lib/outing/journeyPlan';
import { START_NOW_LABEL } from '../../lib/outing/journeyWords';
import { PlannerDrawer } from '../../components/planner/PlannerDrawer';
import { ENTRY_LABEL } from '../../lib/outing/words';
import type { CategoryId } from '../../lib/discovery/types';
import type { WaitingDot, WalkMapHandle } from '../../components/map/types';
import { Icon } from '../../components/icons';
import { UndoToast } from '../../components/UndoToast';
import { OpenInMapsButton, useOpenInMaps } from '../../components/OpenInMapsButton';
import { spotCanOpenInMaps, tileWalk } from '../../lib/atlas/mapsButton';
import { markHeads, PIN_THIS_SPOT, RETRY_LABEL, pinOffered, pressOnMark, pinDestLabel, pinGo, pressOnPin, pinCardH, pinCardStacked, type StoredPin, pinHandoff, pinName } from '../../lib/myPins/core';
import { usePinSpot } from '../../lib/myPins/usePinSpot';
import { useMyPins } from '../../lib/myPins/useMyPins';
import { myPins } from '../../lib/myPins';
import { PinActions } from '../../components/PinActions';
import { PinThisSpotButton } from '../../components/PinThisSpotButton';
import { Banner, Button, theme } from '../../components/ui';
import {
  ATLAS_RULES, areaPins, canWalkTo, distanceWords, familiarity, findsIn, nextDoor, nextFrame, readerTook, townPicked, townReachM, storefrontsOf, waitingMarks, walkTarget,
  type AtlasArea, type Familiarity, type Listed, type PageFramed,
} from '../../lib/atlas/atlas';
import { mapTopInset } from '../../lib/mapTopInset';
import { nearReads } from '../../lib/atlas/read';
import { storefrontNamesNear, storefrontNamesOn, storefrontRadiusM, firstSelection, layerCentre, nearWords, rowOf, rowStep, shouldDrawRing, stepKey, townNote } from '../../lib/atlas/carousel';
import { SNAP } from '../../lib/atlas/snap';
import { useAtlas } from '../../lib/atlas/useAtlas';
import { areaMapMarks, dotAt, halfZoom, metresPerPx, PIN_ROOM, pageBack, roomZoom, tapDoes, tapZoom, viewOf, waitingLabel } from '../../lib/atlas/waitingPins';
import { bordersFor, outlineIdHere, outlineOf, townFrame } from '../../lib/areas/borders';
import { BORDER_ZOOM } from '../../lib/areas/outlines';
import { useOutlineSet } from '../../lib/areas/useOutlineSet';
import { candidatesOf, useHoodGround } from '../../lib/areas/useHoodGround';
import { db } from '../../lib/db';
import type { Find } from '../../lib/explore/explore';
import { boundsOf, distanceM as metresBetween, type Bounds } from '../../lib/geo';
import { readArea, rememberArea } from '../../lib/landing/read';
import { getLastFix, launchFix, offDismissed, setLastFix } from '../../lib/lastFix';
import { locateOnce } from '../../lib/locate';
import { exploreDot, exploreFront, exploreNamed, exploreNotice, exploreRead, exploreSeen, exploreYou, frontAsk, lookYou, POSITION_AGE_TICK_MS, reframes } from '../../lib/locate/front';
import { newerFix, positionAt, positionLine, type PagePosition } from '../../lib/locate/pagePosition';
import type { LocateResult } from '../../lib/locate/types';
import { useAppReturn } from '../../lib/locate/useAppReturn';
import { openWalkLast } from '../../lib/walkPlanner/app';
import { watchLocatePermission } from '../../lib/locate/permission';
import { useReducedMotion } from '../../lib/motion';
import { MOTION } from '../../lib/motionTokens';
import { perfCount } from '../../lib/perfCount';
import type { LngLat } from '../../lib/types';
import { useLocate, type LocateError } from '../../lib/useLocate';
import { useDistance } from '../../lib/useUnits';
import { useStartWalk } from '../../lib/useStartWalk';
import type { Waypoint } from '../../lib/nav/types';
import { walkToChoice } from '../../lib/startPlan';
import { inPolygons } from '../../lib/complexes/geom';
import { readsWanted, shown as shownComplexes } from '../../lib/complexes/kinds';
import { complexSection } from '../../lib/complexes/lines';
import { COMPLEX_STYLE, complexMap } from '../../lib/complexes/mapLayer';
import { useComplexes, useHiddenKinds } from '../../lib/complexes/useComplexes';
import { useOpenWalkInfo } from '../../components/OpenWalk';
import { useTabMap } from '../../lib/useTabMap';

// A tab that throws shows what broke, with the tab bar and the recording bar still there (fix ios-video audit 1).
export { TabScreenError as ErrorBoundary } from '../../components/ScreenError';

const NONE: never[] = [];
const NEW_FAM: Familiarity = { walks: 0, last: null };
const WORLD = { center: [-40, 30] as [number, number], zoom: 1.2 };
/** Meta: the long press was used once, so its hint stops showing (atlas round 3). */
const PRESS_HINT_KEY = 'atlas_press_seen';
/** The Storefronts layer's street names show on the map only from this zoom, and only near the selected area (EC7, decision 0124). */
const STOREFRONT_NAMES_ZOOM = 13;
/** audit 11: Explore's controls over the map, whose room no storefront name takes. */
const NAMES_CLEAR_OF = ['atlas-title-card', 'atlas-search', 'outing-entry', 'layers', 'atlas-move-map', 'atlas-show-here', 'compass', 'locate', 'atlas-back-pill'] as const;
/** How long the long press's hint stays up before it is marked seen (explore-carousel audit 10). */
const HINT_MS = 5000;
/** The long press's choices over the map's bottom (`spot`): the overlay sits above them, never over (EC19). */
const SPOT_H = 68;
/** The long-press card's Open in Maps button (OM4): 44 px and 8 px of room under the buttons. */
const SPOT_GO_H = 52;
/** From this width the area's card opens as a side panel beside the map; narrower, as a full-screen drawer. */
const TWO_PANES = 1000;

/**
 * Explore as an atlas (AT1-AT16, EC1-EC20, decision 0124): the map fills the screen with the page's
 * title over it, and the areas are one row of cards at the bottom: near you, the towns, yours first and
 * selected; on a town's page, the town, then its neighborhoods (one level per row, fix explore-town-scope).
 * One is always selected, highlighted on the map and the only one named there. The selected town's card
 * opens its page, the selected neighborhood's its card, a sheet that keeps the map in sight. Rings are
 * read by themselves while the tab is open. A long press on the map offers
 * What's here and Walk here, over the map. It never tracks you: it reads
 * one fresh fix each time it comes to the front (its focus, the app's return), then
 * nothing until the next (specs/current-position, decisions 0273, 0275), or a Locate tap.
 */
export default function Explore() {
  perfCount('render:explore');
  // The title's distance in the units setting's terms, bound to them so a switch says it again (QL16, tend map 23).
  const { distance: fmt } = useDistance();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const walkStart = useStartWalk();
  const openInfo = useOpenWalkInfo();
  // `you` is where the reader is (their fix); `from` is where the page lists around: `you`, or the looked point (FL16).
  const [you, setYou] = useState<LngLat | null>(() => getLastFix()?.at ?? null);
  // Free look (FL3): Move map frees one finger; Show areas here takes the map's middle as the page's centre.
  const [free, setFree] = useState(false);
  const [looked, setLooked] = useState<{ at: LngLat; you: LngLat | null; named?: NamedLook } | null>(null);
  // Place search (GZ2): the sheet is open, with where the order runs from, taken when it opened (a fresh fix, else the map's middle: GZ4).
  const [searching, setSearching] = useState<{ origin: LngLat | null } | null>(null);
  const searchRef = useRef<ComponentRef<typeof Pressable>>(null);
  const from = looked?.at ?? you;
  const lookedRef = useRef(looked);
  const freeRef = useRef(free);
  useEffect(() => {
    lookedRef.current = looked;
    freeRef.current = free;
  }, [looked, free]);
  // Where you are (specs/current-position YH1, YH5, YH6): a fix read now (`here`), one up to thirty minutes old standing in
  // (`earlier`: its dot muted, said, no "You're here"), or none: then the atlas lists where it last listed areas, with no
  // dot, no "You're here" and no walk time from you (AT1; the owner's "No walk time", decision 0275). A fix the app holds
  // counts at the start only while it is under thirty minutes old.
  const [pos, setPos] = useState<PagePosition>(() => {
    const f = getLastFix();
    const p: PagePosition = f ? exploreFront({ state: 'here', at: f.at, t: f.t }, Date.now()) : { state: 'none', refused: false };
    return p;
  });
  const stale = pos.state !== 'here';
  const noPosition = !exploreSeen(pos).distances;
  // Where walk choices measure from (current-position audit 2): never the point Explore lists from when it has no position.
  const youAt = exploreYou(pos, you);
  useEffect(() => {
    if (you) return;
    let live = true;
    // Only a read of the page near you counts: a town's page reads around the town, a look around the looked point (FL15).
    nearReads('neighborhood').then((n) => {
      const mine = listedAround(n, ATLAS_RULES.nearNeighborhoodM);
      if (live && mine) setYou((f) => f ?? mine.at);
    }, () => {});
    return () => {
      live = false;
    };
  }, [you]);
  const [fit, setFit] = useState<{ bounds: Bounds | null; key: number }>({ bounds: null, key: 0 });
  const [namesSwitch, setNamesSwitch] = useState(0);
  const { focused, savedCamera, onCameraChange, onFitSettled } = useTabMap({ key: fit.key, refit: () => setFit((f) => ({ ...f, key: f.key + 1 })) });
  // What the reader chose; the selected area is this while it is in the row, else the row's first (EC1).
  const [picked, setSelected] = useState<string | null>(null);
  // What a swipe landed on, for the screen reader (DN12): web's live region, since react-native-web's announce does nothing.
  // A count beside it, so the same name twice in a row still changes the region and is said again (audit 7).
  const [said, setSaid] = useState({ text: '', n: 0 });
  // tend map audit 12: a quiet notice is no alert, so a screen reader hears a refusal through this hidden live region on
  // web (DN12's) and the call on a phone; the red error keeps its alert role. Locate's refusal and Walk here's
  // (tend recording audit 2).
  const sayQuiet = (e: { message: string; tone?: 'info' | 'error' }) => {
    if (e.tone !== 'info') return;
    setSaid((s) => ({ text: e.message, n: s.n + 1 }));
    AccessibilityInfo.announceForAccessibility(e.message);
  };
  // Every walk asked for here: a refusal is the quiet notice, said (tend recording audit 2).
  const startWalk = (dest: Waypoint) => walkStart.start(dest, { onError: sayQuiet });
  const [open, setOpen] = useState<string | null>(null);
  // The town whose page is open (AT2); null is the page of the areas near you.
  const [townSeen, setTownSeen] = useState<AtlasArea | null>(null);
  const fresh = useAtlas(focused, from, townSeen, looked != null);
  const town = useMemo(() => (townSeen ? fresh.rows.find((r) => r.key === townSeen.key) ?? townSeen : null), [fresh.rows, townSeen]);
  // A look lists in plain distance order from its point, says "here" nowhere, and measures from a fresh fix of yours (FL6, FL7, FL12).
  const around = (l: Listed[]) => (looked ? lookedList(l, looked.at, looked.you) : noPosition ? l.map((x) => ({ ...x, here: false, unplaced: true })) : stale ? l.map((x) => ({ ...x, here: false })) : l);
  const neighborhoods = useMemo(() => around(fresh.neighborhoods), [fresh.neighborhoods, stale, noPosition, looked]); // eslint-disable-line react-hooks/exhaustive-deps
  const allTowns = useMemo(() => around(fresh.towns), [fresh.towns, stale, noPosition, looked]); // eslint-disable-line react-hooks/exhaustive-deps
  const home = stale || looked ? null : fresh.home;
  // What this visit to the page has framed; opening a page or going back starts a new visit.
  const framed = useRef<PageFramed | null>(null);
  // `ask` is a far Walk here's question, asked before anything starts (FL12, decision 0121).
  // `pin` is a kept pin's card (PN16), in the long press's place; its press had no Pin this spot (PN28).
  const [spot, setSpot] = useState<{ at: LngLat; zoom: number; ask?: 'ask' | 'later'; onMark?: boolean; pin?: StoredPin; askName?: string } | null>(null);
  // The walker's own pins, drawn on this map (PN9-PN13); not a layer.
  const ownPins = useMyPins();
  // Pin this spot (PN1, PN21): saving while it keeps the pin, and a failed save's words, for the long press's card.
  const pinSpot = usePinSpot();
  const spotPinned = !!spot && !spot.pin && pinOffered({ host: 'explore', zoom: spot.zoom, asking: !!spot.ask, recording: false, onMark: !!spot.onMark, onPin: false });
  const [toast, setToast] = useState<string | null>(null);
  const [pressSeen, setPressSeen] = useState(true);
  // The hint steps aside while the bar's Edit pill is up (tend tabs T36), and counts no seconds under a Modal or a
  // full-screen card (tend tabs audit 29).
  const barOffer = useStore(barOfferUp, (x) => x);
  // tend tabs audit 51: and while the bar's reminder card stands, which lifts the map as far.
  const barReminder = useStore(barReminderUp, (x) => x);
  const covered = useStore(modalsUp, (n) => n > 0);
  const folded = useStore(tabsHidden, (x) => x);
  useEffect(() => {
    let live = true;
    db.getMeta(PRESS_HINT_KEY).then((v) => live && setPressSeen(v === '1'), () => {});
    return () => {
      live = false;
    };
  }, []);
  // Back on the tab, a newer fix from Navigate moves the atlas with you (explore-atlas audit 1).
  const fixSeen = useRef(getLastFix()?.t ?? 0);
  const mapRef = useRef<WalkMapHandle>(null);
  // Where the compass hands the focus once it leaves (tend map 6).
  const locateRef = useRef<ComponentRef<typeof Pressable>>(null);
  // tend explore audit 15: with no edge Locate, the compass hands the focus to Move map, the column's next button.
  const moveMapRef = useRef<ComponentRef<typeof Pressable>>(null);
  // The walk planner's kind (WP1): a page over the card, with a map of its own, so Explore's map steps aside while it is open.
  const [plan, setPlan] = useState<CategoryId | null>(null);
  // Plan an outing (QC1): a page of its own over Explore, with a map of its own, so Explore's map steps aside while it is open.
  const [outingOpen, setOutingOpen] = useState(false);
  // The map's credits are open (web), and the hint steps aside for them (tend map audit 1).
  const [creditsOpen, setCreditsOpen] = useState(false);
  // A store the compass reads, so a turn re-renders the compass alone (tend map 8).
  const [bearing] = useState(() => createStore(0));
  // The map comes down when Explore loses focus and opens north-up again (CP8).
  useFocusEffect(useCallback(() => () => bearing.set(0), [bearing]));
  useFocusEffect(
    useCallback(() => {
      const fix = getLastFix();
      if (fix && fix.t > fixSeen.current) {
        fixSeen.current = fix.t;
        setYou(fix.at);
        setPos(exploreFront({ state: 'here', at: fix.at, t: fix.t }, Date.now()));
      }
      // A card or the long press's choices never outlive the tab's turn in front (audit 8, round 3).
      return () => {
        setOpen(null);
        setSpot(null);
        // FL14: Move map is off on the next visit; the look stands, like the page and the selection.
        setFree(false);
        // GZ2: the search sheet never outlives the tab's turn in front.
        setSearching(null);
      };
    }, []),
  );
  const [view, setView] = useState<{ zoom: number; lat: number } | null>(null);
  // The settled camera and the map's size, for the split of the selected area's places (whole-towns audits 3, 6).
  const [cam, setCam] = useState<{ center: LngLat; zoom: number } | null>(null);
  const [mapSize, setMapSize] = useState<{ width: number; height: number } | null>(null);
  // explore-dense-city DC12: a layout that reports the same size sets nothing (a new object of the same size renders).
  const mapSizeNow = useRef(mapSize);
  const onMapLayout = useCallback((width: number, height: number) => {
    const was = mapSizeNow.current;
    if (was && was.width === width && was.height === height) return;
    mapSizeNow.current = { width, height };
    setMapSize(mapSizeNow.current);
  }, []);
  const [looking, setLooking] = useState(false);
  const [notice, setNotice] = useState<{ message: string; tone?: 'info' | 'error' } | null>(null);
  // OM2, OM4: Open in Maps, from a tile, the card, its rows and the long-press card: straight to the phone's maps app, a failure said once.
  const mapsFailed = useCallback(() => setNotice({ message: 'Couldn’t open a maps app.', tone: 'error' }), []);
  const openMaps = useOpenInMaps(mapsFailed);
  // OM7: a tile's Walk there past 2 km opens that area's card with its question showing; cleared once the card has taken it.
  const [askKey, setAskKey] = useState<string | null>(null);
  const [locError, setLocError] = useState<LocateError | null>(null);
  // tend explore 8 (decision 0172, O6, O20): the location permission as it changes, and the count of its changes when a
  // Locate tap was refused; Find me waits until it changes from that.
  const [permission, setPermission] = useState<PermissionSeen | null>(null);
  const [refused, setRefused] = useState<number | null>(null);
  const permissionNow = useRef(permission);
  useEffect(() => {
    permissionNow.current = permission;
  }, [permission]);
  useEffect(
    () =>
      watchLocatePermission((state) => {
        // tend explore audit 10: allowed (or reset) after a refusal, the refusal's quiet notice goes with it.
        if (refusalLifted(permissionNow.current, state)) setLocError((e) => (e?.refused ? null : e));
        setPermission((p) => (!p ? { state, changes: 0 } : p.state === state ? p : { state, changes: p.changes + 1 }));
      }),
    [],
  );
  // tend explore 2: each look has its own token, so a cancelled one never speaks for a newer one.
  const look = useRef<Look>(IDLE);
  const [screen, setScreen] = useState({ w: width, h: height });

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), MOTION.exploreToast);
    return () => clearTimeout(t);
  }, [toast]);

  const frame = useCallback((points: LngLat[], padM: number) => {
    const box = boundsOf(points, padM);
    if (box) setFit((f) => ({ bounds: box, key: f.key + 1 }));
  }, []);

  const { busy: locating, locate } = useLocate({
    onFix: (at) => {
      setYou(at);
      setLooked(null);
      setPos({ state: 'here', at, t: Date.now() });
      setRefused(null);
      fixSeen.current = Date.now();
      // Locate is a way back to you: leave a town's page, drop the reader's pick (so the row's first, your own
      // town, is selected again) and close anything open over the map.
      // (`framed` is left alone: a new page frames itself, and on the same page nothing refits over Locate's frame.)
      setTownSeen(null);
      setSelected(null);
      setOpen(null);
      setSpot(null);
      frame([at], ATLAS_RULES.ringM);
    },
    onError: (e) => {
      setLocError(e);
      sayQuiet(e);
      // A refusal is the quiet notice that says where to turn location on; a timeout is quiet too, and no refusal (O21).
      if (e.refused) setRefused(permissionNow.current?.changes ?? 0);
    },
  });
  // One fresh fix each time Explore comes to the front (specs/current-position YH1-YH6; decisions 0273, 0275, amending
  // NV16's once per launch): its focus, and the app back from the back while it is in front. With location allowed it
  // reads; blocked, it says so without reading; undecided, it asks only at its first front in a launch (`launchFix`), Find
  // me and Locate asking after. Each read ends its own watch, and the tab leaving the front or a newer read ends it at once.
  const platform = Platform.OS === 'web' ? 'web' : 'native';
  const posRef = useRef(pos);
  useEffect(() => {
    posRef.current = pos;
  }, [pos]);
  const readCtl = useRef<AbortController | null>(null);
  // A read that moved you, waiting for the town you stand in to be listed: it reframes only if that town differs (the
  // owner's "Keep the pick", decision 0275).
  const reframeAsk = useRef<{ before: string | null; at: LngLat } | null>(null);
  // A front that found no position: the leading town is framed once listed (current-position audit 9).
  const frameLead = useRef(false);
  const [leadAsk, setLeadAsk] = useState(0);
  const homeKey = fresh.home?.area.key ?? null;
  const homeKeyRef = useRef(homeKey);
  const townSeenRef = useRef(townSeen);
  useEffect(() => {
    homeKeyRef.current = homeKey;
    townSeenRef.current = townSeen;
  }, [homeKey, townSeen]);
  // `ask`: only the launch's one ask may raise the system prompt; every other read takes the permission as it stands, so a
  // return under "Allow Once" expired reads nothing and says nothing (current-position audit 1, the owner's "Quiet, old fix ages").
  const readHere = async (ask: boolean) => {
    readCtl.current?.abort();
    const c = new AbortController();
    readCtl.current = c;
    const r: LocateResult = await locateOnce(undefined, { fresh: true, ask, signal: c.signal }).catch(() => ({ at: null, reason: 'unavailable' as const }));
    if (c.signal.aborted) return;
    const held = r.at || r.reason === 'denied' ? null : newerFix(getLastFix(), await openWalkLast().catch(() => null));
    if (c.signal.aborted) return;
    const now = Date.now();
    const d = exploreRead(posRef.current, r, held, now);
    posRef.current = d.pos;
    setPos(d.pos);
    const at = positionAt(d.pos);
    if (r.at && d.pos.state === 'here') setLastFix(r.at, now);
    if (d.pos.state === 'here' || d.pos.state === 'earlier') fixSeen.current = d.pos.t;
    if (at && d.moved) setYou(at);
    // FL17: a fix that arrives while Move map is on, a look stands or a town's page is open only becomes `you`; it moves nothing.
    const mine = !lookedRef.current && !freeRef.current && !townSeenRef.current;
    reframeAsk.current = null;
    if (at && d.first && mine) frame([at], ATLAS_RULES.ringM);
    else if (at && d.moved && mine) reframeAsk.current = { before: homeKeyRef.current, at };
    // No position: the town the list leads with is framed once it is listed (current-position audit 9).
    frameLead.current = d.pos.state === 'none' && mine;
    if (frameLead.current) setLeadAsk((n) => n + 1);
    const n = exploreNotice(d.pos, platform);
    if (n.kind === 'off') {
      // Refused (YH4): the quiet notice, said, until dismissed for the launch; Find me waits on the permission, as after Locate.
      setRefused(permissionNow.current?.changes ?? 0);
      if (!offDismissed.get()) {
        setLocError(n.error);
        sayQuiet(n.error);
      }
    } else setLocError((e) => (e?.refused ? null : e));
  };
  // Each front ages the fix first (current-position audit 4), so an old one never says "You're here" while the read is out.
  const front = () => {
    const aged = exploreFront(posRef.current, Date.now());
    posRef.current = aged;
    setPos(aged);
    const ask = frontAsk(permissionNow.current?.state ?? null, launchFix);
    void readHere(ask);
  };
  const frontRef = useRef(front);
  useEffect(() => {
    frontRef.current = front;
  });
  useEffect(() => {
    if (!focused) return;
    frontRef.current();
    return () => readCtl.current?.abort();
  }, [focused]);
  // The app back at the front (YH1): read again, but not under Plan an outing or the walk planner, which read their own;
  // Explore reads once they close (the steward's S5: one notice said).
  const over = !!plan || outingOpen;
  const overRef = useRef(over);
  const backWaiting = useRef(false);
  useEffect(() => {
    overRef.current = over;
    if (over || !backWaiting.current) return;
    backWaiting.current = false;
    frontRef.current();
  }, [over]);
  useAppReturn(() => {
    if (overRef.current) backWaiting.current = true;
    else frontRef.current();
  }, focused);
  // Location allowed again (Settings, the browser's site settings) while Explore is in front: read at once.
  const permissionWas = useRef(permission?.state ?? null);
  useEffect(() => {
    const was = permissionWas.current;
    permissionWas.current = permission?.state ?? null;
    if (focused && was != null && was !== 'granted' && permission?.state === 'granted' && !overRef.current) frontRef.current();
  }, [permission, focused]);
  // The town you stand in, once listed, differs from the one before the read: framed, and your own town selected again.
  useEffect(() => {
    const ask = reframeAsk.current;
    if (!ask) return;
    if (from !== ask.at || lookedRef.current || freeRef.current || townSeenRef.current) {
      reframeAsk.current = null;
      return;
    }
    if (!reframes({ first: false, before: ask.before, after: homeKey })) return;
    reframeAsk.current = null;
    setSelected(null);
    setOpen(null);
    frame([ask.at], ATLAS_RULES.ringM);
  }, [homeKey, from, frame]);
  // While in front, the fix ages (YH6, the owner's "Age it out"): a timer that reads nothing.
  useEffect(() => {
    if (!focused) return;
    const t = setInterval(() => setPos((p) => exploreFront(p, Date.now())), POSITION_AGE_TICK_MS);
    return () => clearInterval(t);
  }, [focused]);
  // A stand-in's line (YH6), in the notice slot, counting on as it ages, with no ✕: it leaves when a fresh fix comes or the fix
  // ages out (the owner's "No ✕ on that line"; current-position audit 5). Said once as it appears, never each minute (audit 6).
  const earlierLine = pos.state === 'earlier' ? positionLine(pos, platform) : null;
  const earlierOn = pos.state === 'earlier';
  useEffect(() => {
    if (!earlierOn) return;
    const line = positionLine(posRef.current, platform);
    if (line) sayQuiet({ message: line, tone: 'info' });
  }, [earlierOn]); // eslint-disable-line react-hooks/exhaustive-deps

  const ownTown: Listed | null = useMemo(() => {
    if (!town) return null;
    return allTowns.find((x) => x.area.key === town.key) ?? { area: town, distanceM: 0, here: false };
  }, [town, allTowns]);
  // Near you the row is the towns, yours leading and so selected on arrival; a town's page is the town, then its neighborhoods.
  // The neighborhoods stand in only once a town read has covered you and named none (fix explore-town-scope audits 1, 9, 10).
  const listing = fresh.status === 'listing' || (fresh.status === 'idle' && !fresh.build);
  const shown = useMemo(() => rowOf({ ownTown, neighborhoods, towns: allTowns, townsListed: fresh.townsListed }), [ownTown, neighborhoods, allTowns, fresh.townsListed]);
  const words = useMemo(() => nearWords(shown), [shown]);
  // With no position, the town the list leads with (selected) is framed as a visit frames it, its point and name in view
  // (current-position audit 9): the camera never stays on a fix the page no longer has.
  const lead = shown[0] ?? null;
  useEffect(() => {
    if (!frameLead.current || !noPosition || picked || !lead || !fresh.build || lookedRef.current || freeRef.current || townSeenRef.current) return;
    frameLead.current = false;
    // This visit's frame is the lead's: the areas' frame of the visit, which would take the old point in, never follows it.
    framed.current = readerTook(framed.current, 'near', fresh.build);
    frame([lead.area.at], lead.area.level === 'town' ? townReachM(lead.area) * 0.6 : ATLAS_RULES.ringM);
  }, [lead, noPosition, picked, frame, leadAsk, fresh.build]);
  const order = useMemo(() => shown.map((l) => l.area.key), [shown]);
  const selected = useMemo(() => firstSelection(order, picked), [order, picked]);
  const famOf = useMemo(() => {
    const m = new Map<string, Familiarity>();
    for (const l of shown) m.set(l.area.key, familiarity(l.area, fresh.areas, fresh.walkAreas));
    return m;
  }, [shown, fresh.areas, fresh.walkAreas]);
  // Map layers (ML3-ML9): what is drawn over the base map; read first, since Places (PL3) gates every "?" below.
  const layers = useLayers();
  const placesOn = !!layers.on.places;
  const found = useMemo(() => new Set(fresh.finds.map((f) => f.key)), [fresh.finds]);
  const ringOf = useMemo(() => {
    const m = new Map<string, { waiting: ReturnType<typeof waitingMarks>; finds: Find[] }>();
    for (const l of shown) {
      const a = l.area;
      m.set(a.key, {
        // PL4: the card's picture follows the Places switch; the card itself lists nothing waiting (decision 0230).
        waiting: placesOn && a.profile ? waitingMarks(a.profile.marks, found, a.profile.sketchAt ?? a.at, fresh.hidden) : [],
        finds: findsIn(fresh.finds, a.profile?.sketchAt ?? a.at),
      });
    }
    return m;
  }, [shown, fresh.finds, fresh.hidden, found, placesOn]);

  // The map's areas: the page's neighborhoods (and the town), dots, the selected one named, in ink at rest (round 3; tend explore 20, decision 0172).
  const pointsOf = useMemo(() => (town ? [{ area: town, distanceM: 0, here: false }, ...neighborhoods] : neighborhoods), [town, neighborhoods]);
  const points = useMemo(() => pointsOf.map((l) => l.area.at), [pointsOf]);
  // Only the selected area's level is drawn, so a town's name and its neighborhoods' never overlay (fix map-levels).
  const areaPoints = useMemo<AreaPointPin[]>(() => areaPins(shown, selected, !!town), [shown, selected, town]);
  // DC14: the selected area's name keeps its room on the map; no storefront name is placed under it.
  const namedPoint = areaPoints.find((p) => p.selected && p.name);
  const reserveName = namedPoint?.name ?? null;
  const reserveAt = namedPoint?.at ?? null;
  const storefrontReserve = useMemo(() => (reserveName && reserveAt ? { name: reserveName, at: reserveAt } : null), [reserveName, reserveAt]);
  const sel = shown.find((l) => l.area.key === selected) ?? null;
  // HB9: the selected neighborhood's own ground, from the kept tiles; its ring until they are known (HB12).
  const hoodCands = useMemo(() => candidatesOf([...neighborhoods, ...allTowns].map((l) => l.area)), [neighborhoods, allTowns]);
  // DC9: whether the map moves, kept outside React so a move never re-renders the screen; the storefronts read waits for a settle.
  // A map taken down mid-move reports still (audit 7), so a read waiting for its settle goes on.
  const [motion] = useState(createMotion);
  const onMoveState = useCallback((moving: boolean) => motion.set(moving), [motion]);
  const stillness = useCallback(() => ({ moving: motion.moving, settled: () => motion.settled() }), [motion]);
  const ground = useHoodGround(sel && sel.area.level === 'neighborhood' ? sel.area : null, hoodCands, focused, stillness);
  // CX9, CX16: the selected area's complexes, read silently once it is selected, drawn as quiet outlines named at close zoom.
  const { hidden: hiddenKinds } = useHiddenKinds();
  // With every kind switched off nothing would show, so nothing is read (complexes audit 15).
  const { complexes: areaComplexes, partial: complexPartial } = useComplexes(focused && readsWanted(hiddenKinds), sel ? { key: sel.area.key, at: sel.area.at, reachM: sel.area.reachM } : null, stillness);
  const complexesShown = useMemo(() => shownComplexes(areaComplexes, hiddenKinds), [areaComplexes, hiddenKinds]);
  // The selected area's places over the map (WT7, WT10, WT12, decision 0132; whole-towns audits 3, 6, 14): a
  // neighborhood's places still to find (a town's once zoomed in), a "?" where it has room and a dot where it would
  // crowd, only places in view as "?"; a town at its own scale, every findable place as the same dot, found or not.
  // Never named (AT7). Decided at the settled camera (its exact zoom on both platforms), never per frame.
  const camZoom = cam?.zoom ?? view?.zoom ?? 13;
  // The outlines do not depend on zoom; only whether the names show does, so the map's data is set when that flips, not on every zoom tick (complexes audit 11).
  const labelsOn = camZoom >= COMPLEX_STYLE.labelMinZoom;
  const complexLayer = useMemo(() => (complexesShown.length ? complexMap(complexesShown, labelsOn ? COMPLEX_STYLE.labelMinZoom : 0) : null), [complexesShown, labelsOn]);
  const zoomHalf = halfZoom(camZoom);
  const inViewBox = useMemo(() => (cam && mapSize ? viewOf(cam.center, halfZoom(cam.zoom), mapSize) : null), [cam, mapSize]);
  const split = useMemo(() => {
    const p = sel?.area.profile;
    // PL3, PL11: Places off, no pin or dot is worked out.
    if (!placesOn || !sel || !p) return { pins: [], dots: [] };
    const centre = p.sketchAt ?? sel.area.at;
    return areaMapMarks(sel.area.level, p.marks, found, fresh.hidden, centre, zoomHalf, centre[1], inViewBox);
  }, [placesOn, sel, found, fresh.hidden, zoomHalf, inViewBox]);
  const areaMarks = useMemo<MarkPin[]>(() => {
    if (!split.pins.length) return NONE;
    const label = (c: CategoryId) => CATEGORIES.find((x) => x.id === c)?.label ?? '';
    return split.pins.map((m) => ({ id: `waiting:${m.key}`, at: m.at, revealed: false, quiet: true, icon: KIND_ICON_OF[m.category], name: '', category: label(m.category) }));
  }, [split]);
  const waitingDots = useMemo<WaitingDot[]>(() => split.dots.map((m) => ({ id: m.key, at: m.at, color: KIND_COLOR[m.category] })), [split]);
  // WT11, audit 15: the "?" and dots are one thing to a screen reader: the area and the kinds, never how many.
  const waitingSaid = placesOn && sel ? waitingLabel(sel.area.name, [...split.pins, ...split.dots], found) : '';
  // Town borders (TB1, TB2): whole, from the z10 tile around you (or the open or selected town); yours tinted, the rest lined.
  // A town selected in the row is the one tinted (EC5).
  const litKey = town ? town.key : sel?.area.level === 'town' ? sel.area.key : null;
  const lit = litKey == null ? null : town ?? shown.find((l) => l.area.key === litKey)?.area ?? null;
  // Town borders (TB1, TB2): whole, from the z10 tile around you (or the open town); yours tinted, the rest lined.
  const drawn = useOutlineSet([from, lit?.at], BORDER_ZOOM, focused);
  const tintedId = useMemo(
    () => (lit ? outlineOf({ name: lit.name, at: lit.at }, drawn)?.id : home && from ? outlineIdHere(from, home.area.name, fresh.outlines) : null) ?? null,
    [drawn, lit, home, from, fresh.outlines],
  );
  const borders = useMemo(() => bordersFor(drawn, { tinted: tintedId ? [tintedId] : [], near: town?.at ?? from }), [drawn, tintedId, town, from]);
  // TB11: the whole of the tinted town (yours, or a page's) once its border is known; the page frames it below.
  const townBox = useMemo(() => townFrame(drawn, tintedId), [drawn, tintedId]);
  // Map layers (ML3-ML9): what is drawn over the base map, one setting for every map, around the selected area else around you.
  const { open: layersOpen, closePanel: closeLayers } = layers;
  const layersAt = layerCentre(sel, from, !town);
  const wk = useWalkability(layersAt, !!layers.on.walkability);
  // SS4: on a town's page the Storefront areas within its reach stay drawn while its neighborhoods are switched.
  const hoodsAtKey = townSeen ? shown.filter((l) => l.area.level === 'neighborhood').map((l) => l.area.at.join(',')).join('|') : '';
  const hold = useMemo(
    () => (townSeen ? storefrontsHold(townSeen.at, hoodsAtKey ? hoodsAtKey.split('|').map((p) => p.split(',').map(Number) as LngLat) : []) : null),
    [townSeen, hoodsAtKey],
  );
  const storefronts = useStorefrontsLayer(layersAt, !!layers.on.storefronts, stillness, hold);
  // Where I've been (WB6): earlier walks around the layers' centre, on this main map only, never a tile's or a card's (S1).
  const past = usePastLines(layersAt, !!layers.on.past);
  // The Storefronts layer's lines draw at any zoom; its street names only near the selected area and zoomed in (EC7).
  // On or off by one boolean, never the zoom itself, so a camera move does not send the map a new view (audit 3); a
  // neighborhood's names reach its ring, a town's its own reach (audit 16).
  const namesOn = storefrontNamesOn(view?.zoom ?? 0, STOREFRONT_NAMES_ZOOM);
  // The names stay near the selected area itself, your town's too, so they never reach into the next town (audit 12).
  const namesAt = sel?.area.at ?? null;
  const selLevel = sel?.area.level ?? 'neighborhood';
  const selReach = sel ? sel.area.reachM : 0;
  const namesM = storefrontRadiusM(selLevel, ATLAS_RULES.ringM, Math.min(selReach, ATLAS_RULES.townNeighborhoodsM));
  const storefrontView = useMemo(() => storefrontNamesNear(storefronts.view, namesAt, namesOn ? STOREFRONT_NAMES_ZOOM : 0, namesM, STOREFRONT_NAMES_ZOOM), [storefronts.view, namesAt, namesOn, namesM]);
  // A card is only ever one of the areas shown, with its real distance (explore-atlas audit 7).
  const card = focused ? shown.find((l) => l.area.key === open) ?? null : null;
  const shownRef = useRef(shown);
  useEffect(() => {
    shownRef.current = shown;
  }, [shown]);
  const framePage = townSeen ? `town:${townSeen.key}` : looked ? lookPage(looked.at) : 'near';
  // What a town selected in the row frames from (fix town-fit), or a pick marks the camera the reader's (late border), read in the handler, never a render.
  const pickFrom = useRef({ drawn, page: framePage, build: fresh.build });
  useEffect(() => {
    pickFrom.current = { drawn, page: framePage, build: fresh.build };
  }, [drawn, framePage, fresh.build]);
  const pick = useCallback((key: string) => {
    const l = shownRef.current.find((x) => x.area.key === key);
    if (!l) return;
    setSpot(null);
    setSelected(key);
    setOpen(key);
    // The camera is the reader's now: a border that arrives later never frames over it (late border).
    framed.current = readerTook(framed.current, pickFrom.current.page, pickFrom.current.build);
    frame([l.area.at], ATLAS_RULES.ringM);
  }, [frame, setOpen, setSelected, setSpot]);
  // AT2: a town opens its page; Back, Escape and the back pill return (the title has no arrow: decision 0077).
  const enterArea = useCallback((area: AtlasArea) => {
    setSpot(null);
    framed.current = null;
    setTownSeen(area);
    setSelected(null);
    frame([area.at], townReachM(area) * 0.6);
  }, [frame]);
  // Back to the towns with the one you left still selected (fix explore-town-scope).
  const leave = useCallback(() => {
    setSpot(null);
    framed.current = null;
    setSelected(townSeen?.key ?? null);
    setTownSeen(null);
  }, [townSeen]);
  useEffect(() => {
    // tend explore 6, audit 1: one Back or Escape steps out of one thing: the Layers panel, the long press's choices, the page.
    if (!townSeen || open || !focused) return;
    const out = () => {
      const does = pageBack({ layersOpen: layersOpen, spot: !!spot });
      if (does === 'layers') closeLayers();
      else if (does === 'spot') setSpot(null);
      else leave();
    };
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      out();
      return true;
    });
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && out();
    if (Platform.OS === 'web' && typeof window !== 'undefined') window.addEventListener('keydown', onKey);
    return () => {
      back.remove();
      if (Platform.OS === 'web' && typeof window !== 'undefined') window.removeEventListener('keydown', onKey);
    };
  }, [townSeen, open, focused, leave, layersOpen, closeLayers, spot]);
  // GZ2: Back closes the search sheet first (Escape is the field's own).
  useEffect(() => {
    if (!searching || !focused) return;
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      setSearching(null);
      return true;
    });
    return () => back.remove();
  }, [searching, focused]);
  // Each visit to a page is framed (AT9, TB11): its areas until its town's border is known, then the whole
  // town, and nothing undoes that within the visit (`nextFrame`, fix explore-fit-area).
  useEffect(() => {
    const page = framePage;
    // A town's page waits for its areas with its reach in view, as `enterArea` frames it (audit 9).
    const padM = townSeen ? townReachM(townSeen) * 0.6 : 150;
    const next = nextFrame(framed.current, { page, build: fresh.build, town: townBox, points, from, padM, lit: litKey });
    if (!next) return;
    framed.current = next.framed;
    setFit((f) => ({ bounds: next.bounds, key: f.key + 1 }));
  }, [townSeen, framePage, fresh.build, townBox, points, from, litKey]);

  const lookHere = async (at: LngLat) => {
    const started = startLook(look.current);
    if (!started) return;
    look.current = started.state;
    const stopped = () => !isLive(look.current, started.token);
    setLooking(true);
    try {
      // tend explore 13: stopped is asked after each step, the area's write included.
      const end = await runLook({ read: () => readArea(at, stopped), tileBuild: () => db.getMeta('tile_build'), remember: rememberArea }, stopped);
      if (end.kind === 'failed') setNotice({ message: 'Couldn’t read the map here', tone: 'error' });
      else if (end.kind === 'line') {
        setNotice({ message: end.message });
        AccessibilityInfo.announceForAccessibility(end.message);
      }
    } finally {
      if (!stopped()) {
        look.current = endLook(look.current, started.token);
        setLooking(false);
      }
    }
  };

  const topInset = mapTopInset(insets.top, Platform.OS === 'web');
  // The fit's padding, so selecting an area centres it where a tap's frame would (EC5).
  // The pin card's height follows its width (pins ui 2-4): the bars, pills and back pill clear it, and the map pads for it.
  const pinH = pinCardH(pinCardStacked(Math.min((mapSize?.width ?? width) - 24, 420)));
  const mapPad = useMemo(() => ({ top: topInset + 84, right: 24, bottom: spot ? (spot.pin ? pinH + 20 : 80) : 24, left: 24 }), [topInset, spot, pinH]);
  // WT13, audits 2 and 4: a tap on a dot, or on a "?" with places under it, eases the map in around it until it has
  // room; a "?" with nothing under it, or at the closest zoom, opens the selected area's card.
  const zoomTo = useCallback((at: LngLat, key: string) => {
    const z = tapZoom(sel?.area.level ?? 'neighborhood', roomZoom({ key, at }, [...split.pins, ...split.dots], at[1]), zoomHalf, !found.has(key));
    const size = mapSize ?? { width: 360, height: 360 };
    const px = Math.max(120, Math.min(size.width - mapPad.left - mapPad.right, size.height - mapPad.top - mapPad.bottom));
    frame([at], (px / 2) * metresPerPx(Math.min(z, PIN_ROOM.maxZoom), at[1]));
  }, [split, zoomHalf, frame, mapPad, mapSize, sel?.area.level, found]);
  // A tap on a pin's mark opens its card (PN16); a mark of several pins zooms in by itself (PN12).
  const onOwnPinPress = useCallback((pin: StoredPin) => setSpot({ at: [pin.lon, pin.lat], zoom: view?.zoom ?? 0, pin }), [view?.zoom]);
  const openSelected = useCallback(() => {
    if (!sel) return;
    setSpot(null);
    setOpen(sel.area.key);
  }, [sel]);
  const pressPin = useCallback((id: string) => {
    const pin = split.pins.find((p) => `waiting:${p.key}` === id);
    if (pin?.crowded && zoomHalf < PIN_ROOM.maxZoom) zoomTo(pin.at, pin.key);
    else openSelected();
  }, [split, zoomHalf, zoomTo, openSelected]);
  const reduced = useReducedMotion();
  const say = useCallback((name: string) => {
    setSaid((s) => ({ text: name, n: s.n + 1 }));
    AccessibilityInfo.announceForAccessibility(name);
  }, []);
  // Selecting an area, by the row, a swipe, a key or a tap on its card (EC5, EC13): the map eases to it keeping its zoom
  // (a town is framed whole), a card or the long press's choices never outlive it, a screen reader hears its name.
  const selectKey = useCallback((key: string) => {
    const l = shownRef.current.find((x) => x.area.key === key);
    if (!l) return;
    setSpot(null);
    setOpen(null);
    setSelected(key);
    // SS5: the storefront names leave as this move starts and come back once when it settles.
    setNamesSwitch((n) => n + 1);
    if (l.area.level === 'town') {
      // Its whole border when known, each time it is selected (fix town-fit); the page's frame then leaves it be.
      const { drawn: set, page, build } = pickFrom.current;
      const border = townFrame(set, outlineOf({ name: l.area.name, at: l.area.at }, set)?.id);
      const pick = townPicked(framed.current, { page, build, town: border, key: l.area.key, at: l.area.at, padM: townReachM(l.area) * 0.6 });
      framed.current = pick.framed;
      setFit((f) => ({ bounds: pick.bounds, key: f.key + 1 }));
    } else {
      framed.current = readerTook(framed.current, pickFrom.current.page, pickFrom.current.build);
      mapRef.current?.showPoint(l.area.at, mapPad);
    }
    say(l.area.name);
  }, [mapPad, say]);
  // A look at a point (FL5, FL6; GZ6): the page lists around it, as its own page, framed afresh. A picked place names it.
  const lookAt = useCallback((at: LngLat, named?: NamedLook) => {
    // GZ6: a pick during an in-flight Look here read stops that read first, as its Cancel does.
    look.current = cancelLook(look.current);
    setLooking(false);
    setSpot(null);
    setOpen(null);
    setSelected(null);
    setTownSeen(null);
    framed.current = null;
    setLooked({ at, you: lookYou(posRef.current), named });
    // A pick goes to a place the map may not have areas for: the map moves there itself.
    if (named) frame([at], 3000);
    say(lookWords(named).announcement);
  }, [say, frame]);
  const showHere = useCallback(() => {
    const at = centreOf(cam);
    if (at) lookAt(at);
  }, [cam, lookAt]);
  // Place search (GZ1, GZ2, GZ6): the magnifier opens the sheet; a pick closes it and looks at the place.
  const openSearch = useCallback(() => {
    setSearching({ origin: lookYou(posRef.current) ?? centreOf(cam) });
  }, [cam]);
  const closeSearch = useCallback(() => {
    setSearching(null);
    focusOn(searchRef);
  }, []);
  const pickPlace = useCallback((place: Place) => {
    setSearching(null);
    lookAt(place.at, { name: place.name, region: place.region });
    focusOn(searchRef);
  }, [lookAt]);
  // A swipe on the map steps the row, by what is on screen (EC8, EC9, EC10): left is the next card, right the previous.
  const onSwipe = useCallback(({ dx, dy }: { dx: number; dy: number }) => {
    const key = stepKey(order, selected, rowStep(dx, dy, SNAP.minSwipePx));
    if (key) selectKey(key);
  }, [order, selected, selectKey]);
  // A tap on a card (EC11): the selected one opens (a town's its page, an area's its card), another only selects.
  const onCard = useCallback((key: string) => {
    const l = shownRef.current.find((x) => x.area.key === key);
    if (!l) return;
    if (key !== selected) {
      selectKey(key);
      return;
    }
    if (!town && l.area.level === 'town') {
      setOpen(null);
      enterArea(l.area);
      return;
    }
    setSpot(null);
    setOpen(key);
    framed.current = readerTook(framed.current, pickFrom.current.page, pickFrom.current.build);
    frame([l.area.at], ATLAS_RULES.ringM);
  }, [selected, town, selectKey, enterArea, frame]);
  // OM7 (decision 0121): a tile's Walk there starts the walk within 2 km of a fresh fix, opens the card asking beyond it, and past 10 km
  // saves the place as Navigate's destination; a walk open is routed, as the card's Walk to does (NV10).
  const onTileWalk = useCallback((key: string) => {
    const l = shownRef.current.find((x) => x.area.key === key);
    if (!l) return;
    const t = walkTarget(l.area);
    const far = !l.unplaced && !canWalkTo(l.distanceM);
    const choice = far ? 'later' : walkToChoice(youAt ? metresBetween(youAt, t.at) : null, stale ? null : fixSeen.current || null, Date.now());
    const does = tileWalk(choice, { walkOpen: !!openInfo.walk, selected: true }).does;
    if (does === 'start') {
      setOpen(null);
      startWalk({ at: t.at, label: t.label, kind: 'point' });
    } else if (does === 'later') {
      setOpen(null);
      void walkStart.later({ at: t.at, label: t.label, kind: 'point' });
    } else {
      setAskKey(key);
      setSpot(null);
      if (key !== selected) selectKey(key);
      setOpen(key);
      framed.current = readerTook(framed.current, pickFrom.current.page, pickFrom.current.build);
      frame([l.area.at], ATLAS_RULES.ringM);
    }
  }, [youAt, stale, openInfo.walk, selected, selectKey, frame, walkStart]); // eslint-disable-line react-hooks/exhaustive-deps
  const onTileMaps = useCallback((key: string) => {
    const l = shownRef.current.find((x) => x.area.key === key);
    if (!l) return;
    const t = walkTarget(l.area);
    openMaps({ at: t.at, label: l.area.name, kind: 'area' });
  }, [openMaps]);

  const wide = screen.w >= TWO_PANES;
  // The title names the level shown (fix explore-town-scope): the towns near you, or the town whose page is open.
  const lookOn = looked != null;
  // With no position, the list is around the town it leads with, named as a look names it, never "near you" (the owner's
  // "Around <town>", decision 0275; current-position audit 7).
  const nameless = !lookOn && !town ? exploreNamed(pos, shown[0]?.area.name ?? null) : null;
  const title = town?.name ?? (lookOn ? lookWords(looked?.named).title : nameless ? lookWords(nameless).title : 'Near you');
  const subtitle = lookOn
    ? lookWords(looked?.named).subtitle
    : nameless
      ? lookWords(nameless).subtitle
    : town
      ? (ownTown?.here || (home && home.area.key === town.key) ? 'You’re here' : noPosition ? '' : distanceWords(ownTown?.distanceM ?? 0, false, fmt))
      : words.subtitle;
  const lookEmpty = lookOn && !town ? emptyLook(shown.length, fresh.status, looked?.named) : null;
  const cardLayout: CardLayout = wide
    ? { kind: 'side', width: 400, height: screen.h }
    : { kind: 'sheet', screenH: screen.h };

  // Never after a failed read: that is no claim about the map (the row then holds the town's card, as before).
  const noteText = town && ownTown && !neighborhoods.length && fresh.status !== 'offline' ? townNote(town.name, listing) : null;
  // One way to find you (tend explore 8): the empty card's Find me, else the edge Locate.
  const finding = findYou({ cardEmpty: !noteText && !shown.length && !from, refused, permission: permission ?? { state: 'unknown', changes: 0 } });
  // The card alone says location is blocked: no banner says it again (tend walk-screen audit 10, the owner, Nov 14).
  const error = exploreBanner(walkStart.error ?? locError, finding.blocked);
  // The hint is shown once (explore-carousel audit 10): after a few seconds on screen it is marked seen, used or not. One
  // reading draws it and runs its seconds, so they run only while it is drawn in front (tend tabs T36, audit 29).
  const hintShown = pressHintUp({ seen: pressSeen, spot: !!spot, located: !!from, barOffer, reminder: barReminder, focused, covered, folded, slotTaken: !!error || !!notice || !!earlierLine || looking || creditsOpen });
  useEffect(() => {
    if (!hintShown) return;
    const t = setTimeout(() => {
      setPressSeen(true);
      db.setMeta(PRESS_HINT_KEY, '1').catch(() => {});
    }, HINT_MS);
    return () => clearTimeout(t);
  }, [hintShown]);
  const overlay = error ? (
    <Banner
      // Location refused, by Locate (T17) or by Walk here (tend recording audit 2), is the quiet notice; anything else a fault.
      tone={walkStart.error ? (walkStart.error.tone ?? 'error') : (locError?.tone ?? 'error')}
      onDismiss={() => {
        // A dismissed "location is off" stays dismissed until the next launch (YH4, the owner's "Next launch").
        if (!walkStart.error && locError?.refused) offDismissed.set();
        walkStart.setError(null);
        setLocError(null);
      }}
      action={error.openSettings ? { label: 'Open Settings', onPress: () => Linking.openSettings() } : undefined}
    >
      {error.message}
    </Banner>
  ) : notice ? (
    <Banner tone={notice.tone} onDismiss={() => setNotice(null)}>
      {notice.message}
    </Banner>
  ) : looking ? (
    <View style={styles.scanning} accessibilityLiveRegion="polite">
      <ActivityIndicator color={theme.ink} />
      <Text style={styles.scanningText}>Looking around…</Text>
      <Pressable
        testID="look-cancel"
        accessibilityRole="button"
        accessibilityLabel="Stop looking around"
        onPress={() => {
          look.current = cancelLook(look.current);
          setLooking(false);
        }}
        style={styles.scanCancel}
      >
        <Text style={styles.scanCancelText}>Cancel</Text>
      </Pressable>
    </View>
    // The stand-in's line sits under "Looking around…", whose Cancel it must never take the place of (current-position audit 13).
  ) : earlierLine ? (
    <Banner tone="info" live={false}>
      {earlierLine}
    </Banner>
  ) : hintShown ? (
    // Not while the map's credits are open: they grow up into the hint's row (tend map audit 1; in `slotTaken`).
    <Text style={styles.hint} testID="atlas-press-hint">Hold the map to look anywhere.</Text>
  ) : null;

  // tend explore 1: the scale bar clears the Towns pill, and the overlay clears the scale bar.
  // PN26: on a map too short for the pin card under the title card and the outing button (a 320 by 640 phone), they step aside while it is open.
  const chromeUnderPin = !!spot?.pin && mapSize != null && mapSize.height - 10 - pinH < topInset + 132;
  const slots = exploreSlots({ spot: !!spot, town: !!town, free, spotH: spot?.pin ? pinH : spot?.askName ? SPOT_H + 28 : undefined });
  const mapPane = (
    <View style={styles.map} onLayout={(e) => onMapLayout(e.nativeEvent.layout.width, e.nativeEvent.layout.height)}>
      {/* Only while Explore is in front (NV4): one map is live at a time. */}
      {focused && !plan && !outingOpen && (
        <WalkMap
          trace={NONE}
          walked={NONE}
          fog={NONE}
          ref={mapRef}
          onBearingChange={bearing.set}
          onCreditsOpen={setCreditsOpen}
          captures={NONE}
          walker={exploreDot(pos)}
          walkerMuted={pos.state === 'earlier'}
          marks={spot && !spot.pin ? [spot.at] : NONE}
          ownPins={ownPins}
          onOwnPinPress={onOwnPinPress}
          areaPoints={areaPoints}
          complexes={complexLayer}
          discoveries={areaMarks}
          waitingDots={waitingDots}
          // A "?" opens the selected area's card, where its kinds are named (AT7: the map never names them); one with
          // places under it zooms in first (whole-towns audit 4).
          onDiscoveryPress={pressPin}
          // A neighborhood by its own ground as one line, its ring until the tiles are kept; a town by its tinted border (EC5, HB9).
          ring={sel?.area.level === 'neighborhood' && shouldDrawRing(sel.area.profile?.extent, ground) ? { center: sel.area.at, radiusM: ATLAS_RULES.ringM } : null}
          ground={ground}
          // Town borders are a layer (ML12); a town's own page keeps the border it frames (TB2).
          borders={layers.on.borders || town ? borders : null}
          walkability={wk.draw}
          past={past.view}
          landing={storefrontView}
          storefrontNamesOver
          storefrontNamesReserve={storefrontReserve}
          storefrontNamesClearOf={NAMES_CLEAR_OF}
          onMoveState={onMoveState}
          onLongPress={(at) => {
            if (looking) return;
            if ((view?.zoom ?? 0) < 10) {
              setToast('Zoom in to look closer');
              return;
            }
            // PN28: a long press on a kept pin opens that pin's card, with no Pin this spot, so a second pin is never kept on it.
            const onPin = pressOnPin(at, ownPins, view?.zoom ?? 0, at[1]);
            if (onPin) {
              setSpot({ at: [onPin.lon, onPin.lat], zoom: view?.zoom ?? 0, pin: onPin });
              return;
            }
            // PN25: a press on a "?" or a place's dot offers no Pin this spot; the card keeps its other actions.
            const onMark = pressOnMark(at, markHeads(areaMarks, waitingDots), view?.zoom ?? 0, at[1]);
            setSpot({ at, zoom: view?.zoom ?? 0, onMark });
            if (!pressSeen) {
              setPressSeen(true);
              db.setMeta(PRESS_HINT_KEY, '1').catch(() => {});
            }
          }}
          onPress={(at) => {
            // One thing a tap (whole-towns audit 9): close the Layers panel, else the long press's choices, else zoom
            // to a dot; the selection stays: something is always selected (EC1).
            const dot = dotAt(at, camZoom, split.dots);
            const does = tapDoes({ panelOpen: layers.open, spot: !!spot, dot: !!dot });
            // CX9: a tap inside a complex's outline eases the map to it (only when nothing else a tap does is pending).
            const hit = does === 'zoom' || does === 'close-panel' || does === 'clear-spot' ? null : complexesShown.find((c) => inPolygons(at, c.polygons));
            if (hit) return setFit((f) => ({ bounds: boundsOf(hit.polygons.flat(2), 20), key: f.key + 1 }));
            if (does === 'close-panel') layers.closePanel();
            else if (does === 'clear-spot') setSpot(null);
            else if (does === 'zoom' && dot) zoomTo(dot.at, dot.key);
          }}
          onSwipe={onSwipe}
          freePan={free}
          onViewChange={setView}
          fitBounds={fit.bounds}
          fitKey={fit.key}
          storefrontNamesSwitch={namesSwitch}
          onFitSettled={onFitSettled}
          fitPadding={mapPad}
          initialCenter={savedCamera?.center ?? from ?? WORLD.center}
          initialZoom={savedCamera?.zoom ?? (from ? 13 : WORLD.zoom)}
          onCameraChange={(c) => {
            onCameraChange(c);
            setCam(c);
          }}
          scaleInset={{ bottom: slots.scaleBottom, left: SCALE_LEFT }}
          // No scale bar over a blank world while no fix places the map (T17).
          hideScaleOnBlank
          placeNamesCredit
        />
      )}
      {/* WT11: the selected area's "?" and dots, said once: the area and the kinds, never how many. */}
      {focused && !plan && !outingOpen && placesOn && !!waitingSaid && (
        // Audit 5: the one way to the selected area's card for a keyboard or a screen reader, now that the "?" are hidden.
        <Pressable accessibilityRole="button" accessibilityLabel={`${waitingSaid}. Opens its card`} onPress={openSelected} style={styles.srOnly} testID="atlas-waiting-said">
          <Text>{waitingSaid}</Text>
        </Pressable>
      )}
      {/* The page's title floats over the map, lifted by a shadow; near you, it is the way into your own town.
          On a town's page it has no back arrow: the pill low on the screen is the one way back (decision 0077). */}
      {chromeUnderPin ? null : <View style={[styles.titleWrap, { top: topInset + 8, left: 12 }]} pointerEvents="box-none">
        <View style={styles.titleRowWrap} pointerEvents="box-none">
        <View style={styles.titleCard} testID="atlas-title-card">
          <View accessibilityRole="header" style={styles.titleText} testID="atlas-title">
            <View style={styles.titleRow}>
              <Text testID="explore-area" style={styles.title} numberOfLines={lookOn && !town ? 2 : 1}>{title}</Text>
            </View>
            {subtitle ? <Text testID="explore-subtitle" style={styles.subtitle} numberOfLines={1}>{subtitle}</Text> : null}
          </View>
        </View>
        {/* Place search (GZ1): the magnifier beside the title, on every page of Explore but the walk planner's (GZ17). */}
        {focused && searchAvailable({ plan: !!plan || outingOpen }) ? <SearchButton ref={searchRef} onPress={openSearch} /> : null}
        </View>
        {!town && !lookOn ? (
          <Pressable testID="outing-entry" accessibilityRole="button" accessibilityLabel={ENTRY_LABEL} onPress={() => setOutingOpen(true)} style={({ pressed }) => [styles.entry, pressed && { opacity: 0.7 }]}>
            <Icon name="compass-outline" size={18} color={theme.ink} />
            <Text style={styles.entryText} numberOfLines={1}>{ENTRY_LABEL}</Text>
          </Pressable>
        ) : null}
      </View>}
      {focused && searching && searchAvailable({ plan: !!plan || outingOpen }) ? <SearchSheet top={topInset + 8} origin={searching.origin} onPick={pickPlace} onClose={closeSearch} /> : null}
      {/* PN20: a removed pin waits in the Undo pill like any delete (decision 0113). In front only while Explore is, so it shows then; below the title card and the outing button, where nothing else of Explore's stands. */}
      {focused ? <UndoToast front style={{ top: topInset + 132 }} /> : null}
      {/* The long press's choices sit over the map where it was pressed, never inside the scrolled list (round 3). */}
      {spot?.pin ? (
        <View style={[styles.spot, styles.spotPin]} testID="atlas-pin">
          <PinActions
            key={spot.pin.id}
            pin={spot.pin}
            host="explore"
            onClose={() => setSpot(null)}
            onMaps={() => openMaps(pinHandoff(spot.pin!))}
            onRemove={() => {
              myPins.remove(spot.pin!.id);
              setSpot(null);
            }}
            onRename={async (raw) => {
              const r = await myPins.rename(spot.pin!.id, raw);
              if (!r.ok) return r.words;
              setSpot({ ...spot, pin: { ...spot.pin!, name: pinName(raw) } });
              return null;
            }}
            onGo={() => {
              const pin = spot.pin!;
              const to: Waypoint = { at: [pin.lon, pin.lat], label: pinDestLabel(pin), kind: 'point' };
              const go = pinGo('explore', { distanceM: youAt ? metresBetween(youAt, to.at) : null, fixT: stale ? null : fixSeen.current || null, now: Date.now(), walkOpen: !!openInfo.walk });
              if (go === 'route' || go === 'start') {
                setSpot(null);
                startWalk(to);
              // As Walk here does: a far point, or none of your fixes fresh, asks first (FL12).
              } else setSpot({ at: to.at, zoom: spot.zoom, ask: go === 'far' ? 'later' : 'ask', askName: to.label });
            }}
          />
        </View>
      ) : null}
      {spot && !spot.pin ? (
        <View style={styles.spot} testID="atlas-spot">
         {spot.askName ? <Text testID="spot-ask-name" numberOfLines={1} style={styles.spotAskName}>{spot.askName}</Text> : null}
         <View style={styles.spotRow}>
          {spot.askName ? null : (
          <Button
            testID="look-here"
            label={LOOK_LABEL}
            disabled={looking}
            style={styles.spotLook}
            onPress={() => {
              const at = spot.at;
              setSpot(null);
              lookHere(at);
            }}
          />
          )}
          {spot.ask ? (
            <>
              {spot.ask === 'ask' && (
                <Button
                  testID="spot-walk-now"
                  label={START_NOW_LABEL}
                  disabled={looking}
                  busy={walkStart.starting}
                  busyLabel="Starting…"
                  style={styles.spotBtn}
                  onPress={() => {
                    const at = spot.at;
                    setSpot(null);
                    startWalk({ at, label: spot.askName ?? 'Your spot', kind: 'point' });
                  }}
                />
              )}
              <Button
                testID="spot-walk-later"
                variant="secondary"
                label="When I get there"
                style={styles.spotBtn}
                onPress={() => {
                  const at = spot.at;
                  setSpot(null);
                  void walkStart.later({ at, label: spot.askName ?? 'Your spot', kind: 'point' });
                }}
              />
            </>
          ) : spot.zoom >= 12 && (
            <Button
              testID="walk-here"
              variant="secondary"
              label="Walk here"
              disabled={looking}
              busy={walkStart.starting}
              busyLabel="Starting…"
              style={styles.spotWalk}
              onPress={() => {
                const at = spot.at;
                // A far point, or none of your fixes fresh, asks first; a walk open routes as before (FL12).
                const choice = walkToChoice(youAt ? metresBetween(youAt, at) : null, stale ? null : fixSeen.current || null, Date.now());
                if (openInfo.walk || choice === 'start') {
                  setSpot(null);
                  startWalk({ at, label: 'Your spot', kind: 'point' });
                // A pressed spot past what can be walked has no name to head toward: When I get there alone, as before.
                } else setSpot({ ...spot, ask: choice === 'far' ? 'later' : choice });
              }}
            />
          )}
          <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={() => setSpot(null)} style={styles.spotClose}>
            <Icon name="close" size={22} color={theme.ink} />
          </Pressable>
         </View>
          {/* OM4, OM5: where Walk here is offered, Open in Maps under the row, an outlined button; not while the far question is open.
              PN1, PN2: Pin this spot beside it, a secondary button, where Walk here is offered and not on a "?" or a place's dot (PN25). */}
          {spotCanOpenInMaps({ zoom: spot.zoom, asking: !!spot.ask }) || spotPinned ? (
            <View style={styles.spotSecond}>
              {spotCanOpenInMaps({ zoom: spot.zoom, asking: !!spot.ask }) ? (
                <OpenInMapsButton testID="spot-maps" variant="button" target={{ at: spot.at, label: 'Your spot', kind: 'spot' }} onOpen={openMaps} style={styles.spotHalfTight} />
              ) : null}
              {spotPinned ? (
                <PinThisSpotButton
                  testID="spot-pin"
                  label={pinSpot.wordsFor(spot.at) ? RETRY_LABEL : PIN_THIS_SPOT}
                  busy={pinSpot.saving}
                  style={styles.spotHalfTight}
                  onPress={() => {
                    const at = spot.at;
                    void pinSpot.run(at, (said) => {
                      setSpot(null);
                      setSaid((v) => ({ text: said, n: v.n + 1 }));
                    });
                  }}
                />
              ) : null}
            </View>
          ) : null}
          {spot && pinSpot.wordsFor(spot.at) ? <Text testID="spot-pin-failed" accessibilityRole="alert" style={styles.spotFailed}>{pinSpot.wordsFor(spot.at)}</Text> : null}
        </View>
      ) : spot ? null : finding.edgeLocate ? (
        <LocateButton ref={locateRef} busy={locating} onPress={locate} bottom={8} />
      ) : null}
      {/* The compass (CP2): above Locate, only while the map is turned and on screen. */}
      {focused && !spot && <LayersControl map="explore" layers={layers} notes={layerNotes({ walkability: wk.status, storefrontsReading: storefronts.reading, storefrontsFailed: storefronts.failed, past: past.status })} top={insets.top + 8} right={12} paneWidth={screen.w} clearBottom={insets.bottom + 100} />}
      {focused && !spot && <CompassButton bearing={bearing} onPress={() => mapRef.current?.resetNorth()} bottom={8 + 44 + 12} focusAfter={finding.edgeLocate ? locateRef : moveMapRef} />}
      {/* Free look (FL2, FL5): Move map above the compass's slot; while it is on, the middle is marked and Show areas here loads it. */}
      {focused && !plan && !outingOpen && !spot && <MoveMapToggle ref={moveMapRef} on={free} onPress={() => setFree((f) => !f)} bottom={8 + 44 + 12 + 44 + 12} />}
      {focused && !plan && !outingOpen && free && <CentreMark />}
      {focused && !plan && !outingOpen && free && <ShowAreasPill onPress={showHere} bottom={slots.showBottom ?? 12} />}
      {toast ? <View style={styles.toast} accessibilityLiveRegion="polite"><Text style={styles.toastText}>{toast}</Text></View> : null}
      {/* DN12 on web: react-native-web's announceForAccessibility does nothing, so a hidden live region says it.
          Phones announce through the call alone (a live region too would say it twice on Android). */}
      {Platform.OS === 'web' ? <Text testID="atlas-snap-said" accessibilityLiveRegion="polite" style={styles.said}>{said.n % 2 ? `${said.text}\u200B` : said.text}</Text> : null}
      {/* One of an error, a notice, "Looking around…", a town's note or the hint at a time, over the map above the row, clear of
          the back pill and the map's buttons (EC12, EC14). */}
      {overlay ? <View style={[styles.overlay, { bottom: slots.overlayBottom }]} pointerEvents="box-none">{overlay}</View> : null}
      {/* On a town's page, the way back also sits low, where a thumb reaches (round 3), over the map above the row. */}
      {town ? (
        <Pressable testID="atlas-back-pill" accessibilityRole="button" accessibilityLabel="Back to the towns" onPress={leave} style={[styles.backPill, spot ? { bottom: 10 + (spot.pin ? pinH : (spot.askName ? 28 : 0) + SPOT_H + (spotCanOpenInMaps({ zoom: spot.zoom, asking: !!spot.ask }) || spotPinned ? SPOT_GO_H : 0)) + 8 } : null]}>
          <Icon name="chevron-back" size={18} color={theme.ink} />
          <Text style={styles.backPillText} numberOfLines={1}>Towns</Text>
        </Pressable>
      ) : null}
    </View>
  );


  return (
    <View style={styles.screen} onLayout={(e) => setScreen({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
      {mapPane}
      {/* The row of areas under the map (EC2, EC3): one card at a time is selected; with no area to show, one status card. */}
      <View style={styles.rowPane} testID="atlas-row">
        {noteText ? (
          // A town with no neighborhoods: its own card alone would repeat the page, so the note takes the row's place.
          <View style={styles.empty} testID="atlas-town-note" accessibilityLiveRegion="polite">
            {listing ? <ActivityIndicator color={theme.muted} /> : null}
            <Text style={styles.emptyText}>{noteText}</Text>
          </View>
        ) : shown.length ? (
          <AtlasCarousel
            items={shown}
            selected={selected}
            width={screen.w}
            reduced={reduced}
            label={town ? `Areas in ${town.name}` : lookOn ? lookRowLabel(shown[0]?.area.level === 'town', looked?.named) : nameless ? lookRowLabel(shown[0]?.area.level === 'town', nameless) : words.label}
            onSettle={selectKey}
            renderCard={(l, isSel) => (
              <AtlasTile
                listed={l}
                fam={famOf.get(l.area.key) ?? NEW_FAM}
                selected={isSel}
                drill={!town && l.area.level === 'town'}
                wide={!!town && l.area.key === town.key}
                fromYou={lookOn}
                onPress={onCard}
                walk={{ ...tileWalk(!l.unplaced && !canWalkTo(l.distanceM) ? 'later' : 'start', { walkOpen: false, selected: isSel }), starting: walkStart.starting }}
                onWalk={onTileWalk}
                onMaps={onTileMaps}
              />
            )}
          />
        ) : !from && finding.blocked ? (
          // tend explore audit 9: blocked, the card says where to turn location on, muted, with no crosshair and no button.
          <View style={styles.empty} testID="atlas-empty">
            <Text style={styles.emptyText}>{BLOCKED_LINE[Platform.OS === 'web' ? 'web' : 'native']}</Text>
          </View>
        ) : !from ? (
          <View style={styles.empty} testID="atlas-empty">
            <Icon name="locate-outline" size={22} color={theme.muted} />
            <Text style={styles.emptyText}>Find where you are to see the areas around you.</Text>
            {finding.findMe ? <Button testID="atlas-locate" label="Find me" variant="secondary" onPress={locate} busy={locating} busyLabel="Finding you…" /> : null}
          </View>
        ) : (
          <View style={styles.empty} testID="atlas-empty">
            {listing ? <ActivityIndicator color={theme.muted} /> : null}
            <Text style={styles.emptyText}>
              {lookEmpty ? lookEmpty
                : listing ? (lookOn ? 'Reading the map around the middle of the map…' : 'Reading the map around you…')
                : fresh.status === 'offline' ? 'Couldn’t read the map. It will try again in a moment.'
                  : town ? 'No neighborhoods are named on the map here.' : 'No towns are named on the map here.'}
            </Text>
          </View>
        )}
      </View>

      {card && (
        <AtlasCard
          key={card.area.key}
          area={card.area}
          parent={card.area.level === 'neighborhood' ? town?.name ?? home?.area.name ?? null : null}
          distanceM={card.distanceM}
          here={card.here}
          fam={famOf.get(card.area.key) ?? NEW_FAM}
          walked={fresh.walked}
          waiting={ringOf.get(card.area.key)?.waiting ?? NONE}
          finds={ringOf.get(card.area.key)?.finds ?? NONE}
          you={youAt}
          unplaced={card.unplaced}
          fromYou={lookOn}
          nextDoor={nextDoor(card.area, shown.map((l) => l.area), fresh.build)}
          walkTo={!card.here ? walkTarget(card.area) : null}
          // DW14: too far to walk (N5) offers When I get there alone.
          farOff={!card.unplaced && !canWalkTo(card.distanceM)}
          storefronts={storefrontsOf(card.area, youAt).map((b) => ({ ...b, walkable: !!youAt && !!b.at && canWalkTo(metresBetween(youAt, b.at)) }))}
          // CX4: the complexes of the selected area, nearest its point first, "See more" for the rest.
          complexSection={(expanded) => {
            if (!sel || sel.area.key !== card.area.key) return null;
            const s = complexSection(areaComplexes, { from: card.area.at, partial: complexPartial, hidden: hiddenKinds, expanded });
            return s && { ...s, rows: s.rows.map((r) => ({ ...r, walkable: !!youAt && canWalkTo(metresBetween(youAt, r.at)) })) };
          }}
          // DW1, DW2, DW5 (decision 0121): near with a fresh fix starts at once; far, or with no fresh fix, asks.
          // With a walk open, Walk to routes that walk, as before (NV10).
          askFirst={(to) => !openInfo.walk && walkToChoice(youAt ? metresBetween(youAt, to) : null, stale ? null : fixSeen.current || null, Date.now()) !== 'start'}
          onLater={(at, label) => {
            setOpen(null);
            void walkStart.later({ at, label, kind: 'point' });
          }}
          // DO7: a place past what can be walked, begun now: the place rides with the session as a one-town journey, offered
          // first so the session that starts takes it up, and taken back if nothing started.
          // drive-in-the-outing audit 1: with a session open nothing is offered that would replace the journey it carries.
          onStartFar={openInfo.walk ? undefined : (at, label) => {
            setOpen(null);
            void journeyPlans.offer(placePlan(label, at)).catch(() => {})
              .then(() => walkStart.start(null, { onError: sayQuiet }))
              .then((started) => (started === null ? journeyPlans.withdraw().catch(() => {}) : undefined));
          }}
          starting={walkStart.starting}
          onWalkAt={(at, label) => {
            setOpen(null);
            startWalk({ at, label, kind: 'point' });
          }}
          onPlan={(k) => setPlan(k)}
          covered={plan != null}
          onMaps={openMaps}
          askOnOpen={askKey === card.area.key}
          onAsked={() => setAskKey(null)}
          onWalk={() => {
            const t = walkTarget(card.area);
            setOpen(null);
            startWalk({ at: t.at, label: t.label, kind: 'point' });
          }}
          onPick={pick}
          onClose={() => setOpen(null)}
          layout={cardLayout}
        />
      )}
      {outingOpen && (
        // The page reads its own fix as it opens (OJ10, QC30; fix outing-current-position, decision 0273): none is handed over.
        <OutingPage
          starting={walkStart.starting}
          onClose={() => setOutingOpen(false)}
          onStart={(dest, plan) => {
            setOutingOpen(false);
            setOpen(null);
            // OJ48: the plan is offered first, so the session that starts now takes it up.
            void (plan ? journeyPlans.offer(plan).catch(() => {}) : Promise.resolve())
              .then(() => walkStart.start(dest, { onError: sayQuiet }))
              // A Start that did not happen takes its plan back, so no later session finds it (audit 44).
              .then((started) => (started === null && plan ? journeyPlans.withdraw().catch(() => {}) : undefined));
          }}
          onLater={(dest) => {
            setOutingOpen(false);
            setOpen(null);
            void walkStart.later(dest);
          }}
        />
      )}
      {card && plan && (
        <PlannerDrawer
          kind={plan}
          area={card.area}
          starting={walkStart.starting}
          onClose={() => setPlan(null)}
          onStart={(dest) => {
            setPlan(null);
            setOpen(null);
            startWalk(dest);
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  // Read by a screen reader, never seen (WT11).
  srOnly: { position: 'absolute', width: 1, height: 1, overflow: 'hidden', opacity: 0, left: 0, top: 0 },
  screen: { flex: 1, backgroundColor: theme.bg },
  said: { position: 'absolute', width: 1, height: 1, overflow: 'hidden', opacity: 0 },
  // The map takes what the row leaves. Overflow visible, above the row: the Layers panel opens over the cards like a popover (ML4).
  map: { flex: 1, minHeight: 0, borderBottomWidth: 1, borderColor: theme.line, overflow: 'visible', zIndex: 5 },
  // The row under the map sizes to its cards: never `flex: 1` (react-native-web would stretch it).
  rowPane: { flexGrow: 0, flexShrink: 0, paddingBottom: 8, paddingTop: 4 },
  overlay: { position: 'absolute', left: 12, right: 64, alignItems: 'flex-start', gap: 8 },
  // Clear of the Layers button's column (free-look ui 1): the looked page's longer title never runs under it.
  titleWrap: { position: 'absolute', right: 64, alignItems: 'flex-start', gap: 8 },
  entry: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44, paddingHorizontal: 14, borderRadius: 22, backgroundColor: theme.surface, shadowColor: '#000', shadowOpacity: 0.18, shadowRadius: 10, shadowOffset: { width: 0, height: 3 }, elevation: 5 },
  entryText: { fontSize: 14, fontWeight: '700', color: theme.ink },
  titleRowWrap: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, maxWidth: '100%' },
  titleCard: {
    flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: theme.surface, borderRadius: 14, paddingVertical: 8, paddingLeft: 14, paddingRight: 14,
    maxWidth: 616, flexShrink: 1, minWidth: 0, shadowColor: '#000', shadowOpacity: 0.18, shadowRadius: 10, shadowOffset: { width: 0, height: 3 }, elevation: 5,
  },
  titleText: { flexShrink: 1, minWidth: 0, minHeight: 44, justifyContent: 'center' },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  title: { fontSize: 22, fontWeight: '800', color: theme.ink, flexShrink: 1 },
  subtitle: { fontSize: 13, color: theme.muted, marginTop: 1 },
  hint: { fontSize: 13, color: theme.muted, paddingHorizontal: 12, paddingVertical: 6, backgroundColor: theme.surface, borderRadius: 14, overflow: 'hidden' },
  empty: { marginHorizontal: 12, backgroundColor: theme.surface, borderRadius: 16, borderWidth: 1, borderColor: theme.line, padding: 16, gap: 10, alignItems: 'center' },
  emptyText: { fontSize: 15, color: theme.muted, textAlign: 'center' },
  spot: {
    position: 'absolute', left: 12, right: 12, bottom: 10, maxWidth: 420, alignSelf: 'center', alignItems: 'stretch',
    backgroundColor: theme.surface, borderRadius: theme.radius, padding: 8,
    shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 10, shadowOffset: { width: 0, height: 2 }, elevation: 6,
  },
  // A pin's card carries its own ground and padding (PinActions).
  spotPin: { padding: 0 },
  spotAskName: { fontSize: 16, fontWeight: '700', color: theme.ink, marginBottom: 8, marginLeft: 4 },
  spotRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  spotBtn: { flex: 1 },
  // The first row at 320 px (PN26): "What's here?" is the longer word, so it takes a little more of the row, with tighter sides, and neither wraps.
  spotLook: { flex: 1.3, paddingHorizontal: 8 },
  spotWalk: { flex: 1, paddingHorizontal: 8 },
  spotMaps: { alignSelf: 'stretch', marginTop: 8 },
  // Open in Maps and Pin this spot side by side under the row, so the card keeps one row of height for both (PN26).
  spotSecond: { flexDirection: 'row', gap: 8, marginTop: 8 },
  spotHalf: { flex: 1 },
  // Open in Maps beside Pin this spot: tighter sides so its words stay on one line on a 320 px phone (PN26).
  spotHalfTight: { flex: 1, paddingHorizontal: 8 },
  spotFailed: { fontSize: 13, color: theme.ink, marginTop: 4, textAlign: 'center' },
  spotClose: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  toast: { position: 'absolute', alignSelf: 'center', bottom: 16, backgroundColor: theme.ink, borderRadius: 999, paddingVertical: 8, paddingHorizontal: 14 },
  toastText: { color: '#ffffff', fontSize: 14, fontWeight: '600' },
  scanning: { flexDirection: 'row', alignItems: 'center', gap: 10, alignSelf: 'center', backgroundColor: theme.surface, borderRadius: 999, paddingVertical: 6, paddingLeft: 14, paddingRight: 6 },
  scanningText: { fontSize: 15, fontWeight: '600', color: theme.ink },
  scanCancel: { minHeight: 44, paddingHorizontal: 12, justifyContent: 'center' },
  scanCancelText: { fontSize: 15, fontWeight: '600', color: theme.ink },
  backPill: {
    position: 'absolute', left: 12, bottom: 12, flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 44, maxWidth: 240,
    paddingLeft: 10, paddingRight: 16, borderRadius: 999, backgroundColor: theme.surface,
    shadowColor: '#000', shadowOpacity: 0.18, shadowRadius: 8, shadowOffset: { width: 0, height: 2 }, elevation: 5,
  },
  backPillText: { fontSize: 15, fontWeight: '600', color: theme.ink, flexShrink: 1 },
});
