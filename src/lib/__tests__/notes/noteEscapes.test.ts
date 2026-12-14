/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { JSONContent } from '@tiptap/core';
import { noteBlocks } from '../../journal/blocks';
import { stripMarks } from '../../notePage/plain';
import { toBody, toDoc } from '../../notePage/schema';

// fix note-escapes (the journal and note pages review's 2 and 9): what the page writes, every reader reads back as
// it was typed, and writing it again changes nothing.

/** The text a document shows, line by line: what a person reads, whatever the marks. */
const shown = (doc: JSONContent): string => {
  const out: string[] = [];
  const walk = (n: JSONContent, line: string[]): void => {
    if (n.type === 'text') line.push(n.text ?? '');
    else if (n.type === 'mention') line.push(`@${String(n.attrs?.label ?? n.attrs?.id)}`);
    else if (n.type === 'hardBreak') { out.push(line.join('')); line.length = 0; }
    else if (n.type === 'paragraph' || n.type === 'heading') { const l: string[] = []; for (const c of n.content ?? []) walk(c, l); out.push(l.join('')); }
    else for (const c of n.content ?? []) walk(c, line);
  };
  walk(doc, []);
  return out.join('\n');
};

/** A page of one paragraph, its lines broken with Shift+Enter. */
const page = (...lines: string[]): JSONContent => ({
  type: 'doc',
  content: [{ type: 'paragraph', content: lines.flatMap((text, i) => [...(i ? [{ type: 'hardBreak' }] : []), ...(text ? [{ type: 'text', text }] : [])]) }],
});

/** Written, read, written again and read again: what shows each time, and the two bodies. */
const twice = (doc: JSONContent) => {
  const first = toBody(doc);
  const back = toDoc(first, 'md');
  const second = toBody(back);
  return { first, second, shown: shown(back), again: shown(toDoc(second, 'md')) };
};

const ADDRESSES = [
  'https://ex.com/a_b_c',
  'see www.ex.com/x_y_z.',
  'https://ex.com/a_',
  'HTTPS://ex.com/*a*b',
  '(https://ex.com/a_b)',
  'https://ex.com/a\\b_c',
  'ftp://x.y/_a_ and __b__',
  'https://x.y/?a=1&b=<2>&amp;_c',
  'https://x.y/~a~_b_ then *this*',
  'a_b@x.com and x@y_z.com',
  'https://x.y/a_b@[not|a mention]',
];

test('fix note-escapes 1: a web address keeps its _, * and \\ as typed, however often the page is written and read', () => {
  for (const text of ADDRESSES) {
    const r = twice(page(text));
    assert.equal(r.shown, text, `${text} -> ${r.first}`);
    assert.equal(r.again, text, text);
    assert.equal(r.second, r.first, text);
    // The words elsewhere (the replay, rows, search) and the journal's sheet read the same body the same way.
    assert.equal(stripMarks(r.first), text, `stripMarks ${r.first}`);
    assert.deepEqual(noteBlocks(r.first).map((b) => b.text), [text], `noteBlocks ${r.first}`);
  }
  // Beside a mark and a mention, the address is still words and the mark and the mention are still theirs.
  const marked: JSONContent = {
    type: 'doc',
    content: [{ type: 'paragraph', content: [
      { type: 'text', text: 'see https://ex.com/a_b', marks: [{ type: 'italic' }] },
      { type: 'text', text: ' and https://ex.com/c_d ' },
      { type: 'mention', attrs: { id: 'm1', label: 'the fig' } },
    ] }],
  };
  const body = toBody(marked);
  assert.equal(toBody(toDoc(body, 'md')), body);
  assert.deepEqual(toDoc(body, 'md'), toDoc(toBody(toDoc(body, 'md')), 'md'));
  const para = toDoc(body, 'md').content?.[0].content ?? [];
  assert.deepEqual(para[0], { type: 'text', text: 'see https://ex.com/a_b', marks: [{ type: 'italic' }] });
  assert.equal(para.at(-1)?.type, 'mention');
  assert.equal(shown(toDoc(body, 'md')), 'see https://ex.com/a_b and https://ex.com/c_d @the fig');
});

