/// <reference types="node" />
// specs/video-loading VL1-VL9 (G24): the replay's video card shows it is loading. Written before the code: each is a todo until its
// wiring lands. The decisions are unit tests over `lib/ceremony/media.ts` (core); the screens are read from the syntax tree, and what
// a person sees is the `replay` journey's (VL8).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import ts from 'typescript';
import { blend, channelGaps, FIELD_PULSE, firstPicture, hexRgb, movedPast, PULSE, startGaveUp, tagDrawn, timeUpdateSeconds, trackWait, videoStand, type PictureEvent } from '../../ceremony/media';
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
  assert.match(card, /stand\.placeholder\s*&&\s*<VideoStand/, 'the stand stands while the decision says so');
  assert.ok(!/\{[^{}]*\b(started|ended)\b[^{}]*&&\s*<(VideoStand|Skeleton)/.test(card), 'and not while the player has not "started" (the web\'s play event comes before any data)');
});

test('VL2: with a still the placeholder is the still in the player\'s fit and never pulses; with none the field\'s tone differs from the ground at both ends and still', () => {
  // The field's tones are held against the card's white frame by `video-loading audit 5`; the skeleton's ends are the old numbers (0087).
  assert.deepEqual([PULSE.low, PULSE.high, PULSE.still], [0.55, 1, 0.75]);
  // One fit for the player and the still.
  // The constant's value is the owner's whole-picture call (whole-pictures WF4, decision 0287): contain, where G24 built it as cover.
  assert.match(CARDS, /const VIDEO_FIT\s*=\s*'contain'/, 'one constant');
  const els = elements(CARDS);
  assert.ok(els.some((e) => e.tag === 'VideoView' && e.attrs.contentFit === '{VIDEO_FIT}'), 'the player reads it');
  const still_ = els.find((e) => e.tag === 'Picture' && /video-still/.test(e.attrs.testID ?? ''));
  assert.ok(still_ && still_.attrs.fit === '{VIDEO_FIT}', 'the still reads it');
  assert.ok(!els.some((e) => e.tag === 'Skeleton' && /video-still/.test(e.text)), 'the still is not a Skeleton: it never pulses');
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
  assert.match(SKELETON, /field \? theme\.edge : theme\.line/, 'the default layer is still theme.line');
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
  assert.match(CARDS, /words:\s*\{[^}]*color:\s*theme\.ink/, 'in the ink: the muted ink is under 4.5:1 on the field (video-loading audit 5)');
  assert.ok(!/words:\s*\{[^}]*theme\.accent/.test(CARDS), 'no accent');
  assert.match(WAIT, /onGaveUp\?:/, 'the hook offers it');
  // trackWait's wait is as before for the memo: unchanged tests in ceremony.test.ts hold mediaWait itself.
});

