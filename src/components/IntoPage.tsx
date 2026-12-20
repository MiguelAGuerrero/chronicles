import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { Platform, ScrollView, StyleSheet, Text, useWindowDimensions, View, type LayoutChangeEvent } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { COMPLEX_NOTE, switchLabel } from '../lib/complexes/kinds';
import { COMPLEX_KINDS } from '../lib/complexes/types';
import { useHiddenKinds } from '../lib/complexes/useComplexes';
import { KINDS } from '../lib/explore/explore';
import { COMPLEX_ICON, INTO_KIND_GAP, INTO_TITLE, INTO_UNREAD, intoBody, intoChildren, intoHeadingH, intoMeasures, intoPin, intoScrollY, intoSections, type IntoAim, type IntoChild, type IntoMeasures, type IntoPin } from '../lib/explore/intoPage';
import { saveSettings } from '../lib/explore/settings';
import { useExploreSettings } from '../lib/explore/useExploreSettings';
import { layers } from '../lib/layers';
import { firstPick } from '../lib/presence/everydayKinds';
import { focusOn } from '../lib/focus';
import { createStore, type Store } from '../lib/store';
import { useStore } from '../lib/useStore';
import type { IconName } from './icons';
import { SwitchRow } from './SwitchRow';
import { theme } from './ui';

/**
 * The page's title in the stack's header (WI4, WI14): a header, and where focus starts as the page opens.
 */
export function IntoTitle() {
  const ref = useRef<ComponentRef<typeof Text>>(null);
  useEffect(() => {
    const t = setTimeout(() => focusOn(ref), 60);
    return () => clearTimeout(t);
  }, []);
  return (
    <Text ref={ref} testID="into-title" accessibilityRole="header" style={styles.title} numberOfLines={1} {...{ tabIndex: -1 }}>
      {INTO_TITLE}
    </Text>
  );
}

/**
 * What I'm into, its own page (specs/what-im-into-page, decision 0192): a switch per kind under the five categories'
 * headings, then Complexes' (WI15); each heading stays pinned on its own ground while its rows scroll under it (WI5), the
 * next taking its place. Each switch saves as it changes, with no Save (WI8). Nothing is drawn until the settings are
 * read (WI9). No heading or row carries a number (WI12, XS19).
 *
 * Two levels pinned (WI17, the owner, Nov 18): the platforms' sticky headers carry one level (on a phone each pushes the
 * last out; a kind row made sticky too would push its category out, not stack under it), so the kind whose subtypes
 * pass under the heading is the heading's second line, from the scroll position (`intoPin`), on the web and on a phone.
 * The heading keeps one height with or without it. On the web the pinned headings are CSS sticky, all at the top of one
 * box, so they stack: the outgoing one is pushed up by the incoming one and those under it are hidden (WI22), as a phone
 * does by itself. The scroll position reaches only the headings (a small store), never the rows.
 */
/** `onWidth`: the page's own width, so the route can fit its header to it (WI21). */
/**
 * `at`: the kind's row the page opens at, from a place's card (specs/poi-hide-from-card HK6), or Everyday places' heading, from
 * the Explore tab's Layers line (tend explore audit 61): once, after layout.
 */
