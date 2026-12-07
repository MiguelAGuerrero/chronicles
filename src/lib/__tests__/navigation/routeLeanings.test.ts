import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createRouteLeanings, ROUTE_LEANINGS_KEY } from '../../routeLeanings/shell';
import { fakePorts } from '../fakes';

// Scenic routes, SR1: the three leanings are settings, all on by default, kept across a reload.

test('SR1: all three leanings are on by default', async () => {
  const r = createRouteLeanings(fakePorts());
  assert.deepEqual(r.store.get(), ['green', 'sights', 'storefronts'], 'before the load');
  await r.load();
  assert.deepEqual(r.store.get(), ['green', 'sights', 'storefronts'], 'nothing saved yet');
});

test('SR1: a change is kept across a reload, in leaning order', async () => {
  const p = fakePorts();
  await createRouteLeanings(p).save(['storefronts', 'green']);
  const again = createRouteLeanings(p);
  await again.load();
  assert.deepEqual(again.store.get(), ['green', 'storefronts']);
});

test('SR1: all off is kept as all off, not read back as the default', async () => {
  const p = fakePorts();
  const r = createRouteLeanings(p);
  await r.save([]);
  assert.deepEqual(r.store.get(), [], 'the store changes at once');
  const again = createRouteLeanings(p);
  await again.load();
  assert.deepEqual(again.store.get(), []);
});

test('SR1: an unreadable value or a failed read gives the defaults', async () => {
  const p = fakePorts();
  await p.db.setMeta(ROUTE_LEANINGS_KEY, '["purple"');
  const r = createRouteLeanings(p);
  await r.load();
  assert.deepEqual(r.store.get(), ['green', 'sights', 'storefronts']);
  await p.db.setMeta(ROUTE_LEANINGS_KEY, '["purple","sights"]');
  await r.load();
  assert.deepEqual(r.store.get(), ['sights'], 'unknown leanings are dropped');
  p.db.failNext('getMeta', new Error('disk'));
  const s = createRouteLeanings(p);
  await s.load();
  assert.deepEqual(s.store.get(), ['green', 'sights', 'storefronts']);
});

// specs/new-to-you-route NU1 (G29), written before the code: the fourth leaning is off until switched on.
const TODO = { todo: 'test first' };
const THREE = ['green', 'sights', 'storefronts'];

test('NU1: a person who never saved has the three on and New to you off, before and after the load', TODO, async () => {
  const r = createRouteLeanings(fakePorts());
  assert.deepEqual(r.store.get(), THREE, 'before the load');
  await r.load();
  assert.deepEqual(r.store.get(), THREE, 'nothing saved yet: New to you is off');
});

test('NU1: a list saved before the fourth does not gain it, a saved list is read as saved, an empty list is all four off', TODO, async () => {
  const p = fakePorts();
  await p.db.setMeta(ROUTE_LEANINGS_KEY, JSON.stringify(THREE));
  const r = createRouteLeanings(p);
  await r.load();
  assert.deepEqual(r.store.get(), THREE, 'saved as the first three: still the first three');
  await p.db.setMeta(ROUTE_LEANINGS_KEY, JSON.stringify(['green', 'newToYou']));
  await r.load();
  assert.deepEqual(r.store.get(), ['green', 'newToYou'], 'saved with the fourth: kept');
  await r.save(['newToYou']);
  const again = createRouteLeanings(p);
  await again.load();
  assert.deepEqual(again.store.get(), ['newToYou'], 'a choice is kept across a reload');
  await p.db.setMeta(ROUTE_LEANINGS_KEY, '[]');
  await again.load();
  assert.deepEqual(again.store.get(), [], 'all off stays all off');
});

test('NU1: an unreadable value, a failed read, or nothing known in a list gives the three, not four', TODO, async () => {
  const p = fakePorts();
  await p.db.setMeta(ROUTE_LEANINGS_KEY, '["purple"');
  const r = createRouteLeanings(p);
  await r.load();
  assert.deepEqual(r.store.get(), THREE);
  await p.db.setMeta(ROUTE_LEANINGS_KEY, '["purple"]');
  await r.load();
  assert.deepEqual(r.store.get(), THREE, 'nothing known in it');
  p.db.failNext('getMeta', new Error('disk'));
  const s = createRouteLeanings(p);
  await s.load();
  assert.deepEqual(s.store.get(), THREE);
});
