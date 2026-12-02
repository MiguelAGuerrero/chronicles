/// <reference types="node" />
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { WALK_READ } from '../../../components/map/types';
import { LAYERS, noteParts, type LayerDef } from '../../layers/registry';
import { readEdgeSample } from '../../walk/hatch';

// T71 (the owner's yes in person, 2026-12-02, "Yes, add the sample (Recommended)"): the read's edge is a dashed line on
// the map and was named only in the end of the layer's note. A short sample of it, drawn from the map's own look
// (`WALK_READ`), stands in the note before its clause "the dashed line is as far as it has read": a sample, not a new
// row, no number; a screen reader hears the note once. Written before the code.

const SRC = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const read = (...p: string[]) => readFileSync(join(SRC, ...p), 'utf8');
/** The sample component's own source: from its declaration to the end of the file. */
const sampleSource = (file: string) => {
  const at = file.indexOf('export function ReadEdgeSample');
  assert.ok(at > 0, 'the component is declared in HatchSwatch.tsx, beside the swatch');
  return file.slice(at);
};
const walk = () => LAYERS.find((l) => l.id === 'walkability')!;

test('tend walkability T71: the sample takes its colour, width and dash from the look it is given, and never a copied value', () => {
  // A look no constant of the app holds: an implementation that copies WALK_READ's values fails on it.
  const odd = { color: '#a1b2c3', widthPx: 3, dash: [2, 1] as const };
  const s = readEdgeSample(odd);
  assert.equal(s.stroke, '#a1b2c3');
  assert.equal(s.strokeWidth, 3);
  // MapLibre's `line-dasharray` is in line widths: 2 and 1 at 3 px are 6 px on and 3 px off on the screen.
  assert.deepEqual(s.dashPx, [6, 3]);
  assert.equal(s.strokeDasharray, '6 3');
  // And the map's own look gives the map's own dash on the screen: 2.5 px on, 2.5 off at 1.25 px.
  const m = readEdgeSample(WALK_READ);
  assert.equal(m.stroke, WALK_READ.color);
  assert.equal(m.strokeWidth, WALK_READ.widthPx);
  assert.deepEqual(m.dashPx, [WALK_READ.dash[0] * WALK_READ.widthPx, WALK_READ.dash[1] * WALK_READ.widthPx]);
  // A look changed in place is followed: nothing is read once and kept.
  const changed = { ...WALK_READ, color: '#102030', dash: [4, 4] as const };
  assert.equal(readEdgeSample(changed).stroke, '#102030');
  assert.deepEqual(readEdgeSample(changed).dashPx, [4 * WALK_READ.widthPx, 4 * WALK_READ.widthPx]);
});

test('tend walkability T71: the sample is whole dashes, begins and ends on a dash, short, and sits mid-height of its box', () => {
  for (const look of [WALK_READ, { color: '#000000', widthPx: 3, dash: [2, 1] as const }, { color: '#000000', widthPx: 1, dash: [5, 3] as const }]) {
    const s = readEdgeSample(look);
    const [on, off] = s.dashPx;
    assert.ok(on > 0 && off > 0);
    assert.equal(s.width, 6 * (on + off) - off, 'six dashes: the last is a dash, not a gap');
    assert.equal(s.x1, 0);
    assert.equal(s.x2, s.width);
    assert.equal(s.y, s.height / 2, 'the line runs through the middle of its box');
    assert.ok(s.boxWidth >= s.width, 'the box holds the line');
  }
  const s = readEdgeSample(WALK_READ);
  assert.ok(s.width >= 24 && s.width <= 32, `short, as a legend's sample is (${s.width} px)`);
  assert.ok(s.height <= 16, 'no taller than the note\'s line');
  assert.ok(s.boxWidth - s.width >= 3, 'a gap after the line, so the words do not touch it');
});

test('tend walkability T71: a look with no dash, or a dash that is not an on and an off, gives a solid line and not a broken one', () => {
  for (const dash of [[], [3], [0, 0], [2, 0]] as number[][]) {
    const s = readEdgeSample({ color: '#123456', widthPx: 1.25, dash });
    assert.equal(s.strokeDasharray, undefined, `[${dash}] is solid`);
    assert.ok(s.width > 0 && Number.isFinite(s.width));
    assert.equal(s.stroke, '#123456');
  }
});

