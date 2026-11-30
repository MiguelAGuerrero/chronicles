// Pins (specs/pins, PN5): Walk me back's target is computed from the trace and the spot set by hand (DW7) and takes no pin.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { wayBackTarget } from '../../nav/wayBack';

const START: [number, number] = [-71.4, 41.812];
const LANDING: [number, number] = [-71.39, 41.82];

test('PN5 wayBackTarget takes the trace and the hand-set spot and no pin: its input type has no pin field and extra pins change nothing', { todo: 'test first' }, () => {
  const base = { start: START, landing: LANDING, chosen: null };
  const plain = wayBackTarget(base);
  // @ts-expect-error a pin is not an input of the walk-back point
  const withPin = wayBackTarget({ ...base, pin: { id: 'p1', lat: 41.9, lon: -71.5, set_at: 1, name: null } });
  // @ts-expect-error nor a list of them
  const withPins = wayBackTarget({ ...base, pins: [{ id: 'p1', lat: 41.9, lon: -71.5, set_at: 1, name: null }] });
  assert.deepEqual(withPin, plain);
  assert.deepEqual(withPins, plain);
  assert.equal(plain?.kind, 'ride', 'where the ride ended, from the trace');
  assert.deepEqual(wayBackTarget({ ...base, chosen: START })?.kind, 'chosen', 'the hand-set spot (DW7) still wins');
});
