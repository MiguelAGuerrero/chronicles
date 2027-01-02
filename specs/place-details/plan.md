# Plan: place details and a cleaner places pack (PD1-PD22)

Two repositories, three steps. Each step can be stopped or undone without the next.

**As built (2027-01-02):** steps 2 and 3 are one branch and one build, since both wait for the app: phones read each area again once, not twice.
A found place the pack drops is drawn from its find (`withFinds`), which holds all its card needs, so `gone_at` serves the replays alone; it
also brings back pins lost to earlier rebuilds. The trial build takes
8,184 of 174,959 places out of the pack: 5,450 border markers, 617 splash pads and jets, 2,061 crowded machines and 56 second listings of an
artwork.

| Step | Where | What | What a person sees |
|---|---|---|---|
| 1 | chronicles | The card (PD1-PD9, PD14), and keeping what the pack drops (PD20, PD22) | The icon row and no note, at once; no maker yet |
| 2 | chronicles-data | The cleanup (PD16-PD19, PD21), published once the owner has read the removals | Fewer pins |
| 3 | chronicles-data | Maker and year, contract v10 (PD10-PD13, PD15) | The line, as each area is read again |

**The app goes first.** Today, when the pack drops a place, the phone forgets it: a found place loses its pin, and an old replay loses
"Passed ... without stopping" (`src/lib/summary.ts` reads the kept list as it is now). The cleanup would do that to about 2,000 machines at
once, so the app that keeps them ships before it (the steward's S1 and S2). Step 1's tests need v10's example pack, so step 3's branch is
written beside step 1 and held.

## chronicles-data

A merge to `main` that touches `src/**` starts a build, and that build publishes. So PD21's list is made **before** the merge, by a build
from the kept raw answers on the branch (`--no-fetch`), and the owner strikes from it first.

| File | Change |
|---|---|
| `src/adapters/osm/index.ts` | `not` on the boundary-stone row (PD16: `operator` International Boundary Commission) and on the fountain row (PD17: `splash_pad`, `nozzle`, `pond_aerator`). Step 3: `adaptSmall` reads `by` and `year`. |
| `src/adapters/osm/maker.ts` (new, pure) | Step 3: `makerOf(tag)`, `yearOf(tag, buildYear)` (PD11-PD13). |
| `src/crowd.ts` (new, pure) | PD18: old machines with four or more others within 250 m, one kept per 250 m: the one kept last build (noted on the registry's row) while it is still there, then a named one, then the lowest place ID. Runs after the gate and before the owner's edits, so an owner's add always stays. On a grid, never every pair. |
| `src/conflate.ts` | PD19: statues, sculptures and murals also match by their name less the listed words, within 50 m. A name that is only those words ("Mural") never matches this way. |
| `src/runner.ts` | PD21: `report.removed`, a count and 20 examples per rule. PD15: makers gained and lost, against the last build's, kept on the registry's row. |
| `src/schema.ts`, `src/classes.ts`, `src/archive.mjs`, `src/package.ts` | Step 3: `by` and `year`, optional text (`year` four digits, as text: PP5 keeps numbers to positions); contract v10. A block's hash takes them in only for a place that has one, so a block with no maker keeps its hash and no phone reads it again. |
| `contract/`, `docs/place-details/spec.md` | The generated contract; the data side's criteria, by these numbers. |

Tests: `test/placeDetails.test.ts`, one per criterion, and an owner's-edit case for PD18. The raw filter is unchanged, so nothing is downloaded again.

## chronicles

| File | Layer | Change |
|---|---|---|
| `src/lib/discovery/archivePois.ts` | core | Reads `by` and `year` (PD14: absent or malformed is none); still the only file that knows the schema |
| `src/lib/discovery/types.ts`, `src/lib/explore/explore.ts` | core | `maker?`, `made?` on `Place` and `ChecklistItem`; `buildChecklists` carries them |
| `src/lib/db/migrations.ts`, `exploreRow.ts`, `sqliteStore.ts`, `index.web.ts` | adapter | **Three nullable columns on `checklist_item`** in one new migration: `maker`, `made`, `gone_at`. IndexedDB keeps rows whole, so no version bump. A rebuilt area no longer deletes a row missing from the new read: it sets `gone_at` (PD20, PD22) |
| `src/lib/explore/explore.ts`, `exploreRun.ts`, `useExplore.ts`, `src/lib/summary.ts` | core, shell | A gone row is drawn only when found (PD20), is counted and offered nowhere, and is named in a replay only for a walk that ended before `gone_at` (PD22) |
| `src/lib/explore/placeCard.ts` | core | `makerLine` (PD1, PD2, PD8); `cardHead` returns it for a named or found place only (PD3, PD4); `cardCapture`'s line loses the buttons' sentence (PD7) |
| `src/lib/discovery/archiveMerge.ts` | core | `keepFindKeys`: a find under one of PD19's two names stays found under the other, only between two statues, sculptures or murals, and never by a name made only of the listed words (PD20) |
| `src/components/walk/PlaceCaptureRow.tsx` | view | Icons only, 48 high; the spoken labels as today (PD7) |
| `src/app/walk.tsx` | view | The line under the kind, read after it (PD5, PD6); no empty line when there is no distance yet |
| `src/lib/__tests__/explore/contract/` | test | The pinned copy moves from v8 to v10 (v9 only added the fixtures layer) |

**Why a migration.** The card does not read the pack: it reads the area's kept list (`checklist_item`), written when the area was last read.
Without the columns the line would vanish on the next launch. The other way, asking the pack again when a card opens, needs a signal and
makes the line pop in late. The columns are a cache of the pack; a row from before reads back with neither.

**What the owner will see of existing areas.** An area already read has no makers until it is read again, which happens by itself on the
next walk there with a signal, once its block of the pack has changed.

**PD20 and PD22, exactly.** Dropped rows are kept for good, which is a few short texts each, and they go in the backup with the rest. A place
that comes back to the pack loses its `gone_at`. A new pack for an area joined to another name counts as dropped plus found, so one pin shows.

## Tests per criterion

| Id | Test |
|---|---|
| PD1, PD2, PD4, PD8 | unit `explore/placeDetails.test.ts`; PD1 and PD4 also in the `hidekind` journey |
| PD3 | unit (a "?" head has no line, whatever the item holds), and the journey reads the card's text and spoken labels |
| PD5, PD6 | journey `hidekind` at 390 and 320 with the longest real words, and at large text |
| PD7 | unit (no line names the buttons); journeys `walk`, `placeoffer`, `hidekind`: three icons, 44 pt or more, spoken names, above Route here |
| PD9 | unit: no screen or component but the walk's card reads `maker` or `made` |
| PD10-PD13, PD15-PD19, PD21 | chronicles-data `test/placeDetails.test.ts` |
| PD14 | unit `explore/placesContract.test.ts` (a v10 pack reads as v9 when the fields are ignored), and the app of today run on the v10 example before step 3 is merged |
| PD20, PD22 | unit `explore/placeDetails.test.ts` and the replay's; the store contract (`dbContract.ts`) on both stores: a rebuilt area marks a missing place gone and never deletes it; the `hidekind` journey opens a found place the pack dropped |

Changed on purpose, because PD7 removes the words they pin: CA1, CA5, CA9, `capture-at-a-place ui 1` and `ui 2`, and fix poi-any-distance's
checks of the line. Each is rewritten to the new rule, none is dropped. Decision 0314 records it.

- **Size:** small. Journeys: `hidekind`, `walk`, `placeoffer`. `walk` is the long one and runs once, at the end.
- **Cost:** two short texts per kept place; nothing per frame or per fix. A rebuilt area writes only its changed rows. PD18 and PD19 are index lookups in the weekly build.
- **Goal to control:** "what is this?", on foot, at a glance, once I am there: a line of ink under the kind, where the eye already is. Keep a
  moment with it: the same three icons as the stack beside the card. **Default named:** wordless icons are quieter than today's row; the owner asked for it.
- **Against precedent:** we say less than all three apps (no photo, no description), because the thing itself is in front of you.
- **Native:** the line's wrap at large text, the icon row and the spoken order have never run on a phone (`docs/NATIVE_UNVERIFIED.md`, with the build).

## Known limits

- PD19 joins 64 pairs, 55 of them a Wikidata place and an OpenStreetMap one. Wikidata's record is kept whole, so those get no maker line, and one that had a line loses it (PD4).
- Until an area is read again its cards have no maker, so two neighbouring cards can differ for a while.

## Not in this slice

Inscriptions, descriptions, Wikidata's makers, a year alone, and the skipped-download warning (the spec, "Left out for now").

## The steward's review (2027-01-02)

One breach, five drifts, one of tone. All accepted, but for S3's wording.

- **S1** (breach), dropped places vanish from old replays: PD22, and the app ships first.
- **S2**, a found place loses its pin: PD20 reworded.
- **S3**, the card's three icons beside the stack's same three, with no words: the owner's call stands. The cold find of the built card asks
  "keep a photo with this place" and the same on a far "?"; a failure goes back to the owner.
- **S4**, a loose name could mark the wrong place found: PD20 and `keepFindKeys` limited to art.
- **S5**, the kept machine could move: PD18 reworded, the last build's choice first.
- **S6**, a found statue can lose its line: PD4 says so.
- **S7**, wording that could not be tested: PD5, PD8, PD9's test, PD12 and PD13 tightened.
