#!/usr/bin/env node
// Test-first, read from the history (specs/test-organization, TG24).
//
//   npm run check:test-first [<spec>]
//
// <spec> is a slug, or its folder or spec.md path (specs/<slug>/spec.md). With none, it checks each spec whose spec.md
// the branch changes (the Dec 13-15 insights: "check:test-first wants a slug"), and says when there is none.
//
// On the branch (the commits since the merge base with origin/main, or main), each live criterion of
// specs/<spec>/spec.md must first be named by a todo test (`test('XX1: ...', { todo: 'test first' }, ...)`,
// `test.todo('XX1: ...')` or `check.todo(ok, 'XX1: ...')`) in an earlier commit than the one where a real test names
// it. So the failing tests were committed before the code that makes them pass. Ids retired or untested on
// purpose (scripts/features.js) are skipped. Exit 1 names each id that skipped it.
//
// It reads syntax, not text (fix P6): each test file at each commit is parsed with the TypeScript compiler, every
// test-defining call is found (`test`, `it`, `step`, `qstep`, `check`, and their `.todo`), the id comes from the call's
// name, and a call is a todo when its options resolve to one: an object literal with a `todo` property, a string or
// object constant bound in the same file, a spread of such. Options it cannot resolve are reported for that id, never
// counted as a real test or a todo. `.skip` and `.only` calls are neither, as before.

const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const ROOT = process.env.TEST_FIRST_ROOT ? path.resolve(process.env.TEST_FIRST_ROOT) : path.join(__dirname, '..');
// `git grep` over every test names ids in more than 1 MB: a default buffer overflowed, and every id read as untested.
const git = (...a) => execFileSync('git', a, { cwd: ROOT, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024, stdio: ['ignore', 'pipe', 'ignore'] });

const ts = require('typescript');

const NAMED = /\b[A-Z]{1,3}\d+\b/;
/** The callees that define a test: `test(...)`, `it(...)`, `step(...)`, `qstep(...)`, `check(...)`, bare or on an object (`t.test(`). */
const DEFINERS = new Set(['test', 'it', 'step', 'qstep', 'check']);

const SCRIPT_KINDS = { '.ts': ts.ScriptKind.TS, '.tsx': ts.ScriptKind.TSX, '.js': ts.ScriptKind.JS, '.mjs': ts.ScriptKind.JS, '.cjs': ts.ScriptKind.JS, '.jsx': ts.ScriptKind.JSX };

/** The text of the string-like literals in a node, not looking into functions (a test's body is not its name). */
function literalText(node) {
  if (ts.isStringLiteralLike(node)) return node.text;
  if (ts.isFunctionLike(node)) return '';
  if (ts.isTemplateExpression(node)) return node.head.text + node.templateSpans.map((sp) => literalText(sp.expression) + ' ' + sp.literal.text).join('');
  let out = '';
  ts.forEachChild(node, (c) => { out += ` ${literalText(c)}`; });
  return out;
}

const unwrap = (n) => {
  while (ts.isParenthesizedExpression(n) || ts.isAsExpression(n) || ts.isSatisfiesExpression(n) || ts.isNonNullExpression(n) || ts.isTypeAssertionExpression(n)) n = n.expression;
  return n;
};

/** What `name` means from `from` outward in the same file: a constant's initializer, or why there is none. */
function binding(name, from) {
  for (let n = from.parent; n; n = n.parent) {
    if (ts.isFunctionLike(n) && n.parameters.some((p) => ts.isIdentifier(p.name) && p.name.text === name)) return { why: `\`${name}\` is a parameter` };
    if (!n.statements) continue;
    for (const st of n.statements) {
      if (ts.isVariableStatement(st)) {
        for (const d of st.declarationList.declarations) {
          if (ts.isIdentifier(d.name) && d.name.text === name) return d.initializer ? { init: d.initializer } : { why: `\`${name}\` is declared without a value` };
        }
      } else if (ts.isImportDeclaration(st) && st.importClause) {
        const c = st.importClause;
        if ((c.name && c.name.text === name) || (c.namedBindings && ts.isNamedImports(c.namedBindings) && c.namedBindings.elements.some((e) => e.name.text === name))) return { why: `\`${name}\` is imported` };
      }
    }
  }
  return { why: `\`${name}\` is not a constant declared in this file` };
}

