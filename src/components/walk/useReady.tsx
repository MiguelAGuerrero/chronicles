import type { Faced } from '../../lib/moment';
import { namesNearYou } from '../map/types';
import { notePatch } from '../../lib/noteEdit';
import { useFocusEffect, useIsFocused } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState, type ComponentRef, type RefObject } from 'react';
import { AccessibilityInfo, BackHandler, Linking, Platform, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { CaptureViewer } from '../CaptureView';
import { LocateButton } from '../LocateButton';
import { LayersControl } from '../LayersControl';
import { MomentBar } from '../MomentBar';
import { StartSettings, StartSettingsTitle } from '../StartSettings';
import { Icon } from '../icons';
import { Banner, Button, theme } from '../ui';
import { useDistance } from '../../lib/useUnits';
import { applyPatch, captureBus, LOOSE_MOMENTS } from '../../lib/captureBus';
import { captureEdits } from '../../lib/captureEdits';
import { MOMENT_PIN_ZOOM, placedMoments, upsertMoment } from '../../lib/momentPins';
import { useVisible } from '../../lib/deletion/useDeletions';
import { DEFAULT_SETTINGS, loadSettings, onSettings, saveSettings, type ExploreSettings } from '../../lib/explore/settings';
import { boundsOf, type Bounds } from '../../lib/geo';
import { getLastFix, setLastFix } from '../../lib/lastFix';
import { locateOnce } from '../../lib/locate';
import { readyRead } from '../../lib/locate/front';
import { useAppReturn } from '../../lib/locate/useAppReturn';
import { loadPendingDest, savePendingDest } from '../../lib/nav/store';
import type { Waypoint } from '../../lib/nav/types';
import { ready } from '../../lib/ready';
import { destLine } from '../../lib/startPlan';
import type { LngLat } from '../../lib/types';
import type { MomentState } from '../../lib/useCaptures';
import { LOCATE_FIT_M, useLocate } from '../../lib/useLocate';
import { useStartWalk } from '../../lib/useStartWalk';
import { layerNotes } from '../../lib/layers/notes';
import { useStorefrontsLayer } from '../../lib/layers/useStorefrontsLayer';
import { useLayers } from '../../lib/layers/useLayers';
import { usePastLines } from '../../lib/pastLines/usePastLines';
import { useWalkability } from '../../lib/walk/useWalkability';
import { PinActions } from '../PinActions';
import { myPins } from '../../lib/myPins';
import { pinDestLabel, pressOnPinWithin, YOUR_SPOT, type StoredPin } from '../../lib/myPins/core';
import { useMyPins } from '../../lib/myPins/useMyPins';
import { feedback } from '../../lib/motion';
import { shareLabel } from '../../lib/atlas/mapsButton';
import { openInMaps } from '../../lib/nav/openInMaps';
import { BAR_H, CAP, raisedHeight, STACK_GAP, useStackLayout } from './layout';
import { ReadyBar } from './ReadyBar';

const NONE: never[] = [];
const WORLD = { center: [-40, 30] as [number, number], zoom: 1.2 };
/** The fix on opening frames this far around you (NV17). */
const OPEN_FIT_M = 250;

/**
 * The walk screen's ready state (NR1, NR5-NR13): what Navigate shows with no
 * walk open. The walk screen calls this at every render and, while no walk is
 * open, gives its one map `mapProps` and draws `overlay`: a map around you from
 * one fix read as it opens (nothing tracks after, NV17), your moments' pins,
 * the destination you long-pressed, the capture stack keeping moments, Locate
 * and the ready bar (Start, or pulled up, the walk's settings). The map is the
 * walk's own, so when Start records it stays mounted and nothing moves (NR6).
 */
export function useReady(props: {
  /** No walk is open: read the choices and one fix as the screen comes to the front. */
  active: boolean;
  /** The tab beneath, or Explore (NR4). */
  onClose: () => void;
  /** Start was pressed: hold the walk back until its plan is written. */
  onStarting: () => void;
  /** The walk is recording, with its notice params (`error` when its plan failed); `null` if it didn't start. */
  onStarted: (params: Record<string, string> | null) => void;
  /** Locate's button, which the screen's compass hands the focus to as it leaves (tend map 6). */
  locateRef?: RefObject<ComponentRef<typeof Pressable> | null>;
}) {
  const { locateRef } = props;
  // The destination line and the zero distance follow the units setting (QL16), passed in so the React Compiler builds
  // them again on a switch (tend map 23).
  const { units, distance, range } = useDistance();
  const at = useStackLayout();
  const { height: screenH } = useWindowDimensions();
  const walkStart = useStartWalk();
  // A refusal of location carries its own tone, Locate's (T17) and Start's (T26): a quiet notice; a moment's failure is an error.
  // What the screen says to a screen reader without moving focus (tend map audit 12); `n` makes a repeat a change.
  const [said, setSaid] = useState({ text: '', n: 0 });
  const [momentError, setMomentError] = useState<{ message: string; openSettings?: boolean; tone?: 'info' | 'error' } | null>(null);
  const error = walkStart.error ?? momentError;
  const [fix, setFix] = useState<LngLat | null>(() => getLastFix()?.at ?? null);
  const [fit, setFit] = useState<{ bounds: Bounds | null; key: number }>({ bounds: null, key: 0 });
  const centred = useRef(false);
  const [firstWalk, setFirstWalk] = useState(false);
  const [webNoteOff, setWebNoteOff] = useState(true);
  const [dest, setDest] = useState<Waypoint | null>(null);
  // The walker's own pins, drawn on this map (PN9-PN13; not a layer), and the one whose card is open (PN16).
  const ownPins = useMyPins();
  const [pinCard, setPinCard] = useState<StoredPin | null>(null);
  const [settings, setSettings] = useState<ExploreSettings>(DEFAULT_SETTINGS);
  const [up, setUp] = useState(false);
  const [memoOn, setMemoOn] = useState(false);
  // Leaving mid-memo saves it (tabs audit 3).
  const focused = useIsFocused();
  // Moments outside walks, as pins where they were made (M16): gone from view while their delete waits (D5).
  const [storedMoments, setMoments] = useState<Faced[]>([]);
  const moments = useVisible(storedMoments);
  const [viewing, setViewing] = useState<Faced[] | null>(null);
  const [pinZoom, setPinZoom] = useState(() => (fix ? 16 : WORLD.zoom) >= MOMENT_PIN_ZOOM);
  const momentPins = useMemo(() => (pinZoom ? moments : NONE), [moments, pinZoom]);

  // One fix (NV17), which ends its own watch on a fix, its timeout, or the screen leaving the front; a newer read ends it too.
  // The focus read as before; the return's fresh, never one from before the app went to the back, and never asking for the
  // permission (current-position audits 1, 11).
  const readCtl = useRef<AbortController | null>(null);
  const read = (trigger: 'focus' | 'return') => {
    readCtl.current?.abort();
    const c = new AbortController();
    readCtl.current = c;
    locateOnce(undefined, { ...readyRead(trigger), signal: c.signal }).then((r) => {
      if (c.signal.aborted || !r.at) return;
      setLastFix(r.at);
      setFix(r.at);
      if (centred.current) return;
      centred.current = true;
      const box = boundsOf([r.at], OPEN_FIT_M);
      if (box) setFit((f) => ({ bounds: box, key: f.key + 1 }));
    }, () => {});
  };
  const readRef = useRef(read);
  useEffect(() => {
    readRef.current = read;
  });
  // The app back at the front (specs/current-position YH2, NV17 amended): one more fix, while no walk is open and the ready
  // map is in front; it reads only while location is allowed, and never asks.
  useAppReturn(() => readRef.current('return'), props.active && focused);

  // Each time the screen comes to the front: the choices, the moments, the first-walk note; and one fix.
  const { active } = props;
  useFocusEffect(
    useCallback(() => {
      // With a walk open its recorder watches; nothing of this is read (U2's rule, kept).
      if (!active) return;
      let live = true;
      (async () => {
        const [choices, d, s] = await Promise.all([ready.load(), loadPendingDest(), loadSettings().catch(() => DEFAULT_SETTINGS)]);
        if (!live) return;
        if (choices.captures) setMoments(placedMoments(choices.captures));
        setDest(d);
        setSettings(s);
        setFirstWalk(choices.firstWalk);
        setWebNoteOff(choices.webNoteOff);
      })().catch(() => {});
      // One fix, which ends its own watch (NV17): the first frames the map around you.
      readRef.current('focus');
      return () => {
        live = false;
        // The screen leaving the front ends its read's watch at once (specs/current-position YH3).
        readCtl.current?.abort();
      };
    }, [active]),
  );

  // A save from elsewhere (What I'm into's page) reaches this copy at once, as the walk's does: a range changed on the
  // return, before the focus read lands, never writes the kinds held before the page back (what-im-into-page audit 5).
  useEffect(() => onSettings((s) => setSettings(s)), []);

  const changeSettings = (next: ExploreSettings) => {
    setSettings(next);
    saveSettings(next).catch(() => {});
  };
  const chooseDest = (d: Waypoint | null) => {
    setDest(d);
    savePendingDest(d).catch(() => {});
  };
  // Open in Maps from a pin's card: the neutral label rides in the link, never the pin's name (0058, PN18).
  const openMapsAt = (to: LngLat) => {
    feedback('tap');
    openInMaps(to, shareLabel('spot', YOUR_SPOT), 'walk').then(
      (ok) => {
        if (!ok) setMomentError({ message: 'Couldn’t open a maps app.', tone: 'error' });
      },
      () => setMomentError({ message: 'Couldn’t open a maps app.', tone: 'error' }),
    );
  };
  const dismissWebNote = () => {
    setWebNoteOff(true);
    ready.dismissWebNote().catch(() => {});
  };
  const onMoment = useCallback((c: Faced, state: MomentState) => {
    if (state !== 'placed') return;
    if (placedMoments([c]).length) setMoments((prev) => upsertMoment(prev, c));
  }, []);
  const onMomentError = useCallback((e: { message: string; openSettings?: boolean }) => setMomentError(e), []);
  // tend map audit 12: a quiet notice is no alert, so a screen reader hears it through a hidden live region kept mounted
  // on web (react-native-web's announceForAccessibility does nothing) and the call on a phone. Locate's refusal and
  // Start's (T26) both.
  const sayQuiet = (e: { message: string; tone?: 'info' | 'error' }) => {
    if (e.tone !== 'info') return;
    setSaid((s) => ({ text: e.message, n: s.n + 1 }));
    AccessibilityInfo.announceForAccessibility(e.message);
  };
  // Locate me (QL9-QL12): a fresh fix on a tap, framed 250 m around; nothing tracks after.
  const { busy: locating, locate } = useLocate({
    onFix: (p) => {
      setFix(p);
      centred.current = true;
      const box = boundsOf([p], LOCATE_FIT_M);
      if (box) setFit((f) => ({ bounds: box, key: f.key + 1 }));
    },
    onError: (e) => {
      setMomentError(e);
      sayQuiet(e);
    },
  });

  const start = async () => {
    if (memoOn) return;
    setUp(false);
    props.onStarting();
    // Start refused says so as Locate's refusal does (T26): quietly, and to a screen reader.
    const params = await walkStart.start(dest, { inPlace: true, onError: sayQuiet });
    props.onStarted(params);
  };
  // A loose moment changed elsewhere (edited from the moment row's Edit offer): its pin shows it (media-editing audit 2).
  useEffect(() => {
    const owner = {};
    return captureBus.subscribe(LOOSE_MOMENTS, owner, () => {}, (id, patch, pieceId) => setMoments((prev) => applyPatch(prev, id, patch, pieceId)));
  }, []);

  // The chevron and Back (NR4): the raised bar lowers first. Mid-memo the chevron still closes, and the
  // memo is saved as the screen goes (useCaptures finishes it on unmount, NR10); Back does nothing then. While Start is on
  // its way Back is taken and does nothing, as the chevron is disabled (audit 10): closing then opened the walk minimized,
  // unsaid (tend walk-screen 11). Only while in front, as every Back handler on this screen (what-im-into-page audit 1).
  const { onClose } = props;
  const close = useCallback(() => onClose(), [onClose]);
  const starting = walkStart.starting;
  useEffect(() => {
    if (!active || up || memoOn || !focused) return;
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      if (!starting) close();
      return true;
    });
    return () => back.remove();
  }, [active, up, memoOn, focused, starting, close]);

  // Map layers (ML3-ML9): around you; Places, on by default here, draws the range ring while the bar is up (MD11).
  const layers = useLayers();
  const ring = up && layers.on.places && fix ? { center: fix, radiusM: settings.rangeM } : null;
  // The ring is framed in the map left above the raised bar (audit 1), refit as it appears or changes.
  const raisedH = raisedHeight(screenH, BAR_H + at.insets.bottom);
  const ringBox = ring ? boundsOf([ring.center], ring.radiusM * 1.15) : null;
  const ringKey = ring ? 100000 + ring.radiusM : 0;

  const wk = useWalkability(fix, !!layers.on.walkability);
  const storefronts = useStorefrontsLayer(fix, !!layers.on.storefronts);
  // Where I've been (WB6): read only while the ready screen is the one in front; the walk reads its own.
  const past = usePastLines(fix, !!layers.on.past && active);
  /** The walk screen's one map, while no walk is open. */
  const mapProps = {
    walkability: wk.draw,
    past: past.view,
    landing: storefronts.view,
    // DC18: names only near you.
    storefrontNamesNear: namesNearYou(fix),
    /** A tap on the map closes the Layers panel (ML4), and lowers the raised bar as Escape does (T45, decision 0233). */
    onPress: () => {
      layers.closePanel();
      setPinCard(null);
      if (up) setUp(false);
    },
    trace: NONE,
    walked: NONE,
    fog: NONE,
    captures: momentPins,
    // Mid-memo, pins do nothing, so a memo is never cut short (moments audit).
    // With the bar up a pin opens nothing (one Escape would close the viewer and the bar, audit 12): it lowers the bar, as
    // a tap on the map does (tend walk-screen audit 30).
    onPinPress: (cs: Faced[]) => {
      if (up) {
        setUp(false);
        return;
      }
      if (!memoOn) setViewing(cs);
    },
    onViewChange: (v: { zoom: number }) => setPinZoom(v.zoom >= MOMENT_PIN_ZOOM),
    walker: fix,
    // No scale bar over a blank world while no fix places the map (T17).
    hideScaleOnBlank: true,
    marks: dest ? [dest.at] : undefined,
    ring,
    ownPins,
    // A tap on a pin's mark opens its card; with the bar up it lowers the bar, and mid-memo it does nothing, as a moment's pin
    // does (PN16). A mark of several pins zooms in by itself (PN12).
    onOwnPinPress: (pin: StoredPin) => {
      if (up) {
        setUp(false);
        return;
      }
      if (!memoOn) setPinCard(pin);
    },
    // The destination is a long press on the ready map (NV23), never mid-memo or with the bar up.
    onLongPress: (p: LngLat, radiusM?: number) => {
      if (up) {
        setUp(false);
        return;
      }
      if (memoOn) return;
      // PN28: a long press on a kept pin opens that pin's card, as on Explore and the walk, instead of setting a destination beside it.
      const onPin = pressOnPinWithin(p, ownPins, radiusM ?? 0);
      if (onPin) {
        setPinCard(onPin);
        return;
      }
      chooseDest({ at: p, label: 'Your spot', kind: 'point' });
    },
    fitBounds: ringBox ?? fit.bounds,
    fitKey: ringBox ? ringKey : fit.key,
    fitPadding: ringBox
      ? { top: at.insets.top + 64, right: 24, bottom: raisedH - BAR_H - at.insets.bottom + 16, left: 24 }
      : { top: at.insets.top + 72, right: 24 + CAP, bottom: 24, left: 24 },
    // Read once, as the map mounts: around the last fix, or the world.
    initialCenter: fix ?? WORLD.center,
    initialZoom: fix ? 16 : WORLD.zoom,
  };

  const overlay = (
    <>
      {/* The strip's place in the column: the map ends where the walk's does. */}
      <View style={{ height: BAR_H + at.insets.bottom }} />

      <View style={[styles.top, { top: at.insets.top + 4, left: at.sideInset, right: at.sideInset }]} pointerEvents="box-none">
        {/* The chevron (NR4): where the walk's Minimize sits, back to the tab you came from. */}
        <View style={styles.closeRow} pointerEvents="box-none">
          <Pressable
            testID="ready-close"
            accessibilityRole="button"
            accessibilityLabel="Close Navigate"
            accessibilityHint="Back to the tab you came from."
            onPress={close}
            // Not while Start is on its way: the walk would open minimized, with nothing said (audit 10).
            disabled={walkStart.starting}
            accessibilityState={{ disabled: walkStart.starting }}
            style={({ pressed }) => [styles.edgeBtn, walkStart.starting && styles.dim, pressed && styles.pressed]}
          >
            <Icon name="chevron-down" size={24} color={theme.ink} />
          </Pressable>
        </View>
        {error && (
          <Banner
            tone={error.tone ?? 'error'}
            onDismiss={() => {
              walkStart.setError(null);
              setMomentError(null);
            }}
            action={error.openSettings && Platform.OS !== 'web' ? { label: 'Open Settings', onPress: () => Linking.openSettings() } : undefined}
          >
            {error.message}
          </Banner>
        )}
        {/* tend map audit 12: mounted before anything is said, so a polite region's change is read (as Explore's DN12 one). */}
        {Platform.OS === 'web' ? <Text testID="ready-said" accessibilityLiveRegion="polite" style={styles.said}>{said.n % 2 ? `${said.text}\u200B` : said.text}</Text> : null}
        {firstWalk && !webNoteOff && !ready.background() && (
          // Said once, and gone for good once dismissed (U9).
          <Banner onDismiss={dismissWebNote}>On the web, a walk is traced while this page is open and on screen.</Banner>
        )}
      </View>

      {/* A pin's card (PN16, PN26): above the strip and left of the stack, so the stack stays; "Walk here" is the destination
          (NV23), set from the pin's place under its name or "Your spot"; no Rename here (a keyboard would cover the stack). */}
      {pinCard ? (
        <View style={[styles.pinRow, { left: at.sideInset, right: at.right + CAP + STACK_GAP, bottom: at.barTop + 12 }]} pointerEvents="box-none">
          <View style={styles.pinCard} testID="ready-pin">
            <PinActions
              key={pinCard.id}
              pin={pinCard}
              host="ready"
              onClose={() => setPinCard(null)}
              onMaps={() => {
                const pin = pinCard;
                setPinCard(null);
                openMapsAt([pin.lon, pin.lat]);
              }}
              onRemove={() => {
                myPins.remove(pinCard.id);
                setPinCard(null);
              }}
              onGo={() => {
                const pin = pinCard;
                setPinCard(null);
                chooseDest({ at: [pin.lon, pin.lat], label: pinDestLabel(pin), kind: 'point' });
              }}
            />
          </View>
        </View>
      ) : null}

      {/* Locate (QL9), in the stack's column where Recenter sits on the walk (NR9). */}
      <LocateButton ref={locateRef} busy={locating} onPress={locate} bottom={at.edgeBottom('locate')} right={at.edgeRight} />
      {!pinCard && <LayersControl map="navigate" layers={layers} notes={layerNotes({ walkability: wk.status, storefrontsReading: storefronts.reading, storefrontsFailed: storefronts.failed, past: past.status, placesRange: range(settings.rangeM) })} bottom={at.layers.bottom} left={at.layers.left} rightClear={at.layersRightClear} clearTop={at.insets.top + 152} />}
      {/* The capture stack keeping moments (NR9), and its pills. */}
      <MomentBar disabled={walkStart.starting} onMoment={onMoment} onError={onMomentError} onRecording={setMemoOn} focused={focused} />

      <ReadyBar
        up={up}
        onUp={(u) => setUp(u && !memoOn)}
        areaHeight={screenH}
        locked={memoOn}
        heading={<StartSettingsTitle />}
        summaryLabel={['0:00 · ' + distance(0), dest ? `To ${destLine(dest, fix, units)}` : null].filter(Boolean).join('. ')}
        summary={
          <>
            <Text testID="walk-stats" style={barStyles.stats} numberOfLines={1}>{`0:00 · ${distance(0)}`}</Text>
            {dest && <Text testID="ready-dest" style={barStyles.dest} numberOfLines={1}>{`To ${destLine(dest, fix, units)}`}</Text>}
          </>
        }
        actions={
          // Start just starts, where you are, with the saved choices (NV19, NV25); never waits on a fix (NV28).
          <Button
            testID="start"
            label="Start"
            onPress={() => void start()}
            busy={walkStart.starting}
            busyLabel="Starting…"
            disabled={memoOn}
            style={barStyles.start}
          />
        }
      >
        <StartSettings
          dest={dest}
          fix={fix}
          settings={settings}
          onClearDest={() => chooseDest(null)}
          onSettings={changeSettings}
          layers={layers}
        />
      </ReadyBar>

      {/* A moment's pin opens it here, as Chronicle's pins do (M16): view, caption, edit the note, delete. */}
      <CaptureViewer
        key={`moment:${viewing?.[0]?.id ?? 'none'}`}
        captures={viewing && viewing.map((v) => moments.find((c) => c.id === v.id) ?? v)}
        onClose={() => setViewing(null)}
        remind
        onSaveEdit={async (c, patch) => {
          await captureEdits.save(c, patch);
          setMoments((prev) => applyPatch(prev, c.id, patch, c.piece_id));
        }}
        onSaveNote={async (c, body) => {
          const change = notePatch(body);
          await ready.saveNote(c.piece_id, body);
          setMoments((prev) => applyPatch(prev, c.id, change, c.piece_id));
          captureBus.patch(c.walk_id, c.id, change, null, c.piece_id);
        }}
      />
    </>
  );
  return { mapProps, overlay, bordersOn: !!layers.on.borders };
}

