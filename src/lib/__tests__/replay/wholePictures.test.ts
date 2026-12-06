/// <reference types="node" />
// specs/whole-pictures WF1-WF8 (G25): the replay shows every photo whole. Written before the code; each failed until its wiring landed.
// The screens are not importable by `npm test` (React Native), so each reads the syntax tree of the file it names, the way
// `videoLoading.test.ts` does, and holds the numbers from core; what a person sees is the `replay` and `stacks` journeys' (WF8).
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import ts from 'typescript';
import { gridLayout, rowShare } from '../../ceremony/grid';
import { cardSize, PICTURE, STACK } from '../../ceremony/room';
import { at, cap, frameAt, overlaysOf, PHONE, planOf, walkOf } from './walks';
import type { Faced } from '../../moment';
import type { TracePoint } from '../../types';

const ROOT = join(__dirname, '../../../..');
const read = (rel: string) => readFileSync(join(ROOT, rel), 'utf8');
const CARDS = read('src/components/ceremony/Cards.tsx');
const STILL = read('src/components/ceremony/Still.tsx');
const GRID = read('src/components/ceremony/Grid.tsx');
const PICTURES = read('src/components/ceremony/Pictures.tsx');
const STACKS = read('src/components/ceremony/Stack.tsx');
const MOMENT_PICTURE = read('src/components/chronicle/MomentPicture.tsx');

