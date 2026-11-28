import assert from 'node:assert/strict';
import { test } from 'node:test';

// The screen's half of specs/journey-pick: what the Towns view, its rows, its footer and the map layer show and do. Each is a todo until
// the owner approves a drawing (decision 0259: no drawing exists, so none of the screen is built); the real checks go in the `journey`
// journey (scripts/e2e/journeys/) and in unit tests of the hook's decisions when the screen is built. A criterion whose core half is
// tested elsewhere (JP4, JP5, JP7, JP9, JP12, JP13, JP18, JP23, JP24, JP29, JP30, JP35, JP39, JP40) is named here for what is left.

const WAITS = 'waits for the approved drawing (0259)';

test('JP4: a closed row is a plain line with no control and no "New to you." (screen)', { todo: WAITS }, () => assert.fail(WAITS));
test('JP35: "New to you." is said on the opened row only, where OJ50 says it (screen)', { todo: WAITS }, () => assert.fail(WAITS));
test('JP5: "How wide to look" is in the Towns view, in steps named by distance, and not remembered (screen)', { todo: WAITS }, () => assert.fail(WAITS));
test('JP6: the list is built with no read of any town and no trace; the gazetteer is read only when a destination asks (hook)', { todo: WAITS }, () => assert.fail(WAITS));
test('JP7: the screen\'s states: one town, many, the failed list, no position (screen)', { todo: WAITS }, () => assert.fail(WAITS));
test('JP9: a row says "Looking." while it reads and its own failure line with Try again; reads stop when the look changes (hook and screen)', { todo: WAITS }, () => assert.fail(WAITS));
test('JP12: the one control is in the opened row only, and there is no Undo (screen)', { todo: WAITS }, () => assert.fail(WAITS));
test('JP36: no tick, glyph or fill in the Towns view; the control\'s label is its spoken name and announces no second state (screen)', { todo: WAITS }, () => assert.fail(WAITS));
test('JP13: the Towns footer carries Your way\'s summary and Start once a town is taken, one line and no Start with none (screen)', { todo: WAITS }, () => assert.fail(WAITS));
test('JP37: Your way is never a card in the Journeys row (screen)', { todo: WAITS }, () => assert.fail(WAITS));
test('JP39: the bar says nothing on reaching a town that is gone through, and offers no way on foot (hook)', { todo: WAITS }, () => assert.fail(WAITS));
test('JP40: the opened row says what is lacking only after a finished read, in the approved words (screen)', { todo: WAITS }, () => assert.fail(WAITS));
test('JP17: Swap works in Your way, and it offers no "Another like this" (hook)', { todo: WAITS }, () => assert.fail(WAITS));
test('JP18: what is taken is the page\'s memory: nothing stored, dropped with the destination, the reach and the width (hook)', { todo: WAITS }, () => assert.fail(WAITS));
test('JP19: with a destination and Towns as the view, the map draws the band, the dots and the line through the taken towns, with no label, kind or count (map)', { todo: WAITS }, () => assert.fail(WAITS));
test('JP41: the dots are one shape, size and ink, only while Towns is the view; OutingMap.towns carries positions only (map)', { todo: WAITS }, () => assert.fail(WAITS));
test('JP20: a tap on a dot opens its row and takes nothing along (map and screen)', { todo: WAITS }, () => assert.fail(WAITS));
test('JP21: the map frames you, the taken towns and the destination, never the whole list (map)', { todo: WAITS }, () => assert.fail(WAITS));
test('JP23: Your way asks for its road by its points once the page is not reading (hook)', { todo: WAITS }, () => assert.fail(WAITS));
test('JP24: nothing on the page says how many towns are listed, taken or remain (screen)', { todo: WAITS }, () => assert.fail(WAITS));
test('JP26: no new host, nothing read before the page opens beyond OJ35 (hook)', { todo: WAITS }, () => assert.fail(WAITS));
test('JP27: while a session records, the Towns view stays left of the capture stack at 320 px (screen)', { todo: WAITS }, () => assert.fail(WAITS));
test('JP28: every new line passes the banned-word grep and every control\'s spoken name carries the town (screen)', { todo: WAITS }, () => assert.fail(WAITS));
test('JP29: the "Journeys | Towns" switch shows only with a destination and a town besides it, and keeps the picks (screen)', { todo: WAITS }, () => assert.fail(WAITS));
test('JP30: with no destination the page has no new control, line or read, and the outing journeys are unchanged (screen)', { todo: WAITS }, () => assert.fail(WAITS));
test('JP31: the reach shows only with no destination and "How wide to look" only with one, in the Towns view (screen)', { todo: WAITS }, () => assert.fail(WAITS));
test('JP32: the Towns list has no role that announces a count (screen)', { todo: WAITS }, () => assert.fail(WAITS));
test('JP33: nothing in the Towns view reads Explore\'s Places layer (hook and screen)', { todo: WAITS }, () => assert.fail(WAITS));
