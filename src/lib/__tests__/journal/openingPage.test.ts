/// <reference types="node" />
// The opening page (specs/opening-page, decision 0312): the field's words, and when an empty journal offers its one way out.
// What the screen shows is the `opening` journey's.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import * as lines from '../../journal/lines';
import * as page from '../../journal/page';
import { compose } from '../../resurface/feed';
import { EMPTY_PREFS, hideMoment } from '../../resurface/prefs';
import type { MomentView } from '../../resurface/types';

const SRC = join(__dirname, '..', '..', '..');
type Offers = (o: { status: 'loading' | 'ready' | 'failed'; kept: number; walkKnown: boolean; walkOpen: boolean }) => boolean;
const offers = (o: Partial<Parameters<Offers>[0]>) =>
  (page as unknown as { offersWayOut: Offers }).offersWayOut({ status: 'ready', kept: 0, walkKnown: true, walkOpen: false, ...o });
const words = lines as unknown as { WAY_OUT: string; LINE_PLACEHOLDER: string };

/** The app's own source, tests aside. */
const sources = (readdirSync(SRC, { recursive: true }) as string[])
  .filter((f) => /\.tsx?$/.test(f) && !f.includes('__tests__'))
  .map((f) => ({ f: f.replace(/\\/g, '/'), text: readFileSync(join(SRC, f), 'utf8') }));

test('FJ1: the field asks "What did you notice?", and no screen keeps the old words', { todo: 'test first' }, () => {
  assert.equal(words.LINE_PLACEHOLDER, 'What did you notice?');
  assert.deepEqual(sources.filter((s) => /on your mind/i.test(s.text)).map((s) => s.f), []);
});

test('FJ4: the way out is offered with nothing kept and no walk open, and not with one moment kept', { todo: 'test first' }, () => {
  assert.equal(words.WAY_OUT, 'See what’s around you');
  assert.equal(offers({}), true);
  assert.equal(offers({ kept: 1 }), false);
});

test('FJ8: it waits for the read, and a failed read offers nothing', { todo: 'test first' }, () => {
  assert.equal(offers({ status: 'loading' }), false);
  assert.equal(offers({ status: 'failed' }), false);
});

test('FJ9: not with a walk open, nor before it is known whether one is', { todo: 'test first' }, () => {
  assert.equal(offers({ walkOpen: true }), false);
  assert.equal(offers({ walkKnown: false }), false);
});

test('FJ10: a moment the owner hid is still kept', { todo: 'test first' }, () => {
  const m = { id: 'a', walkId: null, t: 1, words: 'A note.', hasMedia: false, capture: { id: 'a', pieces: [] } } as unknown as MomentView;
  const feed = compose([m], hideMoment(EMPTY_PREFS, 'a'), new Set(), 2, '0');
  assert.equal(offers({ kept: page.journalMoments(feed.moments, [], new Set()).length }), false);
});

test('FJ14: its words are written once and drawn by one view, so no notification or other screen says them', { todo: 'test first' }, () => {
  assert.deepEqual(sources.filter((s) => s.text.includes('See what’s around you')).map((s) => s.f), ['lib/journal/lines.ts']);
  assert.deepEqual(sources.filter((s) => /\bWAY_OUT\b/.test(s.text)).map((s) => s.f).sort(), ['components/journal/WayOut.tsx', 'lib/journal/lines.ts']);
});
