// Pins (specs/pins, PN6): migration 32 creates the pin table and the web store's version 24 creates its object store.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { MIGRATIONS } from '../../db/migrations';

const WEB = readFileSync(join(__dirname, '..', '..', 'db', 'index.web.ts'), 'utf8');

test('PN6 migration 32 is appended and creates the pin table with its five columns', { todo: 'test first' }, () => {
  assert.equal(MIGRATIONS.length, 32, 'the 32nd entry, after the 31 that stand');
  assert.match(MIGRATIONS[31], /CREATE TABLE pin\s*\(/);
  for (const col of ['id TEXT PRIMARY KEY', 'lat REAL NOT NULL', 'lon REAL NOT NULL', 'set_at INTEGER NOT NULL', 'name TEXT']) assert.ok(MIGRATIONS[31].includes(col), col);
});

test('PN6 the web store is at version 24 with a version-guarded step that creates the pin store', { todo: 'test first' }, () => {
  assert.match(WEB, /const VERSION = 24;/);
  assert.match(WEB, /oldVersion < 24 && upTo >= 24/, 'guarded by the version, never an unconditional createObjectStore');
  assert.match(WEB, /createObjectStore\('pin', \{ keyPath: 'id' \}\)/);
});
