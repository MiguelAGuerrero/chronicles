# 0287. The replay shows every photo whole: the card, the pictures standing on the map, the stack, the grid and a video, with bars on the card's own grey

Date: 2026-12-03 · Status: accepted, waits on G25's build · Area: replay · Amends: [0123](0123-a-moment-holds-several-media.md) (moment stacks MS17, the owner's round 2 answers of Nov 10: "each picture cropped to fill its square"; a moment's grid now shows each picture whole in its square cell) · From: the owner's `/investigate`, Dec 3, in person · Brief: `docs/research/replay-pictures-whole.md`

## Context
The owner, watching a replay: "the pictures are not to fit. So it shows a cropped thumbnail instead of the whole view. We should consider a sizing strategy so that
on replay we see the entire picture throughout the walk." Every picture the replay draws fills its frame with `cover` and cuts what does not fit: the card is
a fixed portrait box (243 x 296 px at 390 px wide, `CARD_ASPECT` 1.15), which cuts 38% of a 4:3 landscape photo and 54% of a 16:9 one; the picture left standing
on the map (32 x 32 px) and the stack entry (38 x 40 px) cut a landscape or portrait photo by a quarter to nearly half, though the small copy they draw holds the
whole photo (240 px long edge, aspect kept); the grid's square cells cut the same way, and a video's card and still too. RC28 and RC34 said where a picture
stands and never how it is fitted; MS17 chose the grid's square crops.

## Decision
The owner's answers, in person, Dec 3:
- **Scope:** "Everywhere the replay draws a photo (Recommended)": the card, the pictures standing on the map and the stack.
- **Fit:** "Whole in today's frame, with bars (Recommended)": every frame keeps its size, the camera's settling of a pin under a card, the overlap rule and the
  stack's bound do not change; the photo sits whole inside the frame (`contain`). The frame following the photo's shape and a blurred fill behind it were
  offered and not chosen.
- **Ground:** "The card's own light grey #e3e0da (Recommended)": `theme.line`, the ground the card's picture box and the tiles already have.
- **Grid and video:** "Yes, all whole (Recommended; reverses MS17's crops)": a moment's grid keeps its equal square cells and shows each picture whole in its
  cell; a video's card and still show the whole frame too.

What this amends: MS17 (the grid's "each picture cropped to fill its square"), as 0123 and `specs/moment-stacks` round 2 record it. 0203 and 0206 kept "the
grid" as a form and are untouched: the grid is still a grid of equal cells, closest square up to 3 x 3, scrolling past nine. RC28 and RC34 are completed, not
reversed. The gallery's own Square or Aspect choice (MG21, 0139), the capture viewer (0003, already whole), the map's round pins (0154), Chronicle's moment
cards, a memory's preview and the reminder card stay as they are.

## Consequences
- G25 carries it: `src/components/ceremony/Still.tsx`, `src/components/ceremony/Cards.tsx`, `src/components/chronicle/MomentPicture.tsx` (a `fit` prop whose default
  stays `cover` for every other surface) and `src/components/ceremony/Grid.tsx`.
- Native unverified: `expo-image` and `expo-video` `contentFit="contain"` on a phone, and an edited photo or video through `EditedPicture` and `VideoPicture`.
- A 16:9 photo is 32 x 18 px on the map and 38 x 21 px in the stack when whole: smaller, and seen whole. Whether the frames should grow was not asked and is not
  decided here; `PICTURE` and `STACK` keep their sizes.
