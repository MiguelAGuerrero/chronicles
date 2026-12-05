/// <reference types="node" />
// specs/contents-pill CPB1-CPB7 (G27): the Memories pill is the Contents button. Written before the code: each is a todo until its
// wiring lands. The decisions are unit tests; the screens are read from the syntax tree (brought-back-date audit 4), and what a person
// sees is the `journal` journey's (CPB1-CPB5, CPB7) and its neighbours' (CPB6).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import ts from 'typescript';
import { CONTENTS_HINT, CONTENTS_LABEL, CONTENTS_LIST, MEMORIES_PILL_LABEL } from '../../reminders/lines';
import { createMemoriesContents } from '../../resurface/contentsStore';
import { pillPad, pillPress, PILL_MIN, showsChevron, type Section } from '../../resurface/section';

const ROOT = join(__dirname, '../../../..');
const read = (rel: string) => readFileSync(join(ROOT, rel), 'utf8');
const SCREEN = read('src/components/chronicle/MemoriesScreen.tsx');
const BAR = read('src/components/chronicle/SectionBar.tsx');
const INDEX = read('src/app/(tabs)/index.tsx');

const SECTIONS: Section[] = ['memories', 'walks', 'days', 'map', 'media'];

const parse = (src: string) => ts.createSourceFile('x.tsx', src, ts.ScriptTarget.ES2022, true, ts.ScriptKind.TSX);
const walk = (n: ts.Node, visit: (n: ts.Node) => void) => {
  visit(n);
  n.forEachChild((c) => walk(c, visit));
};
/** Every JSX element (open or self-closing) of a source, with its tag and its attributes as written (name -> text of its value). */
const elements = (src: string): { tag: string; attrs: Record<string, string> }[] => {
  const out: { tag: string; attrs: Record<string, string> }[] = [];
  walk(parse(src), (n) => {
    if (!(ts.isJsxSelfClosingElement(n) || ts.isJsxOpeningElement(n))) return;
    const attrs: Record<string, string> = {};
    for (const a of n.attributes.properties) {
      if (ts.isJsxAttribute(a)) attrs[a.name.getText()] = a.initializer ? a.initializer.getText() : 'true';
      else attrs[`...${a.getText()}`] = '';
    }
    out.push({ tag: n.tagName.getText(), attrs });
  });
  return out;
};
/** The text of every call to `<obj>.<name>(...)` or `<name>(...)`, as written. */
const calls = (src: string, name: string): string[] => {
  const out: string[] = [];
  walk(parse(src), (n) => {
    if (!ts.isCallExpression(n)) return;
    const f = n.expression;
    const called = ts.isIdentifier(f) ? f.text : ts.isPropertyAccessExpression(f) ? f.getText() : '';
    if (called === name) out.push(n.getText());
  });
  return out;
};
/** The style rule `name` of the `StyleSheet.create` in a source, as written, or null. */
const styleRule = (src: string, name: string): string | null => {
  let found: string | null = null;
  walk(parse(src), (n) => {
    if (ts.isPropertyAssignment(n) && n.name.getText() === name && ts.isObjectLiteralExpression(n.initializer)) found = n.initializer.getText();
  });
  return found;
};

test('CPB1: Memories draws no row of its own for Contents: the screen has no Contents button, word or row style', () => {
  const els = elements(SCREEN);
  assert.equal(els.filter((e) => e.attrs.testID?.includes('memories-menu') && !e.attrs.testID?.includes('memories-menu-')).length, 0, 'no memories-menu on the screen');
  assert.equal(styleRule(SCREEN, 'menuBtn'), null, 'no menuBtn style');
  assert.equal(styleRule(SCREEN, 'menuText'), null, 'no menuText style');
  assert.equal(styleRule(SCREEN, 'bar'), null, 'no bar row style');
  assert.ok(!/>\s*Contents\s*</.test(SCREEN), 'the word Contents is not drawn on the screen');
  assert.ok(!/CONTENTS_LABEL/.test(SCREEN), 'the screen no longer names the button');
});

test('CPB2: the selected Memories pill, with Contents on offer, opens it; every other press selects', () => {
  for (const pill of SECTIONS) {
    for (const current of SECTIONS) {
      for (const offered of [true, false]) {
        const want = pill === 'memories' && current === 'memories' && offered ? 'contents' : 'select';
        assert.equal(pillPress(pill, current, offered), want, `${pill} pressed on ${current}, offered ${offered}`);
        assert.equal(showsChevron(pill, current, offered), want === 'contents', `chevron ${pill} on ${current}, offered ${offered}`);
      }
    }
  }
});

