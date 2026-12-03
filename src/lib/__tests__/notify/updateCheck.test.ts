/// <reference types="node" />
/* eslint-disable @typescript-eslint/no-require-imports */
// specs/offline-shell KS11 (decision 0283): when the app returns to the front it asks its own host for a new worker, quietly, at most
// once in a while. Written before the code: each is a todo until its wiring lands.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import ts from 'typescript';

const ROOT = join(__dirname, '../../../..');
const core = () => require('../../notify/updateCheck') as { shouldAskForUpdate: (lastAskedAt: number | null, now: number) => boolean; UPDATE_ASK_MIN_MS: number };

test('KS11: the app asks for a new worker on a return, but not twice inside the throttle (5 minutes), and never on a clock that went backwards', () => {
  const { shouldAskForUpdate: ask, UPDATE_ASK_MIN_MS: MIN } = core();
  assert.equal(MIN, 5 * 60_000);
  assert.equal(ask(null, 1_000), true, 'nothing asked yet');
  assert.equal(ask(1_000, 1_000 + MIN - 1), false, 'a quick return does not ask twice');
  assert.equal(ask(1_000, 1_000 + MIN), true);
  assert.equal(ask(10_000, 5_000), false, 'a clock gone backwards does not ask');
});

/**
 * What the return handler in `transport.web.ts` must do, read from the syntax tree: the `visibilitychange` listener returns when the page
 * is not visible, asks `shouldAskForUpdate(askedAt, now)` and returns when it says no BEFORE it records `askedAt = now`, and `askedAt`
 * starts at `Date.now()` (the launch's registration counts as an ask). Returns what is wrong; nothing when it is right.
 */
export function returnHandlerProblems(src: string): string[] {
  const sf = ts.createSourceFile('transport.web.ts', src, ts.ScriptTarget.Latest, true);
  const problems: string[] = [];
  let handler: ts.ArrowFunction | ts.FunctionExpression | null = null;
  let askedInit: ts.Expression | null | undefined;
  const walk = (n: ts.Node) => {
    if (ts.isCallExpression(n) && ts.isPropertyAccessExpression(n.expression) && n.expression.name.text === 'addEventListener'
      && n.arguments[0] && ts.isStringLiteralLike(n.arguments[0]) && n.arguments[0].text === 'visibilitychange') {
      const f = n.arguments[1];
      if (f && (ts.isArrowFunction(f) || ts.isFunctionExpression(f))) handler = f;
    }
    if (ts.isVariableDeclaration(n) && ts.isIdentifier(n.name) && n.name.text === 'askedAt') askedInit = n.initializer ?? null;
    n.forEachChild(walk);
  };
  walk(sf);
  if (!handler) return ['no visibilitychange listener'];
  if (!askedInit || askedInit.getText() !== 'Date.now()') problems.push('askedAt does not start at Date.now(), so the launch is not counted as an ask');
  const body = (handler as ts.ArrowFunction).body;
  if (!ts.isBlock(body)) return [...problems, 'the listener is not a block'];
  const returnsWhen = (st: ts.Statement, test: (c: ts.Expression) => boolean) =>
    ts.isIfStatement(st) && test(st.expression) && !st.elseStatement && (ts.isReturnStatement(st.thenStatement) || (ts.isBlock(st.thenStatement) && st.thenStatement.statements.length === 1 && ts.isReturnStatement(st.thenStatement.statements[0])));
  const stmts = [...body.statements];
  const visible = stmts.findIndex((st) => returnsWhen(st, (c) => /^document\.visibilityState\s*!==\s*'visible'$/.test(c.getText())));
  if (visible !== 0) problems.push("the listener's first statement must return when document.visibilityState !== 'visible'");
  const guard = stmts.findIndex((st) => returnsWhen(st, (c) => /^!shouldAskForUpdate\(\s*askedAt\s*,\s*\w+\s*\)$/.test(c.getText())));
  if (guard < 0) problems.push('no `if (!shouldAskForUpdate(askedAt, now)) return;`');
  const record = stmts.findIndex((st) => ts.isExpressionStatement(st) && /^askedAt\s*=\s*\w+$/.test(st.expression.getText()));
  if (record < 0) problems.push('askedAt is never recorded');
  else if (guard >= 0 && record < guard) problems.push('askedAt is recorded before the guard that returns');
  const asks = /\.update\(\)/.test(body.getText()) && /registration\(\)/.test(body.getText()) && /\.catch\(/.test(body.getText());
  if (!asks) problems.push('the listener does not ask the registration to update and swallow a failure');
  return problems;
}

const TRANSPORT = readFileSync(join(ROOT, 'src/lib/notify/transport.web.ts'), 'utf8');

test('KS11: transport.web.ts asks on visibilitychange when the page is visible and the core says yes, counts the registration as an ask, and swallows a failure', () => {
  assert.deepEqual(returnHandlerProblems(TRANSPORT), []);
  assert.match(TRANSPORT, /from '\.\/updateCheck'/);
});

test('offline-shell audit 3: the return check\'s scan fails for each way the wiring can go wrong', () => {
  const mutate = (from: string, to: string) => { assert.ok(TRANSPORT.includes(from), `the file has ${from}`); return TRANSPORT.replace(from, to); };
  const cases: [string, string, RegExp][] = [
    ["document.visibilityState !== 'visible'", "document.visibilityState === 'visible'", /first statement/],
    ['if (!shouldAskForUpdate(askedAt, now)) return;', 'if (shouldAskForUpdate(askedAt, now)) return;', /no `if \(!shouldAskForUpdate/],
    ['let askedAt: number | null = Date.now();', 'let askedAt: number | null = null;', /Date\.now\(\)/],
    ['    askedAt = now;\n', '', /never recorded/],
  ];
  for (const [from, to, re] of cases) assert.match(returnHandlerProblems(mutate(from, to)).join('\n'), re, `${from} -> ${to}`);
  const before = mutate('    if (!shouldAskForUpdate(askedAt, now)) return;\n    askedAt = now;\n', '    askedAt = now;\n    if (!shouldAskForUpdate(askedAt, now)) return;\n');
  assert.match(returnHandlerProblems(before).join('\n'), /before the guard/);
  assert.match(returnHandlerProblems(mutate('      .then((r) => r?.update())\n      .catch(() => {});', '')).join('\n'), /update/);
});