test('VL7: the placeholder is named Loading and the words name themselves; the card\'s own name is as before', () => {
  const stand = decl(CARDS, 'VideoStand');
  assert.match(stand, /accessibilityLabel=\{stand\.words \? VIDEO_NOT_LOADED : 'Loading'\}/, 'Loading, or the words when they stand');
  assert.match(stand, /accessibilityState=\{\{\s*busy/, 'busy while it loads');
  const inner = elements(stand).find((e) => e.tag === 'Skeleton');
  assert.ok(inner && inner.attrs.silent, 'the field inside speaks through the stand\'s root, not twice');
  assert.match(SKELETON, /accessibilityLabel=\{silent \? undefined : 'Loading'\}/, 'a silent skeleton has no name');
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

// ---- The diff review (video-loading audit 1-5): each written before its fix, a todo until the fix lands. ----

/** The argument texts of every call to `name` in a source. */
const callsOf = (src: string, name: string): string[] => {
  const out: string[] = [];
  walk(parse(src), (n) => {
    if (ts.isCallExpression(n) && n.expression.getText() === name) out.push(n.arguments.map((a) => a.getText()).join(', '));
  });
  return out;
};
/** The right-hand texts of every assignment to `.<prop>` in a source. */
const assignedTo = (src: string, prop: string): string[] => {
  const out: string[] = [];
  walk(parse(src), (n) => {
    if (ts.isBinaryExpression(n) && n.operatorToken.kind === ts.SyntaxKind.EqualsToken && n.left.getText().endsWith(`.${prop}`)) out.push(n.right.getText());
  });
  return out;
};

test('video-loading audit 1: a card video asks for time updates only where they are read, and lets the timer go with the card', () => {
  // expo-video's web player starts a setInterval for them and never clears it on release: one leaked 10 Hz timer a watched video (measured).
  assert.equal(timeUpdateSeconds(true, true), 0.1, 'a trimmed video ends by it (ME15)');
  assert.equal(timeUpdateSeconds(false, true), 0, 'an untrimmed video on the web reads none: the first frame and canplay tell its picture');
  assert.equal(timeUpdateSeconds(false, false), 0.1, 'on a phone time moving is the fallback for the first picture');
  assert.equal(timeUpdateSeconds(true, false), 0.1);
  const card = decl(CARDS, 'CardVideo');
  assert.ok(assignedTo(card, 'timeUpdateEventInterval').some((r) => /^timeUpdateSeconds\(/.test(r)), 'set from the decision');
  assert.ok(!assignedTo(card, 'timeUpdateEventInterval').some((r) => r === '0.1'), 'never unconditionally');
  assert.ok(assignedTo(card, 'timeUpdateEventInterval').some((r) => r === '0'), 'and set back to 0 when the card goes (the web clears its timer on 0)');
  // Shown to fail: the first draft, and a card with no clean-up.
  const first = card.replace(/p\.timeUpdateEventInterval = timeUpdateSeconds\([^;]*\);/, 'p.timeUpdateEventInterval = 0.1;');
  assert.ok(assignedTo(first, 'timeUpdateEventInterval').some((r) => r === '0.1'), 'the scan sees an unconditional 0.1');
  assert.ok(!assignedTo(card.replace(/timeUpdateEventInterval = 0;/, ''), 'timeUpdateEventInterval').some((r) => r === '0'), 'and a missing clean-up');
});

test('video-loading audit 2: after a web swap a drawn new tag takes the placeholder off, a gone or blank one never', () => {
  assert.equal(tagDrawn({ isConnected: true, readyState: 4, videoWidth: 160 }), true);
  assert.equal(tagDrawn({ isConnected: true, readyState: 0, videoWidth: 0 }), false, 'a new tag blank until its own load');
  assert.equal(tagDrawn({ isConnected: false, readyState: 4, videoWidth: 160 }), false, 'a tag that has gone (its late events count for nothing)');
  assert.equal(tagDrawn({ isConnected: true, readyState: 2, videoWidth: 0 }), false, 'no picture yet');
  const card = decl(CARDS, 'CardVideo');
  assert.ok(callsOf(card, 'tagDrawn').length >= 2, 'read on the tag a loadeddata names and on the tag standing now');
  assert.match(card, /addEventListener\('loadeddata'/, 'the card hears its own tags load, whatever the player\'s listener missed');
  assert.match(card, /removeEventListener\('loadeddata'/, 'and stops hearing');
  assert.match(card, /requestAnimationFrame/, 'and looks once at the tag that is already standing, from a callback');
});

test('video-loading audit 3: a still that has not loaded stands over the field, and one that fails gives it back', () => {
  const stand = decl(CARDS, 'VideoStand');
  const still = elements(stand).find((e) => e.tag === 'Picture' && /video-still/.test(e.attrs.testID ?? ''));
  assert.ok(still && still.attrs.onLoad && still.attrs.onError, 'the still hears its load and its failure');
  const field = elements(stand).find((e) => e.tag === 'Skeleton');
  assert.ok(field, 'the field');
  assert.ok(!/\buri\s*\?[^:]*<Skeleton/.test(stand.replace(/\s+/g, ' ')) || /loaded/.test(stand), 'it is shown by what the still has done, not only by there being no uri');
  assert.match(stand, /loaded/, 'the still\'s state is read');
  assert.match(stand, /failed|ok: false|\.ok\b/, 'and its failure');
  // Shown to fail: a stand whose still has neither handler.
  const bare = stand.replace(/ onLoad=\{[^}]*\}/, '').replace(/ onError=\{[^}]*\}/, '');
  assert.ok(!elements(bare).some((e) => e.tag === 'Picture' && e.attrs.onLoad && e.attrs.onError), 'the scan sees a still with none');
});

test('video-loading audit 4: the wiring scans read the calls, not words near them', () => {
  const card = decl(CARDS, 'CardVideo');
  const hands = (src: string) => callsOf(src, 'useMediaWait').some((a) => /\bonGaveUp: setGaveUp\b/.test(a));
  const reads = (src: string) => callsOf(src, 'videoStand').some((a) => /\bgaveUp\b/.test(a) && /\bshown\b/.test(a));
  const heard = (src: string, event: string) => callsOf(src, 'firstPicture').some((a) => a.includes(`'${event}'`));
  assert.ok(hands(card), 'the card hands the hook onGaveUp');
  assert.ok(reads(card), 'the stand is drawn from shown and gaveUp');
  for (const e of ['ready', 'moved', 'ended', 'firstFrame']) assert.ok(heard(card, e), `the card tells firstPicture of ${e}`);
  // Shown to fail, each on a mutated snippet.
  assert.ok(!hands(card.replace('onGaveUp: setGaveUp', 'onGaveUp: undefined')), 'a card that does not hand it');
  assert.ok(!reads(card.replace(/videoStand\(\{[^}]*\}\)/, 'videoStand({ shown: framed === view })')), 'a stand with no gaveUp');
  for (const e of ['ready', 'moved', 'ended']) assert.ok(!heard(card.split(`'${e}'`).join(`'play'`), e), `a card that never tells ${e}`);
});

test('video-loading audit 5: the field shows on the card\'s white frame at both ends of its pulse and still, and its pulse spans enough', () => {
  // Written here, as the reviews asked: against the white frame a person sees it beside, and against the ground it stands on.
  const MIN_FROM_WHITE = 40;
  const MIN_FROM_GROUND = 9;
  const MIN_SPAN = 12;
  const white = hexRgb(themeHex('surface'));
  const ground = hexRgb(themeHex('line'));
  const tone = (alpha: number) => blend(themeHex('edge'), themeHex('line'), alpha);
  for (const [name, a] of [['dim', FIELD_PULSE.low], ['bright', FIELD_PULSE.high], ['still', FIELD_PULSE.still]] as const) {
    assert.ok(channelGaps(tone(a), white).every((g) => g >= MIN_FROM_WHITE), `${name}: at least ${MIN_FROM_WHITE} levels from the white frame (${channelGaps(tone(a), white)})`);
    assert.ok(channelGaps(tone(a), ground).every((g) => g >= MIN_FROM_GROUND), `${name}: and ${MIN_FROM_GROUND} from the ground (G25's bars stand on it)`);
  }
  assert.ok(Math.max(...channelGaps(tone(FIELD_PULSE.low), tone(FIELD_PULSE.high))) >= MIN_SPAN, 'the pulse spans enough to be seen');
  assert.ok(FIELD_PULSE.low < FIELD_PULSE.still && FIELD_PULSE.still < FIELD_PULSE.high, 'reduce motion stands between the ends');
  // The words are read on the field at its brightest: 4.5:1 for 14 px text (WCAG AA).
  const lum = (c: number[]) => c.map((v) => { const x = v / 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
  const ratio = (a: number[], b: number[]) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);
  const lightest = [FIELD_PULSE.low, FIELD_PULSE.still, FIELD_PULSE.high].map(tone).sort((p, q) => lum(q) - lum(p))[0];
  assert.ok(ratio(hexRgb(themeHex('ink')), lightest) >= 4.5, 'the words in the ink read on the field');
  assert.match(SKELETON, /field \? theme\.edge : theme\.line/, 'the field is a token, the edge, at a low opacity');
  assert.match(SKELETON, /glow\.setValue\(ends\.still\)/, 'reduce motion stands at the one tone of the ends it has');
  assert.match(SKELETON, /field \? FIELD_PULSE : PULSE/, 'the memo keeps its own numbers');
});