test('CPB2: the bar draws the chevron and opens the sheet by the one decision, and the chevron carries memories-menu', () => {
  const els = elements(BAR);
  const chevron = els.find((e) => e.tag === 'Icon' && /chevron-down/.test(e.attrs.name ?? ''));
  assert.ok(chevron, 'an Icon, chevron-down');
  assert.ok(els.some((e) => /memories-menu/.test(e.attrs.testID ?? '')), 'the chevron\'s view carries memories-menu');
  assert.equal(calls(BAR, 'pillPress').length, 1, 'a press is decided by pillPress');
  assert.ok(calls(BAR, 'showsChevron').length >= 1, 'the chevron is drawn by showsChevron');
  assert.match(BAR, /props\.contents\.onOpen\(\)|contents\.onOpen\(\)/, 'a "contents" press opens through the prop');
  const tab = els.find((e) => /section-/.test(e.attrs.testID ?? '') && e.attrs.accessibilityRole === '"tab"');
  assert.ok(tab, 'the pill stays a tab, testID section-<key>');
});

test('CPB2: index.tsx gives the bar the store\'s offer and its open', () => {
  const bar = elements(INDEX).find((e) => e.tag === 'SectionBar');
  assert.ok(bar?.attrs.contents, 'SectionBar gets `contents`');
  assert.match(bar!.attrs.contents, /offered/);
  assert.match(bar!.attrs.contents, /memoriesContents\.open/);
  assert.ok(calls(INDEX, 'useStore').some((c) => /memoriesContents\.store/.test(c)), 'the offer is read with useStore');
});

test('CPB2: the chevron\'s width is reserved on the Memories pill always, so the pills do not change width when it appears', () => {
  const icons = elements(BAR).filter((e) => e.tag === 'Icon');
  assert.equal(icons.length, 1, 'one Icon, drawn whether or not it shows');
  const wrap = elements(BAR).find((e) => e.tag === 'View' && /styles\.chevron/.test(e.attrs.style ?? ''));
  assert.ok(wrap, 'the glyph sits in its own view');
  assert.match(wrap!.attrs.style, /styles\.hidden/, 'what hides it is a style (opacity), not its absence');
  assert.match(styleRule(BAR, 'hidden') ?? '', /opacity:\s*0/);
  assert.ok(!/showsChevron\([^)]*\)\s*\?\s*<|chevron\s*&&\s*</.test(BAR), 'no conditional render of the glyph');
});

test('CPB3: Memories offers Contents only while it is read and no sub-screen is up, and takes the offer back on leaving', () => {
  assert.ok(calls(SCREEN, 'memoriesContents.offer').some((c) => /ready && !subScreen/.test(c)), 'offer(ready && !subScreen)');
  assert.ok(calls(SCREEN, 'memoriesContents.offer').some((c) => /offer\(false\)/.test(c)), 'the effect\'s cleanup offers nothing');
  assert.match(SCREEN, /const subScreen = ready && \([^)]*reactionsOpen/, 'a sub-screen is as reactions audit 4 had it');
});

test('CPB3 and CPB7: the contents store opens only while it is on offer, closes when the offer goes, and a press before the read opens nothing', () => {
  const c = createMemoriesContents();
  assert.deepEqual(c.store.get(), { offered: false, open: false });
  c.open();
  assert.equal(c.store.get().open, false, 'not on offer: a press opens nothing');
  c.offer(true);
  c.open();
  assert.deepEqual(c.store.get(), { offered: true, open: true });
  c.open();
  assert.equal(c.store.get().open, true, 'done twice quickly: still one sheet');
  c.offer(false);
  assert.deepEqual(c.store.get(), { offered: false, open: false }, 'a sub-screen up closes the sheet');
  c.offer(true);
  assert.equal(c.store.get().open, false, 'coming back does not reopen it');
  c.open();
  c.close();
  c.close();
  assert.equal(c.store.get().open, false);
});

test('CPB3: the store tells a subscriber only when something changed', () => {
  const c = createMemoriesContents();
  let told = 0;
  c.store.subscribe(() => { told += 1; });
  c.offer(false);
  c.close();
  assert.equal(told, 0, 'nothing changed');
  c.offer(true);
  c.offer(true);
  assert.equal(told, 1);
});

