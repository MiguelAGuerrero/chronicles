# 0314. A place's card says who made it, its capture row is icons, and the pack drops noise

Date: 2027-01-01 · Status: accepted · Area: explore, walk-screen, data · Amends: 0224 and 0247 (the capture row's words and its line), and 0115 in part (PD18) · From: the owner, in the project thread

## Context
The places pack holds a name, kind, source, ID and position for each place, so a card could not say who made a thing. The weekly download
already names a maker for 10,209 of 27,471 OpenStreetMap statues, sculptures and murals (37%). The pack also carried thousands of border
markers, splash pads and crowded museum aircraft.

## Decision
The owner, asked "Approve the place details and cleanup spec, and its mock-up?", chose "Approve as drawn" over keeping every old machine and
over adding inscriptions:

- One line, "By Frank Boyden, 2002", once the card names the place; never on a "?". Maker and year only.
- The contract gains two optional text fields, `by` and `year` (v10).
- US-Canada border markers, splash pads, nozzles and pond aerators are no places. Crowded old machines are thinned to one per 250 m, which
  bends 0115's "never what exists" for this one kind.

The owner then wrote: "Remove the “capture” note and just have icons instead of words". The card's Camera, Voice and Note are icons, and no
line says what they do. Their spoken names stay.

## Consequences
- The criteria are PD1-PD22 (`specs/place-details/spec.md`). CA1, CA5 and CA9's words in `specs/capture-at-a-place` follow PD7 when it is built.
- A place the pack drops is kept on the phone: a find keeps its pin, and an old replay keeps what it passed (PD20, PD22). The app that does so ships before the cleanup.
