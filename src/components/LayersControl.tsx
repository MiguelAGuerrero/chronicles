// @layer view
import { useEffect } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions, type StyleProp, type TextStyle } from 'react-native';
import { cornerPanelBox, panelBox } from '../lib/layers/layout';
import { layersFor, noteParts, type LayerMap, type LegendRow, type SwatchKey } from '../lib/layers/registry';
import type { useLayers } from '../lib/layers/useLayers';
import { Icon, type IconName } from './icons';
import { CasedRouteSample, HatchSwatch, ReadEdgeSample } from './HatchSwatch';
import { BORDER, COLORS, HOTSPOT, PAST_STYLE, WALK_STYLE } from './map/types';
import { SwitchRow } from './SwitchRow';
import { Tooltip } from './Tooltip';
import { theme } from './ui';
import { WalkBandIcon } from './WalkBandIcon';

/** The legend swatch of each row: the colour the map draws it in, at the map's own strength over the map's own ground (layers audit 11). */
const SWATCH: Record<Exclude<SwatchKey, 'car'>, { color: string; opacity: number; outline?: boolean }> = {
  hotspot: { color: HOTSPOT, opacity: 0.85 },
  'border-tint': { color: BORDER.color, opacity: BORDER.fillOpacity, outline: true },
  'border-line': { color: BORDER.lined, opacity: BORDER.linedOpacity, outline: true },
  past: { color: COLORS.past, opacity: PAST_STYLE.opacity },
  mark: { color: theme.ink, opacity: 0.85, outline: true },
};

const BUTTON = 44;
/** In the walk's corner the button and panel sit under the walk's cards (2) and drawer (3), over the map (fix layers-corner audit 1, 2). */
const CORNER_Z = 1;
/** The button's width and the gap to the panel beside it. */
const BESIDE = BUTTON + 8;

function Swatch(props: { swatch: SwatchKey; testID: string }) {
  if (props.swatch === 'car') {
    // G5: the hatch as the map draws it, to a square's edges with no box border (the owner, "Square swatch, no box border").
    return (
      <View testID={props.testID} style={styles.hatchSwatch}>
        <HatchSwatch look={WALK_STYLE.car} size={20} />
      </View>
    );
  }
  const sw = SWATCH[props.swatch];
  return (
    <View testID={props.testID} style={[styles.swatch, sw.outline && { borderColor: sw.color }]}>
      <View style={[StyleSheet.absoluteFill, { backgroundColor: sw.color, opacity: sw.opacity }]} />
    </View>
  );
}

function Legend(props: { row: LegendRow }) {
  const { row } = props;
  const content = (
    <>
      <Swatch swatch={row.swatch} testID={`layer-swatch-${row.key}`} />
      {row.route ? <CasedRouteSample testID={`layer-route-${row.key}`} /> : null}
      {row.band ? <WalkBandIcon band={row.band} size={22} /> : null}
      <Text style={styles.label}>{row.text}</Text>
    </>
  );
  return (
    <View testID={`layer-legend-${row.key}`}>
      {row.tip ? (
        <Tooltip text={row.tip} label={row.text} testID={row.band ? `walk-tip-${row.key}` : `layer-tip-${row.key}`}>{content}</Tooltip>
      ) : (
        <View style={styles.plainRow}>{content}</View>
      )}
    </View>
  );
}

/**
 * What each layer that is on shows, with a line per row when pressed: lives in the walk's settings drawers, never over the map
 * (the owner, Nov 5: "The tooltip is intrusive"). Nothing renders while every layer is off.
 */
export function LayersKey(props: {
  layers: ReturnType<typeof useLayers>;
  map: LayerMap;
  /** The section's heading in its host ("On the map"), drawn only above rows: a layer on that this map does not draw
   * ("Places" on Navigate's and the walk's) leaves no heading over nothing (tend walk-screen 10; PL12, WCAG 2.4.6). */
  heading?: string;
  headingStyle?: StyleProp<TextStyle>;
}) {
  const on = layersFor(props.map).filter((l) => props.layers.on[l.id]);
  if (!on.length) return null;
  return (
    <>
    {props.heading ? <Text style={props.headingStyle} accessibilityRole="header">{props.heading}</Text> : null}
    <View testID="layers-key" style={styles.key}>
      {on.map((l) => {
        const parts = noteParts(l);
        return (
          <View key={l.id} testID={`layer-legend-${l.id}`}>
            <Text style={styles.keyTitle} accessibilityRole="header">{l.name}</Text>
            <View style={styles.legend}>
              {l.legend.map((r) => <Legend key={r.key} row={r} />)}
              {l.note ? (
                <Text testID={`layer-note-${l.id}`} style={styles.note}>
                  {/* tend walkability audit 4: a word joiner (U+2060) binds the sample to "the", so a wrap never leaves it at a line's end; here, not in the registry, so the note stays the owner's words. */}
                  {parts ? <>{parts.before}<ReadEdgeSample testID={`layer-sample-${l.id}`} />{`\u2060${parts.after}`}</> : l.note}
                </Text>
              ) : null}
            </View>
          </View>
        );
      })}
    </View>
    </>
  );
}

