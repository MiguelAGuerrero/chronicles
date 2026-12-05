import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { test } from 'node:test';
import ts from 'typescript';
import { RECALL_RULES, afterFire, dueRecalls } from '../../discovery/recall';

// Who may read the reminders list, and what it may not do (specs/reminders-anywhere, RA16-RA20; as the reactions'
// readers.test.ts does for RX30). A file that mentions the list must be on the list below: a new reader edits it, and
// that edit is the gate (`/vision`).

const SRC = join(__dirname, '..', '..', '..');
const ALLOWED = new Set([
  'lib/reminders/lens.ts', 'lib/reminders/lines.ts', 'lib/reminders/shell.ts', 'lib/reminders/index.ts',
  'components/reminders/RemindersScreen.tsx',
  'components/chronicle/MemoriesScreen.tsx', 'components/chronicle/MemoriesMenu.tsx',
  // The Memories pill is the contents button (contents-pill, G27, the vision gate: aligned): it imports the contents' words only, never the list.
  'components/chronicle/SectionBar.tsx',
]);
const WORDS = /\b(reminderMoments|createReminders|RemindersScreen|REMINDER_LINES|walkAllowsLater|laterTarget|placedContext)\b|lib\/reminders|components\/reminders|\.\/reminders\//;
const files = (dir: string): string[] =>
  existsSync(dir)
    ? readdirSync(dir).flatMap((n) => {
        const p = join(dir, n);
        if (statSync(p).isDirectory()) return n === '__tests__' ? [] : files(p);
        return /\.(ts|tsx)$/.test(n) ? [p] : [];
      })
    : [];
const rel = (f: string) => relative(SRC, f).split('\\').join('/');
const read = (f: string) => readFileSync(join(SRC, f), 'utf8');

test('RA17: only the listed files mention the reminders list', () => {
  const mentions = files(SRC).filter((f) => WORDS.test(readFileSync(f, 'utf8'))).map(rel);
  assert.deepEqual(mentions.filter((f) => !ALLOWED.has(f)), [], 'a new reader of the reminders list goes through the vision gate and then onto this list');
  assert.ok(mentions.includes('lib/reminders/lens.ts'), 'the lens exists and is the code that gathers moments by reminder');
});

