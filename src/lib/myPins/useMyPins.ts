// @layer view
import { useEffect } from 'react';
import { useVisible } from '../deletion/useDeletions';
import { useStore } from '../useStore';
import type { StoredPin } from './core';
import { myPins } from './index';
import type { PinsState } from './shell';

const pinsOf = (s: PinsState): StoredPin[] => s.pins;

/**
 * The walker's pins, for a map that draws them (PN9, PN13, PN24): read once when the map mounts and again when one is kept,
 * renamed or its delete was stored; without the ones waiting in the Undo pill. Only Explore's, the ready and the walk's maps
 * call it (the import guard in `__tests__/my-pins/isolation.test.ts`).
 */
export function useMyPins(): StoredPin[] {
  const pins = useStore(myPins.store, pinsOf);
  useEffect(() => {
    void myPins.refresh();
  }, []);
  return useVisible(pins);
}
