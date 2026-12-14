/// <reference types="node" />
// You and the area (specs/you-and-the-area, YA1-YA5, G35): one round edge button above Locate on the Explore tab and on Navigate's
// raised Explore sheet fits the map once to your dot and the selected area. The decisions, pure; written first, as todos
// (check:test-first). The journey (`youandarea`) holds what the screens show.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ATLAS_CODE, ATLAS_RULES, townReachM, type AtlasArea } from '../../atlas/atlas';
import { edgeReach, followWhile, MIN_ROW, rowHeight, sheetEdgeSlots, STACK_REACH, topClear, youAndArea, youAndAreaLabel, youAndAreaShown } from '../../atlas/sheet';
import { distanceM, type Bounds } from '../../geo';
import { EDGE_INDEX, edgeIndex, edgePlace, exploreColumn, exploreFits, exploreFitsOn } from '../../stackSlots';
import type { LngLat } from '../../types';

const O: LngLat = [-71.4, 41.812];
const east = (m: number, from: LngLat = O): LngLat => [from[0] + m / (111320 * Math.cos((from[1] * Math.PI) / 180)), from[1]];
const north = (m: number, from: LngLat = O): LngLat => [from[0], from[1] + m / 111320];
const area = (name: string, at: LngLat, level: AtlasArea['level'] = 'neighborhood', reachM = 3000): AtlasArea => ({
  key: name, level, name, at, reachM, build: 'b1', code: ATLAS_CODE, listed_at: 1, read_at: null, failed_at: null, profile: null,
});
const holds = (b: Bounds, p: LngLat) => p[0] >= b[0] && p[0] <= b[2] && p[1] >= b[1] && p[1] <= b[3];
const near = (a: number, b: number) => Math.abs(a - b) < 1e-9;

test('YA1: drawn only with an area selected, a position, and no card at full height', () => {
  const you = O;
  assert.equal(youAndAreaShown({ you, selected: true, card: false, spot: false }), true, 'an area and you: drawn');
  assert.equal(youAndAreaShown({ you: null, selected: true, card: false, spot: false }), false, 'no position: not drawn');
  assert.equal(youAndAreaShown({ you, selected: false, card: false, spot: false }), false, 'nothing selected: not drawn');
  assert.equal(youAndAreaShown({ you, selected: true, card: true, spot: false }), false, "the sheet's card at full height: not drawn");
});

test('YA1: not drawn while a long-pressed spot is open on the tab', () => {
  assert.equal(youAndAreaShown({ you: O, selected: true, card: false, spot: true }), false);
  assert.equal(youAndAreaShown({ you: O, selected: true, card: false, spot: false }), true);
});

test('YA1: the frame slot is above Locate, and the sheet lifts Walk me back and the compass one slot', () => {
  // The sheet down: the column as it was (EDGE_INDEX, unchanged).
  for (const s of ['locate', 'back', 'compass'] as const) assert.equal(edgeIndex(s, false), EDGE_INDEX[s], `${s}, the sheet down`);
  // The sheet up: Locate or Recenter at the bottom, the button right above, Walk me back and the compass one slot up.
  assert.equal(edgeIndex('locate', true), 0);
  assert.equal(edgeIndex('frame', true), 1);
  assert.equal(edgeIndex('back', true), 2);
  assert.equal(edgeIndex('compass', true), 3);
});

test("YA1: walking with the sheet raised, the button is the column's lowest button and nothing overlaps it, with and without Recenter", () => {
  // Every slot drawn with the sheet up is its own: none shares the button's.
  const up = (['locate', 'frame', 'back', 'compass'] as const).map((s) => edgeIndex(s, true));
  assert.equal(new Set(up).size, up.length, `distinct slots (${up})`);
  // Without Recenter (following, the usual case with the sheet up) the button is the lowest drawn: only Locate's slot is below it.
  assert.ok(up.filter((i) => i < edgeIndex('frame', true)).length === 1 && edgeIndex('locate', true) < edgeIndex('frame', true));
  // The ready compass sits in `back`, and the walking compass in `back` while Walk me back is away: both above the button.
  assert.ok(edgeIndex('back', true) > edgeIndex('frame', true));
});

test('YA1: on the tab, with an area selected and Locate in the column, the frame slot is held above Locate and the compass and Move map stand one up', () => {
  // The position is no input: the column holds whether the button is drawn or not. The journey checks Move map as the position arrives.
  const before = exploreColumn({ selected: true, locate: true });
  assert.equal(before.frame, 8 + 44 + 12, 'the button right above Locate (8)');
  assert.equal(before.compass, before.frame + 56, 'the compass one slot above the button');
  assert.equal(before.moveMap, before.compass + 56, 'Move map one slot above the compass');
  assert.ok(before.frameRight === 12 && before.compassRight === 12 && before.moveMapRight === 12, 'all in the column');
  // Nothing selected, or Locate not in the column (the Find me card): the column as it was.
  for (const p of [{ selected: false, locate: true }, { selected: true, locate: false }]) {
    const c = exploreColumn(p);
    assert.deepEqual([c.frame, c.compass, c.moveMap], [64, 64, 120], JSON.stringify(p));
  }
});

