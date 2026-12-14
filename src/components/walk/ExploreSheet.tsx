import { forwardRef, useEffect, useRef, useState, type ComponentRef } from 'react';
import { Animated, BackHandler, PanResponder, Platform, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { focusOn } from '../../lib/focus';
import { useReducedMotion } from '../../lib/motion';
import { MOTION } from '../../lib/motionTokens';
import { backDoes, cardClearRight, columnTop, fullTop, NO_RIDE, pillDisabled, pillWords, ride, rowHeight, sheetEdgeSlots, topClear, Z_ORDER } from '../../lib/atlas/sheet';
import { sheetRide } from '../../lib/atlas/sheetRide';
import { useExploreSheet, type ExploreSheetHost } from '../../lib/atlas/useExploreSheet';
import { AtlasCard } from '../atlas/AtlasCard';
import { AtlasCarousel } from '../atlas/AtlasCarousel';
import { AtlasTile } from '../atlas/AtlasTile';
import { YouAndAreaButton } from '../atlas/YouAndAreaButton';
import { Icon } from '../icons';
import { theme } from '../ui';
import type { ColumnSlot } from '../../lib/stackSlots';
import { CAP, useStackLayout } from './layout';

type PressableRef = ComponentRef<typeof Pressable>;

/** The pill's size: 44 pt tall, the chevron's mirror (XN1). */
const PILL_H = 44;
const NEW_FAM = { walks: 0, last: null };
/** A downward pull past this many px, or this fast, lowers the sheet (or closes its card). */
const PULL_PX = 80;
const PULL_VY = 0.8;

/**
 * The "Explore" pill (XN1): at the walk screen's top right, the chevron's mirror in the same row. Closed it is the chevron's white surface and
 * edge; raised, ink. A tap raises or lowers the sheet; it is `aria-expanded`, and spoken "Explore" or "Close Explore". Disabled only while the sheet
 * is down and a route, a gap's drawing or a stop holds the screen (J8).
 */
export const ExplorePill = forwardRef<PressableRef, { raised: boolean; held?: boolean; onPress: () => void; onLayoutWidth?: (w: number) => void }>(function ExplorePill(props, ref) {
  const words = pillWords(props.raised);
  const disabled = pillDisabled({ raised: props.raised, held: !!props.held });
  return (
    <Pressable
      ref={ref}
      testID="explore-pill"
      accessibilityRole="button"
      accessibilityLabel={words.label}
      accessibilityState={{ expanded: words.expanded, disabled }}
      // react-native-web reads aria-expanded, not accessibilityState's.
      aria-expanded={words.expanded}
      disabled={disabled}
      onPress={props.onPress}
      onLayout={props.onLayoutWidth ? (e) => props.onLayoutWidth?.(Math.round(e.nativeEvent.layout.width)) : undefined}
      style={({ pressed }) => [styles.pill, props.raised && styles.pillRaised, disabled && styles.dim, pressed && styles.pressed]}
    >
      <Icon name={words.icon} size={18} color={props.raised ? '#ffffff' : theme.ink} />
      <Text style={[styles.pillText, props.raised && styles.pillTextRaised]} numberOfLines={1}>Explore</Text>
    </Pressable>
  );
});

/** The pull's gesture, kept outside render (as `AtlasCard`'s is): what a let-go does is set by `sync`, never read from a ref. */
function createPull(drag: Animated.Value) {
  let done = () => {};
  const back = () => Animated.spring(drag, { toValue: 0, ...MOTION.spring, useNativeDriver: false }).start();
  const pan = PanResponder.create({
    onMoveShouldSetPanResponder: (_, g) => g.dy > 6 && g.dy > Math.abs(g.dx),
    onPanResponderTerminationRequest: () => false,
    onPanResponderMove: (_, g) => drag.setValue(Math.max(0, g.dy)),
    onPanResponderRelease: (_, g) => {
      if (g.dy > PULL_PX || g.vy > PULL_VY) {
        drag.setValue(0);
        done();
      } else back();
    },
    onPanResponderTerminate: back,
  });
  return { pan, sync: (fn: () => void) => { done = fn; } };
}

type SheetProps = Omit<ExploreSheetHost, 'fitPadding'> & {
  insetsTop: number;
  /** The top column's measured bottom (a navigation bar, the journey bar, a notice, the pill under them), or null: the full card's top clears it (XN14). */
  topColBottom: number | null;
  /** Walk me back and the compass drawn: with the frame button, the edge column's real top (`sheetEdgeSlots`), which the row's cap keeps below the pill's row (YA5). */
  edge: { back: boolean; turned: boolean };
  /** Lower the sheet: the pull, Back or Escape with no card open. */
  onClose: () => void;
};

/**
 * The Explore sheet (specs/explore-in-navigate, XN1-XN17): a sheet over the walk screen's own map, raised by the pill. It holds "Near you" and the
 * row of area cards at its row height (its content's, capped so the capture stack riding above it never meets the pill's row: the row scrolls
 * inside), and a tap on the selected card opens the area's card at full height. It exists only while raised, so nothing runs while it is down.
 */
export function ExploreSheet(props: SheetProps) {
  const at = useStackLayout();
  const { width, height } = useWindowDimensions();
  const reduced = useReducedMotion();
  const clear = topClear(props.insetsTop);
  // The row's height as laid out: the capture stack rides this far above the strip (XN5).
  const [rowH, setRowH] = useState(0);
  const { insetsTop, topColBottom, edge, onClose, ...host } = props;
  // The fit of you and the area pads its right side by the stack and the columns drawn (audit 2): your dot at the box's edge stays clear of them.
  const drawn: ColumnSlot[] = ['locate', 'frame', ...(edge.back ? (['back'] as const) : []), ...(edge.turned ? ([edge.back ? 'compass' : 'back'] as const) : [])];
  const ex = useExploreSheet({ ...host, fitPadding: { top: clear, right: 24 + CAP, bottom: rowH + 16, left: 24 }, bothRight: at.fitClearRight(drawn) });
  const full = !!ex.card;
  const cap = rowHeight({ contentH: Number.MAX_SAFE_INTEGER, screenH: height, barTop: at.barTop, topClear: clear, topColBottom, edgeSlots: sheetEdgeSlots({ frame: !!ex.youAndArea, back: edge.back, turned: edge.turned }) });

  const hasCard = !!ex.card;
  const footer = ex.footer;
  // The column's top rides with it, so no edge slot stands over a notice or a navigation bar (you-and-the-area audit 1).
  const colTop = columnTop({ topClear: clear, topColBottom });
  useEffect(() => {
    sheetRide.set({ ...ride({ raised: true, card: hasCard, rowH, footer }), top: colTop });
  }, [hasCard, rowH, footer, colTop]);
  useEffect(() => () => sheetRide.set(NO_RIDE), []);

  // In: one spring from below (none with reduced motion); out: the host unmounts it at once.
  const [slide] = useState(() => new Animated.Value(reduced ? 0 : 1));
  const [drag] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (reduced) return;
    Animated.spring(slide, { toValue: 0, ...MOTION.spring, useNativeDriver: false }).start();
  }, [slide, reduced]);

  // The pull: a downward drag on the grip or the header follows the finger; let go far enough or fast enough, it lowers the sheet, or closes its
  // card at full height; short of it, it springs back. A tap on the header is not taken (the drag starts past 6 px).
  const [pull] = useState(() => createPull(drag));
  useEffect(() => {
    pull.sync(() => (hasCard ? ex.closeCard() : onClose()));
  }, [pull, hasCard, ex, onClose]);

  // Back and Escape lower the sheet while it is in front; with a card open the card's own handler closes it first (`backDoes`).
  const closing = backDoes({ raised: true, card: ex.card ? ex.card.area.key : null }) === 'lower' && props.focused;
  useEffect(() => {
    if (!closing) return;
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      onClose();
      return true;
    });
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    if (Platform.OS === 'web' && typeof window !== 'undefined') window.addEventListener('keydown', onKey);
    return () => {
      back.remove();
      if (Platform.OS === 'web' && typeof window !== 'undefined') window.removeEventListener('keydown', onKey);
    };
  }, [closing, onClose]);

  // Raising moves focus into the sheet, to its name; the host gives it back to the pill as it lowers.
  const nameRef = useRef<ComponentRef<typeof Text>>(null);
  useEffect(() => {
    const t = setTimeout(() => focusOn(nameRef), 60);
    return () => clearTimeout(t);
  }, []);

  const translateY = Animated.add(drag, slide.interpolate({ inputRange: [0, 1], outputRange: [0, 360] }));
  const top = full ? fullTop({ insetsTop, topColBottom }) : undefined;
  const clearRight = cardClearRight({ right: at.right, cap: CAP });

  const row = ex.shown.length ? (
    <AtlasCarousel
      items={ex.shown}
      selected={ex.selected}
      width={width}
      reduced={reduced}
      label={ex.words.label}
      onSettle={ex.select}
      renderCard={(l, isSel) => (
        // No foot of Walk there and Open in Maps on a tile, and no "See its neighborhoods": a town's page is slice 2's (the canvas draws neither).
        <AtlasTile listed={l} fam={ex.famOf.get(l.area.key) ?? NEW_FAM} selected={isSel} onPress={ex.onCard} />
      )}
    />
  ) : (
    <View style={styles.empty} testID="explore-sheet-empty" accessibilityLiveRegion="polite">
      <Text style={styles.emptyText}>{ex.status}</Text>
    </View>
  );

  return (
    <>
    <Animated.View
      testID="explore-sheet"
      accessibilityLabel="Explore"
      style={[styles.frame, { bottom: at.barTop }, full ? { top } : { maxHeight: cap }, { transform: [{ translateY }] }]}
      onLayout={(e) => {
        if (!full) setRowH(Math.round(e.nativeEvent.layout.height));
      }}
    >
      <View {...pull.pan.panHandlers} testID="explore-sheet-pull">
        <View style={styles.grip}><View style={styles.handle} /></View>
        {!full && (
          <View style={styles.header}>
            <Text ref={nameRef} style={styles.title} accessibilityRole="header" testID="explore-sheet-title" {...{ tabIndex: -1 }}>Near you</Text>
            <Text style={styles.subtitle} numberOfLines={1} testID="explore-sheet-subtitle">{ex.words.subtitle}</Text>
          </View>
        )}
      </View>
      {ex.cardProps ? (
        <AtlasCard key={ex.cardProps.area.key} {...ex.cardProps} layout={{ kind: 'inline', clearRight }} />
      ) : (
        <ScrollView style={styles.rowScroll} contentContainerStyle={styles.rowContent} testID="explore-sheet-row" nestedScrollEnabled>
          {row}
        </ScrollView>
      )}
    </Animated.View>
    {/* "Show you and <the area>" (YA1): the lowest free slot above the stack, over the sheet as the stack is; not at full height. */}
    {ex.youAndArea && (
      <YouAndAreaButton {...ex.youAndArea} bottom={at.edgeBottom('frame')} right={at.edgeRightOf('frame')} zIndex={Z_ORDER.aboveSheet} />
    )}
    </>
  );
}

