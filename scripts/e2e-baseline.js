#!/usr/bin/env node
// Does this journey fail on `main` too? One answer, with evidence, instead of rerunning a flake on the branch.
//
//   npm run e2e:baseline -- <journey> [--runs N]     (N defaults to 3; --help prints the usage)
//
// Makes a scratch worktree of origin/main under .claude/worktrees/, exports its web build, runs the journey N times there, and
// removes the worktree. A check that failed on main in some runs but not all is recorded in scripts/e2e/flaky.json with the commit, the date and how
// often it failed. The record only labels: a journey that fails on a branch still fails (nothing is skipped or quarantined),
// and a journey that never failed on main records nothing, so its failure on a branch is the branch's until shown otherwise.
// (scripts/e2e/economy.js, docs/TESTING.md "The e2e's economy".)
//
// A loop run (/tend) cannot commit scripts/e2e/flaky.json: scripts/ is on the loop's FORBIDDEN list (scripts/tend.js). The
// file is written all the same, and the run prints the exact entry and the line that commits it, for the owner or a session
// that is not the loop. A loop run restores the file (`git checkout -- scripts/e2e/flaky.json`) and names the flake in its report.

const { execFileSync, spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const economy = require('./e2e/economy');
const { SCENARIOS } = require('./e2e-scenarios');

const ROOT = path.join(__dirname, '..');
const FLAKY = 'scripts/e2e/flaky.json';

const HELP = `usage: npm run e2e:baseline -- <journey> [--runs N]
journeys: ${SCENARIOS.map((s) => s.name).join(', ')}

Runs the journey N times (default 3) on a scratch worktree of origin/main. A check that failed on main in some runs but not
all is written to ${FLAKY} (a label only: it still fails a run), and the run prints the entry and how to commit it.
A loop run (/tend) cannot commit ${FLAKY}: scripts/ is on the loop's FORBIDDEN list. Restore it with
\`git checkout -- ${FLAKY}\` and name the flake in the report; the owner, or a session that is not the loop, commits it.`;

/** What to print after a baseline recorded flakes (pure): the exact registry entry, and who can commit the file and how. */
function flakyAdvice(journey, entries) {
  return [
    `baseline: ${FLAKY} now holds ${entries.length === 1 ? 'this entry' : 'these entries'} (written, not committed):`,
    JSON.stringify({ [journey]: entries }, null, 2),
    `baseline: a loop run cannot commit ${FLAKY} (scripts/ is on the loop's FORBIDDEN list): restore it with \`git checkout -- ${FLAKY}\` and name the flake in the report.`,
    `baseline: the owner, or a session that is not the loop, commits it: \`git add ${FLAKY} && git commit -m "e2e flaky: ${journey}"\``,
  ].join('\n');
}
const git = (cwd, ...args) => execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();

function main(argv) {
  if (argv.includes('--help') || argv.includes('-h')) {
    console.log(HELP);
    return;
  }
  const journey = argv.find((a) => !a.startsWith('--'));
  const runsAt = argv.indexOf('--runs');
  const runs = runsAt >= 0 ? Number(argv[runsAt + 1]) : 3;
  if (!journey || !SCENARIOS.some((s) => s.name === journey) || !(runs >= 1)) {
    console.error(`usage: npm run e2e:baseline -- <journey> [--runs N]\njourneys: ${SCENARIOS.map((s) => s.name).join(', ')}`);
    process.exit(64);
  }
  git(ROOT, 'fetch', 'origin', 'main');
  const base = git(ROOT, 'rev-parse', '--short', 'origin/main');
  const dir = path.join(ROOT, '.claude', 'worktrees', `baseline-${journey}-${Date.now()}`);
  console.log(`baseline: ${journey} on origin/main (${base}), ${runs} run${runs === 1 ? '' : 's'}, in ${path.relative(ROOT, dir)}`);
  git(ROOT, 'worktree', 'add', '--detach', dir, 'origin/main');
  try {
    // A real directory, never a symlink (Metro bakes the path into asset URLs): hard links when the lock is the same.
    let sameLock = false;
    try {
      git(ROOT, 'diff', '--quiet', 'HEAD', 'origin/main', '--', 'package-lock.json');
      sameLock = true;
    } catch {
      // differs
    }
    if (sameLock && fs.existsSync(path.join(ROOT, 'node_modules'))) spawnSync('cp', ['-al', path.join(ROOT, 'node_modules'), path.join(dir, 'node_modules')], { stdio: 'inherit' });
    else spawnSync('npm', ['ci', '--no-audit', '--no-fund'], { cwd: dir, stdio: 'inherit' });
    // What `npm ci`'s postinstall does and a hard-linked node_modules does not: the map's worker, a gitignored file the build
    // needs. Without it the map never loads and every check that reads it fails (the "1995.8 km away" of AGENTS.md).
    spawnSync('node', ['scripts/copy-maplibre-worker.js'], { cwd: dir, stdio: 'inherit' });
    const exp = spawnSync('npm', ['run', 'export:web'], { cwd: dir, encoding: 'utf8' });
    if (exp.status !== 0) {
      console.error(`baseline: the export on main failed:\n${(exp.stdout + exp.stderr).split('\n').slice(-15).join('\n')}`);
      process.exit(1);
    }
    const outputs = [];
    const statuses = [];
    for (let i = 1; i <= runs; i++) {
      const r = spawnSync('node', ['scripts/e2e-web.js'], { cwd: dir, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, env: { ...process.env, E2E_ONLY: journey, E2E_FORCE: '1' } });
      const out = `${r.stdout}\n${r.stderr}`;
      outputs.push(out);
      statuses.push(r.status);
      console.log(`  run ${i}/${runs}: ${r.status === 0 ? 'passed' : `failed (${economy.parseFailures(out)[0] ?? 'see output'})`}`);
    }
    const s = economy.summarizeBaseline(outputs, statuses);
    if (!s.failed.length) {
      console.log(`baseline: ${journey} passed ${s.runs}/${s.runs} on main (${base}). It did not fail there: a failure on your branch is the branch's until shown otherwise.`);
      return;
    }
    let registry = economy.readFlaky(ROOT);
    const seen = new Date().toISOString().slice(0, 10);
    let recorded = 0;
    const entries = [];
    for (const f of s.failed) {
      if (f.always) {
        console.log(`baseline: on main (${base}) "${f.check}" failed every run (${f.fails}). That is not a flake: main is broken there, or this baseline's setup is. Not recorded.`);
        continue;
      }
      const entry = { check: f.check, fails: f.fails, base, seen };
      registry = economy.addFlake(registry, journey, entry);
      entries.push(entry);
      recorded++;
      console.log(`baseline: on main (${base}) "${f.check}" failed ${f.fails}. Recorded in scripts/e2e/flaky.json (a label only: it still fails a run).`);
    }
    if (recorded) {
      economy.writeFlaky(ROOT, registry);
      console.log(flakyAdvice(journey, entries));
    }
  } finally {
    spawnSync('git', ['worktree', 'remove', '--force', dir], { cwd: ROOT, stdio: 'ignore' });
    spawnSync('git', ['worktree', 'prune'], { cwd: ROOT, stdio: 'ignore' });
  }
}

if (require.main === module) main(process.argv.slice(2));

module.exports = { main, flakyAdvice, HELP };