test("YA2: the box holds you and a neighborhood's ring frame", () => {
  const hood = area('Fox Point', east(2500));
  const you = north(300);
  const box = youAndArea(you, hood, null);
  assert.ok(holds(box, you), 'you are in it');
  // The ring's frame (frameM) whole: its edges, east and west of the point.
  for (const p of [east(ATLAS_RULES.ringM - 1, hood.at), east(-(ATLAS_RULES.ringM - 1), hood.at), north(ATLAS_RULES.ringM - 1, hood.at)]) assert.ok(holds(box, p), `the ring's edge ${p}`);
  // No more ground than the two need: the box ends at the ring's east edge.
  assert.ok(distanceM([box[2], hood.at[1]], hood.at) < ATLAS_RULES.ringM + 5);
  // A border given for a neighborhood is not its frame (a neighborhood has none).
  assert.deepEqual(youAndArea(you, hood, [-80, 30, -60, 50]), box);
});

test("YA2: a town's border when known, else its frame", () => {
  const town = area('Cranston', east(4000), 'town', 3000);
  const you = O;
  const border: Bounds = [town.at[0] - 0.03, town.at[1] - 0.02, town.at[0] + 0.05, town.at[1] + 0.04];
  const withBorder = youAndArea(you, town, border);
  assert.ok(holds(withBorder, you));
  assert.ok(near(withBorder[2], border[2]) && near(withBorder[3], border[3]) && near(withBorder[1], border[1]), `the border whole (${withBorder})`);
  assert.ok(near(withBorder[0], Math.min(you[0], border[0])));
  // No border yet: its frame, 0.6 of its reach around its point (as the sheet frames a town).
  const noBorder = youAndArea(you, town, null);
  const reach = townReachM(town) * 0.6;
  assert.ok(holds(noBorder, you) && holds(noBorder, east(reach - 1, town.at)) && holds(noBorder, north(reach - 1, town.at)));
  assert.ok(distanceM([noBorder[2], town.at[1]], town.at) < reach + 5, 'and no more');
});

test('YA4: with the sheet raised the walk map does not follow', () => {
  // The existing rule (XN4), named for YA4: the tap is one more sheet fit, so following stays held while the sheet is up, and lowering
  // the sheet (as Recenter does) follows again.
  assert.equal(followWhile({ raised: true, following: true }), false);
  assert.equal(followWhile({ raised: false, following: true }), true);
  assert.equal(youAndAreaShown({ you: O, selected: true, card: false, spot: false }), true, 'and the button is there to tap while it is up');
});

test('YA5: the name says you and the area in words, with no digit the name lacks', () => {
  assert.equal(youAndAreaLabel('Fox Point'), 'Show you and Fox Point');
  assert.equal(youAndAreaLabel('Ward 3'), 'Show you and Ward 3');
  for (const name of ['Fox Point', 'Cranston', 'College Hill']) assert.ok(!/\d/.test(youAndAreaLabel(name)), name);
});

test("YA5: the reach counts the column's real top: four slots walking with Walk me back and the compass, never fewer than two", () => {
  assert.equal(edgeReach(2), 16 + 2 * 44 + 12);
  assert.equal(edgeReach(3), 16 + 3 * 44 + 2 * 12);
  assert.equal(edgeReach(4), 16 + 4 * 44 + 3 * 12);
  assert.equal(sheetEdgeSlots({ frame: true, back: true, turned: true }), 4, 'walking, Walk me back and the compass: the compass at slot 3');
  assert.equal(sheetEdgeSlots({ frame: false, back: true, turned: true }), 4, 'the slots stand whether the button is drawn or not');
  assert.equal(sheetEdgeSlots({ frame: true, back: true, turned: false }), 3, 'Walk me back at slot 2');
  assert.equal(sheetEdgeSlots({ frame: true, back: false, turned: true }), 3, 'the compass at slot 2');
  assert.equal(sheetEdgeSlots({ frame: true, back: false, turned: false }), 2, 'Locate and the button: the two the row always kept');
  assert.equal(sheetEdgeSlots({ frame: false, back: false, turned: false }), 2, 'never fewer than two');
  // The column's top stays below the pill's row on every phone the journeys picture, or the row is at its least.
  const barTop = 69;
  for (const [w, h] of [[320, 568], [375, 667], [320, 700], [390, 844]] as const) {
    for (const slots of [2, 3, 4]) {
      const clear = topClear(0);
      const rowH = rowHeight({ contentH: 340, screenH: h, barTop, topClear: clear, topColBottom: null, edgeSlots: slots });
      const columnTop = h - barTop - rowH - (STACK_REACH + edgeReach(slots)) + 12;
      assert.ok(columnTop >= clear || rowH === MIN_ROW, `${w}x${h}, ${slots} slots: the column's top ${columnTop} under the pill's row ${clear}`);
    }
  }
});

