# 0307. The app's on-screen words are in American spelling

Date: 2026-12-15 · Status: accepted; the everyday kinds' names built in fix kind-names, every other screen's words a later sweep (run 8) · Area: every screen's words; explore (the everyday kinds) · From: the owner's own messages during fix kind-names, 2026-12-15

## Context
The owner's report: "I want you to audit the chemist classification because I don't think anyone thinks in that term." The
sweep of the everyday kinds' names found words only one country uses, and the app's spelling mixed: mostly British ("Town centre",
"around its centre", "Museums, theatres and community spaces", "Kilometres and metres", "Garden centres", "Jewellery"), American in
"See its neighborhoods" and "No neighborhoods are named on the map here.". At the words pause the owner renamed four kinds
("Pharmacies and drugstores (Recommended)", "Newsstands and kiosks (Recommended)", "Plants and gardening (Recommended)", and
"Jewelry and watches", the US spelling, over the recommended British "Jewellery and watches") and asked for the convention to be
filed ("Keep wine; file (b) and (c) (Recommended)").

Precedent, not yet recorded in `docs/research/adjacent-apps.md`: OpenStreetMap's iD editor names the same shop per country in its
US English, en-GB and en-AU presets (Drugstore / Chemist / Pharmacy; Newsstand / Newsagent / Newsagency; Garden Center / Garden
Centre / Garden Centre; Jewelry Store / Jewellery Shop / Jewellery Store; Liquor Store / Off-Licence / Bottle Shop), read from
`openstreetmap/id-tagging-schema` on GitHub, 2026-12-15, verified.

## Decision
The owner, verbatim: "normalize to american spelling". On its scope: "Kind names now, the rest as run 8 (Recommended)".
- Every word the app shows or speaks is in American spelling (center, theater, meters and kilometers, color, jewelry,
  neighborhood, secondhand).
- Fix kind-names carries it for the everyday kinds' names, already American after the renames.
- Every other screen's words are swept in a run of their own (run 8): a list of each word, where it shows and its American
  spelling goes to the owner first, then the change.
- The project's documents (docs, specs, rules, decisions) stay as they are written; this is about the app's words only.

## Consequences
- A new on-screen word is written in American spelling; a British one is a finding.
- A rename keeps every stored id and setting (`jewellery`, `garden` and the rest stay ids), so a stored pick still reads.
- The sweep is filed in `docs/DEFERRED.md` ("UI patterns and the UX research") until run 8 ships it.
