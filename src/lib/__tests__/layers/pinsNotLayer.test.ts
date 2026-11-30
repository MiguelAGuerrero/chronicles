// Pins (specs/pins, PN9): a pin is not a layer. The registry has no pins entry, the panel no row, and a pin write never touches map_layers.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LAYERS, layersFor } from '../../layers/registry';
import { decodeLayers } from '../../layers/state';

test('PN9 guard: the layer registry has no pins entry and no map lists one', { todo: 'test first' }, () => {
  assert.ok(!LAYERS.some((l) => /pin/i.test(l.id) || /\bpins?\b/i.test(l.name)), 'no entry named for pins');
  for (const map of ['explore', 'navigate', 'walk'] as const) assert.ok(!layersFor(map).some((l) => /pin/i.test(l.id)), map);
});

test('PN9 guard: a stored map_layers reads the same with or without a "pins" key, so a pin never moves a layer', { todo: 'test first' }, () => {
  const plain = decodeLayers(JSON.stringify({ places: false, borders: true }), null);
  const withKey = decodeLayers(JSON.stringify({ places: false, borders: true, pins: true }), null);
  assert.deepEqual(plain, withKey);
});
