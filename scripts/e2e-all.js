#!/usr/bin/env node
// Every journey once: the weekly full pass (decision 0181; docs/TESTING.md, "Choosing the journeys", 6).
//
//   npm run e2e:all                       export the web build, run the full flow, then every journey it does not hold
//                                         by name, each with E2E_SOFT=1; rerun alone each journey with a failure
//   npm run e2e:all -- --only launch,atlas   those journeys by name only (`full` names the full flow, and with it a
//                                         journey the full flow holds is read from it, not run again)
//   npm run e2e:all -- --no-export        use the dist/ already exported
//   npm run e2e:all -- --out <dir>        where each run's output is kept (default: a new folder in the system's temp dir)
//   npm run e2e:all -- --out <dir> --resume   a pass in chunks: a journey whose log in <dir> already ends with its status
//                                         line from this build (the same HEAD, uncommitted changes or not) is read from
//                                         that log, not run again; the rest run. Each chunk stays under a session's
//                                         limit (a background command's two hours); add --no-export to keep dist/
//
// Each journey's log (<out>/<name>.log, a rerun's in <out>/rerun/) ends with one status line, so a pass killed midway can
// be read: `# e2e:all: <name> on <HEAD>: passed | red | timed out at the <N> min limit | stopped by <signal> | exit <N>,
// <n> ok, <n> not ok; <m> min`. A log with no status line is a run that never finished.
//
// The journeys come from where the harness defines them: scripts/e2e/journeys/ (scripts/e2e-scenarios.js) and the full
// flow's own list (`journeys` of scripts/e2e/journeys/full.js, whose `# journey: <name>` lines say whose checks follow).
// What it reads is each run's `ok - ` and `not ok - ` lines, never its exit code alone (E2E_SOFT goes on past a failed
// check and exits 0); a run that stops on an error counts as the check "the run stopped". A check that fails in the pass
// and again alone is red; one that passes in the other run is flaky; one the other run never reached stays red. Checks
// are compared without their measured values (the last parenthesised group), and matched against scripts/e2e/flaky.json
// the same way: a label, never an excuse (the e2e's economy, docs/TESTING.md).
//
// It prints one summary in a fixed order and the `npm run tend:log` line that records the pass (mode "e2e"), and exits 1
// when a check is red. The decisions are pure and exported for src/lib/__tests__/arch/e2eAll.test.ts; the runs are main().

