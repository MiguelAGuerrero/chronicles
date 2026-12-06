import { useEffect, useState } from 'react';
import { Animated, Platform, type StyleProp, type ViewStyle } from 'react-native';
import { FIELD_PULSE, PULSE } from '../../lib/ceremony/media';
import { MOTION } from '../../lib/motionTokens';
import { theme } from '../ui';

/**
 * A placeholder where a medium will be while it loads (RR23, decision 0087): a soft pulse, still with reduce motion. No
 * spinner, no count; a screen reader hears "Loading". `field` is the layer a video's card asks for: `theme.edge` at a low
 * opacity (`FIELD_PULSE`) over the card's ground `theme.line`, a tone that shows on the card's white frame (a `theme.line`
 * layer on that ground could not be seen, video loading VL2, audit 5); the memo's waveform, on white, keeps `theme.line` and
 * `PULSE`. `silent` leaves the name to the view that holds it (a video's stand names itself once, VL7).
 */
export function Skeleton({ style, still, testID, field, silent }: { style?: StyleProp<ViewStyle>; still: boolean; testID: string; field?: boolean; silent?: boolean }) {
  const ends = field ? FIELD_PULSE : PULSE;
  const [glow] = useState(() => new Animated.Value(ends.low));
  useEffect(() => {
    if (still) {
      glow.setValue(ends.still);
      return;
    }
    const native = Platform.OS !== 'web';
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(glow, { toValue: ends.high, duration: MOTION.pulse, useNativeDriver: native }),
        Animated.timing(glow, { toValue: ends.low, duration: MOTION.pulse, useNativeDriver: native }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [still, glow, ends]);
  return (
    <Animated.View
      testID={testID}
      accessible={!silent}
      accessibilityLabel={silent ? undefined : 'Loading'}
      accessibilityState={silent ? undefined : { busy: true }}
      pointerEvents="none"
      style={[{ backgroundColor: field ? theme.edge : theme.line }, style, { opacity: glow }]}
    />
  );
}
