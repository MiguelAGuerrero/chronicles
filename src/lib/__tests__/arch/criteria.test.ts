// @tree-wide: every spec's criteria against every test, the criteria baseline, the test-first history check and the procedures
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';

// Every criterion has a status, and test-first shows in the history (specs/test-organization, TG20-TG26).

const ROOT = join(__dirname, '..', '..', '..', '..');
const load = createRequire(__filename);
const read = (rel: string) => readFileSync(join(ROOT, rel), 'utf8');
const tmp = mkdtempSync(join(tmpdir(), 'criteria-'));
after(() => rmSync(tmp, { recursive: true, force: true }));

type Problem = { slug: string; id: string; message: string };
type Criteria = {
  criteriaProblems(o: {
    specs: { slug: string; ids: string[] }[];
    named: (slug: string) => Set<string>;
    retired: Record<string, string[]>;
    untested: Record<string, Record<string, string>>;
    baseline: string[];
    inProgress: Record<string, { branch: string; since: string }>;
    today: string;
  }): Problem[];
  check(root: string, today?: string): Problem[];
  criteriaWarnings(o: { inProgress: Record<string, { branch: string; since: string }>; today: string }): { slug: string; message: string }[];
  warnings(root?: string, today?: string): { slug: string; message: string }[];
  BASELINE_FILE: string;
};
const criteria = load(join(ROOT, 'scripts', 'criteria.js')) as Criteria;
const BASE = {
  specs: [{ slug: 'rides', ids: ['R1', 'R2', 'R3', 'R4', 'R5', 'R6'] }],
  named: () => new Set(['R1']),
  retired: { rides: ['R2'] },
  untested: { rides: { R3: 'device: the phone\'s background task', R4: 'deferred: the owner, Nov 4, waits on GPX export' } },
  baseline: ['rides:R5'],
  inProgress: {},
  today: '2026-11-05',
};

test('TG20 a live criterion needs a test, a retirement, a reason not to test it, or a baseline entry', () => {
  assert.deepEqual(criteria.criteriaProblems(BASE).map((p) => p.id), ['R6']);
  const msg = criteria.criteriaProblems(BASE)[0].message;
  for (const way of ['a test named by its id', 'RETIRED', 'UNTESTED', 'scripts/criteria.baseline.json']) assert.ok(msg.includes(way), `the message names ${way}: ${msg}`);
  // An untested entry needs a kind and a reason.
  const bad = criteria.criteriaProblems({ ...BASE, named: () => new Set(['R1', 'R6']), untested: { rides: { R3: 'device', R4: 'later: someday' } } });
  assert.deepEqual(bad.map((p) => p.id).sort(), ['R3', 'R4']);
  assert.match(bad[0].message, /device: <why>|deferred: <why>/);
});

test('TG20 this repo: every live criterion has a status, and the docs check runs the gate', () => {
  assert.deepEqual(criteria.check(ROOT).map((p) => `${p.slug}:${p.id} ${p.message}`), []);
  // A test declared in a helper counts too: the Db contract suite (dbContract.ts) names WK19 and the FC7 cases.
  const { namedIn, unitTests } = load(join(ROOT, 'scripts', 'check-specs.js')) as { namedIn(f: string[]): Set<string>; unitTests(): string[] };
  assert.ok(unitTests().some((f) => f.endsWith('dbContract.ts')), 'the contract suite is read');
  assert.ok(namedIn(unitTests()).has('WK19'), 'WK19, tested in the contract suite, is named');
  assert.match(read('scripts/check-docs.js'), /require\('\.\/criteria'\)/);
});

test('TG21 the baseline only shrinks: a stale entry fails until removed, and its size has a ceiling', () => {
  const stale = criteria.criteriaProblems({ ...BASE, named: () => new Set(['R1', 'R5', 'R6']) });
  assert.deepEqual(stale.map((p) => p.id), ['R5']);
  assert.match(stale[0].message, /remove it from scripts\/criteria\.baseline\.json/);
  const baseline = JSON.parse(read('scripts/criteria.baseline.json')) as string[];
  // Lower the ceiling as entries go; never raise it (functional-core audit 7's rule, for criteria).
  const CEILING = 27;
  assert.ok(baseline.length <= CEILING, `the baseline grew: ${baseline.length} entries, ceiling ${CEILING}`);
  assert.deepEqual([...baseline].sort(), baseline, 'kept sorted');
});

