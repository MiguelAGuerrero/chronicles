import { useId } from 'react';
import { Platform, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { CONTENTS_HINT, MEMORIES_PILL_LABEL } from '../../lib/reminders/lines';
import { pillPad, pillPress, PILL_MIN, showsChevron, type Section } from '../../lib/resurface/section';
import { Icon } from '../icons';
import { theme } from '../ui';

const SECTIONS: { key: Section; label: string }[] = [
  { key: 'memories', label: 'Memories' },
  { key: 'walks', label: 'Walks' },
  { key: 'days', label: 'Days' },
  { key: 'map', label: 'Map' },
  { key: 'media', label: 'Media' },
];

/**
 * Chronicle's sections (RM1): Memories first, then the walks list, the days list, the map and the media gallery (MG1).
 * The five pills share the row, so all fit on a 320 px phone on one line (MG2).
 *
 * The selected Memories pill is also the Contents button (contents-pill CPB2): while Contents is on offer it wears a chevron and a press
 * opens the sheet. The chevron's width is always there on that pill (transparent when it is not shown), so the pills do not change
 * width when it appears. Its view carries `memories-menu`, the id the journeys open the sheet by. The glyph is for the eye only: hidden from
 * a screen reader, so a pill's name is its word (or "Memories, opens contents"), never a glyph's character (contents-pill audit 1).
 */
export function SectionBar(props: {
  section: Section;
  onChange: (s: Section) => void;
  contents: { offered: boolean; onOpen: () => void };
}) {
  const { width } = useWindowDimensions();
  const pad = pillPad(width);
  // react-native-web drops accessibilityHint: the web hears it as a description, from a hidden copy (as PageRow does).
  const web = Platform.OS === 'web';
  const hintId = `memories-hint${useId().replace(/[^A-Za-z0-9_-]/g, '')}`;
  return (
    <View style={styles.bar} accessibilityRole="tablist" testID="chronicle-sections">
      {SECTIONS.map((s) => {
        const on = s.key === props.section;
        const chevron = showsChevron(s.key, props.section, props.contents.offered);
        const opens = s.key === 'memories';
        return (
          <Pressable
            key={s.key}
            testID={`section-${s.key}`}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            aria-selected={on}
            accessibilityLabel={chevron ? MEMORIES_PILL_LABEL : undefined}
            accessibilityHint={chevron ? CONTENTS_HINT : undefined}
            {...(chevron && web ? ({ 'aria-haspopup': 'menu', 'aria-describedby': hintId } as object) : {})}
            onPress={() => {
              if (pillPress(s.key, props.section, props.contents.offered) === 'contents') props.contents.onOpen();
              else props.onChange(s.key);
            }}
            style={[styles.tab, { paddingHorizontal: pad }, on && styles.on]}
          >
            <Text style={[styles.label, on && styles.labelOn]} numberOfLines={1}>{s.label}</Text>
            {opens ? (
              <View
                style={[styles.chevron, !chevron && styles.hidden]}
                testID={chevron ? 'memories-menu' : undefined}
                aria-hidden
                accessibilityElementsHidden
                importantForAccessibility="no-hide-descendants"
              >
                <Icon name="chevron-down" size={14} color={on ? theme.bg : theme.ink} />
              </View>
            ) : null}
          </Pressable>
        );
      })}
      {web ? <Text nativeID={hintId} style={styles.unseen}>{CONTENTS_HINT}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', gap: 4, paddingHorizontal: 8, paddingVertical: 8, backgroundColor: theme.bg, width: '100%', maxWidth: 640, alignSelf: 'center' },
  // A pill is a 44 pt target both ways: the shortest label's pill, Map, is about 40 wide on its own (PILL_MIN).
  tab: { flexGrow: 1, flexShrink: 1, flexBasis: 'auto', minHeight: PILL_MIN, minWidth: PILL_MIN, flexDirection: 'row', borderRadius: 999, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: theme.line, backgroundColor: theme.surface },
  on: { backgroundColor: theme.ink, borderColor: theme.ink },
  label: { color: theme.ink, fontSize: 14, fontWeight: '600' },
  labelOn: { color: theme.bg },
  // A fixed box: the icon font may arrive after the first paint (a web glyph is text), and the pills must not reflow when it does.
  chevron: { marginLeft: 3, width: 14, height: 14, alignItems: 'center', justifyContent: 'center' },
  hidden: { opacity: 0 },
  unseen: { display: 'none' },
});
