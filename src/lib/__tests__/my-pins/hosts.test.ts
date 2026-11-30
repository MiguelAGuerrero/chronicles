// Pins (specs/pins, PN25, PN14; pins audit 1, 8): what each host and map hands the pin code, read from the source, so an emptied or
// renamed input fails here and not only in a journey.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';

const ROOT = join(__dirname, '..', '..', '..', '..');
const src = (p: string) => readFileSync(join(ROOT, p), 'utf8');

test('pins audit 1 Explore keeps a press clear of the "?" marks and the dots it draws', { todo: 'test first' }, () => {
  const s = src('src/app/(tabs)/explore.tsx');
  assert.match(s, /markHeads\(areaMarks, waitingDots\)/, 'the heads are the drawn marks and the drawn dots');
  assert.match(s, /waitingDots=\{waitingDots\}/, 'the dots it blocks are the ones it passes to the map');
});

test('pins audit 1 the walk keeps a press clear of the "?" marks it draws, and draws no dots that would need the same', { todo: 'test first' }, () => {
  const s = src('src/app/walk.tsx');
  assert.match(s, /markHeads\(explore\.pins, \[\]\)/, 'the heads are the "?" marks it draws (discoveries={explore.pins})');
  assert.match(s, /discoveries=\{explore\.pins\}/);
  assert.ok(!/waitingDots\s*=/.test(s), 'the walk passes no waitingDots: if it ever does, they join markHeads in the same change');
});

test('pins audit 8 both maps tell the own pins which "?" marks stand near them, so a mark is shifted off a "?" as off a moment\'s pin', { todo: 'test first' }, () => {
  for (const f of ['src/components/map/WalkMap.web.tsx', 'src/components/map/WalkMap.native.tsx']) {
    assert.match(src(f), /useOwnPinMarks\([^)]*props\.discoveries/, `${f} passes its "?" marks`);
  }
});
