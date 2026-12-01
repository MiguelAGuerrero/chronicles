import { useEffect, useRef, type ComponentRef } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { chipWord } from '../../lib/outing/chips';
import { awayLine, BACK_LABEL, FOLLOW_LABEL, LOOKING_LINE, NEW_TOWN_LINE, nothingLine, NO_STOP_LINE, READ_FAILED_LINE, RETRY_LABEL, startLine, TAKE_HINT_LINE, takeLabel, takeSpoken, THROUGH_LINE, TOWNS_ENTRY_LABEL, townLine, WHERE_IT_ENDS_LINE, WIDTH_LINE } from '../../lib/outing/journeyWords';
import type { useJourney, TownRowView } from '../../lib/outing/useJourney';
import { START_LABEL } from '../../lib/outing/words';
import { Icon } from '../icons';
import { Button, theme } from '../ui';

/**
 * The Towns view (specs/journey-pick, the owner's drawing candidate B, approved 2026-12-01): every town on the way as a plain line (a name and
 * how far away, no control, no mark), the width of the band, and at the foot Your way once a town is taken. A row opens in place to say what
 * the town reads and to take it along or leave it out; a town that is in is said in words on its opened row and by the faint line on the map.
 * Nothing here is numbered, counted, ticked or ranked.
 */
export function TownsOnTheWay(props: {
  j: ReturnType<typeof useJourney>;
  /** Your way's summary (OJ21's words), or null with none to plan. */
  summary: string | null;
  place: string | null;
  busy: boolean;
  starting: boolean;
  onGo: (later: boolean) => void;
}) {
  const { j } = props;
  const journey = j.journey;
  const first = journey?.chapters[0] ?? null;
  // JP20: a press on the map opens a row; the list brings it into sight.
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const ys = useRef<Record<string, number>>({});
  useEffect(() => {
    if (j.focusKey) scroll.current?.scrollTo({ y: Math.max(0, (ys.current[j.focusKey] ?? 0) - 8), animated: true });
  }, [j.focusKey]);
  return (
    <>
      <View style={styles.bar}>
        <Pressable testID="outing-towns-back" accessibilityRole="button" accessibilityLabel={BACK_LABEL} onPress={j.closeTowns} style={styles.back}>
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
            <View key={r.key} onLayout={(e) => { ys.current[r.key] = (ys.current.base ?? 0) + e.nativeEvent.layout.y + 60; }}>
              <Row r={r} i={i} j={j} />
            </View>
          ))}
        </View>
      </ScrollView>
      <View style={styles.footer} testID="outing-towns-footer">
        {journey ? (
          <>
            {props.summary ? <Text style={styles.line} testID="outing-yours-summary">{props.summary}</Text> : null}
            {first?.area.name && !j.walkId ? <Text style={styles.muted} testID="outing-start-line">{startLine(first.area.name)}</Text> : null}
            {/* As drawn: Start alone, with its line. The far-start question is the outing page's own (decision 0274 changes it there). */}
            <Button testID="outing-start" label={j.walkId ? FOLLOW_LABEL : START_LABEL} disabled={props.busy || props.starting} onPress={() => props.onGo(false)} />
          </>
        ) : j.yoursReasons.length ? (
          <Text style={styles.line} testID="outing-yours-nothing">{nothingLine(props.place)}</Text>
        ) : (
          <Text style={styles.muted} testID="outing-towns-hint">{TAKE_HINT_LINE}</Text>
        )}
      </View>
    </>
  );
}

/** A town: a plain line (JP4); opened, what it reads, "New to you." (JP35), its state and the one control (JP12, JP36). */
function Row(props: { r: TownRowView; i: number; j: ReturnType<typeof useJourney> }) {
  const { r, i, j } = props;
  const away = awayLine(r.awayM, j.units);
  const offers = r.offers.length ? townLine(r.offers.map(chipWord)) : '';
  const said = [offers, r.isNew ? NEW_TOWN_LINE : ''].filter(Boolean).join(' ');
  return (
    <View style={styles.row} testID={`outing-town-${i}`}>
      <Pressable testID={`outing-town-open-${i}`} accessibilityRole="button" accessibilityLabel={`${r.name}. ${away}`} accessibilityState={{ expanded: r.opened }} {...({ 'aria-expanded': r.opened } as object)} onPress={() => j.toggleRow(r.key)} style={styles.main}>
        <View style={styles.text}>
          <Text style={styles.name}>{r.name}</Text>
          <Text style={styles.away}>{away}</Text>
        </View>
        <Icon name={r.opened ? 'chevron-down' : 'chevron-forward'} size={16} color={theme.muted} />
      </Pressable>
      {r.opened ? (
        <View style={styles.body} accessibilityLiveRegion="polite">
          {r.read === 'reading' ? <Text style={styles.muted} testID={`outing-town-looking-${i}`}>{LOOKING_LINE}</Text> : null}
          {r.read === 'failed' ? (
            <>
              <Text style={styles.line} testID={`outing-town-failed-${i}`}>{READ_FAILED_LINE}</Text>
              <Button testID={`outing-town-retry-${i}`} label={RETRY_LABEL} variant="secondary" onPress={j.retry} />
            </>
          ) : null}
          {said ? <Text style={styles.line} testID={`outing-town-said-${i}`}>{said}</Text> : null}
          {r.taken ? <Text style={styles.line} testID={`outing-town-through-${i}`}>{THROUGH_LINE}</Text> : null}
          {r.noStop ? <Text style={styles.line} testID={`outing-town-nostop-${i}`}>{NO_STOP_LINE}</Text> : null}
          {r.dest ? <Text style={styles.muted} testID={`outing-town-ends-${i}`}>{WHERE_IT_ENDS_LINE}</Text> : <Button testID={`outing-take-${i}`} label={takeLabel(r.taken)} spokenLabel={takeSpoken(r.taken, r.name)} variant="secondary" onPress={() => j.takeTown(r.key)} />}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, paddingHorizontal: 16, borderBottomWidth: 1, borderColor: theme.line },
  back: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 44, alignSelf: 'flex-start' },
  backText: { fontSize: 14, fontWeight: '600', color: theme.ink },
  title: { flex: 1, paddingVertical: 12, lineHeight: 20, fontSize: 16, fontWeight: '800', color: theme.ink },
  pad: { padding: 16, paddingTop: 12, gap: 12 },
  label: { fontSize: 14, fontWeight: '600', color: theme.muted },
  segment: { flexDirection: 'row', borderRadius: 12, borderWidth: 1, borderColor: theme.edge, overflow: 'hidden' },
  segBtn: { flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4, backgroundColor: theme.surface },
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