const keyOf = (name) => (ts.isIdentifier(name) || ts.isStringLiteralLike(name) ? name.text : ts.isComputedPropertyName(name) && ts.isStringLiteralLike(name.expression) ? name.expression.text : null);

/**
 * Whether a test's options argument makes it a todo: `{ state: 'todo' | 'real' | 'unknown', why }`. An object literal is a
 * todo when it has a `todo` property (shorthand included) or spreads something that is; a string is a todo (the shared
 * `const TODO = 'test first'`); an identifier is read through the constant it is bound to in the file. Anything else
 * (a call, an import, a parameter, a property of another object) is `unknown`, with the reason.
 */
function resolveOptions(node, depth = 0) {
  const n = unwrap(node);
  if (depth > 8) return { state: 'unknown', why: 'its constants refer to each other too deep to follow' };
  if (ts.isStringLiteralLike(n)) return { state: 'todo' };
  if (n.kind === ts.SyntaxKind.NullKeyword) return { state: 'real' };
  if (ts.isIdentifier(n)) {
    if (n.text === 'undefined') return { state: 'real' };
    const b = binding(n.text, n);
    return b.init ? resolveOptions(b.init, depth + 1) : { state: 'unknown', why: b.why };
  }
  if (ts.isObjectLiteralExpression(n)) {
    let unknown = null;
    for (const p of n.properties) {
      if (ts.isShorthandPropertyAssignment(p) && p.name.text === 'todo') return { state: 'todo' };
      if (ts.isPropertyAssignment(p) || ts.isMethodDeclaration(p)) {
        const k = keyOf(p.name);
        if (k === 'todo') return { state: 'todo' };
        if (k === null) unknown ??= 'a computed property name';
      } else if (ts.isSpreadAssignment(p)) {
        const r = resolveOptions(p.expression, depth + 1);
        if (r.state === 'todo') return r;
        if (r.state === 'unknown') unknown ??= r.why;
      }
    }
    return unknown ? { state: 'unknown', why: unknown } : { state: 'real' };
  }
  return { state: 'unknown', why: `the options (\`${n.getText().replace(/\s+/g, ' ').slice(0, 40)}\`) are neither an object literal nor a constant bound in this file` };
}

/**
 * The calls in `source` that define a test naming an id (pure): `[{ name, kind, why?, line }]`, in order. `name` is the
 * call's name text (a test's first argument; every string in a check's arguments), `kind` is 'todo', 'real' or 'unknown'
 * (its options could not be resolved: `why` says why). A call inside a comment or a string is not a call.
 */
function callsOf(source, fileName = 'x.ts') {
  const ext = fileName.slice(fileName.lastIndexOf('.'));
  const sf = ts.createSourceFile(fileName, source, ts.ScriptTarget.Latest, true, SCRIPT_KINDS[ext] ?? ts.ScriptKind.TS);
  const out = [];
  const visit = (n) => {
    if (ts.isCallExpression(n)) {
      const callee = n.expression;
      const todoCall = ts.isPropertyAccessExpression(callee) && callee.name.text === 'todo';
      const target = todoCall ? callee.expression : callee;
      const word = ts.isIdentifier(target) ? target.text : ts.isPropertyAccessExpression(target) ? target.name.text : null;
      if (word && DEFINERS.has(word)) {
        const args = n.arguments;
        const isCheck = word === 'check';
        const name = isCheck ? args.map((a) => (ts.isFunctionLike(a) ? '' : literalText(a))).join(' ') : args[0] ? literalText(args[0]) : '';
        if (NAMED.test(name)) {
          const line = sf.getLineAndCharacterOfPosition(n.getStart(sf)).line + 1;
          let r = { state: 'real' };
          if (todoCall) r = { state: 'todo' };
          else if (!isCheck && args[1] && !ts.isFunctionLike(unwrap(args[1]))) r = ts.isSpreadElement(args[1]) ? { state: 'unknown', why: 'the arguments are spread' } : resolveOptions(args[1]);
          out.push({ name: name.replace(/\s+/g, ' ').trim(), kind: r.state, ...(r.why ? { why: r.why } : {}), line });
        }
      }
    }
    ts.forEachChild(n, visit);
  };
  visit(sf);
  return out;
}

