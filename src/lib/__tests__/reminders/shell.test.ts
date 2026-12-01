import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fakePorts } from '../fakes';
import { navValue } from '../../startPlan';
import type { Recall } from '../../discovery/types';

// The reminders shell (specs/reminders-anywhere, RA10, RA13, RA15, RA25): it reads, and writes nothing.
const shell = () => import('../../reminders/shell' as string) as Promise<Record<string, any>>;
const recall = (id: string): Recall => ({ capture_id: id, frequency: 'visit', until: null, last_fired_at: null, fired_count: 0, last_walk_id: null });
type Db = { setRecall: (r: Recall) => Promise<void>; failNext: (m: string) => void; setMeta: (k: string, v: string) => Promise<void> };
const dest = { at: [-71.4, 41.812] as [number, number], label: 'Fox Point', kind: 'point' as const };

test('RA10: a read that fails rejects, never answers with an empty list, and Retry reads again', async () => {
  const { createReminders } = await shell();
  const p = fakePorts();
  const r = createReminders(p);
  await (p.db as unknown as Db).setRecall(recall('a'));
  (p.db as unknown as Db).failNext('listRecalls');
  await assert.rejects(r.read());
  const again = await r.read();
  assert.deepEqual(again.map((x: Recall) => x.capture_id), ['a']);
});

test('RA10: the newest read wins; one a newer read overtook answers nothing', async () => {
  const { createReminders } = await shell();
  const p = fakePorts();
  const r = createReminders(p);
  await (p.db as unknown as Db).setRecall(recall('a'));
  const first = r.read();
  const second = r.read();
  assert.equal(await first, null);
  assert.deepEqual((await second).map((x: Recall) => x.capture_id), ['a']);
});

test('RA13, RA15: reading reminders and the saved destination writes nothing and touches neither the recorder nor the notifier', async () => {
  const { createReminders } = await shell();
  const p = fakePorts();
  const r = createReminders(p);
  await (p.db as unknown as Db).setRecall(recall('a'));
  p.log.clear();
  await r.read();
  await r.savedDestination();
  assert.deepEqual(p.log.effects(), [], 'no write of any kind');
  assert.deepEqual(p.log.calls('recorder.'), []);
  assert.deepEqual(p.log.calls('notifier.'), []);
  assert.ok(!p.log.calls('db.').some((c) => /^db\.(setMeta|setRecall|clearRecall)$/.test(c)));
});

test('RA25: a saved destination is known only when the drawer holds one, not when a walk does', async () => {
  const { createReminders } = await shell();
  const p = fakePorts();
  const r = createReminders(p);
  assert.equal(await r.savedDestination(), false);
  await (p.db as unknown as Db).setMeta('nav', navValue(null, dest));
  assert.equal(await r.savedDestination(), true);
  await (p.db as unknown as Db).setMeta('nav', navValue('walk-1', dest));
  assert.equal(await r.savedDestination(), false, 'a walk\'s own destination is not the drawer\'s');
  await (p.db as unknown as Db).setMeta('nav', '');
  assert.equal(await r.savedDestination(), false);
});

test('reminders audit 1: a failed save of the place says so and writes nothing; a good one writes only the destination', { todo: 'test first' }, async () => {
  const { createReminders } = await shell();
  const p = fakePorts();
  const r = createReminders(p);
  (p.db as unknown as Db).failNext('setMeta');
  assert.equal(await r.keepPlace(dest), false);
  assert.equal(await r.savedDestination(), false, 'nothing was kept');
  p.log.clear();
  assert.equal(await r.keepPlace(dest), true);
  assert.deepEqual(p.log.effects(), ['db.setMeta']);
  assert.equal(await r.savedDestination(), true);
});
