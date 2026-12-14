/// <reference types="node" />
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import ts from 'typescript';

// fix note-page-place (the journal and note pages review's 5; the owner, 2026-12-13: "Follow the line's rule"): an
// entry begun from the journal reads no fix on a walk, whether it is the line's (JN12, audit 7) or a page opened from
// the line (JN25); the walk's own fixes or, at Stop, its trace place it. The pencil elsewhere keeps its one read (NP1,
// the steward's S9). One decision in core; the hook and the views are read from the syntax tree, since they import
// React Native.

type Mod = { asksForFix(walk: string | null, fromJournal: boolean): boolean };
const mod = () => import('../../pieceStamp' + '') as unknown as Promise<Mod>;

const ROOT = join(__dirname, '../../../..');
const read = (p: string) => readFileSync(join(ROOT, p), 'utf8');

/** Every call to `name` (a bare name, or a member `x.name`) in a source, its arguments as written. */
const callsOf = (src: string, name: string): string[][] => {
  const out: string[][] = [];
  const visit = (n: ts.Node) => {
    if (ts.isCallExpression(n)) {
      const e = n.expression;
      const called = ts.isIdentifier(e) ? e.text : ts.isPropertyAccessExpression(e) ? e.name.text : '';
      if (called === name) out.push(n.arguments.map((a) => a.getText()));
    }
    ts.forEachChild(n, visit);
  };
  visit(ts.createSourceFile('f.tsx', src, ts.ScriptTarget.ES2022, true, ts.ScriptKind.TSX));
  return out;
};
/** The text of the arrow function bound to `const name` in a source. */
const arrowOf = (src: string, name: string): string => {
  let found = '';
  const visit = (n: ts.Node) => {
    if (ts.isVariableDeclaration(n) && n.name.getText() === name && n.initializer && ts.isArrowFunction(n.initializer)) found = n.initializer.getText();
    ts.forEachChild(n, visit);
  };
  visit(ts.createSourceFile('f.ts', src, ts.ScriptTarget.ES2022, true, ts.ScriptKind.TS));
  return found;
};
/** The attribute names of every `<NewNotePage …>` in a source. */
const pagesIn = (src: string): string[][] => {
  const out: string[][] = [];
  const visit = (n: ts.Node) => {
    if ((ts.isJsxOpeningElement(n) || ts.isJsxSelfClosingElement(n)) && n.tagName.getText() === 'NewNotePage') out.push(n.attributes.properties.filter(ts.isJsxAttribute).map((a) => a.getText()));
    ts.forEachChild(n, visit);
  };
  visit(ts.createSourceFile('f.tsx', src, ts.ScriptTarget.ES2022, true, ts.ScriptKind.TSX));
  return out;
};

test('fix note-page-place: an entry of the journal asks for no fix on a walk; off a walk it does, and the pencil always may', async () => {
  const { asksForFix } = await mod();
  assert.equal(asksForFix('w1', true), false, 'the journal on a walk: the walk places it');
  assert.equal(asksForFix(null, true), true, 'the journal off a walk: one read (0036)');
  assert.equal(asksForFix('w1', false), true, 'the pencil on a walk with a stale fix: its one read (S9)');
  assert.equal(asksForFix(null, false), true, 'the pencil off a walk');
});

