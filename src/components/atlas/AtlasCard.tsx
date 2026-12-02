import type React from 'react';
import { START_FAR_HINT, START_NOW_LABEL, startFarLine } from '../../lib/outing/journeyWords';
import { travelMode } from '../../lib/nav/handoff';
import { useEffect, useRef, useState } from 'react';
import {
  Animated, BackHandler, PanResponder, Platform, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions,
  type NativeScrollEvent, type NativeSyntheticEvent, type PanResponderGestureState,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  distanceWords, familiarityWords, KIND_GROUPS, kindsHeading, marksExplained, SIGHTS_LINE,
  type AtlasArea, type Familiarity,
} from '../../lib/atlas/atlas';
import type { CategoryId } from '../../lib/discovery/types';
import { atlasTileId } from '../../lib/atlas/focusOrder';
import { focusOn, useFocusReturn, useFocusSwap, useFocusTrap } from '../../lib/focus';
import { useReducedMotion } from '../../lib/motion';
import { MOTION } from '../../lib/motionTokens';
import { ATLAS_RULES, walkViaLine } from '../../lib/atlas/atlas';
import { cardCanOpenInMaps, rowActions } from '../../lib/atlas/mapsButton';
import { STOREFRONTS_WHAT } from '../../lib/layers/registry';
import { COMPLEX_TARGET_MIN, SEE_MORE, SEE_MORE_LABEL } from '../../lib/complexes/lines';
import { useAreaWords } from '../../lib/walk/useAreaWords';
import { BACK_TO_ROW } from '../../lib/atlas/sheet';
import { hideTabs } from '../../lib/tabsHidden';
import type { LngLat } from '../../lib/types';
import { COLORS, HOTSPOT } from '../map/types';
import { Icon } from '../icons';
import { OpenInMapsButton, type MapsTarget } from '../OpenInMapsButton';
import { useDistance } from '../../lib/useUnits';
import { Button, theme } from '../ui';
import { foundRows } from '../../lib/discovery/subtypes';
import { KIND_COLOR, KIND_ICON_OF } from './kinds';
import { KindRow } from './KindStrip';
import { MiniMap } from './MiniMap';

/** SG3: on the web, "What's here" is a level-2 heading and its groups level 3 (react-native-web makes a bare header an h1). */
const WHATS_HERE_LEVEL = { 'aria-level': 2 } as object;
const GROUP_LEVEL = { 'aria-level': 3 } as object;

const lastWords = (t: number | null) =>
  t ? new Date(t).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : null;
const minutesFrom = (m: number, fmt: (m: number) => string) => distanceWords(m, false, fmt).replace(/ walk$/, '').replace(/ away$/, '');

/** Where the card sits: a sheet over a phone's screen, or a panel beside the map on a wide one. */
export type CardLayout =
  | { kind: 'sheet'; screenH: number }
  | { kind: 'side'; width: number; height: number }
  // Inside a host that frames it (the walk screen's Explore sheet, specs/explore-in-navigate): it fills the host, with no scrim, no pull, no folded tabs and
  // no focus trap of its own, and its body and footer keep `clearRight` px clear of what floats over the host's right edge (the capture stack).
  | { kind: 'inline'; clearRight: number };

/** Pulled this far down (a share of the screen), or flung down, a let-go closes the drawer; short of it, it snaps back. */
const CLOSE_AT = 0.3;
const FLING_VY = 1;
/** A pull from the content starts only once it is clearly downward, not a tap or a sideways wobble. */
const PULL_START = 8;
/** tend explore audit 16: narrower than this, the far question's choices stack full width (at 320 "When I get there" wrapped). */
const ASK_STACK_W = 360;

type Pan = ReturnType<typeof PanResponder.create>;

/**
 * An area's card (AT8, atlas round 3): the larger picture, the eight kinds in
 * words and dots, how the marks work, storefront streets, what you found, the areas next door, and Walk to, always in
 * sight in a footer. On a phone it is a full-screen drawer over the tabs, which
 * fold away while it is open; on a wide screen a panel beside the map. ✕, Back
 * and Escape close it, and so does a pull down: from the handle or header at any
 * time, from the content only when it is scrolled to the top. The drawer follows
 * the finger, and a let-go past a third of the screen (or a fling) completes the
 * close, else it springs back. Never a Modal, so nothing stacks on iOS.
 */
