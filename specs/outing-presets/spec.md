<!-- Repo first: written from the owner's session (Nov 28, 2026), judged at the vision gate the same day. Not a tab of the concept doc (https://claude.ai/artifact/6P9aUdZJAdReBi6yFVtwa7). Read against origin/main at 6debdf88, not the stale checkout the session began on. Revised the same day for the steward's findings S1-S14 (triage in plan.md). -->

# Outing presets and the town card: your own saved settings, and what a town holds (OPT)

Nov 28, 2026 · @Miguel Guerrero

Two small, generic additions to Plan an outing (`specs/outing-journey`, decisions 0209-0213). The owner, asked what a "vintage run" should
be: "It was a suggestion, not necessarily something to code for. That should be emergent from the capabilities they have to present types
and settings for the user. So you wouldn't explicitly see that as an affordance. At best, it could be a preset based on what settings the
user provides, but it shouldn't be directly coded for." And of the towns between: "each interim town can have its own card be displayed,
what it offers, and the app can suggest the things that you can do. Well, the app suggests what's possible from these interim towns,
including your destination."

1. **Saved settings.** The page's settings (the chips that are on, the reach, "Include chains") can be saved under a name the owner types and
   applied later. The app ships none, suggests none and names none: a "vintage run" is whatever the owner saves.
2. **The town card.** Today the town's name in an opened journey is plain text and a tap does nothing (`OutingPage.tsx`, the chapter
   header). A tap opens, in place, the kinds the map shows in the town, from the read the page already made.

## Vision

Two ideas, gated one by one.

```
Idea: Name and save the outing page's current settings under my own name, and apply one later; the app ships none and names none (the owner, Nov 28).
Verb: earn (Explore: it is the way into shaping an outing, which is how the walker notices). The vision says nothing of remembered settings; it is a convenience of Earn, not a verb of its own.
Touches:
  - Never, "Writing the owner's words for them" (its nearest fit allows a suggested title from the data, always editable): the app offers no name, default or example here, and stores the name as typed (OPT3).
  - Never, "Popularity, trending ... other people's activity" and "Tallies": no "recent", "most used", "last used" or "favourite", no pinned position, no count of saved sets or of uses, in digits or words.
  - Never, "Data leaving the device without a tap" (0005): the sets stay in meta on the device and travel only in the backup the owner makes (0241). Nothing is sent, shared or exported by this slice.
  - OJ12 and OJ41: a first opening starts as it does today (the chips from "What I'm into", close by) and the reach is not remembered. A saved set never applies by itself, and applying one changes nothing that is remembered (OPT8).
  - OJ34 and the outing rules, "A line never promises what the page does not keep": a set holds settings only, never a journey, a destination, a picked town, a swap or a town left out, and no line says it does (OPT2, OPT33).
  - OJ15: a fixed order that says nothing. The sets are listed alphabetically by their own names.
  - QC37: the core knows no kind of place. The saved-sets code treats a chip as an opaque id, so it holds no word of a kind, a shop or a theme.
  - Always, "Restraint in motion, colour and copy": one plain block in the settings, no accent, no celebration on saving.
Verdict: aligned
Shape: as asked, with constraints the vision and the steward supplied: the owner types every name and it is kept as typed, the list is alphabetical, applying is stateless and writes nothing, nothing opens with a set, and a bound that is not a tidying chore.
Criteria: OPT1-OPT16 and OPT29-OPT33 below.
Open: none the vision needs (the owner's calls are in "Open for the owner").
```

