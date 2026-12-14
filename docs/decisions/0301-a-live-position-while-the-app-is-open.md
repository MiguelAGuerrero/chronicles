# 0301. A live position while the app is open, nothing kept between walks; a reminder may fire between walks while the app is open, once a day

Date: 2026-12-14 · Status: accepted, waits on G40's build · Area: location, Explore, Navigate, reminders · Amends: [0273](0273-a-fresh-fix-when-a-screen-needs-where-you-are.md) ("Not a watch while Explore or Navigate is on screen"), NV17 (`specs/navigation-and-tabs`: "Nothing tracks while you stay on the tab"), [0032](0032-reminders-fire-on-every-walk.md) and [0036](0036-no-all-day-tracking.md)'s deferred "Remind me here firing outside a walk" (in part: with the app open) · Keeps: [0036](0036-no-all-day-tracking.md) (no all-day tracking: nothing is kept between walks, no background task), VISION.md Never "All-day tracking", [0275](0275-explore-says-no-walk-time-without-a-fix.md) (a fix that stops coming ages as today) · From: the owner's /investigate, in person, 2026-12-14 · Brief: `docs/research/continuous-location.md`

## Context
The owner (Dec 14): "Allow continuous location services. Only log gps when in a session". Between walks today each
screen that needs where you are reads one fix as it comes to the front and nothing watches after (0273, NV17); the dot
goes muted after five minutes and away after thirty (0275); GPS readings are kept only by a walk's recorder. The owner
had floated tracking all the time on Nov 27 and chose the one fix then. Asked what they ran into, they named all four:
the dot stale or muted, a wait for a fix at Start, Locate or a capture, a plan from a place already left, and "Remind
me here" not firing between walks.

## Decision
The owner's answers, in person, Dec 14:

- **"Live while app is open (Recommended)".** While Chronicles is in front, one location watch keeps the walker dot live
  on every map; it stops as the app goes to the back. The permission stays "While Using" (no "Always", no background
  task between walks). Nothing is stored between walks: no TracePoint, no GPS log, no visited row; readings are kept
  only by a walk the walker starts. Not "All the time, app closed too" (it would reverse 0036 and the Never line) and
  not an opt-in switch.
- **"Yes, while app is open".** A "Remind me here" may fire between walks while the app is in front, from the same
  watch. With the app closed it still does not (that needs background location: still deferred).
- **"Same card, any tab (Recommended)".** Between walks a reminder shows as the walk's own reminder card, its words and
  controls, over whatever tab or page is in front; no notification while the app is in front.
- **"Once a day per place (Recommended)".** Between walks a reminder fires at most once a calendar day; on a walk it
  fires once a walk as today; a "once" reminder still ends at its first fire.

## Consequences
- G40 builds the live position (`docs/STATUS.md`, Next evolutions); the reminders between walks are its second slice,
  named on the entry.
- 0036 holds in its rule: nothing tracks with the app in the back between walks, and nothing between walks is kept.
  VISION.md's Never row "All-day tracking" is unchanged; its "nearest thing" ("a moment's one fix") now reads with the
  live position: a moment outside a walk is placed from the watch's fresh fix.
- The spec lines that say the old (NV17's "Nothing tracks while you stay on the tab", current-position's "nothing
  watches in between", the reminders' "fires only on a walk") are reworded by the slice in the owner's doc.
- A fix never leaves the device (0005).
- Native, never run on a phone: the watch's battery cost with the app open, its stop on `AppState` background, iOS
  "Precise Location" off, and a reminder card over a tab.
