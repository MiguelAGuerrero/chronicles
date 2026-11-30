// Pins (specs/pins, PN27): the decision that amends 0121 says what the reading is not. It is read, not trusted.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';

const DECISIONS = join(__dirname, '..', '..', '..', '..', 'docs', 'decisions');
/** 0274's text as the owner accepted it on Nov 27, up to where an addendum may begin (sha-256). */
const ORIGINAL_0274 = '8dc3a006b53bbcda6e5e0c0d85cce3eb2c87e0e21dac13fd9179bf1c2fedf208';
const MARK = '\n## Addendum (2026-11-28)';

const decisionFile = () => readdirSync(DECISIONS).find((n) => /^0277-.*\.md$/.test(n));

test('PN27 the decision exists and is listed in the decisions README', () => {
  const name = decisionFile();
  assert.ok(name, 'docs/decisions/0277-*.md');
  assert.ok(readFileSync(join(DECISIONS, 'README.md'), 'utf8').includes(`[0277](${name})`), 'linked in README.md');
});

test('PN27 (a) 0274 is cited by a dated addendum and its own text is unchanged', () => {
  const text = readFileSync(join(DECISIONS, '0274-a-far-outing-starts-with-the-drive.md'), 'utf8');
  const at = text.indexOf(MARK);
  assert.ok(at > 0, 'an addendum dated 2026-11-28 is appended');
  const before = text.slice(0, at);
  const hash = (s: string) => createHash('sha256').update(s).digest('hex');
  assert.ok(hash(before) === ORIGINAL_0274 || hash(`${before}\n`) === ORIGINAL_0274 || hash(before.replace(/\n+$/, '\n')) === ORIGINAL_0274, 'the original text is byte-for-byte what it was');
  const d = readFileSync(join(DECISIONS, decisionFile() ?? 'missing'), 'utf8');
  assert.ok(/addendum/i.test(d) && !/read as this record/i.test(d), 'the decision says addendum and does not rewrite 0274\'s citation');
});

test('PN27 (b) it quotes only owner words the session recorded', () => {
  const d = readFileSync(join(DECISIONS, decisionFile() ?? 'missing'), 'utf8');
  assert.ok(d.includes('I think a waypoint has been misinterpreted'));
  assert.ok(d.includes('there are cases where I would want to pin certain locations on the map'));
  assert.ok(!/"a waypoint has been misinterpreted/.test(d), 'not the compressed line');
});

test('PN27 (c) "a list to work through" stays refused', () => {
  const d = readFileSync(join(DECISIONS, decisionFile() ?? 'missing'), 'utf8');
  assert.ok(/a list to work through[^.]*stays refused/i.test(d));
});

test('PN27 (d) the Earn reading is this feature\'s alone and extends to no later saved or favourited place', () => {
  const d = readFileSync(join(DECISIONS, decisionFile() ?? 'missing'), 'utf8');
  assert.ok(/this feature's alone/i.test(d));
  assert.ok(/does not extend to any later saved or favourited place/i.test(d));
  for (const w of ['lookup in "Where to?"', 'a list', 'a pin made from a place', 'its own verb through the gate']) assert.ok(d.includes(w), w);
});

test('pins audit 6 PRODUCT.md does not call the built mark "the next step", and decision 0277 records the owner\'s approval of candidate A', { todo: 'test first' }, () => {
  const root = join(__dirname, '..', '..', '..', '..');
  const product = readFileSync(join(root, 'docs/PRODUCT.md'), 'utf8');
  const bullet = product.split('\n').find((l) => /^- \*\*Pins\*\*/.test(l)) ?? '';
  assert.ok(bullet.length > 0, 'the Pins bullet exists');
  assert.ok(existsSync(join(root, 'src/components/MyPinView.tsx')), 'the mark is built');
  assert.doesNotMatch(bullet, /next step/, 'a built mark is not "the next step"');
  const decision = readdirSync(join(root, 'docs/decisions')).find((f) => f.startsWith('0277-')) ?? '';
  assert.match(readFileSync(join(root, 'docs/decisions', decision), 'utf8'), /candidate A/, 'the approval is recorded');
});

test('pins audit 7 the my-pins feature says its Earn is thin and not a precedent, as the next /vision will read it', { todo: 'test first' }, () => {
  const root = join(__dirname, '..', '..', '..', '..');
  const s = readFileSync(join(root, 'scripts/features.js'), 'utf8');
  const at = s.indexOf("name: 'my-pins'");
  const entry = s.slice(at, s.indexOf('},', at));
  assert.match(entry, /thin/);
  assert.match(entry, /not a precedent/);
});
