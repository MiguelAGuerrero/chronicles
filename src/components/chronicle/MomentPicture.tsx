import type { Faced } from '../../lib/moment';
import { Picture } from '../Picture';
import { useState } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { thumbShown } from '../../lib/thumbPlan';
import { useStill } from '../../lib/thumbs/useStill';
import { VideoMark } from '../VideoMark';

import { useMediaUri } from '../../lib/useMediaUri';
import { captureIcon, Icon } from '../icons';
import { theme } from '../ui';

/**
 * A moment's picture: a photo's small copy (TH4), else its file; a video's
 * still under its play mark (VS3, VS4), else its glyph; a note or a memo shows
 * its kind on a soft ground (RM18). A photo or video with no copy yet asks for
 * one (VS2). Decorative: the words around it say what it is. It fills its box (`cover`, every host's default) or shows the picture
 * whole in it (`contain`, the replay's grid: whole-pictures WF5, decision 0287); the ground behind a bar is the card's own grey then, the
 * soft one otherwise, chosen here and nowhere else.
 */
export function MomentPicture(props: { capture: Faced; style?: StyleProp<ViewStyle>; iconSize?: number; fit?: 'cover' | 'contain' }) {
  const { capture } = props;
  const fit = props.fit ?? 'cover';
  const [copyBroken, setCopyBroken] = useState(false);
  const [broken, setBroken] = useState<string | null>(null);
  // The still to show: the row's, or one made or replaced since it was read; it asks for one it lacks (VS2).
  const row = useStill(capture);
  const ref = capture.kind === 'photo' || capture.kind === 'video' ? thumbShown(row, copyBroken) : null;
  const uri = useMediaUri(ref ? { ...capture, file_path: ref } : null);
  return (
    <View style={[styles.box, { backgroundColor: fit === 'contain' ? theme.line : '#ebe7df' }, props.style]} accessible={false}>
      {uri && broken !== uri ? (
        <Picture
          uri={uri}
          style={StyleSheet.absoluteFill}
          fit={fit}
          onError={() => (ref === row.thumb_path && ref !== capture.file_path && capture.kind === 'photo' ? setCopyBroken(true) : setBroken(uri))}
        />
      ) : (
        <Icon name={captureIcon(capture)} size={props.iconSize ?? 28} color={theme.muted} />
      )}
      {capture.kind === 'video' && uri && broken !== uri ? <VideoMark style={styles.mark} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  mark: { position: 'absolute', right: 4, bottom: 4 },
  box: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
});
