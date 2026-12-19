#!/usr/bin/env node
// Affected checks (specs/affected-checks/spec.md, AC1-AC11): what a change can
// break, from the import graph, so the inner loop checks only that. The whole
// suite stays what the end of a slice, /audit, /deploy and CI run.
//
//   node scripts/affected.js test     the unit tests that import a changed file
//   node scripts/affected.js lint     lint the changed files
//   node scripts/affected.js check    layers, tests, typecheck, lint, the expectation store's checks when a journey,
//                                     a test or the store changed (decision 0236), then the e2e scenarios to run
//   node scripts/affected.js hook     what the Stop hook runs (layers and tests, when TypeScript changed)
//   node scripts/affected.js e2e      only the e2e plan: the journeys to run, and which are already green
//
// "Changed" is everything that differs from the merge base with origin/main
// (or main): commits on the branch, edits, new files, renames and deletes. `--since <sha>` compares with that
// commit instead (the last green run, an audit's start). For the e2e plan a change to a source file that
// leaves its code as it was (comments or types) does not count, and a journey that passed with
// its files as they are now is listed as already green (scripts/e2e/economy.js).

const { execFileSync, spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const layers = require('./layers');
const features = require('./features');
const economy = require('./e2e/economy');

const ROOT = path.join(__dirname, '..');
const TESTS_DIR = 'src/lib/__tests__';
// The dot reporter with a todo told apart from a failure (a test committed first is no failed test).
const TODO_REPORTER = path.join(__dirname, 'todo-reporter.js');

/**
 * Files whose change can affect any test, or any lint result: the test
 * harness, the toolchain's config and the layer reader (AC4, AC6). Folders end
 * with a slash. Non-test files in __tests__ (fakes, fixtures, helpers) count.
 */
const HARNESS = ['package.json', 'package-lock.json', 'tsconfig.json', 'eslint.config.js', 'eslint-suppressions.json', 'scripts/layers.js', `${TESTS_DIR}/fakes/`];
const LINT_CONFIG = ['package.json', 'package-lock.json', 'eslint.config.js', 'eslint-suppressions.json', 'scripts/layers.js'];
const SOURCE = /\.(ts|tsx|js|mjs|cjs)$/;

const toPosix = (p) => p.split(path.sep).join('/');

function git(root, args) {
  return execFileSync('git', args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
}

/** The commit to compare with: the merge base with origin/main, or main; null when neither exists. */
function mergeBase(root) {
  for (const ref of ['origin/main', 'main']) {
    try {
      return git(root, ['merge-base', 'HEAD', ref]).trim();
    } catch {
      // try the next
    }
  }
  return null;
}

function parseNameStatus(out) {
  const changes = [];
  for (const line of out.split('\n')) {
    if (!line.trim()) continue;
    const [status, a, b] = line.split('\t');
    if (status.startsWith('R')) changes.push({ status: 'R', path: b, from: a });
    else if (status.startsWith('C')) changes.push({ status: 'A', path: b });
    else changes.push({ status: status[0], path: a });
  }
  return changes;
}

/**
 * Every file that differs from the merge base (AC1). `all` when there is no
 * base to compare with: then everything counts as changed.
 */
function changedFiles(root = ROOT, since = null) {
  const base = since ?? mergeBase(root);
  if (!base) return { base: null, all: true, changes: [] };
  const committed = parseNameStatus(git(root, ['diff', '--name-status', '-M', base, 'HEAD']));
  const working = parseNameStatus(git(root, ['diff', '--name-status', '-M', 'HEAD']));
  const untracked = git(root, ['ls-files', '--others', '--exclude-standard'])
    .split('\n')
    .filter(Boolean)
    .map((p) => ({ status: 'A', path: p }));
  // Later states win: an edit after a commit is still one change to that path.
  const byPath = new Map();
  for (const c of [...committed, ...working, ...untracked]) byPath.set(c.path, c);
  return { base, all: false, changes: [...byPath.values()].sort((x, y) => x.path.localeCompare(y.path)) };
}

/** Every path a change touches: both sides of a rename. */
const changedPaths = (changes) => [...new Set(changes.flatMap((c) => (c.from ? [c.from, c.path] : [c.path])))].sort();

/** Every .ts/.tsx/.js file under src, and the tests (repo-relative, posix). */
function sourceFiles(root) {
  const out = [];
  const walk = (dir) => {
    if (!fs.existsSync(dir)) return;
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) walk(p);
      else if (/\.(ts|tsx|js)$/.test(e.name) && !e.name.endsWith('.d.ts')) out.push(toPosix(path.relative(root, p)));
    }
  };
  walk(path.join(root, 'src'));
  return out.sort();
}