```
Idea: Tapping a town in a journey opens its card: what the map shows in the town, so the owner sees what is possible from each interim town and the destination, not only what their chips matched (the owner, Nov 28).
Verb: earn ("what makes a place itself": the kinds a town holds, said in words).
Touches:
  - 0230, "Places are a layer, not a list: the card says only the kinds. It lists no places waiting and no kinds-only line about them"; Never, "A card or screen that lists what is left to find" (0230, 0237). THE STEWARD READS THIS CARD AS A BREACH: on this page it is the one place a town's kinds are told apart from the stops, and a kind such as Art can be there only because of a place not yet found (`placeCandidates` marks those `unfound`). The gate's reading is that the card is the kind rows Explore's own area card keeps (0230 removed the "Waiting to be found" places and their kinds-only line, not the area's kind rows), and that the journeys' own chapter lines already name the kinds of unfound stops (OJ23, OJ25). The two readings differ, so this is the owner's to rule (Open 1); until then the spec is written to the gate's reading and states the other as a replacement criterion.
  - OJ21, OJ23 (and Never, Tallies; Always, "Counts are words"): "no quantity word about places (few, many, several, a number word) ... what a town lacks is said by saying nothing". The card says which kinds the map shows and never how much.
  - OJ25, QC17, QC24: stops are named on a tap and never before; the card names none.
  - QC31 and "Shops are presence, never points of interest": a shop kind is said as a kind of what is sold, never as a place, mark or find.
  - OJ14 and OJ18: no sentence says a chip was or was not served; no town is ranked, compared, called best or richest. The card names every vocabulary kind the read matches, on or off (OPT20): it is the town's presence, not a "what else you could switch on" list.
  - OJ37: each town's read is bounded and can be partial, so the label names its source and the card never claims the town holds nothing else (OPT18).
  - Never, "Ratings, ... rankings of places", "Popularity": the order of kinds is alphabetical by label (OJ15), never by how much a town holds.
  - OJ34, audit 10: the card is the page's own memory and goes with it.
Verdict: aligned if reshaped
Shape: an in-place disclosure on the chapter, drawn from the read the page already made (no new read), one line of kinds in the chips' words under the label "What the map shows here", alphabetical, with no count, no name and no mark on the chips that are on. Not Explore's area card: it is a full-screen drawer tied to the atlas's own rows (limited to towns within about 12 km), says "some", "plenty" and "lots" (quantity words OJ21 bans on this page), lists finds and storefront streets, and its Walk to would start a walk beside the journey's own Start.
Criteria: OPT17-OPT28 below.
Open: S1, the exception to 0230 (Open 1); whether Explore's Places layer governs the card (Open 2).
```

## How adjacent apps do it

The jobs: keep a way of choosing to use again, and say what a stop on the way holds. Each entry is in `docs/research/adjacent-apps.md`. **There is no precedent among the apps checked for named, saved filters:** the one entry that speaks to it, AllTrails, is a counter-example, and both it and Roadtrippers are unverified.

- **Roadtrippers**: a start and an end, then categories of place shown within a distance of the route, added one by one to an itinerary. We take the idea of what a place along the way holds, and leave the itinerary of places. Source: from memory, unverified.
- **AllTrails** (iOS): Filters opens a page of sections with a heading over each block of chips; a filter is for one search, not a lasting preference. We depart: the owner's settings can be kept under their own name. Source: from memory, unverified.
- **Ecommerce filtering on a phone (Baymard)**: facets live in a separate layer with an Apply, and the applied filters stay visible outside it so they can be removed; a count sits beside each value. Here the settings are the page's own chips, always visible, so applying a set marks nothing as applied, and no count is shown. Source: https://baymard.com/guidelines/1125-apply-buttons-in-mobile-filtering-interfaces and https://baymard.com/blog/how-to-design-applied-filters, by search summary.

## Decisions (the owner's calls)

- **A "vintage run" is not coded for** (the owner, Nov 28): the feature offers types and settings; a theme is what the owner makes of them. At best a preset, made of settings the owner provides. No kind, chip, label, word or code path of this slice names a theme (OPT13).
- **Presets are in** (the owner, Nov 28, from "Saved presets, and a fuller per-town card"; earlier "Yes: name and save your settings as a preset"): generic, named by the owner, none shipped.
- **The town card is in** (the owner, Nov 28), reusing what exists "rather than a new component if the vision and the code allow". It reuses the page's own slot disclosure (`toggleOpen`, `outing-slot-open`) and its read; Explore's area card does not fit (the gate, above).
- **Sequence** (the plan): built after `journey-pick` (seeing every town and adding towns), which reshapes the same page; see the plan.

## Criteria

### Saved settings