const { spawnSync, execFileSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const STOPPED = 'the run stopped';
const MARK = /^# journey: (\S+)\s*$/;
const LINE = /^(not ok|ok) - (.*)$/;

/** A check without its measured values: "AT9: the ring frames it (Fox Point at (0, 2) px)" is "AT9: the ring frames it". */
function checkKey(text) {
  const s = text.replace(/\s+# TODO$/, '').trim();
  if (!s.endsWith(')')) return s;
  let depth = 0;
  for (let i = s.length - 1; i >= 0; i--) {
    if (s[i] === ')') depth++;
    else if (s[i] === '(' && --depth === 0) return s.slice(0, i).trim() || s;
  }
  return s;
}

/** The short name a log line gives a check: its id before the colon ("AT9", "fix preview-clutter audit 1"), else its key. */
function checkId(text) {
  const m = /^([^:()]{1,80}):\s/.exec(text);
  return m ? m[1].trim() : checkKey(text).slice(0, 80);
}

const empty = () => ({ ok: [], notOk: [], stopped: null });

/**
 * One run's checks by journey. A by-name run is all `journey`'s; the full flow's lines go to the journey its last
 * `# journey:` line named (its closing checks to `full`). TODO checks are not tests and are left out. A run that did not
 * exit 0 stopped on an error: the journey it was in gets `stopped`, with the run's last error line.
 */
function parseRun({ journey, stdout = '', status = 0, stderr = '' }) {
  const out = {};
  let cur = journey;
  const at = (name) => (out[name] ??= empty());
  if (journey !== 'full') at(journey);
  for (const line of stdout.split('\n')) {
    const mark = MARK.exec(line);
    if (mark) {
      cur = mark[1];
      at(cur);
      continue;
    }
    const m = LINE.exec(line);
    if (!m || /\s# TODO$/.test(m[2])) continue;
    at(cur)[m[1] === 'ok' ? 'ok' : 'notOk'].push(m[2]);
  }
  if (status !== 0) {
    const last = stderr.split('\n').map((l) => l.trim()).filter(Boolean).pop() ?? `exit ${status}`;
    at(cur).stopped = last;
  }
  return out;
}

/**
 * What the pass runs: the full flow and every journey it does not hold, or with `only` those journeys by name (`full`
 * among them for the full flow). An unknown name is an error, listed.
 */
function plan({ all, fullJourneys, only }) {
  if (!only) return { full: true, byName: all.filter((n) => !fullJourneys.includes(n)).sort(), unknown: [] };
  const names = [...new Set(only)];
  const full = names.includes('full');
  // With the full flow, a journey it holds is read from it, never run a second time by name.
  const byName = names.filter((n) => n !== 'full' && all.includes(n) && !(full && fullJourneys.includes(n))).sort();
  return { full, byName, unknown: names.filter((n) => n !== 'full' && !all.includes(n)).sort() };
}

/** The full flow's journeys it never reached (it stopped before them): each runs alone in the pass. */
function unreached(fullRun, fullJourneys) {
  return fullJourneys.filter((n) => !fullRun[n]).sort();
}

/** A journey's failed checks, by key, with the text first seen; a stop is the check "the run stopped". */
function failures(r) {
  const f = new Map();
  if (!r) return f;
  for (const t of r.notOk) if (!f.has(checkKey(t))) f.set(checkKey(t), t);
  if (r.stopped) f.set(STOPPED, `${STOPPED}: ${r.stopped}`);
  return f;
}

/** Whether a run passed a check by key: an `ok` line, or for a stop, a run that did not stop. */
function passed(r, key) {
  if (!r) return false;
  if (key === STOPPED) return !r.stopped;
  return r.ok.some((t) => checkKey(t) === key);
}

/**
 * Red or flaky, per check of each journey that failed in the pass (`first`) and was run again alone (`rerun`): failed in
 * both is red; passed in the other is flaky; never reached by the other stays red. Sorted by journey, then check.
 */
function classify(first, rerun) {
  const red = [];
  const flaky = [];
  for (const journey of Object.keys(first).sort()) {
    const a = failures(first[journey]);
    if (!a.size) continue;
    const r = rerun[journey];
    const b = failures(r);
    const keys = [...new Set([...a.keys(), ...b.keys()])].sort();
    for (const key of keys) {
      const text = b.get(key) ?? a.get(key);
      const entry = { journey, check: checkId(text), text };
      if (a.has(key) && b.has(key)) red.push({ ...entry, why: 'failed in the pass and alone' });
      else if (a.has(key) && passed(r, key)) flaky.push({ ...entry, why: 'failed in the pass, passed alone' });
      else if (b.has(key) && passed(first[journey], key)) flaky.push({ ...entry, why: 'passed in the pass, failed alone' });
      else red.push({ ...entry, why: a.has(key) ? (r ? 'failed in the pass, not reached alone' : 'failed in the pass, not run alone') : 'failed alone, not reached in the pass' });
    }
  }
  return { red, flaky };
}

/**
 * The known-red list (decision 0226): the checks red on `main` in a full pass, per journey, for `e2e:batch` to label
 * "red on main" instead of a failure of the change. Journeys this pass ran are replaced by what it found; others are kept.
 */
function redRegistry(prev, red, journeysRun, base, seen) {
  const next = {};
  for (const [j, entries] of Object.entries(prev ?? {})) if (!journeysRun.includes(j)) next[j] = entries;
  for (const e of red) (next[e.journey] ??= []).push({ check: e.check, base, seen });
  return Object.fromEntries(Object.entries(next).sort(([a], [b]) => a.localeCompare(b)));
}

/** The flaky.json entry a check matches, by key: the same check failed on main. */
function knownFlake(registry, journey, text) {
  return (registry[journey] ?? []).find((e) => checkKey(e.check) === checkKey(text)) ?? null;
}

const STATUS = /^# e2e:all: (\S+) on (\S+): (passed|red|timed out at the \d+ min limit|stopped by \S+|exit (\d+)), \d+ ok(?:, \d+ not ok)?; ([\d.]+) min$/;

/**
 * A journey run's status line, the last line of its log: `at` is the build (HEAD's short sha, `-dirty` with uncommitted
 * changes); a run spawnSync stopped at `limit` minutes timed out; else a signal, else a non-zero exit; else red with a
 * check not ok, else passed.
 */
function statusLine({ name, at, status, signal = null, timedOut = false, limit, ok, notOk, minutes }) {
  const what = timedOut ? `timed out at the ${limit} min limit` : signal ? `stopped by ${signal}` : status !== 0 ? `exit ${status}` : notOk ? 'red' : 'passed';
  const counts = what === 'passed' ? `${ok} ok` : `${ok} ok, ${notOk} not ok`;
  return `# e2e:all: ${name} on ${at}: ${what}, ${counts}; ${minutes.toFixed(1)} min`;
}

const STDERR = '\n--- stderr ---\n';

/** A run's log: its output, its errors, and its status line last. */
function logText(stdout, stderr, status) {
  return `${stdout}${STDERR}${stderr}${!stderr || stderr.endsWith('\n') ? '' : '\n'}${status}\n`;
}

/** A log's status line, read: null when its last line is none (the run never finished). Passed and red exited 0. */
function readStatus(log) {
  const last = String(log).trimEnd().split('\n').pop();
  const m = STATUS.exec(last ?? '');
  if (!m) return null;
  const status = m[3] === 'passed' || m[3] === 'red' ? 0 : m[4] ? Number(m[4]) : 1;
  return { name: m[1], at: m[2], what: m[3], status, minutes: Number(m[5]) };
}

/** `--resume`: a finished log of `name` on the build `at`, read back as its run; null when it must run again. */
function resumed(log, name, at) {
  const st = readStatus(log);
  if (!st || st.name !== name || st.at !== at) return null;
  const text = String(log).trimEnd();
  const body = text.slice(0, text.lastIndexOf('\n') + 1);
  const cut = body.indexOf(STDERR);
  const stdout = cut < 0 ? body : body.slice(0, cut);
  const stderr = cut < 0 ? '' : body.slice(cut + STDERR.length);
  return parseRun({ journey: name, stdout, status: st.status, stderr });
}

const quote = (s) => `'${s.replace(/'/g, `'\\''`)}'`;

/**
 * The pass's summary, in a fixed order, and the run log's line (mode "e2e"): `first` is each journey's run in the pass,
 * `rerun` each failing journey's run alone, `journeys` the journeys the pass ran (the full flow's own closing checks
 * apart), `full` whether it was every journey.
 */
function summarize({ base, full, journeys, first, rerun, registry = {}, minutes, dirty = false }) {
  const { red, flaky } = classify(first, rerun);
  const ok = Object.values(first).reduce((n, r) => n + r.ok.length, 0);
  const notOk = Object.values(first).reduce((n, r) => n + r.notOk.length + (r.stopped ? 1 : 0), 0);
  const lines = [];
  const what = full ? 'every journey' : journeys.join(', ');
  lines.push(`e2e:all on ${base}${dirty ? ' with uncommitted changes' : ''}: ${what}; ${journeys.length} journeys, ${ok} checks ok, ${notOk} not ok in the pass; ${red.length} red, ${flaky.length} flaky; ${minutes} min`);
  const width = Math.max(4, ...Object.keys(first).map((n) => n.length));
  for (const name of Object.keys(first).sort()) {
    const r = first[name];
    const tail = rerun[name] ? `; alone again: ${rerun[name].ok.length} ok, ${rerun[name].notOk.length} not ok${rerun[name].stopped ? ', stopped' : ''}` : '';
    lines.push(`  ${name.padEnd(width)}  ${r.ok.length} ok, ${r.notOk.length} not ok${r.stopped ? ', stopped' : ''}${tail}`);
  }
  for (const [label, list] of [['red', red], ['flaky', flaky]]) {
    for (const e of list) {
      const known = knownFlake(registry, e.journey, e.text);
      lines.push(`${label.padEnd(5)} ${e.journey}: ${e.check} (${e.why})${known ? ` [flaky.json: failed ${known.fails} on ${known.base}, ${known.seen}]` : ''}`);
      lines.push(`      ${e.text}`);
    }
  }
  const given = {
    mode: 'e2e',
    e2e: full ? 'full' : journeys,
    deploy: 'main',
    base,
    journeys: journeys.length,
    ok,
    red: red.map(({ journey, check }) => ({ journey, check })),
    flaky: flaky.map(({ journey, check }) => ({ journey, check })),
    minutes,
  };
  lines.push(`log: npm run tend:log -- origin/main..HEAD ${quote(JSON.stringify(given))}`);
  return { lines, given, red, flaky };
}

// ---------------------------------------------------------------------------------------------------------------------
// The runs

function arg(argv, name) {
  const at = argv.indexOf(name);
  return at >= 0 ? argv[at + 1] : undefined;
}

const count = (parsed, key) => Object.values(parsed).reduce((n, r) => n + r[key].length, 0);

/** One journey (or the full flow) run, its log written with its status line last; `resume` reads a finished log instead. */
function runOnce(name, out, { at, resume = false, env = {} }) {
  const isFull = name === 'full';
  const file = path.join(out, `${name}.log`);
  const before = resume && fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : null;
  const again = before === null ? null : resumed(before, name, at);
  if (again) {
    const st = readStatus(before);
    console.log(`e2e:all: ${name}: read from its log (--resume): ${st.what}, ${count(again, 'ok')} ok, ${count(again, 'notOk')} not ok`);
    return { parsed: again, minutes: st.minutes, read: true };
  }
  const started = Date.now();
  const limit = isFull ? 60 : 25;
  const r = spawnSync(process.execPath, ['scripts/e2e-web.js'], {
    cwd: ROOT,
    encoding: 'utf8',
    maxBuffer: 256 * 1024 * 1024,
    timeout: limit * 60 * 1000,
    env: { ...process.env, ...env, E2E_SOFT: '1', E2E_FORCE: '1', ...(isFull ? {} : { E2E_ONLY: name }) },
  });
  const timedOut = r.error?.code === 'ETIMEDOUT';
  const minutes = (Date.now() - started) / 60000;
  const stdout = r.stdout ?? '';
  const stderr = `${r.stderr ?? ''}${r.signal ? `\n${timedOut ? 'timed out' : 'stopped'}: stopped by ${r.signal} after ${Math.round(minutes)} min` : ''}`;
  const parsed = parseRun({ journey: name, stdout, status: r.status ?? 1, stderr });
  const status = statusLine({ name, at, status: r.status, signal: r.signal, timedOut, limit, ok: count(parsed, 'ok'), notOk: count(parsed, 'notOk'), minutes });
  fs.writeFileSync(file, logText(stdout, stderr, status));
  const mine = parsed[name] ?? empty();
  console.log(`e2e:all: ${name}: ${mine.ok.length} ok, ${mine.notOk.length} not ok${mine.stopped ? ', stopped' : ''}${isFull ? ' (its own closing checks)' : ''}, ${minutes.toFixed(1)} min`);
  return { parsed, minutes, read: false };
}

function main(argv) {
  const { SCENARIOS } = require('./e2e-scenarios');
  const fullFlow = require('./e2e/journeys/full.js');
  const economy = require('./e2e/economy');
  const all = SCENARIOS.map((s) => s.name).sort();
  const onlyArg = arg(argv, '--only');
  const p = plan({ all, fullJourneys: fullFlow.journeys, only: onlyArg ? onlyArg.split(',').map((s) => s.trim()).filter(Boolean) : null });
  if (p.unknown.length || (onlyArg !== undefined && !p.full && !p.byName.length)) {
    console.error(`e2e:all: no such journey: ${p.unknown.join(', ') || '(none named)'}. One of: full, ${all.join(', ')}`);
    return 64;
  }
  const resume = argv.includes('--resume');
  if (resume && !arg(argv, '--out')) {
    console.error('e2e:all: --resume reads the logs of an earlier chunk: name its folder with --out <dir>');
    return 64;
  }
  const out = path.resolve(arg(argv, '--out') ?? fs.mkdtempSync(path.join(os.tmpdir(), 'e2e-all-')));
  fs.mkdirSync(out, { recursive: true });
  const base = execFileSync('git', ['rev-parse', '--short=8', 'HEAD'], { cwd: ROOT, encoding: 'utf8' }).trim();
  const dirty = execFileSync('git', ['status', '--porcelain', '--untracked-files=no'], { cwd: ROOT, encoding: 'utf8' }).trim() !== '';
  const at = `${base}${dirty ? '-dirty' : ''}`;
  const started = Date.now();
  // The minutes of the runs read back from an earlier chunk's logs, so the summary counts the whole pass.
  let earlier = 0;
  const once = (name, dir) => {
    const r = runOnce(name, dir, { at, resume });
    if (r.read) earlier += r.minutes;
    return r.parsed;
  };
  console.log(`e2e:all: on ${base}, each run's output in ${out}${resume ? ' (resuming)' : ''}`);
  if (!argv.includes('--no-export')) {
    const exp = spawnSync('npm', ['run', 'export:web'], { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
    fs.writeFileSync(path.join(out, 'export.log'), `${exp.stdout}\n${exp.stderr}`);
    if (exp.status !== 0) {
      console.error(`e2e:all: the export failed; see ${path.join(out, 'export.log')}`);
      return 1;
    }
  }
  const first = {};
  if (p.full) Object.assign(first, once('full', out));
  const alone = [...p.byName, ...(p.full ? unreached(first, fullFlow.journeys) : [])];
  for (const name of alone) Object.assign(first, { [name]: once(name, out)[name] });
  const rerunDir = path.join(out, 'rerun');
  fs.mkdirSync(rerunDir, { recursive: true });
  const rerun = {};
  for (const name of Object.keys(first).sort()) {
    if (!failures(first[name]).size) continue;
    const again = once(name, rerunDir);
    rerun[name] = again[name] ?? empty();
  }
  const journeys = Object.keys(first).filter((n) => n !== 'full').sort();
  const s = summarize({ base, full: p.full && !onlyArg, journeys, first, rerun, registry: economy.readFlaky(ROOT), minutes: Math.round(earlier + (Date.now() - started) / 60000), dirty });
  console.log('');
  for (const l of s.lines) console.log(l);
  // A clean full pass records what is red on main (decision 0226); a partial or dirty one leaves the list as it is.
  if (p.full && !onlyArg && !dirty) {
    const file = path.join(ROOT, 'scripts', 'e2e', 'red.json');
    const prev = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {};
    const seen = new Date().toISOString().slice(0, 10);
    fs.writeFileSync(file, `${JSON.stringify(redRegistry(prev, s.red, journeys, base, seen), null, 2)}\n`);
    console.log(`e2e:all: scripts/e2e/red.json written (${s.red.length} red); commit it with the run's record (the one file under scripts/ a loop commit may hold).`);
  }
  return s.red.length ? 1 : 0;
}

if (require.main === module) process.exitCode = main(process.argv.slice(2));

module.exports = { STOPPED, statusLine, logText, readStatus, resumed, checkKey, checkId, parseRun, plan, unreached, failures, classify, knownFlake, redRegistry, summarize };