/** The paths a relative import could have meant, for an import whose file is gone (a delete, a rename). */
function candidates(root, fromRel, spec) {
  const base = path.resolve(path.dirname(path.join(root, fromRel)), spec);
  const stems = [base, path.join(base, 'index')];
  const exts = ['', '.ts', '.tsx', '.js', '.native.ts', '.native.tsx', '.web.ts', '.web.tsx'];
  return stems.flatMap((s) => exts.map((e) => toPosix(path.relative(root, s + e))));
}

/**
 * Who imports whom, by every kind of import, type-only ones included (AC2,
 * AC5): file → the files it imports. An import whose file no longer exists
 * points at every path it could have meant, so a deleted or renamed file's
 * importers are still found.
 */
function importGraph(root = ROOT) {
  const graph = new Map();
  for (const rel of sourceFiles(root)) {
    const edges = new Set();
    const source = fs.readFileSync(path.join(root, rel), 'utf8');
    for (const { spec } of layers.valueImports(rel, source, { types: true })) {
      if (!spec.startsWith('.')) continue;
      const found = layers.resolveAll(path.join(root, rel), spec).map((p) => toPosix(path.relative(root, p)));
      for (const t of found.length ? found : candidates(root, rel, spec)) edges.add(t);
    }
    graph.set(rel, edges);
  }
  return graph;
}

/**
 * A test that reads the whole tree (every module's layer, every meta key)
 * rather than importing what it checks says so on its first line:
 * `// @tree-wide: <what it reads>`. It runs on any change under src or scripts.
 */
const TREE_WIDE = /^\/\/ @tree-wide: (.+)$/;
function treeWide(root, rel) {
  const first = fs.readFileSync(path.join(root, rel), 'utf8').split('\n', 1)[0];
  const m = TREE_WIDE.exec(first);
  return m ? m[1].trim() : null;
}

const isTest = (rel) => rel.startsWith(`${TESTS_DIR}/`) && rel.endsWith('.test.ts');
/**
 * Shared test infrastructure: the HARNESS list, and every non-test file directly under
 * `__tests__/` (fakes, the contract suite, helpers). A fixture inside a feature folder
 * (`__tests__/<feature>/x.json`) is not: the graph selects the tests that import it.
 */
const isHarness = (rel) =>
  HARNESS.some((h) => (h.endsWith('/') ? rel.startsWith(h) : rel === h)) ||
  (rel.startsWith(`${TESTS_DIR}/`) && !rel.endsWith('.test.ts') && !rel.slice(TESTS_DIR.length + 1).includes('/'));

/** Every unit test file, in every feature folder (repo-relative, posix). */
function allTests(root = ROOT) {
  const out = [];
  const walk = (dir) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) walk(p);
      else if (e.name.endsWith('.test.ts')) out.push(toPosix(path.relative(root, p)));
    }
  };
  walk(path.join(root, TESTS_DIR));
  return out.sort();
}

/**
 * The unit tests a change can break (AC2-AC4): each test file that imports a
 * changed file, directly or through what it imports, with the shortest chain
 * from the test to the change. A harness change selects every test.
 */