test('tend walkability T71: the component draws the sample from WALK_READ itself: no colour, width or dash written in it', () => {
  const file = read('components', 'HatchSwatch.tsx');
  assert.match(file, /import \{[^}]*\bWALK_READ\b[^}]*\} from '\.\/map\/types'/, 'the map\'s own look');
  const src = sampleSource(file);
  assert.match(src, /readEdgeSample\(WALK_READ\b/, 'the sample is made from it');
  assert.doesNotMatch(src, /#[0-9a-fA-F]{3,8}\b/, 'no colour literal');
  assert.doesNotMatch(src, /strokeDasharray=(?!\{s\.)/, 'a dash only from the sample');
  assert.doesNotMatch(src, /strokeWidth=(?!\{s\.)/, 'a width only from the sample');
  assert.doesNotMatch(src, /\bstroke=(?!\{s\.)/, 'a colour only from the sample');
  assert.match(src, /strokeDasharray=\{s\.strokeDasharray\}/);
});

test('tend walkability T71: the sample is decorative: hidden from a screen reader, so the note is heard once', () => {
  const src = sampleSource(read('components', 'HatchSwatch.tsx'));
  assert.match(src, /accessibilityElementsHidden/, 'iOS');
  assert.match(src, /importantForAccessibility="no-hide-descendants"/, 'Android');
  assert.match(src, /aria-hidden/, 'web');
  assert.doesNotMatch(src, /accessibilityLabel|aria-label|<Text/, 'no name, no words of its own');
});

test('tend walkability T71: the note keeps every word and the clause is named once, last, in the registry', () => {
  const w = walk();
  assert.equal(w.noteSample, 'the dashed line is as far as it has read');
  assert.equal(w.note?.indexOf(w.noteSample!), w.note!.lastIndexOf(w.noteSample!), 'once');
  assert.equal(w.note?.endsWith(`${w.noteSample}.`), true, 'last');
  assert.deepEqual(w.legend.map((r) => r.key), ['car'], 'a sample, not a new row');
  assert.doesNotMatch(w.note ?? '', /\d/, 'no number');
  const sampled = LAYERS.filter((l) => l.noteSample);
  assert.deepEqual(sampled.map((l) => l.id), ['walkability'], 'no other layer is given one');
});

test('tend walkability T71: the note splits before its clause and puts back together word for word', () => {
  const w = walk();
  const p = noteParts(w)!;
  assert.ok(p);
  assert.equal(p.before + p.after, w.note, 'no word lost, none added');
  assert.match(p.before, /not read yet; $/, 'the sample comes after the semicolon and its space');
  assert.equal(p.after, 'the dashed line is as far as it has read.');
  // Failing inputs: a layer with no sample, a clause the note does not hold, and no note at all, draw the note as it is.
  const plain: LayerDef = { ...w, noteSample: undefined };
  assert.equal(noteParts(plain), null);
  assert.equal(noteParts({ ...w, noteSample: 'a clause the note lacks' }), null);
  assert.equal(noteParts({ ...w, note: undefined }), null);
  assert.equal(noteParts({ ...w, noteSample: '' }), null);
});

test('tend walkability T71: the key draws the sample inside the note\'s own text, before the clause, from the registry', () => {
  const src = read('components', 'LayersControl.tsx');
  assert.match(src, /import \{[^}]*\bReadEdgeSample\b[^}]*\} from '\.\/HatchSwatch'/);
  assert.match(src, /noteParts\(l\)/, 'split by the registry\'s own words');
  // One Text holds the note (heard once): the sample is a child of it, between the two parts.
  const at = src.indexOf('testID={`layer-note-${l.id}`}');
  assert.ok(at > 0);
  const text = src.slice(at, src.indexOf('</Text>', at));
  assert.match(text, /\{parts\.before\}<ReadEdgeSample[^>]*\/>(\{`\\u2060\$\{parts\.after\}`\}|\{parts\.after\})/);
  // The Layers panel's own status line takes no sample (the key is where the legend is).
  const panel = src.slice(src.indexOf('layer-status-'));
  assert.doesNotMatch(panel.slice(0, 300), /ReadEdgeSample/);
});

test('tend walkability audit 4: the key binds the sample to the first word of its clause with a word joiner, in the view, so the note stays the owner\'s words', () => {
  // Auditor 1 and the ux-reviewer's ux 1 of tend walkability T71: between the sample's box and "the" there was no joiner, so a wrap could end a
  // line on the sample and leave it apart from the words it stands for.
  const src = read('components', 'LayersControl.tsx');
  assert.match(src, /<ReadEdgeSample[^>]*\/>\{`\\u2060\$\{parts\.after\}`\}/, 'the word joiner (U+2060) between the box and the clause');
  // In the view only: the registry's note is the owner's words, byte for byte, with no invisible character in it.
  const w = walk();
  assert.doesNotMatch(w.note ?? '', /[\u2060\u00a0\u200b]/);
  const p = noteParts(w)!;
  assert.equal(p.before + p.after, w.note);
  assert.doesNotMatch(p.after, /^[\u2060\u00a0\u200b]/);
});
