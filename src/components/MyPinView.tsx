import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { theme } from './ui';

/** The pin's mark: an ink teardrop 26 by 34, its tip the exact point (the owner approved candidate A of specs/pins/mark.png, Nov 30). */
export const MY_PIN_W = 26;
export const MY_PIN_H = 34;

/**
 * The walker's own pin on the map (PN11, decision 0277): plain ink with a white edge and a white dot, no number and no
 * name, never the accent or the found green. Told from a moment's pin (a 36 px round head on a stem), a "?" (a rounded
 * square), a star (a round disc), the destination's ring and the bells and clocks by its shape: a point. It is drawn the
 * same alone, merged with others (no count) and beside a moment's pin. The map anchors its bottom at the point and owns
 * the tap and the spoken name.
 */
export function MyPinView() {
  return (
    <View testID="own-pin-mark" pointerEvents="none" style={styles.box}>
      <Svg width={MY_PIN_W} height={MY_PIN_H} viewBox="0 0 30 38">
        <Path d="M15 37C15 37 2.5 23 2.5 14a12.5 12.5 0 0 1 25 0C27.5 23 15 37 15 37z" fill={theme.ink} stroke="#ffffff" strokeWidth={2.2} strokeLinejoin="round" />
        <Circle cx={15} cy={14} r={4.6} fill="#ffffff" />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { width: MY_PIN_W, height: MY_PIN_H },
});
