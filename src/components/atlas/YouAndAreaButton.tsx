import { Pressable, StyleSheet, useWindowDimensions } from 'react-native';
import type { Bounds } from '../../lib/geo';
import { Icon } from '../icons';
import { theme } from '../ui';

/**
 * "Show you and <the area>" (specs/you-and-the-area, YA1-YA5): a round edge button in Locate's column, Locate's own look (the 44 pt
 * white disc, an ink glyph, never the accent), drawn by the Explore tab and Navigate's raised Explore sheet while an area is selected
 * and your position is known. A tap fits the map once to the box (`youAndArea`); nothing is kept. On web the box it fits is
 * `data-box` (west,south,east,north), for the journey.
 */
export function YouAndAreaButton(props: { label: string; box: Bounds; onPress: () => void; bottom: number; right?: number; zIndex?: number }) {
  const { width } = useWindowDimensions();
  const right = props.right ?? Math.max(12, (width - 640) / 2 + 12);
  return (
    <Pressable
      testID="you-and-area"
      accessibilityRole="button"
      accessibilityLabel={props.label}
      onPress={props.onPress}
      {...{ dataSet: { box: props.box.map((x) => x.toFixed(6)).join(',') } }}
      style={({ pressed }) => [styles.edgeBtn, { right, bottom: props.bottom }, props.zIndex != null && { zIndex: props.zIndex }, pressed && styles.pressed]}
    >
      <Icon name="scan-outline" size={22} color={theme.ink} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  // Small round controls at the map's edges, as Locate's.
  edgeBtn: {
    position: 'absolute', width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center',
    backgroundColor: theme.surface, borderWidth: 1, borderColor: theme.edge,
    shadowColor: '#000', shadowOpacity: 0.15, shadowRadius: 4, shadowOffset: { width: 0, height: 1 }, elevation: 3,
  },
  pressed: { opacity: 0.8 },
});