test('fix note-page-place: the line and a page opened from it stamp by that one rule; every other page is the pencil\'s', () => {
  const caps = read('src/lib/useCaptures.ts');
  assert.match(arrowOf(caps, 'beginLine'), /stampNow\(asksForFix\(walkId, true, paused\(\)\), into\)/, 'the line asks the rule');
  const note = arrowOf(caps, 'beginNote');
  assert.match(note, /^\(into: string \| null = null, place: string \| null = null, fromJournal = false\)/, `beginNote is told where it was opened from: ${note.slice(0, 120)}`);
  assert.match(note, /stampNow\(asksForFix\(walkId, fromJournal, paused\(\)\), into, place\)/, 'the page asks the same rule');

  assert.deepEqual(callsOf(read('src/components/notePage/NewNotePage.tsx'), 'beginNote'), [['props.into', 'props.place ?? null', '!!props.fromJournal']], 'the page passes on where it was opened from');

  const line = pagesIn(read('src/components/journal/OpenLine.tsx'));
  assert.equal(line.length, 1);
  assert.ok(line[0].includes('fromJournal'), `the line's page is the journal's: ${line[0].join(' ')}`);
  for (const host of ['src/components/MomentBar.tsx', 'src/components/RecordingBar.tsx', 'src/components/threads/ReplyDock.tsx', 'src/components/planner/PlannerCapture.tsx', 'src/app/walk.tsx']) {
    const pages = pagesIn(read(host));
    assert.ok(pages.length > 0, `${host} still opens a page`);
    for (const attrs of pages) assert.ok(!attrs.some((a) => a.startsWith('fromJournal')), `${host}'s page is the pencil's`);
  }
});

/** Every `.tsx` under `src/` (tests apart), by its path from the root. */
const sources = (dir: string): string[] =>
  readdirSync(join(ROOT, dir), { withFileTypes: true }).flatMap((d) => {
    const p = `${dir}/${d.name}`;
    if (d.isDirectory()) return d.name === '__tests__' ? [] : sources(p);
    return p.endsWith('.tsx') ? [p] : [];
  });

test('fix note-page-place audit 1: only the journal\'s line opens a page with the line\'s rule, found by scanning every host', () => {
  // The auditor's 3: a new host, or one spreading its props onto the page, is read too.
  const hosts = sources('src').filter((p) => /<NewNotePage\b/.test(read(p)));
  assert.ok(hosts.includes('src/components/journal/OpenLine.tsx') && hosts.length >= 6, `every host is found: ${hosts.join(', ')}`);
  for (const host of hosts) {
    const src = read(host);
    const file = ts.createSourceFile(host, src, ts.ScriptTarget.ES2022, true, ts.ScriptKind.TSX);
    const visit = (n: ts.Node) => {
      if ((ts.isJsxOpeningElement(n) || ts.isJsxSelfClosingElement(n)) && n.tagName.getText() === 'NewNotePage') {
        const props = n.attributes.properties;
        assert.ok(!props.some(ts.isJsxSpreadAttribute), `${host} spreads attributes onto its page: ${n.getText().slice(0, 120)}`);
        const journal = props.some((a) => ts.isJsxAttribute(a) && a.name.getText() === 'fromJournal');
        assert.equal(journal, host === 'src/components/journal/OpenLine.tsx', `${host}: fromJournal only on the journal's line`);
      }
      ts.forEachChild(n, visit);
    };
    visit(file);
  }
});

test('fix journal-capture-place audit 3: while the walk is paused a capture from the journal reads one fix at the tap', async () => {
  // The auditor's 5, the owner in person, 2026-12-14: "Paused reads a location (Recommended)". A pause stops the
  // recorder, so the walk's fixes cannot place what is begun in it (a bus 3 km on would put it where the pause began).
  const { asksForFix } = (await mod()) as unknown as { asksForFix(walk: string | null, fromJournal: boolean, paused: boolean): boolean };
  assert.equal(asksForFix('w1', true, true), true, 'the journal on a paused walk: one read');
  assert.equal(asksForFix('w1', true, false), false, 'the journal on a live walk: the line\'s rule');
  assert.equal(asksForFix('w1', false, true), true, 'the pencil on a paused walk');
  assert.equal(asksForFix(null, true, false), true, 'off a walk');
  // Every journal stamp tells the rule whether the walk is paused, from the live line the hook is given.
  const caps = read('src/lib/useCaptures.ts');
  const calls = caps.match(/asksForFix\((?:[^()]|\([^()]*\))*\)/g) ?? [];
  assert.ok(calls.length >= 5, `the line, the page, the photo, the memo and its fallback ask the rule: ${calls.join(' | ')}`);
  for (const c of calls) assert.match(c, /, paused\(\)\)$/, `told whether the walk is paused: ${c}`);
  assert.match(caps, /const paused = \(\) => !!pos\.current\.line\?\.paused;/, 'paused is the live line\'s');
});
