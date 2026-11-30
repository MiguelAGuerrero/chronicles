// Pins (specs/pins, PN5, PN13, PN22, PN23, PN24): what may and may not import the pin modules, read from the source.
// Guards that hold from the start are plain tests; the two that read a host for the pin hook or a drawn mark wait for the mark.
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { test } from 'node:test';

const ROOT = join(__dirname, '..', '..', '..', '..');
// The two that read a host for a pin hook or a drawn mark wait for the pin's mark (specs/pins/mark.png): the owner approves its look first.
const WAITS = { todo: 'waits for the pin\'s mark (the owner approves specs/pins/mark.png first)' };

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

test('PN13 only Explore\'s, the ready and the walk map pass ownPins', WAITS, () => {
  const passing = files('src').filter((f) => /\bownPins\s*=/.test(readFileSync(f, 'utf8'))).map((f) => relative(ROOT, f)).sort();
  assert.deepEqual(passing, ['src/app/(tabs)/explore.tsx', 'src/app/walk.tsx', 'src/components/walk/useReady.tsx']);
});

test('PN23 nothing in myPins imports location, notify or the recorder', () => {
  const mine = files('src/lib/myPins');
  assert.ok(mine.length >= 3, 'the module exists, so there is something to scan');
  const bad = importing(['src/lib/myPins'], /from\s+['"][^'"]*(expo-location|\/notify|\/recorder|\/location)[^'"]*['"]/);
  assert.deepEqual(bad, []);
});

test('PN24 the pin hook is used by the three maps\' hosts and nothing else', WAITS, () => {
  const users = files('src').filter((f) => /useMyPins/.test(readFileSync(f, 'utf8')) && !/lib\/myPins\//.test(f.replace(/\\/g, '/'))).map((f) => relative(ROOT, f)).sort();
  assert.deepEqual(users, ['src/app/(tabs)/explore.tsx', 'src/app/walk.tsx', 'src/components/walk/useReady.tsx']);
});