const styles = StyleSheet.create({
  frame: {
    position: 'absolute', left: 0, right: 0, zIndex: Z_ORDER.sheet, backgroundColor: theme.surface, overflow: 'hidden',
    borderTopLeftRadius: 16, borderTopRightRadius: 16,
    shadowColor: '#000', shadowOpacity: 0.12, shadowRadius: 16, shadowOffset: { width: 0, height: -4 }, elevation: 8,
  },
  grip: { minHeight: 21, paddingTop: 8, alignItems: 'center' },
  handle: { width: 36, height: 5, borderRadius: 3, backgroundColor: '#c9c5bd' },
  header: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 4 },
  title: { fontSize: 22, fontWeight: '800', color: theme.ink },
  subtitle: { fontSize: 13, color: theme.muted },
  rowScroll: { flexGrow: 0, flexShrink: 1, minHeight: 0 },
  rowContent: { paddingTop: 8, paddingBottom: 12 },
  empty: { marginHorizontal: 16, backgroundColor: theme.surface, borderRadius: 16, borderWidth: 1, borderColor: theme.line, padding: 16, alignItems: 'center' },
  emptyText: { fontSize: 15, color: theme.muted, textAlign: 'center' },
  pill: {
    height: PILL_H, minWidth: PILL_H, paddingHorizontal: 16, borderRadius: PILL_H / 2, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    backgroundColor: theme.surface, borderWidth: 1, borderColor: theme.edge,
    shadowColor: '#000', shadowOpacity: 0.15, shadowRadius: 4, shadowOffset: { width: 0, height: 1 }, elevation: 3,
  },
  pillRaised: { backgroundColor: theme.ink, borderColor: theme.ink },
  pillText: { fontSize: 15, fontWeight: '600', color: theme.ink },
  pillTextRaised: { color: '#ffffff' },
  dim: { opacity: 0.5 },
  pressed: { opacity: 0.8 },
});
