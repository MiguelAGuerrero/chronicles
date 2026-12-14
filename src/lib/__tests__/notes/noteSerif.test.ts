/// <reference types="node" />
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';

// fix note-page-serif (the journal and note pages review's ui 3; the owner, 2026-12-13: "Serif, at the sheet's size"):
// the page's words are the owner's, so they are set as the sheet sets them, in the owner's serif (`OWNER_FONT`) at the
// size and line height of an entry's words on the sheet. The views import React Native and the editor is an Expo DOM
// component, so they are read as text; the notepage journey reads the computed style on the web.

const ROOT = join(__dirname, '../../../..');
const read = (p: string) => readFileSync(join(ROOT, p), 'utf8');
const EDITOR = read('src/components/notePage/JournalEditor.tsx');
const PAGE = read('src/components/notePage/NotePage.tsx');
const ENTRY = read('src/components/journal/Entry.tsx');

/** The page's parts in the app's voice: a mention's chip while writing, its card, a picture's line. */
const APP = '.page .mention:not(.picture), .page .card, .page .pic-context';
/** The body of the CSS rule whose selector is exactly `sel` in the editor's style sheet (one rule a line; `${…}` inside). */
const rule = (sel: string) => new RegExp(`\\n\\s*${sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')} \\{(.*)\\}\\s*\\n`).exec(EDITOR)?.[1] ?? '';

test('fix note-page-serif: the page\'s words are in the owner\'s serif, at the size and line height of an entry\'s words on the sheet', () => {
  const words = /\n  words: \{([^}]*)\}/.exec(ENTRY)?.[1] ?? '';
  assert.match(words, /fontFamily: OWNER_FONT/, `the sheet's words are the owner's serif: ${words}`);
  const size = /fontSize: (\d+)/.exec(words)?.[1];
  const height = /lineHeight: (\d+)/.exec(words)?.[1];
  assert.ok(size && height, `the sheet's words have a size and line height: ${words}`);

  const page = rule('.page');
  assert.match(page, /font-family: \$\{p\.serif\};/, `the page's words take the family the host gives: ${page}`);
  assert.match(page, new RegExp(`font-size: ${size}px;`), `the page's words are the sheet's ${size} px: ${page}`);
  assert.match(page, new RegExp(`line-height: ${height}px;`), `the page's lines are the sheet's ${height} px apart: ${page}`);

  // The family is the host's, the platform's own serif (Georgia on iOS, the system serif on Android, the web's
  // ui-serif): the DOM runs as the web inside a phone's web view, so it cannot choose the phone's family itself.
  assert.match(PAGE, /import \{ OWNER_FONT \} from '\.\.\/journal\/type';/, 'the page takes the sheet\'s own constant');
  assert.match(/export const PALETTE: Palette = \{[^}]*\}/.exec(PAGE)?.[0] ?? '', /serif: OWNER_FONT\b/, 'both the page and the reader are given it');
});

test('fix note-page-serif: what the app says on the page stays in its sans (journal\'s two voices)', () => {
  assert.match(EDITOR, /const root: CSSProperties = \{[^}]*fontFamily: SANS\b/, 'the head (the day and its line) is the app\'s');
  const app = rule(APP);
  assert.match(app, /font-family: \$\{SANS\};/, `a mention's card and a picture's line are the app's: ${app}`);
});

test('fix note-page-serif audit 1: a mention\'s card and a picture\'s line keep their own line height under the serif page', () => {
  // `.page`'s 28 px is a length, inherited as it is: the card's 15 and 13 px lines would sit 28 px apart.
  const app = rule(APP);
  assert.match(app, /line-height: 1\.3;/, `the app's lines set their own height: ${app}`);
});

test('fix note-page-serif audit 2: a mention while writing is in the app\'s sans, as its card in the reader is', () => {
  // The chip is the app's label of a moment (`MentionView`, class `mention`), not the owner's words; a picture is drawn, not set.
  assert.match(EDITOR, /className="mention"/, 'the chip is drawn with class mention');
  assert.match(rule(APP), /font-family: \$\{SANS\};/, `the chip, the card and the picture's line share the sans rule: ${rule(APP)}`);
});

test('fix note-page-serif audit 3: the page\'s headings are the sheet\'s sizes and weight', () => {
  // The ux-reviewer's ux 1: "at the sheet's size" holds for a heading too (Entry.tsx `h1`, `h2`).
  for (const h of ['h1', 'h2']) {
    const sheet = new RegExp(`\\n  ${h}: \\{([^}]*)\\}`).exec(ENTRY)?.[1] ?? '';
    const size = /fontSize: (\d+)/.exec(sheet)?.[1];
    const height = /lineHeight: (\d+)/.exec(sheet)?.[1];
    const weight = /fontWeight: '(\d+)'/.exec(sheet)?.[1];
    assert.ok(size && height && weight, `the sheet's ${h} has a size, line height and weight: ${sheet}`);
    const page = rule(`.page ${h}`);
    assert.match(page, new RegExp(`font-size: ${size}px;`), `the page's ${h} is ${size} px: ${page}`);
    assert.match(page, new RegExp(`line-height: ${height}px;`), `the page's ${h} lines are ${height} px: ${page}`);
    assert.match(page, new RegExp(`font-weight: ${weight};`), `the page's ${h} weighs ${weight}: ${page}`);
  }
});
