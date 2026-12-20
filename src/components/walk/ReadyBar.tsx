import { useIsFocused } from 'expo-router';
import { forwardRef, useEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { Animated, BackHandler, Platform, Pressable, ScrollView, StyleSheet, Text, View, type GestureResponderEvent } from 'react-native';
import { focusOn } from '../../lib/focus';
import { MOTION } from '../../lib/motionTokens';
import { useReducedMotion } from '../../lib/motion';
import { theme } from '../ui';
import { BAR_H, raisedHeight, useStackLayout } from './layout';

/** The bar's spring: the app's one (M5), settled within a pixel, so the settings unmount soon after. */
const SPRING = { ...MOTION.spring, restDisplacementThreshold: 0.5, restSpeedThreshold: 0.5, useNativeDriver: false };
/**
 * The grip's strip at the top of the bar, at rest and pulled up: the handle, one thumb tall. At rest it lies
 * over the top of the foot (which lets touches through but for the numbers and Start), so a thumb that
 * reaches for the handle, or just above the numbers, takes hold. It was a 10 px strip, and a touch there went
 * to the map (the owner, Nov 4: Explore's 24 px grip lifted, this one did not).
 */
const GRIP_UP = 28;

/**
 * The pull-up bar (NR5, NR7, NR8), the ready screen's and the walk's. At rest it is the
 * strip, at one height: the `summary` (the numbers) at the left and the `actions` at the
 * right (Start on the ready screen; Pause and Stop on the walk, so Start records in
 * place). A drag up on its grip or its summary, or a tap on the summary, raises it over
 * the map to show the walk settings (`children`); the actions stay at its foot at every
 * height. A drag down, Back or Escape lowers it, and so do its Done and a tap on the map above it (T45, the screens'
 * map handlers). `idPrefix` names its test ids.
 */
export function ReadyBar(props: {
  up: boolean;
  onUp: (up: boolean) => void;
  /** The height the bar can grow into: the screen. */
  areaHeight: number;
  /** The numbers at the foot's left; they take hold of the bar too. */
  summary: ReactNode;
  /**
   * What assistive tech hears for the summary, without the "Walk settings" tail: a string, or, for numbers that tick (the
   * walk's time), a function of the clock, read each second as the strip's own text is (tend walk-screen audit 12).
   */
  summaryLabel: string | ((now: number) => string);
  /** The foot's right end: Start, or Pause and Stop. */
  actions: ReactNode;
  /** Prefix of the test ids: `ready-bar`, `ready-grip`, `ready-summary`. */
  idPrefix?: 'ready' | 'walk';
  /** The Explore sheet is up: its own grabber is the one drawn, so this handle is not (the drag stays). */
  hideHandle?: boolean;
  /** Mid-memo nothing raises the bar: a drag or a tap is refused before it moves it (audit 4). */
  locked: boolean;
  /** The raised panel's heading ("Walk settings", "This walk"): pinned with Done above the settings (tend walk-screen audit 35). */
  heading: ReactNode;
  /**
   * The bar's height as it moves (each frame of its spring, each move of a drag, once with reduced motion), with its height at rest
   * and raised: the walk's map keeps the walker above it (specs/walk-map-above-drawer, DR1, DR2).
   */
  onHeight?: (h: number, rest: number, full: number) => void;
  children: ReactNode;
}) {
  const at = useStackLayout();
  // The numbers' button: Done sends focus there once it lowers the panel (tend walk-screen audit 35).
  const summaryRef = useRef<ComponentRef<typeof View>>(null);
  const rest = BAR_H + at.insets.bottom;
  const full = raisedHeight(props.areaHeight, rest);
  const { up } = props;
  const target = up ? full : rest;
  const [h] = useState(() => new Animated.Value(rest));
  const reduced = useReducedMotion();
  // Its height, told as it moves, outside React: a listener on the value the spring and the drag set (DR2).
  const onHeightRef = useRef(props.onHeight);
  useEffect(() => {
    onHeightRef.current = props.onHeight;
  });
  useEffect(() => {
    const id = h.addListener(({ value }) => onHeightRef.current?.(value, rest, full));
    return () => h.removeListener(id);
  }, [h, rest, full]);
  // The settings stay mounted while the bar lowers, so the foot never jumps up before it.
  const [shown, setShown] = useState(false);
  useEffect(() => {
    if (reduced) {
      h.setValue(target);
      setTimeout(() => setShown(up), 0);
      return;
    }
    // Only a move that ends settles it: one cut short by the next (a quick tap back) says nothing.
    Animated.spring(h, { toValue: target, ...SPRING }).start(({ finished }) => finished && setShown(up));
  }, [h, target, reduced, up]);

  // Back on Android, and Escape on the web, lower the bar before anything else, while its screen is in front: under
  // What I'm into's page (WI4) they are the page's, or Back would lower the hidden bar and the page never pop.
  const onUpRef = useRef(props.onUp);
  useEffect(() => {
    onUpRef.current = props.onUp;
  });
  const focused = useIsFocused();
  useEffect(() => {
    if (!up || !focused) return;
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      onUpRef.current(false);
      return true;
    });
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onUpRef.current(false);
    if (Platform.OS === 'web' && typeof window !== 'undefined') window.addEventListener('keydown', onKey);
    return () => {
      back.remove();
      if (Platform.OS === 'web' && typeof window !== 'undefined') window.removeEventListener('keydown', onKey);
    };
  }, [up, focused]);

  // A drag settles up or at rest, whichever is nearer, however it ends; a tap toggles.
  const drag = useRef({ y: 0, from: 0, moved: false });
  const settle = (pageY: number) => {
    const moved = drag.current.y - pageY;
    if (!drag.current.moved && Math.abs(moved) < 6) {
      props.onUp(!up);
      return;
    }
    const to = drag.current.from + moved > (rest + full) / 2;
    if (to === up) Animated.spring(h, { toValue: target, ...SPRING }).start(({ finished }) => finished && setShown(up));
    else props.onUp(to);
  };
  const { locked } = props;
  const dragProps = {
    // Locked (a memo recording), the bar takes no hold at all, so it is never left part-way up (audit 4).
    onStartShouldSetResponder: () => !locked,
    onMoveShouldSetResponder: () => !locked,
    onResponderTerminationRequest: () => false,
    onResponderGrant: (e: GestureResponderEvent) => {
      drag.current = { y: e.nativeEvent.pageY, from: target, moved: false };
      // The settings show as the bar is taken hold of, so a drag up never reveals an empty panel.
      setShown(true);
      h.stopAnimation((v) => (drag.current.from = v));
    },
    onResponderMove: (e: GestureResponderEvent) => {
      const dy = e.nativeEvent.pageY - drag.current.y;
      if (Math.abs(dy) >= 6) drag.current.moved = true;
      h.setValue(Math.max(rest, Math.min(full, drag.current.from - dy)));
    },
    onResponderRelease: (e: GestureResponderEvent) => settle(e.nativeEvent.pageY),
    onResponderTerminate: (e: GestureResponderEvent) => settle(e.nativeEvent.pageY),
  };
  // One button for keyboards and screen readers (audit 6): Enter or Space on the web, activate on a phone;
  // its name says the numbers and the destination, which its children would otherwise hide.
  const toggle = () => !locked && props.onUp(!up);
  const id = props.idPrefix ?? 'ready';
  const tail = up ? 'Lower the walk settings' : 'Walk settings';
  const keys = Platform.OS === 'web'
    ? ({ onKeyDown: (e: { key: string; preventDefault: () => void }) => {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        e.preventDefault();
        toggle();
      } } as object)
    : {};

  return (
    <Animated.View testID={`${id}-bar`} style={[styles.bar, { height: h }]}>
      {!(up || shown) && <View style={styles.scroll} />}
      {(up || shown) && (
        <>
          {/* T45 (decision 0233): a labelled way down at the top right of the first row, as Escape lowers it. The row (the
              heading, then Done) is pinned above the settings' scroll, so Done is read right after the heading, level with
              it, and never scrolls away (tend walk-screen audit 35). */}
          <View testID={`${id}-head`} style={[styles.head, { paddingLeft: at.right, paddingRight: at.right }]}>
            <View style={styles.headText}>{props.heading}</View>
            <Pressable
              testID={`${id}-done`}
              accessibilityRole="button"
              accessibilityHint="Lowers the walk settings"
              onPress={() => {
                props.onUp(false);
                focusOn(summaryRef);
              }}
              style={({ pressed }) => [styles.done, pressed && styles.pressed]}
            >
              <Text style={styles.doneText}>Done</Text>
            </Pressable>
          </View>
          <ScrollView style={styles.scroll} contentContainerStyle={{ paddingTop: 6 }}>
            {props.children}
          </ScrollView>
        </>
      )}
      {/* The grip: the handle in the strip's top edge at rest, a thumb-tall strip pulled up. */}
      <View
        testID={`${id}-grip`}
        {...dragProps}
        // The summary below is the button for assistive tech; the grip is for the thumb.
        accessible={false}
        // Focusable, but not a tab stop: without it a touch on the handle's strip went to the map's canvas
        // beneath, and a finger could not lift the bar (the owner, Nov 4; mouse drags always worked).
        tabIndex={-1}
        importantForAccessibility="no-hide-descendants"
        style={[styles.grip, { height: GRIP_UP, paddingTop: up ? 12 : 3 }]}
      >
        {!props.hideHandle && <View style={styles.handle} />}
      </View>
      {/* Above the grip, but only its numbers and Start take a touch: the rest falls through to the grip. */}
      <View pointerEvents="box-none" style={[styles.foot, { paddingBottom: 10 + at.insets.bottom }]}>
        <View pointerEvents="box-none" style={styles.footInner}>
          {/* The numbers take hold of the bar too: a bigger target than the handle. */}
          <Summary ref={summaryRef} testID={`${id}-summary`} touch={{ ...dragProps, ...keys }} label={props.summaryLabel} tail={tail} up={up} locked={locked} toggle={toggle}>
            {props.summary}
          </Summary>
          {props.actions}
        </View>
      </View>
    </Animated.View>
  );
}

