// @layer core
import type { MarkedOptions } from 'marked';

/**
 * fix note-escapes: what the note page writes, every reader reads back as typed. The writer (`@tiptap/markdown`)
 * puts a backslash before each `\`, `` ` ``, `*`, `_`, `[`, `]` and `~` of the words; Markdown reads a web address
 * as a link and keeps those backslashes, so `https://ex.com/a_b` came back as `a\_b`, one more each time the page was
 * written. Every reader takes an address first, as words with its escapes undone (CommonMark's own rule), and stops at
 * a mark or a mention, which the writer never leaves unescaped in words.
 */
const ESCAPE = /\\([!-/:-@[-`{-~])/g;

/** A backslash before ASCII punctuation is that character. */
export const unescapeMarks = (s: string): string => s.replace(ESCAPE, '$1');

/**
 * A table's raw text as the lines it was typed as (fix note-escapes 4, audit 1): the page has no table, so a body
 * kept as one before the fix is read as its lines, each without the trailing spaces of its hard break, and `words`
 * applied to the text between mention tokens (`@[id|words]`), which stay as they are. Every reader reads it this way.
 */
const MENTION_TOKEN = /(@\[[^\]\n]*\])/;
export const tableLines = (raw: string, words: (text: string) => string = (t) => t): string[] =>
  raw
    .replace(/\n+$/, '')
    .split('\n')
    .map((line) => line.replace(/ {2,}$/, '').split(MENTION_TOKEN).map((p, i) => (i % 2 ? p : words(p))).join(''));

const WEB_START = /(?:https?|ftp):\/\/|www\./i;
const WEB = /^(?:(?:https?|ftp):\/\/|www\.)(?:\\[!-/:-@[-`{-~]|@(?!\[)|[^\s<\\*_~[\]`@])+/i;

/** Where the next web address may start, or -1. */
export const webAddressStart = (src: string): number => src.search(WEB_START);

/** A web address at the start of `src`, as a text token of its words (entities are left for the reader to decode). */
export function webAddress(src: string): { type: 'text'; raw: string; text: string } | undefined {
  const m = WEB.exec(src);
  return m ? { type: 'text', raw: m[0], text: unescapeMarks(m[0]) } : undefined;
}

/** The lexer's options for a reader of a page's Markdown: GitHub's, with the address read as words. */
export const noteLexing = (): MarkedOptions => ({
  gfm: true,
  extensions: {
    renderers: {},
    childTokens: {},
    inline: [(src: string) => webAddress(src)],
    startInline: [(src: string) => webAddressStart(src)],
  },
});
