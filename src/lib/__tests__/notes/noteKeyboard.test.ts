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
