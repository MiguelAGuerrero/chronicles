# Plan: the opening page (FJ1-FJ14)

| File | Layer | What |
|---|---|---|
| `src/lib/journal/lines.ts` | core | `LINE_PLACEHOLDER` reworded; `WAY_OUT`, the link's words |
| `src/lib/journal/page.ts` | core | `offersWayOut({ status, kept, walkKnown, walkOpen })` |
| `src/components/journal/WayOut.tsx` (new) | view | the link |
| `src/components/linkKeys.ts` (new) | view | Enter on a link on the web, moved from `LayersControl` so both use it |
| `src/components/chronicle/MemoriesScreen.tsx` | view | the link in the page's place under today's date (`notice`), where the failed read speaks |

- **Data:** none written, no migration. **Cost:** a length and three flags per render; nothing per frame or per fix.
- **Tests:** `src/lib/__tests__/journal/openingPage.test.ts` (FJ1, FJ4, FJ8-FJ10, FJ14); the `opening` journey (FJ2-FJ7, FJ9, FJ11-FJ13);
  the `journal` journey's checks of the old words read the new ones, in a thread and a lens too.
- **Size:** small. Journeys: `opening`, `journal`, `resurface` (MC14), `capturehome` (the empty launch).
- **Goal to control:** "somewhere to go, before I have anything to write": once, on a first launch, sitting or standing; a text link
  under the date, where the eye lands first. Quiet by default: ink, underlined, no accent.
- **Native:** the look, the wrap at large text and the spoken link are unverified on a phone (`docs/NATIVE_UNVERIFIED.md`).