export function AtlasCard(props: {
  area: AtlasArea;
  parent: string | null;
  distanceM: number;
  /** FL12: a looked card with no fresh fix of yours says no distance. */
  unplaced?: boolean;
  /** While looking, a distance is yours, said so (free-look ui 3). */
  fromYou?: boolean;
  here: boolean;
  fam: Familiarity;
  walked: Set<string>;
  /** The card's picture draws these as "?"; empty while Places is off (PL4). The card lists none (decision 0230). */
  waiting: { category: CategoryId; at: LngLat }[];
  finds: { name: string; category: CategoryId; at: LngLat; generic?: boolean }[];
  you: LngLat | null;
  nextDoor: { area: AtlasArea; distanceM: number }[];
  walkTo: { at: LngLat; label: string; via: string | null } | null;
  /** SF2, SF3: the area's storefront streets, nearest you first (`storefrontsOf`); `walkable` is whether navigation will route from where you are. */
  storefronts: { label: string; at: LngLat | null; walkable: boolean }[];
  /** CX4: this area's complexes (the nearest few, then "See more" for the rest), or null; `walkable` is whether navigation will route from where you are. */
  complexSection?: (expanded: boolean) => { title: string; rows: { id: string; name: string; word: string; at: LngLat; label: string; walkable: boolean }[]; more: boolean } | null;
  starting: boolean;
  /** DO6 (amending DW14): past what can be walked (N5), the footer asks Start now or When I get there. */
  farOff?: boolean;
  /** DO7: Start now for a place past what can be walked: the outing begins here, the place ahead. */
  onStartFar?: (at: LngLat, label: string) => void;
  /** DW2, DW5: whether Walk to a place asks Walk now or When I get there first (decision 0121). */
  askFirst?: (at: LngLat) => boolean;
  /** DW3: When I get there: the place is kept for Navigate's Start; no walk starts. */
  onLater?: (at: LngLat, label: string) => void;
  onWalk: () => void;
  onWalkAt: (at: LngLat, label: string) => void;
  /** OM4: Open in Maps for a place on this card, at any distance: the footer, the storefront and complex rows. */
  onMaps?: (t: MapsTarget) => void;
  /** OM7: a tile's Walk there past 2 km opens the card with the far question already showing. */
  askOnOpen?: boolean;
  /** Called once the card has opened asking, so the screen forgets the request. */
  onAsked?: () => void;
  /** WP1: a kind's "Suggest a walk" button opens the walk planner for it; with none (the Explore sheet's first slice) a kind's row is no button. */
  onPlan?: (kind: CategoryId) => void;
  /** The footer's height as it is drawn, for a host that rides something over it (the walk screen's pills over the sheet's card). */
  onFooterHeight?: (h: number) => void;
  /** The walk planner is open over the card: its Back and Escape are the planner's, and the card stays as it was (tend explore 4). */
  covered?: boolean;
  onPick: (key: string) => void;
  onClose: () => void;
  /**
   * Measured by the screen, in pixels: Safari on iPhone left a card sized by
   * percent and insets at its header's height, its body gone (Nov 3).
   */
  layout: CardLayout;
}) {
  const { area, fam, layout } = props;
  // Distances in the units setting's terms, bound to them so a switch builds each line again (QL16, tend map 23).
  const { distance: fmt } = useDistance();
  // How the area treats someone on foot (WK11): words only, read when the card opens.
  const onFoot = useAreaWords(area.at, ATLAS_RULES.ringM, true);
  const p = area.profile;
  const [how, setHow] = useState(false);
  // CX4: "See more" lists the rest of the area's complexes; the card is keyed by its area, so this starts closed on each.
  const [moreComplexes, setMoreComplexes] = useState(false);
  const reduced = useReducedMotion();
  // DW2: Walk to a far place asks first, in the footer; Back and Escape close the question before the card.
  const [asking, setAsking] = useState<{ at: LngLat; label: string; now: () => void } | null>(() => (props.askOnOpen && props.walkTo ? { at: props.walkTo.at, label: props.walkTo.label, now: props.onWalk } : null));
  const close = useRef(props.onClose);
  useEffect(() => {
    close.current = asking ? () => setAsking(null) : props.onClose;
  }, [props.onClose, asking]);
  const walkTo = (at: LngLat, label: string, now: () => void) => {
    if (props.askFirst?.(at)) setAsking({ at, label, now });
    else now();
  };
  useEffect(() => {
    if (props.askOnOpen) props.onAsked?.();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const covered = useRef(!!props.covered);
  useEffect(() => {
    covered.current = !!props.covered;
  }, [props.covered]);
  useEffect(() => {
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      if (covered.current) return false;
      close.current();
      return true;
    });
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && !covered.current && close.current();
    if (Platform.OS === 'web' && typeof window !== 'undefined') window.addEventListener('keydown', onKey);
    return () => {
      back.remove();
      if (Platform.OS === 'web' && typeof window !== 'undefined') window.removeEventListener('keydown', onKey);
    };
  }, []);
  // Closing the card gives focus back to what opened it, the row's tile (tend explore 27): read before it moves into the card.
  // The tile of the area it shows comes first: a card opened through Next door gives it to that area's tile, the one
  // selected, never the first area's (tend explore audit 40).
  useFocusReturn(atlasTileId(area.key));
  // Focus moves into the card as it opens, so a screen reader and a keyboard start at its name.
  const nameRef = useRef<React.ComponentRef<typeof Text>>(null);
  useEffect(() => {
    const t = setTimeout(() => focusOn(nameRef), 60);
    return () => clearTimeout(t);
  }, []);

  // tend explore 27: the far question takes focus on Walk now as it replaces the Walk to pressed, and gives it back on Not
  // now (to a row's Walk to, still there, or to the footer's, drawn again).
  const nowRef = useRef<React.ComponentRef<typeof Button>>(null);
  const walkRef = useRef<React.ComponentRef<typeof Button>>(null);
  useFocusSwap(asking != null, nowRef, walkRef);

  const insets = useSafeAreaInsets();
  // tend explore audit 16: under this width the question's two choices stack full width, so neither label wraps.
  const narrow = useWindowDimensions().width < ASK_STACK_W;
  const sheet = layout.kind === 'sheet';
  const inline = layout.kind === 'inline';
  const clearRight = layout.kind === 'inline' ? layout.clearRight : 0;
  const screenH = sheet ? layout.screenH : 0;
  // tend explore 27: full screen, the card keeps Tab inside it on the web; the planner over it keeps its own.
  const frameRef = useRef<React.ComponentRef<typeof Animated.View>>(null);
  useFocusTrap(frameRef, sheet && !props.covered);
  // The tabs fold away while the drawer is up, and come back when it goes (however it goes).
  useEffect(() => {
    if (!sheet) return;
    return hideTabs();
  }, [sheet]);

  // How far down the drawer is: 0 is full screen. It slides up as it opens and follows a pull down.
  const [offset] = useState(() => new Animated.Value(screenH));
  const [pull] = useState(() => createPull(offset));
  useEffect(() => {
    pull.sync({ screenH, reduced, onClose: props.onClose });
  }, [pull, screenH, reduced, props.onClose]);
  useEffect(() => {
    const detach = pull.attach();
    if (sheet) pull.snapBack();
    return detach;
  }, [sheet, pull]);
  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => pull.setScroll(e.nativeEvent.contentOffset.y);
  const pullProps = sheet ? pull.handle.panHandlers : {};

  const level = area.level === 'neighborhood' ? 'Neighborhood' : 'Town';
  const last = lastWords(fam.last);
  const frameStyle = layout.kind === 'sheet'
    ? [styles.sheet, {
        transform: [{ translateY: offset }],
        // Square at rest; the corners round as it is pulled away.
        borderTopLeftRadius: offset.interpolate({ inputRange: [0, 40], outputRange: [0, 22], extrapolate: 'clamp' }),
        borderTopRightRadius: offset.interpolate({ inputRange: [0, 40], outputRange: [0, 22], extrapolate: 'clamp' }),
      }]
    : layout.kind === 'inline'
      ? styles.inlineFrame
      : [styles.side, { width: layout.width, height: layout.height }];
  return (
    <View style={inline ? styles.inlineRoot : [StyleSheet.absoluteFill, styles.over]} pointerEvents="box-none">
      {/* Behind the drawer: dims the tab beneath as the drawer is pulled away, so the close reads as progress. */}
      {layout.kind === 'sheet' && (
        <Animated.View
          pointerEvents="none"
          style={[styles.scrim, { opacity: offset.interpolate({ inputRange: [0, Math.max(1, screenH)], outputRange: [1, 0], extrapolate: 'clamp' }) }]}
          testID="atlas-scrim"
        />
      )}
      <Animated.View ref={frameRef} style={frameStyle} testID="atlas-card" accessibilityViewIsModal={!inline}>
        <View {...pullProps} testID="atlas-card-pull">
          {layout.kind === 'sheet' && (
            <View style={[styles.grip, { paddingTop: insets.top }]} accessibilityLabel="Pull down to close" testID="atlas-card-grip">
              <View style={styles.handle} />
            </View>
          )}
        <View style={styles.head}>
          <View style={styles.headText}>
            <Text style={styles.eyebrow}>{props.parent ? `${level} · ${props.parent}` : level}</Text>
            <Text ref={nameRef} style={styles.name} accessibilityRole="header" testID="atlas-card-name" {...{ tabIndex: -1 }}>{area.name}</Text>
            <View style={styles.youRow}>
              {fam.walks ? <Icon name="footsteps-outline" size={14} color={COLORS.trace} /> : null}
              <Text style={[styles.you, fam.walks ? styles.known : null]}>
                {familiarityWords(fam)}{last ? ` · last ${last}` : ''}
              </Text>
              {props.unplaced ? null : <Text style={styles.muted}> · {props.fromYou ? distanceWords(props.distanceM, props.here, fmt).replace(/ away$/, ' from you') : distanceWords(props.distanceM, props.here, fmt)}</Text>}
            </View>
          </View>
          <Pressable testID="atlas-card-close" accessibilityRole="button" accessibilityLabel={inline ? BACK_TO_ROW : 'Close'} onPress={props.onClose} style={styles.close}>
            <Icon name="close" size={20} color={theme.ink} />
          </Pressable>
        </View>
        </View>
        <View style={styles.scroll} {...(sheet ? pull.body.panHandlers : {})}>
        <ScrollView style={styles.scrollInner} contentContainerStyle={[styles.body, inline && { paddingRight: clearRight }]} onScroll={onScroll} scrollEventThrottle={16}>
          <View style={styles.bigMap}>
            <MiniMap area={area} walked={props.walked} waiting={props.waiting} finds={props.finds} here={props.here ? props.you : null} />
          </View>

          {/* UF13: what the ground is like for someone on foot, in words. Shown only once there are words (never a "Reading" that
              vanishes, layers audit 9), and for a town said of the ground around its centre, as "What's here" is. */}
          {onFoot.words && (
            <View style={styles.sec} testID="atlas-onfoot">
              <Text style={styles.secTitle} accessibilityRole="header">{area.level === 'town' ? 'On foot · around its centre' : 'On foot'}</Text>
              <Text style={styles.onFoot} testID="atlas-onfoot-words">{onFoot.words}</Text>
              <Text style={styles.muted}>From OpenStreetMap and Overture.</Text>
            </View>
          )}

          {/* AG3: a ring the map knows almost nothing about says nothing about its kinds. */}
          {!p?.thin && (
            <View style={styles.sec} testID="atlas-kinds">
              <View style={styles.secHead}>
                <Text style={styles.secTitle} accessibilityRole="header" {...WHATS_HERE_LEVEL}>
                  {kindsHeading(area.level, p)}
                </Text>
                <Pressable testID="atlas-how" accessibilityRole="button" accessibilityState={{ expanded: how }} onPress={() => setHow((v) => !v)} style={styles.howBtn}>
                  <Icon name="information-circle-outline" size={16} color={theme.ink} />
                  <Text style={styles.howText}>How the marks work</Text>
                </Pressable>
              </View>
              {how && (
                <View style={styles.explain} testID="atlas-how-panel">
                  {marksExplained(p).map((line) => <Text key={line} style={styles.explainText}>{line}</Text>)}
                </View>
              )}
              {p ? (
                // SG1, SG3, SG4 (decision 0200): the kinds under Sights, then Local life; both headings even when a group is all none.
                KIND_GROUPS.map((g) => (
                  <View key={g.id} style={styles.group}>
                    <Text style={styles.groupTitle} accessibilityRole="header" testID={`atlas-group-${g.id}`} {...GROUP_LEVEL}>{g.label}</Text>
                    {g.id === 'sights' && <Text style={styles.groupLine} testID="atlas-sights-line">{SIGHTS_LINE}</Text>}
                    {g.kinds.map((c) => (
                      <KindRow key={c} kind={c} step={p.steps[c]} testID={`atlas-kind-${c}`} onPress={p.steps[c] && props.onPlan ? () => props.onPlan?.(c) : undefined} />
                    ))}
                  </View>
                ))
              ) : (
                <Text style={styles.muted}>Reading this area…</Text>
              )}
            </View>
          )}

          {/* TP3: a town wider than one read takes says it covers part of it. */}
          {p?.partial && <Text style={styles.muted} testID="atlas-partial">Covers part of the town: the middle of it, around its point.</Text>}

          {/* SF2, SF3: the area's storefront streets, one list, nearest you first, each with Walk to where it can be walked to. */}
          {props.storefronts.length > 0 && (
            <View style={styles.sec}>
              <Text style={styles.secTitle} accessibilityRole="header">Storefronts</Text>
              {/* storefronts ui 2: what counts, in the layer tip's own words, so "Shops" above and this list never read as one thing. */}
              <Text style={styles.muted} testID="atlas-storefronts-what">{STOREFRONTS_WHAT}</Text>
              <View testID="atlas-storefronts">
                {props.storefronts.map((b) => {
                  const at = b.at;
                  return (
                    <View key={b.label} style={styles.pocket} testID="atlas-storefront">
                      <View style={styles.storefrontText}>
                        <View style={styles.storefrontName}>
                          <View style={styles.storefrontLine} />
                          <Text style={styles.pocketName} numberOfLines={2}>{b.label}</Text>
                        </View>
                        {/* OM4, OM9 (ui 2): Walk to and Open in Maps together under the name, Walk to first. */}
                        <View style={styles.rowActionsLine}>
                          {rowActions({ walkable: b.walkable }).walk && at ? (
                            <Pressable testID="atlas-storefront-walk" accessibilityRole="button" accessibilityLabel={`Walk to ${b.label}`} onPress={() => walkTo(at, b.label, () => props.onWalkAt(at, b.label))} style={styles.rowWalk}>
                              <Text style={styles.howText}>Walk to</Text>
                            </Pressable>
                          ) : null}
                          {props.onMaps && at ? <OpenInMapsButton testID="atlas-storefront-maps" variant="link" target={{ at, label: b.label, kind: 'area' }} onOpen={props.onMaps} /> : null}
                        </View>
                      </View>
                    </View>
                  );
                })}
              </View>
            </View>
          )}

          {/* CX4-CX6: the area's complexes, nearest first, the kind as a word, never a number; "See more" lists the rest. */}
          {(() => {
            const cx = props.complexSection?.(moreComplexes) ?? null;
            if (!cx) return null;
            return (
              <View style={styles.sec}>
                <Text style={styles.secTitle} accessibilityRole="header">{cx.title}</Text>
                <View testID="atlas-complexes">
                  {cx.rows.map((r) => (
                    <View key={r.id} style={styles.complexRow} testID="atlas-complex">
                      <View style={styles.complexText}>
                        <Text style={styles.pocketName}>{r.name}</Text>
                        <Text style={styles.muted}>{r.word}</Text>
                        {/* OM4, OM9 (ui 2): Walk to and Open in Maps together under the name, Walk to first. */}
                        <View style={styles.rowActionsLine}>
                          {rowActions({ walkable: r.walkable }).walk ? (
                            <Pressable testID="atlas-complex-walk" accessibilityRole="button" accessibilityLabel={`Walk to ${r.name}`} onPress={() => walkTo(r.at, r.name, () => props.onWalkAt(r.at, r.name))} style={styles.rowWalk}>
                              <Text style={styles.howText}>Walk to</Text>
                            </Pressable>
                          ) : null}
                          {props.onMaps ? <OpenInMapsButton testID="atlas-complex-maps" variant="link" target={{ at: r.at, label: r.name, kind: 'area' }} onOpen={props.onMaps} /> : null}
                        </View>
                      </View>
                    </View>
                  ))}
                  {cx.more ? (
                    <Pressable testID="atlas-complexes-more" accessibilityRole="button" accessibilityLabel={SEE_MORE_LABEL} onPress={() => setMoreComplexes(true)} style={styles.complexMore}>
                      <Text style={styles.howText}>{SEE_MORE}</Text>
                    </Pressable>
                  ) : null}
                </View>
              </View>
            );
          })()}

          {props.finds.length > 0 && (
            <View style={styles.sec}>
              <Text style={styles.secTitle} accessibilityRole="header">Found</Text>
              <View testID="atlas-found">
                {/* SP21: unnamed finds of one type are one row in the plural, never a column of the same word. */}
                {foundRows(props.finds).map((f, i) => (
                  <View key={`${f.name}-${i}`} style={styles.found}>
                    <Icon name={KIND_ICON_OF[f.category]} size={18} color={KIND_COLOR[f.category]} />
                    <Text style={styles.foundName}>{f.name}</Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          {props.nextDoor.length > 0 && (
            <View style={styles.sec}>
              <Text style={styles.secTitle} accessibilityRole="header">Next door</Text>
              <View style={styles.chips}>
                {props.nextDoor.map((n) => {
                  // Measured from this area, so it says so (atlas round 3).
                  const from = `${minutesFrom(n.distanceM, fmt)} from ${area.name}`;
                  return (
                    <Pressable key={n.area.key} testID="atlas-next-door" accessibilityRole="button" onPress={() => props.onPick(n.area.key)} style={styles.nb}
                      accessibilityLabel={`${n.area.name}, ${from}`}>
                      <Text style={styles.nbName}>{n.area.name}</Text>
                      <Text style={styles.muted}>{from}</Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          )}
        </ScrollView>
        </View>

        {/* The card's main step stays in sight (atlas round 3): never at the end of a scroll. */}
        <View
          style={[styles.footer, sheet && { paddingBottom: 16 + insets.bottom }, inline && { paddingRight: clearRight }]}
          testID="atlas-footer"
          onLayout={props.onFooterHeight ? (e) => props.onFooterHeight?.(e.nativeEvent.layout.height) : undefined}
        >
          {props.here ? (
            // A status, not a link (tend explore 10, decision 0172): in ink, the page's heading staying the town; in regular weight,
            // so it never looks like a text button (tend explore audit 17).
            <Text style={[styles.hereLine, styles.you, styles.hereStatus]}>You’re in {area.name}</Text>
          ) : asking ? (
            // DW2: Walk now starts as Walk to always did; When I get there keeps the place for Navigate's Start (DW3).
            <>
              {/* tend explore 11 (decision 0172, O2): the question's way out is a quiet "Not now" in words, not a second close
                  button; it names what it asks about only when that is not the card's own area, which the header names.
                  tend explore audit 16: "Not now" comes after the choices, centred, as a dismissive action goes last. */}
              {asking.label === area.name ? null : <Text style={styles.askTitle} numberOfLines={1} accessibilityRole="header">{asking.label}</Text>}
              <View style={[styles.askRow, narrow && styles.askStack]}>
                <Button ref={nowRef} testID="atlas-walk-now" label={START_NOW_LABEL} busy={props.starting} busyLabel="Starting…" style={narrow ? null : styles.askBtn}
                  onPress={() => {
                    const go = asking.now;
                    setAsking(null);
                    go();
                  }} />
                {props.onLater ? (
                  <Button testID="atlas-walk-later" variant="secondary" label="When I get there" style={narrow ? null : styles.askBtn}
                    accessibilityHint="Keeps it on Navigate. The walk starts when you tap Start."
                    onPress={() => {
                      const a = asking;
                      setAsking(null);
                      props.onLater?.(a.at, a.label);
                    }} />
                ) : null}
              </View>
              <Button testID="atlas-walk-cancel" variant="ghost" label="Not now" onPress={() => setAsking(null)} style={styles.askClose} />
            </>
          ) : props.walkTo && props.farOff ? (
            // DO6 (amending DW14): too far to walk, not too far to go: the same question as any far place. Start now begins the
            // outing where you are, with the place ahead and no way on foot (DO7).
            <>
              {/* Audit (drive-in-the-outing audit 2): what Start now does is said on the card's face, as the outing page says it. */}
              {props.onStartFar ? <Text style={styles.via} testID="atlas-start-far-line">{startFarLine(props.walkTo.label)}</Text> : null}
              <View style={[styles.askRow, narrow && styles.askStack]}>
                {props.onStartFar ? (
                  <Button testID="atlas-start-far" label={START_NOW_LABEL} busy={props.starting} busyLabel="Starting…" style={narrow ? null : styles.askBtn}
                    accessibilityHint={START_FAR_HINT}
                    onPress={() => props.walkTo && props.onStartFar?.(props.walkTo.at, props.walkTo.label)} />
                ) : null}
                {props.onLater ? (
                  <Button testID="atlas-walk-later" variant={props.onStartFar ? 'secondary' : undefined} label="When I get there" style={narrow ? null : styles.askBtn}
                    accessibilityHint="Keeps it on Navigate. The walk starts when you tap Start."
                    onPress={() => props.walkTo && props.onLater?.(props.walkTo.at, props.walkTo.label)} />
                ) : null}
              </View>
              {props.onMaps && cardCanOpenInMaps({ here: !!props.here, asking: false }) ? <OpenInMapsButton testID="atlas-card-maps" variant="button" target={{ at: props.walkTo.at, label: props.walkTo.label, kind: 'area', mode: travelMode(props.distanceM ?? null) }} onOpen={props.onMaps} style={styles.mapsFoot} /> : null}
            </>
          ) : props.walkTo && inline ? (
            // Inside the Explore sheet (Full-card.dc.html): Walk to and Open in Maps side by side, 48 high, the words of the way under them.
            <>
              <View style={styles.footRow}>
                <Button ref={walkRef} testID="atlas-walk" label={`Walk to ${props.walkTo.label}`} onPress={() => props.walkTo && walkTo(props.walkTo.at, props.walkTo.label, props.onWalk)} busy={props.starting} busyLabel="Starting…" style={styles.footBtn} />
                {props.onMaps && cardCanOpenInMaps({ here: !!props.here, asking: false }) ? <OpenInMapsButton testID="atlas-card-maps" variant="button" target={{ at: props.walkTo.at, label: props.walkTo.label, kind: 'area', mode: travelMode(props.distanceM ?? null) }} onOpen={props.onMaps} style={styles.footBtn} /> : null}
              </View>
              {props.walkTo.via ? <Text style={styles.via} testID="atlas-walk-via">{walkViaLine(props.walkTo.via)}</Text> : null}
            </>
          ) : props.walkTo ? (
            <>
              <Button ref={walkRef} testID="atlas-walk" label={`Walk to ${props.walkTo.label}`} onPress={() => props.walkTo && walkTo(props.walkTo.at, props.walkTo.label, props.onWalk)} busy={props.starting} busyLabel="Starting…" tall />
              {props.walkTo.via ? <Text style={styles.via} testID="atlas-walk-via">{walkViaLine(props.walkTo.via)}</Text> : null}
              {props.onMaps && cardCanOpenInMaps({ here: !!props.here, asking: false }) ? <OpenInMapsButton testID="atlas-card-maps" variant="button" target={{ at: props.walkTo.at, label: props.walkTo.label, kind: 'area', mode: travelMode(props.distanceM ?? null) }} onOpen={props.onMaps} style={styles.mapsFoot} /> : null}
            </>
          ) : (
            <Text style={[styles.muted, styles.hereLine]}>Too far to walk from here</Text>
          )}
        </View>
      </Animated.View>
    </View>
  );
}

/**
 * The pull-down gesture, kept in one object so its state (the scroll offset, where the drawer is, the
 * latest props) lives outside render. The handle and header's pan takes every touch; the content's takes
 * the touch from the ScrollView only when the content is at the top and the move is clearly downward (so a
 * swipe up, or any scroll mid-list, is left alone).
 */
function createPull(offset: Animated.Value) {
  let scrollY = 0;
  let at = 0;
  let ctx = { screenH: 0, reduced: false, onClose: () => {} };
  const snapBack = () => {
    if (ctx.reduced) offset.setValue(0);
    else Animated.spring(offset, { toValue: 0, ...MOTION.spring, useNativeDriver: false }).start();
  };
  const pan = (fromBody: boolean): Pan => {
    let start = 0;
    const finish = (g: PanResponderGestureState) => {
      const far = at > ctx.screenH * CLOSE_AT;
      // Only a pull still going down closes: one that turned back up snaps back, however far it went.
      const fling = g.vy > FLING_VY && at > 24;
      if (!(far && g.vy >= 0) && !fling) return snapBack();
      if (ctx.reduced) return ctx.onClose();
      Animated.timing(offset, { toValue: ctx.screenH, duration: MOTION.base, useNativeDriver: false }).start(ctx.onClose);
    };
    return PanResponder.create({
      onStartShouldSetPanResponder: () => !fromBody,
      onMoveShouldSetPanResponder: () => !fromBody,
      onMoveShouldSetPanResponderCapture: (_, g) => fromBody && scrollY <= 0 && g.dy > PULL_START && g.dy > Math.abs(g.dx) * 1.5,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (_, g) => {
        offset.stopAnimation();
        start = g.dy;
      },
      // Never above full screen: pulling back up past where the pull began holds at the top, it doesn't close.
      onPanResponderMove: (_, g) => offset.setValue(Math.max(0, g.dy - start)),
      onPanResponderRelease: (_, g) => finish(g),
      onPanResponderTerminate: (_, g) => finish(g),
    });
  };
  return {
    handle: pan(false),
    body: pan(true),
    snapBack,
    setScroll: (y: number) => {
      scrollY = y;
    },
    sync: (next: typeof ctx) => {
      ctx = next;
    },
    /** Starts following the drawer's position; returns the stop (an effect's cleanup, so a re-run restarts it). */
    attach: () => {
      const id = offset.addListener(({ value }) => {
        at = value;
      });
      return () => offset.removeListener(id);
    },
  };
}

const styles = StyleSheet.create({
  // Above Explore's map pane, which sits at zIndex 5 so the Layers panel can overlay the cards (ML4).
  over: { zIndex: 6 },
  // Inside the Explore sheet on the walk screen: the host frames it, so it only fills what the host gives.
  inlineRoot: { flex: 1, minHeight: 0 },
  inlineFrame: { flex: 1, minHeight: 0, backgroundColor: theme.surface, overflow: 'hidden' },
  scrim: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.35)' },
  // Full screen, over the tabs (which fold away while it is open); `maxWidth` keeps a wide phone-width window readable.
  sheet: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: theme.surface, overflow: 'hidden',
    shadowColor: '#000', shadowOpacity: 0.18, shadowRadius: 12, shadowOffset: { width: 0, height: -2 }, elevation: 8,
  },
  side: {
    position: 'absolute', right: 0, top: 0, backgroundColor: theme.surface, borderLeftWidth: 1, borderLeftColor: theme.line, overflow: 'hidden',
    shadowColor: '#000', shadowOpacity: 0.12, shadowRadius: 12, shadowOffset: { width: -2, height: 0 }, elevation: 8,
  },
  grip: { minHeight: 24, alignItems: 'center', justifyContent: 'center' },
  handle: { width: 36, height: 5, borderRadius: 3, backgroundColor: '#cfcac1' },
  head: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, paddingHorizontal: 18, paddingTop: 4, paddingBottom: 10, borderBottomWidth: 1, borderBottomColor: theme.line },
  headText: { flex: 1, minWidth: 0, gap: 2 },
  eyebrow: { fontSize: 12, fontWeight: '600', letterSpacing: 1, textTransform: 'uppercase', color: theme.muted },
  name: { fontSize: 26, fontWeight: '800', color: theme.ink },
  youRow: { flexDirection: 'row', alignItems: 'center', gap: 4, flexWrap: 'wrap' },
  you: { fontSize: 14, color: theme.ink },
  known: { color: COLORS.trace, fontWeight: '600' },
  onFoot: { fontSize: 16, color: theme.ink },
  muted: { fontSize: 13, color: theme.muted },
  close: { width: 44, height: 44, borderRadius: 22, backgroundColor: theme.bg, alignItems: 'center', justifyContent: 'center' },
  scroll: { flexGrow: 1, flexShrink: 1, flexBasis: 0, minHeight: 0 },
  scrollInner: { flex: 1 },
  body: { padding: 18, gap: 20, paddingBottom: 24 },
  bigMap: { width: '100%', maxWidth: 240, alignSelf: 'center', aspectRatio: 4 / 3, borderRadius: 14, overflow: 'hidden', borderWidth: 1, borderColor: theme.line },
  sec: { gap: 4 },
  secHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  secTitle: { fontSize: 12, fontWeight: '700', letterSpacing: 1, textTransform: 'uppercase', color: theme.muted },
  // SG6 (the plan review's U1): a group's heading sits under the section title: sentence case, ink, its own size.
  group: { gap: 0, marginTop: 8 },
  groupTitle: { fontSize: 14, fontWeight: '600', color: theme.ink, marginBottom: 2 },
  groupLine: { fontSize: 13, color: theme.muted, marginBottom: 2 },
  howBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 44 },
  // OM4: Open in Maps under the walk primary, as wide as it.
  mapsFoot: { alignSelf: 'stretch' },
  // The Explore sheet's footer: the two buttons share a row (the canvas: 8 between, each half).
  footRow: { flexDirection: 'row', gap: 8, alignItems: 'stretch' },
  footBtn: { flex: 1, minWidth: 0 },
  storefrontText: { flexShrink: 1, flex: 1 },
  // ui 2: a row's two actions under its name, Walk to first.
  rowActionsLine: { flexDirection: 'row', alignItems: 'center', gap: 16, flexWrap: 'wrap' },
  rowWalk: { minHeight: COMPLEX_TARGET_MIN, justifyContent: 'center' },
  howText: { fontSize: 13, fontWeight: '600', color: theme.ink },
  explain: { backgroundColor: theme.bg, borderRadius: 12, padding: 12, gap: 6, marginBottom: 4 },
  explainText: { fontSize: 14, color: theme.ink, lineHeight: 19 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  pocket: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, minHeight: 44, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: theme.line },
  // Room for a wrapped name, Walk to level with its first line; "See more" lines up with the names (the UI review, decision 0145).
  complexRow: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8, minHeight: COMPLEX_TARGET_MIN, paddingVertical: 8, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: theme.line },
  complexMore: { minHeight: COMPLEX_TARGET_MIN, justifyContent: 'center' },
  complexText: { flexShrink: 1, flex: 1 },
  pocketName: { flexShrink: 1, fontSize: 15, fontWeight: '600', color: theme.ink },
  storefrontName: { flexDirection: 'row', alignItems: 'center', gap: 8, flexShrink: 1 },
  storefrontLine: { width: 10, height: 3, borderRadius: 2, backgroundColor: HOTSPOT },
  found: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 5 },
  foundName: { fontSize: 15, color: theme.ink, fontWeight: '500' },
  nb: { backgroundColor: theme.bg, borderRadius: 999, paddingVertical: 8, paddingHorizontal: 13, flexDirection: 'row', gap: 6, alignItems: 'center', minHeight: 44 },
  nbName: { fontSize: 14, fontWeight: '600', color: theme.ink },
  footer: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 16, borderTopWidth: 1, borderTopColor: theme.line, gap: 6, backgroundColor: theme.surface },
  via: { fontSize: 13, color: theme.muted, textAlign: 'center' },
  askTitle: { fontSize: 15, fontWeight: '600', color: theme.ink },
  askClose: { alignSelf: 'center', minWidth: 44, minHeight: 44, paddingHorizontal: 16 },
  // One line per choice, each the footer's width: a wrapping column would size them to their words.
  askStack: { flexDirection: 'column', flexWrap: 'nowrap' },
  hereStatus: { fontWeight: '400' },
  askRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  askBtn: { flexGrow: 1, flexBasis: 140 },
  hereLine: { color: COLORS.route, fontWeight: '600', textAlign: 'center', paddingVertical: 12 },
});