test('TG22 a spec in progress is exempt for 10 days (a warning after the seventh), then fails', () => {
  const building = { ...BASE, named: () => new Set<string>(), retired: {}, untested: {}, baseline: [], inProgress: { rides: { branch: 'claude/rides', since: '2026-11-01' } } };
  assert.deepEqual(criteria.criteriaProblems({ ...building, today: '2026-11-05' }), []);
  assert.deepEqual(criteria.criteriaProblems({ ...building, today: '2026-11-09' }), [], 'day 8 only warns (check fix P7)');
  const old = criteria.criteriaProblems({ ...building, today: '2026-11-12' });
  assert.equal(old.length, 1);
  assert.match(old[0].message, /in progress since 2026-11-01.*claude\/rides/);
});

test('check fix P7: an entry in IN_PROGRESS is silent to 7 days, warns on days 8-10 and fails from day 11', () => {
  const entry = { branch: 'claude/rides', since: '2026-11-01' };
  const specs = { ...BASE, named: () => new Set<string>(), retired: {}, untested: {}, baseline: [], inProgress: { rides: entry } };
  const at = (today: string) => ({
    fails: criteria.criteriaProblems({ ...specs, today }).length,
    warns: criteria.criteriaWarnings({ inProgress: { rides: entry }, today }),
  });
  for (const [today, age] of [['2026-11-08', 7], ['2026-11-09', 8], ['2026-11-11', 10], ['2026-11-12', 11]] as const) {
    const { fails, warns } = at(today);
    if (age <= 10) assert.equal(fails, 0, `age ${age} does not fail`);
    else assert.equal(fails, 1, `age ${age} fails`);
    if (age === 8 || age === 10) {
      assert.equal(warns.length, 1, `age ${age} warns`);
      // The warning names the entry, its age and the date it starts to fail (the 11th day).
      assert.match(warns[0].message, /rides/);
      assert.match(warns[0].message, new RegExp(`${age} days`));
      assert.match(warns[0].message, /2026-11-12/);
    } else assert.deepEqual(warns, [], `age ${age} has no warning`);
  }
  assert.deepEqual(at('2026-11-01').warns, [], 'a fresh entry is silent');
  assert.deepEqual(criteria.criteriaWarnings({ inProgress: { rides: { branch: 'b', since: '2026-12-10' } }, today: '2026-12-01' }), [], 'a date ahead is silent');
  assert.match(read('scripts/check-docs.js'), /require\('\.\/criteria'\)\.warnings\(/, 'the docs check prints the warnings');
});

test('check fix P7: the three entries the owner set waiting on Jan 2 are out of IN_PROGRESS, each untested criterion with its reason (decision 0313)', () => {
  const { IN_PROGRESS, UNTESTED } = load(join(ROOT, 'scripts', 'features.js')) as { IN_PROGRESS: Record<string, unknown>; UNTESTED: Record<string, Record<string, string>> };
  for (const slug of ['drive-in-the-outing', 'shop-facets', 'town-fixtures']) {
    // A slice that begins puts its spec back in IN_PROGRESS and takes its rows out of UNTESTED: never both.
    assert.ok((slug in IN_PROGRESS) !== (slug in UNTESTED), slug);
    for (const [id, why] of Object.entries(UNTESTED[slug] ?? {})) assert.match(why, /^deferred: .*decision 0313|^deferred: held by/, `${slug}:${id}`);
  }
  assert.deepEqual(criteria.check(ROOT, '2026-12-01').map((p) => `${p.slug}:${p.id}`), [], 'none fails');
  assert.deepEqual(criteria.warnings(ROOT, '2026-12-01'), [], 'none warns');
});

test('TG23 a todo is not a test: an id named only by a todo unit test or check.todo counts as untested', () => {
  const { namedIn } = load(join(ROOT, 'scripts', 'check-specs.js')) as { namedIn(files: string[]): Set<string> };
  const f = join(tmp, 'todo.test.ts');
  writeFileSync(f, [
    "test('XX1: real', () => {});",
    "test('XX2: before the code', { todo: 'test first' }, () => {});",
    "check(ok, 'XX3: real check');",
    "check.todo(ok, 'XX4: before the code');",
  ].join('\n'));
  const got = namedIn([f]);
  assert.ok(got.has('XX1') && got.has('XX3'));
  assert.ok(!got.has('XX2') && !got.has('XX4'), [...got].join(' '));
});

type Call = { name: string; kind: 'todo' | 'real' | 'unknown'; why?: string; line: number };
type TestFirst = {
  testFirst(ids: string[], commits: ({ sha: string } & ({ lines: string[] } | { calls: Call[] }))[], renamed?: Record<string, string>): { id: string; ok: boolean; why: string }[];
  callsOf(source: string, fileName?: string): Call[];
};
const tf = load(join(ROOT, 'scripts', 'test-first.js')) as TestFirst;
const kinds = (src: string) => tf.callsOf(src).map((c) => `${c.kind} ${c.name}`);

test('TG24 test-first: an id on the line after its call opens is read with that call', () => {
  // fix P6: the calls are read from the file's syntax, so a call's id may sit on any line of it.
  const calls = tf.callsOf([
    'check.todo(!!(u && x), ',
    "  'XX1: the pill has Undo and a Close');",
    "check(ok, 'XX2: on one line');",
    '// XX3 named in a comment, in no call',
  ].join('\n'));
  assert.deepEqual(calls.map((c) => `${c.kind} ${c.name.slice(0, 3)}`), ['todo XX1', 'real XX2']);
  const r = tf.testFirst(['XX1'], [{ sha: 'a1', calls: [calls[0]] }, { sha: 'b2', lines: ["check(ok, 'XX1: real')"] }]);
  assert.equal(r[0].ok, true, r[0].why);
});

// fix test-first-comments: a comment that names an id, on the line after a real call, was joined to that call and read
// as a real test of the id, a commit before its code (capture-at-a-place: "// CA2: ..." after `check(fair, ...)` read 3 of
// 12 criteria as untested-first). A comment is never a call's next line.
test('fix test-first-comments 1: a comment after a call is not read as that call', () => {
  const src = [
    'check(fair, `a short video is kept (${apartM})`);',
    "// The video is taken from its card's Camera: it finds it (XX2).",
    "check(ok, 'TC0: before');",
    '// Capture at a place (XX1-XX3): the card carries the row',
    "check.todo(ok, 'XX4: a todo',",
    '  /* XX4 */ `the rest of its words`);',
    "check(ok, 'XX5: a real one');",
    '/*',
    ' * XX5 inside a block comment',
    ' */',
  ].join('\n');
  // No comment is a call; a call's continuation that only holds a comment inline is still the call.
  assert.deepEqual(tf.callsOf(src).map((c) => `${c.kind} ${c.name.slice(0, 4)}`), ['real TC0:', 'todo XX4:', 'real XX5:']);
  const calls = tf.callsOf(src);
  const commits = [
    { sha: 'a1', calls: [...calls, ...tf.callsOf("check.todo(ok, 'XX1: todo'); check.todo(ok, 'XX2: todo')")] },
    { sha: 'b2', calls: tf.callsOf("check(ok, 'XX1: real'); check(ok, 'XX2: real')") },
  ];
  const r = tf.testFirst(['XX1', 'XX2'], commits);
  assert.ok(r.every((x) => x.ok), JSON.stringify(r));
});

test('fix test-first-comments audit 1: a comment naming check( or test( and an id is neither todo nor real', () => {
  const calls = tf.callsOf([
    "// was check.todo(ok, 'XX9') until the code",
    "// see test('XX10') in foo",
    "//   check(ok, 'XX3: what it proves')",
    "const s = \"check(ok, 'XX3: in a string')\";",
  ].join('\n'));
  assert.deepEqual(calls, []);
  const r = tf.testFirst(['XX9', 'XX10', 'XX3'], [{ sha: 'a1', calls }]);
  assert.ok(r.every((x) => x.why === 'no test names it'), JSON.stringify(r));
});

test('fix test-first-comments audit 3: several leading block comments, or a closing */, before the id still join the call', () => {
  const calls = kinds([
    'check.todo(ok, /* a */',
    "  /* b */ /* c */ 'XX4: words');",
    'check.todo(ok, /* why',
    "  */ 'XX5: words');",
  ].join('\n'));
  assert.deepEqual(calls, ['todo XX4: words', 'todo XX5: words']);
});

test('fix test-first-comments audit 5: a closing */ followed by a line or block comment is a comment', () => {
  assert.deepEqual(kinds(["/* the doc", " */ // was check.todo(ok, 'XX1')", 'check(ok,', ' */ /* XX2 note */'].join('\n')), []);
});

test('fix test-first-comments audit 4: an id only in a todo body\'s comment is not a todo (it must be in the call\'s arguments)', () => {
  const calls = tf.callsOf(["test('x', { todo: 'test first' }, () => {", '  // XX11: the body names it', '});'].join('\n'));
  assert.equal(tf.testFirst(['XX11'], [{ sha: 'a1', calls }])[0].why, 'no test names it');
});

test('test-first fix P6: callsOf resolves options through constants and spreads, and names what it cannot read', () => {
  const src = [
    "const TODO = 'test first';",
    "const OPTS = { ...{ timeout: 1 }, todo: TODO };",
    "test('XX1: a', TODO, () => {});",
    "test('XX2: b', { todo: TODO }, () => {});",
    "test('XX3: c', OPTS, () => {});",
    "test('XX4: d', { ...OPTS }, () => {});",
    "test('XX5: e', { timeout: 1 }, () => {});",
    "test('XX6: f', () => {});",
    "test.todo('XX7: g');",
    "describe('XX8: h', () => { test('XX9: i', { todo }, () => {}); });",
    "test('XX10: j', opts(), () => {});",
    "function f(o) { test('XX11: k', o, () => {}); }",
    "test.skip('XX12: l', () => {});",
    "check(ok, `XX13: ${n} things`);",
  ].join('\n');
  const got = Object.fromEntries(tf.callsOf(src).map((c) => [c.name.split(':')[0], c]));
  assert.deepEqual(['XX1', 'XX2', 'XX3', 'XX4', 'XX7', 'XX9'].map((k) => got[k].kind), ['todo', 'todo', 'todo', 'todo', 'todo', 'todo']);
  assert.deepEqual(['XX5', 'XX6', 'XX13'].map((k) => got[k].kind), ['real', 'real', 'real']);
  assert.equal(got.XX8, undefined, 'a describe is not a test');
  assert.equal(got.XX12, undefined, 'a skipped test is neither');
  assert.equal(got.XX10.kind, 'unknown');
  assert.match(got.XX10.why ?? '', /opts\(\)/);
  assert.equal(got.XX11.kind, 'unknown');
  assert.match(got.XX11.why ?? '', /`o` is a parameter/);
  assert.equal(got.XX11.line, 12);
});

test('TG24 test-first: each id was a todo test in an earlier commit than the one that made it real', () => {
  const todo = (id: string) => `test('${id}: x', { todo: 'test first' }, () => {});`;
  const real = (id: string) => `test('${id}: x', () => {});`;
  const commits = [
    { sha: 'a1', lines: [todo('XX1'), todo('XX2'), todo('XX4')] },
    { sha: 'b2', lines: [real('XX1'), todo('XX2'), real('XX3'), real('XX5')] },
    { sha: 'c3', lines: [real('XX1'), todo('XX2'), real('XX3'), todo('XX4'), real('XX5')] },
  ];
  // XX6: a todo and a real test arrive in one commit, which proves nothing about order.
  commits.push({ sha: 'd4', lines: [...commits[2].lines, todo('XX6'), real('XX6')] });
  const r = Object.fromEntries(tf.testFirst(['XX1', 'XX2', 'XX3', 'XX4', 'XX6'], commits).map((x) => [x.id, x]));
  assert.equal(r.XX1.ok, true, r.XX1.why);
  assert.equal(r.XX2.ok, false);
  assert.match(r.XX2.why, /still a todo/);
  assert.equal(r.XX3.ok, false);
  assert.match(r.XX3.why, /never a todo/);
  assert.equal(r.XX4.ok, false);
  assert.match(r.XX4.why, /still a todo/);
  assert.equal(r.XX6.ok, false);
  assert.match(r.XX6.why, /same commit/);
});

test('TG24 check:test-first reads a branch\'s history and exits 1 naming the id that skipped test-first', () => {
  const repo = join(tmp, 'repo');
  mkdirSync(join(repo, 'src', 'lib', '__tests__', 'rides'), { recursive: true });
  mkdirSync(join(repo, 'specs', 'demo'), { recursive: true });
  const git = (...a: string[]) => execFileSync('git', ['-c', 'user.email=t@example.invalid', '-c', 'user.name=t', '-c', 'commit.gpgsign=false', ...a], { cwd: repo, encoding: 'utf8' });
  const t = join(repo, 'src', 'lib', '__tests__', 'rides', 'demo.test.ts');
  writeFileSync(join(repo, 'specs', 'demo', 'spec.md'), '1. **DM1** one\n2. **DM2** two\n');
  writeFileSync(t, '');
  git('init', '-q', '-b', 'main');
  git('add', '-A');
  git('commit', '-qm', 'spec');
  git('checkout', '-qb', 'slice');
  writeFileSync(t, "test('DM1: one', { todo: 'test first' }, () => {});\n");
  git('commit', '-qam', 'tests first');
  writeFileSync(t, "test('DM1: one', () => {});\ntest('DM2: two', () => {});\n");
  git('commit', '-qam', 'code');
  let out = '';
  let code = 0;
  try {
    out = execFileSync('node', [join(ROOT, 'scripts', 'test-first.js'), 'demo'], { cwd: repo, encoding: 'utf8', env: { ...process.env, TEST_FIRST_ROOT: repo, TEST_FIRST_BASE: 'main' } });
  } catch (e) {
    const err = e as { status: number; stdout: string };
    code = err.status;
    out = err.stdout;
  }
  assert.equal(code, 1, out);
  assert.match(out, /DM1 ok/);
  assert.match(out, /DM2 .*never a todo/);
  const pkg = JSON.parse(read('package.json')) as { scripts: Record<string, string> };
  assert.equal(pkg.scripts['check:test-first'], 'node scripts/test-first.js');
});

// test-first fix P6: check:test-first reads the syntax of each commit's test files, not their lines. A temporary repo with
// a spec, an empty test file on main and one commit per entry of `commits` (each a map of test file to its content); the
// script's own output and exit code, as `npm run check:test-first` gives them.
let p6Repos = 0;
function p6Run(ids: string[], commits: Record<string, string>[]) {
  const repo = join(tmp, `p6-${++p6Repos}`);
  const git = (...a: string[]) => execFileSync('git', ['-c', 'user.email=t@example.invalid', '-c', 'user.name=t', '-c', 'commit.gpgsign=false', ...a], { cwd: repo, encoding: 'utf8' });
  mkdirSync(join(repo, 'src', 'lib', '__tests__', 'pins'), { recursive: true });
  mkdirSync(join(repo, 'scripts', 'e2e', 'journeys'), { recursive: true });
  mkdirSync(join(repo, 'specs', 'demo'), { recursive: true });
  writeFileSync(join(repo, 'specs', 'demo', 'spec.md'), ids.map((id, i) => `${i + 1}. **${id}** criterion\n`).join(''));
  writeFileSync(join(repo, 'src', 'lib', '__tests__', 'pins', 'demo.test.ts'), '');
  git('init', '-q', '-b', 'main');
  git('add', '-A');
  git('commit', '-qm', 'spec');
  git('checkout', '-qb', 'slice');
  commits.forEach((files, i) => {
    for (const [f, text] of Object.entries(files)) writeFileSync(join(repo, f), text);
    git('add', '-A');
    git('commit', '-qm', `commit ${i}`);
  });
  let out = '';
  let code = 0;
  try {
    out = execFileSync('node', [join(ROOT, 'scripts', 'test-first.js'), 'demo'], { cwd: repo, encoding: 'utf8', env: { ...process.env, TEST_FIRST_ROOT: repo, TEST_FIRST_BASE: 'main' } });
  } catch (e) {
    const err = e as { status: number; stdout: string };
    code = err.status;
    out = err.stdout;
  }
  return { code, out };
}
const P6_TEST = 'src/lib/__tests__/pins/demo.test.ts';
const P6_E2E = 'scripts/e2e/journeys/demo.js';

test('test-first fix P6: a todo through a shared options constant, as the pins slice wrote it, is a todo', () => {
  const todo = [
    "const TODO = 'test first';",
    "test('PN1: one', TODO, () => {});",
    "test('PN2: two', { todo: TODO }, () => {});",
    "test('PN3: three', { timeout: 10, todo: TODO }, () => {});",
  ].join('\n');
  const real = ["test('PN1: one', () => {});", "test('PN2: two', () => {});", "test('PN3: three', () => {});"].join('\n');
  const { code, out } = p6Run(['PN1', 'PN2', 'PN3'], [{ [P6_TEST]: todo }, { [P6_TEST]: real }]);
  assert.match(out, /PN1 ok: todo at \w+, real at \w+/);
  assert.match(out, /PN2 ok/);
  assert.match(out, /PN3 ok/);
  assert.match(out, /3 of 3 criteria of demo were tested first/);
  assert.equal(code, 0, out);
});

test('test-first fix P6: an options object built elsewhere in the file, and a spread of it, are read', () => {
  const todo = [
    "const OPTS = { todo: 'test first' };",
    "const WIDER = { ...OPTS, timeout: 10 };",
    "test('PN1: one', OPTS, () => {});",
    "test('PN2: two', { ...OPTS }, () => {});",
    "test('PN3: three', WIDER, () => {});",
  ].join('\n');
  const real = ["test('PN1: one', () => {});", "test('PN2: two', () => {});", "test('PN3: three', () => {});"].join('\n');
  const { code, out } = p6Run(['PN1', 'PN2', 'PN3'], [{ [P6_TEST]: todo }, { [P6_TEST]: real }]);
  assert.match(out, /3 of 3 criteria of demo were tested first/);
  assert.equal(code, 0, out);
});

test('test-first fix P6: a call whose id and options are on lines after its opening is read as one call', () => {
  const todo = [
    'test(',
    "  'PN1: one',",
    "  { todo: 'test first' },",
    '  () => {},',
    ');',
    "check.todo(ok,",
    "  'PN2: two');",
    'test(',
    "  'PN3: three', {",
    "    todo: 'test first',",
    '  }, () => {});',
  ].join('\n');
  const real = ["test('PN1: one', () => {});", "check(ok, 'PN2: two');", "test('PN3: three', () => {});"].join('\n');
  const { code, out } = p6Run(['PN1', 'PN2', 'PN3'], [{ [P6_TEST]: todo }, { [P6_TEST]: real }]);
  assert.match(out, /3 of 3 criteria of demo were tested first/);
  assert.equal(code, 0, out);
});

test('test-first fix P6: test.todo(), it.todo() and the e2e journeys\' check.todo( and it( are todos, and the real forms are real', () => {
  const todoTest = ["test.todo('PN1: one');", "it.todo('PN2: two');"].join('\n');
  const realTest = ["test('PN1: one', () => {});", "it('PN2: two', () => {});"].join('\n');
  const todoE2e = ["check.todo(ok, 'PN3: three');", "it('PN4: four', { todo: 'test first' }, () => {});"].join('\n');
  const realE2e = ["check(ok, 'PN3: three');", "it('PN4: four', () => {});"].join('\n');
  const { code, out } = p6Run(['PN1', 'PN2', 'PN3', 'PN4'], [{ [P6_TEST]: todoTest, [P6_E2E]: todoE2e }, { [P6_TEST]: realTest, [P6_E2E]: realE2e }]);
  assert.match(out, /4 of 4 criteria of demo were tested first/);
  assert.equal(code, 0, out);
});

test('test-first fix P6: options it cannot resolve are reported for that id, never counted as a real test or a todo', () => {
  const unknown = [
    "import { OPTS } from './opts';",
    "test('PN1: one', makeOpts(), () => {});",
    "test('PN2: two', OPTS, () => {});",
    "test('PN3: three', ...args);",
    "test('PN4: four', { ...OPTS }, () => {});",
    "test('PN5: five', { todo: 'test first' }, () => {});",
  ].join('\n');
  const real = ["test('PN1: one', () => {});", "test('PN2: two', () => {});", "test('PN3: three', () => {});", "test('PN4: four', () => {});", "test('PN5: five', () => {});"].join('\n');
  const { code, out } = p6Run(['PN1', 'PN2', 'PN3', 'PN4', 'PN5'], [{ [P6_TEST]: unknown }, { [P6_TEST]: real }]);
  for (const id of ['PN1', 'PN2', 'PN3', 'PN4']) assert.match(out, new RegExp(`${id} FAILED: could not read the options of ${id}'s test`), out);
  assert.match(out, /PN5 ok/);
  assert.match(out, /1 of 5 criteria of demo were tested first/);
  assert.equal(code, 1, out);
});

test('test-first fix P6: a whole history like the pins slice: a tests-first commit with a shared TODO constant, then real tests, reads as tested first', () => {
  const ids = Array.from({ length: 6 }, (_, i) => `PN${i + 1}`);
  const first = ["import assert from 'node:assert/strict';", "import { test } from 'node:test';", '', "const TODO = 'test first';", '', ...ids.map((id) => `test('${id}: it does the thing', TODO, () => {\n  assert.fail();\n});\n`)].join('\n');
  const second = ["import assert from 'node:assert/strict';", "import { test } from 'node:test';", '', ...ids.map((id) => `test('${id}: it does the thing', () => {\n  assert.ok(true);\n});\n`)].join('\n');
  const { code, out } = p6Run(ids, [{ [P6_TEST]: first }, { [P6_TEST]: second }]);
  assert.match(out, /6 of 6 criteria of demo were tested first/);
  assert.equal(code, 0, out);
  // The same history with the real tests in the first commit is still refused, naming the commit.
  const none = p6Run(ids, [{ [P6_TEST]: second }]);
  assert.equal(none.code, 1);
  assert.match(none.out, /PN1 FAILED: its test at \w+ was never a todo first/);
});

test('TG25 check.todo reports and never fails the run; check still throws', () => {
  const { check } = load(join(ROOT, 'scripts', 'e2e', 'check.js')) as { check: ((ok: boolean, what: string) => void) & { todo(ok: boolean, what: string): void } };
  const lines: string[] = [];
  const log = console.log;
  console.log = (s: string) => { lines.push(s); };
  try {
    check.todo(false, 'XX1: not built yet');
    check.todo(true, 'XX2: built');
    check(true, 'XX3: real');
  } finally {
    console.log = log;
  }
  assert.deepEqual(lines, ['not ok - XX1: not built yet # TODO', 'ok - XX2: built # TODO', 'ok - XX3: real']);
  assert.throws(() => check(false, 'XX4: real'), /FAILED: XX4: real/);
  assert.match(read('scripts/e2e/harness.js'), /require\('\.\/check'\)/, 'the harness uses it');
});

test('TG26 the procedures track the spec, commit todos first, and check the history before done and deploy', () => {
  const slice = read('.claude/skills/slice/SKILL.md');
  for (const s of ['IN_PROGRESS', "{ todo: 'test first' }", 'check.todo', 'npm run check:test-first']) assert.ok(slice.includes(s), `/slice says ${s}`);
  const deploy = read('.claude/skills/deploy/SKILL.md');
  assert.match(deploy, /npm run check:test-first/);
  assert.match(deploy, /IN_PROGRESS/);
  assert.match(read('docs/TESTING.md'), /check:test-first/);
});

test('TG24 test-first: a renamed prefix keeps the order its history holds, and only for the spec it names', () => {
  const todo = (id: string) => `test('${id}: x', { todo: 'test first' }, () => {});`;
  const real = (id: string) => `test('${id}: x', () => {});`;
  const commits = [
    { sha: 'a1', lines: [todo('YY1'), todo('YY2')] },
    { sha: 'b2', lines: [real('YY1'), todo('YY2')] },
    { sha: 'c3', lines: [real('ZZ1'), real('ZZ2')] },
  ];
  const r = Object.fromEntries(tf.testFirst(['ZZ1', 'ZZ2'], commits, { ZZ: 'YY' }).map((x) => [x.id, x]));
  assert.equal(r.ZZ1.ok, true, r.ZZ1.why);
  assert.equal(r.ZZ2.ok, true, 'a todo under the old name, made real under the new one');
  const none = Object.fromEntries(tf.testFirst(['ZZ1'], commits).map((x) => [x.id, x]));
  assert.equal(none.ZZ1.ok, false, 'without the map, a renamed id has no todo before it');
  const real1 = [{ sha: 'a1', lines: [real('YY1')] }, { sha: 'b2', lines: [todo('ZZ1'), real('ZZ1')] }];
  assert.equal(tf.testFirst(['ZZ1'], real1, { ZZ: 'YY' })[0].ok, false, 'an old name made real before any todo still fails');
});


test('TG20 an audit finding: a bold audit finding id in a spec\'s prose ("**F3 is settled") is not read as a criterion', () => {
  const { idsOf } = load(join(ROOT, 'scripts', 'check-specs.js')) as { idsOf(text: string): { ids: string[]; prefixes: string[] } };
  const spec = [
    '## Criteria', '',
    '1. **PS1** A plain one.', '2. **PS2 · A titled one.**', '- **PS3.** A dotted one.', '4. **PS4 Capitalised title** with prose.', '',
    '## Open', '',
    "- **F3 is settled by keeping the difference** (PS6; the steward's S2): a plain-named memorial is a mark.",
    '- **PS2 amended** on Nov 12: the owner\'s words.',
  ].join('\n');
  assert.deepEqual(idsOf(spec), { ids: ['PS1', 'PS2', 'PS3', 'PS4'], prefixes: ['PS'] });
});

// The Dec 13-15 insights (the owner's answer, 2026-12-19: "Tooling + skills"): "check:test-first wants a slug". With
// none named it checks the specs the branch changes; a spec's path is read as its slug.
test('test-first fix D9: with no slug, the specs the branch changes are checked; a path names its spec', () => {
  const repo = join(tmp, 'd9-test-first');
  const git = (...a: string[]) => execFileSync('git', ['-c', 'user.email=t@example.invalid', '-c', 'user.name=t', '-c', 'commit.gpgsign=false', ...a], { cwd: repo, encoding: 'utf8' });
  mkdirSync(join(repo, 'src', 'lib', '__tests__', 'pins'), { recursive: true });
  mkdirSync(join(repo, 'specs', 'old'), { recursive: true });
  writeFileSync(join(repo, 'specs', 'old', 'spec.md'), '1. **OL1** an old criterion\n');
  writeFileSync(join(repo, 'src', 'lib', '__tests__', 'pins', 'demo.test.ts'), '');
  git('init', '-q', '-b', 'main');
  git('add', '-A');
  git('commit', '-qm', 'main');
  git('checkout', '-qb', 'slice');
  const run = (...args: string[]) => {
    try {
      return { code: 0, out: execFileSync('node', [join(ROOT, 'scripts', 'test-first.js'), ...args], { cwd: repo, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, TEST_FIRST_ROOT: repo, TEST_FIRST_BASE: 'main' } }) };
    } catch (e) {
      const err = e as { status: number; stdout: string; stderr: string };
      return { code: err.status, out: `${err.stdout}${err.stderr}` };
    }
  };
  git('commit', '-q', '--allow-empty', '-m', 'nothing yet');
  const none = run();
  assert.equal(none.code, 64);
  assert.match(none.out, /no spec changed on this branch/);
  mkdirSync(join(repo, 'specs', 'demo'), { recursive: true });
  writeFileSync(join(repo, 'specs', 'demo', 'spec.md'), '1. **DM1** a criterion\n');
  writeFileSync(join(repo, 'src', 'lib', '__tests__', 'pins', 'demo.test.ts'), "test('DM1: one', { todo: 'test first' }, () => {});\n");
  git('add', '-A');
  git('commit', '-qm', 'the spec and its todo');
  writeFileSync(join(repo, 'src', 'lib', '__tests__', 'pins', 'demo.test.ts'), "test('DM1: one', () => {});\n");
  git('add', '-A');
  git('commit', '-qm', 'the code');
  const changed = run();
  assert.equal(changed.code, 0, changed.out);
  assert.match(changed.out, /checking specs\/demo, the spec this branch changes/);
  assert.match(changed.out, /1 of 1 criteria of demo were tested first/);
  assert.doesNotMatch(changed.out, /OL1/, 'a spec the branch left alone is not read');
  assert.match(run('specs/demo/spec.md').out, /1 of 1 criteria of demo/);
  assert.match(run('specs/demo').out, /1 of 1 criteria of demo/);
});