export function IntoPage(props: { onWidth?: (width: number) => void; at?: IntoAim | null }) {
  const { settings, failed, setKind } = useExploreSettings();
  const complexes = useHiddenKinds();
  const insets = useSafeAreaInsets();
  const win = useWindowDimensions();
  const [width, setWidth] = useState<number | null>(null);
  const [pin] = useState(() => createStore<IntoPin>({ at: 0, push: 0, stuck: false, kind: null }));
  const heights = useRef(new Map<string, number>());
  const scrollY = useRef(0);
  const laid = useRef<{ children: IntoChild[]; m: IntoMeasures; w: number; scale: number } | null>(null);
  const scroller = useRef<ComponentRef<typeof ScrollView>>(null);
  // EP2: the everyday kinds picked here, ahead of the save's echo, so a second tap builds on the first.
  const [picked, setPicked] = useState<ReadonlySet<string> | null>(null);
  const everyday = picked ?? settings?.everyday ?? new Set<string>();
  const pick = (id: string, on: boolean) => {
    if (!settings) return;
    const next = new Set(everyday);
    if (on) next.add(id);
    else next.delete(id);
    setPicked(next);
    saveSettings({ ...settings, everyday: next }).catch(() => {});
    // EP1: the first kind picked turns Everyday places on, so the pick shows; later picks leave the switch as it was set.
    if (firstPick(everyday, next)) void layers.set('everyday', true);
  };
  const scrolledTo = useRef(false);
  // HK6: once every row above `at` has its height, one scroll stands it under its pinned heading; never again this visit.
  const toAt = () => {
    const now = laid.current;
    if (!props.at || scrolledTo.current || !now) return;
    const hs = now.children.map((c) => (c.type === 'heading' ? intoHeadingH(c.label, now.w, now.scale) : heights.current.get(keyOf(c))));
    const y = intoScrollY(now.children, hs, props.at, (label) => intoHeadingH(label, now.w, now.scale));
    if (y == null) return;
    scrolledTo.current = true;
    scroller.current?.scrollTo({ y, animated: false });
  };
  const m = intoMeasures(width ?? win.width, win.fontScale);
  // Complexes' switches only once their setting is read (audit 2): before, a tap would save over it.
  const built = settings ? intoChildren(intoSections(KINDS, settings.hidden), complexes.loaded ? COMPLEX_KINDS : [], { picked: everyday }) : null;
  const pageW = width ?? win.width;
  // Each heading as tall as its own lines (audit 12).
  const headH = (label: string) => intoHeadingH(label, pageW, win.fontScale);
  const repin = () => {
    const now = laid.current;
    if (!now) return;
    const hs = now.children.map((c) => (c.type === 'heading' ? intoHeadingH(c.label, now.w, now.scale) : (heights.current.get(keyOf(c)) ?? 48)));
    const next = intoPin(now.children, hs, scrollY.current, now.m.headingH);
    const cur = pin.get();
    if (cur.at !== next.at || cur.push !== next.push || cur.stuck !== next.stuck || cur.kind !== next.kind) pin.set(next);
  };
  useEffect(() => {
    laid.current = built ? { children: built.children, m, w: pageW, scale: win.fontScale } : null;
    repin();
    toAt();
  });
  const measured = (key: string) => (e: LayoutChangeEvent) => {
    heights.current.set(key, e.nativeEvent.layout.height);
    repin();
    toAt();
  };
  // The page's own width, from its first draw (WI21): React reuses this View for the full page, and a reused View never
  // reports onLayout on the web, so the placeholder measures too.
  const sized = (e: LayoutChangeEvent) => {
    setWidth(e.nativeEvent.layout.width);
    props.onWidth?.(e.nativeEvent.layout.width);
  };
  // Audit 11: a failed read says so in words; the stack's Back still works.
  if (intoBody(settings, failed) === 'failed')
    return (
      <View testID="into-page" style={styles.page} onLayout={sized}>
        <Text testID="into-unread" style={[styles.unread, { paddingHorizontal: m.pad }]} accessibilityLiveRegion="polite">
          {INTO_UNREAD}
        </Text>
      </View>
    );
  if (!settings || !built) return <View testID="into-page" style={styles.page} onLayout={sized} />;
  const { children, sticky } = built;
  const cell = { paddingHorizontal: m.pad };
  const draw = (c: IntoChild) => {
    const key = keyOf(c);
    switch (c.type) {
      case 'heading':
        return <Heading key={key} id={c.id} label={c.label} ord={sticky.indexOf(children.indexOf(c))} pin={pin} m={m} h={headH(c.label)} />;
      case 'row':
        return (
          // Audit 16: a kind row after a subtype's stands a little apart; padding, so the cell's height carries it.
          <View key={key} style={[cell, c.row.spaced && { paddingTop: INTO_KIND_GAP }]} onLayout={measured(key)}>
            <SwitchRow
              testID={`kind-${c.row.id}`}
              icon={m.icon ? (c.row.icon as IconName) : undefined}
              label={c.row.label}
              note={c.row.note}
              hint={c.row.hint}
              value={c.row.on}
              disabled={c.row.locked}
              indent={c.row.depth}
              indentStep={m.indent}
              gap={m.gap}
              heavy={c.row.heavy}
              onChange={(on) => setKind(c.row.id, on)}
            />
          </View>
        );
      case 'line':
        // tend explore T49 (decision 0239): what the category holds, muted, under its heading; it scrolls with the rows.
        return (
          <View key={key} style={cell} onLayout={measured(key)}>
            <Text testID={`into-line-${c.id}`} style={styles.note}>{c.text}</Text>
          </View>
        );
      case 'note':
        return (
          <View key={key} style={cell} onLayout={measured(key)}>
            <Text style={styles.note}>{COMPLEX_NOTE}</Text>
          </View>
        );
      case 'complex': {
        const k = c.kind;
        const { hidden, toggle } = complexes;
        // WI23: laid out as a kind row is, an icon and the label at the same start. Audit 2: each tap builds on the latest.
        return (
          <View key={key} style={cell} onLayout={measured(key)}>
            <SwitchRow testID={`complex-kind-${k}`} icon={m.icon ? (COMPLEX_ICON[k] as IconName) : undefined} label={switchLabel(k)} value={!hidden.includes(k)} heavy gap={m.gap} onChange={(on) => toggle(k, on)} />
          </View>
        );
      }
      case 'subhead':
        // EP2: "Food and drink" and "Shops", quiet labels over their rows, as drawn.
        return (
          <View key={key} style={cell} onLayout={measured(key)}>
            <Text testID={`everyday-subhead-${c.id}`} style={styles.subhead} accessibilityRole="header">{c.label}</Text>
          </View>
        );
      case 'everyday':
        // EP2, EP9: a kind of everyday place, its own glyph (decision 0302), off until picked; saved as it changes.
        return (
          <View key={key} style={cell} onLayout={measured(key)}>
            <SwitchRow testID={`everyday-kind-${c.kind.id}`} icon={m.icon ? (c.kind.icon as IconName) : undefined} label={c.kind.label} value={c.on} heavy gap={m.gap} onChange={(on) => pick(c.kind.id, on)} />
          </View>
        );
    }
  };
  return (
    <View testID="into-page" style={styles.page} onLayout={sized}>
      <ScrollView
        ref={scroller}
        stickyHeaderIndices={sticky}
        scrollEventThrottle={16}
        onScroll={(e) => {
          scrollY.current = e.nativeEvent.contentOffset.y;
          repin();
        }}
        contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
      >
        {children.map(draw)}
      </ScrollView>
    </View>
  );
}

