// @tree-wide: the expectation store (scripts/expectations.js, docs/expectations/) and the docs check that holds it
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

// Decision 0236: what a person would reasonably expect of each feature, drafted by /tend's lens 0, ratified once by
// the owner, each line naming the check that shows it. The script decides what it can, deterministically.

const ROOT = join(__dirname, '..', '..', '..', '..');
const read = (rel: string) => readFileSync(join(ROOT, rel), 'utf8');

type Entry = { id: string; n: number; status: string; date?: string; by?: string; text: string; amends?: string; check: string; grounds: string; serves?: string; answer?: string };
type Store = { feature: string; head: string; entries: Entry[]; problems: string[] };
type Draft = { text: string; check: string; grounds: string; serves?: string; amends?: string };
type Op = { store: Store; ids: string[]; problems: string[] };
type Index = { journeys: Record<string, string>; tests: Record<string, 'ok' | 'todo'> };
type RefOptions = { exists?: (p: string) => boolean; shots?: string; area?: string };
type Expectations = {
  ID: RegExp;
  parseStore(text: string, feature: string): Store;
  formatStore(store: Store): string;
  parseDraft(text: string): { lines: Draft[]; problems: string[] };
  draft(store: Store, lines: Draft[], index?: Index): Op;
  amend(store: Store, id: string, line: Draft, index?: Index): Op;
  answer(store: Store, ids: string[], o: { as: 'ratified' | 'declined'; by: string; date: string; answer: string }): Op;
  serve(store: Store, ids: string[], o: { serves: string; by: string; date: string; answer: string }): Op;
  setCheck(store: Store, id: string, check: string, index?: Index): Op;
  parseCheck(check: string): { kind: string; journey?: string; text?: string; name?: string } | null;
  indexOf(files: { journeys: Record<string, string>; tests: Record<string, string>; features?: Record<string, string[]> }): Index;
  resolveCheck(check: string, index: Index, feature?: string): 'ok' | 'pending' | 'todo' | 'missing';
  checkProblems(stores: Store[], index: Index, features: string[]): { message: string }[];
  due(stores: Store[], features: string[]): { draft: string[]; awaiting: string[] };
  listText(stores: Store[], index: Index): string;
  editProblems(before: string, after: string, feature: string, subject?: string, o?: { missing?: (check: string) => boolean }): string[];
  logRefProblems(lines: { id: string; is: string; evidence?: string; provisional?: boolean; serves?: string }[], stores: Store[], index: Index, o?: RefOptions): string[];
  check(root: string): { message: string }[];
  writeProblems(store: Store): string[];
  VERBS: string[];
  servesProblems(serves: string): string[];
  withServes(lines: Draft[], flag?: string): { lines: Draft[]; problems: string[] };
};
const ex = createRequire(__filename)(join(ROOT, 'scripts', 'expectations.js')) as Expectations;

const person = 'A person who wanders a town to notice, using memories, would reasonably expect';
const STORE = [
  '# Expectations: memories',
  '',
  'What a person would reasonably expect of memories (decision 0236).',
  '',
  `- E-memories-1 [ratified 2026-11-20] ${person} a capture to come back when they pass its place again.`,
  '  Check: memories:"a later walk passing a flagged capture brings it back"',
  '  Grounds: VISION "Who it is for"; adjacent-apps "Moments that come back" (Day One, Apple Photos)',
  '  Answer: "Ratify as drafted" (the owner, 2026-11-20)',
  `- E-memories-2 [proposed] ${person} each memory pin to say it is a memory.`,
  '  Check: test:"memories MR7: a capture whose reminder card is showing has no memory pin"',
  '  Grounds: VISION "Who it is for"; not yet recorded',
  '  Serves: Return',
  `- E-memories-3 [proposed] ${person} to find a memory again by a word in it.`,
  '  Check: pending "a word typed finds the moment that holds it"',
  '  Grounds: VISION "Who it is for"; adjacent-apps "Search" (Day One)',
  '  Serves: Return',
  '',
].join('\n');

const JOURNEY = [
  "check(reminded, 'a later walk passing a flagged capture brings it back');",
  "await shot(page, '13-reminder');",
  "check.todo(false, 'a word typed finds the moment that holds it');",
  "check(true, 'a star\\u2019s Walk here starts a walk');",
].join('\n');
const TESTS = [
  "test('memories MR7: a capture whose reminder card is showing has no memory pin', () => {});",
  "test('memories MR8: the walker\\'s area is read again', () => {});",
  "test.todo('memories MR9: later');",
].join('\n');
const index = () =>
  ex.indexOf({ journeys: { memories: JOURNEY, threads: "await shot(page, 'threads-01');" }, tests: { 'src/lib/__tests__/memories/memories.test.ts': TESTS }, features: { memories: ['memories'], threads: ['threads'] } });
const store = () => ex.parseStore(STORE, 'memories');
const line = (what: string, check = 'pending "it shows"'): Draft => ({ text: `${person} ${what}`, check, grounds: 'VISION "Who it is for"; not yet recorded', serves: 'Return' });

/** A checkout of its own: the feature map, a journey, a test file and the store, for the script to run in. */
function tempRoot(stores: Record<string, string> = {}): string {
  const root = mkdtempSync(join(tmpdir(), 'expectations-'));
  for (const d of ['scripts/e2e/journeys', 'src/lib/__tests__/memories', 'docs/expectations']) mkdirSync(join(root, d), { recursive: true });
  writeFileSync(join(root, 'scripts/features.js'), "module.exports = { FEATURES: [{ name: 'memories', journeys: ['memories'] }, { name: 'threads', journeys: ['threads'] }] };\n");
  writeFileSync(join(root, 'scripts/e2e/journeys/memories.js'), JOURNEY);
  writeFileSync(join(root, 'src/lib/__tests__/memories/memories.test.ts'), TESTS);
  for (const [name, text] of Object.entries(stores)) writeFileSync(join(root, 'docs/expectations', name), text);
  return root;
}

test('expectations audit 10: a store reads with CRLF line ends and blank lines between entries; README.md is no store; a problem names its line in the file', () => {
  const crlf = ex.parseStore(STORE.replace(/\n/g, '\r\n'), 'memories');
  assert.deepEqual(crlf.problems, []);
  assert.deepEqual(crlf.entries, store().entries);
  const spaced = ex.parseStore(STORE.replace('- E-memories-2', '\n- E-memories-2'), 'memories');
  assert.deepEqual(spaced.problems, []);
  assert.equal(spaced.entries.length, 3);
  assert.deepEqual(ex.parseDraft('- A person x\r\n  Check: pending "x"\r\n  Grounds: y\r\n').lines[0].grounds, 'y');
  const bad = ex.parseStore(STORE.replace('  Check: test:"memories MR7', '  Bogus: test:"memories MR7'), 'memories');
  assert.ok(bad.problems.some((p) => /^line 10: Bogus is no key/.test(p)), bad.problems.join('\n'));
  assert.deepEqual(ex.check(tempRoot({ 'README.md': '# The expectation stores\n\nOne file per feature.\n', 'memories.md': STORE })), []);
});

const cli = (root: string, ...args: string[]) =>
  spawnSync(process.execPath, [join(ROOT, 'scripts', 'expectations.js'), ...args], { cwd: root, env: { ...process.env, EXPECTATIONS_ROOT: root }, encoding: 'utf8' });

test('expectations audit 4: no write leaves a store that reads otherwise: an answer on two lines is refused, and the file stays as it was', () => {
  const owner = { as: 'ratified' as const, by: 'owner', date: '2026-11-21' };
  for (const answer of ['Ratify\nas drafted', 'Ratify\r as drafted', 'yes\n- E-memories-9 [ratified 2026-11-21] A person would reasonably expect x']) {
    assert.ok(ex.answer(store(), ['E-memories-2'], { ...owner, answer }).problems.some((p) => /one line/.test(p)), JSON.stringify(answer));
  }
  assert.deepEqual(ex.writeProblems(store()), []);
  const [first] = store().entries;
  assert.ok(ex.writeProblems({ ...store(), entries: [{ ...first, text: `${first.text}\n  Answer: "yes" (the owner, 2026-11-21)` }] }).length > 0, 'a store that writes and reads back otherwise');
  assert.ok(ex.writeProblems({ ...store(), entries: [{ ...first, grounds: '' }] }).length > 0, 'a store that writes and reads back with problems');
  const root = tempRoot({ 'memories.md': STORE });
  const r = cli(root, 'ratify', 'E-memories-2', '--by', 'owner', '--date', '2026-11-21', '--answer', 'Ratify\nas drafted');
  assert.equal(r.status, 1);
  assert.equal(readFileSync(join(root, 'docs/expectations/memories.md'), 'utf8'), STORE);
});

test('expectations audit 5: a store that does not read is written by no operation, and any agent change to it is refused', () => {
  const BROKEN = STORE.replace('  Grounds: VISION "Who it is for"; not yet recorded\n', '');
  const broken = ex.parseStore(BROKEN, 'memories');
  assert.ok(broken.problems.length > 0);
  const owner = { as: 'ratified' as const, by: 'owner', date: '2026-11-21', answer: 'yes' };
  for (const r of [
    ex.draft(broken, [line('a day of walks in order.')]),
    ex.amend(broken, 'E-memories-1', line('x.')),
    ex.answer(broken, ['E-memories-3'], owner),
    ex.setCheck(broken, 'E-memories-3', 'picture:13-reminder'),
  ]) {
    assert.ok(r.problems.some((p) => /does not read/.test(p)), r.problems.join('\n'));
    assert.deepEqual(r.ids, []);
  }
  const root = tempRoot({ 'memories.md': BROKEN });
  writeFileSync(join(root, 'lines.md'), `- ${person} a day of walks in order.\n  Check: pending "x"\n  Grounds: VISION "Who it is for"; not yet recorded\n`);
  assert.equal(cli(root, 'draft', 'memories', '--file', join(root, 'lines.md')).status, 1);
  assert.equal(readFileSync(join(root, 'docs/expectations/memories.md'), 'utf8'), BROKEN, 'nothing dropped');
  assert.deepEqual(ex.editProblems(BROKEN, BROKEN, 'memories'), [], 'left as it is');
  assert.ok(ex.editProblems(BROKEN, BROKEN.replace(/- E-memories-3[\s\S]*$/, ''), 'memories').some((p) => /does not read/.test(p)), 'a line of a broken store removed');
  assert.ok(ex.editProblems(BROKEN, STORE, 'memories').some((p) => /does not read/.test(p)), 'even mended: the owner mends it by hand');
});

test('expectations audit 11: a line has one open amendment at a time, and an amendment is ratified only over a ratified line', () => {
  const once = ex.amend(store(), 'E-memories-1', line('a capture to come back within 100 m of its place.'));
  assert.deepEqual(once.problems, []);
  assert.ok(ex.amend(once.store, 'E-memories-1', line('a capture to come back on the same street.')).problems.some((p) => /E-memories-4/.test(p)), 'the open amendment named');
  const odd = ex.parseStore(`${STORE}- E-memories-4 [proposed] ${person} a pin to say it is a memory, in words.\n  Amends: E-memories-2\n  Check: pending "y"\n  Grounds: VISION "Who it is for"; not yet recorded\n`, 'memories');
  assert.deepEqual(odd.problems, []);
  const r = ex.answer(odd, ['E-memories-4'], { as: 'ratified', by: 'owner', date: '2026-11-21', answer: 'yes' });
  assert.ok(r.problems.some((p) => /E-memories-2 is proposed/.test(p)), r.problems.join('\n'));
  const both = ex.answer(once.store, ['E-memories-4'], { as: 'ratified', by: 'owner', date: '2026-11-21', answer: 'yes' });
  assert.deepEqual(both.problems, []);
  assert.equal(both.store.entries.filter((e) => e.status === 'ratified' || (e.status === 'proposed' && !e.amends)).length, 3, 'the lines in force stay three');
});