function affectedTests(root, changed) {
  const graph = importGraph(root);
  const tests = [...graph.keys()].filter(isTest);
  const harness = changed.filter(isHarness);
  if (harness.length) {
    return { all: true, why: `${harness.join(', ')} changed: every test can depend on it`, tests: tests.map((file) => ({ file, chain: [file] })), skipped: 0 };
  }
  // Breadth-first from each test: the first changed file reached gives its shortest chain.
  const target = new Set(changed);
  const picked = [];
  const touchesTree = changed.some((c) => c.startsWith('src/') || c.startsWith('scripts/'));
  for (const t of tests) {
    const wide = treeWide(root, t);
    if (wide && touchesTree) {
      picked.push({ file: t, chain: [t], wide });
      continue;
    }
    const prev = new Map([[t, null]]);
    const queue = [t];
    let hit = null;
    while (queue.length && !hit) {
      const cur = queue.shift();
      if (target.has(cur)) {
        hit = cur;
        break;
      }
      for (const next of graph.get(cur) ?? []) {
        if (prev.has(next)) continue;
        prev.set(next, cur);
        if (target.has(next)) {
          hit = next;
          break;
        }
        if (graph.has(next)) queue.push(next);
      }
    }
    if (!hit) continue;
    const chain = [];
    for (let n = hit; n != null; n = prev.get(n)) chain.unshift(n);
    picked.push({ file: t, chain });
  }
  picked.sort((a, b) => a.file.localeCompare(b.file));
  return { all: false, tests: picked, skipped: tests.length - picked.length };
}

/** The feature a test file belongs to: its folder under __tests__ (TG2), or null at the root. */
function featureOfTest(file) {
  const m = /^src\/lib\/__tests__\/([^/]+)\/[^/]+$/.exec(file);
  return m ? m[1] : null;
}

/** What `test:affected` prints before running (AC3), the files under their feature (TG5). */
function describeTests(r) {
  if (r.all) return `Running every test: ${r.why}.`;
  if (!r.tests.length) return `No unit test imports what changed (${r.skipped} test files skipped).`;
  const groups = new Map();
  for (const t of r.tests) {
    const f = featureOfTest(t.file);
    if (!groups.has(f)) groups.set(f, []);
    groups.get(f).push(t);
  }
  const lines = [];
  for (const [feature, tests] of groups) {
    if (feature) lines.push(`  ${feature}:`);
    const pad = feature ? '    ' : '  ';
    for (const t of tests) lines.push(`${pad}${t.file}${t.wide ? `  (reads the whole tree: ${t.wide})` : t.chain.length > 1 ? `\n${pad}    ← ${t.chain.slice(1).join(' ← ')}` : '  (changed)'}`);
  }
  return `Running ${r.tests.length} test file${r.tests.length === 1 ? '' : 's'} that import what changed:\n${lines.join('\n')}\n${r.skipped} test files skipped.`;
}

