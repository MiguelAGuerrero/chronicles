/// <reference types="node" />
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import ts from 'typescript';

// fix journal-capture-place (the auditor's 4 at fix note-page-place's review; the owner, 2026-12-14: "yes, photos and
// memos follow the line's rule too"): a photo or voice note begun from the journal (the line's camera and mic, and the
// camera of a page opened from the line) reads no fix on a walk, as the line's notes do. The same core rule,
// `asksForFix` (`lib/pieceStamp.ts`, its cases in notePagePlace.test.ts); the hook and the views are read from the
// syntax tree, since they import React Native.

const ROOT = join(__dirname, '../../../..');
const read = (p: string) => readFileSync(join(ROOT, p), 'utf8');
const CAPS = read('src/lib/useCaptures.ts');
const file = ts.createSourceFile('useCaptures.ts', CAPS, ts.ScriptTarget.ES2022, true, ts.ScriptKind.TS);

/** The text of the arrow function bound to `const name`. */
const arrowOf = (name: string): string => {
  let found = '';
  const visit = (n: ts.Node) => {
    if (ts.isVariableDeclaration(n) && n.name.getText() === name && n.initializer && ts.isArrowFunction(n.initializer)) found = n.initializer.getText();
    ts.forEachChild(n, visit);
  };
  visit(file);
  return found;
};
/** The first argument of each call to `name` inside a source text. */
const firstArgs = (src: string, name: string): string[] => {
  const out: string[] = [];
  const visit = (n: ts.Node) => {
    if (ts.isCallExpression(n) && ts.isIdentifier(n.expression) && n.expression.text === name) out.push(n.arguments[0]?.getText() ?? '');
    ts.forEachChild(n, visit);
  };
  visit(ts.createSourceFile('f.ts', src, ts.ScriptTarget.ES2022, true, ts.ScriptKind.TS));
  return out;
};
/** The options object (fifth argument) of every `useCaptures(` call in a view, as written. */
const optionsOf = (path: string): string[] => {
  const out: string[] = [];
  const visit = (n: ts.Node) => {
    if (ts.isCallExpression(n) && ts.isIdentifier(n.expression) && n.expression.text === 'useCaptures') out.push(n.arguments[4]?.getText() ?? '');
    ts.forEachChild(n, visit);
  };
  visit(ts.createSourceFile(path, read(path), ts.ScriptTarget.ES2022, true, ts.ScriptKind.TSX));
  return out;
};

test('fix journal-capture-place: a path of the journal is told so once, and only the journal\'s line says it', () => {
  assert.match(CAPS, /\n    fromJournal\?: boolean;/, 'useCaptures takes `fromJournal` among its options');
  const line = optionsOf('src/components/journal/OpenLine.tsx');
  assert.equal(line.length, 1);
  assert.match(line[0], /\bfromJournal: true\b/, 'the journal\'s line is the journal\'s path');
  for (const host of ['src/components/MomentBar.tsx', 'src/components/RecordingBar.tsx', 'src/components/threads/ReplyDock.tsx', 'src/components/planner/PlannerCapture.tsx', 'src/app/walk.tsx']) {
    for (const o of optionsOf(host)) assert.doesNotMatch(o, /fromJournal|\.\.\./, `${host}'s captures are the pencil's`);
  }
});

test('fix journal-capture-place: the photo and the voice note of the journal ask the line\'s rule before a read', () => {
  const photo = arrowOf('takePhoto');
  assert.deepEqual(firstArgs(photo, 'startLocating'), ['stamp'], 'the photo reads at most once');
  assert.match(photo, /if \(asksForFix\(walkId, !!opts\.fromJournal, paused\(\)\)\) startLocating\(stamp\);/, 'the photo asks the rule before its read');
  const voice = arrowOf('startVoice');
  assert.deepEqual(firstArgs(voice, 'stampNow'), ['asksForFix(walkId, !!opts.fromJournal, paused())'], 'the voice note stamps by the rule');
  // A page opened from the line takes the line's own captures (`cap`), so its camera follows the same rule.
  assert.match(read('src/components/journal/OpenLine.tsx'), /<NewNotePage key=\{page\.key\} ref=\{pageRef\} cap=\{cap\}/, 'the line\'s page is handed the line\'s captures');
});

test('fix journal-capture-place audit 2: the memo\'s fallback stamp asks the line\'s rule', () => {
  // The auditor's 2: a stop with no stamp kept (`stopRecorder`, a function declaration) stamps by the rule too.
  let body = '';
  const visit = (n: ts.Node) => {
    if (ts.isFunctionDeclaration(n) && n.name?.text === 'stopRecorder') body = n.getText();
    ts.forEachChild(n, visit);
  };
  visit(file);
  assert.ok(body, 'stopRecorder is found');
  assert.deepEqual(firstArgs(body, 'stampNow'), ['asksForFix(walkId, !!opts.fromJournal, paused())'], 'the fallback stamp follows the line\'s rule');
});