const styles = StyleSheet.create({
  // A pin's card (PN16): above the strip, left of the stack; the card carries its own ground.
  pinRow: { position: 'absolute', alignItems: 'center', zIndex: 2 },
  pinCard: {
    width: '100%', maxWidth: 520, borderRadius: theme.radius, backgroundColor: theme.surface,
    shadowColor: '#000', shadowOpacity: 0.18, shadowRadius: 8, shadowOffset: { width: 0, height: 2 }, elevation: 6,
  },
  said: { position: 'absolute', width: 1, height: 1, overflow: 'hidden', opacity: 0 },
  top: { position: 'absolute', gap: 8, alignItems: 'center', maxWidth: 640, alignSelf: 'center', zIndex: 2 },
  closeRow: { alignSelf: 'stretch', flexDirection: 'row' },
  edgeBtn: {
    width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center',
    backgroundColor: theme.surface, borderWidth: 1, borderColor: theme.edge,
    shadowColor: '#000', shadowOpacity: 0.15, shadowRadius: 4, shadowOffset: { width: 0, height: 1 }, elevation: 3,
  },
  pressed: { opacity: 0.8 },
  dim: { opacity: 0.5 },
});

const barStyles = StyleSheet.create({
  stats: { color: theme.ink, fontSize: 17, fontWeight: '600', fontVariant: ['tabular-nums'] },
  dest: { color: theme.muted, fontSize: 13 },
  start: { borderRadius: 999, paddingHorizontal: 32 },
});