/**
 * The numbers' one button (audit 6). A label given as a function of the clock is read again each second, here alone, so
 * the name keeps step with the ticking text under it and the screen above is not re-rendered for it.
 */
const Summary = forwardRef<ComponentRef<typeof View>, {
  testID: string;
  touch: object;
  label: string | ((now: number) => string);
  tail: string;
  up: boolean;
  locked: boolean;
  toggle: () => void;
  children: ReactNode;
}>(function Summary(props, ref) {
  const ticks = typeof props.label === 'function';
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!ticks) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [ticks]);
  const said = typeof props.label === 'function' ? props.label(now) : props.label;
  const { toggle } = props;
  return (
    <View
      ref={ref}
      testID={props.testID}
      {...props.touch}
      focusable
      style={styles.summary}
      accessible
      accessibilityRole="button"
      accessibilityLabel={`${said}. ${props.tail}`}
      accessibilityState={{ expanded: props.up, disabled: props.locked }}
      accessibilityActions={[{ name: 'activate' }]}
      onAccessibilityAction={(e) => e.nativeEvent.actionName === 'activate' && toggle()}
    >
      {props.children}
    </View>
  );
});

const styles = StyleSheet.create({
  bar: {
    position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: theme.bg, borderTopWidth: 1, borderColor: theme.line,
    overflow: 'hidden', zIndex: 3,
  },
  scroll: { flex: 1 },
  grip: {
    position: 'absolute', top: 0, left: 0, right: 0, alignItems: 'center', justifyContent: 'flex-start', zIndex: 2,
    ...(Platform.OS === 'web' ? ({ userSelect: 'none', cursor: 'grab' } as object) : {}),
  },
  handle: { width: 36, height: 4, borderRadius: 2, backgroundColor: theme.edge },
  // The first row, from the grip down: the heading, and Done in ink at its right, as the reactions' Done (audit 35).
  head: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: GRIP_UP - 6, minHeight: 44 },
  headText: { flex: 1, minWidth: 0 },
  done: { minHeight: 44, minWidth: 44, paddingHorizontal: 12, alignItems: 'center', justifyContent: 'center' },
  doneText: { color: theme.ink, fontSize: 16, fontWeight: '700' },
  pressed: { opacity: 0.6 },
  // No fill of its own: the bar's, so the handle in the grip beneath shows through.
  foot: { paddingHorizontal: 16, paddingTop: 10, position: 'relative', zIndex: 3 },
  footInner: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, maxWidth: 640, width: '100%', alignSelf: 'center', minHeight: 48 },
  summary: { flexShrink: 1, minHeight: 48, justifyContent: 'center', ...(Platform.OS === 'web' ? ({ userSelect: 'none', cursor: 'grab' } as object) : {}) },
});
