/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as core from '../../journal/bar';

const bar = async () => core;

// Corrected by tend tabs audit 34 to the owner's answer of Nov 18 (decision 0208, "Fix it in this run"): the messages
// stand above the toolbar, not beside it, so the foot keeps room for both.
test("chronicle-journal audit 62: the foot's room is the same whether the bar or the row is drawn, and holds a message over the bar", async () => {
  const { footRoom } = await bar();
  assert.equal(footRoom({ barH: 61, aboveH: 114, under: 0, lift: 0 }), 61 + 114);
  assert.equal(footRoom({ barH: 61, aboveH: 0, under: 0, lift: 0 }), 61);
});

// tend tabs audit 34 (the T37 review's ux 1, auditor 3, steward 5; the owner's answer of Nov 18, decision 0208): at
// 320 px the storage notice covered the newest entry's actions, since the foot kept room for the toolbar or its
// messages, whichever was taller, never both.
test('tend tabs audit 34: a 56 px message over a 61 px bar adds its room to the foot', async () => {
  const { footRoom } = await bar();
  assert.equal(footRoom({ barH: 61, aboveH: 56, under: 0, lift: 0 }), 117);
  assert.equal(footRoom({ barH: 61, aboveH: 56, under: 56, lift: 300 }), 117 + 56 + 300, 'and the keyboard\'s room beside it');
});

test("chronicle-journal audit 63: the room kept for an iPhone's keyboard row counts only while the keyboard is up", async () => {
  const { footRoom } = await bar();
  // barH is the bar's own height, measured without the accessory room; at rest under is 0 and nothing above moves.
  assert.equal(footRoom({ barH: 61, aboveH: 0, under: 56, lift: 300 }), 61 + 56 + 300);
  assert.equal(footRoom({ barH: 61, aboveH: 0, under: 0, lift: 0 }), 61);
});

// fix reaction-panel-ground: in the composer's sheet a long entry's field was as tall as its words and ran down under the
// reactions and the tools; it is now no taller than the room the sheet's body leaves it, and scrolls inside.
test('fix reaction-panel-ground: the composer\'s field is no taller than the room the sheet leaves it', async () => {
  const { fieldHeight } = await bar();
  const sheet = { inBar: false, min: 44, max: 132 };
  assert.equal(fieldHeight({ ...sheet, chars: 1400, grown: 876, room: 462 }), 462, 'a long entry stops at the room');
  assert.equal(fieldHeight({ ...sheet, chars: 1400, grown: 876, room: 150 }), 150, 'and at less room, with the reactions open');
  assert.equal(fieldHeight({ ...sheet, chars: 120, grown: 226, room: 462 }), 226, 'a short one is as tall as its words');
  assert.equal(fieldHeight({ ...sheet, chars: 1400, grown: 876, room: 0 }), 876, 'room not yet measured: its words');
  assert.equal(fieldHeight({ ...sheet, chars: 1400, grown: 876, room: 20 }), 44, 'never under one line');
  assert.equal(fieldHeight({ ...sheet, chars: 0, grown: 44, room: 462 }), 44, 'empty: one line');
});

test('fix reaction-panel-ground: the toolbar\'s field keeps its own cap and ignores the sheet\'s room', async () => {
  const { fieldHeight } = await bar();
  const row = { inBar: true, min: 44, max: 132 };
  assert.equal(fieldHeight({ ...row, chars: 1400, grown: 876, room: 462 }), 132);
  assert.equal(fieldHeight({ ...row, chars: 40, grown: 60, room: 0 }), 60);
  assert.equal(fieldHeight({ ...row, chars: 0, grown: 60, room: 0 }), 44);
});
