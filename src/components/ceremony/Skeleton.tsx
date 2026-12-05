import { useEffect, useState } from 'react';
import { Animated, Platform, type StyleProp, type ViewStyle } from 'react-native';
import { PULSE } from '../../lib/ceremony/media';
import { MOTION } from '../../lib/motionTokens';
import { theme } from '../ui';

/**
 * A placeholder where a medium will be while it loads (RR23, decision 0087): a soft pulse, still with reduce motion. No
 * spinner, no count; a screen reader hears "Loading". `field` is the layer a card asks for, `theme.bg` over the card's
 * ground `theme.line`, which is a tone lighter than it at both ends of the pulse (a `theme.line` layer on that ground
 * could not be seen, video loading VL2); the memo's waveform, on white, keeps `theme.line`. `silent` leaves the name to
 * the view that holds it (a video's stand names itself once, VL7).
 */
export function Skeleton({ style, still, testID, field, silent }: { style?: StyleProp<ViewStyle>; still: boolean; testID: string; field?: boolean; silent?: boolean }) {
  const [glow] = useState(() => new Animated.Value(PULSE.low));
  useEffect(() => {
    if (still) {
      glow.setValue(PULSE.still);
      return;
    }
    const native = Platform.OS !== 'web';
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(glow, { toValue: PULSE.high, duration: MOTION.pulse, useNativeDriver: native }),
        Animated.timing(glow, { toValue: PULSE.low, duration: MOTION.pulse, useNativeDriver: native }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [still, glow]);
  return (
    <Animated.View
      testID={testID}
      accessible={!silent}
      accessibilityLabel={silent ? undefined : 'Loading'}
      accessibilityState={silent ? undefined : { busy: true }}
      pointerEvents="none"
      style={[{ backgroundColor: field ? theme.bg : theme.line }, style, { opacity: glow }]}
    />
  );
}