const keyOf = (c: IntoChild): string => {
  switch (c.type) {
    case 'heading':
      return `h-${c.id}`;
    case 'line':
      return `l-${c.id}`;
    case 'row':
      return c.row.id;
    case 'note':
      return 'complex-note';
    case 'complex':
      return `c-${c.kind}`;
    case 'subhead':
      return `s-${c.id}`;
    case 'everyday':
      return `e-${c.kind.id}`;
  }
};

/**
 * A section's heading (WI5, WI14, WI17, WI22, WI24): its own ground at one height, the category in ink, larger than a
 * kind's label (WI23), and while it is pinned over a kind's subtypes, that kind's name under it. A screen reader hears
 * the category alone. A hairline under it while rows pass under it. Only it reads the scroll position.
 */
function Heading(props: { id: string; label: string; ord: number; pin: Store<IntoPin>; m: IntoMeasures; h: number }) {
  const { ord, pin, m } = props;
  const kind = useStore(pin, (s) => (s.at === ord ? s.kind : null));
  const push = useStore(pin, (s) => (s.at === ord ? s.push : 0));
  const stuck = useStore(pin, (s) => s.at === ord && s.stuck);
  const covered = useStore(pin, (s) => ord < s.at);
  const web = Platform.OS === 'web';
  return (
    <View
      testID={`kind-heading-${props.id}`}
      accessible
      accessibilityRole="header"
      accessibilityLabel={props.label}
      style={[
        styles.heading,
        { height: props.h, paddingHorizontal: m.pad },
        stuck && styles.headingStuck,
        web && push < 0 && { transform: [{ translateY: push }] },
        web && covered && styles.hidden,
      ]}
    >
      <Text testID="heading-label" style={styles.headingText} numberOfLines={m.headingLines}>{props.label}</Text>
      {kind ? (
        <Text testID="heading-kind" style={styles.headingKind} numberOfLines={1}>
          › {kind}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: theme.bg },
  title: { fontSize: 17, fontWeight: '600', color: theme.ink },
  // Its own ground, at one height, the full width (WI5): the rows pass under it. Ink, bold and larger than a kind's label
  // (XS2, explore-subtypes audit 16, WI23); the text at its foot, so a second line grows upward into the space above.
  heading: { justifyContent: 'flex-end', paddingBottom: 6, backgroundColor: theme.bg, borderBottomWidth: 0, borderBottomColor: theme.line },
  headingStuck: { borderBottomWidth: StyleSheet.hairlineWidth },
  hidden: { opacity: 0 },
  headingText: { fontSize: 17, lineHeight: 22, fontWeight: '700', color: theme.ink },
  headingKind: { fontSize: 15, lineHeight: 20, fontWeight: '600', color: theme.ink },
  note: { fontSize: 13, color: theme.muted, marginBottom: 4 },
  subhead: { fontSize: 14, fontWeight: '600', color: theme.muted, paddingTop: 12, paddingBottom: 2 },
  unread: { fontSize: 15, lineHeight: 21, color: theme.muted, paddingTop: 24 },
});
