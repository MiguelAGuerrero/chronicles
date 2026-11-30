import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { Button, theme } from './ui';

/**
 * "Pin this spot" on a long press's card (PN1, pins ui 5): the card's secondary button, never the accent, with the pin's own small
 * glyph (the mark's teardrop, 12 by 15) so it says what it keeps, as Open in Maps carries its arrow. Its label turns "Try again" after a
 * failed save (PN21), and it waits while one is being saved (a second tap keeps no second pin).
 */
export function PinThisSpotButton(props: { label: string; busy: boolean; onPress: () => void; testID: string; style?: StyleProp<ViewStyle> }) {
  return (
    <Button testID={props.testID} variant="secondary" label={props.label} busy={props.busy} onPress={props.onPress} style={props.style}>
      <View style={styles.row}>
        <View testID="pin-glyph" pointerEvents="none">
          <Svg width={12} height={15} viewBox="0 0 30 38">
            <Path d="M15 37C15 37 2.5 23 2.5 14a12.5 12.5 0 0 1 25 0C27.5 23 15 37 15 37z" fill={theme.ink} />
            <Circle cx={15} cy={14} r={4.6} fill={theme.surface} />
          </Svg>
        </View>
        <Text style={styles.text}>{props.label}</Text>
      </View>
    </Button>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  text: { fontSize: 16, fontWeight: '600', color: theme.ink },
});
