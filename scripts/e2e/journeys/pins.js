// Pins (specs/pins, PN1-PN3, PN10-PN14, PN16, PN19, PN20, PN22, PN25, PN26, PN28): the walker's own marks on the maps,
// a pin kept from the long press's card, its card, Rename on Explore, Remove with Undo, and the outing page that draws none.
// Written before the code, as todos: each check below is a todo until its code lands (the pin's mark waits for the
// owner's approved drawing, specs/pins/mark.png). E2E_ONLY=pins runs it alone.

async function run(h) {
  const { check } = h;
  const waits = 'waits for the pin\'s mark (the owner approves specs/pins/mark.png first)';

  check.todo(false, `PN1: a long press on Explore's map and on the walk's offers Pin this spot beside the card's other actions; one tap keeps a pin and closes the card; a second tap keeps no second pin (${waits})`);
  check.todo(false, `PN2: Pin this spot is absent on the ready map's long press, Chronicle's map, the outing page, a town's card and a place's card (${waits})`);
  check.todo(false, 'PN3: the capture stack is visible and one tap each with every spot-card action shown, at 390 and 320 px (needs the card built and the journey run)');
  check.todo(false, `PN10: a kept pin is drawn at once on the map the card was opened on (${waits})`);
  check.todo(false, `PN11: on one map at 390 px the mark's shape and size are told from the eight look-alikes, its colour is neither the accent nor the found green, and no text is drawn (${waits})`);
  check.todo(false, `PN12: a merged pin zooms, a single opens its card, and two close pins at the closest zoom are each tapped (${waits})`);
  check.todo(false, `PN13: data-pins holds the ids drawn on Explore, the ready and the walk map, none on the replay, a day, Chronicle's map or the outing page, with no role or aria (${waits})`);
  check.todo(false, `PN14: a pin under a moment's pin is reachable and removable; neither covers the dot, route or stack (${waits})`);
  check.todo(false, `PN16: a tap on a pin opens its card with its name or Your spot, its set line, a way to go, Open in Maps, Remove and Close; Rename on Explore only (${waits})`);
  check.todo(false, `PN19: on Explore Done keeps the name, Cancel keeps the old, the field is 16 px or more; the walk's and the ready map's pin cards have no Rename (${waits})`);
  check.todo(false, `PN20: Remove hides the pin on every map, the Undo pill brings back the same pin, and the card has no second end button (${waits})`);
  check.todo(false, 'PN22: the outing page\'s map carries no pin id and its copy says nothing of "on your way", "along", "near" or "passes" about a pin');
  check.todo(false, `PN25: a long press on a "?" offers Route here and no Pin this spot (${waits})`);
  check.todo(false, `PN26: at 390 and 320 px every action fits without wrapping, the card meets neither the stack, the pills, the back pill nor the Layers button, and the stack stays visible (${waits})`);
  check.todo(false, `PN28: a long press on a pin opens that pin's card and offers no Pin this spot (${waits})`);
}

module.exports = {
  name: 'pins',
  covers: [
    'src/lib/myPins/**',
    'src/components/{MyPinView,PinActions}.tsx',
    'src/components/map/{types,WalkMap.web,WalkMap.native}.ts*',
    'src/components/walk/useReady.tsx',
    'src/app/(tabs)/explore.tsx',
    'src/app/walk.tsx',
  ],
  run,
};
