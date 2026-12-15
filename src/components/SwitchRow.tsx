import { Platform, Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { Glyph, type IconName } from './icons';
import type { OwnGlyphName } from '../lib/explore/ownGlyphs';
import { theme } from './ui';

/**
 * A setting with a switch, tappable as a whole row (U4): the row is the one
 * control a screen reader sees, and a tap anywhere on it flips the switch.
 * The switch itself only shows the state, so a tap on it never flips twice.
 */
export function SwitchRow(props: {
  testID?: string;
  label: string;
  note?: string;
  hint?: string;
  /** An Ionicons name, or an own drawing where Ionicons has none (decision 0306). */
  icon?: IconName | OwnGlyphName;
  value: boolean;
  /** A row that cannot be switched now (a subset under a parent that is off): dimmed, announced, and a tap does nothing. */
  disabled?: boolean;
  /** Steps in from the left: a subset sits under its parent (PC23). */
  indent?: number;
  /** A kind of its own over its subtypes: its label heavier, at the same size (WI7). */
  heavy?: boolean;
  /** One indent step and the gaps beside the icon and the switch: smaller at large text (WI21). */
  indentStep?: number;
  gap?: number;
  onChange: (on: boolean) => void;
}) {
  // The note is heard with the row: the hint on a phone, a description on the web, which has no hint (WI18). A hint
  // beyond the note ("Part of Nature") is a description too, from a hidden copy (what-im-into-page audit 4).
  const web = Platform.OS === 'web';
  const noteId = props.note && props.testID ? `${props.testID}-note` : undefined;
  const hintId = web && props.hint && props.hint !== props.note && props.testID ? `${props.testID}-hint` : undefined;
  const describedBy = hintId ?? noteId;
  const described = web && describedBy ? ({ 'aria-describedby': describedBy } as object) : {};
  return (
    <>
      <Pressable
        testID={props.testID}
        accessibilityRole="switch"
        accessibilityLabel={props.label}
        accessibilityHint={props.hint ?? props.note}
        accessibilityState={{ checked: props.value, disabled: !!props.disabled }}
        aria-checked={props.value}
        disabled={props.disabled}
        {...described}
        onPress={() => !props.disabled && props.onChange(!props.value)}
        style={({ pressed }) => [styles.row, pressed && !props.disabled && styles.rowPressed, props.disabled && styles.rowDisabled, !!props.indent && { marginLeft: props.indent * (props.indentStep ?? 28) }, props.gap != null && { gap: props.gap }]}
      >
        {props.icon && <Glyph name={props.icon} size={20} color={theme.ink} />}
        <View style={styles.rowText} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
          <Text style={[styles.rowLabel, props.heavy && styles.rowLabelHeavy]}>{props.label}</Text>
          {props.note ? <Text testID={noteId} nativeID={noteId} style={styles.sub}>{props.note}</Text> : null}
        </View>
        <View pointerEvents="none" importantForAccessibility="no-hide-descendants" accessibilityElementsHidden aria-hidden>
          <Switch value={props.value} tabIndex={-1} ref={web ? pictureOnly : undefined} />
        </View>
      </Pressable>
      {/* Outside the row, so it never takes a place in it. */}
      {hintId ? <Text nativeID={hintId} style={styles.unseen}>{props.hint}</Text> : null}
    </>
  );
}

/**
 * On the web the switch is drawn around a real checkbox that the row's tabIndex does not reach (react-native-web puts it
 * on the wrapper) and that has no name: a second, nameless stop after the row (tend memories audit 4; WCAG 2.2, 2.4.3,
 * 4.1.2). The row is the control; the checkbox is only its picture.
 */
function pictureOnly(input: unknown) {
  const el = input as HTMLInputElement | null;
  if (!el || typeof el.setAttribute !== 'function') return;
  el.tabIndex = -1;
  el.setAttribute('aria-hidden', 'true');
}

const styles = StyleSheet.create({
  // Padded so a label wrapped at large text stands clear of the next row's (WI21).
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 48, paddingVertical: 4 },
  rowPressed: { opacity: 0.7 },
  rowDisabled: { opacity: 0.45 },
  rowText: { flex: 1, gap: 2 },
  rowLabel: { fontSize: 15, fontWeight: '400', color: theme.ink },
  rowLabelHeavy: { fontWeight: '600' },
  sub: { fontSize: 13, color: theme.muted },
  unseen: { display: 'none' },
});
