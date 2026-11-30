// @layer view
import { useCallback, useState } from 'react';
import { AccessibilityInfo } from 'react-native';
import type { LngLat } from '../types';
import { myPins } from './index';

interface PinSpotState {
  saving: boolean;
  /** The words of a failed save, for the card that asked (PN21); none otherwise. */
  words: string | null;
  /** Which point the words belong to, so another spot's card never shows them. */
  key: string | null;
}

const keyOf = (at: LngLat): string => `${at[0]},${at[1]}`;

/**
 * Pin this spot (PN1, PN10, PN21): keeps the pressed point on a tap, one at a time while it saves so a second tap keeps no second pin,
 * says "Spot pinned." to a screen reader once (nothing is drawn in words), and on a failure keeps the card with its words and
 * the same button as Retry. The card's own host closes the card in `kept`.
 */
export function usePinSpot() {
  const [state, setState] = useState<PinSpotState>({ saving: false, words: null, key: null });
  const run = useCallback(async (at: LngLat, kept: (said: string) => void) => {
    setState({ saving: true, words: null, key: keyOf(at) });
    const r = await myPins.place(at);
    if (r.ok) {
      setState({ saving: false, words: null, key: null });
      AccessibilityInfo.announceForAccessibility(r.said);
      kept(r.said);
    } else {
      setState({ saving: false, words: r.words, key: keyOf(at) });
    }
  }, []);
  return {
    saving: state.saving,
    run,
    /** The failure words of the spot this card is for, or none. */
    wordsFor: (at: LngLat): string | null => (state.key === keyOf(at) ? state.words : null),
  };
}
