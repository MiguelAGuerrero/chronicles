/// <reference types="node" />
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import * as lines from '../../journal/lines';

// A moment's place is one tap from the map (WM1-WM8, decision 0290, built as G30's fallback): a placed entry's dateline ends
// " · Show on the map", the opened moment's More and an own thread's "…" offer Show on the map. Written before the code: each
// shows `not ok` (a todo) until its wiring is in. The words are one constant, so the entry's line, the viewer's item, the
// thread row and the button's spoken name cannot drift. The views import React Native, so they are read as text; the
// `placemap` journey pictures them.

type Words = { SHOW_ON_MAP?: string; mapWords?: (placed: boolean) => string | null };
const w = lines as unknown as Words;
const src = (...p: string[]) => readFileSync(join(__dirname, '..', '..', '..', ...p), 'utf8');

test('WM1: mapWords says " · Show on the map" for a placed entry and nothing for an unplaced one, and no count (WM7)', { todo: 'test first' }, () => {
  assert.equal(w.SHOW_ON_MAP, 'Show on the map');
  assert.equal(w.mapWords?.(true), ' · Show on the map');
  assert.equal(w.mapWords?.(false), null);
  assert.doesNotMatch(String(w.mapWords?.(true)), /\d/, 'the words carry no digit and no count');
});

test('WM1: mapWords: the words are the item\'s label, the thread row\'s and the spoken name\'s tail (one constant)', { todo: 'test first' }, () => {
  const entry = src('components', 'journal', 'Entry.tsx');
  const viewer = src('components', 'CaptureView.tsx');
  const menu = src('components', 'threads', 'ThreadMomentMenu.tsx');
  for (const [name, text] of [['Entry', entry], ['CaptureView', viewer], ['ThreadMomentMenu', menu]] as const) {
    assert.match(text, /\bSHOW_ON_MAP\b/, `${name} says the words from the one constant`);
    assert.doesNotMatch(text, /Show on the map<\/Text>/, `${name} does not spell the words again`);
  }
  assert.match(entry, /mapWords\(/, 'the entry draws its words from mapWords');
  assert.match(entry, /testID="entry-map-words"/, 'the words are their own run, beside the dateline');
  assert.match(entry, /testID="entry-dateline"/, 'the dateline keeps its own run');
});

// WM6 guards a future host: the prop is passed from exactly these files, and the walk screen, the replay, the ready
// screen, the Reminders list and Chronicle's Map's viewers never pass it (a source test, like threadMore.test.ts).
test('WM6: only Memories\' main and lens viewers, the Media gallery and a day pass onShowOnMap', { todo: 'test first' }, () => {
  const passes = (text: string) => [...text.matchAll(/\bonShowOnMap=/g)].length;
  const memories = src('components', 'chronicle', 'MemoriesScreen.tsx');
  // The main viewer and the lens viewer: two; the Reminders list's and the recalled viewer pass none.
  assert.equal(passes(memories), 2, 'Memories passes it to its main and lens viewers only');
  assert.ok(passes(src('components', 'gallery', 'MediaScreen.tsx')) === 1, 'the Media gallery passes it');
  assert.ok(passes(src('app', 'day', '[key].tsx')) === 1, 'a day passes it');
  for (const p of [['app', 'walk.tsx'], ['app', 'replay', '[id].tsx'], ['app', '(tabs)', 'index.tsx'], ['components', 'walk', 'useReady.tsx']]) {
    assert.equal(passes(src(...p)), 0, `${p.join('/')} does not`);
  }
  assert.match(src('components', 'CaptureView.tsx'), /onShowOnMap\?: \(/, 'the viewer takes it as an optional prop, so a host that passes none gets no item');
});

// The ring on the arrival and the Map slot in the row are the owner's recommended calls, not built (the fallback has
// neither): each is filed in the inbox as an entry of its own, with its measurement and its `Open:` lines.
test('WM6: the ring and the row are filed as entries of their own', { todo: 'test first' }, () => {
  const status = readFileSync(join(__dirname, '..', '..', '..', '..', 'docs', 'STATUS.md'), 'utf8');
  const entries = status.split('\n').filter((l) => /^- \*\*G\d+ \[/.test(l));
  assert.ok(entries.some((l) => /ring|picks out its pin/i.test(l) && /moment/i.test(l) && !/^- \*\*G30\b/.test(l)), 'an entry names the arrival\'s ring');
  assert.ok(entries.some((l) => /Map slot|sixth slot|Map action in the (entry's )?row/i.test(l) && !/^- \*\*G30\b/.test(l)), 'an entry names the Map slot in the row');
});
