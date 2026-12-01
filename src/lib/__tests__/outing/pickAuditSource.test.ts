import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import ts from 'typescript';

// What the reviews of the built Towns view asked of the hook and the screen, read from their syntax (specs/journey-pick JP42, JP46, JP49,
// JP52, JP53): a screen cannot run under `npm test`, so its shape is held by a scan. Each scan is shown to fail on a snippet that does
// what it forbids, and fails when it finds nothing to check (performance.md, "Testing a cost").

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

test('JP42: journey-pick audit 1: an opened row is made from the chips that are on, never the whole vocabulary', () => {
  const call = (text: string) => calls(text, 'openRow');
  const hook = call(read('lib/outing/useJourney.ts'));
  assert.ok(hook.length > 0, 'the hook opens rows');
  for (const c of hook) assert.equal(mentions(c, 'CHIPS'), false, 'openRow is not handed CHIPS');
  assert.equal(call('openRow(r, { chips: CHIPS, cands, isNew, recorded });').some((c) => mentions(c, 'CHIPS')), true, 'the scan would catch it');
});

test('JP49: journey-pick audit 2: a read is never discarded for asking; the hook runs the queue with nextRead and has no reading effect that cleans up', () => {
  const text = read('lib/outing/useJourney.ts');
  assert.equal(effectsThatReadAndClean(text), 0, 'no effect reads and hands back a cleanup (that is how an in-flight read was dropped)');
  assert.ok(calls(text, 'nextRead').length > 0, 'nextRead decides what is read next: it is wired, not only tested');
  assert.equal(calls(text, 'staleReads').length, 0);
  assert.equal(effectsThatReadAndClean(`useEffect(() => { let live = true; void outingService.open(a, b); return () => { live = false; }; }, [k]);`), 1, 'the scan would catch the old shape');
  const queue = read('lib/outing/readQueue.ts');
  assert.doesNotMatch(queue, /export function staleReads/, 'a function nothing calls is not kept to be tested');
});

