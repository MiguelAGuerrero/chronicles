// @layer shell
import { createStore, type Store } from '../store';

/** Whether the Memories page has Contents to open (`offered`), and whether its sheet is up (`open`). */
export interface ContentsState {
  offered: boolean;
  open: boolean;
}

export interface MemoriesContents {
  store: Store<ContentsState>;
  /** Memories says whether Contents is on offer: the page is read and no sub-screen is up. Taking the offer back closes the sheet. */
  offer(on: boolean): void;
  /** Opens the sheet, the section bar's press on the selected Memories pill; nothing while Contents is not on offer (CPB3, CPB7). */
  open(): void;
  close(): void;
}

/**
 * The Contents sheet's state, held outside `MemoriesScreen` so the section bar can open it (contents-pill CPB2) and the screen can say
 * when there is none to open (reactions audit 4). A press when Contents is not on offer, or twice quickly, changes nothing more.
 */
export function createMemoriesContents(): MemoriesContents {
  const store = createStore<ContentsState>({ offered: false, open: false });
  return {
    store,
    offer: (on) => store.set((s) => (s.offered === on && (on || !s.open) ? s : { offered: on, open: on ? s.open : false })),
    open: () => store.set((s) => (s.offered && !s.open ? { ...s, open: true } : s)),
    close: () => store.set((s) => (s.open ? { ...s, open: false } : s)),
  };
}

/** The app's one. */
export const memoriesContents = createMemoriesContents();
