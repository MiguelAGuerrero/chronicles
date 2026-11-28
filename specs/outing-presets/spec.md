<!-- Repo first: written from the owner's session (Nov 28, 2026), judged at the vision gate the same day. Not a tab of the concept doc (https://claude.ai/artifact/6P9aUdZJAdReBi6yFVtwa7). Read against origin/main at 6debdf88, not the stale checkout the session began on. -->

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
   header). A tap opens, in place, what the town holds, in kinds and in words, from the read the page already made.

## Vision

Two ideas, gated one by one.

```
Idea: Name and save the outing page's current settings under my own name, and apply one later; the app ships none and names none (the owner, Nov 28).
Verb: earn (Explore: it is the way into shaping an outing, which is how the walker notices). The vision says nothing of remembered settings; it is a convenience of Earn, not a verb of its own.
Touches:
  - Never, "Writing the owner's words for them" (its nearest fit allows a suggested title from the data, always editable): the app offers no name, default or example here, because the owner asked for none to be coded.
  - Never, "Popularity, trending ... other people's activity" and "Tallies": no "recent", "most used", "last used" or "favourite", no count of saved sets or of uses, in digits or words.
  - Never, "Data leaving the device without a tap" (0005): the sets stay in meta on the device and travel only in the backup the owner makes (0241). Nothing is sent, shared or exported by this slice.
  - OJ12 and OJ41: a first opening starts as it does today (the chips from "What I'm into", close by) and the reach is not remembered. A saved set never applies by itself.
  - OJ34 and the outing rules, "A line never promises what the page does not keep": a set holds settings only, never a journey, a destination, a swap or a town left out, and no line says it does.
  - OJ15: a fixed order that says nothing. The sets are listed alphabetically by their own names.
  - QC37: the core knows no kind of place. The saved-sets code treats a chip as an opaque id, so it holds no word of a kind, a shop or a theme.
  - Always, "Restraint in motion, colour and copy": one plain block in the settings, no accent, no celebration on saving.
Verdict: aligned
Shape: as asked, with four constraints the vision supplies: the owner types every name, the list is alphabetical, applying is stateless (nothing says a set is "on"), and nothing opens with a set.
Criteria: OPT1-OPT16 below.
Open: none the vision needs (the owner's calls are in "Open for the owner").
```

```
Idea: Tapping a town in a journey opens its card: what the town holds, so the owner sees what is possible from each interim town and the destination, not only what their chips matched (the owner, Nov 28).
Verb: earn ("what makes a place itself": the kinds a town holds, said in words).
Touches:
  - 0230, "Places are a layer, not a list: the card says only the kinds"; Never, "A card or screen that lists what is left to find" (0230, 0237): the card names no place and does not separate found from not found.
  - OJ21, OJ23 (and Never, Tallies; Always, "Counts are words"): "no quantity word about places (few, many, several, a number word) ... what a town lacks is said by saying nothing". The card says which kinds a town holds and never how much.
  - OJ25, QC17, QC24: stops are named on a tap and never before; the card names none.
  - QC31 and "Shops are presence, never points of interest": a shop kind is said as a kind of what is sold, never as a place, mark or find.
  - WP28's precedent: kinds are counted "every place found or not, so a find changes nothing".
  - OJ14 and OJ18: no sentence says a chip was or was not served; no town is ranked, compared, called best or richest.
  - Never, "Ratings, ... rankings of places", "Popularity": the order of kinds is alphabetical by label (OJ15), never by how much a town holds.
  - OJ34, audit 10: the card is the page's own memory and goes with it.
Verdict: aligned if reshaped
Shape: an in-place disclosure on the chapter, drawn from the read the page already made (no new read), one line of kinds in the chips' words, alphabetical, with no count, no name and no mark on the chips that are on. Not Explore's area card: it is a full-screen drawer tied to the atlas's own rows (limited to towns within about 12 km), says "some", "plenty" and "lots" (quantity words OJ21 bans on this page), lists finds and storefront streets, and its Walk to would start a walk beside the journey's own Start.
Criteria: OPT17-OPT27 below.
Open: whether a kind on the card should also switch that chip on (recommended: not in this slice; see "Open for the owner").
```

## How adjacent apps do it

