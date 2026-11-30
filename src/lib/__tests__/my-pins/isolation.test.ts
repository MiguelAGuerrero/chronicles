// Pins (specs/pins, PN5, PN13, PN22, PN23, PN24): what may and may not import the pin modules, read from the source.
// Guards: PN13 and PN24 read the hosts for the pin hook and the drawn marks, now the mark is built.
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { test } from 'node:test';

const ROOT = join(__dirname, '..', '..', '..', '..');

function files(dir: string): string[] {
  const abs = join(ROOT, dir);
  if (!existsSync(abs)) return [];
  const out: string[] = [];
  const walk = (d: string) => {
    for (const name of readdirSync(d)) {
      const p = join(d, name);
      if (statSync(p).isDirectory()) walk(p);
      else if (/\.(ts|tsx)$/.test(name)) out.push(p);
    }
  };
  if (statSync(abs).isDirectory()) walk(abs);
  else out.push(abs);
  return out;
}

/** The files among `targets` (folders or files, repo-relative) whose source imports a pin module. */
function importing(targets: string[], pattern = /from\s+['"][^'"]*(myPins|MyPinView|PinActions)[^'"]*['"]|import\(\s*['"][^'"]*myPins/): string[] {
  const hit: string[] = [];
  for (const t of targets) for (const f of files(t)) if (pattern.test(readFileSync(f, 'utf8'))) hit.push(relative(ROOT, f));
  return hit;
}

const PLACES_AND_ROUTES = ['src/lib/presence', 'src/lib/explore', 'src/lib/outing', 'src/lib/landing', 'src/lib/areas', 'src/lib/atlas', 'src/lib/discovery', 'src/lib/nav'];
const MOMENT_SIDE = ['src/components/chronicle', 'src/app/replay', 'src/app/day', 'src/app/chronicle.tsx', 'src/app/(tabs)/index.tsx', 'src/lib/export'];

test('PN5 guard: no module of presence, explore, outing, landing, areas, atlas, discovery or nav imports a pin module', () => {
  assert.ok(PLACES_AND_ROUTES.flatMap(files).length > 50, 'the scan found the modules it guards');
  assert.deepEqual(importing(PLACES_AND_ROUTES), []);
});

test('PN5 guard: no Chronicle, replay, day, walk export or share file imports a pin module', () => {
  assert.ok(MOMENT_SIDE.flatMap(files).length > 10, 'the scan found the files it guards');
  assert.deepEqual(importing(MOMENT_SIDE), []);
});

test('PN22 guard: OutingPage and src/lib/outing import no pin module', () => {
  assert.ok(files('src/components/outing/OutingPage.tsx').length === 1 && files('src/lib/outing').length > 10);
  assert.deepEqual(importing(['src/components/outing', 'src/lib/outing']), []);
});

test('PN13 only Explore\'s, the ready and the walk map pass ownPins', () => {
  const passing = files('src').filter((f) => !f.includes('__tests__') && /\bownPins\s*=/.test(readFileSync(f, 'utf8'))).map((f) => relative(ROOT, f)).sort();
  assert.deepEqual(passing, ['src/app/(tabs)/explore.tsx', 'src/app/walk.tsx', 'src/components/walk/useReady.tsx']);
});

test('PN23 nothing in myPins imports location, notify or the recorder', () => {
  const mine = files('src/lib/myPins');
  assert.ok(mine.length >= 3, 'the module exists, so there is something to scan');
  const bad = importing(['src/lib/myPins'], /from\s+['"][^'"]*(expo-location|\/notify|\/recorder|\/location)[^'"]*['"]/);
  assert.deepEqual(bad, []);
});

test('PN24 the pin hook is used by the three maps\' hosts and nothing else', () => {
  const users = files('src').filter((f) => !f.includes('__tests__') && /useMyPins/.test(readFileSync(f, 'utf8')) && !/lib\/myPins\//.test(f.replace(/\\/g, '/'))).map((f) => relative(ROOT, f)).sort();
  assert.deepEqual(users, ['src/app/(tabs)/explore.tsx', 'src/app/walk.tsx', 'src/components/walk/useReady.tsx']);
});

// pins audit 2: the folder lists above name what must not import a pin module; this is the whitelist, read over all of src, so a file
// nobody thought of fails too. A shell with `ports.db` can call `listPins` without importing a pin module: the callers are held as well.
const PIN_IMPORT = /from\s+['"][^'"]*(myPins|MyPinView|PinActions|PinThisSpotButton)[^'"]*['"]|import\(\s*['"][^'"]*myPins/;
const LIST_PINS = /\blistPins\b/;
const IMPORTERS = [
  'src/app/(tabs)/explore.tsx', 'src/app/walk.tsx', 'src/components/PinActions.tsx', 'src/components/map/WalkMap.native.tsx',
  'src/components/map/WalkMap.web.tsx', 'src/components/map/types.ts', 'src/components/walk/useReady.tsx', 'src/lib/backup/core.ts',
  'src/lib/db/index.web.ts', 'src/lib/db/sqliteStore.ts', 'src/lib/db/types.ts', 'src/lib/deletion/core.ts',
];
const LIST_PINS_CALLERS = ['src/lib/backup/shell.ts', 'src/lib/db/index.web.ts', 'src/lib/db/sqliteStore.ts', 'src/lib/db/types.ts', 'src/lib/myPins/shell.ts'];

/** The files of `sources` (path to text) that match `pattern`, outside the tests and the pin module itself, sorted. */
function matching(sources: Record<string, string>, pattern: RegExp, outside = ['src/lib/myPins/']): string[] {
  return Object.keys(sources).filter((f) => !f.includes('__tests__') && !outside.some((o) => f.startsWith(o)) && pattern.test(sources[f])).sort();
}
const allSource = (): Record<string, string> => Object.fromEntries(files('src').map((f) => [relative(ROOT, f), readFileSync(f, 'utf8')]));

test('pins audit 2 only the known files import a pin module', () => {
  const all = allSource();
  assert.ok(Object.keys(all).length > 500, 'the scan found the source');
  assert.deepEqual(matching(all, PIN_IMPORT), [...IMPORTERS].sort());
});

test('pins audit 2 only the pin shell, the backup shell and the stores call listPins', () => {
  assert.deepEqual(matching(allSource(), LIST_PINS, []).filter((f) => !f.startsWith('src/lib/db/memory') && !f.includes('fakes')), [...LIST_PINS_CALLERS].sort());
});

test('pins audit 2 the whitelist fails on a file that adds an import or a call (shown on snippets)', () => {
  const base = { 'src/lib/walkPlanner/plan.ts': 'import { x } from "../a";\n', 'src/lib/backup/shell.ts': 'await db.listPins();\n' };
  assert.deepEqual(matching(base, PIN_IMPORT), []);
  assert.deepEqual(matching({ ...base, 'src/lib/walkPlanner/plan.ts': 'import { myPins } from "../myPins";\n' }, PIN_IMPORT), ['src/lib/walkPlanner/plan.ts']);
  assert.deepEqual(matching({ ...base, 'src/lib/threads/x.ts': 'const rows = await ports.db.listPins();\n' }, LIST_PINS, []), ['src/lib/backup/shell.ts', 'src/lib/threads/x.ts']);
});

test('pins audit 2 wayBackNoPin is a typecheck guard: its force is its @ts-expect-error, which npm run typecheck reads', () => {
  const s = readFileSync(join(ROOT, 'src/lib/__tests__/navigation/wayBackNoPin.test.ts'), 'utf8');
  assert.match(s, /@ts-expect-error/, 'the guard is a type error that must stay one');
});
