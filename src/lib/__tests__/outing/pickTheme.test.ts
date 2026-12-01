import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

// Settings, not themes, and nothing that counts (specs/journey-pick JP24, JP25): the string literals of the files this slice adds or changes.
// The existing data tables (`wants.ts`, `chips.ts`, `leanings.ts`) are the planner's data, out of reach of the grep (decision on D13).

const FILES = ['areas', 'journeys', 'journeyPick', 'readQueue', 'map', 'useJourney'].map((f) => `lib/outing/${f}.ts`).concat(['components/outing/TownsOnTheWay.tsx']);
const src = (f: string) => readFileSync(new URL(`../../../${f}`, import.meta.url), 'utf8');

/** The text of every string literal in a source file (single, double and template), not its comments. */
function literals(code: string): string[] {
  const out: string[] = [];
  const re = /'(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"|`(?:[^`\\]|\\.)*`/g;
  const stripped = code.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/[^\n]*/g, '$1');
  for (const m of stripped.matchAll(re)) out.push(m[0].slice(1, -1));
  return out;
}

test('JP25: no theme word in the slice\'s string literals', () => {
  const THEMES = /\b(vintage|antiques?|thrift(ing)?|road trip|scenic)\b/i;
  for (const f of FILES) {
    const lits = literals(src(f));
    for (const l of lits) assert.doesNotMatch(l, THEMES, `${f}.ts: ${l}`);
  }
  // The grep finds literals at all, and would fail on a theme word in one.
  assert.ok(literals(src('lib/outing/journeyPick.ts')).length > 0, 'journeyPick.ts has string literals to read');
  assert.match(literals("const a = 'a vintage run';")[0], THEMES);
  assert.deepEqual(literals("// a vintage run\nconst a = 1;"), [], 'a comment is not a literal');
});

test('JP24: no count, ordinal, tick or progress word in the slice\'s string literals', () => {
  // Codes such as the reason 'few' are not copy; what a person could read is held to the words of a count, an ordinal or a tick.
  const COUNTING = /\b(checkmark|tick|progress|remaining|done|first|second|third)\b|\b\d+ of \d+\b/i;
  for (const f of FILES) for (const l of literals(src(f))) assert.doesNotMatch(l, COUNTING, `${f}.ts: ${l}`);
  assert.match(literals("const a = '2 of 5';")[0], COUNTING);
});
