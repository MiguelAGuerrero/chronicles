// Pins (specs/pins, pins ui 7, PN20): which screen's Undo pill shows. The newest host, except that a screen in front shows first.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { topPillHost } from '../../deletion/pillHost';

test('pins ui 7 with no front host the newest shows, as before', { todo: 'test first' }, () => {
  assert.equal(topPillHost([1, 2, 3], []), 3);
  assert.equal(topPillHost([], []), 0);
});

test('pins ui 7 a front host shows over a host that mounted after it (a tab kept mounted under the walk screen)', { todo: 'test first' }, () => {
  assert.equal(topPillHost([1, 2, 3], [2]), 2);
  assert.equal(topPillHost([1, 2, 3], [1, 2]), 2, 'the newest of the fronts');
});
