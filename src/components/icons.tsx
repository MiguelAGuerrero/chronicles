import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';
import Svg, { Path } from 'react-native-svg';
import { OWN_GRID, OWN_STROKE, ownGlyph, type OwnGlyphName } from '../lib/explore/ownGlyphs';
import type { CaptureKind } from '../lib/types';

export type IconName = ComponentProps<typeof Ionicons>['name'];

export function Icon(props: { name: IconName; size?: number; color: string; testID?: string }) {
  return <Ionicons name={props.name} size={props.size ?? 24} color={props.color} accessible={false} testID={props.testID} />;
}

/**
 * An Ionicons glyph, or a drawing of our own where Ionicons has no fair one (decision 0306, `explore/ownGlyphs`): the same box as an
 * Icon of that size, stroked in Ionicons' outline weight; never heard (as Icon).
 */
export function Glyph(props: { name: IconName | OwnGlyphName; size?: number; color: string; testID?: string }) {
  const own = ownGlyph(props.name);
  const size = props.size ?? 24;
  if (!own) return <Icon name={props.name as IconName} size={size} color={props.color} testID={props.testID} />;
  return (
    <Svg width={size} height={size} viewBox={`0 0 ${OWN_GRID} ${OWN_GRID}`} accessible={false} testID={props.testID}>
      {own.stroke.map((d) => (
        <Path key={d} d={d} fill="none" stroke={props.color} strokeWidth={OWN_STROKE} strokeLinecap="round" strokeLinejoin="round" />
      ))}
      {(own.fill ?? []).map((d) => <Path key={d} d={d} fill={props.color} />)}
    </Svg>
  );
}

export const KIND_ICON: Record<CaptureKind | 'mixed', IconName> = {
  photo: 'camera',
  video: 'videocam',
  voice: 'mic',
  text: 'create',
  mixed: 'images',
};

export const KIND_LABEL: Record<CaptureKind, string> = {
  photo: 'Photo',
  video: 'Video',
  voice: 'Voice memo',
  text: 'Note',
};

/** The glyph a capture wears where its kind's icon is drawn: always its kind's (RX18); a reaction is never the head. */
export function captureIcon(c: { kind: CaptureKind }): IconName {
  return KIND_ICON[c.kind];
}