1. **OPT1 · None to begin with.** The app ships no saved set and suggests none. With none saved the sheet shows no list, no heading and no line about them; the one trace is the "Save these settings" button (OPT3).
2. **OPT2 · What a set holds.** The chips that are on, the reach step, and "Include chains": the settings the page has. Never saved: the destination, a picked town, the towns left out, the journeys, swaps, Undo and the position (OJ34). The reach is saved as its step (close by, first, second, third out) and not in metres, so it survives a change of units. A set saved before a setting existed leaves that setting as it is when applied.
3. **OPT3 · Save under your own name, kept as typed.** "Save these settings" is shown only while at least one chip is on and fewer than the bound are kept (OPT6). It opens a field in place, labelled, empty, with Save and Cancel; the app offers no name, default, placeholder example or suggestion. The name is stored as typed, with only its leading and trailing spaces removed; nothing else is changed, and matching alone ignores case and spacing (OPT4). The field stops at 40 characters, counted by code points, so the extra is not typed (nothing is cut after, and no character is split). A name that is empty or only spaces saves nothing and the field says so in words. The field sets autoComplete off, autoCorrect off and spellCheck false, so the platform offers no earlier text. Cancel, Back and Escape close the field and save nothing.
4. **OPT4 · A name already taken.** A name that matches a saved one, ignoring case and all spacing, replaces that set's settings, never makes a second set of the same name, and says "Replaced <name>." with an Undo that restores the earlier name and settings. The spelling just typed survives (what the owner typed last is never discarded). The set takes its place in the list from the order (OPT7), not from where it was.
5. **OPT5 · Kept on the device.** Saved sets are kept in one meta key, `outing_presets`, survive a reload and a relaunch, and are in the backup (decision 0241, `backup/core.ts`; the backup carries each key's value as stored). A row that cannot be read is skipped alone and the others are kept. A value that cannot be parsed at all is no sets. Nothing throws and nothing is sent anywhere.
6. **OPT6 · A bound, not a chore.** At most 20 sets are kept, as a bound on the store. At the bound the "Save these settings" button is not shown, and one plain line says that is as many as can be kept, with no number and never in a heading. A refusal of any kind keeps the typed name in the field. Removing a set never needs a save first. A restored or newer value holding more than 20 keeps every set and refuses only new saves.
7. **OPT7 · The list.** Saved sets are listed in the settings view, under the settings, in alphabetical order of their names, ignoring case; a tie breaks on the stored name and then the id, so the order is deterministic. Never by when saved or applied. A row is the name and its Remove; no date, count, "recent", "last used", "active" or pinned position.
8. **OPT8 · Apply.** A tap on a set's name leaves exactly the set's known chips on and every other chip off, sets the reach, and sets "Include chains" **for this look only**, and plans again exactly as changing each by hand does (the journeys' per-set state, swaps and Undo are dropped as a change of chips drops them; changing the reach forgets the towns left out, as OJ26 says). **Applying writes no meta key**: it never changes the remembered "Include chains" (the switch tapped by hand still does). Nothing is asked and nothing is confirmed.
9. **OPT9 · With a place named.** While a destination is named the reach is not shown, and a set's reach is not applied (the chips and "Include chains" are). The set keeps its reach.
10. **OPT10 · A chip that is gone.** A chip the vocabulary no longer holds is left out when a set is applied and stays in the stored set. Applying a set that dropped any chip says so in one plain line ("Some of this set's kinds are no longer offered."), with no number. When nothing of a set's chips remains, the page's own "pick something" line shows too. A set is never removed for such a cause. (A stored set whose chip ids keep their meaning but not their grouping is the facets slice's to map; see the plan.)
11. **OPT11 · Nothing opens with a set.** The page opens as OJ12 and OJ41 say, whatever sets exist: no set applies by itself, none is "the last", and closing the page forgets which set was applied. Nothing on the page says a set is on, or that the settings differ from it.
12. **OPT12 · Remove, with Undo.** Each set has a Remove button spoken "Remove <name>". It acts at once, with no confirmation, and says "Removed <name>." beside an Undo and a Dismiss that stay until used or dismissed (no timer). Undo puts the set back, in its place by order. Dismissing leaves it gone and nothing keeps it. One Undo is held at a time, for a removal or a replacement. The line, Undo and Dismiss clear when the sheet closes, when a journey is opened, and on a relaunch. An Undo that would exceed the bound or collide with a name now saved is not offered, and the earlier line stays.
13. **OPT13 · No theme anywhere.** A test greps `presets.ts`, `presetsStore.ts`, `SavedSettings.tsx`, `townKinds.ts` and this slice's lines of `words.ts` for every chip id, label and alias of `CHIPS` and for a fixed list of theme words (kept in the test only), and finds none (`useJourney.ts` may import `CHIPS` but holds no literal chip id). The block rendered with no sets has an empty placeholder, title and accessibility label beyond the labels this spec names. A set holds chip ids as opaque strings.
14. **OPT14 · Words.** Every line, label and spoken name here passes the page's banned-word grep (no minutes, "best", "most", "popular", "recent", "favourite", "often", a count word or a digit about sets), and none is a to-do or an urging.
15. **OPT15 · A save that is not kept.** When writing a save, a replacement or a removal fails, the change stays on the page for this look and one line says "Couldn't keep that." No Undo is offered for it and nothing is retried in the background.
16. **OPT16 · Capture stays one tap away.** While a session records, the saved-settings block, its field and its rows stay left of the capture stack, as the rest of the sheet does (OJ39); the field's keyboard never leaves the stack covered on the web at 320 px.

### The town card

17. **OPT17 · A tap on a town opens its card.** In an opened journey, the town's name is one control with an expanded state, spoken "<town>, what the map shows here". A tap opens the card under the chapter's line and a second closes it. One card or stop is open at a time, as with a stop's card (`toggleOpen`). The card is never a new screen, drawer, route, sheet or Modal. "Around here" has one too.
18. **OPT18 · What it says, and where it comes from.** One line, under the muted label "What the map shows here": the kinds of the chip vocabulary that at least one candidate of the town's read matches, each in its chip's sentence word (`chipWord`), in alphabetical order of the chips' labels (OJ15), joined as the page's other lines are. A kind the read holds nothing of is not named. The label names the source, and no line claims the town holds nothing else. It says no count, quantity word (OJ21), digit, name, description, quality or comparison.
19. **OPT19 · Found or not, the same.** *(The gate's reading; the owner's to rule, Open 1.)* Every place of the read counts the same, found or not, shop or attraction, visited or not, and chains as the "Include chains" switch says: a find, a visit or a swap changes nothing on the card. The card has no pin, name, distance to a place, "waiting", "left to find" or "found". *If the owner rules for the steward's reading, this criterion is replaced by:* "An attraction kind is named on the card only when the read holds a found place of that kind; a town with only unfound attraction kinds names none" (shop kinds unchanged).
20. **OPT20 · The whole set, on or off.** The card names every vocabulary kind the read matches, including those the chapter's own line also names; no kind is omitted or marked for being on or off among the chips, and no sentence says a chip was or was not served (OJ14).
21. **OPT21 · No new read, and a steady row.** Opening a card reads nothing: it is drawn from the town's session already read. A chapter exists only from a finished read, so every town in an opened journey has a card; a read finishing adds or changes chapters but never turns an existing row into, or out of, a control, and a row with no card has no chevron, pressed or focus state.
22. **OPT22 · It closes with the journeys.** The card closes on any change of settings, destination, reach, "Another like this" or leaving a town out, as a stop's card does (`fresh()`), and is the page's own memory (OJ34).
23. **OPT23 · The row keeps its controls.** "Open in Maps" and "Leave this town out" stay on the town's row, outside the card, working as today (OJ26, OJ29); the destination's town has a card and still cannot be left out.
24. **OPT24 · Quiet.** The card's opening uses the motion tokens only (`lib/motionTokens`), no haptic and no sound, and honours reduced motion; its text wraps rather than cuts (0265) at 320 px.
25. **OPT25 · Heard in order.** The expanded state is announced on the control; the card's text follows the chapter's line in reading order and is not a live region.
26. **OPT26 · Capture stays one tap away.** An open card sits left of the capture stack while a session records (OJ39), and never under the pinned footer.
27. **OPT27 · Words.** The card's label and line pass the same banned-word grep as OPT14, hold no digit, and never say how many or how good.
28. **OPT28 · The kinds the owner switched off.** A kind switched off in "What I'm into" is never named on the card (`placeCandidates` already leaves those places out of the read). The card draws from the same read as the journeys' stops and, like them, does not read Explore's Places layer (Open 2). *If the owner rules the card follows the Places layer, this adds:* "With Explore's Places layer off the card names no attraction kind."

### More for saved settings (added after the steward's pass)

29. **OPT29 · A newer record is not overwritten.** A stored value whose `v` is higher than this build knows is neither read as no sets nor overwritten: the sets are not listed, "Save these settings" is not shown, and one plain line says the sets were made by a newer Chronicles. Nothing is written to the key.
30. **OPT30 · Applying with nothing to plan from.** Applying a set with no position, with no read, or with none of its chips known changes the settings and shows the page's own line for that state, with no error.
31. **OPT31 · A long name.** A name of 40 characters wraps in its row at 320 px and is never cut (0265); its Remove stays visible and at least 44 pt.
32. **OPT32 · Spoken names.** A set's row is spoken as its name; its Remove as "Remove <name>"; so a set named "Remove" is not mistaken for the control. The town's control is spoken with the visible town name first (OPT17).
33. **OPT33 · What may join a set.** A setting joins a set only by an amendment of this spec that the vision gate has run. A picked town, a destination or a journey never does.

### Both

- Nothing in this slice adds a host, a dependency, a read before the page is opened, a background task, a notification or a send (`npm run check:vision`).

## Mock-up

Not needed: no new screen, flow or component (decision 0259), as the builder's call, which the owner can replace. The sheet gains one block of the kinds it already has (a labelled field, text buttons and rows like the page's own switches and reach control), and the town's name gains the same disclosure a stop's row already has. The plan's "The look" has a brief if the owner wants a drawing.

## Routes and data

- No route. The page stays a page over Explore (`OutingPage`).
- Data: meta `outing_presets`, one JSON value: `{ v: 1, sets: [{ id, name, chips: string[], reach: 0|1|2|3, chains: boolean }] }`. No table, no migration, no new `Db` method. Classed `backup` in `backup/core.ts`: the backup carries each meta key's value as a string, so adding a key is not a change to the backup's format (`BACKUP_VERSION` stays 1; keys have been added since it was set). It is a choice of the owner's, like `outing_chains`, not truth in the sense of a moment.
- Applying a set writes nothing (OPT8). The card keeps nothing.

## Tests

Listed per criterion in `plan.md`. Core in `__tests__/outing/presets.test.ts` and `townKinds.test.ts`; the shell in `presetsStore.test.ts` over `fakePorts()`; the screens as checks in the `journey` journey.

## Deferred

- A kind on the card as a switch for that chip (needs `journey-pick`'s flow; a change of chips resets the journey view, which would close the card under the finger).
- "See this town on Explore": the full area card for a town, from the card. It leaves the page and its memory.
- Renaming a set (Remove and save again does it), a set's order other than alphabetical, sharing a set, a set that carries a destination or a journey.
- Any named, suggested or built-in set.
- Mapping saved chip ids when the facets slice (`shop-facets`, SHF) replaces the chip vocabulary: that slice owns it (the plan's handoff); OPT10 says so plainly until then.
- Restoring the key from a backup: the restore is not built (decision 0241's second slice). Its rule, "adds what is missing, never overwrites or deletes", leaves a present key alone, so restored sets would be lost; the plan's handoff asks that restore merge by name (Open 4).

## Native (unverified on a device)

The name field's keyboard in the scrolling sheet on iOS and Android (the field is the first text input on this page; Explore's search is a sheet of its own), and `autoComplete` / `autoCorrect` / `spellCheck` taking effect. The meta write path is the app's existing one. Nothing here has run on a device.

## Open for the owner

1. **Is the town card an exception to 0230's kinds-only line?** Recommended: **yes, it names the kinds the map shows, found or not** (the gate's reading, OPT19). Without it the card is blank for any town you have not been in (nothing there is found), and Explore's own kind rows already give this account. The steward's reading is a breach; its fix, if you rule that way, is OPT19's replacement (shop kinds, and an attraction kind only where a found place of it exists), or no attraction kinds at all.
2. **Does Explore's Places layer govern the card?** Recommended: **no, as it does not govern the journeys' stops today** (the outing reads "What I'm into" and never the layer); OPT28 says so. If it should, the card follows it and the journeys' stops are a separate, wider question.
3. **Does applying a set write the remembered "Include chains"?** Recommended: **no**, this look only (OPT8): chips and reach are never remembered, so a set should not change the one setting that is.
4. **When a restore is built, does it replace or merge the sets?** 0241 says restore adds what is missing and never overwrites; for one key that would drop restored sets when the device already has any. Recommended: **merge by name**, kept per set, in the restore slice.
5. **May a set say its kinds are no longer offered?** Recommended: **yes, one plain line** (OPT10), in place of silence.
6. **A name already taken: replace with Undo** (recommended, OPT4), or ask.
7. **The town card's form.** Recommended: an in-place disclosure from the page's own read (OPT17-OPT21), not Explore's area card.
8. **Applying a set has no Undo** (recommended: the chips are visible and flip back), or it offers one.
9. **A kind on the card switches that chip on:** recommended not here; `journey-pick` reshapes the flow.
10. **A bound of 20 sets** (OPT6), as a bound on the store; or none.
11. **Where the block sits:** the settings view under "Include chains", and not while a journey is opened.
12. **Mock-up:** `Not needed` (decision 0259), the builder's call.
