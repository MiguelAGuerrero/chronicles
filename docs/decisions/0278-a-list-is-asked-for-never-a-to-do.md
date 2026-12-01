# 0278. A list is asked for, never a to-do: Reminders from anywhere

Date: 2026-12-01 · Status: accepted · Area: chronicle, reminders, vision · Amends: none (pulls 0032; applies 0121, 0176, 0230) · From:
the owner's request of Nov 28 and their answers (Nov 28, Dec 1), `specs/reminders-anywhere`

## Context
"Remind me here" (0032) flags a moment and the next walk that passes within 75 m brings it back. Nothing let the owner see
every moment they had flagged, or circle back to one, unless they were next to it. The owner asked for the pull half: see and
reach the flagged moments when they choose, with no background location (firing outside a walk stays deferred). The vision
gate judged it **aligned if reshaped**: the risk is a to-do list ("a card or screen that lists what is left to find", 0230;
"Scores, streaks, completion"; "Nagging"), and the steward's review of the built slice (Dec 1) found no breach, and asked for
the shape to be recorded so it is not argued twice or copied where it does not fit.

## Decision
The owner's calls, Nov 28 and Dec 1:
- **A list is asked for.** Memories' contents has **Reminders**, between Reactions and Hidden. It opens one list of the
  moments whose reminder is live, each as its ordinary card, **oldest first by when each moment was kept**. The list is read
  when it is opened and never while it is open; it is put away when Memories loses focus.
- **No remainder, count, completion or order by distance.** No number, badge, dot, due, fired, overdue or "n left" anywhere;
  a row that goes goes quietly; the screen's words state and never instruct (the empty line is "No moment has a
  reminder."); the row Back lands on is brought into view and marked in no way. Nothing ranks a moment by a reminder, and
  nothing else in the app shows a reminder this way (RA17).
- **The name is "Reminders"**, the word the app already uses for the thing.
- **Reached through "When I get there"** (0121): a moment's viewer keeps its place as Navigate's destination and starts
  nothing; a saved destination is **replaced** as Explore's When I get there replaces it, and the menu item says so in a
  second line before the tap; it is absent while a walk is open. Navigate's bar calls a place whose name was not read **"To
  Your reminder"** (the owner, Dec 1: "\"To Your reminder\" (Recommended)").
- **A row's "…" is Open and Show on the map**; Show on the map frames exactly one moment, never "all flagged".
- **0230 does not govern the outing** (the owner, Nov 28); this record does not touch that.

## Consequences
- **Not a precedent for a to-do, bucket or planning list.** This list is of moments the owner kept and chose to be reminded
  of, opened from Chronicle. It does not license a list of places to visit, things to do or what remains on Explore or
  Navigate, nor a count, a completion state or a "next" anywhere (VISION, Never; 0230, 0052).
- **Proposed for `docs/VISION.md`** (the owner's to make): a Precedents row, `| 0278 | Reminders from anywhere: a list the
  owner opens of the moments they flagged, oldest first by when kept, read when shown, with no count, remainder or
  completion, reached through When I get there; not a precedent for a to-do or planning list (reshaped at the gate, Nov 28)
  |`.
- `specs/reminders-anywhere/spec.md` (RA1-RA27, with RA5b, RA18b, RA23b); `.claude/rules/reminders.md`.
- Deferred, in `docs/DEFERRED.md`: Escape and the phone's hardware Back from the list and the Reactions lens; distance on a
  row; paging; a live-updating list; the row's reminder settings.
- Native unverified: `docs/NATIVE_UNVERIFIED.md`, "Reminders from anywhere".