test("YA5: on a phone too short for the column, the slots past the pill's row stand beside it, top down, none under another", () => {
  // Room for every slot: each stays in the column.
  for (const i of [0, 1, 2, 3]) assert.deepEqual(edgePlace(i, 4), { index: i, col: 0 });
  // 320 x 568 walking with the sheet up: two slots fit (Recenter's and the button's); Walk me back and the compass stand in a second column
  // to the left, Walk me back level with the button, the compass below it, level with Recenter's slot.
  assert.deepEqual(edgePlace(0, 2), { index: 0, col: 0 });
  assert.deepEqual(edgePlace(1, 2), { index: 1, col: 0 });
  assert.deepEqual(edgePlace(2, 2), { index: 1, col: 1 });
  assert.deepEqual(edgePlace(3, 2), { index: 0, col: 1 });
  // Never two slots in one place, whatever fits.
  for (const fits of [1, 2, 3, 4]) {
    const placed = [0, 1, 2, 3].map((i) => JSON.stringify(edgePlace(i, fits)));
    assert.equal(new Set(placed).size, 4, `${fits} fit: ${placed}`);
    for (const p of placed) assert.ok(JSON.parse(p).index < Math.max(1, fits), p);
  }
});

test("YA5: on the tab a map too short for the column puts Move map and the compass beside it, never off the map's top", () => {
  // 390 x 844: the map is about 480 tall: every slot in the column.
  assert.ok(exploreFits(481, 0) >= 4);
  // 320 x 568: about 205 tall: two slots under the Layers button; the compass and Move map stand to the left, Move map level with Locate.
  const fits = exploreFits(205, 0);
  assert.equal(fits, 2);
  const c = exploreColumn({ selected: true, locate: true, fits });
  assert.deepEqual({ frame: c.frame, frameRight: c.frameRight }, { frame: 64, frameRight: 12 });
  assert.deepEqual({ compass: c.compass, right: c.compassRight }, { compass: 64, right: 68 });
  assert.deepEqual({ moveMap: c.moveMap, right: c.moveMapRight }, { moveMap: 8, right: 68 });
  // Move map's top stays under the Layers button's row.
  for (const h of [205, 260, 337, 481]) {
    const k = exploreColumn({ selected: true, locate: true, fits: exploreFits(h, 0) });
    assert.ok(h - k.moveMap - 44 >= 8 + 44 + 12 - 1, `${h}: Move map's top ${h - k.moveMap - 44}`);
  }
});

test('exploreColumn with nothing selected at fits 2 keeps the compass at 64 in the column', () => {
  // The base's column (the review's auditor 6): with nothing selected the compass stays right above Locate, in the column, on a short map too.
  for (const fits of [2, 3, 4]) {
    const c = exploreColumn({ selected: false, locate: true, fits });
    assert.deepEqual({ compass: c.compass, right: c.compassRight }, { compass: 64, right: 12 }, `fits ${fits}`);
  }
});

test("you-and-the-area audit 3: the tab's column is counted for the row of cards from the first frame, so it does not move as the cards arrive", () => {
  // 320 x 568: the tab's screen is 506 tall; under a status card the map is 410, under the cards 205. One column for both.
  const loading = exploreFitsOn({ mapH: 410, screenH: 506, topInset: 0 });
  const cards = exploreFitsOn({ mapH: 205, screenH: 506, topInset: 0 });
  assert.equal(loading, 2);
  assert.equal(cards, 2);
  assert.deepEqual(exploreColumn({ selected: true, locate: true, fits: loading }), exploreColumn({ selected: true, locate: true, fits: cards }));
  // The map alone would have moved Move map from the column to the one beside it.
  assert.notEqual(exploreFits(410, 0), exploreFits(205, 0));
  // 390 x 844 (782 tall): every slot in the column either way; a row taller than the cards' (larger text) is read from the map.
  assert.ok(exploreFitsOn({ mapH: 686, screenH: 782, topInset: 0 }) >= 4 && exploreFitsOn({ mapH: 481, screenH: 782, topInset: 0 }) >= 4);
  assert.equal(exploreFitsOn({ mapH: 150, screenH: 506, topInset: 0 }), exploreFits(150, 0));
});
