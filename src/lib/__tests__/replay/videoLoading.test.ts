/// <reference types="node" />
// specs/video-loading VL1-VL9 (G24): the replay's video card shows it is loading. Written before the code: each is a todo until its
// wiring lands. The decisions are unit tests over `lib/ceremony/media.ts` (core); the screens are read from the syntax tree, and what
// a person sees is the `replay` journey's (VL8).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import ts from 'typescript';
import { blend, channelGaps, firstPicture, hexRgb, movedPast, PULSE, startGaveUp, trackWait, videoStand, type PictureEvent } from '../../ceremony/media';
import { REPLAY_RHYTHM as R } from '../../motionTokens';
import { VIDEO_NOT_LOADED } from '../../quietLines';

const ROOT = join(__dirname, '../../../..');
const read = (rel: string) => readFileSync(join(ROOT, rel), 'utf8');
const CARDS = read('src/components/ceremony/Cards.tsx');
const SKELETON = read('src/components/ceremony/Skeleton.tsx');
const BUBBLES = read('src/components/ceremony/Bubbles.tsx');
const EDITED = read('src/components/edit/EditedVideo.tsx');
const WAIT = read('src/components/ceremony/useMediaWait.ts');
const UI = read('src/components/ui.tsx');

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
const themeHex = (key: string) => new RegExp(`${key}:\\s*'(#[0-9a-fA-F]{6})'`).exec(UI)?.[1] ?? '';

const WEB = true;
const PHONE = false;
const orders = (events: PictureEvent[], view: string, web: boolean) => {
  let framed: string | null = null;
  return events.map((e) => (framed = firstPicture(framed, e, view, web)));
};