test('RA17: nothing of the slip, resurfacing, Lately, threads, the journal, the replay, a day or the map reads the reminders list', () => {
  assert.ok(existsSync(join(SRC, 'lib/reminders/lens.ts')));
  const bad = files(join(SRC, 'lib')).map(rel)
    .filter((f) => /^lib\/(resurface|journal|threads|replay|ceremony|days|momentPins|memories|explore|nav|walk|reactions)\//.test(f) || /^lib\/(summary|days|momentPins|memories|pins)\.ts$/.test(f))
    .filter((f) => WORDS.test(read(f)));
  assert.deepEqual(bad, []);
  const maps = ['components/map/WalkMap.web.tsx', 'components/map/WalkMap.native.tsx', 'components/journal/JournalPage.tsx', 'components/journal/Slip.tsx', 'components/journal/Entry.tsx'];
  assert.deepEqual(maps.filter((f) => WORDS.test(read(f))), []);
});

test('RA16, reminders audit 6: the reminders\' own rules fire as they did, and the list cannot write them', () => {
  const at: [number, number] = [-71.4, 41.812];
  const view = { id: 'm1', walk_id: 'old-walk', t: 1000, lat: at[1], lon: at[0] } as never;
  const r = { capture_id: 'm1', frequency: 'visit', until: null, last_fired_at: null, fired_count: 0, last_walk_id: null } as const;
  const due = (here: [number, number], walkId = 'new-walk') => dueRecalls({ here, walkId, now: 50_000_000, quiet: false, recalls: [r], captures: [view] });
  assert.equal(due(at).length, 1, 'within 75 m on a later walk it comes back');
  assert.equal(due([at[0] + 0.0012, at[1]]).length, 0, 'about 100 m away it does not');
  assert.equal(due(at, 'old-walk').length, 0, 'never in the walk that recorded it');
  assert.deepEqual(afterFire({ ...r, frequency: 'once' }, 'new-walk', 5), { kind: 'clear' });
  assert.deepEqual(afterFire(r, 'new-walk', 5), { kind: 'update', patch: { last_fired_at: 5, fired_count: 1, last_walk_id: 'new-walk' } });
  assert.equal(RECALL_RULES.reachM, 75);
  const lens = read('lib/reminders/lens.ts');
  assert.ok(!/\b(saveRecall|stopRecall|setRecall|clearRecall|afterFire|notifier|schedule)\b/.test(lens), 'the lens only reads');
  const shell = read('lib/reminders/shell.ts');
  assert.ok(!/\b(setRecall|clearRecall|notifier|recorder)\b/.test(shell), 'the shell writes nothing about a reminder');
});

test('RA19: nothing in the reminders code leaves the device', () => {
  const mine = [...files(join(SRC, 'lib/reminders')), ...files(join(SRC, 'components/reminders'))];
  assert.ok(mine.length >= 4, 'the reminders code exists');
  for (const f of mine) assert.ok(!/\bfetch\(|https?:\/\/|XMLHttpRequest|WebSocket|navigator\.sendBeacon/.test(readFileSync(f, 'utf8')), rel(f));
});

test('RA18, RA20, RA23: the screen sets no list role, no count in a label, and has no done, snooze, sort or filter', () => {
  const src = read('components/reminders/RemindersScreen.tsx');
  assert.ok(!/accessibilityRole=["{']list|role=["{']list|aria-setsize|aria-posinset/.test(src), 'no list role');
  assert.ok(!/accessibilityLabel=\{[^}]*(length|\.size|count)/i.test(src), 'no label built from a number of items');
  assert.ok(!/\b(Switch|Checkbox|Snooze|snooze|onSort|onFilter|Mark as|Clear all|Done)\b/.test(src), 'no triage controls');
  const menu = read('components/chronicle/MemoriesMenu.tsx');
  assert.ok(/menu-reminders/.test(menu) && !/menu-reminders[^]{0,400}(badge|dot|count)/i.test(menu), 'the contents row carries no badge');
});

// The scans below read the syntax tree, never the text of a comment, and each is shown to fail on a snippet that breaks it.
type Hit = string;
/** A call of one of `names` that sits inside a hook's callback (an effect, a focus effect or a subscription): a read made behind the walker's back. */
function readsInEffects(src: string, names: string[]): Hit[] {
  const sf = ts.createSourceFile('x.tsx', src, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const hooks = new Set(['useEffect', 'useLayoutEffect', 'useFocusEffect', 'subscribe', 'onRecallsChanged', 'setInterval', 'setTimeout']);
  const hits: Hit[] = [];
  const calleeOf = (n: ts.CallExpression) => (ts.isIdentifier(n.expression) ? n.expression.text : ts.isPropertyAccessExpression(n.expression) ? n.expression.name.text : '');
  const walk = (n: ts.Node, inHook: string | null) => {
    let here = inHook;
    if (ts.isCallExpression(n)) {
      const name = calleeOf(n);
      if (names.includes(name) && inHook) hits.push(`${name} inside ${inHook}`);
      if (hooks.has(name)) here = name;
    }
    ts.forEachChild(n, (c) => walk(c, here));
  };
  walk(sf, null);
  return hits;
}
/** Words the screen sets itself: JSX text and string-literal labels, which belong in lib/reminders/lines. */
function literalsIn(src: string, testID?: string): Hit[] {
  const sf = ts.createSourceFile('x.tsx', src, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const hits: Hit[] = [];
  const labels = new Set(['accessibilityLabel', 'accessibilityHint', 'aria-label', 'placeholder', 'title']);
  const hasId = (n: ts.Node) =>
    ts.isJsxElement(n) &&
    n.openingElement.attributes.properties.some((p) => ts.isJsxAttribute(p) && p.name.getText() === 'testID' && !!p.initializer && ts.isStringLiteral(p.initializer) && p.initializer.text === testID);
  const scan = (n: ts.Node) => {
    if (ts.isJsxText(n) && n.text.trim()) hits.push(`text "${n.text.trim()}"`);
    if (ts.isJsxAttribute(n) && labels.has(n.name.getText()) && n.initializer && ts.isStringLiteral(n.initializer)) hits.push(`${n.name.getText()} "${n.initializer.text}"`);
    ts.forEachChild(n, scan);
  };
  const find = (n: ts.Node) => {
    if (hasId(n)) scan(n);
    else ts.forEachChild(n, find);
  };
  if (testID) find(sf);
  else scan(sf);
  return hits;
}

test('reminders audit 3b: the reminders are read only when the list is put in front, never in an effect or a subscription (RA22)', () => {
  const bad = "useFocusEffect(useCallback(() => { readReminders(); }, []));";
  assert.deepEqual(readsInEffects(bad, ['readReminders']), ['readReminders inside useFocusEffect'], 'the scan fails on a read in a focus effect');
  assert.deepEqual(readsInEffects("onRecallsChanged(() => { reminders.read(); });", ['read']), ['read inside onRecallsChanged']);
  assert.deepEqual(readsInEffects("const f = useCallback(() => { readReminders(); }, []);", ['readReminders']), [], 'a handler is not an effect');
  assert.deepEqual(readsInEffects(read('components/chronicle/MemoriesScreen.tsx'), ['readReminders']), []);
  assert.ok(/readReminders\(/.test(read('components/chronicle/MemoriesScreen.tsx')), 'it is read somewhere');
  for (const f of ['components/chronicle/MemoriesScreen.tsx', 'components/reminders/RemindersScreen.tsx', 'lib/reminders/shell.ts', 'lib/reminders/lens.ts']) {
    assert.ok(!/\b(onRecallsChanged|useReminded)\b/.test(read(f)), `${f} subscribes to a reminder's change`);
  }
});

test('reminders audit 6: the screen sets no label or text outside lib/reminders/lines', () => {
  assert.deepEqual(literalsIn('<Text>Journal</Text>'), ['text "Journal"'], 'the scan fails on a literal');
  assert.deepEqual(literalsIn('<Pressable accessibilityLabel="Back to Memories" />'), ['accessibilityLabel "Back to Memories"']);
  assert.deepEqual(literalsIn('<Text>{BACK_WORD}</Text>'), []);
  assert.deepEqual(literalsIn(read('components/reminders/RemindersScreen.tsx')), []);
  assert.deepEqual(literalsIn('<><Pressable testID="menu-reminders"><Text>Reminders</Text></Pressable></>', 'menu-reminders'), ['text "Reminders"'], 'scoped to the row');
  assert.deepEqual(literalsIn(read('components/chronicle/MemoriesMenu.tsx'), 'menu-reminders'), [], 'the contents row\'s words come from lines');
  // The contents button is the Memories pill now (contents-pill CPB4): its name and hint come from lines.
  const bar = read('components/chronicle/SectionBar.tsx');
  assert.ok(/accessibilityLabel=\{[^}]*MEMORIES_PILL_LABEL/.test(bar), 'the pill\'s name comes from lines');
  assert.ok(/accessibilityHint=\{[^}]*CONTENTS_HINT/.test(bar), 'the pill\'s hint comes from lines');
  assert.ok(!/CONTENTS_LABEL/.test(read('components/chronicle/MemoriesScreen.tsx')), 'the screen draws no button of its own');
});

test('reminders ui 4: landing brings a row into view and marks nothing (RA23b)', () => {
  const src = read('components/reminders/RemindersScreen.tsx');
  assert.ok(!/\b(autoFocus|\.focus\(|focusOn|accessibilityLiveRegion|announceForAccessibility|aria-live|accessibilityState)\b/.test(src), 'no focus, live region or announcement');
  assert.ok(!/style=\{[^}]*landOn/.test(src), 'no style depends on the landing row');
  assert.ok((src.match(/landOn/g) ?? []).length <= 5, 'landOn only decides a scroll');
});

test('reminders ui 3: a list\'s row menu shows Show less and Not this one only when it is given them (RA18b)', () => {
  const menu = read('components/chronicle/MemoryMenu.tsx');
  assert.ok(/props\.onLess\s*&&/.test(menu) && /props\.onHide\s*&&/.test(menu), 'MemoryMenu offers each only when its handler is given');
  const screen = read('components/chronicle/MemoriesScreen.tsx');
  assert.ok(/remindMenu/.test(screen), 'the reminders row menu is told apart');
});

test('reminders ui 5 (RA12): a place that could not be kept is a polite live region the viewer draws apart from its crowded info line', () => {
  const src = read('components/CaptureView.tsx');
  assert.ok(/accessibilityLiveRegion="polite"[^\n]*testID="viewer-status"/.test(src), 'the failure is a polite live region');
  assert.ok(!/^\s*props\.status,\s*$/m.test(src), 'and it is not one more part of the info line');
});
