// @layer shell
import { db } from '../db';
import { parsePicked, pickedToMeta } from '../presence/everydayKinds';
import { clampPass, clampRange, EXPLORE_RULES, KINDS, parseHidden, type Kind } from './explore';

/** Settings, kept in meta: the kinds switched off (E16), the "?" range (E20), the pocket alert (E19). */
export const HIDDEN_KEY = 'explore_hidden';
export const RANGE_KEY = 'explore_range';
export const PASS_KEY = 'explore_pass';
export const HAPTIC_KEY = 'explore_haptic';
/** PK18: the kinds there were when the choice was saved, so a kind added since is told from one switched on. */
export const KNOWN_KEY = 'explore_kinds_known';
/** Everyday places (EP2): the kinds of food and shop picked to show as signs, off until picked. */
export const EVERYDAY_KEY = 'everyday_kinds';

export interface ExploreSettings {
  hidden: Set<Kind>;
  rangeM: number;
  /** How close counts as passing a place (TC7). */
  passM: number;
  haptic: boolean;
  /** EP2: the everyday kinds picked; absent in a copy that never read them, so a save from it leaves them as they are. */
  everyday?: ReadonlySet<string>;
}

export const DEFAULT_SETTINGS: ExploreSettings = { hidden: new Set(), rangeM: EXPLORE_RULES.rangeDefault, passM: EXPLORE_RULES.passDefault, haptic: false, everyday: new Set() };

export async function loadSettings(): Promise<ExploreSettings> {
  const [hidden, range, haptic, known, pass, everyday] = await Promise.all([
    db.getMeta(HIDDEN_KEY), db.getMeta(RANGE_KEY), db.getMeta(HAPTIC_KEY), db.getMeta(KNOWN_KEY), db.getMeta(PASS_KEY), db.getMeta(EVERYDAY_KEY),
  ]);
  return {
    hidden: parseHidden(hidden, known), rangeM: range ? clampRange(Number(range)) : EXPLORE_RULES.rangeDefault, passM: pass ? clampPass(Number(pass)) : EXPLORE_RULES.passDefault,
    haptic: haptic === '1', everyday: new Set(parsePicked(everyday)),
  };
}

const listeners = new Set<(s: ExploreSettings) => void>();

/** Saves the settings; an open walk screen hears of it at once (E17: a kind switched back on shows at once). */
export async function saveSettings(s: ExploreSettings): Promise<void> {
  await Promise.all([
    db.setMeta(HIDDEN_KEY, JSON.stringify([...s.hidden])),
    db.setMeta(KNOWN_KEY, JSON.stringify(KINDS.map((k) => k.id))),
    db.setMeta(RANGE_KEY, String(clampRange(s.rangeM))),
    db.setMeta(PASS_KEY, String(clampPass(s.passM))),
    db.setMeta(HAPTIC_KEY, s.haptic ? '1' : '0'),
    ...(s.everyday ? [db.setMeta(EVERYDAY_KEY, pickedToMeta(s.everyday))] : []),
  ]);
  for (const fn of listeners) fn(s);
}

export function onSettings(fn: (s: ExploreSettings) => void): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}
