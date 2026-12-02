// @layer core
import { formatDistance, formatDistanceNear } from '../format';
import { START_OFF } from '../locate/notice';
import { byRoadLine } from '../roads/words';
import type { Units } from '../units';
import { bandWidthM } from './areas';

/*
 * What the journey page says (OJ1, OJ2, OJ7, OJ9, OJ21, OJ22, OJ25, OJ27): in words; a distance is the only figure, never a time, a
 * count of places or a comparison.
 */
export const WHERE_LABEL = 'Where to?';
export const CHIPS_LINE = "What you'd like on the way";
export const NOWHERE_LABEL = 'Nowhere in particular';
export const HERE_LABEL = 'Around here';
export const SEE_LABEL = 'See this journey';
export const BACK_LABEL = 'Back';
export const CHANGE_LABEL = 'Change where to';
export const UNFOUND_LINE = 'Named when you reach it.';
export const READS_LINE = 'Looking ahead reads the map around that place.';
export const INTRO_LINE = 'Name a place, or stay around here.';
export const LOOP_LINE = 'A loop, back where it starts.';
export const ONEWAY_LINE = 'One way.';

const MI_M = 1609.344;

/** OJ9: how far a destination is in a straight line, worded "away": whole units from ten of them on. */
export function awayLine(m: number, units: Units): string {
  const big = units === 'mi' ? m / MI_M : m / 1000;
  return `${big >= 10 ? `${Math.round(big)}\u00a0${units}` : formatDistanceNear(m, units)} away`;
}

const list = (xs: readonly string[]): string => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);

/**
 * OJ21, RE17: a card's summary: the places in order, what it includes by kind, in each chip's word for a sentence (`chipWord`: a kind's
 * noun from the one table, a shop chip's label; decision 0264), and the distance on foot when there is any.
 */
export function cardSummary(j: { places: readonly (string | null)[]; labels: readonly string[]; footM: number; roadM?: number | null }, units: Units): string {
  const where = list(j.places.map((p) => p ?? HERE_LABEL));
  // RE17: the distance by road last, beside the distance on foot, where the road is known.
  return `${where}. ${list(j.labels)}.${j.footM > 0 ? ` ${formatDistance(j.footM, units)} on foot.` : ''}${j.roadM ? ` ${byRoadLine(j.roadM, units)}.` : ''}`;
}

/** OJ23: what a town holds of what you asked for, in each chip's word for a sentence (`chipWord`, decision 0264); never how much or how good. */
export const townLine = (labels: readonly string[]): string => `${list(labels.map((l, i) => (i ? l.toLowerCase() : l)))} here.`;

/** OJ24: a chapter: a walk with its distance, or one stop. */
export function chapterLine(c: { stops: number; lengthM: number; loop: boolean }, units: Units): string {
  if (c.stops <= 1) return 'One stop.';
  return `A walk of ${formatDistance(c.lengthM, units)}, ${c.loop ? 'back where it starts' : 'one way: the way back is yours'}.`;
}

/** OJ41: a step of the reach: the nearest is "Close by" (what a walk reaches), the others a distance. */
export const reachLabel = (m: number, units: Units): string => (m <= 0 ? 'Close by' : formatDistance(m, units).replace(/\.0(?=[ \u00a0])/, ''));

/** OJ41: the steps of the reach beyond close by, in the units setting. */
export const reachSteps = (units: Units): number[] => (units === 'mi' ? [3, 10, 25].map((x) => Math.round(x * MI_M)) : [5000, 15000, 40000]);

/** OJ22: chips on and nothing to propose. */
export const nothingLine = (place: string | null): string => (place ? `Little of that toward ${place}.` : 'Little of that close by.');

export const READ_FAILED_LINE = "Couldn't read the map there.";
export const REACH_LINE = 'How far to look';
export const ANOTHER_LABEL = 'Another like this';
export const NO_OTHER_LINE = 'No other like it within reach.';
export const FURTHER_LABEL = 'Look further';
/** OJ22 (audit 17): the next move names only a control that is on the page. */
export const nextMoveLine = (canLookFurther: boolean): string => (canLookFurther ? 'Switch on another chip, or look further.' : 'Switch on another chip.');
export const TOWNS_LINE = 'Reading the towns…';
/** OJ27 (audit 22): said once with a destination. */
export const STRAIGHT_LINE = 'Distances to towns are straight lines; Maps knows the road.';
export const RETRY_LABEL = 'Try again';
export const TOWNS_FAILED_LINE = "Couldn't read the list of towns.";
export const MAPS_FAILED_LINE = "Couldn't open Maps.";
export const DISMISS_LABEL = 'Dismiss';
export const PEEK_LABEL = 'Show the map';
export const UNPEEK_LABEL = 'Show the journeys';
export const UNDO_LABEL = 'Undo';
export const ANOTHER_LINE = 'Planned again from other places.';

