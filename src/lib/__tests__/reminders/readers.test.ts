import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { test } from 'node:test';
import { RECALL_RULES, afterFire, dueRecalls } from '../../discovery/recall';

// Who may read the reminders list, and what it may not do (specs/reminders-anywhere, RA16-RA20; as the reactions'
// readers.test.ts does for RX30). A file that mentions the list must be on the list below: a new reader edits it, and
// that edit is the gate (`/vision`). Test first.

const SRC = join(__dirname, '..', '..', '..');
const ALLOWED = new Set([
  'lib/reminders/lens.ts', 'lib/reminders/lines.ts', 'lib/reminders/shell.ts', 'lib/reminders/index.ts',
  'components/reminders/RemindersScreen.tsx',
  'components/chronicle/MemoriesScreen.tsx', 'components/chronicle/MemoriesMenu.tsx',
]);
const WORDS = /\b(reminderMoments|createReminders|RemindersScreen|REMINDER_LINES|canGoLater)\b|lib\/reminders|components\/reminders|\.\/reminders\//;
const files = (dir: string): string[] =>
  existsSync(dir)
    ? readdirSync(dir).flatMap((n) => {
        const p = join(dir, n);
        if (statSync(p).isDirectory()) return n === '__tests__' ? [] : files(p);
        return /\.(ts|tsx)$/.test(n) ? [p] : [];
      })
    : [];
const rel = (f: string) => relative(SRC, f).split('\\').join('/');
const read = (f: string) => readFileSync(join(SRC, f), 'utf8');

test('RA17: only the listed files mention the reminders list', { todo: 'test first' }, () => {
  const mentions = files(SRC).filter((f) => WORDS.test(readFileSync(f, 'utf8'))).map(rel);
  assert.deepEqual(mentions.filter((f) => !ALLOWED.has(f)), [], 'a new reader of the reminders list goes through the vision gate and then onto this list');
  assert.ok(mentions.includes('lib/reminders/lens.ts'), 'the lens exists and is the code that gathers moments by reminder');
});

test('RA17: nothing of the slip, resurfacing, Lately, threads, the journal, the replay, a day or the map reads the reminders list', { todo: 'test first' }, () => {
  assert.ok(existsSync(join(SRC, 'lib/reminders/lens.ts')));
  const bad = files(join(SRC, 'lib')).map(rel)
    .filter((f) => /^lib\/(resurface|journal|threads|replay|ceremony|days|momentPins|memories|explore|nav|walk|reactions)\//.test(f) || /^lib\/(summary|days|momentPins|memories|pins)\.ts$/.test(f))
    .filter((f) => WORDS.test(read(f)));
  assert.deepEqual(bad, []);
  const maps = ['components/map/WalkMap.web.tsx', 'components/map/WalkMap.native.tsx', 'components/journal/JournalPage.tsx', 'components/journal/Slip.tsx', 'components/journal/Entry.tsx'];
  assert.deepEqual(maps.filter((f) => WORDS.test(read(f))), []);
});

test('RA16: the reminders\' own rules are as they were, and the list cannot write them', { todo: 'test first' }, () => {
  assert.equal(RECALL_RULES.reachM, 75);
  assert.equal(RECALL_RULES.looseRestMs, 2 * 3_600_000);
  assert.equal(typeof dueRecalls, 'function');
  assert.equal(typeof afterFire, 'function');
  const lens = read('lib/reminders/lens.ts');
  assert.ok(!/\b(saveRecall|stopRecall|setRecall|clearRecall|afterFire|notifier|schedule)\b/.test(lens), 'the lens only reads');
  const shell = read('lib/reminders/shell.ts');
  assert.ok(!/\b(setRecall|clearRecall|setMeta|notifier|recorder)\b/.test(shell), 'the shell only reads');
});

test('RA19: nothing in the reminders code leaves the device', { todo: 'test first' }, () => {
  const mine = [...files(join(SRC, 'lib/reminders')), ...files(join(SRC, 'components/reminders'))];
  assert.ok(mine.length >= 4, 'the reminders code exists');
  for (const f of mine) assert.ok(!/\bfetch\(|https?:\/\/|XMLHttpRequest|WebSocket|navigator\.sendBeacon/.test(readFileSync(f, 'utf8')), rel(f));
});

test('RA18, RA20, RA23: the screen sets no list role, no count in a label, and has no done, snooze, sort or filter', { todo: 'test first' }, () => {
  const src = read('components/reminders/RemindersScreen.tsx');
  assert.ok(!/accessibilityRole=["{']list|role=["{']list|aria-setsize|aria-posinset/.test(src), 'no list role');
  assert.ok(!/accessibilityLabel=\{[^}]*(length|\.size|count)/i.test(src), 'no label built from a number of items');
  assert.ok(!/\b(Switch|Checkbox|Snooze|snooze|onSort|onFilter|Mark as|Clear all|Done)\b/.test(src), 'no triage controls');
  const menu = read('components/chronicle/MemoriesMenu.tsx');
  assert.ok(/menu-reminders/.test(menu) && !/menu-reminders[^]{0,400}(badge|dot|count)/i.test(menu), 'the contents row carries no badge');
});