test('fix note-escapes 2: an address kept before the fix, with its backslashes, reads as it was typed', () => {
  const kept = 'went to https://ex.com/a\\_b\\_c twice';
  assert.equal(shown(toDoc(kept, 'md')), 'went to https://ex.com/a_b_c twice');
  assert.equal(stripMarks(kept), 'went to https://ex.com/a_b_c twice');
  assert.deepEqual(noteBlocks(kept).map((b) => b.text), ['went to https://ex.com/a_b_c twice']);
});

const LINES: string[][] = [
  ['| a | b |', '| --- | --- |'],
  ['a | b', '--- | ---'],
  ['a|b', '-|-'],
  ['a', '| --- |'],
  ['a', ':-:'],
  ['a', '|-'],
  ['x', '| a |', '| - |', 'y'],
  ['a', '==='],
  ['a', '='],
  ['a', '-'],
  ['a', '--'],
  ['a', '---'],
];

test('fix note-escapes 3: a line broken with Shift+Enter that looks like a table row or an underline stays the line it was', () => {
  for (const lines of LINES) {
    const r = twice(page(...lines));
    assert.equal(r.shown, lines.join('\n'), `${JSON.stringify(lines)} -> ${JSON.stringify(r.first)}`);
    assert.equal(r.second, r.first, JSON.stringify(lines));
    const doc = JSON.stringify(toDoc(r.first, 'md'));
    assert.ok(!doc.includes('"heading"'), `no heading from ${JSON.stringify(r.first)}`);
    assert.equal(stripMarks(r.first), lines.join('\n'), `stripMarks ${JSON.stringify(r.first)}`);
  }
});

test('fix note-escapes 4: a page kept before the fix as a table reopens with its lines, never empty', () => {
  const kept = '| a\\_b | c |  \n| --- | --- |  \n| &lt;c&gt; | @[m1|the fig] |';
  assert.equal(JSON.stringify(toDoc(kept, 'md')).includes('the fig'), true, 'the lines are there, not an empty page');
  const doc = toDoc(kept, 'md');
  assert.equal(shown(doc), '| a_b | c |\n| --- | --- |\n| <c> | @the fig |');
  // Written again, it is kept as the lines it showed, which no longer read as a table.
  const again = toBody(doc);
  assert.equal(shown(toDoc(again, 'md')), shown(doc));
  assert.equal(toBody(toDoc(again, 'md')), again);
});

test('fix note-escapes audit 1: a body kept as a table reads the same words in stripMarks, noteBlocks and toDoc', () => {
  // Mentions as their tokens, as stripMarks and noteBlocks keep them.
  const asTokens = (doc: JSONContent): string => shown(JSON.parse(JSON.stringify(doc).replace(
    /\{"type":"mention","attrs":\{"id":"([^"]*)","label":"([^"]*)"\}\}/g, '{"type":"text","text":"@[$1|$2]"}')));
  for (const kept of [
    'a | b  \n--- | ---  \nhttps://x.y/a\\_b | c',
    '| a\\_b | c |  \n| --- | --- |  \n| &lt;c&gt; | @[m1|the fig] |',
    '- x\n\n  a | b  \n  --- | ---  \n  1\\*2 | 3',
  ]) {
    const words = asTokens(toDoc(kept, 'md'));
    assert.ok(!/\\|&lt;| {2}$/m.test(words), `toDoc ${words}`);
    assert.equal(stripMarks(kept), words.split('\n').map((l) => l.trim()).filter(Boolean).join('\n'), `stripMarks ${kept}`);
    assert.equal(noteBlocks(kept).map((b) => b.text).join('\n'), words.split('\n').filter(Boolean).join('\n'), `noteBlocks ${kept}`);
  }
});
