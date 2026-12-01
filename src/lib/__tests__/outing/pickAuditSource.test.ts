import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import ts from 'typescript';

// What the reviews of the built Towns view asked of the hook and the screen, read from their syntax (specs/journey-pick JP42, JP46, JP49,
// JP52, JP53): a screen cannot run under `npm test`, so its shape is held by a scan. Each scan is shown to fail on a snippet that does
// what it forbids, and fails when it finds nothing to check (performance.md, "Testing a cost").

const TODO = { todo: 'test first' };
const read = (p: string) => readFileSync(new URL(`../../../${p}`, import.meta.url), 'utf8');
const parse = (text: string) => ts.createSourceFile('x.tsx', text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
const walk = (n: ts.Node, f: (n: ts.Node) => void) => {
  f(n);
  ts.forEachChild(n, (c) => walk(c, f));
};
const calls = (text: string, name: string): ts.CallExpression[] => {
  const out: ts.CallExpression[] = [];
  walk(parse(text), (n) => {
    if (ts.isCallExpression(n) && n.expression.getText().split('.').pop() === name) out.push(n);
  });
  return out;
};

/** The effects (`useEffect(() => {...})`) whose body calls `open` on anything and that hand back a cleanup: the shape that discarded reads. */
function effectsThatReadAndClean(text: string): number {
  let n = 0;
  for (const e of calls(text, 'useEffect')) {
    const fn = e.arguments[0];
    if (!fn || !(ts.isArrowFunction(fn) || ts.isFunctionExpression(fn))) continue;
    const body = fn.body;
    if (!ts.isBlock(body)) continue;
    let opens = false;
    let cleans = false;
    walk(body, (x) => {
      if (ts.isCallExpression(x) && /\.open$/.test(x.expression.getText())) opens = true;
    });
    for (const st of body.statements) if (ts.isReturnStatement(st) && st.expression && (ts.isArrowFunction(st.expression) || ts.isFunctionExpression(st.expression))) cleans = true;
    if (opens && cleans) n++;
  }
  return n;
}

const mentions = (n: ts.Node, word: string): boolean => {
  let hit = false;
  walk(n, (x) => {
    if (ts.isIdentifier(x) && x.text === word) hit = true;
  });
  return hit;
};

test('JP42: journey-pick audit 1: an opened row is made from the chips that are on, never the whole vocabulary', TODO, () => {
  const call = (text: string) => calls(text, 'openRow');
  const hook = call(read('lib/outing/useJourney.ts'));
  assert.ok(hook.length > 0, 'the hook opens rows');
  for (const c of hook) assert.equal(mentions(c, 'CHIPS'), false, 'openRow is not handed CHIPS');
  assert.equal(call('openRow(r, { chips: CHIPS, cands, isNew, recorded });').some((c) => mentions(c, 'CHIPS')), true, 'the scan would catch it');
});

test('JP49: journey-pick audit 2: a read is never discarded for asking; the hook runs the queue with nextRead and has no reading effect that cleans up', TODO, () => {
  const text = read('lib/outing/useJourney.ts');
  assert.equal(effectsThatReadAndClean(text), 0, 'no effect reads and hands back a cleanup (that is how an in-flight read was dropped)');
  assert.ok(calls(text, 'nextRead').length > 0, 'nextRead decides what is read next: it is wired, not only tested');
  assert.equal(calls(text, 'staleReads').length, 0);
  assert.equal(effectsThatReadAndClean(`useEffect(() => { let live = true; void outingService.open(a, b); return () => { live = false; }; }, [k]);`), 1, 'the scan would catch the old shape');
  const queue = read('lib/outing/readQueue.ts');
  assert.doesNotMatch(queue, /export function staleReads/, 'a function nothing calls is not kept to be tested');
});

test('JP53: journey-pick audit 5: the rows\' views are built in a memo, the row component is memoized, and opening a row counts its render', TODO, () => {
  const hook = parse(read('lib/outing/useJourney.ts'));
  let memoed = false;
  walk(hook, (n) => {
    if (ts.isVariableDeclaration(n) && ts.isIdentifier(n.name) && n.name.text === 'rowViews' && n.initializer && ts.isCallExpression(n.initializer) && n.initializer.expression.getText() === 'useMemo') memoed = true;
  });
  assert.equal(memoed, true, 'rowViews is a useMemo');
  const screen = read('components/outing/TownsOnTheWay.tsx');
  assert.ok(calls(screen, 'memo').length > 0, 'the row is a memo component');
  assert.match(screen, /perfCount\('render:town-row'\)/, 'a row counts its render, so the journey can show that opening one re-renders no other');
});

test('JP46: journey-pick ui 6: the towns the map draws are the line\'s towns without the destination', TODO, () => {
  const layer = calls(read('lib/outing/useJourney.ts'), 'townsLayer');
  assert.equal(layer.length, 1);
  const arg = layer[0].arguments[0];
  assert.ok(arg && ts.isObjectLiteralExpression(arg));
  const towns = arg.properties.find((p) => ts.isPropertyAssignment(p) && p.name.getText() === 'towns');
  assert.ok(towns && /dest/.test(towns.getText()), 'its towns leave out the destination\'s row');
});

test('JP52: journey-pick ui 13: the width steps and Back are 48 high', TODO, () => {
  const screen = read('components/outing/TownsOnTheWay.tsx');
  const high = (style: string) => Number(new RegExp(`\\b${style}:\\s*\\{[^}]*minHeight:\\s*(\\d+)`).exec(screen)?.[1] ?? 0);
  assert.ok(high('segBtn') >= 48, `a width step (${high('segBtn')})`);
  assert.ok(high('back') >= 48, `Back (${high('back')})`);
  assert.match(screen, /testID="outing-towns-back"[^>]*hitSlop|hitSlop[^>]*testID="outing-towns-back"/, 'Back has a hit slop');
});
