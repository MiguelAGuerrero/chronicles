// @layer core
export type Section = 'memories' | 'walks' | 'days' | 'map' | 'media';

/**
 * Which Chronicle section to be on after the app moved to `path` (RM1).
 * Chronicle opens on Memories: leaving it for another tab or the walk puts it
 * back. A replay or a day opened from a section keeps it, so Back returns to
 * the list it came from. (The first replay after a walk sets Memories itself
 * as it leaves, RM3: the router's pathname carries no query to tell it by.)
 */
export function sectionOnRoute(current: Section, path: string): Section {
  return keepsSection(path) ? current : 'memories';
}

/** A replay, a day or Chronicle itself (`/`, HC1): the app has not been elsewhere, so this is not a new open of Chronicle. */
export function keepsSection(path: string): boolean {
  const p = path.split('?')[0];
  return p.startsWith('/replay/') || p.startsWith('/day/') || p === '/';
}

/** The sheet's lists as the map shows them (`SheetMode['kind']` in `HomeSheet`). */
export type SheetKind = 'summary' | 'walks' | 'days' | 'place' | 'day';

/**
 * The section the sheet names (SB1, SB4): the walks list Walks, the days list Days, the sheet at rest Map. A place's
 * walks and a day's timeline keep the section they were opened from.
 */
export function sectionOfSheet(kind: SheetKind, current: Section): Section {
  if (kind === 'walks' || kind === 'days') return kind;
  if (kind === 'summary') return 'map';
  return current;
}

/** The sheet a section opens (SB2): Walks and Days that list, Map the sheet at rest. */
export function sheetForSection(section: 'walks' | 'days' | 'map'): 'summary' | 'walks' | 'days' {
  return section === 'map' ? 'summary' : section;
}

/** What a press on a section pill does (contents-pill CPB2): open the Contents, or select the section as it always did. */
export type PillPress = 'contents' | 'select';

/**
 * A press on the selected Memories pill opens the Contents while Contents is on offer (the page is read and no sub-screen is up,
 * CPB3); every other press selects: an unselected pill, a selected Walks, Days, Map or Media (SB2: the sheet shows the list again),
 * and a selected Memories pill with nothing to open.
 */
export function pillPress(pill: Section, current: Section, offered: boolean): PillPress {
  return pill === 'memories' && current === 'memories' && offered ? 'contents' : 'select';
}

/** The chevron is the press's own answer drawn: the pill shows it exactly when a press on it opens the Contents (CPB2). */
export function showsChevron(pill: Section, current: Section, offered: boolean): boolean {
  return pillPress(pill, current, offered) === 'contents';
}

/** A pill's least width and height, in points (X0; ui-patterns): the shortest label's pill, Map, is about 40 wide on its own, so the clamp lifts it. */
export const PILL_MIN = 44;

/** Below this window width the section bar's pills tighten (CPB4): the chevron needs about 17 px a 320 px phone's row does not have. */
export const NARROW_BAR = 360;

/**
 * A pill's side padding: 6 px, and 3 px below `NARROW_BAR` wide (the owner's "about 3-4 px", measured: 3 leaves room for the chevron and
 * the 44 px clamp on a 320 px phone where 6 does not; contents-pill plan, "The fit").
 */
export function pillPad(width: number): number {
  return width < NARROW_BAR ? 3 : 6;
}
