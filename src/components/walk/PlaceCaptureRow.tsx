import { StyleSheet, View } from 'react-native';
import { Icon, type IconName } from '../icons';
import { Button, theme } from '../ui';

/**
 * A place's capture row (capture-at-a-place CA1, CA1b; place-details PD7, the owner, Jan 1: "just have icons instead of
 * words"): the capture stack's three kinds, in ink, each its icon, spoken in words, at least 44 pt, in one row. A tap closes the card and begins that capture for the place; nothing is armed.
 * The stack's own kinds and icons, never a menu (VISION.md: a capture behind a menu is a Never).
 */
export function PlaceCaptureRow(props: { place: string | null; onCamera: () => void; onVoice: () => void; onNote: () => void; disabled?: boolean }) {
  // A "?" is spoken as "this place": its name is said only once the moment kept reveals it (decision 0247).
  const place = props.place ?? 'this place';
  const items: { id: string; icon: IconName; word: string; spoken: string; onPress: () => void }[] = [
    { id: 'mark-camera', icon: 'camera', word: 'Camera', spoken: `Camera: a photo or video of ${place}`, onPress: props.onCamera },
    { id: 'mark-voice', icon: 'mic', word: 'Voice', spoken: `Voice: a voice memo about ${place}`, onPress: props.onVoice },
    { id: 'mark-note', icon: 'document-text', word: 'Note', spoken: `Note: a note about ${place}`, onPress: props.onNote },
  ];
  return (
    <View style={styles.row} testID="mark-row">
      {items.map((it) => (
        <Button key={it.id} testID={it.id} variant="secondary" label={it.word} spokenLabel={it.spoken} onPress={it.onPress} disabled={props.disabled} style={styles.btn}>
          <Icon name={it.icon} size={22} color={theme.ink} />
        </Button>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 8, width: '100%' },
  // Three across beside the capture column even at 320; 48 high, above the 44 pt minimum.
  btn: { flex: 1, minHeight: 48, paddingHorizontal: 4, paddingVertical: 4 },
});
