import { memo, useEffect, useRef, type ComponentRef } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { chipWord } from '../../lib/outing/chips';
import { awayLine, BACK_LABEL, CHIP_NEEDED_LINE, FOLLOW_LABEL, LOOKING_LINE, NEW_TOWN_LINE, NO_STOP_LINE, READ_FAILED_LINE, RETRY_LABEL, startLine, TAKE_HINT_LINE, takeLabel, takeSpoken, THROUGH_LINE, TOWNS_ENTRY_LABEL, townLine, WHERE_IT_ENDS_LINE, WIDTH_LINE } from '../../lib/outing/journeyWords';
import { rowActions } from '../../lib/outing/journeyPick';
import { perfCount } from '../../lib/perfCount';
import type { useJourney, TownRowView } from '../../lib/outing/useJourney';
import { START_LABEL } from '../../lib/outing/words';
import type { Units } from '../../lib/units';
import { Icon } from '../icons';
import { Button, theme } from '../ui';

/**
 * The Towns view (specs/journey-pick, the owner's drawing candidate B, approved 2026-12-01): every town on the way as a plain line (a name and
 * how far away, no control, no mark), the width of the band, and at the foot Your way once a town is taken. A row opens in place to say
 * which of the chips that are on the town holds and to take it along or leave it out; a town that is in is said in words on its opened row
 * and by the faint line on the map. Nothing here is numbered, counted, ticked or ranked.
 */
export function TownsOnTheWay(props: {
  j: ReturnType<typeof useJourney>;
  /** Your way's summary (OJ21's words), or null with none to plan. */
  summary: string | null;
  busy: boolean;
  starting: boolean;
  onGo: (later: boolean) => void;
}) {
  const { j } = props;
  const journey = j.journey;
  const first = journey?.chapters[0] ?? null;
  // JP20, JP54: a press on the map opens a row; the list brings it into sight, each time it is pressed.
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const ys = useRef<Record<string, number>>({});
  useEffect(() => {
    if (j.focus) scroll.current?.scrollTo({ y: Math.max(0, (ys.current[j.focus.key] ?? 0) - ROW_MARGIN), animated: true });
  }, [j.focus]);
  const { toggleRow, takeTown, retryRow } = j;
  return (
    <>
      <View style={styles.bar}>
        <Pressable testID="outing-towns-back" accessibilityRole="button" accessibilityLabel={BACK_LABEL} onPress={j.closeTowns} hitSlop={8} style={styles.back}>
          <Icon name="chevron-back" size={18} color={theme.ink} />
          <Text style={styles.backText}>{BACK_LABEL}</Text>
        </Pressable>
        <Text style={styles.title} accessibilityRole="header" testID="outing-towns-title">{TOWNS_ENTRY_LABEL}</Text>
      </View>
      <ScrollView ref={scroll} contentContainerStyle={styles.pad} keyboardShouldPersistTaps="handled" testID="outing-towns">
        <Text style={styles.label}>{WIDTH_LINE}</Text>
        <View style={styles.segment} accessibilityRole="radiogroup" testID="outing-width">
          {j.bandSteps.map((s) => {
            const on = j.bandStep === s.i;
            return (
              <Pressable key={s.i} testID={`outing-width-${s.i}`} accessibilityRole="radio" accessibilityState={{ checked: on }} {...({ 'aria-checked': on } as object)} onPress={() => j.setBand(s.i)} style={[styles.segBtn, s.i > 0 && styles.segDivide, on && styles.segOn]}>
                <Text style={[styles.segText, on && styles.segTextOn]} numberOfLines={1}>{s.label}</Text>
              </Pressable>
            );
          })}
        </View>
        <View testID="outing-town-rows" onLayout={(e) => { ys.current.base = e.nativeEvent.layout.y; }}>
          {j.townRows.map((r, i) => (
            <View key={r.key} onLayout={(e) => { ys.current[r.key] = (ys.current.base ?? 0) + e.nativeEvent.layout.y; }}>
              <Row r={r} i={i} units={j.units} onToggle={toggleRow} onTake={takeTown} onRetry={retryRow} />
            </View>
          ))}
        </View>
      </ScrollView>
      <View style={styles.footer} testID="outing-towns-footer">
        {j.yoursState === 'ready' && journey ? (
          <>
            {props.summary ? <Text style={styles.line} testID="outing-yours-summary">{props.summary}</Text> : null}
            {first?.area.name && !j.walkId ? <Text style={styles.muted} testID="outing-start-line">{startLine(first.area.name)}</Text> : null}
            {/* As drawn: Start alone, with its line. The far-start question is the outing page's own (decision 0274 changes it there). */}
            <Button testID="outing-start" label={j.walkId ? FOLLOW_LABEL : START_LABEL} disabled={props.busy || props.starting} onPress={() => props.onGo(false)} />
          </>
        ) : j.yoursState === 'looking' ? (
          // JP44: a taken town or the destination is still being read: no Start until it is.
          <Text style={styles.muted} testID="outing-yours-looking">{LOOKING_LINE}</Text>
        ) : j.yoursState === 'chip' ? (
          // JP44: a town is taken and no chip is on: the chips are behind Back, and Your way plans stops from them.
          <Text style={styles.muted} testID="outing-yours-chip">{CHIP_NEEDED_LINE}</Text>
        ) : j.yoursState === 'failed' ? (
          // JP57, JP48: a taken town (or the destination) could not be read: said, with Try again for those towns alone.
          <>
            <Text style={styles.line} testID="outing-yours-failed">{READ_FAILED_LINE}</Text>
            <Button testID="outing-yours-retry" label={RETRY_LABEL} variant="secondary" onPress={j.retryYours} />
          </>
        ) : j.yoursState === 'nothing' ? (
          <Text style={styles.line} testID="outing-yours-nothing">{NO_STOP_LINE}</Text>
        ) : (
          <Text style={styles.muted} testID="outing-towns-hint">{TAKE_HINT_LINE}</Text>
        )}
      </View>
    </>
  );
}