The jobs: keep a way of choosing to use again, and say what a stop on the way holds. Each entry is in `docs/research/adjacent-apps.md`.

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
2. **OPT2 · What a set holds.** The chips that are on, the reach step, and "Include chains": the settings the page has. A setting the page gains before this is built (the facets slice's kinds, `journey-pick`'s) joins the set by being added to its record, and a set saved before it applies without it, leaving that setting as it is. Never saved: the destination, the towns left out, the journeys, swaps, Undo and the position (OJ34). The reach is saved as its step (close by, first, second, third out) and not in metres, so it survives a change of units.
3. **OPT3 · Save under your own name.** "Save these settings" is shown only while at least one chip is on. It opens a field in place, labelled, empty, with Save and Cancel; the app offers no name, default, placeholder example or suggestion. The name is trimmed and its inner spaces collapsed, to at most 40 characters. An empty name saves nothing and the field says so in words. Cancel, Back and Escape close the field and save nothing.
4. **OPT4 · A name already taken.** A name that matches a saved one, ignoring case and spacing, replaces that set's settings in place (keeping its place in the list), says "Replaced <name>." with an Undo that restores the earlier settings, and never makes a second set of the same name.
5. **OPT5 · Kept on the device.** Saved sets are kept in one meta key, `outing_presets`, survive a reload and a relaunch, and are in the backup (decision 0241, `backup/core.ts`). A stored value that cannot be read is no sets, and the next save starts again; nothing throws. Nothing is sent anywhere.
6. **OPT6 · A bound.** At most 20 sets are kept, as a bound on the store and not a feature. At it, Save says in words that that is as many as can be kept and saves nothing; no number is shown anywhere.
7. **OPT7 · The list.** Saved sets are listed in the settings view, under the settings, in alphabetical order of their names (ignoring case), never by when saved or applied. A row is the name and its Remove; no date, count, "recent", "last used" or "active" mark.
8. **OPT8 · Apply.** A tap on a set's name puts its chips on, sets its reach and sets "Include chains" at once and plans again exactly as changing each by hand does (the journeys' per-set state, swaps and Undo, is dropped as a change of chips drops it; changing the reach forgets the towns left out, as OJ26 says). Nothing is asked and nothing is confirmed.
9. **OPT9 · With a place named.** While a destination is named the reach is not shown, and a set's reach is not applied (the chips and "Include chains" are). The set keeps its reach.
10. **OPT10 · A chip that is gone.** A chip the vocabulary no longer holds is left out when a set is applied, with no line and no error, and stays in the stored set. When nothing of a set's chips remains, the page's own "pick something" line shows. A set is never removed for such a cause.
11. **OPT11 · Nothing opens with a set.** The page opens as OJ12 and OJ41 say, whatever sets exist: no set applies by itself, none is "the last", and closing the page forgets which set was applied. Nothing on the page says a set is on, or that the settings differ from it.
12. **OPT12 · Remove, with Undo.** Each set has a Remove button spoken "Remove <name>". It acts at once, with no confirmation, and says "Removed <name>." beside an Undo and a Dismiss that stay until used or dismissed (no timer). Undo puts the set back, in its place by name. Dismissing leaves it gone and nothing keeps it. One Undo is held at a time.
13. **OPT13 · No theme anywhere.** `presets.ts` and `presetsStore.ts` hold no word of a chip, a kind, a shop or a theme (a test greps them, as QC37's does the core); a set holds chip ids as opaque strings. No line, label or spoken name of this slice names a theme, a kind of place or an example set.
14. **OPT14 · Words.** Every line, label and spoken name here passes the page's banned-word grep (no minutes, "best", "most", "popular", "recent", "favourite", "often", a count word or a digit about sets), and none is a to-do or an urging.
15. **OPT15 · A save that is not kept.** When writing a save, a replacement or a removal fails, the change stays on the page for this look and one line says "Couldn't keep that." Nothing is retried in the background.
16. **OPT16 · Capture stays one tap away.** While a session records, the saved-settings block, its field and its rows stay left of the capture stack, as the rest of the sheet does (OJ39); the field's keyboard never leaves the stack covered on the web at 320 px.

### The town card

17. **OPT17 · A tap on a town opens its card.** In an opened journey, the town's name is one control with an expanded state, spoken "<town>, what's here". A tap opens the card under the chapter's line and a second closes it. One card or stop is open at a time, as with a stop's card (`toggleOpen`). The card is never a new screen, drawer, route, sheet or Modal. "Around here" has one too.
18. **OPT18 · What it says.** One line, under a muted label "What's here": the kinds of the chip vocabulary that at least one candidate of the town's read matches, each in its chip's sentence word (`chipWord`), in alphabetical order of the chips' labels (OJ15), joined as the page's other lines are. A kind the town holds nothing of is not named. It says no count, quantity word (OJ21), digit, name, description, quality or comparison.
19. **OPT19 · Found or not, the same.** Every place of the read counts the same, found or not, shop or attraction, visited or not, and chains as the "Include chains" switch says: a find, a visit or a swap changes nothing on the card. The card has no pin, name, distance to a place, "waiting", "left to find" or "found".
20. **OPT20 · No chip is marked.** The card does not mark which of its kinds are on among the chips, and no sentence says a chip was or was not served (OJ14). It does not repeat the chapter's own line.
21. **OPT21 · No new read.** Opening a card reads nothing: it is drawn from the town's session already read. A town whose read failed, or holds none of the vocabulary, has no card: its name stays plain text and the page's own Retry stands.
22. **OPT22 · It closes with the journeys.** The card closes on any change of settings, destination, reach, "Another like this" or leaving a town out, as a stop's card does (`fresh()`), and is the page's own memory (OJ34).
23. **OPT23 · The row keeps its controls.** "Open in Maps" and "Leave this town out" stay on the town's row, outside the card, working as today (OJ26, OJ29); the destination's town has a card and still cannot be left out.
24. **OPT24 · Quiet.** The card's opening uses the motion tokens only (`lib/motionTokens`), no haptic and no sound, and honours reduced motion; its text wraps rather than cuts (0265) at 320 px.
25. **OPT25 · Heard in order.** The expanded state is announced on the control; the card's text follows the chapter's line in reading order and is not a live region.
26. **OPT26 · Capture stays one tap away.** An open card sits left of the capture stack while a session records (OJ39), and never under the pinned footer.
27. **OPT27 · Words.** The card's label and line pass the same banned-word grep as OPT14, hold no digit, and never say how many or how good.

### Both

- Nothing in this slice adds a host, a dependency, a read before the page is opened, a background task, a notification or a send (`npm run check:vision`).

## Mock-up

Not needed: no new screen, flow or component (decision 0259), as the builder's call, which the owner can replace. The sheet gains one block of the kinds it already has (a labelled field, text buttons and rows like the page's own switches and reach control), and the town's name gains the same disclosure a stop's row already has. The plan's "The look" has a brief if the owner wants a drawing.

