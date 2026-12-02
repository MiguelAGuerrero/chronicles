import { useCallback, useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { BackHandler, Linking, Platform, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { matches } from '../../lib/outing/candidates';
import { chipWord } from '../../lib/outing/chips';
import { distanceM } from '../../lib/geo';
import type { Waypoint } from '../../lib/nav/types';
import type { JourneyPlan } from '../../lib/outing/journeyPlan';
import { ANOTHER_LABEL, BACK_LABEL, CHANGE_LABEL, CHIPS_LINE, DISMISS_LABEL, FOLLOW_LABEL, FURTHER_LABEL, HERE_LABEL, LEAVE_OUT_LABEL, NEW_TOWN_LINE, MAPS_FAILED_LINE, NOWHERE_LABEL, RETRY_LABEL, STRAIGHT_LINE, TOWNS_FAILED_LINE, PEEK_LABEL, READ_FAILED_LINE, REACH_LINE, SEE_LABEL, TOWNS_LINE, UNDO_LABEL, UNFOUND_LINE, UNPEEK_LABEL, WHERE_LABEL, awayLine, cardSummary, chapterLine, lookedLine, startNote, nextMoveLine, nothingLine, reachLabel, townLine, TOWNS_ENTRY_LABEL } from '../../lib/outing/journeyWords';
import { outingFrame, outingFrameBounds, outingHeld } from '../../lib/outing/map';
import { useJourney } from '../../lib/outing/useJourney';
import { OPEN_SETTINGS_LABEL, positionAction, positionAt, positionLine, RETRY_LABEL as FIND_AGAIN_LABEL } from '../../lib/locate/pagePosition';
import { startReads } from '../../lib/outing/choice';
import { usePagePosition } from '../../lib/locate/usePagePosition';
import { CHAINS_LABEL, CLOSE_LABEL, HOURS_LINE, NO_PICK_LINE, READING_LINE, SLOT_HINT, START_LABEL, SWAP_LABEL, TITLE, cardLine, reasonLine, slotLine } from '../../lib/outing/words';
import { hideTabs, modalsUp } from '../../lib/tabsHidden';
import type { LngLat } from '../../lib/types';
import { SearchSheet } from '../atlas/PlaceSearch';
import { Icon } from '../icons';
import { OpenInMapsButton, useOpenInMaps } from '../OpenInMapsButton';
import { byRoadLine, LIMITS_LINE, MAPS_ROAD_LINE, roadLine } from '../../lib/roads/words';
import { WalkMap } from '../map/WalkMap';
import { PlannerCapture } from '../planner/PlannerCapture';
import { Button, theme } from '../ui';
import { TownsOnTheWay } from './TownsOnTheWay';

const NONE: never[] = [];
const GAP = 10;
/** JP55: the Towns view's sheet is this share of the screen, whatever is open in it, so the map is not framed again for a row. */
const TOWNS_SHEET = 0.6;
/** JP47: from this width the "Towns on the way" row is pinned under the journey card; narrower, it is in the scroll under the chips. */
const PIN_ENTRY_W = 360;

/**
 * Plan an outing (OJ1-OJ46, decisions 0209-0199): the map is the page, and one machine plans every outing. It opens proposing around
 * where you stand, within a reach you can widen to the towns about; a field over the map says where to instead (Explore's own search),
 * and the towns toward it are looked at. The sheet holds the chips and the journeys in a row that scrolls sideways, a mixed one ahead
 * when the chips span leanings; opening one shows it town by town, its stops by kind and never named until a tap, Swap on each,
 * "Another like this", Open in Maps for a town, and Start for the first. The sheet folds away to show the map. While a session
 * records, the capture stack is on it.
 */
export function OutingPage(props: {
  starting: boolean;
  onClose: () => void;
  /** Start: the way on foot when the first chapter is around you (else none), and the plan the session carries, if any. */
  onStart: (dest: Waypoint | null, plan: JourneyPlan | null) => Promise<string | null>;
}) {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  // OJ10, QC30 (fix outing-current-position, decision 0273): the page's own fix, read as it opens; never Explore's.
  // Read again when the app comes back to the front, on Try again, and at Start when it has aged or a walk records (audits 1-3).
  const page = usePagePosition();
  const pos = page.pos;
  const you: LngLat | null = positionAt(pos);
  const platform = Platform.OS === 'web' ? 'web' : 'native';
  const posLine = positionLine(pos, platform);
  const posAction = positionAction(pos, platform);
  // JP46, JP55: the Towns view's sheet is one height, so the map is framed in what is left above it; the dots are kept apart for that frame.
  const townsSheetH = Math.round(height * TOWNS_SHEET);
  const j = useJourney(you, Math.max(120, width - 2 * 24), Math.max(120, height - (insets.top + 64) - townsSheetH - 64));
  const [searching, setSearching] = useState(false);
  const [peek, setPeek] = useState(false);
  // The sheet's height as drawn, so the map's scale bar, its credits and the journey's frame sit above it (QL5, QL8;
  // tend map 24): folded, on the journeys and on a card it is a different height.
  const [sheetH, setSheetH] = useState(0);
  // Measured on its layout and twice a second besides (tend map audit 51): on the web a sheet that grew as its chips came in
  // was now and then never reported by onLayout, which left the scale bar and the (i) under it until the next change.
  const sheetRef = useRef<ComponentRef<typeof View>>(null);
  const sheetSize = useCallback((h: number) => {
    if (h > 0) setSheetH((was) => (Math.round(h) === was ? was : Math.round(h)));
  }, []);
  useEffect(() => {
    const t = setInterval(() => sheetRef.current?.measure?.((_x: number, _y: number, _w: number, h: number) => sheetSize(h)), 500);
    return () => clearInterval(t);
  }, [sheetSize]);
  const [busy, setBusy] = useState(false);
  // What a Start that did not happen says, in the recorder's own words (outing-far-start audit 1).
  const [startSaid, setStartSaid] = useState<string | null>(null);
  const starting = useRef(false);
  const row = useRef<ComponentRef<typeof ScrollView>>(null);
  const [mapsFailed, setMapsFailed] = useState(false);
  const openMaps = useOpenInMaps(() => setMapsFailed(true));
  useEffect(() => hideTabs(), []);
  const onBack = useRef<() => boolean>(() => false);
  useEffect(() => {
    onBack.current = () => {
      if (searching) setSearching(false);
      else if (j.townsOpen) j.closeTowns();
      else if (j.opened) j.setOpened(false);
      else props.onClose();
      return true;
    };
  });
  useEffect(() => {
    const back = BackHandler.addEventListener('hardwareBackPress', () => onBack.current());
    // Not with a Modal over the page (the editor, the note's page): Escape is that Modal's (fix planner-edit).
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && modalsUp.get() === 0 && onBack.current();
    if (Platform.OS === 'web' && typeof window !== 'undefined') window.addEventListener('keydown', onKey);
    return () => {
      back.remove();
      if (Platform.OS === 'web' && typeof window !== 'undefined') window.removeEventListener('keydown', onKey);
    };
  }, []);
  // What the map frames: the journey's fit, or with no journey and no destination, where you stand (tend map audit 52).
  const youKey = you ? you.map((v) => v.toFixed(4)).join(',') : '';
  const content = `${j.map.pins.length}|${(j.journey?.footM ?? 0) | 0}|${j.map.pins[0]?.join(',') ?? ''}|${j.dest?.at.join(',') ?? ''}|${j.journey?.leaning ?? ''}|${j.map.fit ? '' : youKey}|${j.townsKey}`;
  const frameBounds = useMemo(() => outingFrameBounds({ fit: j.map.fit, you }), [j.map.fit, you]);
  // A map the person moved by hand keeps their move: a change of the sheet's height frames again only while the map is
  // still where its last fit left it (tend map audit 49). `hand` is the content and the frame they moved it over.
  const [hand, setHand] = useState<{ content: string; sheetH: number; width: number } | null>(null);
  const held = outingHeld(hand, content, { sheetH, width });
  // The frame clears the scale row, which stays 12 px above the sheet (tend map audit 50).
  const frame = outingFrame({ sheetH: held.sheetH, insetTop: insets.top });
  const scaleInset = outingFrame({ sheetH, insetTop: insets.top }).scaleInset;
  const fitN = useMemo(() => {
    let h = 7;
    for (const ch of `${content}|${held.sheetH}|${held.width}`) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    return h;
  }, [content, held.sheetH, held.width]);
  // A pan is the person's (`onUserMove`); so is a change of zoom while no fit is in flight. A resize keeps the zoom and
  // moves the camera too, so the camera's place alone says nothing.
  const now = useRef({ content, held, fitN });
  useEffect(() => {
    now.current = { content, held, fitN };
  });
  const flying = useRef(true);
  useEffect(() => {
    flying.current = true;
  }, [fitN]);
  const byHand = useCallback(() => {
    const n = now.current;
    setHand((h) => (h && h.content === n.content ? h : { content: n.content, sheetH: n.held.sheetH, width: n.held.width }));
  }, []);
  const fitSettled = useCallback((k: number) => {
    if (k === now.current.fitN) flying.current = false;
  }, []);
  const zoomWas = useRef<number | null>(null);
  const cameraMoved = useCallback(
    (cam: { zoom: number }) => {
      const was = zoomWas.current;
      zoomWas.current = cam.zoom;
      if (!flying.current && was != null && Math.abs(cam.zoom - was) > 0.01) byHand();
    },
    [byHand],
  );
  // What each stop is called before it is named: its chip's word, and how far it is from the point before it (QC17, OJ25); the stops
  // run on through the chapters, so a slot has one place in the whole journey.
  const chapters = useMemo(() => {
    if (!j.journey) return [];
    const wants = j.journey.wants;
    // Each stop's place among all the journey's stops: the stops of the chapters before it, then its own.
    const before = j.journey.chapters.map((_, ci) => j.journey!.chapters.slice(0, ci).reduce((sum, c) => sum + c.outing.stops.length, 0));
    return j.journey.chapters.map((c, ci) => {
      const o = c.outing;
      const labels: string[] = [];
      const slots = o.stops.map((s, i) => {
        const want = wants.find((w) => matches(w.match, s)) ?? wants[0];
        if (want && !labels.includes(chipWord(want))) labels.push(chipWord(want));
        const m = o.stops.length < 2 ? 0 : distanceM(i === 0 ? o.path[0] : o.stops[i - 1].at, s.at);
        return { n: before[ci] + i, i, id: s.id, name: s.unfound ? null : s.name, word: want?.slotWord ?? 'a place', line: o.stops.length < 2 ? cap(want?.slotWord ?? 'a place') : slotLine(want?.slotWord ?? 'a place', m), m };
      });
      return { ci, area: c.area, labels, slots, stops: o.stops.length, lengthM: o.lengthM, loop: o.loop };
    });
  }, [j.journey]);
  // ui 2: the next card shows by about 50 px, and dots under the row say how many there are.
  const cardW = Math.min(width - 82 - (j.walkId ? 76 : 0), 340);
  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const i = Math.max(0, Math.min(j.journeys.length - 1, Math.round(e.nativeEvent.contentOffset.x / (cardW + GAP))));
    if (i !== j.cur) j.setCur(i);
  };
  const show = (i: number) => {
    j.setCur(i);
    row.current?.scrollTo({ x: i * (cardW + GAP), animated: true });
  };
  function go() {
    if (starting.current) return;
    starting.current = true;
    setBusy(true);
    setStartSaid(null);
    // No try/finally here (the compiler cannot take one): what is asked is read first, then the guard is let go, then it is handed on.
    void (async () => {
      // Start routes from the page's own fix, read once more when it has aged or a walk records (decision 0273; audit 1). With the
      // page's position `none` it reads no more: Start begins at once and the session records from its first fix (OF3). A read that
      // comes back with none begins a named journey in the same way and starts an outing around here nowhere: the page says why.
      const at = startReads(pos.state) ? await page.startAt(!!j.walkId) : null;
      const s = j.start(at);
      // The page stays until the start is known to have happened (audit 1): Explore closes it then; a start that did not happen (the
      // recorder refuses) answers with the recorder's own words, said in place, and the journey is as it was.
      const said = s ? await props.onStart(s.dest, s.plan) : null;
      starting.current = false;
      setBusy(false);
      setStartSaid(said);
    })();
  }
  // The page's line about its position, and what it offers: Try again after a timeout, Open Settings when refused on a phone
  // (audit 8). Said once as it settles, through `said` (audit 9), so it is no live region of its own.
  const posBlock = posLine ? (
    <>
      <Text style={styles.line} testID="outing-position">{posLine}</Text>
      {posAction === 'retry' ? <Button testID="outing-position-retry" label={FIND_AGAIN_LABEL} variant="secondary" onPress={page.retry} /> : null}
      {posAction === 'settings' ? <Button testID="outing-position-settings" label={OPEN_SETTINGS_LABEL} variant="secondary" onPress={() => void Linking.openSettings()} /> : null}
    </>
  ) : null;
  const place = j.dest?.name ?? null;
  const reasons = [...new Set(j.reasons)];
  // RE2: by road where the road is known, "away" where it is not.
  const away = j.awayRoadM != null ? byRoadLine(j.awayRoadM, j.units) : j.awayM != null ? awayLine(j.awayM, j.units) : null;
  const capturing = !!j.walkId;
  // JP29, JP47: with a destination and a town besides the destination's on the way, a row opens the Towns view.
  const pinEntry = width >= PIN_ENTRY_W;
  const entry = j.townsOffered ? (
    <Pressable testID="outing-towns-entry" accessibilityRole="button" accessibilityLabel={TOWNS_ENTRY_LABEL} onPress={j.openTowns} style={styles.enter}>
      <Text style={styles.enterText}>{TOWNS_ENTRY_LABEL}</Text>
      <Icon name="chevron-forward" size={18} color={theme.ink} />
    </Pressable>
  ) : null;
  // OJ21: a summary names only the chips its stops came from, never one that found nothing.
  const summary = (x: NonNullable<typeof j.journey>) => {
    const labels = x.wants.filter((w) => x.chapters.some((c) => c.outing.stops.some((s) => matches(w.match, s)))).map(chipWord);
    return cardSummary({ places: x.chapters.map((c) => c.area.name), labels, footM: x.footM, roadM: j.roadMOf(x) }, j.units);
  };
  return (
    <View style={[StyleSheet.absoluteFill, styles.over]} testID="outing" accessibilityViewIsModal>
      {/* audit 9: the page's one live region on the web, there from the first render, says the position's line once as it settles. */}
      {platform === 'web' ? <Text testID="outing-position-said" accessibilityLiveRegion="polite" style={styles.said}>{page.said.n % 2 ? `${page.said.text}\u200B` : page.said.text}</Text> : null}
      {/* The points of the line handed to the map, for the e2e: a road has more than the towns it joins (RE1). */}
      <View style={StyleSheet.absoluteFill} testID="outing-map" {...({ dataSet: { linkPoints: j.map.link[0]?.length ?? 0, townDots: j.map.towns.length, townBand: j.map.band?.length ?? 0, townAt: j.map.towns[0]?.join(',') ?? '' } } as object)}>
        <WalkMap trace={NONE} walked={NONE} fog={NONE} captures={NONE} walker={you} walkerMuted={pos.state === 'earlier'} route={j.map.route} alternates={j.map.link} alternatesThin={j.townsOpen} routeGrades={NONE} onPress={(at, _radiusM, mPerPx) => { if (mPerPx) j.pressTown(at, mPerPx); }} foundPins={j.map.pins} townDots={j.map.towns} townBand={j.map.band} fitBounds={frameBounds} fitKey={fitN} fitPadding={frame.padding} scaleInset={scaleInset} onUserMove={byHand} onFitSettled={fitSettled} onCameraChange={cameraMoved} hideLabels />
      </View>
      <View style={[styles.top, { top: insets.top + 8 }]}>
        <View style={styles.field}>
          <Pressable testID="outing-where" accessibilityRole="button" accessibilityLabel={j.dest ? `${j.dest.name}. ${CHANGE_LABEL}` : WHERE_LABEL} onPress={() => setSearching(true)} style={styles.fieldMain}>
            <Icon name="search" size={18} color={theme.ink} />
            <Text style={[styles.fieldText, !j.dest && styles.fieldHint]} numberOfLines={1} testID="outing-where-text">{j.dest ? j.dest.name : WHERE_LABEL}</Text>
            {away ? <Text style={styles.away} testID="outing-away">{away}</Text> : null}
          </Pressable>
          {/* Audit 29: clearing the destination is in the field it clears; the round button beside it closes the page. */}
          {j.dest && j.hasOrigin ? (
            <Pressable testID="outing-nowhere" accessibilityRole="button" accessibilityLabel={NOWHERE_LABEL} onPress={() => j.setDest(null)} style={styles.clear}>
              <Icon name="close-circle" size={22} color={theme.ink} />
            </Pressable>
          ) : null}
        </View>
        <Pressable testID="outing-close" accessibilityRole="button" accessibilityLabel={CLOSE_LABEL} onPress={props.onClose} style={styles.close}>
          <Icon name="close" size={22} color={theme.ink} />
        </Pressable>
      </View>
      <View style={[styles.sheet, j.townsOpen && !peek && j.hasOrigin ? { height: townsSheetH } : { maxHeight: Math.round(height * (j.opened ? 0.76 : 0.62)) }, { paddingBottom: insets.bottom + 12 }, capturing && styles.beside]} testID="outing-sheet" ref={sheetRef} onLayout={(e) => sheetSize(e.nativeEvent.layout.height)}>
        <Pressable testID="outing-peek" accessibilityRole="button" accessibilityLabel={peek ? UNPEEK_LABEL : PEEK_LABEL} accessibilityState={{ expanded: !peek }} onPress={() => setPeek(!peek)} style={styles.peek}>
          <Icon name={peek ? 'chevron-up' : 'chevron-down'} size={20} color={theme.ink} />
          <Text style={styles.swapText}>{peek ? UNPEEK_LABEL : PEEK_LABEL}</Text>
        </Pressable>
        {peek ? null : !j.hasOrigin && !j.dest ? (
          <View style={styles.pad}>
            <Text style={styles.title} accessibilityRole="header" testID="outing-title">{TITLE}</Text>
            {/* While the page reads its fix it waits and says so; with none it needs one, and says location is off when refused. */}
            {pos.state === 'finding' ? null : <Text style={styles.line} testID="outing-reason-noPosition">{reasonLine('noPosition')}</Text>}
            {posBlock}
            <Button testID="outing-search" label={WHERE_LABEL} onPress={() => setSearching(true)} />
          </View>
        ) : j.townsOpen ? (
          <TownsOnTheWay j={j} summary={j.journey ? summary(j.journey) : null} busy={busy} starting={props.starting} onGo={go} />
        ) : !j.opened ? (
          <>
          <ScrollView contentContainerStyle={styles.pad} keyboardShouldPersistTaps="handled">
            <Text style={styles.title} accessibilityRole="header" testID="outing-title">{place ?? HERE_LABEL}</Text>
            {posBlock}
            <Text style={styles.label}>{CHIPS_LINE}</Text>
            <View style={styles.chips} accessibilityRole="toolbar">
              {j.chips.map((w) => {
                const on = j.pickedIds.includes(w.id);
                return (
                  <Pressable key={w.id} testID={`outing-want-${w.id}`} accessibilityRole="button" accessibilityLabel={w.label} accessibilityState={{ selected: on }} {...({ 'aria-pressed': on } as object)} onPress={() => j.toggle(w.id)} style={[styles.chip, on && styles.chipOn]}>
                    {on ? <Icon name="checkmark" size={16} color={theme.surface} /> : null}
                    <Text style={[styles.chipText, on && styles.chipTextOn]}>{w.label}</Text>
                  </Pressable>
                );
              })}
            </View>
            {j.dest ? (
              <>
                {/* RE11a, RE15, RE18: one line about the road: how the way is chosen once found; straight lines until then, and why when not. */}
                {j.road === 'found' ? null : <Text style={styles.line} testID="outing-straight">{j.road && j.road !== 'reading' ? roadLine(j.road) : STRAIGHT_LINE}</Text>}
                {j.road === 'found' || j.road === 'reading' ? <Text style={styles.line} testID="outing-road" accessibilityLiveRegion="polite">{roadLine(j.road)}</Text> : null}
              </>
            ) : (
              <>
                <Text style={styles.label}>{REACH_LINE}</Text>
                {/* Audit 28: one choice of four is a segmented control, in one row at any width. */}
                <View style={styles.segment} accessibilityRole="radiogroup" testID="outing-reach">
                  {j.reachSteps.map((m, i) => {
                    const on = j.reachM === m;
                    return (
                      <Pressable key={m} testID={`outing-reach-${i}`} accessibilityRole="radio" accessibilityState={{ checked: on }} {...({ 'aria-checked': on } as object)} onPress={() => j.setReach(m)} style={[styles.segBtn, i > 0 && styles.segDivide, on && styles.chipOn]}>
                        <Text style={[styles.segText, on && styles.chipTextOn]} numberOfLines={1}>{reachLabel(m, j.units)}</Text>
                      </Pressable>
                    );
                  })}
                </View>
                {j.looked ? <Text style={styles.line} testID="outing-looked" accessibilityLiveRegion="polite">{lookedLine(j.looked)}</Text> : null}
              </>
            )}
            <Pressable testID="outing-chains" accessibilityRole="switch" accessibilityLabel={CHAINS_LABEL} accessibilityState={{ checked: j.chains }} {...({ 'aria-checked': j.chains } as object)} onPress={() => j.setChains(!j.chains)} style={styles.switchRow}>
              <Icon name={j.chains ? 'checkbox' : 'square-outline'} size={22} color={theme.ink} />
              <Text style={styles.line}>{CHAINS_LABEL}</Text>
            </Pressable>
            {!j.pickedIds.length ? <Text style={styles.line} testID="outing-pick">{NO_PICK_LINE}</Text> : null}
            {j.readingTowns ? <Text style={styles.line} testID="outing-reading-towns">{TOWNS_LINE}</Text> : j.reading ? <Text style={styles.line} testID="outing-reading">{READING_LINE}</Text> : null}
            {j.failed || j.townsFailed ? (
              <View style={styles.head} testID="outing-failed">
                <Text style={styles.line}>{j.townsFailed ? TOWNS_FAILED_LINE : READ_FAILED_LINE}</Text>
                <Button testID="outing-retry" label={RETRY_LABEL} variant="secondary" onPress={j.retry} />
              </View>
            ) : null}
            {reasons.map((r) => (
              <View key={r} style={styles.head} testID={`outing-reason-${r}`}>
                <Text style={styles.line}>{r === 'few' ? `${nothingLine(place)} ${nextMoveLine(!j.dest && j.further != null)}` : reasonLine(r)}</Text>
                {r === 'few' && !j.dest && j.further != null ? <Button testID="outing-further" label={FURTHER_LABEL} variant="secondary" onPress={() => j.setReach(j.further!)} /> : null}
              </View>
            ))}
            {/* JP29, JP47: narrow, or with no journey card to go under, the row is in the scroll under the chips (below the first look). */}
            {!pinEntry || !j.journey ? entry : null}
          </ScrollView>
          {/* ui 5: the way on stays on screen under the list, as Start does. */}
          {j.journey ? (
            <View style={styles.footer}>
              {j.journeys.length ? (
                <ScrollView ref={row} horizontal showsHorizontalScrollIndicator={false} snapToInterval={cardW + GAP} decelerationRate="fast" onScroll={onScroll} scrollEventThrottle={64} contentContainerStyle={styles.cards} style={styles.cardsRow} testID="outing-journeys">
                  {j.journeys.map((x, i) => (
                    <Pressable key={x.leaning} testID={`outing-journey-${i}`} accessibilityRole="button" accessibilityState={{ selected: i === j.cur }} {...({ 'aria-pressed': i === j.cur } as object)} onPress={() => show(i)} style={[styles.jcard, { width: cardW }, i === j.cur && styles.jcardOn]}>
                      <Text style={styles.jname}>{x.name}</Text>
                      <Text style={styles.line}>{summary(x)}</Text>
                    </Pressable>
                  ))}
                </ScrollView>
              ) : null}
              {j.journeys.length > 1 ? (
                <View style={styles.dots} testID="outing-dots" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
                  {j.journeys.map((x, i) => <View key={x.leaning} style={[styles.dot, i === j.cur && styles.dotOn]} />)}
                </View>
              ) : null}
              {/* JP47: from 360 px wide the row is here, directly under the card, in sight at first look. */}
              {pinEntry ? entry : null}
              <Button testID="outing-see" label={SEE_LABEL} onPress={() => j.setOpened(true)} />
            </View>
          ) : null}
          </>
        ) : (
          <>
            {/* Audit 15: the way back and the journey's name stay in view above what scrolls. */}
            <View style={styles.bar}>
              <Pressable testID="outing-back" accessibilityRole="button" accessibilityLabel={BACK_LABEL} onPress={() => j.setOpened(false)} style={styles.back}>
                <Icon name="chevron-back" size={18} color={theme.ink} />
                <Text style={styles.swapText}>{BACK_LABEL}</Text>
              </Pressable>
              {/* tend outing audit 1 (decision 0265): the name may wrap, never cut; Back stays level with its first line. */}
              <Text style={[styles.jname, styles.grow, styles.jtitle]} accessibilityRole="header" testID="outing-journey-name">{j.journey!.name}</Text>
            </View>
            <ScrollView contentContainerStyle={styles.pad} keyboardShouldPersistTaps="handled">
              {/* audit 7: the line about the page's position stays with the journey opened. */}
              {posBlock}
              {chapters.length > 1 ? <Text style={styles.line} testID="outing-summary">{summary(j.journey!)}</Text> : null}
              <Button testID="outing-another" label={ANOTHER_LABEL} variant="secondary" onPress={j.another} />
              {j.undoLine ? (
                <View style={styles.saidRow}>
                  <Text style={[styles.line, styles.grow]} testID="outing-said" accessibilityLiveRegion="polite">{j.undoLine}</Text>
                  {j.canUndo ? (
                    <>
                      <Pressable testID="outing-undo" accessibilityRole="button" accessibilityLabel={UNDO_LABEL} onPress={j.undo} style={styles.undo}>
                        <Text style={styles.swapText}>{UNDO_LABEL}</Text>
                      </Pressable>
                      <Pressable testID="outing-dismiss" accessibilityRole="button" accessibilityLabel={DISMISS_LABEL} onPress={j.dismiss} style={styles.dismiss}>
                        <Icon name="close" size={18} color={theme.ink} />
                      </Pressable>
                    </>
                  ) : null}
                </View>
              ) : null}
              {mapsFailed ? <Text style={styles.line} testID="outing-maps-failed" accessibilityLiveRegion="polite">{MAPS_FAILED_LINE}</Text> : null}
              {/* RE19 (S10), RE26; audit 11: with the journey's towns and their Open in Maps, at rest: what the map cannot know, and
                  that the maps app takes its own road. Not among the chips, where it pushed their controls under the fold. */}
              {j.road === 'found' ? <Text style={styles.line} testID="outing-road-note">{LIMITS_LINE} {MAPS_ROAD_LINE}</Text> : null}
              {chapters.map((c) => (
                <View key={c.ci} style={styles.chapter} testID={`outing-chapter-${c.ci}`}>
                  <Text style={styles.jname} accessibilityRole="header" testID={`outing-chapter-name-${c.ci}`}>{c.area.name ?? HERE_LABEL}</Text>
                  <Text style={styles.line} testID={`outing-chapter-line-${c.ci}`}>{townLine(c.labels)} {chapterLine(c, j.units)}{j.isNewTown(c.area) ? ` ${NEW_TOWN_LINE}` : ''}</Text>
                  {c.area.name ? (
                    <View style={styles.townRow}>
                      <OpenInMapsButton testID={`outing-maps-${c.ci}`} variant="link" target={{ at: c.area.at, label: c.area.name, kind: 'area', mode: j.travel(c.area) }} onOpen={openMaps} />
                      {j.canLeaveOut(c.area) ? (
                        <Pressable testID={`outing-leave-${c.ci}`} accessibilityRole="button" accessibilityLabel={`${LEAVE_OUT_LABEL}: ${c.area.name}`} onPress={() => j.leaveOut(c.area)} style={styles.back}>
                          <Icon name="remove-circle-outline" size={18} color={theme.ink} />
                          <Text style={styles.swapText}>{LEAVE_OUT_LABEL}</Text>
                        </Pressable>
                      ) : null}
                    </View>
                  ) : null}
                  {c.slots.map((s) => {
                    const key = `${c.ci}:${s.i}`;
                    return (
                      <View key={s.id} style={styles.slot} testID={`outing-slot-${s.n}`}>
                        <Pressable testID={`outing-slot-open-${s.n}`} accessibilityRole="button" accessibilityLabel={s.line} accessibilityHint={SLOT_HINT} accessibilityState={{ expanded: j.open === key }} onPress={() => j.toggleOpen(key)} style={styles.slotMain}>
                          <Text style={styles.slotText}>{s.line}</Text>
                          <View testID={`outing-slot-chevron-${s.n}`}>
                            <Icon name={j.open === key ? 'chevron-up' : 'chevron-down'} size={20} color={theme.muted} />
                          </View>
                        </Pressable>
                        {j.open === key ? (
                          <View style={styles.card} testID="outing-card" accessibilityLiveRegion="polite">
                            {s.name ? <Text style={styles.cardName}>{s.name}</Text> : <Text style={styles.line} testID="outing-card-unfound">{UNFOUND_LINE}</Text>}
                            <Text style={styles.line}>{cardLine(s.word, s.m)}</Text>
                          </View>
                        ) : null}
                        <Pressable testID={`outing-swap-${s.n}`} accessibilityRole="button" accessibilityLabel={`${SWAP_LABEL}. ${s.line}`} onPress={() => j.swap(c.ci, s.i)} style={styles.swap}>
                          <Icon name="swap-horizontal" size={18} color={theme.ink} />
                          <Text style={styles.swapText}>{SWAP_LABEL}</Text>
                        </Pressable>
                      </View>
                    );
                  })}
                </View>
              ))}
              <Text style={styles.line} testID="outing-hours">{HOURS_LINE}</Text>
            </ScrollView>
            <View style={styles.footer}>
              {/* The second audit, OF1: over Start, where recording begins: from here, toward the town with no position yet, the recorder's own words when location is refused. */}
              {startSaid ? <Text style={styles.line} testID="outing-start-said" accessibilityLiveRegion="polite">{startSaid}</Text> : chapters[0]?.area.name && !j.walkId ? <Text style={styles.line} testID="outing-start-line">{startNote({ town: chapters[0].area.name, position: you ? 'here' : pos.state === 'none' && pos.refused ? 'refused' : 'none', platform })}</Text> : null}
              <Button testID="outing-start" label={j.walkId ? FOLLOW_LABEL : START_LABEL} disabled={busy || props.starting} onPress={go} />
            </View>
          </>
        )}
      </View>
      {searching ? (
        <SearchSheet
          top={insets.top + 8}
          origin={you}
          onPick={(p) => {
            setSearching(false);
            j.setDest({ name: p.name, at: p.at });
          }}
          onClose={() => setSearching(false)}
        />
      ) : null}
      {j.walkId ? <PlannerCapture walkId={j.walkId} here={you} lastFixAt={pos.state === 'here' || pos.state === 'earlier' ? pos.t : null} /> : null}
    </View>
  );
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

const styles = StyleSheet.create({
  // Read by a screen reader, never seen (audit 9).
  said: { position: 'absolute', width: 1, height: 1, overflow: 'hidden', opacity: 0 },
  over: { backgroundColor: theme.bg, zIndex: 50 },
  top: { position: 'absolute', left: 12, right: 12, flexDirection: 'row', alignItems: 'center', gap: 8 },
  field: { flex: 1, minHeight: 48, borderRadius: 14, borderWidth: 1, borderColor: theme.edge, backgroundColor: theme.surface, flexDirection: 'row', alignItems: 'center' },
  fieldMain: { flex: 1, minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: 12, paddingRight: 8 },
  clear: { width: 44, height: 48, alignItems: 'center', justifyContent: 'center' },
  bar: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, paddingHorizontal: 16, borderBottomWidth: 1, borderColor: theme.line },
  // One line is Back's 44 px: its first line sits level with Back's label, and a second line grows the bar downward.
  jtitle: { paddingVertical: 12, lineHeight: 20 },
  segment: { flexDirection: 'row', borderRadius: 12, borderWidth: 1, borderColor: theme.edge, overflow: 'hidden' },
  segBtn: { flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4, backgroundColor: theme.surface },
  segDivide: { borderLeftWidth: 1, borderColor: theme.edge },
  segText: { fontSize: 14, fontWeight: '600', color: theme.ink },
  dismiss: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  fieldText: { flex: 1, fontSize: 16, fontWeight: '700', color: theme.ink },
  fieldHint: { fontWeight: '400', color: theme.muted },
  away: { fontSize: 13, color: theme.muted },
  close: { width: 48, height: 48, borderRadius: 24, backgroundColor: theme.surface, borderWidth: 1, borderColor: theme.line, alignItems: 'center', justifyContent: 'center' },
  sheet: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: theme.surface, borderTopLeftRadius: 18, borderTopRightRadius: 18, borderTopWidth: 1, borderColor: theme.line },
  pad: { padding: 16, paddingTop: 4, gap: 12 },
  peek: { minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, borderBottomWidth: 1, borderColor: theme.line, marginBottom: 8 },
  self: { alignSelf: 'flex-start' },
  townRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 16 },
  // OJ39 (outing-journey audit 32): while a session records, everything in the sheet stays left of the capture stack.
  beside: { paddingRight: 76 },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 8 },
  dot: { width: 8, height: 8, borderRadius: 4, borderWidth: 1, borderColor: theme.edge },
  dotOn: { backgroundColor: theme.ink, borderColor: theme.ink, width: 16 },
  saidRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  grow: { flex: 1 },
  undo: { minHeight: 44, paddingHorizontal: 12, justifyContent: 'center', borderRadius: 12, borderWidth: 1, borderColor: theme.edge },
  chapter: { gap: 8, paddingTop: 8, borderTopWidth: 1, borderColor: theme.line },
  head: { gap: 6 },
  title: { fontSize: 20, fontWeight: '800', color: theme.ink },
  label: { fontSize: 14, fontWeight: '600', color: theme.muted },
  back: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 44, alignSelf: 'flex-start' },
  footer: { paddingHorizontal: 16, paddingTop: 10, gap: 8, borderTopWidth: 1, borderColor: theme.line },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  enter: { minHeight: 48, borderRadius: 14, borderWidth: 1, borderColor: theme.edge, backgroundColor: theme.surface, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 14 },
  enterText: { fontSize: 16, fontWeight: '600', color: theme.ink },
  chip: { minHeight: 44, paddingHorizontal: 14, borderRadius: 22, borderWidth: 1, borderColor: theme.edge, backgroundColor: theme.surface, flexDirection: 'row', gap: 4, alignItems: 'center', justifyContent: 'center' },
  chipOn: { backgroundColor: theme.ink, borderColor: theme.ink },
  chipText: { fontSize: 15, fontWeight: '600', color: theme.ink },
  chipTextOn: { color: theme.surface },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44 },
  line: { fontSize: 14, color: theme.ink, lineHeight: 19 },
  cardsRow: { marginHorizontal: -16, flexGrow: 0 },
  cards: { paddingHorizontal: 16, gap: GAP },
  jcard: { borderRadius: 14, borderWidth: 1, borderColor: theme.line, backgroundColor: theme.surface, padding: 12, gap: 6 },
  jcardOn: { borderColor: theme.ink, borderWidth: 2, padding: 11 },
  jname: { fontSize: 16, fontWeight: '800', color: theme.ink },
  slot: { borderRadius: 14, borderWidth: 1, borderColor: theme.line, backgroundColor: theme.surface, overflow: 'hidden' },
  slotMain: { minHeight: 48, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  slotText: { flex: 1, fontSize: 16, fontWeight: '600', color: theme.ink },
  swap: { minHeight: 44, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 8, borderTopWidth: 1, borderColor: theme.line },
  swapText: { fontSize: 14, fontWeight: '600', color: theme.ink },
  card: { paddingHorizontal: 14, paddingBottom: 12, gap: 4 },
  cardName: { fontSize: 18, fontWeight: '800', color: theme.ink },
});
