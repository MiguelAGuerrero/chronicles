// @tree-wide: every string literal, template part and JSX text under src/, and app.json's strings
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { test } from 'node:test';
import * as ts from 'typescript';

// fix us-spelling (decision 0307): every word the app shows or speaks is in American spelling. The project's documents,
// comments, ids, keys, setting ids, columns and tag values are out of scope: only strings that read as words (a space in
// them, or a capital first) are held to it, and a stored id spelled the British way stays as it is.

const SRC = join(__dirname, '..', '..', '..');
const ROOT = join(SRC, '..');

/** The British forms, each with its American one (for the message). Whole words, any case. */
const BRITISH: readonly [RegExp, string][] = [
  [/\b\w*(colour|neighbour|favour|behaviour|honour|flavour|harbour|labour|rumour|odour|vapour|armour|parlour)\w*/i, '-or'],
  [/\b(centre|centres|centred|theatre|theatres|metre|metres|kilometre|kilometres|litre|litres|fibre|calibre|sombre)\b/i, '-er'],
  [/\b\w+(isation|isations)\b/i, '-ization'],
  [/\b(organis|recognis|realis|apologis|categoris|capitalis|personalis|visualis|minimis|maximis|prioritis|summaris|customis|optimis|normalis|finalis|authoris|criticis|memoris|synchronis|utilis|specialis|emphasis(?=e|ed|es|ing))\w*/i, '-ize'],
  [/\b(analyse|analysed|analyses|analysing|paralyse|paralysed)\b/i, '-yze'],
  [/\b(travell|cancell|labell|modell|signall|fuell|levell|marvell|totall|diall)\w*/i, 'single l'],
  [/\b(catalogue|catalogues|dialogue|dialogues|programme|programmes)\b/i, '-og / -am'],
  [/\b(grey|greys|greyed|greyish)\b/i, 'gray'],
  [/\bsecond-hand\b/i, 'secondhand'],
  [/\b(jewellery|defence|licence|offence|practise|practised|judgement|ageing|aluminium|cheque|tyre|tyres|kerb|kerbs|manoeuvre|pyjamas|plough|draught|sceptic|mould|whilst|amongst|motorway|motorways|high street)\b/i, 'US word'],
];

/** Kept, by file and text: never shown or spoken (the list at the run's pause). */
const KEPT: readonly { file: string; has: string }[] = [
  { file: 'lib/backup/core.ts', has: 'recognise every memo' }, // a code note on the backup table; nothing reads `why`
  { file: 'lib/backup/core.ts', has: 'areas analysed' }, // the same
  { file: 'lib/landing/offPage.ts', has: 'Read cancelled' }, // an internal error: a cancelled read ends silently
];

const reads = (s: string) => /\s/.test(s.trim()) || /^[A-Z]/.test(s.trim());
const sql = (s: string) => /\b(CREATE|INSERT|SELECT|UPDATE|DELETE|PRAGMA)\b/.test(s);

function files(dir: string, out: string[] = []): string[] {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) {
      if (e.name !== '__tests__' && e.name !== 'node_modules') files(p, out);
    } else if (/\.(tsx?|jsx?)$/.test(e.name) && !/\.test\./.test(e.name)) out.push(p);
  }
  return out;
}

function shownStrings(file: string): { line: number; text: string }[] {
  const src = readFileSync(file, 'utf8');
  const sf = ts.createSourceFile(file, src, ts.ScriptTarget.Latest, true, file.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const out: { line: number; text: string }[] = [];
  const visit = (n: ts.Node) => {
    let text: string | null = null;
    if (ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n) || ts.isTemplateHead(n) || ts.isTemplateMiddle(n) || ts.isTemplateTail(n)) text = n.text;
    else if (ts.isJsxText(n)) text = n.text.trim();
    if (text && reads(text) && !sql(text) && !ts.isImportDeclaration(n.parent) && !ts.isExportDeclaration(n.parent)) {
      out.push({ line: sf.getLineAndCharacterOfPosition(n.getStart()).line + 1, text });
    }
    ts.forEachChild(n, visit);
  };
  visit(sf);
  return out;
}

const british = (text: string) => BRITISH.filter(([rx]) => rx.test(text)).map(([rx, us]) => `${text.match(rx)![0]} (${us})`);

function jsonStrings(v: unknown, out: string[] = []): string[] {
  if (typeof v === 'string') out.push(v);
  else if (Array.isArray(v)) v.forEach((x) => jsonStrings(x, out));
  else if (v && typeof v === 'object') Object.values(v).forEach((x) => jsonStrings(x, out));
  return out;
}

test('fix us-spelling: no on-screen string holds a British spelling', () => {
  const found: string[] = [];
  for (const f of files(SRC)) {
    const rel = relative(SRC, f).split('\\').join('/');
    for (const { line, text } of shownStrings(f)) {
      if (KEPT.some((k) => k.file === rel && text.includes(k.has))) continue;
      const hit = british(text);
      if (hit.length) found.push(`${rel}:${line} ${hit.join(', ')}: ${text.slice(0, 80)}`);
    }
  }
  for (const s of jsonStrings(JSON.parse(readFileSync(join(ROOT, 'app.json'), 'utf8')))) {
    if (reads(s) && british(s).length) found.push(`app.json ${british(s).join(', ')}: ${s.slice(0, 80)}`);
  }
  assert.deepEqual(found, [], `American spelling on screen (decision 0307):\n${found.join('\n')}`);
});

test('fix us-spelling: the scan reads a British word in a shown string, and leaves an id alone', () => {
  assert.ok(british('On foot · around its centre').length);
  assert.ok(british('A small grey sign').length);
  assert.ok(british('Onto the motorway').length);
  assert.ok(!reads('garden_centre') && !reads('jewellery') && !reads('theatres'));
  assert.deepEqual(british('Town center. Theaters, gray, kilometers and secondhand.'), []);
});
