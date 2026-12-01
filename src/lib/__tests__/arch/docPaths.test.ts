// @tree-wide: the docs check's named-path rule (scripts/docpaths.js, scripts/check-docs.js): which backticked paths it does not hold to this repository
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { test } from 'node:test';

const ROOT = join(__dirname, '..', '..', '..', '..');
const load = createRequire(__filename);
const read = (rel: string) => readFileSync(join(ROOT, rel), 'utf8');
const { notThisRepo } = load(join(ROOT, 'scripts', 'docpaths.js')) as {
  // The token between backticks, and the text after its closing backtick up to the end of that line.
  notThisRepo(token: string, after: string): boolean;
};

test('check fix P5: a path written `repo:path` names another repository, so the docs check does not look for it here', () => {
  assert.equal(notThisRepo('chronicles-data:src/http.ts', ' is the fetcher.'), true);
  assert.equal(notThisRepo('chronicles-data:src/http.ts', ''), true);
  // A line reference and a path of this repository are still this repository's.
  assert.equal(notThisRepo('src/lib/rides.ts:42', ''), false);
  assert.equal(notThisRepo('src/lib/rides.ts:42-50', ''), false);
  assert.equal(notThisRepo('scripts/check-docs.js', ''), false);
  assert.equal(notThisRepo('chronicles-data/src/http.ts', ''), false, 'the slash form is still a path here');
});

test('check fix P5: a path followed by "(new)" is a file the text promises to create, so the docs check does not look for it', () => {
  assert.equal(notThisRepo('src/lib/newThing.ts', ' (new) holds the rule.'), true);
  assert.equal(notThisRepo('src/lib/newThing.ts', ' (new)'), true);
  assert.equal(notThisRepo('src/lib/newThing.ts', '(new)'), false, 'the marker is one space after the closing backtick');
  assert.equal(notThisRepo('src/lib/newThing.ts', ' holds the new rule (new rules are rare).'), false);
  assert.equal(notThisRepo('src/lib/newThing.ts', ', and a (new) one.'), false, 'only straight after the path');
  assert.equal(notThisRepo('src/lib/newThing.ts', ''), false, 'an unmarked missing path still fails');
});

test('check fix P5: the docs check asks the rule for each backticked path, and documents the marker in its header', () => {
  const script = read('scripts/check-docs.js');
  assert.match(script, /require\('\.\/docpaths'\)/);
  assert.match(script, /notThisRepo\(/);
  assert.match(script.slice(0, script.indexOf('const fs')), /\(new\)/, 'the header comment names the marker');
  assert.match(script.slice(0, script.indexOf('const fs')), /repo:path|`chronicles-data:/, 'and the repo:path form');
});