/** OJ41 (ui 1): what a wider reach looked at, said under it once the towns are read: their names, or that there was none. */
export const lookedLine = (names: readonly string[]): string => (names.length ? `Looked in ${list(names)}.` : 'No town within that reach: this is around here.');

/** OJ29: the session between towns: the town it is headed toward and how far, in a straight line; with no position yet, the town alone. No ordinal word. */
export const towardLine = (town: string, m: number | null, units: Units): string => (m == null ? `Toward ${town}.` : `Toward ${town}. ${awayLine(m, units)}.`);
/** OJ30: within reach of a town: said, and the way through its stops offered, never begun for you. */
export const hereLine = (town: string): string => `${town} is here.`;
export const WAY_LABEL = 'Show the way';
export const PASS_LABEL = 'Pass by';
export const PASS_HINT = 'Lets this town go';
export const NO_TOWN_LINE = 'No town ahead.';
/**
 * Over Start for a journey that names a town: where recording begins (audit 47): here, with a position; with none yet it begins at
 * the first fix, so the line says toward the town and not "from here" (OF1, the steward's 1). The Towns view, which has a position,
 * calls it with the town alone.
 */
export const startLine = (town: string, position: 'here' | 'none' = 'here'): string => (position === 'here' ? `Start records from here, toward ${town}.` : `Start records toward ${town}.`);
/** The line over Start (OF1): `startLine`; with location refused, the recorder's own words and no new copy (the owner, Dec 2). */
export const startNote = (o: { town: string; position: 'here' | 'none' | 'refused'; platform: 'web' | 'native' }): string => (o.position === 'refused' ? START_OFF[o.platform] : startLine(o.town, o.position));
export const leftOutLine = (town: string): string => `Left ${town} out.`;
export const FOLLOW_LABEL = 'Follow this';
export const LEAVE_OUT_LABEL = 'Leave this town out';
/** OJ50: said of a town you have not been in on a recorded outing; never of a place, and nothing is said of the others. */
export const NEW_TOWN_LINE = 'New to you.';

/** DO5, DO6: the far question's first answer, at every distance. */
export const START_NOW_LABEL = 'Start now';
/** DO7: what Start now does for a place past what can be reached on foot. */
export const START_FAR_HINT = 'Records from here, the drive included, with the place ahead.';
/** DO7 (drive-in-the-outing audit 2): the same thing on the card's face, where it can be read before the tap. */
export const startFarLine = (place: string): string => `Start now records from here, toward ${place}.`;

/*
 * The Towns view (specs/journey-pick; the owner approved these words as drawn, 2026-12-01): a row under the journeys opens it; a closed row
 * is a name and a distance, an opened one says what the town reads and has the one control. No count, ordinal, tick or time.
 */
export const TOWNS_ENTRY_LABEL = 'Towns on the way';
export const WIDTH_LINE = 'How wide to look';
/** The one control of an opened row: its label follows the action, and the spoken name is the label with the town (JP36). */
export const TAKE_LABEL = 'Take this town along';
export const THROUGH_LINE = 'Your way goes through here.';
export const LOOKING_LINE = 'Looking.';
export const NO_STOP_LINE = 'No stop is planned here.';
export const WHERE_IT_ENDS_LINE = 'Where it ends.';
export const TAKE_HINT_LINE = 'Open a town to take it along.';
/** JP44: a town is taken and no chip is on: Your way plans stops from the chips, so one is needed. The idiom of OJ22's next-move line. */
export const CHIP_NEEDED_LINE = 'Switch on a chip.';
/** The name of Your way: the one journey the person made, kept in the Towns view and never among the proposals (JP13, JP37). */
export const YOURS_NAME = 'Your way';

/** JP36: the control's visible label; it flips with the action. */
export const takeLabel = (taken: boolean): string => (taken ? LEAVE_OUT_LABEL : TAKE_LABEL);
/** JP36, JP28: the control's spoken name: its label, then the town (the visible label is inside it, WCAG 2.5.3). */
export const takeSpoken = (taken: boolean, town: string): string => `${takeLabel(taken)}: ${town}`;

/**
 * JP5: a step of the band's width, named by distance. Step 0 is OJ20's rule at this way's length (a fifth of it, between 3 and 10 km), in
 * whole units; the others are their own distance.
 */
export function bandStepLabel(stepM: number, lenM: number, units: Units): string {
  if (stepM > 0) return reachLabel(stepM, units);
  const unit = units === 'mi' ? MI_M : 1000;
  return reachLabel(Math.max(1, Math.round(bandWidthM(lenM) / unit)) * unit, units);
}