/** A module's layer tag, or the folder's layer for src/app and src/components. */
function layerOf(root, rel) {
  if (/^src\/(app|components)\//.test(rel)) return 'view';
  try {
    const m = /^\/\/ @layer (core|shell|adapter|view)/.exec(fs.readFileSync(path.join(root, rel), 'utf8'));
    return m ? m[1] : 'untagged';
  } catch {
    return 'untagged';
  }
}

/**
 * What covers each changed source file (TG6): a hole is a file that no unit
 * test reaches through the import graph and no e2e journey row covers. A file
 * in no feature is named too. Tests, docs and deleted files are not judged.
 */
function coverage(root, changed, graph = importGraph(root)) {
  const reached = new Set();
  for (const t of [...graph.keys()].filter(isTest)) {
    const queue = [t];
    const seen = new Set([t]);
    while (queue.length) {
      const cur = queue.shift();
      for (const next of graph.get(cur) ?? []) {
        if (seen.has(next)) continue;
        seen.add(next);
        reached.add(next);
        if (graph.has(next)) queue.push(next);
      }
    }
  }
  const holes = [];
  const unmapped = [];
  for (const c of changed) {
    if (!c.startsWith('src/') || c.startsWith(`${TESTS_DIR}/`) || !SOURCE.test(c) || !fs.existsSync(path.join(root, c))) continue;
    const feats = features.featuresOf(c).map((f) => f.name);
    if (!feats.length) unmapped.push(c);
    if (reached.has(c) || e2eFor([c]).scenarios.length) continue;
    // An instance file only builds a shell from the app's ports (SH6): it is covered when the
    // shell it builds from is, which is any module it imports that a test reaches.
    const instance = instanceOf(root, c);
    if (instance && [...(graph.get(c) ?? [])].some((t) => reached.has(t))) continue;
    holes.push({ file: c, layer: layerOf(root, c), features: feats, ...(instance ? { instance } : {}) });
  }
  return { holes, unmapped };
}

/**
 * What an instance file says it builds: `// @instance: <what>` on the line after its layer tag
 * (SH6), or null. Such a file holds no logic of its own: a shell's factory called with the
 * app's ports, or the composition root.
 */
function instanceOf(root, rel) {
  try {
    const m = /^\/\/ @instance: (.+)$/.exec(fs.readFileSync(path.join(root, rel), 'utf8').split('\n', 2)[1] ?? '');
    return m ? m[1].trim() : null;
  } catch {
    return null;
  }
}

/** The coverage report, in words distinct from "nothing to run" (TG6); empty when there is nothing to say. */
function describeCoverage(cov) {
  const lines = [];
  for (const h of cov.holes) {
    lines.push(
      h.instance
        ? `Covered by nothing: ${h.file} (instance of a shell no test reaches; ${h.features.join(', ') || 'no feature'}): test the factory it builds from over fakePorts().`
        : `Covered by nothing: ${h.file} (${h.layer}; ${h.features.join(', ') || 'no feature'}): no unit test reaches it and no e2e journey covers it.`,
    );
  }
  if (cov.holes.length) {
    lines.push(
      cov.holes.some((h) => h.layer === 'view')
        ? '  A screen gets a check in its feature\'s journey (/e2e); a shell gets a test over fakePorts(); a core module a unit test (.claude/rules/functional-core.md).'
        : '  A shell gets a test over fakePorts(); a core module a unit test (.claude/rules/functional-core.md).',
    );
  }
  for (const u of cov.unmapped) lines.push(`In no feature: ${u}. Add it to a feature's source in scripts/features.js (arch/features.test.ts fails until then).`);
  return lines.join('\n');
}

/** The test folders of the named features (TG4), or the unknown names and the list to pick from. */
function featureFolders(names) {
  const all = features.FEATURES.map((f) => f.name);
  const unknown = names.filter((n) => !features.byName.has(n));
  return { ok: names.length > 0 && unknown.length === 0, folders: names.filter((n) => features.byName.has(n)).map((n) => `${TESTS_DIR}/${n}`), unknown, names: all };
}

/**
 * The files `lint:affected` lints (AC6): changed sources that still exist, or everything when the lint config changed.
 * Only what `npm run lint` covers (`src`, `index.js`): the Node scripts were never written for that config, so a
 * change to `scripts/e2e-web.js` failed on its `__dirname` and `Buffer`.
 */
function lintTargets(root, changed) {
  const config = changed.filter((c) => LINT_CONFIG.includes(c));
  if (config.length) return { all: true, why: `${config.join(', ')} changed: every file's lint result can change`, files: [] };
  const files = changed.filter((c) => SOURCE.test(c) && (c.startsWith('src/') || c === 'index.js') && fs.existsSync(path.join(root, c)));
  return { all: false, files };
}

/** A glob (`**`, `*`, `{a,b}`) as a regular expression over posix paths: the feature map's reader. */
const { globToRegExp } = features;

/**
 * The e2e scenarios that cover the changed files (AC9), and the changed
 * screens and components no scenario covers.
 */
function e2eFor(changed, scenarios = require('./e2e-scenarios').SCENARIOS) {
  // A journey's own file counts as covered: editing a journey names it (it is what changed).
  const compiled = scenarios.map((s) => ({ name: s.name, res: [...s.covers, ...(s.file ? [s.file] : [])].map(globToRegExp) }));
  const hits = compiled.map((s) => ({ name: s.name, files: changed.filter((c) => s.res.some((r) => r.test(c))) })).filter((s) => s.files.length);
  const covered = new Set(hits.flatMap((h) => h.files));
  const uncovered = changed.filter((c) => /^src\/(app|components)\//.test(c) && !covered.has(c));
  return { scenarios: hits, uncovered };
}

/** Runs steps in order, stopping at the first failure (AC7). */
async function runSteps(steps) {
  const ran = [];
  let output = '';
  for (const step of steps) {
    ran.push(step.name);
    const r = await step.run();
    output += r.output ? `${r.output}\n` : '';
    if (!r.ok) return { ok: false, ran, failed: step.name, output };
  }
  return { ok: true, ran, output };
}

/** What the Stop hook runs besides the docs check and the typecheck (AC8): with TypeScript changed, the layers and the affected tests. */
function hookPlan(changed) {
  // A script change too (TG13): the feature map, a journey's files and the checks are read by the tree-wide tests.
  return changed.some((c) => /\.(ts|tsx)$/.test(c) || /^scripts\//.test(c)) ? ['layers', 'tests'] : [];
}

// ---- The commands -------------------------------------------------------

function sh(cmd, args) {
  const r = spawnSync(cmd, args, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  return { ok: r.status === 0, output: `${r.stdout ?? ''}${r.stderr ?? ''}`.trim() };
}

function layersStep() {
  const baseline = JSON.parse(fs.readFileSync(path.join(ROOT, TESTS_DIR, 'layers.baseline.json'), 'utf8'));
  const r = layers.check(ROOT, baseline);
  const problems = [...r.untagged, ...r.added, ...r.stale];
  return { ok: problems.length === 0, output: problems.length ? `Layer check (FC1, FC2, FC4):\n${problems.join('\n')}` : 'Layers: ok' };
}

function testsStep(changed, all) {
  const r = all ? { all: true, why: 'no main branch to compare with', tests: [], skipped: 0 } : affectedTests(ROOT, changed);
  console.log(describeTests(r));
  if (!all) {
    const cov = describeCoverage(coverage(ROOT, changed));
    if (cov) console.log(cov);
  }
  if (!r.all && !r.tests.length) return { ok: true, output: '' };
  const files = r.all ? allTests() : r.tests.map((t) => t.file);
  const res = spawnSync('npx', ['tsx', '--test', `--test-reporter=${TODO_REPORTER}`, ...files], { cwd: ROOT, stdio: 'inherit' });
  return { ok: res.status === 0, output: res.status === 0 ? '' : 'Affected unit tests failed (above).' };
}

/**
 * What `npm run test:coverage [<feature> ...]` runs (TD2): the features' test files, and their
 * own source globs as the coverage report's include list; with no name, every test and every
 * file under src/lib. A report only: no threshold is ever passed to the runner.
 */
function coverageArgs(names) {
  if (!names.length) return { ok: true, files: allTests(), include: ['src/lib/**'], unknown: [] };
  const r = featureFolders(names);
  if (!r.ok) return { ok: false, files: [], include: [], unknown: r.unknown };
  const files = allTests().filter((f) => r.folders.some((d) => f.startsWith(`${d}/`)));
  const include = [...new Set(names.flatMap((n) => features.byName.get(n).source))];
  return { ok: true, files, include, unknown: [] };
}

function coverageStep(names) {
  const r = coverageArgs(names);
  if (!r.ok) return { ok: false, output: `No feature named ${r.unknown.map((n) => `"${n}"`).join(', ')}. Features: ${features.FEATURES.map((f) => f.name).join(', ')}.` };
  console.log(`Coverage of ${names.length ? names.join(', ') : 'src/lib'}: ${r.files.length} test file${r.files.length === 1 ? '' : 's'}, reporting ${r.include.join(', ')}.`);
  const args = ['tsx', '--test', '--test-reporter=spec', '--experimental-test-coverage', '--test-coverage-exclude=src/lib/__tests__/**', ...r.include.map((g) => `--test-coverage-include=${g}`), ...r.files];
  const res = spawnSync('npx', args, { cwd: ROOT, stdio: 'inherit' });
  return { ok: res.status === 0, output: res.status === 0 ? '' : 'Tests failed (above); the coverage report is for passing tests.' };
}

/** `npm run test:feature <name...>` (TG4): the named features' folders, whole. */
function featureStep(names) {
  const r = featureFolders(names);
  if (!r.ok) {
    const why = r.unknown.length ? `No feature named ${r.unknown.map((n) => `"${n}"`).join(', ')}.` : 'Name a feature.';
    return { ok: false, output: `${why} Features: ${r.names.join(', ')}.\n  npm run test:feature <name> [<name> ...]` };
  }
  const files = allTests().filter((f) => r.folders.some((d) => f.startsWith(`${d}/`)));
  console.log(`Running ${files.length} test file${files.length === 1 ? '' : 's'} of ${names.join(', ')}.`);
  const res = spawnSync('npx', ['tsx', '--test', `--test-reporter=${TODO_REPORTER}`, ...files], { cwd: ROOT, stdio: 'inherit' });
  return { ok: res.status === 0, output: res.status === 0 ? '' : `Tests of ${names.join(', ')} failed (above).` };
}

function lintStep(changed, all) {
  const t = all ? { all: true, why: 'no main branch to compare with', files: [] } : lintTargets(ROOT, changed);
  if (!t.all && !t.files.length) return { ok: true, output: 'Lint: nothing to lint' };
  console.log(t.all ? `Linting everything: ${t.why}.` : `Linting ${t.files.length} changed file${t.files.length === 1 ? '' : 's'}.`);
  const r = sh('npx', ['eslint', '--cache', '--cache-location', 'node_modules/.cache/eslint/', ...(t.all ? ['src', 'index.js'] : t.files)]);
  return { ok: r.ok, output: r.ok ? 'Lint: ok' : r.output };
}

/** Whether a change can move a check the expectation store names (decision 0236): a journey, a test, or the store. */
function needsExpectations(changed) {
  return changed.some((c) => /^scripts\/e2e\/journeys\//.test(c) || isTest(c) || /^docs\/expectations\//.test(c));
}

function expectationsStep(root = ROOT) {
  const problems = require('./expectations').check(root);
  return { ok: !problems.length, output: problems.length ? `Expectation store (npm run expectations -- check):\n${problems.map((p) => p.message).join('\n')}` : 'Expectations: ok' };
}

/** The steps of `check`, by name: the store's checks join when the change can move one. */
function checkSteps(changed, all) {
  return ['layers', 'tests', 'typecheck', 'lint', ...(all || needsExpectations(changed) ? ['expectations'] : [])];
}

function typecheckStep() {
  const r = sh('npx', ['tsc', '--noEmit']);
  return { ok: r.ok, output: r.ok ? 'Typecheck: ok' : r.output.split('\n').slice(0, 30).join('\n') };
}

/**
 * The criterion ids a change names (decision 0226): `TC1-TC9`, `TC3, TC4`, `SF13` in its commit subjects, ranges expanded.
 * `walk audit 3`-style ids are left out: they name a slice's audit, which its own journey file already holds.
 */
function criterionIds(subjects) {
  const ids = new Set();
  for (const s of subjects) {
    for (const m of s.matchAll(/\b([A-Z]{1,4})(\d+)[a-z]?(?:\s*-\s*(?:\1)?(\d+))?\b/g)) {
      const lo = Number(m[2]);
      const hi = m[3] ? Number(m[3]) : lo;
      for (let n = lo; n <= Math.min(hi, lo + 60); n++) ids.add(`${m[1]}${n}`);
    }
  }
  return [...ids];
}

/**
 * The change's own journeys (decision 0226; 0223, "Choosing the journeys" 2): a journey whose file changed, or one whose
 * checks name a criterion id the change names. `read(file)` returns a journey file's text.
 */
function ownJourneys(changed, ids, scenarios, read) {
  const own = [];
  for (const s of scenarios) {
    if (s.file && changed.includes(s.file)) {
      own.push({ name: s.name, why: 'its file changed' });
      continue;
    }
    if (!ids.length || !s.file) continue;
    const text = read(s.file) ?? '';
    const held = ids.filter((id) => new RegExp(`\\b${id}\\b`).test(text));
    if (held.length) own.push({ name: s.name, why: `holds ${held.slice(0, 6).join(', ')}${held.length > 6 ? ', …' : ''}` });
  }
  return own;
}

/**
 * The e2e plan. By default (decision 0226) the change's own journeys only: those whose file changed or whose checks name
 * the change's criterion ids, minus the green ones; every other journey that covers a changed file is listed as reached,
 * not to run (0223). `opts.reach` lists every covering journey to run, as before (explore-carousel's lesson, Nov 10).
 * `status(name)` is 'green' or null.
 */
function e2eHint(changed, all, status = () => null, comment = [], opts = {}) {
  const scenarios = opts.scenarios ?? require('./e2e-scenarios').SCENARIOS;
  const read = opts.read ?? ((f) => (fs.existsSync(path.join(ROOT, f)) ? fs.readFileSync(path.join(ROOT, f), 'utf8') : null));
  const r = e2eFor(changed, scenarios);
  const lines = [];
  if (opts.reach) {
    const need = r.scenarios.filter((s) => status(s.name) !== 'green');
    const done = r.scenarios.filter((s) => status(s.name) === 'green');
    if (need.length) {
      lines.push('E2E journeys that reach what changed, all of them (--reach; npm run export:web, then):');
      for (const s of need) lines.push(`  E2E_ONLY=${s.name} npm run e2e:web    (${features.featureOfJourney(s.name)?.name ?? 'no feature'}: ${s.files.join(', ')})`);
    } else if (r.scenarios.length) lines.push('E2E: every journey that covers what changed is already green with its files as they are.');
    else lines.push('E2E: no journey covers what changed.');
    if (done.length) lines.push(`  Already green, with their files unchanged since (not run again): ${done.map((s) => s.name).join(', ')}. E2E_FORCE=1 runs one anyway.`);
  } else {
    const own = ownJourneys(changed, opts.ids ?? [], scenarios, read);
    const ownNames = new Set(own.map((o) => o.name));
    const need = own.filter((o) => status(o.name) !== 'green');
    const done = own.filter((o) => status(o.name) === 'green');
    if (need.length) {
      lines.push("E2E: this change's own journeys (decision 0226; npm run export:web, then):");
      lines.push(`  ${need.length === 1 ? `E2E_ONLY=${need[0].name} npm run e2e:web` : `npm run e2e:batch -- ${need.map((o) => o.name).join(' ')}`}`);
      for (const o of need) lines.push(`    ${o.name}: ${o.why}`);
    } else if (own.length) lines.push("E2E: this change's own journeys are already green with their files as they are.");
    else lines.push('E2E: no journey holds this change\'s checks; its unit tests prove it (0223). A change to what a screen shows adds a check to the journey of that screen.');
    if (done.length) lines.push(`  Already green, with their files unchanged since (not run again): ${done.map((o) => o.name).join(', ')}. E2E_FORCE=1 runs one anyway.`);
    const reached = r.scenarios.map((s) => s.name).filter((n) => !ownNames.has(n));
    if (reached.length) lines.push(`  Reached, not run (0223): ${reached.join(', ')}. \`--reach\` lists them to run; a failure there is dropped, not chased.`);
  }
  if (comment.length) lines.push(`  Left out as comment-only, no behaviour changed: ${comment.join(', ')}.`);
  if (r.uncovered.length) {
    lines.push(`  No journey covers ${r.uncovered.join(', ')}: if this slice changes what a screen shows, add a journey for it (/e2e, scripts/e2e-scenarios.js).`);
  }
  lines.push('  Run each named journey once, at the end; rerun only one you changed or that failed. The full flow (npm run e2e:web with no E2E_ONLY) runs only when the owner asks (decision 0074).');
  if (all) lines.unshift('No main branch to compare with: every file counts as changed.');
  return lines.join('\n');
}

/** The commit subjects since `base` on this branch (its own commits, not main's). */
function subjectsSince(root, base) {
  if (!base) return [];
  try {
    return execFileSync('git', ['log', '--format=%s', `${base}..HEAD`], { cwd: root, encoding: 'utf8' }).split('\n').filter(Boolean);
  } catch {
    return [];
  }
}

/** The changed paths that can change behaviour, and the source ones that could not (comments or types only). */
function splitComment(root, base, paths) {
  const readOld = (p) => {
    if (!base) return null;
    try {
      return git(root, ['show', `${base}:${p}`]);
    } catch {
      return null;
    }
  };
  const readNew = (p) => {
    try {
      return fs.readFileSync(path.join(root, p), 'utf8');
    } catch {
      return null;
    }
  };
  const real = new Set(economy.meaningfulPaths(paths, readOld, readNew));
  return { real: paths.filter((p) => real.has(p)), comment: paths.filter((p) => !real.has(p)) };
}

/** Each journey's state from the green cache: 'green' when it passed with its files (and the journey's own) as they are now. */
function greenStatus(root) {
  const greens = economy.readGreen(root);
  const journeys = new Map(require('./e2e-scenarios').SCENARIOS.map((s) => [s.name, s]));
  return (name) => {
    const j = journeys.get(name);
    return j && economy.isGreenSince(greens, name, economy.keys(root, j, { build: 'unused' })) ? 'green' : null;
  };
}

async function main(cmd) {
  const sinceAt = process.argv.indexOf('--since');
  const since = sinceAt > 0 ? process.argv[sinceAt + 1] : null;
  if (sinceAt > 0 && !since) {
    console.error('--since needs a commit: node scripts/affected.js check --since <sha>');
    process.exit(64);
  }
  const { base, all, changes } = changedFiles(ROOT, since);
  const changed = changedPaths(changes);
  const step = (name, fn) => ({ name, run: async () => fn() });
  let steps;
  if (cmd === 'test') steps = [step('tests', () => testsStep(changed, all))];
  else if (cmd === 'feature') steps = [step('feature', () => featureStep(process.argv.slice(3)))];
  else if (cmd === 'coverage') steps = [step('coverage', () => coverageStep(process.argv.slice(3)))];
  else if (cmd === 'lint') steps = [step('lint', () => lintStep(changed, all))];
  else if (cmd === 'hook') {
    const plan = all ? ['layers', 'tests'] : hookPlan(changed);
    steps = plan.map((p) => (p === 'layers' ? step('layers', layersStep) : step('tests', () => testsStep(changed, all))));
  } else if (cmd === 'check') {
    const named = { layers: layersStep, tests: () => testsStep(changed, all), typecheck: typecheckStep, lint: () => lintStep(changed, all), expectations: () => expectationsStep() };
    steps = checkSteps(changed, all).map((n) => step(n, named[n]));
  } else if (cmd === 'e2e') {
    const { real, comment } = splitComment(ROOT, base, changed);
    const reach = process.argv.includes('--reach');
    console.log(e2eHint(real, all, greenStatus(ROOT), comment, { reach, ids: criterionIds(subjectsSince(ROOT, base)) }));
    return;
  } else {
    console.error('usage: node scripts/affected.js test | lint | check | hook | e2e | feature <name...> | coverage [<name...>]  (check, e2e: [--since <sha>]; e2e: [--reach])');
    process.exit(64);
  }
  const r = await runSteps(steps);
  if (r.output.trim()) console.log(r.output.trim());
  if (!r.ok) {
    if (cmd === 'feature' || cmd === 'coverage') process.exit(r.output.startsWith('No feature') ? 64 : 1);
    console.error(`\n${r.failed} failed. Fix it before going on; the full suite (npm test, npm run lint) is for the end of the slice.`);
    process.exit(cmd === 'hook' ? 2 : 1);
  }
  if (cmd === 'check') {
    const { real, comment } = splitComment(ROOT, base, changed);
    console.log(`\n${e2eHint(real, all, greenStatus(ROOT), comment, { ids: criterionIds(subjectsSince(ROOT, base)) })}`);
  }
}

if (require.main === module) main(process.argv[2]);

module.exports = { TODO_REPORTER, needsExpectations, expectationsStep, checkSteps, HARNESS, e2eHint, criterionIds, ownJourneys, splitComment, changedFiles, changedPaths, importGraph, affectedTests, describeTests, lintTargets, e2eFor, runSteps, hookPlan, globToRegExp, coverage, describeCoverage, featureFolders, featureOfTest, allTests, coverageArgs };
