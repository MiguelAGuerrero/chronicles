// Explore in Navigate, slice 1 (specs/explore-in-navigate, XN1-XN17): the walk screen's "Explore" pill and the sheet over its own
// map, ready and walking, at 390 x 844 and 320 x 700, and on the short phones, 375 x 667 and 320 x 568. Written first, as todos.
// E2E_ONLY=exploresheet runs it alone.

async function run(h) {
  const { check } = h;
  check.todo(false, 'XN1: the pill is ink and aria-expanded when raised, level with the chevron; a tap raises, a second tap, Escape and a pull lower; nothing raises it by itself');
  check.todo(false, 'XN2: the sheet holds "Near you" and the cards in rowOf order, the selected outlined; the strip is unchanged');
  check.todo(false, 'XN3: one canvas, one area named, the walker and the trace still drawn');
  check.todo(false, 'XN4: selecting a card moves the map; a drag pans; lowered, walking follows again and ready returns');
  check.todo(false, 'XN5: camera, mic and note above the sheet at the row, over the card at full, one real click each');
  check.todo(false, 'XN6: Walk to sets the ready destination or routes the walk; a far place asks; Open in Maps; with a walk open no "When I get there"');
  check.todo(false, 'XN7: the sheet and the card show no count and no place still to find');
  check.todo(false, 'XN8: at 320 nothing is cut or overlapping, the strip is clear');
  check.todo(false, 'XN9: each state is pictured at 390 and 320, ready and walking');
  check.todo(false, 'XN11: the row\'s status card, in the tab\'s words');
  check.todo(false, 'XN12: Minimize lowers it, raised again it starts at the row, a map tap closes Layers only');
  check.todo(false, 'XN13: on 375 x 667 and 320 x 568 the capture buttons are wholly on screen, below the pill row and above the sheet');
  check.todo(false, 'XN14: at full height with a navigation bar up the pill and the bar\'s buttons are uncovered');
  check.todo(false, 'XN15: at full height Undo, Retry and Add to this moment are on screen and one tap');
  check.todo(false, 'XN16: at 320 a 20-character street name and the pill do not overlap; an action notice sits under the row');
  check.todo(false, 'XN17: render:walk and render:map do not move over an idle second, before and after a raise and lower');
}

module.exports = {
  name: 'exploresheet',
  covers: [
    'src/lib/atlas/{sheet,sheetRide,useExploreSheet}.ts',
    'src/components/walk/{ExploreSheet,layout,CaptureStack,useReady}.tsx',
    'src/components/walk/layout.ts',
    'src/components/atlas/AtlasCard.tsx',
    'src/app/walk.tsx',
  ],
  run,
};