/**
 * The Layers button and its panel (specs/map-layers ML3-ML6): one round outlined button in the map's edge column, opening a card
 * beside it with a switch per layer and, under a layer that is on, a quiet status line. The card opens to the button's left, from its top
 * down, scrolling inside what room there is (layers audit 1, 3), so a short phone and a wide Explore both fit; the legend is `LayersKey`,
 * in the walk's settings. Inline, never a `Modal`. The button says a layer is on by
 * its glyph and a firmer edge, not by an accent fill (the vision review). `notes` are quiet lines per layer; no count is shown.
 */
export function LayersControl(props: {
  layers: ReturnType<typeof useLayers>;
  /** Which map's panel this is: it lists the layers that map can draw (PL9). */
  map: LayerMap;
  notes?: Record<string, string | null | undefined>;
  /**
   * A way from a layer's line to where it is set, drawn after the line while the layer is on (tend explore T91: the Explore tab's
   * Everyday places line ends "Set in What I’m into.", a link to the page). A link in ink, underlined, at a target's height.
   */
  links?: Record<string, { label: string; onOpen: () => void } | undefined>;
  /** Anchored from the bottom (the walk) or from the top (Explore); the panel is placed from the button's top either way. */
  bottom?: number;
  top?: number;
  right?: number;
  /** The width of the map's own pane, where it is narrower than the window (a wide Explore, layers audit 3). */
  paneWidth?: number;
  /** How far above the screen's bottom the panel stops (the strip, the tab bar). */
  clearBottom?: number;
  /** The walk's corner (fix layers-corner): the button sits at `left` and `bottom`, and the panel opens to its right, growing upward. */
  left?: number;
  /** In the corner, what the panel keeps clear on the right (the capture column), and above (the top overlay). */
  rightClear?: number;
  clearTop?: number;
}) {
  const { width: winW, height: winH } = useWindowDimensions();
  const right = props.right ?? Math.max(12, (winW - 640) / 2 + 12);
  const { layers } = props;
  const { closePanel } = layers;
  const buttonTop = props.top !== undefined ? props.top : winH - (props.bottom ?? 0) - BUTTON;
  const fromLeft = props.left !== undefined;
  const bottom = props.bottom ?? 0;
  const box = fromLeft
    ? cornerPanelBox({ windowW: winW, windowH: winH, left: props.left!, bottom, button: BUTTON, rightClear: props.rightClear ?? 80, clearTop: props.clearTop ?? 152 })
    : panelBox({ windowW: winW, windowH: winH, buttonTop, right, paneWidth: props.paneWidth, clearBottom: props.clearBottom ?? 160 });
  const listed = layersFor(props.map);
  const anyOn = listed.some((l) => layers.on[l.id]);
  // A panel left open never follows the person to another screen: it closes when its button goes (layers audit 5).
  useEffect(() => closePanel, [closePanel]);
  useEffect(() => {
    if (!layers.open || Platform.OS !== 'web') return;
    // tend explore audit 4: the Escape that closes the panel stops here. React re-renders as it closes, so a screen's own
    // Escape handler on the window (a town's page) can be added again mid-event and would also act on it.
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      closePanel();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [layers.open, closePanel]);
  return (
    <>
      <Pressable
        testID="layers"
        accessibilityRole="button"
        accessibilityLabel="Layers"
        accessibilityState={{ expanded: layers.open }}
        aria-expanded={layers.open}
        onPress={layers.togglePanel}
        style={({ pressed }) => [styles.btn, fromLeft ? { left: props.left, top: buttonTop, zIndex: CORNER_Z } : { right, top: buttonTop }, anyOn && styles.btnOn, pressed && styles.pressed]}
      >
        <Icon name={anyOn ? 'layers' : 'layers-outline'} size={24} color={theme.ink} />
      </Pressable>
      {layers.open ? (
        <View testID="layers-panel" accessibilityLabel="Layers" role="group" style={[styles.card, fromLeft ? { left: props.left! + BESIDE, bottom, zIndex: CORNER_Z } : { right: right + BESIDE, top: buttonTop }, { width: box.width, maxHeight: box.maxHeight }]}>
          <ScrollView nestedScrollEnabled showsVerticalScrollIndicator={false}>
            {listed.map((l) => {
              const on = !!layers.on[l.id];
              return (
                <View key={l.id}>
                  <View style={styles.rowPad}>
                    <SwitchRow testID={`layer-${l.id}`} label={l.name} icon={l.icon as IconName} value={on} onChange={() => layers.toggle(l.id)} />
                  </View>
                  {on && props.notes?.[l.id] ? (
                    <View style={[styles.legend, styles.noteInset, props.links?.[l.id] && styles.noteWithLink]}>
                      <Text testID={`layer-status-${l.id}`} role="status" accessibilityLiveRegion="polite" style={[styles.note, props.links?.[l.id] && styles.noteBeside]}>{props.notes[l.id]}</Text>
                      {on && props.links?.[l.id] ? (
                        <Pressable testID={`layer-link-${l.id}`} role="link" accessibilityRole="link" accessibilityLabel={props.links[l.id]!.label} onPress={props.links[l.id]!.onOpen} {...linkKeys(props.links[l.id]!.onOpen)} style={({ pressed }) => [styles.link, pressed && styles.pressed]}>
                          <Text style={styles.linkText}>{props.links[l.id]!.label}</Text>
                        </Pressable>
                      ) : null}
                    </View>
                  ) : null}
                </View>
              );
            })}
          </ScrollView>
        </View>
      ) : null}
    </>
  );
}

/**
 * tend explore T91: react-native-web leaves Enter on a `role="link"` to the browser's own link (an `<a>`), and a Pressable is a
 * `div`, so Enter did nothing; on the web the link opens on Enter itself, as a link does.
 */
function linkKeys(onOpen: () => void): object {
  if (Platform.OS !== 'web') return {};
  return {
    onKeyDown: (e: { key?: string; nativeEvent?: { key?: string }; preventDefault?: () => void }) => {
      if ((e.key ?? e.nativeEvent?.key) !== 'Enter') return;
      e.preventDefault?.();
      onOpen();
    },
  };
}

const styles = StyleSheet.create({
  btn: {
    position: 'absolute', zIndex: 3, width: BUTTON, height: BUTTON, borderRadius: BUTTON / 2, alignItems: 'center', justifyContent: 'center',
    backgroundColor: theme.surface, borderWidth: 1, borderColor: theme.edge,
    shadowColor: '#000', shadowOpacity: 0.15, shadowRadius: 4, shadowOffset: { width: 0, height: 1 }, elevation: 3,
  },
  btnOn: { borderWidth: 2, borderColor: theme.ink },
  pressed: { opacity: 0.8 },
  card: {
    position: 'absolute', zIndex: 3, paddingVertical: 4, borderRadius: theme.radius, backgroundColor: theme.glass, borderWidth: 1, borderColor: theme.line,
    shadowColor: '#000', shadowOpacity: 0.12, shadowRadius: 6, shadowOffset: { width: 0, height: 2 }, elevation: 4,
  },
  /** The rows keep off the card's edges (fix layers-pad). */
  rowPad: { paddingHorizontal: 8 },
  /** A status note lines up with the row's icon above it. */
  noteInset: { paddingHorizontal: 8 },
  legend: { paddingHorizontal: 16, paddingBottom: 8, gap: 4 },
  key: { gap: 8 },
  keyTitle: { color: theme.ink, fontSize: 14, fontWeight: '600', paddingHorizontal: 16, paddingTop: 4 },
  plainRow: { minHeight: 32, flexDirection: 'row', alignItems: 'center', gap: 8 },
  swatch: { width: 20, height: 20, borderRadius: 4, overflow: 'hidden', backgroundColor: theme.bg, borderWidth: 1, borderColor: theme.line },
  hatchSwatch: { width: 20, height: 20, overflow: 'hidden', backgroundColor: theme.bg },
  label: { color: theme.ink, fontSize: 14, flexShrink: 1 },
  note: { color: theme.muted, fontSize: 12, lineHeight: 16 },
  /** tend explore T91: the line and its link flow as one sentence, the link wrapping under the line when it has no room beside it. */
  noteWithLink: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 4, rowGap: 0, paddingBottom: 0 },
  noteBeside: { flexShrink: 1 },
  /** A link is found (decision 0167): in ink, underlined as the reaction links are, its target 44 pt tall (X0). */
  link: { minHeight: 44, justifyContent: 'center' },
  linkText: { color: theme.ink, fontSize: 12, lineHeight: 16, textDecorationLine: 'underline' },
});