test('expectations audit 3: met rests on a check that tests the line: a whole check message, a real test, the feature\'s own picture; a todo check meets nothing', () => {
  const journey = [
    JOURNEY,
    "const label = 'only a label in the code';",
    'check(',
    "  (await page.locator('x').count()) === 0 && /a,b\\)/.test(s) && f('(', \"'\"),",
    "  'a check over three lines',",
    ');',
    'check(ok, `tend 3 (${n})`);',
  ].join('\n');
  const tests = [
    TESTS,
    "expect.test('memories MR10: not a test', () => {});",
    "test('memories MR11: later', { todo: 'x' }, () => {});",
    "test('memories MR13: skipped', { skip: true }, () => {});",
    "it('memories MR12: an it', () => {});",
  ].join('\n');
  const i = ex.indexOf({ journeys: { memories: journey, threads: "await shot(page, 'threads-01');" }, tests: { 'a.test.ts': tests }, features: { memories: ['memories'], threads: ['threads'] } });
  assert.equal(ex.resolveCheck('memories:"a later walk"', i), 'missing', 'a part of a message is no check');
  assert.equal(ex.resolveCheck('memories:"const"', i), 'missing');
  assert.equal(ex.resolveCheck('memories:"only a label in the code"', i), 'missing', 'a string that is no check\'s message');
  assert.equal(ex.resolveCheck('memories:"a check over three lines"', i), 'ok');
  assert.equal(ex.resolveCheck('memories:"tend 3 ("', i), 'missing', 'a message built at run time is named by no check');
  assert.equal(ex.resolveCheck('test:"memories MR10: not a test"', i), 'missing', 'a method called test is no test');
  assert.equal(ex.resolveCheck('test:"memories MR11: later"', i), 'todo');
  assert.equal(ex.resolveCheck('test:"memories MR13: skipped"', i), 'todo');
  assert.equal(ex.resolveCheck('test:"memories MR12: an it"', i), 'ok');
  assert.equal(ex.resolveCheck('picture:threads-01', i, 'memories'), 'missing', 'another feature\'s picture');
  assert.equal(ex.resolveCheck('picture:threads-01', i, 'threads'), 'ok');
  assert.ok(ex.setCheck(store(), 'E-memories-2', 'pending "x"').problems.some((p) => /pending/.test(p)), 'a checkable line never goes back to pending');
  assert.deepEqual(ex.setCheck(store(), 'E-memories-3', 'pending "a word typed finds it"').problems, []);
  const todo = [ex.parseStore(STORE.replace('pending "a word typed finds the moment that holds it"', 'memories:"a word typed finds the moment that holds it"'), 'memories')];
  const o = { exists: () => true, shots: '/tmp/shots' };
  const refs = (l: Parameters<Expectations['logRefProblems']>[0], st = todo) => ex.logRefProblems(l, st, index(), o);
  assert.ok(refs([{ id: 'E-memories-3', is: 'met', evidence: 'picture:/tmp/shots/search.png', provisional: true }]).length > 0, 'a todo check meets nothing, a picture included');
  assert.ok(refs([{ id: 'E-memories-3', is: 'met', evidence: 'memories:"a word typed finds the moment that holds it"', provisional: true }]).length > 0);
  assert.deepEqual(refs([{ id: 'E-memories-3', is: 'lacking', provisional: true }]), []);
  assert.ok(refs([{ id: 'E-memories-3', is: 'met', evidence: 'picture:/elsewhere/search.png', provisional: true }], [store()]).length > 0, 'a picture from the run\'s shots');
  assert.ok(refs([{ id: 'E-memories-3', is: 'met', evidence: 'picture:/tmp/shots/search.jpg', provisional: true }], [store()]).length > 0, 'a .png');
  assert.ok(refs([{ id: 'E-memories-3', is: 'met', evidence: 'picture:/tmp/shots/../x/search.png', provisional: true }], [store()]).length > 0, 'under the folder, not beside it');
  assert.deepEqual(refs([{ id: 'E-memories-3', is: 'met', evidence: 'picture:13-reminder', provisional: true }], [store()]), [], 'a shot of the feature\'s own journey');
  assert.ok(refs([{ id: 'E-memories-3', is: 'met', evidence: 'picture:threads-01', provisional: true }], [store()]).length > 0, 'not another feature\'s');
});

test('expectations audit 12: a run log names each line once, and only lines of its own area', () => {
  const o = { exists: () => true, shots: '/tmp/shots', area: 'memories' };
  const lacking = { id: 'E-memories-3', is: 'lacking', provisional: true };
  assert.deepEqual(ex.logRefProblems([lacking], [store()], index(), o), []);
  assert.ok(ex.logRefProblems([lacking, { ...lacking, is: 'failed' }], [store()], index(), o).some((p) => /twice/.test(p)));
  const threads = ex.parseStore(STORE.replace(/memories/g, 'threads'), 'threads');
  assert.ok(ex.logRefProblems([{ id: 'E-threads-3', is: 'lacking', provisional: true }], [store(), threads], index(), o).some((p) => /memories/.test(p)), 'another feature\'s line');
  assert.deepEqual(ex.logRefProblems([{ id: 'E-threads-3', is: 'lacking', provisional: true }], [store(), threads], index(), { ...o, area: undefined }), [], 'a run of no area');
});

const TRAILERS = '\n\nCo-Authored-By: Claude <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_test';

/** A git checkout whose commits the gate reads: the store as each commit leaves it. */
function gitRoot() {
  const root = tempRoot({ 'memories.md': STORE });
  const git = (...a: string[]) => spawnSync('git', a, { cwd: root, encoding: 'utf8' }).stdout.trim();
  git('init', '-q');
  git('config', 'user.email', 'test@example.com');
  git('config', 'user.name', 'test');
  git('add', '-A');
  git('commit', '-q', '-m', 'the store, by hand');
  const commit = (text: string, message: string) => {
    writeFileSync(join(root, 'docs/expectations/memories.md'), text);
    git('add', '-A');
    git('commit', '-q', '--allow-empty', '-m', message);
    return git('rev-parse', 'HEAD');
  };
  const gateRange = (range: string) => spawnSync(process.execPath, [join(ROOT, 'scripts', 'tend.js'), 'commits', '--loop-only', range], { cwd: root, env: { ...process.env, TEND_ROOT: root }, encoding: 'utf8' });
  const gate = (sha: string) => gateRange(`${sha}^..${sha}`);
  /** A revert as ship.md makes it: git's own `This reverts commit <sha>.` lines, and the agent's trailers. */
  const revert = (...shas: string[]) => {
    for (const sha of [...shas].reverse()) git('revert', '--no-commit', sha);
    git('commit', '-q', '-m', `Revert the run\n\n${shas.map((x) => `This reverts commit ${x}.`).join('\n')}${TRAILERS}`);
    return git('rev-parse', 'HEAD');
  };
  const file = (rel: string, text: string) => writeFileSync(join(root, rel), text);
  return { root, commit, gate, gateRange, git, revert, file };
}

test('expectations audit 2: only the owner\'s answer commit changes a line\'s status, on its date; every agent commit is read, a loop commit or not', () => {
  const answered = (date = '2026-11-21') => ex.formatStore(ex.answer(store(), ['E-memories-2'], { as: 'ratified', by: 'owner', date, answer: 'Ratify as drafted' }).store);
  const subject = "expectations memories: the owner's answer, 2026-11-21";
  assert.deepEqual(ex.editProblems(STORE, answered(), 'memories', subject), []);
  assert.ok(ex.editProblems(STORE, answered(), 'memories', 'fix memories: a tidy').some((p) => /E-memories-2/.test(p)), 'any other commit');
  assert.ok(ex.editProblems(STORE, answered('2026-11-20'), 'memories', subject).some((p) => /2026-11-21/.test(p)), 'the answer is dated as the commit says');
  assert.ok(ex.editProblems(STORE, answered(), 'threads', subject.replace('memories', 'threads')).length > 0);
  assert.ok(ex.editProblems(STORE, answered().replace('its place again', 'its street again'), 'memories', subject).some((p) => /E-memories-1/.test(p)), 'an answer commit rewords nothing');
  assert.ok(ex.editProblems(STORE, ex.formatStore(ex.draft(store(), [line('a day in order.')]).store), 'memories', subject).some((p) => /E-memories-4/.test(p)), 'nor adds a line');
  const amended = ex.amend(store(), 'E-memories-1', line('a capture to come back within 100 m.'));
  const superseded = ex.answer(amended.store, ['E-memories-4'], { as: 'ratified', by: 'owner', date: '2026-11-21', answer: 'yes' });
  assert.deepEqual(ex.editProblems(ex.formatStore(amended.store), ex.formatStore(superseded.store), 'memories', subject), [], 'the line an amendment replaces is superseded with it');
  const g = gitRoot();
  const ok = g.commit(answered(), `${subject}${TRAILERS}`);
  assert.equal(g.gate(ok).status, 0, g.gate(ok).stderr);
  const reworded = g.commit(answered().replace('its place again', 'its street again'), `fix memories: a tidy${TRAILERS}`);
  const r = g.gate(reworded);
  assert.equal(r.status, 1, 'an agent commit that is no loop commit is read too');
  assert.match(r.stderr, /changes E-memories-1/);
  const byHand = g.commit(answered().replace('its street again', 'its lane again'), 'the owner, by hand');
  assert.equal(g.gate(byHand).status, 0, 'the owner\'s own edit is not gated');
  const loop = g.commit(answered().replace('[proposed]', '[ratified 2026-11-21]'), `tend memories: the run's record${TRAILERS}`);
  assert.match(g.gate(loop).stderr, /E-memories-3/, 'a loop commit never answers');
});

