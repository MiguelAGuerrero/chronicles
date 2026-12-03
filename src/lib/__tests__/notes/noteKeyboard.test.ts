/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as keyboardRules from '../../journal/keyboard';
import { keyboardLift } from '../../journal/keyboard';

// fix notes-expand-keyboard (the owner, Dec 2): a note's page opened with a phone's keyboard up. iOS scrolls the layout
// viewport so the visual viewport's top is below it (`offsetTop`), and the pinned page's head, drawn at the layout
// viewport's top, went up under the status bar; the bar's foot sat under the keyboard's floating row.

test('fix notes-expand-keyboard: the page starts where the visual viewport does, so its head is not drawn above the screen', () => {
  const k = keyboardRules as unknown as { viewportTop?: (visualTop: number, scale?: number) => number };
  assert.equal(typeof k.viewportTop, 'function', 'a core rule says how far down the visible part begins');
  const top = k.viewportTop!;
  assert.equal(top(0), 0);
  assert.equal(top(27.4), 27);
  assert.equal(top(-3), 0, 'a rubber-band overscroll never lifts the page');
  assert.equal(top(30, 2), 0, 'a pinch-zoomed page is left alone, as the lift is (JN19)');
});

test('fix notes-expand-keyboard: the head\'s shift and the foot\'s lift together fit the page into what the visual viewport shows', () => {
  const k = keyboardRules as unknown as { viewportTop?: (visualTop: number, scale?: number) => number };
  // A layout viewport 844 tall, a keyboard 336 up, the page scrolled 30: the visible part is 478 tall, from 30 to 508.
  const layout = 844;
  const visual = layout - 336 - 30;
  const lift = keyboardLift(layout, visual, 30);
  const top = k.viewportTop?.(30) ?? 0;
  assert.equal(layout - lift - top, visual, 'the page between its shifted head and lifted foot is exactly the visible part');
});

// fix notes-expand-keyboard audit 1 (the auditor's F3, a regression of the first fix): the 56 px kept under the bar for an
// iPhone's floating row must never take the writing field below a floor. Its field is what the visible part of the page
// leaves between the top bar and the bar: the visible height less the two (about 57 px each at a 390 px width).
type Rules = { FIELD_FLOOR?: number; noteAccessoryRoom?: (o: { room: number; field: number | null }) => number };
const rules = keyboardRules as unknown as Rules;
const CHROME = 57 + 57;
const fieldOf = (layoutHeight: number, keyboard: number, scrolled: number) => layoutHeight - keyboard - scrolled - CHROME;

test('fix notes-expand-keyboard audit 1: the floor is the head and two lines of writing, and the room is clamped to what is above it', () => {
  // The head at 320 px (the day over two lines, its line, padding) is about 116 px and two 26 px lines of writing 52: 168, rounded up.
  assert.equal(rules.FIELD_FLOOR, 180);
  const room = rules.noteAccessoryRoom!;
  assert.equal(room({ room: 56, field: 600 }), 56, 'plenty of field: the whole room');
  assert.equal(room({ room: 56, field: 180 + 56 }), 56, 'exactly the floor left once the room is taken');
  assert.equal(room({ room: 56, field: 180 + 20 }), 20, 'a field with only 20 to spare gives up only that much');
  assert.equal(room({ room: 56, field: 180 }), 0, 'a field at the floor gives none');
  assert.equal(room({ room: 56, field: 90 }), 0, 'a field under the floor gives none, never negative');
  assert.equal(room({ room: 0, field: 600 }), 0, 'no floating row, no room');
  assert.equal(room({ room: 56, field: null }), 56, 'not measured yet: the whole room, as before');
});

test('fix notes-expand-keyboard audit 1: the phones the page meets keep their field', () => {
  const room = rules.noteAccessoryRoom!;
  // 390 x 844, keyboard 336, scrolled 30: 328 of field, the room is taken whole.
  assert.equal(room({ room: 56, field: fieldOf(844, 336, 30) }), 56);
  // 375 x 667 (an iPhone SE or 8), keyboard 300: 253, the whole room, and 197 of field is left over the floor.
  assert.equal(room({ room: 56, field: fieldOf(667, 300, 0) }), 56);
  // 320 x 568, keyboard 300, scrolled 20: 134 of field before the room, already under the floor: none is taken (the first fix left 78).
  assert.equal(room({ room: 56, field: fieldOf(568, 300, 20) }), 0);
  // A phone on its side, 844 x 390, keyboard 200: 76 of field, none is taken.
  assert.equal(room({ room: 56, field: fieldOf(390, 200, 0) }), 0);
  // 375 x 667 with a taller keyboard row, 400: the field is 153 and none is taken.
  assert.equal(room({ room: 56, field: fieldOf(667, 400, 0) }), 0);
});
