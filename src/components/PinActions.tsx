import { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { canRename, CLOSE_LABEL, goLabel, NAME_LABEL, OPEN_IN_MAPS_LABEL, pinCard, REMOVE_LABEL, RENAME_LABEL, type PinCardHost, type StoredPin } from '../lib/myPins/core';
import { Button, theme } from './ui';

/**
 * A pin's card body (PN16, PN19, PN20, PN21), the same on the three maps that draw pins: its name or "Your spot", when it was
 * set in words, a way to go (the long press's own word on that map), Open in Maps, Remove and Close; and on Explore only, Rename,
 * a one-line field with the shared Done and Cancel (a keyboard on the walk or the ready map would cover the capture stack, PN26).
 * No photo, kind, count or Walk back here. The host places it where its long press card sits and owns what the buttons do.
 */
export function PinActions(props: {
  pin: StoredPin;
  host: PinCardHost;
  now: number;
  onGo: () => void;
  onMaps: () => void;
  /** Resolves with the words of a failed rename, or null once it is kept (PN21). */
  onRename?: (raw: string) => Promise<string | null>;
  onRemove: () => void;
  onClose: () => void;
}) {
  const card = pinCard(props.pin, props.host, props.now);
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(props.pin.name ?? '');
  const [failed, setFailed] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const save = async () => {
    if (!props.onRename || saving) return;
    setSaving(true);
    const words = await props.onRename(text);
    setSaving(false);
    setFailed(words);
    if (!words) setEditing(false);
  };

  return (
    <View testID="pin-card" style={styles.card} accessibilityViewIsModal>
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
          <Text testID="pin-title" accessibilityRole="header" style={styles.title}>{card.title}</Text>
          <Text testID="pin-set" style={styles.set}>{card.setLine}</Text>
          <View style={styles.row}>
            {card.actions.includes('go') ? <Button testID="pin-go" label={goLabel(props.host)} onPress={props.onGo} style={styles.half} /> : null}
            {card.actions.includes('maps') ? <Button testID="pin-maps" variant="secondary" label={OPEN_IN_MAPS_LABEL} onPress={props.onMaps} style={styles.half} /> : null}
          </View>
          <View style={styles.row}>
            {card.actions.includes('rename') && canRename(props.host) && props.onRename ? (
              <Button testID="pin-rename" variant="secondary" label={RENAME_LABEL} onPress={() => setEditing(true)} style={styles.half} />
            ) : null}
            {card.actions.includes('remove') ? <Button testID="pin-remove" variant="secondary" label={REMOVE_LABEL} onPress={props.onRemove} style={styles.half} /> : null}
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
