// @layer core
/**
 * Every sentence and label the reminders list writes (specs/reminders-anywhere, RA1, RA7, RA8, RA10, RA12, RA20-RA23,
 * RA25). Plain and quiet: they state and never instruct, hold no digit and no count, and say nothing of a reminder's
 * history or of what remains. A test reads every line and label listed here.
 */

/** The contents row and the list's title (RA1, RA2): the noun the app already uses for the thing. */
export const REMINDERS = 'Reminders';
export const REMINDERS_HINT = 'Moments you asked to be reminded of';
/** With no live reminder (RA8): a statement, with no verb for setting one. */
export const REMINDERS_EMPTY = 'No moment has a reminder.';
/** A read that failed (RA10): said, with no list and never the empty line. */
export const REMINDERS_FAILED = 'Couldn’t read your reminders.';
export const TRY_AGAIN = 'Try again';
/** The viewer's When I get there (RA12, RA25), and what it is named when its place is unread. */
export const WHEN_I_GET_THERE = 'When I get there';
export const WHEN_REPLACES = 'When I get there: replaces the place you saved';
export const FLAGGED_MOMENT = 'Your flagged moment';

/** The menu line for When I get there: it says a saved destination is replaced only when one is saved (RA25). */
export const goLabel = (saved: boolean): string => (saved ? WHEN_REPLACES : WHEN_I_GET_THERE);

/** What a screen reader hears on the list's own controls (RA20): no list role and no number of items. */
export const BACK_LABEL = 'Return to the journal';
export const SCREEN_LABEL = REMINDERS;
export const RETRY_LABEL = TRY_AGAIN;
export const REMINDER_LABELS: readonly string[] = [BACK_LABEL, SCREEN_LABEL, RETRY_LABEL];

/** Every line the screen and the contents row write, for the tests that read them all (RA7, RA21, RA22). */
export const REMINDER_LINES: readonly string[] = [
  REMINDERS, REMINDERS_HINT, REMINDERS_EMPTY, REMINDERS_FAILED, TRY_AGAIN, WHEN_I_GET_THERE, WHEN_REPLACES, FLAGGED_MOMENT,
];