test('CPB4: the side padding tightens from 6 px to 3 px below 360 px wide, and a pill is at least 44 wide', () => {
  assert.equal(pillPad(390), 6);
  assert.equal(pillPad(360), 6);
  assert.equal(pillPad(359), 3);
  assert.equal(pillPad(320), 3);
  assert.equal(PILL_MIN, 44);
  const tab = styleRule(BAR, 'tab') ?? '';
  assert.match(tab, /minWidth:\s*44|minWidth:\s*PILL_MIN/, 'minWidth 44 on a pill');
  assert.match(tab, /minHeight:\s*(44|PILL_MIN)/);
  assert.ok(calls(BAR, 'pillPad').length >= 1, 'the bar takes its padding from pillPad');
  assert.ok(calls(BAR, 'useWindowDimensions').length >= 1, 'of the window\'s width');
});

test('CPB4: the Memories pill\'s name says it opens contents and its hint is the list; the web says it opens a popup', () => {
  assert.equal(MEMORIES_PILL_LABEL, 'Memories, opens contents');
  assert.equal(CONTENTS_HINT, 'Threads, reactions, reminders, hidden, bring moments back and your data');
  assert.equal(CONTENTS_LABEL, `Contents: ${CONTENTS_LIST}`, 'the sheet\'s own name is as it was');
  assert.equal(CONTENTS_LABEL, 'Contents: threads, reactions, reminders, hidden, bring moments back and your data');
  const tab = elements(BAR).find((e) => /section-/.test(e.attrs.testID ?? '') && e.attrs.accessibilityRole === '"tab"');
  assert.match(tab?.attrs.accessibilityLabel ?? '', /MEMORIES_PILL_LABEL/);
  assert.match(tab?.attrs.accessibilityHint ?? '', /CONTENTS_HINT/);
  assert.match(BAR, /aria-haspopup/);
  assert.ok(!/\d/.test(MEMORIES_PILL_LABEL + CONTENTS_HINT), 'no count in the name or the hint');
});

test('CPB5: the sheet is as it was: MemoriesMenu is not touched by the pill and the screen still opens it from the store\'s open', () => {
  const menu = elements(SCREEN).find((e) => e.tag === 'MemoriesMenu');
  assert.ok(menu, 'the screen draws MemoriesMenu');
  assert.match(menu!.attrs.open, /menuOpen/, 'open is the store\'s');
  assert.match(SCREEN, /const menuOpen = useStore\(memoriesContents\.store/);
});

test('CPB7: the page\'s band stays unfocused while the sheet is up, as before, so a press on the pill changes nothing but the sheet', () => {
  assert.match(SCREEN, /const bandFocused = [^;]*!menuOpen;/);
  assert.match(SCREEN, /const setMenuOpen = /);
});

test('contents-pill audit 1: the chevron is drawn for the eye only: hidden from a screen reader, so the five pills\' names are bare words in every state', () => {
  const wrap = elements(BAR).find((e) => e.tag === 'View' && /styles\.chevron/.test(e.attrs.style ?? ''));
  assert.ok(wrap, 'the glyph sits in its own view');
  assert.ok('aria-hidden' in wrap!.attrs, 'aria-hidden on the web (a glyph is text there, and a tab\'s name is its text)');
  assert.ok('accessibilityElementsHidden' in wrap!.attrs, 'iOS: its elements hidden');
  assert.match(wrap!.attrs.importantForAccessibility ?? '', /no-hide-descendants/, 'Android: hidden with its descendants');
  const icon = elements(BAR).find((e) => e.tag === 'Icon');
  assert.ok(icon && !/accessibilityLabel/.test(JSON.stringify(icon.attrs)), 'the glyph has no name of its own');
});

test('contents-pill audit 2: the chevron\'s box has a fixed width and height, so the pills do not reflow when the icon font arrives', () => {
  const rule = styleRule(BAR, 'chevron') ?? '';
  assert.match(rule, /width:\s*\d+/, 'a fixed width');
  assert.match(rule, /height:\s*\d+/, 'a fixed height');
  const icon = elements(BAR).find((e) => e.tag === 'Icon');
  assert.match(icon?.attrs.size ?? '', /^\{?\s*14\s*\}?$/, 'the glyph is the size the box holds');
});
