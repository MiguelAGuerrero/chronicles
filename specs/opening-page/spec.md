<!-- Repo first: from the owner's project thread of 2027-01-01 ("make its identity as an explorer's app feel intentional"), after
     decision 0311. The draft the owner answered is a Claude Docs doc (https://claude.ai/artifact/ApVn1QtX8dKoa4fPL7pURR), where
     these criteria are numbered OP1-OP14; that prefix belongs to specs/places-out-of-town, so here they are FJ1-FJ14, number for
     number. Not a tab of the concept doc. It amends 0171 and, through JN2 and JN10, 0155 (decision 0312). -->

# The opening page speaks as an explorer's (FJ)

Jan 1, 2027 · the owner

The app still opens on the journal, but its first words become an explorer's: the field asks "What did you notice?", and a journal
with nothing in it offers one quiet way out, "See what’s around you".

## Vision

```
Idea: The journal's field asks "What did you notice?", and an empty journal carries one link to Explore.
Verb: Earn (the line points outward) and Honour (the field asks for what you noticed).
Touches: Never, "Nagging: off-route alarms, 'time for a walk', re-engagement pushes"; Always, "Capture is one tap away" and "Restraint in motion, colour and copy"; decisions 0112 (holds: opens on Memories, reads no location), 0171 and 0155 (amended).
Verdict: aligned if reshaped
Shape: one line, only on an empty journal, that waits to be tapped. It never says "go for a walk" and stays away for as long as anything is kept.
Precedent: Apple Journal opens prompts from its + button and they can be switched off; ours is one fixed question and no list.
Criteria: FJ1-FJ14.
Open: none.
```

## Decisions

- **Both halves.** The owner, 2027-01-01, on the decision card "Approve the new opening page, so I can build it?": "Build both"
  (the field's words, and the link on an empty journal).

## Mock-up

Not needed: one line of text and new words in a field that stays where it is (0259). The owner saw today and proposed at 390 and 320 px before answering.

## How adjacent apps do it

- **Apple Journal** (iOS 27): + opens suggestions and prompts first, and they can be switched off; ours is one fixed question and
  no list of prompts. Source: https://support.apple.com/guide/iphone/write-in-your-journal-iph9824e83ce/27/ios/27. **Verified** in
  `docs/research/adjacent-apps.md`, not opened again.
- **Day One** (iOS): + starts an entry. What either app shows when empty is not recorded. Source: from memory, unverified. **Unverified**.
- Apple's privacy guidance: ask for a permission when the feature that needs it is used (FJ6).

## Every surface (decision 0167)

`LINE_PLACEHOLDER` is drawn by `OpenLine` alone: the toolbar's `bar-compose` and the field (`line-input`), which is the composer's on
the page and the bar's in a thread, the threads, a reaction's list, Reminders and Hidden. The link is on the journal's page alone.

## Criteria

### The field

1. **FJ1** The journal's field reads "What did you notice?" everywhere "What’s on your mind?" showed: the toolbar, the composer, a thread and a reaction's list. A screen reader says the same words.
2. **FJ2** The words are whole on one line at 320 px in each of those places.
3. **FJ3** Only the words change. The field, the camera and the mic keep their places, sizes and single tap. The keyboard does not rise when the app opens.

### The way out

4. **FJ4** When no moment is kept and no walk is open, one line under today's date reads "See what’s around you".
5. **FJ5** A tap on it shows Explore, exactly as the Explore tab does. It starts no walk, saves nothing and picks no place.
6. **FJ6** The line reads no location itself. Any location question comes from Explore, after the tap, as before.
7. **FJ7** The line goes as soon as the first moment is kept, and is not there on later launches. If every moment is later deleted, the journal is empty again and the line returns.
8. **FJ8** The line does not show while the journal is loading or when it could not be read, so it never flashes at someone who has entries.
9. **FJ9** With a walk open and minimized, the line does not show: you are already out.
10. **FJ10** Moments the owner has hidden still count as kept, so hiding one never brings the line back.

### Its look and manners

11. **FJ11** The line is plain underlined ink in the app's own sans, with no icon, card, accent colour or number. It is the only line on the page that invites anything.
12. **FJ12** Its tap area is at least 44 pt high and only as wide as its words. A tap anywhere else on the empty page still opens the composer.
13. **FJ13** A screen reader meets it after the date, as a link named "See what’s around you". At large text sizes it wraps and is never cut.
14. **FJ14** It never appears as a notification, and nothing else in the app repeats it.

## Not in this slice

- **Naming where you are** ("You're in Fox Point. New to you."): it needs a location read at launch, which the owner ruled out.
- **Changing the question by time or place**, and **any line once the journal has entries**.
- **The Explore tab's end** (0258): when Explore folds into the outdoor screen, the link opens that screen with Explore raised.

## Record

- **Tests first** at the commit "Opening page: the spec, decision 0312 and tests first", every check failing but for the code.
- **UI review** (2027-01-01, from pictures at 390 and 320 px): both tasks found cold; no high or medium finding. U1 (the link at large
  text not pictured): accepted, `opening-2b-large-text-320`. U2 (the rules named the old hint): accepted, the rules reworded.
- **The field's spoken name** in the composer and a thread stays "Write an entry" (JN10) with the hint beside it; the toolbar's button speaks the hint itself.
- **Native:** never run on a phone (`docs/NATIVE_UNVERIFIED.md`).
