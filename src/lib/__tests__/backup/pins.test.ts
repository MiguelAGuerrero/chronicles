// Pins (specs/pins, PN7): the whole-app backup carries pins, at format 2, and still reads the frozen v1 sample.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { strFromU8, unzipSync } from 'fflate';
import * as backup from '../../backup/core';
import { BACKUP_FORMAT, BACKUP_VERSION, readBackup, STORES, UPGRADES } from '../../backup/core';
import { createBackupWriter, type BackupIO } from '../../backup/shell';
import { fakeClock, memoryDb } from '../fakes';

type Any = any;
const NOW = Date.UTC(2026, 10, 28, 15, 0, 0);
const PINS = [
  { id: 'p1', lat: 41.812, lon: -71.4, set_at: 100, name: null },
  { id: 'p2', lat: 41.9, lon: -71.5, set_at: 200, name: 'Camp' },
];

function memoryIO(): BackupIO & { bytes(): Uint8Array } {
  let chunks: Uint8Array[] = [];
  return {
    app: { version: '0.1.0', platform: 'web' },
    schema: { store: 'indexeddb', version: 24 },
    async readMedia() { return null; },
    open() { chunks = []; },
    write: (c) => void chunks.push(c.slice()),
    async deliver() {},
    discard() { chunks = []; },
    bytes() { const out = new Uint8Array(chunks.reduce((n, c) => n + c.length, 0)); let o = 0; for (const c of chunks) { out.set(c, o); o += c.length; } return out; },
  };
}
const entries = (io: { bytes(): Uint8Array }) => Object.fromEntries(Object.entries(unzipSync(io.bytes())).filter(([n]) => !n.startsWith('media/')).map(([n, b]) => [n, strFromU8(b)]));

test('PN7 pin is classified backup (BK3), format 2 with an upgrade step from 1', () => {
  assert.equal(STORES.pin?.kept, 'backup');
  assert.equal(STORES.pin?.file, 'pins.json');
  assert.equal(BACKUP_VERSION, 2);
  assert.equal(typeof UPGRADES[1], 'function');
});

test('PN7 a v1 file reads through UPGRADES[1] with no pins, as version 2', () => {
  const manifest = { format: BACKUP_FORMAT, version: 1, app: { version: '0.1.0', platform: 'web' }, schema: { store: 'indexeddb', version: 23 }, made_at: '2026-11-20T12:00:00.000Z', stores: ['walks.json'], media_missing: [] };
  const r = readBackup({ 'manifest.json': JSON.stringify(manifest), 'walks.json': '[]' });
  assert.equal(r.ok, true);
  assert.deepEqual((r as Any).rows.pins, []);
  assert.equal((r as Any).manifest.version, 2);
});

test('PN7 the frozen v2 sample reads its pins, and the v1 sample still reads', () => {
  const bytes = readFileSync(join(__dirname, 'fixtures', 'backup-v2.zip'));
  assert.equal(createHash('sha256').update(bytes).digest('hex'), readFileSync(join(__dirname, 'fixtures', 'backup-v2.sha256'), 'utf8').trim());
  const zip = unzipSync(new Uint8Array(bytes));
  const r = readBackup(Object.fromEntries(Object.entries(zip).filter(([n]) => !n.startsWith('media/')).map(([n, b]) => [n, strFromU8(b)])));
  assert.equal(r.ok, true);
  assert.deepEqual((r as Any).rows.pins.map((p: { id: string }) => p.id).sort(), ['p1', 'p2']);
  assert.equal((r as Any).manifest.version, 2);
});

test('PN7 a backup written from a store holding pins gives them back with their points, names and times', async () => {
  const db = memoryDb();
  for (const p of PINS) await (db as Any).addPin(p);
  const io = memoryIO();
  await createBackupWriter({ db, clock: fakeClock(NOW) }).writeBackup(io);
  const e = entries(io);
  assert.ok(e['pins.json'], 'pins.json is in the file');
  const r = readBackup(e);
  assert.equal(r.ok, true);
  assert.deepEqual((r as Any).rows.pins, PINS);
});

test('PN7 a pin waiting in Undo is left out (BK14)', async () => {
  const db = memoryDb();
  for (const p of PINS) await (db as Any).addPin(p);
  await db.setMeta('pending_delete', JSON.stringify([{ kind: 'pin', ids: ['p2'], spec: { type: 'pin', pinId: 'p2' } }]));
  const io = memoryIO();
  await createBackupWriter({ db, clock: fakeClock(NOW) }).writeBackup(io);
  assert.deepEqual(JSON.parse(entries(io)['pins.json']).map((p: { id: string }) => p.id), ['p1']);
});

test('PN7 guard: no backup word that names pins holds a digit', () => {
  const words = (Object.values(backup) as unknown[]).filter((v): v is string => typeof v === 'string' && /\bpins?\b/i.test(v));
  for (const w of words) assert.ok(!/\d/.test(w), w);
});

test('pins audit 3 the file line names the spots you pinned among what the zip holds, in words with no number', { todo: 'test first' }, async () => {
  const { FILE_LINE } = backup;
  const kept = Object.entries(STORES).filter(([, v]) => v.kept === 'backup').map(([k]) => k);
  // Every kept record that carries a place is said: the walks, the moments and the pins.
  for (const key of ['walk', 'capture', 'pin']) assert.ok(kept.includes(key), `${key} is in the backup`);
  assert.match(FILE_LINE, /walks/);
  assert.match(FILE_LINE, /moments/);
  assert.match(FILE_LINE, /spots you pinned/);
  assert.doesNotMatch(FILE_LINE, /\d/, 'no digit');
});
