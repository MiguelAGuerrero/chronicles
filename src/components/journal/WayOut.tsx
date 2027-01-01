import { Pressable, StyleSheet, Text } from 'react-native';
import { WAY_OUT } from '../../lib/journal/lines';
import { linkKeys } from '../linkKeys';
import { theme } from '../ui';

/**
 * The way out of a journal with nothing kept (FJ4, FJ11-FJ13, decision 0312): one line of underlined ink under today's
 * date. Its target is a thumb's height and only as wide as its words, so the rest of the page stays the pen.
 */
export function WayOut(props: { onOpen: () => void }) {
  return (
    <Pressable testID="way-out" role="link" accessibilityRole="link" accessibilityLabel={WAY_OUT} onPress={props.onOpen} {...linkKeys(props.onOpen)} style={({ pressed }) => [styles.link, pressed && styles.pressed]}>
      <Text style={styles.words}>{WAY_OUT}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  link: { minHeight: 44, maxWidth: '100%', alignSelf: 'flex-start', justifyContent: 'center' },
  pressed: { opacity: 0.8 },
  words: { color: theme.ink, fontSize: 15, lineHeight: 22, textDecorationLine: 'underline' },
});
