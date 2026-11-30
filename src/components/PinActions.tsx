import { useState } from 'react';
import { StyleSheet, Text, TextInput, View, type LayoutChangeEvent } from 'react-native';
import { canRename, CLOSE_LABEL, goLabel, NAME_LABEL, OPEN_IN_MAPS_LABEL, pinCard, pinCardStacked, REMOVE_LABEL, RENAME_LABEL, type PinCardHost, type StoredPin } from '../lib/myPins/core';
import { Button, theme } from './ui';

/**
 * A pin's card body (PN16, PN19, PN20, PN21), the same on the three maps that draw pins: its name or "Your spot", when it was
 * set in words, a way to go (the long press's own word on that map), Open in Maps, Remove and Close; and on Explore only, Rename,
 * a one-line field with the shared Done and Cancel (a keyboard on the walk or the ready map would cover the capture stack, PN26).
 * No photo, kind, count or Walk back here. The host places it where its long press card sits and owns what the buttons do.
 *
 * Layout (PN26, pins ui 2-4): where the card is wide enough the way to go and Open in Maps share a row; narrower (the walk's card
 * stops left of the capture column, and a 320 px phone) each has a row, so no label wraps. The last row holds Remove, Rename
 * (Explore) and Close, Close always last. A long name stops at two lines with an ellipsis.
 */
export function PinActions(props: {
  pin: StoredPin;
  host: PinCardHost;
  /** When the card is read (its set line says it in words); the card's own opening time when not given. */
  now?: number;
  onGo: () => void;
  onMaps: () => void;
  /** Resolves with the words of a failed rename, or null once it is kept (PN21). */
  onRename?: (raw: string) => Promise<string | null>;
  onRemove: () => void;
  onClose: () => void;
}) {
  const [opened] = useState(() => props.now ?? Date.now());
  const card = pinCard(props.pin, props.host, opened);
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(props.pin.name ?? '');
  const [failed, setFailed] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [width, setWidth] = useState<number | null>(null);
  const stacked = width != null && pinCardStacked(width);

  const save = async () => {
    if (!props.onRename || saving) return;
    setSaving(true);
    const words = await props.onRename(text);
    setSaving(false);
    setFailed(words);
    if (!words) setEditing(false);
  };

  const go = card.actions.includes('go') ? <Button testID="pin-go" label={goLabel(props.host)} onPress={props.onGo} style={styles.half} /> : null;
  const maps = card.actions.includes('maps') ? <Button testID="pin-maps" variant="secondary" label={OPEN_IN_MAPS_LABEL} onPress={props.onMaps} style={styles.half} /> : null;

  return (
    <View testID="pin-card" style={styles.card} accessibilityViewIsModal onLayout={(e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width)}>
      {editing ? (
        <View style={styles.rename}>
          <Text style={styles.label}>{NAME_LABEL}</Text>
          {/* 16 px or more on the web, so a phone's browser never zooms the page (react-native-web.md). */}
          <TextInput testID="pin-name" accessibilityLabel={NAME_LABEL} value={text} onChangeText={setText} autoFocus maxLength={80} returnKeyType="done" onSubmitEditing={() => void save()} style={styles.input} />
          <View style={styles.row}>
            <Button testID="pin-rename-done" label="Done" busy={saving} onPress={() => void save()} style={styles.half} />
            <Button
              testID="pin-rename-cancel"
              variant="secondary"
              label="Cancel"
              onPress={() => {
                setText(props.pin.name ?? '');
                setFailed(null);
                setEditing(false);
              }}
              style={styles.half}
            />
          </View>
        </View>
      ) : (
        <>
          <Text testID="pin-title" accessibilityRole="header" numberOfLines={2} style={styles.title}>{card.title}</Text>
          <Text testID="pin-set" numberOfLines={1} style={styles.set}>{card.setLine}</Text>
          {stacked ? (
            <>
              {go ? <View style={styles.row}>{go}</View> : null}
              {maps ? <View style={styles.row}>{maps}</View> : null}
            </>
          ) : (
            <View style={styles.row}>
              {go}
              {maps}
            </View>
          )}
          <View style={styles.row}>
            {card.actions.includes('remove') ? <Button testID="pin-remove" variant="secondary" label={REMOVE_LABEL} onPress={props.onRemove} style={styles.half} /> : null}
            {card.actions.includes('rename') && canRename(props.host) && props.onRename ? (
              <Button testID="pin-rename" variant="secondary" label={RENAME_LABEL} onPress={() => setEditing(true)} style={styles.half} />
            ) : null}
            <Button testID="pin-close" variant="secondary" label={CLOSE_LABEL} onPress={props.onClose} style={styles.half} />
          </View>
        </>
      )}
      {failed ? <Text testID="pin-failed" accessibilityRole="alert" style={styles.failed}>{failed}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: theme.surface, borderRadius: theme.radius, padding: 8, gap: 8, alignSelf: 'stretch' },
  title: { fontSize: 16, fontWeight: '700', color: theme.ink },
  set: { fontSize: 13, color: theme.muted },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  half: { flex: 1 },
  rename: { gap: 8 },
  label: { fontSize: 13, color: theme.muted },
  input: { fontSize: 16, color: theme.ink, borderWidth: 1, borderColor: theme.line, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 12, minHeight: 44 },
  failed: { fontSize: 13, color: theme.ink },
});