/**
 * For each id, whether a todo naming it came first (pure). `commits` are oldest first, each with the
 * calls naming ids as they stood at that commit (`callsOf`; or `lines`, source snippets read the same way). `renamed` maps a spec's new prefix to the one its ids had when
 * its tests were written (`RENAMED` in scripts/features.js: a prefix another spec took first), so `VS1` is also read
 * as `VT1` in the commits before the rename; the order the history holds is unchanged.
 */
function testFirst(ids, commits, renamed = {}) {
  // A commit's `calls` are what callsOf read; `lines` are source snippets, read the same way.
  const read = commits.map((c) => ({ sha: c.sha, calls: c.calls ?? (c.lines ?? []).flatMap((l) => callsOf(l)) }));
  return ids.map((id) => {
    const m = /^([A-Z]{1,3})(\d+)$/.exec(id);
    const old = m && renamed[m[1]] ? `${renamed[m[1]]}${m[2]}` : null;
    const re = new RegExp(old ? `\\b(${id}|${old})\\b` : `\\b${id}\\b`);
    let firstTodo = -1;
    let firstReal = -1;
    let unread = null;
    read.forEach((c, i) => {
      for (const call of c.calls) {
        if (!re.test(call.name)) continue;
        if (call.kind === 'todo') { if (firstTodo < 0) firstTodo = i; }
        else if (call.kind === 'real') { if (firstReal < 0) firstReal = i; }
        else if (firstReal < 0 && !unread) unread = { sha: c.sha, call };
      }
    });
    // A test whose options could not be read, before any real one, may be either: the order cannot be vouched for.
    if (unread) {
      const { file, line, why } = unread.call;
      return { id, ok: false, why: `could not read the options of ${id}'s test (${file ? `${file}:` : 'line '}${line}, ${unread.sha}): ${why}` };
    }
    if (firstReal < 0) return { id, ok: false, why: firstTodo < 0 ? 'no test names it' : `still a todo at ${read.at(-1).sha}: make it a real test with the code` };
    if (firstTodo < 0) return { id, ok: false, why: `its test at ${read[firstReal].sha} was never a todo first: the test came with the code` };
    if (firstTodo === firstReal) return { id, ok: false, why: `its todo and its real test arrived in the same commit (${read[firstReal].sha}), which shows no order` };
    if (firstTodo > firstReal) return { id, ok: false, why: `its real test (${read[firstReal].sha}) came before its todo` };
    return { id, ok: true, why: `todo at ${read[firstTodo].sha}, real at ${read[firstReal].sha}` };
  });
}

function base() {
  for (const ref of [process.env.TEST_FIRST_BASE, 'origin/main', 'main'].filter(Boolean)) {
    try {
      return git('merge-base', 'HEAD', ref).trim();
    } catch {
      // next
    }
  }
  return null;
}

const TEST_DIRS = ['src/lib/__tests__', 'scripts/e2e'];
const SOURCE = /\.(tsx?|jsx?|mjs|cjs)$/;
/** The calls a blob names, by blob id: a test file is parsed once however many commits carry it unchanged. */
const parsed = new Map();

/**
 * The calls naming one of `words` in the test files at a commit: the unit tests and the e2e journeys. Only the files that
 * hold one of the words are read (`git grep`), each parsed once per blob.
 */