/** JP54: the room left above a row the list brings into sight. */
const ROW_MARGIN = 8;

type RowProps = {
  r: TownRowView;
  i: number;
  units: Units;
  onToggle: (key: string, open: boolean) => void;
  onTake: (key: string) => void;
  onRetry: (key: string) => void;
};

/** JP53: a row is drawn again only when what it shows changed, so opening one draws no other. */
const sameRow = (a: RowProps, b: RowProps): boolean =>
  a.i === b.i &&
  a.units === b.units &&
  a.onToggle === b.onToggle &&
  a.onTake === b.onTake &&
  a.onRetry === b.onRetry &&
  a.r.key === b.r.key &&
  a.r.name === b.r.name &&
  a.r.awayM === b.r.awayM &&
  a.r.dest === b.r.dest &&
  a.r.opened === b.r.opened &&
  a.r.taken === b.r.taken &&
  a.r.read === b.r.read &&
  a.r.noStop === b.r.noStop &&
  a.r.isNew === b.r.isNew &&
  a.r.offers.map((w) => w.id).join() === b.r.offers.map((w) => w.id).join();

/** A town: a plain line (JP4); opened, what it reads, "New to you." (JP35), its state and the one control (JP12, JP36). */
const Row = memo(function Row(props: RowProps) {
  perfCount('render:town-row');
  const { r, i, units, onToggle, onTake, onRetry } = props;
  const away = awayLine(r.awayM, units);
  const offers = r.offers.length ? townLine(r.offers.map(chipWord)) : '';
  const said = [offers, r.isNew ? NEW_TOWN_LINE : ''].filter(Boolean).join(' ');
  const actions = rowActions({ read: r.read, taken: r.taken, dest: r.dest });
  return (
    <View style={styles.row} testID={`outing-town-${i}`}>
      <Pressable testID={`outing-town-open-${i}`} accessibilityRole="button" accessibilityLabel={`${r.name}. ${away}`} accessibilityState={{ expanded: r.opened }} {...({ 'aria-expanded': r.opened } as object)} onPress={() => onToggle(r.key, !r.opened)} style={styles.main}>
        <View style={styles.text}>
          <Text style={styles.name}>{r.name}</Text>
          <Text style={styles.away}>{away}</Text>
        </View>
        <Icon name={r.opened ? 'chevron-down' : 'chevron-forward'} size={16} color={theme.muted} />
      </Pressable>
      {r.opened ? (
        <View style={styles.body} accessibilityLiveRegion="polite">
          {r.read === 'reading' ? <Text style={styles.muted} testID={`outing-town-looking-${i}`}>{LOOKING_LINE}</Text> : null}
          {/* JP57: a failed read leads with Try again; "take" is not offered beside it until the town is read. */}
          {r.read === 'failed' ? <Text style={styles.line} testID={`outing-town-failed-${i}`}>{READ_FAILED_LINE}</Text> : null}
          {actions.retry ? <Button testID={`outing-town-retry-${i}`} label={RETRY_LABEL} variant="secondary" onPress={() => onRetry(r.key)} /> : null}
          {said ? <Text style={styles.line} testID={`outing-town-said-${i}`}>{said}</Text> : null}
          {r.taken ? <Text style={styles.line} testID={`outing-town-through-${i}`}>{THROUGH_LINE}</Text> : null}
          {r.noStop ? <Text style={styles.line} testID={`outing-town-nostop-${i}`}>{NO_STOP_LINE}</Text> : null}
          {r.dest ? <Text style={styles.muted} testID={`outing-town-ends-${i}`}>{WHERE_IT_ENDS_LINE}</Text> : actions.take ? <Button testID={`outing-take-${i}`} label={takeLabel(actions.take === 'leave')} spokenLabel={takeSpoken(actions.take === 'leave', r.name)} variant="secondary" onPress={() => onTake(r.key)} /> : null}
        </View>
      ) : null}
    </View>
  );
}, sameRow);

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, paddingHorizontal: 16, borderBottomWidth: 1, borderColor: theme.line },
  // JP52: Back is 48 high with a margin around it; its label is level with the title's first line.
  back: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 48, alignSelf: 'flex-start' },
  backText: { fontSize: 14, fontWeight: '600', color: theme.ink },
  title: { flex: 1, paddingVertical: 14, lineHeight: 20, fontSize: 16, fontWeight: '800', color: theme.ink },
  pad: { padding: 16, paddingTop: 12, gap: 12 },
  label: { fontSize: 14, fontWeight: '600', color: theme.muted },
  segment: { flexDirection: 'row', borderRadius: 12, borderWidth: 1, borderColor: theme.edge, overflow: 'hidden' },
  segBtn: { flex: 1, minHeight: 48, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4, backgroundColor: theme.surface },
  segDivide: { borderLeftWidth: 1, borderColor: theme.edge },
  segOn: { backgroundColor: theme.ink, borderColor: theme.ink },
  segText: { fontSize: 14, fontWeight: '600', color: theme.ink },
  segTextOn: { color: theme.surface },
  row: { borderTopWidth: 1, borderColor: theme.line },
  main: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 8 },
  text: { flex: 1, minWidth: 0 },
  name: { fontSize: 16, fontWeight: '700', lineHeight: 20, color: theme.ink },
  away: { fontSize: 13, lineHeight: 18, color: theme.muted },
  body: { paddingBottom: 12, gap: 8 },
  line: { fontSize: 14, lineHeight: 19, color: theme.ink },
  muted: { fontSize: 14, lineHeight: 19, color: theme.muted },
  footer: { paddingHorizontal: 16, paddingTop: 10, gap: 8, borderTopWidth: 1, borderColor: theme.line },
});
