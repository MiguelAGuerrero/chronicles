// @layer core
/**
 * Every sentence and label the reminders list writes (specs/reminders-anywhere, RA1, RA7, RA8, RA10, RA12, RA20-RA23,
 * RA25). Plain and quiet: they state and never instruct, hold no digit and no count, and say nothing of a reminder's
 * history or of what remains. A test reads every line and label listed here, and another that the screen sets no word
 * of its own outside this file (reminders audit 6).
 */

/** The contents row and the list's title (RA1, RA2): the noun the app already uses for the thing. */
export const REMINDERS = 'Reminders';
export const REMINDERS_HINT = 'Moments you asked to be reminded of';
/** With no live reminder (RA8): a statement, with no verb for setting one. */
export const REMINDERS_EMPTY = 'No moment has a reminder.';
/** A read that failed (RA10): said, with no list and never the empty line. */
export const REMINDERS_FAILED = 'Couldn’t read your reminders.';
export const TRY_AGAIN = 'Try again';

/** The viewer's When I get there (RA12). */
export const WHEN_I_GET_THERE = 'When I get there';
/** What Navigate's bar calls a place whose name was not read (the owner, Dec 1: "To Your reminder · 800 m away"). */
export const YOUR_REMINDER = 'Your reminder';
/** Said in the viewer's info line when the place could not be kept (reminders audit 1). */
export const KEEP_FAILED = 'Couldn’t keep the place.';
/** The menu item's second, muted line when a destination is already saved (RA25, reminders ui 2): no colon. */
export const REPLACES_NOTE = 'Replaces the place you saved';
/** That line, or nothing: with none saved, or not known to be, the item says nothing of replacing. */
export const goNote = (saved: boolean): string | null => (saved ? REPLACES_NOTE : null);

/** What a screen reader hears and what the screen's own controls say (RA20): no list role and no number of items. */
export const BACK_WORD = 'Journal';
export const BACK_LABEL = 'Return to the journal';
export const SCREEN_LABEL = REMINDERS;
export const RETRY_LABEL = TRY_AGAIN;
/** What the contents hold, in the words the name and the hint share (RA1). */
export const CONTENTS_LIST = 'threads, reactions, reminders, hidden, bring moments back and your data';
/** The contents' own spoken name, which names this list among the others (RA1). */
export const CONTENTS_LABEL = `Contents: ${CONTENTS_LIST}`;
/** The selected Memories pill's spoken name while it opens the contents (contents-pill CPB4): it is the button now, and says so. */
export const MEMORIES_PILL_LABEL = 'Memories, opens contents';
/** Its hint: what it opens, the list (contents-pill CPB4). */
export const CONTENTS_HINT = `${CONTENTS_LIST.charAt(0).toUpperCase()}${CONTENTS_LIST.slice(1)}`;
export const REMINDER_LABELS: readonly string[] = [BACK_WORD, BACK_LABEL, SCREEN_LABEL, RETRY_LABEL, CONTENTS_LABEL, MEMORIES_PILL_LABEL, CONTENTS_HINT];

/** Every line the screen and the contents row write, for the tests that read them all (RA7, RA21, RA22). */
export const REMINDER_LINES: readonly string[] = [
  REMINDERS, REMINDERS_HINT, REMINDERS_EMPTY, REMINDERS_FAILED, TRY_AGAIN, WHEN_I_GET_THERE, YOUR_REMINDER, KEEP_FAILED, REPLACES_NOTE,
];