## Routes and data

- No route. The page stays a page over Explore (`OutingPage`).
- Data: meta `outing_presets`, one JSON value: `{ v: 1, sets: [{ id, name, chips: string[], reach: 0|1|2|3, chains: boolean }] }`. No table, no migration, no new `Db` method. Classed `backup` in `backup/core.ts`. Not truth in the sense of a moment: it is a choice of the owner's, like `outing_chains`.
- The card keeps nothing.

## Tests

Listed per criterion in `plan.md`. Core in `__tests__/outing/presets.test.ts` and `townKinds.test.ts`; the shell in `presetsStore.test.ts` over `fakePorts()`; the screens as checks in the `journey` journey.

## Deferred

- A kind on the card as a switch for that chip (needs `journey-pick`'s flow; a change of chips resets the journey view, which would close the card under the finger).
- "See this town on Explore": the full area card for a town, from the card. It leaves the page and its memory.
- Renaming a set (Remove and save again does it), a set's order other than alphabetical, sharing a set, a set that carries a destination or a journey.
- Any named, suggested or built-in set.
- Mapping saved chip ids when the facets slice (`shop-facets`, SHF) replaces the chip vocabulary: that slice owns it; OPT10 keeps a set working until then.

## Native (unverified on a device)

The name field's keyboard in the scrolling sheet on iOS and Android (the field is the first text input on this page; Explore's search is a sheet of its own). The meta write path is the app's existing one. Nothing here has run on a device.

## Open for the owner

1. **The town card's form.** Recommended: an in-place disclosure from the page's own read (OPT17-OPT21). Alternative: Explore's area card, which the gate and the code argue against (above). A later "See this town on Explore" is deferred.
2. **A name already taken replaces, with Undo** (recommended, OPT4), or refuses and says so.
3. **Applying has no Undo** (recommended: flipping the chips back is the same effort, and nothing saved is lost), or it offers one.
4. **A kind on the card switches that chip on** (recommended: not here; `journey-pick` reshapes the flow).
5. **A set's cap of 20** (OPT6), a bound on the store and not a feature; or none.
6. **Where the block sits.** Recommended: in the settings view, under "Include chains", and not while a journey is opened.
