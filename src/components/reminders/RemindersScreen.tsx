import { useEffect, useRef } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { placedContext } from '../../lib/reminders/lens';
import { BACK_LABEL, BACK_WORD, REMINDERS, REMINDERS_EMPTY, REMINDERS_FAILED, TRY_AGAIN } from '../../lib/reminders/lines';
import type { ContextEntry } from '../../lib/resurface/shell';
import type { MomentView } from '../../lib/resurface/types';
import type { Walk } from '../../lib/types';
import { MomentCard } from '../chronicle/MomentCard';
import { Icon } from '../icons';
import { Button, theme } from '../ui';

/**
 * The reminders list (specs/reminders-anywhere, RA2, RA5, RA8-RA10, RA18, RA20-RA23, RA26): the moments flagged "Remind
 * me here", as one list of their ordinary cards, in the order the list gives. It says nothing of how many, of when a
 * reminder fires or fired, or of what remains: a title, the cards, and, when there is nothing to show, one line. The
 * list is the lens's layout (`LensScreen`) with its own words. It sets no list role and no label with a number (RA20).
 * `rows` is null until the first read answers: nothing is said then, so an empty line never stands for a read not made.
 */
export function RemindersScreen(props: {
  rows: MomentView[] | null;
  failed: boolean;
  walks: Record<string, Walk>;
  context: Record<string, ContextEntry | undefined>;
  now: number;
  /** The row Back from the viewer lands on (RA11), and how to bring it into view. */
  landOn: string | null;
  scrollTo: (y: number) => void;
  onBack: () => void;
  onRetry: () => void;
  onOpen: (m: MomentView) => void;
  onWalk: (walkId: string) => void;
  onMore: (m: MomentView) => void;
}) {
  const { landOn, scrollTo } = props;
  // The landing row is brought into view once, when it has been laid out (its place is known only then).
  const landed = useRef<string | null>(null);
  useEffect(() => {
    landed.current = null;
  }, [landOn]);
  return (
    <View style={styles.wrap} testID="reminders-screen">
      <Pressable testID="reminders-back" accessibilityRole="button" accessibilityLabel={BACK_LABEL} onPress={props.onBack} style={styles.back}>
        <Icon name="chevron-back" size={20} color={theme.ink} />
        <Text style={styles.backText}>{BACK_WORD}</Text>
      </Pressable>
      <Text style={styles.title} accessibilityRole="header" testID="reminders-title">{REMINDERS}</Text>
      {props.failed ? (
        <View style={styles.failed}>
          <Text style={styles.failedText} testID="reminders-failed">{REMINDERS_FAILED}</Text>
          <Button testID="reminders-retry" label={TRY_AGAIN} variant="secondary" onPress={props.onRetry} />
        </View>
      ) : props.rows && props.rows.length === 0 ? (
        <Text style={styles.hint} testID="reminders-empty">{REMINDERS_EMPTY}</Text>
      ) : null}
      {!props.failed &&
        (props.rows ?? []).map((m) => (
          <View
            key={m.id}
            onLayout={(e) => {
              if (landOn === m.id && landed.current !== m.id) {
                landed.current = m.id;
                scrollTo(e.nativeEvent.layout.y);
              }
            }}
          >
            <MomentCard
              moment={m}
              walk={m.walkId ? props.walks[m.walkId] : undefined}
              context={placedContext(props.context[m.id], m.capture.lat != null)}
              now={props.now}
              onOpen={() => props.onOpen(m)}
              onWalk={props.onWalk}
              onMore={() => props.onMore(m)}
            />
          </View>
        ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 14 },
  back: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 44, alignSelf: 'flex-start' },
  backText: { color: theme.ink, fontSize: 16 },
  title: { color: theme.ink, fontSize: 28, fontWeight: '700' },
  hint: { color: theme.muted, fontSize: 15 },
  failed: { gap: 14, alignItems: 'flex-start' },
  failedText: { color: theme.ink, fontSize: 16, lineHeight: 23 },
});