const parse = (src: string) => ts.createSourceFile('x.tsx', src, ts.ScriptTarget.ES2022, true, ts.ScriptKind.TSX);
const walk = (n: ts.Node, visit: (n: ts.Node) => void) => {
  visit(n);
  n.forEachChild((c) => walk(c, visit));
};
/** Every JSX element (open or self-closing) of a source, with its tag and its attributes as written (name -> text of its value). */
const elements = (src: string): { tag: string; attrs: Record<string, string>; text: string }[] => {
  const out: { tag: string; attrs: Record<string, string>; text: string }[] = [];
  walk(parse(src), (n) => {
    if (!(ts.isJsxSelfClosingElement(n) || ts.isJsxOpeningElement(n))) return;
    const attrs: Record<string, string> = {};
    for (const a of n.attributes.properties) {
      if (ts.isJsxAttribute(a)) attrs[a.name.getText()] = a.initializer ? a.initializer.getText() : 'true';
      else attrs[`...${a.getText()}`] = '';
    }
    out.push({ tag: n.tagName.getText(), attrs, text: n.getText() });
  });
  return out;
};
/** The text of a function or component declaration by name, or ''. */
const decl = (src: string, name: string): string => {
  let out = '';
  walk(parse(src), (n) => {
    if (ts.isFunctionDeclaration(n) && n.name?.text === name) out = n.getText();
  });
  return out;
};
const fitOf = (e: { attrs: Record<string, string> }) => e.attrs.fit?.replace(/^\{?['"]?|['"]?\}?$/g, '');

test('WF1: a photo\'s card shows the whole photo: a contain fit in the same picture box, centred on the card\'s own grey', () => {
  const photo = elements(decl(CARDS, 'MomentCard')).filter((e) => e.tag === 'Picture');
  assert.equal(photo.length, 1, 'the unedited photo\'s picture');
  assert.equal(fitOf(photo[0]), 'contain');
  // The box keeps its size and its ground: 243.4 x 296 at 390 px, on theme.line, clipped.
  const { w, imgH } = cardSize(PHONE);
  assert.ok(Math.abs(w - 14 - 243.4) < 0.1 && Math.abs(imgH - 296) < 0.1, `the box at 390 px is ${w - 14} x ${imgH}`);
  assert.match(CARDS, /media:\s*\{[^}]*overflow:\s*'hidden'[^}]*backgroundColor:\s*theme\.line/);
});

/** A photo's drift over its hold, from the plan, one value per 40 ms. */
function driftOf() {
  const { story } = walkOf([], (fixes: TracePoint[]): Faced[] => [cap('photo', fixes[43].t, at(300))]);
  const p = planOf(story);
  const cards = p.cards as unknown as { t0: number; t1: number; capture: Faced }[];
  const { t0, t1 } = cards.find((c) => c.capture.kind === 'photo')!;
  const out: number[] = [];
  for (let ms = t0; ms < t1; ms += 40) out.push(((overlaysOf(frameAt(p, ms), 'card')[0] as unknown as { drift?: number })?.drift) ?? 0);
  return out;
}

test('WF1b: a photo is whole at the end of its drift: the scale never goes above 1, starts at 0.97, rises across the hold and ends at exactly 1', () => {
  const d = driftOf();
  assert.ok(d.length > 20);
  for (const v of d) assert.ok(1 + v <= 1 + 1e-9 && 1 + v >= 0.97 - 1e-9, `scale ${1 + v}`);
  assert.ok(1 + d[0] < 0.972, `it starts at ${1 + d[0]}`);
  assert.ok(1 + d[d.length - 1] > 0.998, `it ends at ${1 + d[d.length - 1]}`);
  // RC36, "never looks frozen": it moves across the whole hold, never backwards.
  for (let k = 1; k < d.length; k++) assert.ok(d[k] >= d[k - 1] - 1e-12, `it went back at ${k}`);
  assert.ok(new Set(d.map((v) => v.toFixed(5))).size >= d.length * 0.8, 'it changes across the hold');
  // The largest scale leaves a 4:3 photo's contain rect inside its box (243.4 wide at 390 px): 243.4 x 182.6, scaled by at most 1.
  const { w, imgH } = cardSize(PHONE);
  const box = { w: w - 14, h: imgH };
  const k = Math.min(box.w / 4, box.h / 3);
  const shown = { w: 4 * k * Math.max(...d.map((v) => 1 + v)), h: 3 * k * Math.max(...d.map((v) => 1 + v)) };
  assert.ok(shown.w <= box.w + 1e-9 && shown.h <= box.h + 1e-9);
  // The view keeps `1 + drift` and reads no rhythm token.
  assert.match(CARDS, /scale: 1 \+ \(now\.drift \?\? 0\)/);
  assert.doesNotMatch(CARDS, /REPLAY_RHYTHM/);
});

test('WF2: an edited photo\'s card shows its edited shape whole: placed at fitRect of the edited size, no coverRect left', () => {
  assert.doesNotMatch(CARDS, /coverRect/);
  assert.match(CARDS, /import \{[^}]*\bfitRect\b[^}]*\} from '\.\.\/edit\/EditedPhoto'/);
  const photo = decl(CARDS, 'CardPhoto');
  assert.match(photo, /fitRect\(\s*\{\s*width,\s*height\s*\},\s*editedSize\(/);
  assert.match(photo, /left:\s*r\.x/);
  assert.match(photo, /top:\s*r\.y/);
});

test('WF3: a picture standing on the map and an entry in the stack show the whole photo on the same grey; the frames keep their sizes', () => {
  const pics = elements(STILL).filter((e) => e.tag === 'Picture');
  assert.equal(pics.length, 1);
  assert.equal(fitOf(pics[0]), 'contain');
  assert.equal(PICTURE.size, 36);
  assert.deepEqual([STACK.w, STACK.h], [44, 50]);
  for (const src of [PICTURES, STACKS]) assert.match(src, /picture:\s*\{[^}]*overflow:\s*'hidden'[^}]*backgroundColor:\s*theme\.line/);
});

test('WF4: a video\'s card and still show the whole frame: one contain fit for the player and the still, the edited video at fitRect, a video with no still keeps its tile', () => {
  assert.match(CARDS, /const VIDEO_FIT\s*=\s*'contain'/);
  const els = elements(CARDS);
  assert.ok(els.some((e) => e.tag === 'VideoView' && e.attrs.contentFit === '{VIDEO_FIT}'), 'the player reads it');
  assert.ok(els.some((e) => e.tag === 'Picture' && /video-still/.test(e.attrs.testID ?? '') && e.attrs.fit === '{VIDEO_FIT}'), 'the still reads it');
  assert.match(decl(CARDS, 'CardVideo'), /fitRect\(\s*\{\s*width,\s*height\s*\},\s*editedSize\(/);
  assert.match(STILL, /backgroundColor:\s*COLORS\.video/);
  assert.match(STILL, /name="videocam"/);
});

test('WF4c: the edited video is placed at the contain rect of its edited size (a turned video\'s portrait shape inside the box)', () => {
  const video = decl(CARDS, 'CardVideo');
  assert.match(video, /<VideoPicture[^>]*width=\{placed\.width\}[^>]*height=\{placed\.height\}/);
  assert.match(video, /left:\s*placed\.x/);
  assert.match(video, /top:\s*placed\.y/);
});

test('WF5: a moment\'s grid keeps its cells and shows each picture whole: its MomentPicture is a contain fit', () => {
  const mp = elements(GRID).filter((e) => e.tag === 'MomentPicture');
  assert.equal(mp.length, 1);
  assert.equal(fitOf(mp[0]), 'contain');
  // The cells are as they were: the closest square up to 3 x 3, a last row's shared widths, a 4 px gap, a cell's own box.
  assert.deepEqual([1, 2, 3, 4, 5, 7, 9, 12].map((n) => gridLayout(n).cols), [1, 2, 2, 2, 3, 3, 3, 3]);
  assert.deepEqual([0, 1, 2].map((i) => rowShare(3, i)), [2, 2, 1]);
  assert.match(GRID, /const GAP = 4/);
  assert.match(GRID, /style=\{\{ width: wide, height: tall \}\}/);
});

test('WF5b: a MomentPicture\'s ground comes from its fit in one place: theme.line for contain, #ebe7df for every other host', () => {
  const body = decl(MOMENT_PICTURE, 'MomentPicture');
  assert.match(body, /fit === 'contain' \? theme\.line : '#ebe7df'/);
  assert.equal((MOMENT_PICTURE.match(/#ebe7df/g) ?? []).length, 1, 'the soft ground is named once');
});

/** Every file under a folder with an extension. */
function files(dir: string, ext: RegExp, out: string[] = []): string[] {
  for (const f of readdirSync(dir)) {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) files(p, ext, out);
    else if (ext.test(f)) out.push(p);
  }
  return out;
}

test('WF6: MomentPicture\'s fit defaults to cover, and no host but the replay\'s grid passes one', () => {
  const body = decl(MOMENT_PICTURE, 'MomentPicture');
  assert.match(body, /fit\?:\s*'cover'\s*\|\s*'contain'/);
  assert.match(body, /props\.fit \?\? 'cover'/);
  const passing: string[] = [];
  for (const f of files(join(ROOT, 'src'), /\.tsx$/)) {
    if (elements(readFileSync(f, 'utf8')).some((e) => e.tag === 'MomentPicture' && 'fit' in e.attrs)) passing.push(f.replace(`${ROOT}/`, ''));
  }
  assert.deepEqual(passing, ['src/components/ceremony/Grid.tsx']);
  // Picture's own contract is unchanged: a fit, cover or contain, and the callers' own words.
  assert.match(read('src/components/Picture.tsx'), /fit: 'cover' \| 'contain'/);
});

/** What WF7 holds a source to: no blur, no filter, no tint, no ground but the allowed ones, and no words. */
export function scanPictureFile(src: string, allowedGrounds: string[]): string[] {
  const problems: string[] = [];
  if (/blurRadius|BlurView|expo-blur|backdropFilter|\bfilter\s*:/.test(src)) problems.push('a blur or a filter');
  if (/tintColor|overlayColor/.test(src)) problems.push('a tint');
  for (const m of src.matchAll(/backgroundColor:\s*([^,}\n]+?)\s*[,}\n]/g)) if (!allowedGrounds.includes(m[1].trim())) problems.push(`a ground ${m[1].trim()}`);
  return problems;
}

test('WF7: no blur, no tint, no ground behind a picture\'s bars but the card\'s grey, no new words', () => {
  // The allowed sets: the frames' own white and shadows (existing), the card's grey, G24's field and words band, the video tile and the soft ground.
  assert.deepEqual(scanPictureFile(CARDS, ['theme.surface', 'theme.line', 'theme.glass', 'theme.ink']), []);
  assert.deepEqual(scanPictureFile(STILL, ['COLORS.video']), []);
  assert.deepEqual(scanPictureFile(GRID, []), []);
  assert.deepEqual(scanPictureFile(PICTURES, ['theme.surface', 'theme.line']), []);
  assert.deepEqual(scanPictureFile(STACKS, ['theme.surface', 'theme.line']), []);
  assert.deepEqual(scanPictureFile(MOMENT_PICTURE, ["fit === 'contain' ? theme.line : '#ebe7df'"]), []);
  // The scan sees what it is for.
  assert.ok(scanPictureFile('<Image blurRadius={4} />', []).length > 0, 'a blur');
  assert.ok(scanPictureFile("<View style={{ backgroundColor: 'rgba(0,0,0,0.4)' }} />", ['theme.line']).length > 0, 'a tint');
  assert.ok(scanPictureFile('<Image tintColor="#fff" />', []).length > 0, 'a tint colour');
  // No word is added: the card keeps its four Texts (the words band, the caption, its time and "Tap for sound"), and the small pictures and the grid have none.
  assert.equal((CARDS.match(/<Text/g) ?? []).length, 4);
  for (const src of [STILL, GRID, PICTURES, STACKS, MOMENT_PICTURE]) assert.doesNotMatch(src, /<Text/);
});

test('WF8: the replay and stacks journeys read each shape\'s drawn rectangle, at 390 and 320 px', () => {
  for (const j of ['replay', 'stacks']) {
    const lines = read(`scripts/e2e/journeys/${j}.js`).split('\n');
    // A real check names WF8 in its own line; a `check.todo` of it is a stub and does not count.
    assert.ok(lines.some((l) => /^\s*check\(/.test(l) && l.includes('WF8:')), `${j} has a WF8 check`);
    assert.ok(!lines.some((l) => /check\.todo\(/.test(l) && l.includes('WF8:')), `${j}'s WF8 is real`);
  }
  // The journeys read the drawn rectangle at both widths: the replay's loop runs 390 and 320, the stacks' watches 390 and 320.
  assert.match(read('scripts/e2e/wholePictures.js'), /\[\[390, 844\], \[320, 568\]\]/);
  assert.match(read('scripts/e2e/journeys/stacks.js'), /\[\[0, 0\], \[390, 844\], \[320, 568\]\]/);
});

/** Each style key of a `StyleSheet.create({...})` in a source with the ground it names, by key (a key with none is not listed). */
function groundsByKey(src: string): Record<string, string> {
  const out: Record<string, string> = {};
  walk(parse(src), (n) => {
    if (!ts.isPropertyAssignment(n) || !ts.isObjectLiteralExpression(n.initializer)) return;
    for (const p of n.initializer.properties) {
      if (ts.isPropertyAssignment(p) && p.name.getText() === 'backgroundColor') out[n.name.getText()] = p.initializer.getText();
    }
  });
  return out;
}

test('whole-pictures audit 2: a video\'s bars are the card\'s grey by place: the ground behind a turn\'s video, the card\'s picture box and every other ground in Cards.tsx is named by its style key', () => {
  // Every ground in the card, by the style that carries it: the white frame, the picture box and a turn's layer (the bars' grounds, the card's grey), the words' band and the sound pill.
  assert.deepEqual(groundsByKey(CARDS), { card: 'theme.surface', media: 'theme.line', turn: 'theme.line', wordsBand: 'theme.glass', sound: 'theme.ink' });
  // The scan sees what it is for: a turn behind a video in white or in the ink, or a new style with a ground, is a different map.
  assert.notDeepEqual(groundsByKey(CARDS.replace(/(turn: \{[^}]*backgroundColor: )theme\.line/, '$1theme.surface')), groundsByKey(CARDS));
  assert.notDeepEqual(groundsByKey(CARDS.replace(/(turn: \{[^}]*backgroundColor: )theme\.line/, '$1theme.ink')), groundsByKey(CARDS));
  assert.notDeepEqual(groundsByKey(CARDS.replace('  fill: {', '  veil: { backgroundColor: theme.glass },\n  fill: {')), groundsByKey(CARDS));
  // The 1:1 video's check in the stacks journey asserts its bars, not only its border.
  const check = read('scripts/e2e/journeys/stacks.js').split('\n').find((l) => /^\s*check\(/.test(l) && l.includes('WF4c:'));
  assert.ok(check && /px\.bars/.test(check) && /px\.border/.test(check), 'the 1:1 video check reads the border and the bars');
});

test('whole-pictures audit 1 and 3: the journeys name them in real checks: a field never shows again once a still has loaded (the edited video\'s swap), and a plain video\'s border stands at the corners of its own rectangle', () => {
  const replay = read('scripts/e2e/journeys/replay.js').split('\n');
  for (const id of ['whole-pictures audit 1:', 'whole-pictures audit 3:']) {
    assert.ok(replay.some((l) => /^\s*check\(/.test(l) && l.includes(id)), `replay has a real check for ${id}`);
    assert.ok(!replay.some((l) => /check\.todo\(/.test(l) && l.includes(id)), `${id} is not a stub`);
  }
});

test('whole-pictures audit 1: a stand made anew (an edited video\'s view swap, the card\'s player taking over) remembers a still that has loaded, so the field never shows in a bar beside it', () => {
  const stand = decl(CARDS, 'VideoStand');
  assert.ok(stand, 'VideoStand is found');
  // The memory is a module-level set of the uris whose still has loaded, outside the stand, so a remount keeps it.
  assert.match(CARDS, /^const STILLS_LOADED = new Set<string>\(\);$/m);
  assert.doesNotMatch(stand, /new Set/, 'the memory is not made in the stand');
  // The stand reads it for `loaded` (which takes the field away) and writes it when the still loads.
  assert.match(stand, /const loaded = !!uri && \(\(seen\?\.uri === uri && seen\.ok\) \|\| STILLS_LOADED\.has\(uri\)\);/);
  assert.match(stand, /onLoad=\{\(\) => \{\s*STILLS_LOADED\.add\(uri\);\s*setSeen\(\{ uri, ok: true \}\);\s*\}\}/);
  // Shown to fail: a stand that reads only its own state, or never writes the memory, is not that.
  assert.doesNotMatch(stand.replace(' || STILLS_LOADED.has(uri)', ''), /STILLS_LOADED\.has/);
  assert.doesNotMatch(stand.replace('STILLS_LOADED.add(uri);', ''), /STILLS_LOADED\.add/);
  // The field itself is unchanged: it stands under a still that has not loaded, and comes back for one that failed.
  assert.match(stand, /\{!loaded && <Skeleton testID="media-skeleton"/);
  assert.match(stand, /const failed = !!uri && seen\?\.uri === uri && !seen\.ok;/);
});