test('JP53: journey-pick audit 5: the rows\' views are built in a memo, the row component is memoized, and opening a row counts its render', () => {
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

test('JP46: journey-pick ui 6: the towns the map draws are the line\'s towns without the destination, kept apart', () => {
  const text = read('lib/outing/useJourney.ts');
  const layer = calls(text, 'townsLayer');
  assert.equal(layer.length, 1);
  const arg = layer[0].arguments[0];
  assert.ok(arg && ts.isObjectLiteralExpression(arg));
  const towns = arg.properties.find((p) => ts.isPropertyAssignment(p) && p.name.getText() === 'towns');
  assert.ok(towns && mentions(towns, 'dotAts'), 'the layer is given the dots that are drawn');
  let dots = '';
  walk(parse(text), (n) => {
    if (ts.isVariableDeclaration(n) && ts.isIdentifier(n.name) && n.name.text === 'dotRows' && n.initializer) dots = n.initializer.getText();
  });
  assert.match(dots, /!r\.dest/, 'the destination is left out');
  assert.match(dots, /separateDots/, 'and the dots are kept apart');
});

test('JP52: journey-pick ui 13: the width steps and Back are 48 high', () => {
  const screen = read('components/outing/TownsOnTheWay.tsx');
  const high = (style: string) => Number(new RegExp(`\\b${style}:\\s*\\{[^}]*minHeight:\\s*(\\d+)`).exec(screen)?.[1] ?? 0);
  assert.ok(high('segBtn') >= 48, `a width step (${high('segBtn')})`);
  assert.ok(high('back') >= 48, `Back (${high('back')})`);
  assert.match(screen, /testID="outing-towns-back"[^>]*hitSlop|hitSlop[^>]*testID="outing-towns-back"/, 'Back has a hit slop');
});

test('JP13: there is no second planner: a chapter is planned by the one planner, kept in the service; Your way is planJourneys again', () => {
  const dir = new URL('../../../lib/outing/', import.meta.url);
  const files = readdirSync(dir).filter((f) => f.endsWith('.ts'));
  const callers = files.filter((f) => calls(readFileSync(new URL(f, dir), 'utf8'), 'planChapter').length > 0).sort();
  assert.deepEqual(callers, ['service.ts'], 'planChapter is called by the service\'s kept plan alone');
  assert.match(readFileSync(new URL('journeys.ts', dir), 'utf8'), /input\.plan \?\? planChapter/, 'and is the planner\'s default, so the proposals and Your way plan a chapter the one way');
  const yours = read('lib/outing/journeyPick.ts');
  assert.ok(calls(yours, 'planJourneys').length === 1 && calls(yours, 'planStops').length === 0 && calls(yours, 'planChapter').length === 0, 'planYours asks planJourneys and nothing else');
  assert.equal(calls('planChapter(a, b, c, d);', 'planChapter').length, 1, 'the scan would see a second caller');
});

/** The body text of the property `name` of the object the hook returns. */
function property(text: string, name: string): string {
  let body = '';
  walk(parse(text), (n) => {
    if ((ts.isPropertyAssignment(n) || ts.isMethodDeclaration(n)) && n.name.getText() === name && !body) body = n.getText();
  });
  return body;
}

test('JP18: each of a new destination, reach and width starts the look again: it drops what was taken through picksAfter', () => {
  const hook = read('lib/outing/useJourney.ts');
  for (const [prop, change] of [['setDest', 'dest'], ['setReach', 'reach'], ['setBand', 'width']] as const) {
    const body = property(hook, prop);
    assert.ok(body, `${prop} is there`);
    assert.match(body, new RegExp(`setTaken\\(picksAfter\\('${change}'`), `${prop} drops the taken towns`);
  }
  for (const prop of ['toggle', 'setChains']) assert.doesNotMatch(property(hook, prop), /setTaken/, `${prop} keeps them`);
  assert.equal(property('const x = { setDest: (d) => { setDestState(d); } };', 'setDest').includes('setTaken'), false, 'the scan would see a setDest that forgot');
});

test('JP36: the take control carries no pressed, checked or selected state: read from its element, however the Button is formatted', () => {
  const tree = parse(read('components/outing/TownsOnTheWay.tsx'));
  const found: ts.JsxAttributes[] = [];
  walk(tree, (n) => {
    if (ts.isJsxSelfClosingElement(n) || ts.isJsxOpeningElement(n)) {
      const id = n.attributes.properties.find((p): p is ts.JsxAttribute => ts.isJsxAttribute(p) && p.name.getText() === 'testID');
      if (id?.initializer && /outing-take-/.test(id.initializer.getText())) found.push(n.attributes);
    }
  });
  assert.equal(found.length, 1, 'one take control');
  const names = found[0].properties.map((p) => (ts.isJsxAttribute(p) ? p.name.getText() : '...'));
  assert.ok(names.includes('spokenLabel') && names.includes('label'), 'its label and its spoken name');
  for (const n of names) assert.doesNotMatch(n, /pressed|checked|selected|accessibilityState/, n);
  const snippet = parse('<Button\n  testID={`outing-take-${i}`}\n  aria-pressed={x}\n/>');
  let hit = false;
  walk(snippet, (n) => {
    if (ts.isJsxSelfClosingElement(n) && n.attributes.properties.some((p) => ts.isJsxAttribute(p) && /pressed/.test(p.name.getText()))) hit = true;
  });
  assert.equal(hit, true, 'the scan sees an attribute on a reformatted element');
});

test('JP32: the test hooks that hold a count of towns (data-town-*) are on the map\'s own view and never in an accessible name', () => {
  const screen = read('components/outing/TownsOnTheWay.tsx');
  assert.doesNotMatch(screen, /dataSet|data-town/, 'the Towns screen has none');
  let withName = 0;
  let withData = 0;
  walk(parse(read('components/outing/OutingPage.tsx')), (n) => {
    if (ts.isJsxOpeningElement(n) || ts.isJsxSelfClosingElement(n)) {
      const names = n.attributes.properties.map((p) => (ts.isJsxAttribute(p) ? p.name.getText() : p.getText()));
      if (names.some((x) => /dataSet|townDots/.test(x))) {
        withData++;
        if (names.some((x) => /accessibilityLabel|aria-label|accessibilityHint/.test(x))) withName++;
      }
    }
  });
  assert.ok(withData > 0, 'the page carries the hooks, so the scan has something to check');
  assert.equal(withName, 0, 'and they are on an element with no accessible name');
});

// ---- The re-check (JP44-JP51, JP56, JP57): written before the code ---------------------------------------------------------------------
const TODO = { todo: 'test first' };

/** The names of `names` that `text` does not call: what a hook is meant to be wired to and is not. */
const unwired = (text: string, names: readonly string[]): string[] => names.filter((n) => calls(text, n).length === 0);

test('JP49: journey-pick audit 12: the read effect starts nothing for a key already held or in flight', TODO, () => {
  const text = read('lib/outing/useJourney.ts');
  let guarded = false;
  for (const e of calls(text, 'useEffect')) {
    const fn = e.arguments[0];
    if (!fn || !(ts.isArrowFunction(fn) || ts.isFunctionExpression(fn))) continue;
    let opens = false;
    walk(fn, (x) => {
      if (ts.isCallExpression(x) && /\.open$/.test(x.expression.getText())) opens = true;
    });
    if (opens) guarded = mentions(fn, 'landed') && mentions(fn, 'inflight');
  }
  assert.equal(guarded, true, 'the effect that reads checks what has landed (a ref, since the state lags a render) as well as what is in flight');
  const snippet = `useEffect(() => { if (!nextArea || inflight.current) return; void outingService.open(a, b); }, [k]);`;
  let snippetGuarded = false;
  for (const e of calls(snippet, 'useEffect')) snippetGuarded = mentions(e, 'landed');
  assert.equal(snippetGuarded, false, 'the scan would see an effect that forgot');
});

test('JP49: journey-pick audit 14: Your way\'s road waits for the proposals, the taken towns and the destination, never for a row opened', TODO, () => {
  const text = read('lib/outing/useJourney.ts');
  let reading = '';
  walk(parse(text), (n) => {
    if (ts.isVariableDeclaration(n) && ts.isIdentifier(n.name) && n.name.text === 'reading' && n.initializer) reading = n.initializer.getText();
  });
  assert.match(reading, /essentialReading/, '`reading` is over the essential reads');
  assert.doesNotMatch(reading, /openRows|opened/, 'and not over the rows opened');
});

test('JP48: journey-pick audit 15: the footer\'s Try again asks the taken towns and the destination, not every failed read', TODO, () => {
  const screen = parse(read('components/outing/TownsOnTheWay.tsx'));
  let onPress = '';
  walk(screen, (n) => {
    if (ts.isJsxSelfClosingElement(n) || ts.isJsxOpeningElement(n)) {
      const attrs = n.attributes.properties.filter(ts.isJsxAttribute);
      if (attrs.some((a) => a.name.getText() === 'testID' && /outing-yours-retry/.test(a.getText()))) onPress = attrs.find((a) => a.name.getText() === 'onPress')?.getText() ?? '';
    }
  });
  assert.match(onPress, /retryYours/, 'the footer\'s button asks for the footer\'s towns');
  assert.doesNotMatch(onPress, /j\.retry\b(?!Yours)/);
});

test('JP51: journey-pick audit 13: a taken town that left the list is dropped for good: the hook writes the settled set back', TODO, () => {
  const text = read('lib/outing/useJourney.ts');
  assert.ok(calls(text, 'settleTaken').length > 0, 'the hook settles what is taken against the list');
  assert.ok(calls(text, 'setTaken').some((c) => /settled|settleTaken/.test(c.getText())), 'and writes it back');
});

test('JP43, JP44, JP48, JP51: journey-pick audit 17: the hook is wired to what the tests prove: nothing is only tested', TODO, () => {
  const hook = read('lib/outing/useJourney.ts');
  assert.deepEqual(unwired(hook, ['pruneHeld', 'settleTaken', 'without', 'dotReachM', 'yoursState', 'essentialReading', 'failedAmong', 'nextRead', 'separateDots', 'townsLine']), [], 'the hook calls each');
  assert.deepEqual(unwired(read('components/outing/TownsOnTheWay.tsx'), ['rowActions']), [], 'the screen asks rowActions');
  // Shown to fail: a hook with none of them lists every one.
  assert.deepEqual(unwired('const x = 1;', ['pruneHeld', 'settleTaken']), ['pruneHeld', 'settleTaken']);
  assert.deepEqual(unwired('pruneHeld(a, b, c);', ['pruneHeld', 'settleTaken']), ['settleTaken'], 'and names only what is missing');
});

test('JP46: journey-pick audit 20: which dots are drawn depends on positions and framing alone, never on what a town holds, "New to you." or taken', TODO, () => {
  const text = read('lib/outing/useJourney.ts');
  let dots = '';
  walk(parse(text), (n) => {
    if (ts.isVariableDeclaration(n) && ts.isIdentifier(n.name) && n.name.text === 'dotRows' && n.initializer) dots = n.initializer.getText();
  });
  assert.ok(dots.length > 0, 'the dots are derived in one place');
  assert.doesNotMatch(dots, /offers|isNew|taken|openRows|reads|opened|noStop|read\b/, 'by positions only');
  assert.match('useMemo(() => rows.filter((r) => !taken.has(r.key)), [])', /taken/, 'the grep would catch a dot dropped for being taken');
});

test('JP56: journey-pick ui 23 (ux U1): opening a row brings it into view whole; the row says whether it is opening', TODO, () => {
  const hook = read('lib/outing/useJourney.ts');
  let toggle = '';
  walk(parse(hook), (n) => {
    if (ts.isVariableDeclaration(n) && ts.isIdentifier(n.name) && n.name.text === 'toggleRow' && n.initializer) toggle = n.initializer.getText();
  });
  assert.match(toggle, /setFocus/, 'opening a row asks the list to scroll to it');
  assert.match(read('components/outing/TownsOnTheWay.tsx'), /onToggle\(r\.key, !r\.opened\)/, 'the row says which way it is going');
});

test('JP43: journey-pick audit 22: a press reaches a dot only by the map\'s metres a pixel: no guess when the map gave none', TODO, () => {
  assert.doesNotMatch(read('components/outing/OutingPage.tsx'), /radiusM \/ 44/, 'the guess from the clamped radius is gone');
});

test('JP57: journey-pick ui 22 (ux U2): the take control is drawn only where rowActions says so, and Try again comes before it', TODO, () => {
  const screen = read('components/outing/TownsOnTheWay.tsx');
  assert.match(screen, /rowActions\(/);
  assert.ok(screen.indexOf('outing-town-retry-') < screen.indexOf('outing-take-'), 'Try again is above the take control');
  assert.match(screen, /actions\.take/, 'the control is drawn by what rowActions says');
});