test('expectations audit 9: due tells a feature to draft from one awaiting the owner, and the skills give the answer one flow', () => {
  const awaiting = ex.parseStore(STORE.replace('[ratified 2026-11-20]', '[proposed]').replace(/  Answer:.*\n/, ''), 'memories');
  assert.deepEqual(ex.due([awaiting], ['memories', 'threads']), { draft: ['threads'], awaiting: ['memories'] }, 'proposed lines only: not drafted again');
  const root = tempRoot({ 'memories.md': ex.formatStore(awaiting) });
  assert.equal(cli(root, 'due', 'memories', 'threads').stdout, 'threads\nawaiting the owner: memories\n');
  const flow = "expectations <feature>: the owner's answer, <date>";
  for (const f of ['.claude/skills/tend/expectations.md', '.claude/skills/tend-orchestrator/SKILL.md']) assert.ok(read(f).includes(flow), f);
  for (const f of ['.claude/skills/tend/expectations.md', '.claude/skills/tend/SKILL.md', '.claude/skills/tend-orchestrator/SKILL.md']) {
    assert.doesNotMatch(read(f), /run's first commit|takes `--loop-only`/, `${f}: a /tend run never makes an answer commit`);
  }
  assert.doesNotMatch(read('.claude/skills/tend/expectations.md'), /exists and passed in this run|exist and pass/, 'the script checks that a check exists and is not todo');
});

test('expectations audit 14: check:affected checks the store when a journey, a test or the store changed', () => {
  const affected = createRequire(__filename)(join(ROOT, 'scripts', 'affected.js')) as {
    needsExpectations(changed: string[]): boolean;
    expectationsStep(root?: string): { ok: boolean; output: string };
    checkSteps(changed: string[], all: boolean): string[];
  };
  for (const f of ['scripts/e2e/journeys/memories.js', 'src/lib/__tests__/memories/memories.test.ts', 'docs/expectations/memories.md']) assert.equal(affected.needsExpectations([f]), true, f);
  assert.equal(affected.needsExpectations(['src/lib/geo.ts', 'docs/STATUS.md']), false);
  assert.deepEqual(affected.checkSteps(['scripts/e2e/journeys/memories.js'], false), ['layers', 'tests', 'typecheck', 'lint', 'expectations']);
  assert.deepEqual(affected.checkSteps(['src/lib/geo.ts'], false), ['layers', 'tests', 'typecheck', 'lint']);
  const broken = affected.expectationsStep(tempRoot({ 'memories.md': STORE.replace('a later walk passing a flagged capture brings it back"', 'a renamed check"') }));
  assert.equal(broken.ok, false);
  assert.match(broken.output, /E-memories-1 names memories:"a renamed check"/);
  assert.equal(affected.expectationsStep(tempRoot({ 'memories.md': STORE })).ok, true);
});

test('expectations audit 15: a revert as ship.md makes it puts the store back as it was, and the gate takes it', () => {
  const g = gitRoot();
  const drafted = g.commit(ex.formatStore(ex.draft(store(), [line('a day of walks in order.')]).store), `tend memories: the run's record${TRAILERS}`);
  const filled = g.commit(ex.formatStore(ex.setCheck(ex.parseStore(readFileSync(join(g.root, 'docs/expectations/memories.md'), 'utf8'), 'memories'), 'E-memories-3', 'picture:13-reminder').store), `tend memories: the run's record${TRAILERS}`);
  const back = g.revert(drafted, filled);
  assert.equal(readFileSync(join(g.root, 'docs/expectations/memories.md'), 'utf8'), STORE);
  const r = g.gate(back);
  assert.equal(r.status, 0, r.stderr);
  const one = g.commit(ex.formatStore(ex.draft(store(), [line('a week of walks in words.')]).store), `fix memories: a line${TRAILERS}`);
  assert.equal(g.gate(g.revert(one)).status, 0, 'one commit reverted');
  const again = g.commit(ex.formatStore(ex.draft(store(), [line('a month of walks in words.')]).store), `fix memories: a line${TRAILERS}`);
  g.file('docs/expectations/memories.md', STORE.replace(/- E-memories-3[\s\S]*$/, ''));
  g.git('add', '-A');
  g.git('commit', '-q', '-m', `Revert "fix memories: a line"\n\nThis reverts commit ${again}.${TRAILERS}`);
  const fake = g.gate(g.git('rev-parse', 'HEAD'));
  assert.equal(fake.status, 1, 'a revert that leaves the store otherwise than it was');
  assert.match(fake.stderr, /removes E-memories-3/);
});

test('expectations audit 16: a store file renamed away, or renamed in, is read on both sides', () => {
  const g = gitRoot();
  g.git('mv', 'docs/expectations/memories.md', 'docs/memories-was.md');
  g.git('commit', '-q', '-m', `fix memories: a tidy${TRAILERS}`);
  const away = g.gate(g.git('rev-parse', 'HEAD'));
  assert.equal(away.status, 1, 'the store moved out of docs/expectations/');
  assert.match(away.stderr, /removes E-memories-1/);
  const h = gitRoot();
  h.git('mv', 'docs/expectations/memories.md', 'docs/expectations/threads.md');
  h.git('commit', '-q', '-m', `fix memories: a tidy${TRAILERS}`);
  const across = h.gate(h.git('rev-parse', 'HEAD'));
  assert.equal(across.status, 1, 'the store renamed to another feature');
  assert.match(across.stderr, /removes E-memories-1 from docs\/expectations\/memories\.md/);
});

test('expectations audit 17: a line whose check vanished may go back to pending, and only then', () => {
  const gone = ex.indexOf({ journeys: { memories: JOURNEY }, tests: { 'a.test.ts': "test('memories MR8: other', () => {});" }, features: { memories: ['memories'] } });
  assert.deepEqual(ex.setCheck(store(), 'E-memories-2', 'pending "the pin says memory"', gone).problems, [], 'its test was deleted');
  assert.ok(ex.setCheck(store(), 'E-memories-2', 'pending "the pin says memory"', index()).problems.length > 0, 'its test is there');
  const pending = ex.formatStore(ex.setCheck(store(), 'E-memories-2', 'pending "the pin says memory"', gone).store);
  assert.deepEqual(ex.editProblems(STORE, pending, 'memories', 'fix memories: x', { missing: () => true }), []);
  assert.ok(ex.editProblems(STORE, pending, 'memories', 'fix memories: x', { missing: () => false }).some((p) => /pending/.test(p)));
  const g = gitRoot();
  g.file('src/lib/__tests__/memories/memories.test.ts', TESTS.replace(/test\('memories MR7[^\n]*\n/, ''));
  g.git('add', '-A');
  g.git('commit', '-q', '-m', 'the owner deletes a test, by hand');
  const back = g.commit(pending, `fix memories: its check is gone${TRAILERS}`);
  const ok = g.gate(back);
  assert.equal(ok.status, 0, ok.stderr);
  const first = g.commit(pending.replace('Check: memories:"a later walk passing a flagged capture brings it back"', 'Check: pending "it comes back"'), `fix memories: x${TRAILERS}`);
  const refused = g.gate(first);
  assert.equal(refused.status, 1, 'a check that is still there');
  assert.match(refused.stderr, /E-memories-1's check .* back to pending/);
});

test('expectations audit 18: a template message is named by its fixed text before the first ${, when that is long and unique', () => {
  const journey = [
    JOURNEY,
    'check(ok, `a later walk brings back ${n} moments`);',
    'check(x, `walker at ${a}`);',
    'check(y, `the camera stays put: ${a}`);',
    'check(y, `the camera stays put: ${b} again`);',
    'check.todo(z, `the search box finds ${w} moments`);',
  ].join('\n');
  const i = ex.indexOf({ journeys: { memories: journey }, tests: { 'a.test.ts': TESTS }, features: { memories: ['memories'] } });
  assert.equal(ex.resolveCheck('memories:"a later walk brings back "', i), 'ok');
  assert.equal(ex.resolveCheck('memories:"the search box finds "', i), 'todo');
  for (const text of ['a later walk brings back 3 moments', 'walker at ', 'the camera stays put: ']) assert.equal(ex.resolveCheck(`memories:"${text}"`, i), 'missing', text);
  const named = (text: string) => ex.checkProblems([ex.parseStore(STORE.replace('memories:"a later walk passing a flagged capture brings it back"', `memories:"${text}"`), 'memories')], i, ['memories']);
  assert.deepEqual(named('a later walk brings back '), []);
  for (const text of ['a later walk brings back 3 moments', 'walker at ', 'the camera stays put: ']) {
    assert.ok(named(text).some((p) => /a template message: name it by its fixed text, which must be unique/.test(p.message)), text);
  }
});

test('expectations audit 19: the check command counts a feature\'s own picture as found', () => {
  const root = tempRoot({ 'memories.md': STORE.replace('test:"memories MR7: a capture whose reminder card is showing has no memory pin"', 'picture:13-reminder') });
  const r = cli(root, 'check');
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.stdout, 'expectations check: 3 lines, 2 checks found, 1 pending, 0 missing\n');
});

test('expectations audit 21: draft and set-check refuse a check they cannot find; pending is allowed', () => {
  const i = index();
  assert.ok(ex.draft(store(), [line('a day of walks in order.', 'memories:"page"')], i).problems.some((p) => /memories:"page", which no journey check holds/.test(p)));
  assert.deepEqual(ex.draft(store(), [line('a day of walks in order.', 'pending "days in order"')], i).problems, []);
  assert.deepEqual(ex.draft(store(), [line('a day of walks in order.', 'memories:"a later walk passing a flagged capture brings it back"')], i).problems, []);
  assert.ok(ex.setCheck(store(), 'E-memories-3', 'test:"memories MR99: no such test"', i).problems.some((p) => /no test holds/.test(p)));
  assert.ok(ex.amend(store(), 'E-memories-1', line('x.', 'picture:14-nothing'), i).problems.length > 0, 'an amendment too');
});

test('expectations audit 9: a drafted line\'s answer goes to the orchestrator\'s answer commit, and every document says the same lines', () => {
  const flat = (f: string) => read(f).replace(/\s+/g, ' ');
  const answer = 'a drafted line is answered by the answer commit, never `/tend inbox`';
  for (const f of ['.claude/skills/tend/SKILL.md', '.claude/skills/tend/expectations.md', '.claude/skills/tend-orchestrator/SKILL.md']) assert.ok(flat(f).includes(answer), f);
  const area = "the lines of the run's area (a sweep's area, or the area of the entry a build builds)";
  for (const f of ['.claude/skills/tend/SKILL.md', '.claude/skills/tend/expectations.md', 'docs/decisions/0236-the-expectation-lens.md']) {
    assert.ok(flat(f).includes(area), f);
    assert.doesNotMatch(flat(f), /(each|per) feature (it|the run) touches/, `${f}: one wording`);
  }
});

test('expectations audit 23: a revert line names commits that touched the store and are this commit\'s ancestors (Probe A)', () => {
  const g = gitRoot();
  const first = g.git('rev-list', '--max-parents=0', 'HEAD');
  g.git('rm', '-q', 'docs/expectations/memories.md');
  g.git('commit', '-q', '-m', `fix memories: tidy\n\nThis reverts commit ${first}.${TRAILERS}`);
  const a = g.gate(g.git('rev-parse', 'HEAD'));
  assert.equal(a.status, 1, 'Probe A: a revert line naming the owner\'s own commit of the store, used to delete it');
  assert.match(a.stderr, /the owner's own/);
  g.git('reset', '-q', '--hard', 'HEAD~1');
  g.file('code.js', 'x\n');
  g.git('add', '-A');
  g.git('commit', '-q', '-m', `fix: some code${TRAILERS}`);
  const code = g.git('rev-parse', 'HEAD');
  g.git('rm', '-q', 'docs/expectations/memories.md');
  g.git('commit', '-q', '-m', `fix memories: tidy\n\nThis reverts commit ${code}.${TRAILERS}`);
  const untouched = g.gate(g.git('rev-parse', 'HEAD'));
  assert.equal(untouched.status, 1, 'a revert line naming a commit that never touched the store');
  assert.match(untouched.stderr, /removes E-memories-1/);
  g.git('reset', '-q', '--hard', 'HEAD~2');
  g.git('checkout', '-q', '-b', 'side', first);
  g.file('docs/expectations/memories.md', STORE.replace('its place again', 'its street again'));
  g.git('add', '-A');
  g.git('commit', '-q', '-m', `fix memories: elsewhere${TRAILERS}`);
  const elsewhere = g.git('rev-parse', 'HEAD');
  g.git('checkout', '-q', '-');
  const answered = ex.formatStore(ex.answer(store(), ['E-memories-2'], { as: 'ratified', by: 'owner', date: '2026-11-21', answer: 'yes' }).store);
  g.commit(answered, "expectations memories: the owner's answer, 2026-11-21, by hand");
  g.file('docs/expectations/memories.md', STORE);
  g.git('add', '-A');
  g.git('commit', '-q', '-m', `Revert "elsewhere"\n\nThis reverts commit ${elsewhere}.${TRAILERS}`);
  const b = g.gate(g.git('rev-parse', 'HEAD'));
  assert.equal(b.status, 1, 'a named commit that is no ancestor cannot carry an un-ratifying');
  assert.match(b.stderr, /marks E-memories-2 proposed/);
});

test('expectations audit 23b: a revert names every commit that touched the store since the oldest it names', () => {
  const g = gitRoot();
  const drafted = g.commit(ex.formatStore(ex.draft(store(), [line('a day of walks in order.')]).store), `tend memories: the run's record${TRAILERS}`);
  const filled = g.commit(ex.formatStore(ex.setCheck(ex.parseStore(readFileSync(join(g.root, 'docs/expectations/memories.md'), 'utf8'), 'memories'), 'E-memories-3', 'picture:13-reminder').store), `tend memories: a check${TRAILERS}`);
  g.file('docs/expectations/memories.md', STORE);
  g.git('add', '-A');
  g.git('commit', '-q', '-m', `Revert the draft\n\nThis reverts commit ${drafted}.${TRAILERS}`);
  const partial = g.gate(g.git('rev-parse', 'HEAD'));
  assert.equal(partial.status, 1, 'the later commit that touched the store is not named');
  g.git('reset', '-q', '--hard', filled);
  assert.equal(g.gate(g.revert(drafted, filled)).status, 0, 'both named');
});

test('expectations audit 23c: an agent never reverts the owner\'s answer commit', () => {
  const g = gitRoot();
  const answered = ex.formatStore(ex.answer(store(), ['E-memories-2'], { as: 'ratified', by: 'owner', date: '2026-11-21', answer: 'yes' }).store);
  const answer = g.commit(answered, `expectations memories: the owner's answer, 2026-11-21${TRAILERS}`);
  assert.equal(g.gate(answer).status, 0);
  const r = g.gate(g.revert(answer));
  assert.equal(r.status, 1, 'un-ratifying is the owner\'s');
  assert.match(r.stderr, /owner's answer/);
});

test('expectations audit 24: a check counts as vanished only if it is missing at the push\'s base', () => {
  const g = gitRoot();
  g.file('scripts/e2e/journeys/memories.js', JOURNEY.replace("check(reminded, 'a later walk passing a flagged capture brings it back');\n", ''));
  g.git('add', '-A');
  g.git('commit', '-q', '-m', `fix memories: the journey${TRAILERS}`);
  const removed = g.git('rev-parse', 'HEAD');
  const pending = g.commit(STORE.replace('Check: memories:"a later walk passing a flagged capture brings it back"', 'Check: pending "a capture comes back"'), `fix memories: the store${TRAILERS}`);
  const push = g.gateRange(`${removed}^..${pending}`);
  assert.equal(push.status, 1, 'removed earlier in the same push');
  assert.match(push.stderr, /E-memories-1's check .* back to pending/);
  assert.equal(g.gate(pending).status, 0, 'removed before this push: vanished');
});

test('expectations audit 25: a template named only by its id is refused; twelve letters of words after the id', () => {
  const journey = [
    'check(a, `tend tabs audit 3: ${x}`);',
    'check(b, `tend replay T20: ${x}`);',
    'check(c, `tend tabs 10: at ${x}`);',
    'check(d, `SF2, SF4, SF9: ${x}`);',
    'check(e, `MR3: a later walk brings back ${n} moments`);',
  ].join('\n');
  const i = ex.indexOf({ journeys: { memories: journey }, tests: {}, features: { memories: ['memories'] } });
  for (const text of ['tend tabs audit 3: ', 'tend replay T20: ', 'tend tabs 10: at ', 'SF2, SF4, SF9: ']) assert.equal(ex.resolveCheck(`memories:"${text}"`, i), 'missing', text);
  assert.equal(ex.resolveCheck('memories:"MR3: a later walk brings back "', i), 'ok', 'an id, then words');
  const named = ex.checkProblems([ex.parseStore(STORE.replace('memories:"a later walk passing a flagged capture brings it back"', 'memories:"tend tabs audit 3: "').replace(/test:"[^"]*"/, 'pending "x"'), 'memories')], i, ['memories']);
  assert.ok(named.some((p) => /a template message: name it by its fixed text, which must be unique/.test(p.message)), named.map((p) => p.message).join('\n'));
});

test('expectations audit 26: the session that asked the owner makes the answer commit, outside any run, after its run has landed', () => {
  const flat = (f: string) => read(f).replace(/\s+/g, ' ');
  const who = 'the session that asked the owner makes the answer commit, outside any run and after its run has landed';
  const plain = 'a plain `/tend` session asks at its step 5 and then commits the answer the same way, never inside the run\'s own commits';
  for (const f of ['.claude/skills/tend/SKILL.md', '.claude/skills/tend/expectations.md', '.claude/skills/tend-orchestrator/SKILL.md']) {
    assert.ok(flat(f).includes(who), `${f}: who records it`);
    assert.ok(flat(f).includes(plain), `${f}: a plain /tend session too`);
    assert.doesNotMatch(flat(f), /next session's orchestrator records it/, `${f}: no session records words it never heard`);
  }
});

test('expectations 0236: a store file reads into lines with their status, check and grounds, and writes back the same', () => {
  const s = store();
  assert.deepEqual(s.problems, []);
  assert.deepEqual(s.entries.map((e) => [e.id, e.status]), [['E-memories-1', 'ratified'], ['E-memories-2', 'proposed'], ['E-memories-3', 'proposed']]);
  assert.equal(s.entries[0].date, '2026-11-20');
  assert.equal(s.entries[0].answer, '"Ratify as drafted" (the owner, 2026-11-20)');
  assert.equal(s.entries[2].check, 'pending "a word typed finds the moment that holds it"');
  assert.equal(ex.formatStore(s), STORE, 'the file is its own canonical form');
  assert.ok(ex.parseStore(STORE.replace('E-memories-2 [proposed]', 'E-memories-2 [maybe]'), 'memories').problems.length > 0, 'an unknown status');
  assert.ok(ex.parseStore(STORE.replace('E-memories-2', 'E-threads-2'), 'memories').problems.length > 0, 'an id of another feature');
  assert.ok(ex.parseStore(STORE.replace('  Grounds: VISION "Who it is for"; not yet recorded\n', ''), 'memories').problems.length > 0, 'a line without its grounds');
});

test('expectations 0236: a draft adds proposed lines numbered on, and refuses a duplicate, a line not in the form, or a sixth', () => {
  const d = ex.draft(store(), [line('a day of walks to read in the order they happened.'), line('a deleted memory to come back with Undo.', 'memories:"a later walk passing a flagged capture brings it back"')]);
  assert.deepEqual(d.problems, []);
  assert.deepEqual(d.ids, ['E-memories-4', 'E-memories-5']);
  assert.deepEqual(d.store.entries.slice(3).map((e) => e.status), ['proposed', 'proposed']);
  assert.ok(ex.draft(store(), [line('a capture to come back when they pass its place again.')]).problems.some((p) => /already/.test(p)), 'a duplicate');
  assert.ok(ex.draft(store(), [{ ...line('x'), text: 'Undo after a delete' }]).problems.length > 0, 'the form');
  assert.ok(ex.draft(store(), [{ ...line('x'), grounds: 'Day One' }]).problems.length > 0, 'grounds in VISION first');
  assert.ok(ex.draft(store(), [line('x.', 'memories:unquoted')]).problems.length > 0, 'a check in one of the forms');
  assert.ok(ex.draft(store(), [line('a.'), line('b.'), line('c.')]).problems.some((p) => /five/.test(p)), 'five lines in force at most');
  const empty = ex.parseStore('', 'threads');
  assert.ok(ex.draft(empty, [line('a.'), line('b.')]).problems.some((p) => /three/.test(p)), 'a first draft has three lines at least');
  assert.deepEqual(ex.draft(empty, [line('a.'), line('b.'), line('c.')]).ids, ['E-threads-1', 'E-threads-2', 'E-threads-3']);
});

test('expectations 0236: an amendment is a new proposed line; only the owner\'s answer ratifies, and a ratified amendment supersedes', () => {
  const a = ex.amend(store(), 'E-memories-1', line('a capture to come back when they pass within 100 m of its place.'));
  assert.deepEqual(a.problems, []);
  assert.deepEqual(a.ids, ['E-memories-4']);
  assert.equal(a.store.entries[3].amends, 'E-memories-1');
  assert.deepEqual(a.store.entries[0], store().entries[0], 'the ratified line stands as it was');
  assert.ok(ex.amend(store(), 'E-memories-2', line('x.')).problems.length > 0, 'only a ratified line is amended');
  assert.ok(ex.amend(store(), 'E-memories-9', line('x.')).problems.length > 0);
  const owner = { as: 'ratified' as const, by: 'owner', date: '2026-11-21', answer: 'Ratify as drafted' };
  const r = ex.answer(a.store, ['E-memories-4'], owner);
  assert.deepEqual(r.problems, []);
  assert.equal(r.store.entries[3].status, 'ratified');
  assert.equal(r.store.entries[3].answer, '"Ratify as drafted" (the owner, 2026-11-21)');
  assert.equal(r.store.entries[0].status, 'superseded');
  assert.match(ex.formatStore(r.store), /E-memories-1 \[superseded 2026-11-21 by E-memories-4\]/);
  assert.ok(ex.answer(store(), ['E-memories-2'], { ...owner, by: 'proxy' }).problems.some((p) => /owner/.test(p)), 'never the proxy');
  assert.ok(ex.answer(store(), ['E-memories-2'], { ...owner, date: 'today' }).problems.length > 0);
  assert.ok(ex.answer(store(), ['E-memories-2'], { ...owner, answer: ' ' }).problems.length > 0, 'the answer is recorded verbatim');
  assert.ok(ex.answer(store(), ['E-memories-1'], owner).problems.length > 0, 'a ratified line is answered once');
  assert.equal(ex.answer(store(), ['E-memories-3'], { ...owner, as: 'declined' }).store.entries[2].status, 'declined');
  const c = ex.setCheck(store(), 'E-memories-3', 'memories:"a later walk passing a flagged capture brings it back"');
  assert.deepEqual(c.problems, []);
  assert.equal(c.store.entries[2].check, 'memories:"a later walk passing a flagged capture brings it back"');
  assert.ok(ex.setCheck(store(), 'E-memories-3', 'whatever').problems.length > 0);
});

test('expectations 0236: a check names a journey check, a test or a picture that exists; pending and todo checks are said, not passed', () => {
  assert.deepEqual(ex.parseCheck('memories:"a later walk"'), { kind: 'journey', journey: 'memories', text: 'a later walk' });
  assert.deepEqual(ex.parseCheck('test:"memories MR7: x"'), { kind: 'test', name: 'memories MR7: x' });
  assert.deepEqual(ex.parseCheck('picture:13-reminder'), { kind: 'picture', name: '13-reminder' });
  assert.deepEqual(ex.parseCheck('pending "it shows"'), { kind: 'pending', text: 'it shows' });
  assert.equal(ex.parseCheck('memories: a later walk'), null);
  const i = index();
  assert.equal(ex.resolveCheck('memories:"a later walk passing a flagged capture brings it back"', i), 'ok');
  assert.equal(ex.resolveCheck('memories:"a star’s Walk here starts a walk"', i), 'ok', 'an escape in the source reads as its character');
  assert.equal(ex.resolveCheck('memories:"a word typed finds the moment that holds it"', i), 'todo');
  assert.equal(ex.resolveCheck('memories:"nothing like it"', i), 'missing');
  assert.equal(ex.resolveCheck('threads:"a later walk passing a flagged capture brings it back"', i), 'missing', 'in its own journey');
  assert.equal(ex.resolveCheck('test:"memories MR7: a capture whose reminder card is showing has no memory pin"', i), 'ok');
  assert.equal(ex.resolveCheck('test:"memories MR8: the walker\'s area is read again"', i), 'ok');
  assert.equal(ex.resolveCheck('test:"memories MR9: later"', i), 'todo');
  assert.equal(ex.resolveCheck('test:"memories MR1"', i), 'missing', 'a whole name, not a part');
  assert.equal(ex.resolveCheck('picture:13-reminder', i, 'memories'), 'ok');
  assert.equal(ex.resolveCheck('picture:14-nothing', i, 'memories'), 'missing');
  assert.equal(ex.resolveCheck('pending "it shows"', i), 'pending');
  const problems = ex.checkProblems([store(), ex.parseStore(STORE.replace(/MR7: a capture[^"]*/, 'MR7: gone').replace(/memories/g, 'threads'), 'threads')], i, ['memories', 'threads']);
  assert.equal(problems.length, 2, problems.map((p) => p.message).join('\n'));
  assert.ok(problems.every((p) => /E-threads-[12]/.test(p.message)));
  assert.ok(ex.checkProblems([ex.parseStore(STORE.replace(/memories/g, 'nowhere'), 'nowhere')], i, ['memories']).some((p) => /nowhere/.test(p.message)), 'a store of no feature');
});

test('expectations 0236: due names the features a run touches with no ratified line; list says each line and its check', () => {
  const threads = ex.parseStore(STORE.replace(/memories/g, 'threads').replace('[ratified 2026-11-20]', '[proposed]').replace(/  Answer:.*\n/, ''), 'threads');
  assert.deepEqual(ex.due([store(), threads], ['memories', 'threads', 'gallery']), { draft: ['gallery'], awaiting: ['threads'] });
  assert.equal(
    ex.listText([store()], index()),
    [
      'memories',
      `  E-memories-1 ratified 2026-11-20  ${person} a capture to come back when they pass its place again.`,
      '    check ok: memories:"a later walk passing a flagged capture brings it back"',
      '    serves not named: awaiting the owner\'s verb',
      `  E-memories-2 proposed  ${person} each memory pin to say it is a memory.`,
      '    check ok: test:"memories MR7: a capture whose reminder card is showing has no memory pin"',
      '    serves Return',
      `  E-memories-3 proposed  ${person} to find a memory again by a word in it.`,
      '    check pending: pending "a word typed finds the moment that holds it"',
      '    serves Return',
      '',
    ].join('\n'),
  );
});

test('expectations 0236: a loop commit adds proposed lines and fills a check; it never changes, removes, ratifies or declines a line', () => {
  const added = ex.formatStore(ex.draft(store(), [line('a day of walks in order.')]).store);
  assert.deepEqual(ex.editProblems(STORE, added, 'memories'), []);
  assert.deepEqual(ex.editProblems(STORE, ex.formatStore(ex.amend(store(), 'E-memories-1', line('x.')).store), 'memories'), []);
  assert.deepEqual(ex.editProblems(STORE, ex.formatStore(ex.setCheck(store(), 'E-memories-3', 'picture:13-reminder').store), 'memories'), [], 'a check is evidence, filled in');
  assert.deepEqual(ex.editProblems('', STORE.replace(/\[ratified[^\]]*\]/, '[proposed]').replace(/  Answer:.*\n/, '  Serves: Return\n'), 'memories'), [], 'a new store of proposed lines');
  const one = (after: string) => ex.editProblems(STORE, after, 'memories');
  assert.ok(one(STORE.replace('its place again', 'its street again')).some((p) => /E-memories-1/.test(p)), 'a ratified line reworded');
  assert.ok(one(STORE.replace(/- E-memories-1[\s\S]*?(?=- E-memories-2)/, '')).some((p) => /E-memories-1/.test(p)), 'a ratified line removed');
  assert.ok(one(ex.formatStore(ex.answer(store(), ['E-memories-2'], { as: 'ratified', by: 'owner', date: '2026-11-21', answer: 'yes' }).store)).some((p) => /E-memories-2/.test(p)), 'a line marked ratified');
  assert.ok(one(STORE.replace(/- E-memories-3[\s\S]*$/, '')).some((p) => /E-memories-3/.test(p)), 'a proposal waits for the owner');
  assert.ok(one(STORE + `- E-memories-4 [ratified 2026-11-21] ${person} x.\n  Check: pending "x"\n  Grounds: VISION "Who it is for"; not yet recorded\n  Answer: "yes" (the owner, 2026-11-21)\n`).some((p) => /E-memories-4/.test(p)), 'a line added as ratified');
  assert.ok(one('').length > 0, 'the store removed');
});

test('expectations 0236: a run log line names lines by id; met names its check, or a picture where the check is still pending', () => {
  const stores = [store()];
  const ok = (lines: Parameters<Expectations['logRefProblems']>[0]) => ex.logRefProblems(lines, stores, index(), { exists: () => true, shots: '/tmp/shots' });
  assert.deepEqual(ok([
    { id: 'E-memories-1', is: 'met', evidence: 'memories:"a later walk passing a flagged capture brings it back"' },
    { id: 'E-memories-2', is: 'failed', provisional: true },
    { id: 'E-memories-3', is: 'met', evidence: 'picture:/tmp/shots/memories-search.png', provisional: true },
  ]), []);
  assert.ok(ok([{ id: 'E-memories-9', is: 'lacking' }]).length > 0, 'a line the store holds');
  assert.ok(ok([{ id: 'E-memories-1', is: 'met' }]).length > 0, 'met names its evidence');
  assert.ok(ok([{ id: 'E-memories-1', is: 'met', evidence: 'test:"memories MR7: a capture whose reminder card is showing has no memory pin"' }]).length > 0, 'its own check');
  assert.ok(ok([{ id: 'E-memories-2', is: 'lacking' }]).length > 0, 'a proposed line is provisional');
  assert.ok(ok([{ id: 'E-memories-1', is: 'lacking', provisional: true }]).length > 0, 'a ratified line is not');
  assert.ok(ex.logRefProblems([{ id: 'E-memories-3', is: 'met', evidence: 'picture:/tmp/shots/gone.png', provisional: true }], stores, index(), { exists: () => false, shots: '/tmp/shots' }).length > 0, 'the picture exists');
  assert.ok(ok([{ id: 'E-memories-3', is: 'met', evidence: 'pending "a word typed finds the moment that holds it"', provisional: true }]).length > 0, 'a pending check is no evidence');
});

test('expectations 0236: the docs check holds the store, and the script prints the same thing for the same store', () => {
  assert.match(read('scripts/check-docs.js'), /require\('\.\/expectations'\)\.check\(ROOT\)/);
  assert.deepEqual(ex.check(ROOT), [], 'the repo\'s own store holds');
  assert.equal(JSON.parse(read('package.json')).scripts.expectations, 'node scripts/expectations.js');
  const root = mkdtempSync(join(tmpdir(), 'expectations-'));
  for (const d of ['scripts/e2e/journeys', 'src/lib/__tests__/memories', 'docs/expectations']) mkdirSync(join(root, d), { recursive: true });
  writeFileSync(join(root, 'scripts/features.js'), "module.exports = { FEATURES: [{ name: 'memories' }, { name: 'threads' }] };\n");
  writeFileSync(join(root, 'scripts/e2e/journeys/memories.js'), JOURNEY);
  writeFileSync(join(root, 'src/lib/__tests__/memories/memories.test.ts'), TESTS);
  writeFileSync(join(root, 'lines.md'), [
    `- ${person} a capture to come back when they pass its place again.`,
    '  Check: memories:"a later walk passing a flagged capture brings it back"',
    '  Grounds: VISION "Who it is for"; adjacent-apps "Moments that come back" (Day One)',
    '  Serves: Return',
    `- ${person} each memory pin to say it is a memory.`,
    '  Check: test:"memories MR7: a capture whose reminder card is showing has no memory pin"',
    '  Grounds: VISION "Who it is for"; not yet recorded',
    '  Serves: Return',
    `- ${person} to find a memory again by a word in it.`,
    '  Check: memories:"a word nobody checks"',
    '  Grounds: VISION "Who it is for"; not yet recorded',
    '  Serves: Return',
    '',
  ].join('\n'));
  const run = (...args: string[]) => spawnSync(process.execPath, [join(ROOT, 'scripts', 'expectations.js'), ...args], { cwd: root, env: { ...process.env, EXPECTATIONS_ROOT: root }, encoding: 'utf8' });
  const refused = run('draft', 'memories', '--file', join(root, 'lines.md'));
  assert.equal(refused.status, 1, 'a check it cannot find is refused at the draft');
  assert.match(refused.stderr, /memories:"a word nobody checks", which no journey check holds/);
  writeFileSync(join(root, 'lines.md'), readFileSync(join(root, 'lines.md'), 'utf8').replace('memories:"a word nobody checks"', 'pending "a word typed finds it"'));
  const drafted = run('draft', 'memories', '--file', join(root, 'lines.md'));
  assert.equal(drafted.status, 0, drafted.stderr);
  assert.equal(drafted.stdout, 'draft memories: E-memories-1, E-memories-2, E-memories-3 proposed in docs/expectations/memories.md\n');
  assert.equal(run('draft', 'memories', '--file', join(root, 'lines.md')).status, 1, 'the same lines twice');
  writeFileSync(join(root, 'scripts/e2e/journeys/memories.js'), JOURNEY.replace('a later walk passing a flagged capture brings it back', 'a later walk brings it back'));
  const checked = run('check');
  assert.equal(checked.status, 1, 'a check renamed in its journey');
  assert.equal(checked.stderr, 'expectations check: E-memories-1 names memories:"a later walk passing a flagged capture brings it back", which no journey check holds: fix the check (npm run expectations -- set-check) or add it\n');
  writeFileSync(join(root, 'scripts/e2e/journeys/memories.js'), JOURNEY);
  assert.equal(run('ratify', 'E-memories-1', '--by', 'proxy', '--date', '2026-11-21', '--answer', 'yes').status, 1, 'never the proxy');
  const ratified = run('ratify', 'E-memories-1', 'E-memories-2', '--by', 'owner', '--date', '2026-11-21', '--answer', 'Ratify as drafted');
  assert.equal(ratified.stdout, 'ratify: E-memories-1, E-memories-2 ratified 2026-11-21 ("Ratify as drafted")\n');
  assert.equal(run('due', 'memories', 'threads').stdout, 'threads\n', 'no line at all: draft');
  assert.equal(run('set-check', 'E-memories-3', '--check', 'memories:"a word nobody checks"').status, 1, 'set-check refuses a check it cannot find');
  assert.equal(run('set-check', 'E-memories-3', '--check', 'pending "a word typed finds the moment"').status, 0, 'pending stays pending');
  assert.equal(run('set-check', 'E-memories-1', '--check', 'pending "it comes back"').status, 1, 'a check that is there never does');
  assert.equal(run('set-check', 'E-memories-3', '--check', 'test:"memories MR8: the walker\'s area is read again"').status, 0);
  assert.equal(run('check').stdout, 'expectations check: 3 lines, 3 checks found, 0 pending, 0 missing\n');
  const listing = [
    'memories',
    `  E-memories-1 ratified 2026-11-21  ${person} a capture to come back when they pass its place again.`,
    '    check ok: memories:"a later walk passing a flagged capture brings it back"',
    '    serves Return',
    `  E-memories-2 ratified 2026-11-21  ${person} each memory pin to say it is a memory.`,
    '    check ok: test:"memories MR7: a capture whose reminder card is showing has no memory pin"',
    '    serves Return',
    `  E-memories-3 proposed  ${person} to find a memory again by a word in it.`,
    '    check ok: test:"memories MR8: the walker\'s area is read again"',
    '    serves Return',
    '',
  ].join('\n');
  const [first, second] = [run('list', 'memories'), run('list', 'memories')];
  assert.notEqual(first.pid, second.pid, 'two processes');
  assert.equal(first.stdout, listing);
  assert.equal(second.stdout, listing, 'each prints the store the same');
  assert.match(read('.claude/skills/tend/expectations.md'), /npm run expectations/);
});

// Decision 0244, "The verb of a line": each expectation line names the VISION verb it serves (Earn, Honour, Return).
// A line drafted or amended from now on carries `Serves:`; a ratified or declined line stored before stays as the
// owner answered it and passes without one; no operation adds a verb to a ratified line.
const unserved = (l: Draft): Draft => {
  const { serves: _serves, ...rest } = l;
  return rest;
};

test('expectations 0244: a draft names the verb each line serves, one or more of Earn, Honour and Return, and no other word', () => {
  assert.deepEqual(ex.VERBS, ['Earn', 'Honour', 'Return']);
  assert.deepEqual(ex.servesProblems('Earn'), []);
  assert.deepEqual(ex.servesProblems('Honour, Return'), []);
  for (const bad of ['', 'earn', 'Remember', 'Earn, Earn', 'Earn,, Return', 'Earn; Return']) assert.ok(ex.servesProblems(bad).length > 0, `"${bad}" is refused`);
  assert.match(ex.servesProblems('Remember')[0], /Earn, Honour or Return/);
  const none = ex.draft(store(), [unserved(line('a day of walks to read in the order they happened.'))]);
  assert.ok(none.problems.some((p) => /serves no verb/.test(p)), none.problems.join('\n'));
  assert.deepEqual(none.ids, [], 'refused whole');
  assert.ok(ex.draft(store(), [{ ...line('a day of walks in order.'), serves: 'Remember' }]).problems.some((p) => /Remember/.test(p)), 'another word');
  const d = ex.draft(store(), [{ ...line('a day of walks in order.'), serves: 'Honour,Return' }]);
  assert.deepEqual(d.problems, []);
  assert.equal(d.store.entries[3].serves, 'Honour, Return', 'written in one form');
  assert.match(ex.formatStore(d.store), /\n {2}Grounds: [^\n]*\n {2}Serves: Honour, Return\n$/);
  assert.deepEqual(ex.parseStore(ex.formatStore(d.store), 'memories').entries[3].serves, 'Honour, Return', 'and read back');
});

test('expectations 0244: --serves gives the verb to each line of the file without one, and is refused when it is another word or disagrees with a line', () => {
  const two = [unserved(line('a.')), { ...line('b.'), serves: 'Earn' }];
  assert.deepEqual(ex.withServes(two, 'Earn').lines.map((l) => l.serves), ['Earn', 'Earn']);
  assert.deepEqual(ex.withServes(two, undefined).lines.map((l) => l.serves), [undefined, 'Earn'], 'no flag: the lines as written');
  assert.ok(ex.withServes(two, 'Remember').problems.some((p) => /--serves/.test(p)), 'another word');
  assert.ok(ex.withServes([{ ...line('b.'), serves: 'Honour' }], 'Earn').problems.some((p) => /Honour/.test(p) && /Earn/.test(p)), 'a line naming another verb');
  assert.deepEqual(ex.withServes([{ ...line('b.'), serves: 'Honour' }], 'Honour').problems, [], 'the same verb twice agrees');
  assert.deepEqual(ex.parseDraft('- A person x\n  Check: pending "x"\n  Grounds: y\n  Serves: Earn\n').lines[0].serves, 'Earn');
  const root = tempRoot();
  const lines = [1, 2, 3].map((n) => [`- ${person} thing ${n}.`, '  Check: pending "it shows"', '  Grounds: VISION "Who it is for"; not yet recorded'].join('\n')).join('\n');
  writeFileSync(join(root, 'lines.md'), `${lines}\n`);
  const refused = cli(root, 'draft', 'memories', '--file', join(root, 'lines.md'));
  assert.equal(refused.status, 1, 'no verb at all');
  assert.match(refused.stderr, /serves no verb/);
  assert.equal(cli(root, 'draft', 'memories', '--file', join(root, 'lines.md'), '--serves', 'Wander').status, 1, 'another word');
  const drafted = cli(root, 'draft', 'memories', '--file', join(root, 'lines.md'), '--serves', 'Earn');
  assert.equal(drafted.status, 0, drafted.stderr);
  assert.equal((readFileSync(join(root, 'docs/expectations/memories.md'), 'utf8').match(/^ {2}Serves: Earn$/gm) ?? []).length, 3);
});

test('expectations 0244: an amendment names its verb; the ratified line it amends keeps none it was not given', () => {
  const a = ex.amend(store(), 'E-memories-1', { ...line('a capture to come back within 100 m of its place.'), serves: 'Return' });
  assert.deepEqual(a.problems, []);
  assert.equal(a.store.entries[3].serves, 'Return');
  assert.equal(a.store.entries[0].serves, undefined, 'the ratified line stands as the owner answered it');
  assert.ok(ex.amend(store(), 'E-memories-1', unserved(line('x.'))).problems.some((p) => /serves no verb/.test(p)));
  const root = tempRoot({ 'memories.md': STORE });
  writeFileSync(join(root, 'line.md'), `- ${person} a capture back within 100 m.\n  Check: pending "it shows"\n  Grounds: VISION "Who it is for"; not yet recorded\n`);
  assert.equal(cli(root, 'amend', 'E-memories-1', '--file', join(root, 'line.md')).status, 1, 'no verb');
  const done = cli(root, 'amend', 'E-memories-1', '--file', join(root, 'line.md'), '--serves', 'Return');
  assert.equal(done.status, 0, done.stderr);
  assert.match(readFileSync(join(root, 'docs/expectations/memories.md'), 'utf8'), /Amends: E-memories-1\n {2}Check: pending "it shows"\n {2}Grounds: [^\n]*\n {2}Serves: Return\n$/);
});

test('expectations 0244: check reads every Serves, fails a proposed line without one, and passes a ratified or declined line stored without one', () => {
  const i = index();
  const msgs = (s: Store) => ex.checkProblems([s], i, ['memories']).map((p) => p.message);
  assert.deepEqual(msgs(store()), [], 'E-memories-1 is ratified with no verb: grandfathered');
  const declined = ex.answer(store(), ['E-memories-3'], { as: 'declined', by: 'owner', date: '2026-11-21', answer: 'No' }).store;
  assert.deepEqual(msgs(ex.parseStore(ex.formatStore(declined).replace(/(E-memories-3[^]*?)  Serves: Return\n/, '$1'), 'memories')), [], 'a declined line without one');
  const bare = ex.parseStore(STORE.replace(/(E-memories-2[^]*?)  Serves: Return\n/, '$1'), 'memories');
  assert.deepEqual(bare.problems, [], 'it reads: the owner can still answer it');
  assert.ok(msgs(bare).some((p) => /E-memories-2/.test(p) && /serves no verb/.test(p)), msgs(bare).join('\n'));
  const wrong = ex.parseStore(STORE.replace('  Serves: Return\n', '  Serves: Remember\n'), 'memories');
  assert.ok(wrong.problems.some((p) => /E-memories-2/.test(p) && /Remember/.test(p)), wrong.problems.join('\n'));
  const onRatified = ex.parseStore(STORE.replace('  Answer: "Ratify', '  Serves: Earn, Earn\n  Answer: "Ratify'), 'memories');
  assert.ok(onRatified.problems.some((p) => /E-memories-1/.test(p)), 'a Serves on a ratified line is read too');
  assert.equal(cli(tempRoot({ 'memories.md': ex.formatStore(bare) }), 'check').status, 1);
});

test('expectations 0244: no operation and no agent commit gives a ratified line a verb, or changes a line\'s verb', () => {
  const owner = { as: 'ratified' as const, by: 'owner', date: '2026-11-21', answer: 'Ratify as drafted' };
  const r = ex.answer(store(), ['E-memories-2'], owner);
  assert.equal(r.store.entries[1].serves, 'Return', 'the answer keeps the verb the line was drafted with');
  assert.equal(r.store.entries[0].serves, undefined);
  assert.equal(ex.setCheck(store(), 'E-memories-1', 'picture:13-reminder').store.entries[0].serves, undefined, 'set-check leaves it alone');
  const given = STORE.replace('  Answer: "Ratify', '  Serves: Return\n  Answer: "Ratify');
  assert.ok(ex.editProblems(STORE, given, 'memories').some((p) => /E-memories-1/.test(p)), 'an agent commit giving a ratified line a verb');
  assert.ok(ex.editProblems(STORE, given, 'memories', "expectations memories: the owner's answer, 2026-11-21").some((p) => /E-memories-1/.test(p)), 'nor the answer commit');
  assert.ok(ex.editProblems(STORE, STORE.replace('  Serves: Return\n', '  Serves: Earn\n'), 'memories').some((p) => /E-memories-2/.test(p)), 'a proposed line\'s verb is its words');
  const answered = ex.formatStore(r.store);
  assert.deepEqual(ex.editProblems(STORE, answered, 'memories', "expectations memories: the owner's answer, 2026-11-21"), [], 'the answer commit as the script writes it');
  assert.ok(ex.editProblems(STORE, answered.replace(/(E-memories-2[^]*?)  Serves: Return\n/, '$1'), 'memories', "expectations memories: the owner's answer, 2026-11-21").length > 0, 'nor drops it');
});

test('expectations 0244: the store form the lens shows is the form the script reads, verb and all', () => {
  // Behaviour where there is some: the example in expectations.md, and every Serves it quotes, read by the script itself.
  const doc = read('.claude/skills/tend/expectations.md');
  const block = /## The store[\s\S]*?```\n([\s\S]*?)```/.exec(doc)?.[1] ?? '';
  const example = ex.parseStore(block, 'memories');
  assert.deepEqual(example.problems, [], 'the example reads');
  assert.equal(example.entries.length, 1);
  assert.deepEqual(ex.servesProblems(example.entries[0].serves ?? ''), [], 'its verb is one the script takes');
  const quoted = [...doc.matchAll(/`Serves: ([^`<]+)`/g)].map((m) => m[1]);
  assert.ok(quoted.length >= 2, 'the doc quotes a verb with a clause and a flagged line');
  for (const q of quoted) assert.deepEqual(ex.servesProblems(q), [], q);
  // The steward's item 8 is prose a subagent reads: no test can watch it ask a question, so its words are held instead.
  const steward = read('.claude/agents/steward.md').replace(/\s+/g, ' ');
  assert.match(steward, /question to ask of each verb it names/, 'each verb named is asked its question (S3)');
  assert.match(steward, /flagged to the owner with your reason/, 'a line serving none goes to the owner, never dropped by the steward (0245)');
  assert.doesNotMatch(steward, /serving none is dropped/);
  assert.match(read('scripts/expectations.js'), /names at least one/, 'the header (S3)');
});

// Decision 0245, the owner's answers to run 17's review: a ratified line with no verb gets one only by a verb-only
// amendment the owner answers; a line upholding an Always line names its feature's verb and says how in a clause; a
// line serving none goes to the owner flagged with the steward's reason, dropped only by the owner's answer.
const verbOnly = (s: Store, id: string, serves: string): Draft => {
  const t = s.entries.find((e) => e.id === id)!;
  return { text: t.text, check: t.check, grounds: t.grounds, serves };
};
const ANSWERED = "expectations memories: the owner's answer, 2026-11-21";

test('expectations 0244 audit 1: an amendment adding only a verb to a ratified line is proposed, and the answer commit supersedes the line with it', () => {
  const a = ex.amend(store(), 'E-memories-1', verbOnly(store(), 'E-memories-1', 'Return'));
  assert.deepEqual(a.problems, []);
  assert.deepEqual(a.ids, ['E-memories-4']);
  assert.deepEqual([a.store.entries[3].status, a.store.entries[3].amends, a.store.entries[3].text, a.store.entries[3].serves], ['proposed', 'E-memories-1', store().entries[0].text, 'Return']);
  assert.deepEqual(a.store.entries[0], store().entries[0], 'the line stands as the owner answered it');
  assert.deepEqual(ex.editProblems(STORE, ex.formatStore(a.store), 'memories'), [], 'the agent commit that proposes it');
  const r = ex.answer(a.store, ['E-memories-4'], { as: 'ratified', by: 'owner', date: '2026-11-21', answer: 'Ratify as drafted' });
  assert.deepEqual(r.problems, []);
  assert.equal(r.store.entries[0].status, 'superseded');
  assert.equal(r.store.entries[0].by, 'E-memories-4');
  assert.deepEqual(ex.editProblems(ex.formatStore(a.store), ex.formatStore(r.store), 'memories', ANSWERED), [], 'the owner\'s answer commit');
  assert.ok(ex.amend(a.store, 'E-memories-1', verbOnly(a.store, 'E-memories-1', 'Earn')).problems.some((p) => /open amendment/.test(p)), 'one open at a time');
  assert.ok(ex.amend(r.store, 'E-memories-4', verbOnly(r.store, 'E-memories-4', 'Earn')).problems.some((p) => /already serves/.test(p)), 'a line with a verb changes it only with its words');
  assert.ok(ex.amend(store(), 'E-memories-1', { ...verbOnly(store(), 'E-memories-1', 'Return'), grounds: 'VISION "Who it is for"; not yet recorded' }).problems.some((p) => /keeps the line's check and grounds/.test(p)));
  assert.ok(ex.amend(store(), 'E-memories-1', unserved(verbOnly(store(), 'E-memories-1', 'Return'))).problems.some((p) => /names a verb/.test(p)), 'a verb-only amendment names a verb, or none with its reason (0245 audit 7)');
  const upper = { ...verbOnly(store(), 'E-memories-1', 'Return'), text: store().entries[0].text.replace('A person', 'A  person') };
  assert.ok(ex.amend(store(), 'E-memories-1', upper).problems.some((p) => /already/.test(p)), 'the same words written otherwise are still a duplicate');
  const root = tempRoot({ 'memories.md': STORE });
  const done = cli(root, 'amend', 'E-memories-1', '--serves', 'Return');
  assert.equal(done.status, 0, done.stderr);
  assert.equal(done.stdout, 'amend: E-memories-4 proposed, amending E-memories-1, in docs/expectations/memories.md\n');
  const written = readFileSync(join(root, 'docs/expectations/memories.md'), 'utf8');
  assert.ok(written.startsWith(STORE), 'the file only grows');
  assert.equal(ex.parseStore(written, 'memories').entries[3].text, store().entries[0].text);
});

test('expectations 0244 audit 1b: list names a line in force with no verb as awaiting the owner\'s verb, and the amendment that proposes one', () => {
  const lines = (s: Store) => ex.listText([s], index()).split('\n').filter((l) => /^ {4}serves/.test(l));
  assert.equal(lines(store())[0], '    serves not named: awaiting the owner\'s verb');
  const a = ex.amend(store(), 'E-memories-1', verbOnly(store(), 'E-memories-1', 'Return')).store;
  assert.equal(lines(a)[0], '    serves not named: awaiting the owner\'s verb (E-memories-4 proposes Return)');
  const r = ex.answer(a, ['E-memories-4'], { as: 'ratified', by: 'owner', date: '2026-11-21', answer: 'yes' }).store;
  assert.equal(lines(r)[0], '    serves not named', 'superseded: no longer in force');
  assert.equal(lines(r)[3], '    serves Return');
});

test('expectations 0244 audit 2: an agent commit adding a proposed line without Serves, or with a ratified line\'s words, is refused', () => {
  const added = (entry: string) => ex.editProblems(STORE, `${STORE}${entry}`, 'memories');
  const bare = `- E-memories-4 [proposed] ${person} a day of walks in order.\n  Check: pending "x"\n  Grounds: VISION "Who it is for"; not yet recorded\n`;
  assert.ok(added(bare).some((p) => /E-memories-4/.test(p) && /Serves/.test(p)), 'no verb');
  assert.deepEqual(added(bare.replace('recorded\n', 'recorded\n  Serves: Return\n')), [], 'with one');
  const same = `- E-memories-4 [proposed] ${store().entries[1].text}\n  Check: pending "x"\n  Grounds: VISION "Who it is for"; not yet recorded\n  Serves: Return\n`;
  assert.ok(added(same).some((p) => /E-memories-4/.test(p) && /E-memories-2/.test(p)), 'another line\'s words');
  const t = store().entries[0];
  const amendBy = (serves: string, grounds = t.grounds) => `- E-memories-4 [proposed] ${t.text}\n  Amends: E-memories-1\n  Check: ${t.check}\n  Grounds: ${grounds}\n  Serves: ${serves}\n`;
  assert.deepEqual(added(amendBy('Return')), [], 'a verb-only amendment, by hand as the script writes it');
  assert.ok(added(amendBy('Return', 'VISION "Who it is for"; not yet recorded')).some((p) => /E-memories-4/.test(p)), 'words of a line with other grounds');
  const twice = STORE.replace('  Serves: Return\n', '');
  const msg = ex.checkProblems([ex.parseStore(twice, 'memories')], index(), ['memories']).map((p) => p.message).join('\n');
  assert.match(msg, /E-memories-2 is proposed and serves no verb: the owner's answer clears it/);
});

test('expectations 0244 audit 3: a flag an operation does not take, and a flag with no word after it, are refused', () => {
  const root = tempRoot({ 'memories.md': STORE });
  const ratified = cli(root, 'ratify', 'E-memories-2', '--by', 'owner', '--date', '2026-11-21', '--answer', 'Yes', '--serves', 'Earn');
  assert.equal(ratified.status, 1);
  assert.match(ratified.stderr, /ratify takes no --serves/);
  assert.equal(readFileSync(join(root, 'docs/expectations/memories.md'), 'utf8'), STORE, 'nothing written');
  assert.match(cli(root, 'set-check', 'E-memories-3', '--check', 'picture:13-reminder', '--serves', 'Earn').stderr, /set-check takes no --serves/);
  writeFileSync(join(root, 'lines.md'), `- ${person} a.\n  Check: pending "x"\n  Grounds: VISION "Who it is for"; not yet recorded\n`);
  const swallowed = cli(root, 'amend', 'E-memories-1', '--serves', '--file', join(root, 'lines.md'));
  assert.equal(swallowed.status, 1);
  assert.match(swallowed.stderr, /--serves takes a word after it/);
  assert.match(cli(root, 'draft', 'threads', '--file', join(root, 'lines.md'), '--serves').stderr, /--serves takes a word after it/);
});

test('expectations 0244 audit 4: --serves fills a line whose Serves is empty', () => {
  const read2 = ex.parseDraft(`- ${person} a.\n  Check: pending "x"\n  Grounds: VISION "Who it is for"; not yet recorded\n  Serves: \n`);
  assert.deepEqual(read2.problems, []);
  const w = ex.withServes(read2.lines, 'Earn');
  assert.deepEqual(w.problems, []);
  assert.equal(w.lines[0].serves, 'Earn');
});

test('expectations 0244 audit 5: a line flagged as serving no verb is logged as such, apart from a Never line', () => {
  const tend = createRequire(__filename)(join(ROOT, 'scripts', 'tend.js')) as { logProblems(g: unknown): string[] };
  const run = (lines: unknown[]) => tend.logProblems({ mode: 'triage', deploy: 'none', base: 'abcdef1', expectations: { lines } });
  assert.deepEqual(run([{ id: 'E-memories-2', is: 'lacking', provisional: true, serves: 'none' }]), []);
  assert.ok(run([{ id: 'E-memories-2', is: 'lacking', provisional: true, serves: 'Return' }]).some((p) => /serves/.test(p)), 'serves is "none" or left out');
  const flagged = ex.parseStore(STORE.replace('  Serves: Return\n', '  Serves: none; it reads as what map apps have, not what this person needs\n'), 'memories');
  assert.deepEqual(flagged.problems, []);
  const refs = (l: { id: string; is: string; provisional?: boolean; serves?: string }) => ex.logRefProblems([l], [flagged], index());
  assert.deepEqual(refs({ id: 'E-memories-2', is: 'lacking', provisional: true, serves: 'none' }), []);
  assert.ok(refs({ id: 'E-memories-2', is: 'lacking', provisional: true }).some((p) => /serves.*none/.test(p)), 'a flagged line is logged so');
  assert.ok(refs({ id: 'E-memories-3', is: 'lacking', provisional: true, serves: 'none' }).some((p) => /E-memories-3/.test(p)), 'and only a flagged one');
  assert.match(read('.claude/skills/tend/expectations.md'), /"serves":"none"/);
  assert.doesNotMatch(read('.claude/skills/tend/expectations.md'), /"never":"The three verbs/, 'never names a Never line only');
});

test('expectations 0245: a line upholding an Always line names its feature\'s verb and how, in a clause; a line serving none names the steward\'s reason', () => {
  for (const ok of ['Earn; upholds "Guidance is structural": the card says what the street holds', 'Earn, Return; it serves both', 'none; it reads as what map apps have']) assert.deepEqual(ex.servesProblems(ok), [], ok);
  for (const bad of ['none', 'none;', 'none, Earn; why', 'Earn;', ' ; why', 'Remember; why']) assert.ok(ex.servesProblems(bad).length > 0, `"${bad}" is refused`);
  assert.match(ex.servesProblems('none')[0], /reason/);
  const d = ex.draft(store(), [{ ...line('a day of walks in order.'), serves: 'Return,Earn ;  how it comes back' }]);
  assert.deepEqual(d.problems, []);
  assert.equal(d.store.entries[3].serves, 'Earn, Return; how it comes back', 'one form: verbs in VISION\'s order, then the clause');
  const flagged = ex.draft(store(), [{ ...line('a day of walks in order.'), serves: 'none; it reads as what map apps have' }]);
  assert.deepEqual(flagged.problems, [], 'a line serving none is drafted, flagged, for the owner');
  const s = flagged.store;
  assert.deepEqual(ex.checkProblems([s], index(), ['memories']), [], 'check takes it');
  assert.equal(ex.listText([s], index()).split('\n').filter((l) => /serves none/.test(l))[0], '    serves none, flagged for the owner: it reads as what map apps have');
  const dropped = ex.answer(s, ['E-memories-4'], { as: 'declined', by: 'owner', date: '2026-11-21', answer: 'Drop it' });
  assert.equal(dropped.store.entries[3].status, 'declined', 'the owner\'s answer drops it');
  assert.ok(ex.withServes([unserved(line('a.'))], 'none').problems.some((p) => /reason/.test(p)), '--serves none without the reason');
});

// Run 17's second review (decision 0245): the verb-only amendment's edges, held the same in the script and the gate.
const declineAll = (s: Store, ids: string[]) => ex.answer(s, ids, { as: 'declined', by: 'owner', date: '2026-11-21', answer: 'Not that verb' }).store;

test('expectations 0245 audit 1: a verb-only amendment is proposed again after the owner declines one', () => {
  const first = ex.amend(store(), 'E-memories-1', verbOnly(store(), 'E-memories-1', 'Return')).store;
  const declined = declineAll(first, ['E-memories-4']);
  const again = ex.amend(declined, 'E-memories-1', verbOnly(declined, 'E-memories-1', 'Earn'));
  assert.deepEqual(again.problems, []);
  assert.deepEqual(again.ids, ['E-memories-5']);
  assert.deepEqual(ex.editProblems(ex.formatStore(declined), ex.formatStore(again.store), 'memories'), [], 'and the gate takes it');
  const other = ex.amend(declined, 'E-memories-1', { ...line('x.'), text: store().entries[1].text });
  assert.ok(other.problems.some((p) => /already E-memories-2/.test(p)), 'another line\'s words stay a duplicate');
  const worded = declineAll(ex.amend(store(), 'E-memories-1', line('a capture back within 100 m.')).store, ['E-memories-4']);
  assert.ok(ex.amend(worded, 'E-memories-1', line('a capture back within 100 m.')).problems.some((p) => /already E-memories-4/.test(p)), 'a declined amendment in other words is not proposed again');
  const byHand = `${ex.formatStore(worded)}- E-memories-5 [proposed] ${person} a capture back within 100 m.\n  Amends: E-memories-1\n  Check: pending "it shows"\n  Grounds: VISION "Who it is for"; not yet recorded\n  Serves: Return\n`;
  assert.ok(ex.editProblems(ex.formatStore(worded), byHand, 'memories').some((p) => /E-memories-5/.test(p) && /E-memories-4/.test(p)), 'nor by hand');
});

test('expectations 0245 audit 2: a hand-written verb-only amendment of a line not ratified, or beside an open amendment, is refused', () => {
  const t = store().entries[1];
  const of = (id: string, text: string, check: string, grounds: string) => `- E-memories-9 [proposed] ${text}\n  Amends: ${id}\n  Check: ${check}\n  Grounds: ${grounds}\n  Serves: Earn\n`;
  assert.ok(ex.editProblems(STORE, STORE + of('E-memories-2', t.text, t.check, t.grounds), 'memories').some((p) => /E-memories-9/.test(p) && /proposed/.test(p)), 'its target is proposed');
  const open = ex.formatStore(ex.amend(store(), 'E-memories-1', line('a capture back within 100 m.')).store);
  const r = store().entries[0];
  assert.ok(ex.editProblems(open, open + of('E-memories-1', r.text, r.check, r.grounds), 'memories').some((p) => /E-memories-9/.test(p) && /open amendment/.test(p)), 'beside an open amendment');
  assert.deepEqual(ex.editProblems(STORE, STORE + of('E-memories-1', r.text, r.check, r.grounds), 'memories'), [], 'the one the script would write');
});

test('expectations 0245 audit 3: a clause with no words, or only verbs in any case, is refused', () => {
  for (const bad of ['Earn; ,', 'Earn; .', 'Earn; earn', 'Earn; RETURN, honour', 'none; .']) assert.ok(ex.servesProblems(bad).length > 0, `"${bad}" is refused`);
  assert.deepEqual(ex.servesProblems('Earn; brings what is around where you stand into view'), []);
});

test('expectations 0245 audit 4: amend of an unknown id with --serves and no --file names the id, and reads no stdin', () => {
  const root = tempRoot({ 'memories.md': STORE });
  const r = spawnSync(process.execPath, [join(ROOT, 'scripts', 'expectations.js'), 'amend', 'E-memories-99', '--serves', 'Earn'], { cwd: root, env: { ...process.env, EXPECTATIONS_ROOT: root }, encoding: 'utf8', input: '' });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /E-memories-99 is no line of docs\/expectations\/memories\.md/);
});

test('expectations 0245 audit 5: a bare "Serves:" reads as empty, and --serves fills it', () => {
  const read2 = ex.parseDraft(`- ${person} a.\n  Check: pending "x"\n  Grounds: VISION "Who it is for"; not yet recorded\n  Serves:\n`);
  assert.deepEqual(read2.problems, []);
  assert.equal(ex.withServes(read2.lines, 'Earn').lines[0].serves, 'Earn');
});

test('expectations 0245 audit 6: a flag given twice is refused', () => {
  const root = tempRoot({ 'memories.md': STORE });
  const r = cli(root, 'ratify', 'E-memories-2', '--by', 'owner', '--date', '2026-11-21', '--answer', 'Yes', '--answer', 'No');
  assert.equal(r.status, 1);
  assert.match(r.stderr, /--answer is given twice/);
  assert.equal(readFileSync(join(root, 'docs/expectations/memories.md'), 'utf8'), STORE, 'nothing written');
  assert.match(cli(root, 'amend', 'E-memories-1', '--serves', 'Earn', '--serves', 'Return').stderr, /--serves is given twice/);
});

test('expectations 0245 audit 7: a ratified line is flagged to the owner by a verb-only amendment serving none; ratified, it stays in force serving none', () => {
  const flag = ex.amend(store(), 'E-memories-1', verbOnly(store(), 'E-memories-1', 'none; it reads as what map apps have, not what this person needs'));
  assert.deepEqual(flag.problems, []);
  assert.equal(flag.store.entries[3].serves, 'none; it reads as what map apps have, not what this person needs');
  assert.ok(ex.amend(store(), 'E-memories-1', verbOnly(store(), 'E-memories-1', 'none')).problems.some((p) => /reason/.test(p)), 'with the steward\'s reason');
  assert.deepEqual(ex.editProblems(STORE, ex.formatStore(flag.store), 'memories'), [], 'the gate takes it');
  const kept = ex.answer(flag.store, ['E-memories-4'], { as: 'ratified', by: 'owner', date: '2026-11-21', answer: 'Keep it, serving none' }).store;
  assert.deepEqual(kept.entries.filter((e) => e.status === 'ratified').map((e) => e.id), ['E-memories-4'], 'in force, by the owner\'s choice');
  assert.match(ex.listText([kept], index()), /E-memories-4 ratified[^\n]*\n[^\n]*\n {4}serves none, flagged for the owner: it reads as/);
  const doc = read('.claude/skills/tend/expectations.md').replace(/\s+/g, ' ');
  assert.match(doc, /whatever its `Serves:`/, 'a Never line is dropped by the run (S5)');
  assert.match(doc, /retire/, 'what a retire answer would need');
  assert.match(doc, /`map`[^.]*Earn and Return/, 'the map\'s verbs, the orchestrator\'s ruling');
});

test('expectations serve: the owner gives a line flagged none, or naming no verb, its verb, recorded with the words and date in the answer commit (decision 0261)', () => {
  const flaggedLine = [
    `- E-memories-4 [declined 2026-12-01] ${person} the way they follow to stay a glance.`,
    '  Check: pending "the way reads at a glance"',
    '  Grounds: VISION "Who it is for"; not yet recorded',
    '  Serves: none; it reads as what map apps have, not what this person notices',
    '  Answer: "Decline 4 (Recommended)" (the owner, 2026-12-01)',
    '',
  ].join('\n');
  const FLAGGED = STORE + flaggedLine;
  const s = ex.parseStore(FLAGGED, 'memories');
  assert.deepEqual(s.problems, []);
  const owner = { by: 'owner', date: '2026-11-23', answer: 'Earn and Honour (Recommended)' };
  const how = 'earn; the way they chose stays a glance, so their eyes go back to the street';
  const r = ex.serve(s, ['E-memories-4'], { ...owner, serves: how });
  assert.deepEqual(r.problems, []);
  const served = r.store.entries.find((e) => e.id === 'E-memories-4')!;
  assert.equal(served.serves, 'Earn; the way they chose stays a glance, so their eyes go back to the street; the owner\'s verb, "Earn and Honour (Recommended)" (the owner, 2026-11-23)');
  const was = s.entries.find((e) => e.id === 'E-memories-4')!;
  assert.deepEqual({ ...served, serves: was.serves }, was, 'only its Serves changes: its words, status, check, grounds and answer stand');
  assert.deepEqual(ex.serve(s, ['E-memories-1'], { ...owner, serves: 'Return' }).problems, [], 'a line answered before 0244, naming none');
  assert.equal(ex.serve(s, ['E-memories-1'], { ...owner, serves: 'Return' }).store.entries[0].serves, 'Return; the owner\'s verb, "Earn and Honour (Recommended)" (the owner, 2026-11-23)');

  const refused = (ids: string[], o: Partial<typeof owner & { serves: string }>, why: RegExp, what: string) =>
    assert.ok(ex.serve(s, ids, { ...owner, serves: 'Earn', ...o }).problems.some((p) => why.test(p)), what);
  refused(['E-memories-4'], { by: 'proxy' }, /only the owner/, 'never the proxy');
  refused(['E-memories-4'], { date: '23 Nov' }, /YYYY-MM-DD/, 'a date');
  refused(['E-memories-4'], { answer: '' }, /verbatim/, 'the owner\'s words');
  refused(['E-memories-4'], { answer: 'Earn\nand Honour' }, /one line/, 'on one line');
  refused(['E-memories-4'], { serves: 'Notice' }, /no verb/, 'one of the three verbs');
  refused(['E-memories-4'], { serves: 'none; why' }, /a verb/, 'a verb, not none');
  refused(['E-memories-2'], {}, /already serves Return/, 'a line that serves a verb changes it only by an amendment');
  refused(['E-memories-9'], {}, /no line/, 'a line of the file');
  refused([], {}, /no line named/, 'a line named');
  const superseded = ex.answer(ex.amend(s, 'E-memories-1', line('a capture to come back within 100 m.')).store, ['E-memories-5'], { as: 'ratified', by: 'owner', date: '2026-11-21', answer: 'yes' }).store;
  assert.ok(ex.serve(superseded, ['E-memories-1'], { ...owner, serves: 'Return' }).problems.some((p) => /superseded/.test(p)), 'a superseded line is out of force');

  // The gate: only the owner's answer commit, dated as the answer, gives a line its verb; nothing else moves with it.
  const after = ex.formatStore(r.store);
  const subject = "expectations memories: the owner's answer, 2026-11-23";
  assert.deepEqual(ex.editProblems(FLAGGED, after, 'memories', subject), []);
  assert.ok(ex.editProblems(FLAGGED, after, 'memories', 'fix memories: a tidy').some((p) => /E-memories-4/.test(p)), 'any other commit is refused');
  assert.ok(ex.editProblems(FLAGGED, after, 'memories', subject.replace('2026-11-23', '2026-12-19')).some((p) => /E-memories-4/.test(p)), 'dated as the commit says');
  assert.ok(ex.editProblems(FLAGGED, after.replace('to stay a glance', 'to stay readable'), 'memories', subject).some((p) => /E-memories-4/.test(p)), 'its words stay');
  const byHand = FLAGGED.replace('Serves: none; it reads as what map apps have, not what this person notices', 'Serves: Earn; the way stays a glance');
  assert.ok(ex.editProblems(FLAGGED, byHand, 'memories', subject).some((p) => /E-memories-4/.test(p)), 'a verb with no owner\'s words is a hand edit');
  const g = gitRoot();
  g.commit(FLAGGED, `the flagged line${TRAILERS}`);
  const ok = g.commit(after, `${subject}${TRAILERS}`);
  assert.equal(g.gate(ok).status, 0, g.gate(ok).stderr);

  // No drafted line carries the owner's verb: it is serve's to write.
  const forged = { ...line('a day in order.'), serves: 'Return; the owner\'s verb, "yes" (the owner, 2026-11-23)' };
  assert.ok(ex.draft(store(), [forged]).problems.some((p) => /owner's verb/.test(p)), 'draft refuses it');
  const forgedStore = STORE + `- E-memories-4 [proposed] ${person} a day in order.\n  Check: pending "it shows"\n  Grounds: VISION "Who it is for"; not yet recorded\n  Serves: Return; the owner's verb, "yes" (the owner, 2026-11-23)\n`;
  assert.ok(ex.editProblems(STORE, forgedStore, 'memories').some((p) => /owner's verb/.test(p)), 'and so does the gate, by hand');

  // The command, and its usage.
  const root = tempRoot({ 'memories.md': FLAGGED });
  const run = cli(root, 'serve', 'E-memories-4', how, '--by', 'owner', '--date', '2026-11-23', '--answer', 'Earn and Honour (Recommended)');
  assert.equal(run.status, 0, run.stderr);
  assert.equal(readFileSync(join(root, 'docs/expectations/memories.md'), 'utf8'), after);
  assert.match(cli(root, 'serve', 'E-memories-4', 'Earn', '--by', 'owner', '--date', '2026-11-23', '--answer', 'x', '--file', 'y').stderr, /serve takes no --file/);
  assert.match(cli(root, 'help').stderr, /serve <id>/);
  const doc = read('.claude/skills/tend/expectations.md').replace(/\s+/g, ' ');
  assert.match(doc, /`walk-screen`[^.]*Earn and Honour[^.]*0261/, 'the walk screen\'s ruling');
  assert.doesNotMatch(doc, /no other feature has a ruling/);
  assert.match(doc, /npm run expectations -- serve/);
});