test('VL1: the placeholder stands from the card\'s first frame until the first picture, never until play() is asked', () => {
  assert.deepEqual(videoStand({ shown: false, gaveUp: false }), { placeholder: true, words: false, pulse: true }, 'a fresh card');
  assert.deepEqual(orders(['play'], 'plain', WEB), [null], 'play on the web is the play() call: no picture');
  assert.deepEqual(orders(['play'], 'plain', PHONE), [null], 'play on a phone is no first picture either');
  assert.equal(videoStand({ shown: true, gaveUp: false }).placeholder, false, 'the picture is up: the placeholder goes');
  const card = decl(CARDS, 'CardVideo');
  assert.match(card, /videoStand\(/, 'the stand is drawn from the core decision');
  assert.ok(!/!started\s*&&\s*!ended/.test(card), 'no longer drawn while the player has not "started"');
});

test('VL2: with a still the placeholder is the still in the player\'s fit and never pulses; with none the field\'s tone differs from the ground at both ends and still', () => {
  const ground = hexRgb(themeHex('line'));
  const field = themeHex('bg');
  assert.equal(themeHex('line'), '#e3e0da', 'the card\'s ground');
  // Written here, as the steward asked: the dim end at least 9 levels on every channel, the pulse's span at least 8 on the largest.
  const MIN_DIM_LEVELS = 9;
  const MIN_SPAN_LEVELS = 8;
  const dim = channelGaps(blend(field, themeHex('line'), PULSE.low), ground);
  const bright = channelGaps(blend(field, themeHex('line'), PULSE.high), ground);
  const still = channelGaps(blend(field, themeHex('line'), PULSE.still), ground);
  for (const [name, gaps] of [['dim', dim], ['bright', bright], ['still', still]] as const) assert.ok(gaps.every((g) => g >= MIN_DIM_LEVELS), `${name} end differs on every channel (${gaps})`);
  assert.ok(Math.max(...bright) - Math.max(...dim) >= MIN_SPAN_LEVELS, 'the pulse spans enough to be seen');
  // The skeleton's ends are the old numbers (0087).
  assert.deepEqual([PULSE.low, PULSE.high, PULSE.still], [0.55, 1, 0.75]);
  // One fit for the player and the still.
  assert.match(CARDS, /const VIDEO_FIT\s*=\s*'cover'/, 'one constant');
  const els = elements(CARDS);
  assert.ok(els.some((e) => e.tag === 'VideoView' && e.attrs.contentFit === '{VIDEO_FIT}'), 'the player reads it');
  const still_ = els.find((e) => e.tag === 'Picture' && /video-still/.test(e.attrs.testID ?? ''));
  assert.ok(still_ && still_.attrs.fit === '{VIDEO_FIT}', 'the still reads it');
  assert.ok(!els.some((e) => e.tag === 'Skeleton' && /video-still/.test(e.text)), 'the still is not a Skeleton: it never pulses');
  assert.match(SKELETON, /still \? PULSE\.still|PULSE\.still/, 'reduce motion stands at the one tone');
});

test('VL3: the first picture is decided per event order, never at play, and no frame shows neither', () => {
  assert.deepEqual(orders(['firstFrame'], 'plain', PHONE), ['plain']);
  assert.deepEqual(orders(['play', 'firstFrame'], 'plain', PHONE), [null, 'plain'], 'play, then the picture');
  assert.deepEqual(orders(['firstFrame', 'play'], 'plain', PHONE), ['plain', 'plain'], 'the picture, then play: it stays');
  assert.deepEqual(orders(['ready'], 'plain', WEB), ['plain'], 'on the web canplay is a drawable frame');
  assert.deepEqual(orders(['ready'], 'plain', PHONE), [null], 'on a phone readyToPlay is no picture');
  assert.deepEqual(orders(['play', 'ready', 'moved'], 'plain', PHONE), [null, null, 'plain'], 'time moving is');
  assert.deepEqual(orders(['error'], 'plain', WEB), [null], 'an error is no picture');
  assert.deepEqual(orders(['ended'], 'plain', PHONE), ['plain'], 'a video that ended had shown');
  // Monotone: from the first event that shows it, never the placeholder again; and until then the placeholder is up.
  const all: PictureEvent[] = ['firstFrame', 'ready', 'play', 'moved', 'ended', 'error'];
  for (const web of [WEB, PHONE]) {
    for (const a of all) for (const b of all) for (const c of all) {
      let framed: string | null = null;
      let was = false;
      for (const e of [a, b, c]) {
        framed = firstPicture(framed, e, 'plain', web);
        const stand = videoStand({ shown: framed === 'plain', gaveUp: false });
        assert.equal(stand.placeholder, framed !== 'plain', 'exactly one of the placeholder and the picture');
        if (was) assert.equal(framed, 'plain', 'once shown, shown');
        was = framed === 'plain';
      }
    }
  }
  const card = decl(CARDS, 'CardVideo');
  assert.match(card, /onFirstFrameRender/, 'the player\'s own signal');
  assert.match(card, /statusChange/);
  assert.match(card, /timeUpdate/);
});

test('VL4: a turn\'s video and a photo\'s card show the same visible field', () => {
  const turn = elements(decl(CARDS, 'TurnVideo'));
  assert.ok(turn.some((e) => e.tag === 'VideoStand'), 'a turn whose file is not found yet draws the stand');
  assert.ok(!turn.some((e) => e.tag === 'Skeleton'), 'and no bare skeleton');
  const moment = elements(decl(CARDS, 'MomentCard'));
  const photo = moment.find((e) => e.tag === 'Skeleton');
  assert.ok(photo && photo.attrs.field, 'a photo\'s card asks for the field');
  assert.ok(moment.some((e) => e.tag === 'VideoStand'), 'a video whose file is not found yet draws the stand');
});

test('VL5: the memo\'s waveform skeleton is unchanged', () => {
  const memo = elements(BUBBLES).find((e) => e.tag === 'Skeleton');
  assert.ok(memo);
  assert.ok(!('field' in memo.attrs) && !('silent' in memo.attrs), 'the bubble asks for neither new prop');
  assert.match(SKELETON, /field \? theme\.bg : theme\.line/, 'the default layer is still theme.line');
  assert.equal(PULSE.low, 0.55);
  assert.equal(PULSE.high, 1);
  assert.match(BUBBLES, /waveSkeleton: \{ width: BARS \* 5 - 2, height: 16, marginVertical: 4, borderRadius: 4 \}/);
});

test('VL6: when the stage stops waiting for a video that showed none, the words stand; a picture takes them away', () => {
  // The same two rules mediaWait reads.
  assert.equal(startGaveUp({ started: false, waitedMs: R.mediaStartWait - 1, stalledMs: 0 }), false);
  assert.equal(startGaveUp({ started: false, waitedMs: R.mediaStartWait, stalledMs: 0 }), true, 'never started');
  assert.equal(startGaveUp({ started: true, waitedMs: 0, stalledMs: R.mediaStartWait - 1 }), false);
  assert.equal(startGaveUp({ started: true, waitedMs: 0, stalledMs: R.mediaStartWait }), true, 'started, never moved (the web\'s play event, no data)');
  // trackWait: a web video that "started" at once and never moves is given up on at mediaStartWait, as the clock stops being held.
  let book = { waited: 0, stalled: 0, lastPos: -1, last: 0 };
  const seen: { t: number; wait: boolean; gaveUp: boolean }[] = [];
  for (let t = 0; t <= 3000; t += 100) {
    const r = trackWait(book, { t, pos: 0, stopped: false, inSlot: true, slotOver: false, started: true, ended: false, planMs: t, lenMs: 5000 });
    book = r.book;
    seen.push({ t, wait: r.wait, gaveUp: r.gaveUp });
  }
  const gave = seen.find((s) => s.gaveUp);
  const heldAt = seen.findIndex((s) => s.wait);
  assert.ok(heldAt >= 0, 'the stage held the clock for it first');
  const freed = seen.slice(heldAt).find((s) => !s.wait);
  assert.ok(gave && freed, 'it gives up and stops being waited for');
  assert.equal(gave.t, freed.t, 'the words and the clock\'s release are the one moment: the clock is held no longer than before');
  assert.ok(gave.t >= R.mediaStartWait && gave.t <= R.mediaStartWait + 200, `at about mediaStartWait (${gave.t})`);
  assert.ok(seen.filter((s) => s.t < gave.t).every((s) => !s.gaveUp), 'never before');
  // Outside the slot, or ended, or moving: no give-up.
  const idle = trackWait({ waited: 9000, stalled: 9000, lastPos: 0, last: 0 }, { t: 100, pos: 0, stopped: false, inSlot: false, slotOver: false, started: true, ended: false, planMs: 0, lenMs: 5000 });
  assert.equal(idle.gaveUp, false, 'not in its slot');
  const moving = trackWait({ waited: 0, stalled: 1900, lastPos: 0, last: 0 }, { t: 100, pos: 400, stopped: false, inSlot: true, slotOver: false, started: true, ended: false, planMs: 400, lenMs: 5000 });
  assert.equal(moving.gaveUp, false, 'a video that moves again is no longer given up on');
  // The stand: words only while no picture and given up; a picture takes them away; the pulse stops.
  assert.deepEqual(videoStand({ shown: false, gaveUp: true }), { placeholder: true, words: true, pulse: false });
  assert.deepEqual(videoStand({ shown: true, gaveUp: true }), { placeholder: false, words: false, pulse: false });
  // The words: plain, true of a slow video as of a broken one (decision 0289).
  assert.equal(VIDEO_NOT_LOADED, 'This video has not loaded');
  assert.ok(!/\d|!|sorry|please|unfortunately|error|failed/i.test(VIDEO_NOT_LOADED), 'no digit, cheer, apology or alarm');
  const els = elements(decl(CARDS, 'VideoStand'));
  assert.ok(els.some((e) => e.tag === 'Text' && /VIDEO_NOT_LOADED|words/.test(e.text)), 'the words are drawn');
  assert.match(CARDS, /words:\s*\{[^}]*color:\s*theme\.muted/, 'in the muted ink');
  assert.ok(!/words:\s*\{[^}]*theme\.accent/.test(CARDS), 'no accent');
  assert.match(WAIT, /onGaveUp/, 'the card hears the stage\'s give-up through the hook');
  // trackWait's wait is as before for the memo: unchanged tests in ceremony.test.ts hold mediaWait itself.
});

test('VL7: the placeholder is named Loading and the words name themselves; the card\'s own name is as before', () => {
  const stand = decl(CARDS, 'VideoStand');
  assert.match(stand, /accessibilityLabel=\{[^}]*VIDEO_NOT_LOADED[^}]*'Loading'|accessibilityLabel=\{[^}]*'Loading'[^}]*VIDEO_NOT_LOADED/, 'Loading, or the words when they stand');
  assert.match(stand, /accessibilityState=\{\{\s*busy/, 'busy while it loads');
  const inner = elements(stand).find((e) => e.tag === 'Skeleton');
  assert.ok(inner && inner.attrs.silent, 'the field inside speaks through the stand\'s root, not twice');
  assert.match(SKELETON, /accessibilityLabel=\{silent \? undefined : 'Loading'\}|silent/, 'a silent skeleton has no name');
  assert.match(CARDS, /accessibilityLabel=\{`\$\{label\}, \$\{timeOf\(o\.capture\.t\)\}`\}/, 'the card\'s name and time are as before');
});

test('VL9: a view swap after the first picture puts the placeholder back until the new view\'s picture', () => {
  // The plain view drew the first picture, then the size was read and VideoPicture took over: framed names 'plain', the view is 'picture'.
  let framed: string | null = firstPicture(null, 'firstFrame', 'plain', PHONE);
  assert.equal(framed, 'plain');
  assert.notEqual(framed, 'picture', 'the picture view has shown nothing: the placeholder is back');
  // A late event of the view that has gone counts for nothing for the new one.
  framed = firstPicture(framed, 'firstFrame', 'plain', PHONE);
  assert.notEqual(framed, 'picture');
  // The new view's own first frame (the new prop) shows it, on the web and on a phone.
  assert.equal(firstPicture(framed, 'firstFrame', 'picture', PHONE), 'picture');
  assert.equal(firstPicture(framed, 'firstFrame', 'picture', WEB), 'picture');
  // The player's own events after a swap: on the web a late one from the tag that has gone must not show the new, blank tag (the
  // journey heard `canplay` a millisecond after the swap), so only the new view's first frame does; on a phone the new view
  // attaches to a player that is already drawing and may hear no first frame of its own, so time moving shows it.
  assert.equal(firstPicture(framed, 'ready', 'picture', WEB), 'plain', 'a late canplay of the old tag shows nothing of the new');
  assert.equal(firstPicture(framed, 'moved', 'picture', WEB), 'plain', 'nor a late time update');
  assert.equal(firstPicture(framed, 'moved', 'picture', PHONE), 'picture', 'on a phone time moving is the new view drawing');
  assert.equal(firstPicture(framed, 'ready', 'picture', PHONE), 'plain', 'on a phone ready is nothing');
  assert.equal(firstPicture(null, 'ready', 'plain', WEB), 'plain', 'the first picture on the web may be told by canplay');
  // A trimmed video's time reads where its kept part starts before any metadata: that is no movement.
  assert.equal(movedPast(12, 12), false);
  assert.equal(movedPast(12.0001, 12), true);
  assert.equal(movedPast(0, 0), false);
  // Wiring: each view's first-frame callback is a literal view name over a stable setter (the web keeps the first render's), the card
  // starts from readyToPlay on the web only, and VideoPicture hands its own through the new optional prop.
  const els = elements(CARDS);
  assert.ok(els.some((e) => e.tag === 'VideoView' && /^\{\(\) => setFramed\(\(f\) => firstPicture\(f, 'firstFrame', 'plain', WEB\)\)\}$/.test(e.attrs.onFirstFrameRender ?? '')), 'the plain view\'s');
  assert.ok(els.some((e) => e.tag === 'VideoPicture' && /^\{\(\) => setFramed\(\(f\) => firstPicture\(f, 'firstFrame', 'picture', WEB\)\)\}$/.test(e.attrs.onFirstFrame ?? '')), 'the picture view\'s');
  assert.match(decl(CARDS, 'CardVideo'), /player\.status === 'readyToPlay'/, 'initialised from the player\'s status');
  assert.match(EDITED, /onFirstFrame\?: \(\) => void/, 'VideoPicture takes the optional prop');
  assert.match(EDITED, /onFirstFrameRender=\{props\.onFirstFrame\}/, 'and hands it to its VideoView');
  const editor = read('src/components/edit/MediaEditor.tsx');
  assert.ok(!/onFirstFrame/.test(editor), 'the media editor passes none: its behaviour is unchanged');
  assert.match(decl(CARDS, 'CardVideo'), /movedPast\(/, 'a strict move, past where the kept part starts');
});