function testCalls(sha, words) {
  let files = [];
  try {
    files = git('grep', '-lwE', `(${words.join('|')})`, sha, '--', ...TEST_DIRS).split('\n').filter(Boolean).map((l) => l.slice(sha.length + 1)).filter((f) => SOURCE.test(f));
  } catch {
    return [];
  }
  if (!files.length) return [];
  const blobs = new Map(git('ls-tree', sha, '--', ...files).split('\n').filter(Boolean).map((l) => {
    const [meta, file] = l.split('\t');
    return [file, meta.split(' ')[2]];
  }));
  const out = [];
  for (const file of files) {
    const blob = blobs.get(file);
    if (!blob) continue;
    if (!parsed.has(blob)) parsed.set(blob, callsOf(git('cat-file', 'blob', blob), file).map((c) => ({ ...c, file })));
    out.push(...parsed.get(blob));
  }
  return out;
}

/** A spec named by its slug, its folder or its spec.md: the slug. */
const slugOf = (arg) => /^(?:\.\/)?specs\/([^/]+)(?:\/(?:spec\.md)?)?$/.exec(arg)?.[1] ?? arg;

function main(argv) {
  if (argv[0]) return checkSpec(slugOf(argv[0]));
  const b = base();
  const slugs = b ? [...new Set(git('diff', '--name-only', b, '--', 'specs').split('\n').map((f) => /^specs\/([^/]+)\/spec\.md$/.exec(f)?.[1]).filter(Boolean))].filter((x) => fs.existsSync(path.join(ROOT, 'specs', x, 'spec.md'))).sort() : [];
  if (!slugs.length) {
    console.error('usage: npm run check:test-first [<spec>]: no spec changed on this branch, so name the one its criteria are in');
    process.exit(64);
  }
  let failed = false;
  for (const slug of slugs) {
    console.log(`checking specs/${slug}, the spec this branch changes`);
    failed = checkSpec(slug, { exit: false }) || failed;
  }
  if (failed) process.exit(1);
}

/** One spec's criteria against the branch's history; exits 1 on a criterion not tested first (or returns true, `exit` false). */
function checkSpec(slug, { exit = true } = {}) {
  const specFile = path.join(ROOT, 'specs', slug, 'spec.md');
  if (!fs.existsSync(specFile)) {
    console.error(`No spec at specs/${slug}/spec.md.`);
    process.exit(64);
  }
  const { idsOf } = require('./check-specs');
  let features = { RETIRED: {}, UNTESTED: {}, RENAMED: {} };
  try {
    features = require(path.join(ROOT, 'scripts', 'features.js'));
  } catch {
    // a repo without the map: nothing is skipped
  }
  const skip = new Set([...(features.RETIRED[slug] ?? []), ...Object.keys(features.UNTESTED[slug] ?? {})]);
  const ids = idsOf(fs.readFileSync(specFile, 'utf8')).ids.filter((id) => !skip.has(id));
  const b = base();
  if (!b) {
    console.error('No main branch to compare with.');
    process.exit(2);
  }
  const shas = git('rev-list', '--reverse', `${b}..HEAD`).split('\n').filter(Boolean);
  if (!shas.length) {
    console.error('No commits on this branch since main.');
    process.exit(1);
  }
  const renamed = (features.RENAMED ?? {})[slug] ?? {};
  const words = [...new Set(ids.flatMap((id) => { const m = /^([A-Z]{1,3})(\d+)$/.exec(id); return m && renamed[m[1]] ? [id, `${renamed[m[1]]}${m[2]}`] : [id]; }))];
  const commits = shas.map((sha) => ({ sha: sha.slice(0, 7), calls: words.length ? testCalls(sha, words) : [] }));
  const r = testFirst(ids, commits, renamed);
  for (const x of r) console.log(`${x.id} ${x.ok ? 'ok' : 'FAILED'}: ${x.why}`);
  const bad = r.filter((x) => !x.ok);
  console.log(`\n${r.length - bad.length} of ${r.length} criteria of ${slug} were tested first.`);
  if (bad.length && exit) process.exit(1);
  return bad.length > 0;
}

if (require.main === module) main(process.argv.slice(2));

module.exports = { testFirst, callsOf };
