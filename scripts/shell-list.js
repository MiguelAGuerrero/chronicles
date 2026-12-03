#!/usr/bin/env node
// The build step of the offline shell (specs/offline-shell, KS2, KS7, G22, decision 0283). `node scripts/shell-list.js dist` lists the
// files the Home Screen app keeps on the phone, hashes each, and writes the list into dist/sw.js in place of its one marker line
// (`const SHELL = null; // @shell-list`). pages.yml runs it after the export and the one-bundle check, before 404.html is copied.
//
// The list is an allow-list by pattern: the page, the manifest, the favicon and icons, the map's worker, the one entry script, the
// styles, the fonts, and the few images a launch asks for. The gazetteer pack, the read's `compute-*.js`, tiles, archives, the worker
// itself and 404.html are never in it (denied below). A changed file changes the version, so a deploy changes sw.js's bytes and the
// browser installs the new worker.
//
// It fails (exit 1, the reason on stderr) when the marker is missing, when there is not exactly one entry script, when the list passes
// the size ceiling, when the page names a file of its own the list leaves out, or when a listed file is not there after the write.
'use strict';
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

/** Larger than the build's shell is today by a margin; a list past it is a file that should not be there. */
const CEILING = 10 * 1024 * 1024;

/** The images in `assets/` a launch asks for, by path under dist/ (measured by the shell journey's request log). */
const ASSET_IMAGES = [];

const ENTRY = /^_expo\/static\/js\/web\/index-[^/]+\.js$/;
const ALLOW = [
  /^index\.html$/,
  /^manifest\.webmanifest$/,
  /^favicon\.ico$/,
  /^icon-[^/]+\.png$/,
  /^maplibre-gl-worker\.mjs$/,
  ENTRY,
  /^_expo\/static\/css\/[^/]+\.css$/,
  /^assets\/.*\.ttf$/,
];
const DENY = [/^gazetteer\//, /(^|\/)compute-[^/]*$/, /(^|\/)places\.json$/, /^sw\.js$/, /^404\.html$/, /^metadata\.json$/];
const MARKER = /^const SHELL = .*; \/\/ @shell-list$/m;

/** Is this path, relative to dist/, one that is never the shell. */
function denied(rel) {
  return DENY.some((re) => re.test(rel));
}

function walk(dir, base = '') {
  const out = [];
  for (const e of fs.readdirSync(path.join(dir, base), { withFileTypes: true })) {
    const rel = base ? `${base}/${e.name}` : e.name;
    if (e.isDirectory()) out.push(...walk(dir, rel));
    else out.push(rel);
  }
  return out;
}

const sha = (buf) => crypto.createHash('sha256').update(buf).digest('hex');

/** The files index.html names that are this site's, relative to dist/, given the base the build is served at. */
function named(html, base) {
  const out = [];
  for (const m of html.matchAll(/(?:src|href)="([^"]*)"/g)) {
    const ref = m[1].split(/[?#]/)[0];
    if (!ref || m[1].startsWith('#') || /^[a-z][a-z0-9+.-]*:/i.test(ref) || ref.startsWith('//')) continue;
    if (ref.startsWith('/')) {
      if (!ref.startsWith(`${base}/`)) continue;
      const rel = ref.slice(base.length + 1);
      if (rel) out.push(rel);
    } else out.push(ref);
  }
  return [...new Set(out)];
}

/**
 * Lists dist/'s shell and writes it into dist/sw.js. `beforeVerify` runs between the write and the check (a test removes a file there).
 * Returns { ok, problems, list }.
 */
function build(dist, o = {}) {
  const problems = [];
  const fail = () => ({ ok: false, problems, list: null });
  const swPath = path.join(dist, 'sw.js');
  const sw = fs.existsSync(swPath) ? fs.readFileSync(swPath, 'utf8') : '';
  if (!MARKER.test(sw)) problems.push('dist/sw.js has no marker line, `const SHELL = null; // @shell-list`: the worker the build copied is not public/sw.js');

  const htmlPath = path.join(dist, 'index.html');
  if (!fs.existsSync(htmlPath)) return { ok: false, problems: [...problems, 'dist/index.html is missing'], list: null };
  const html = fs.readFileSync(htmlPath, 'utf8');

  const all = walk(dist);
  const entries = all.filter((rel) => ENTRY.test(rel));
  if (entries.length !== 1) problems.push(`there must be exactly one entry script (_expo/static/js/web/index-*.js) and there are ${entries.length}`);
  const m = /<script[^>]*\ssrc="([^"]*)\/_expo\/static\/js\/web\/index-[^"/]+\.js"/.exec(html);
  if (!m) problems.push('index.html names no entry script, so the base the site is served at cannot be read from it');
  if (problems.length) return fail();
  const base = m[1];

  const files = all
    .filter((rel) => !denied(rel) && (ALLOW.some((re) => re.test(rel)) || ASSET_IMAGES.includes(rel)))
    .sort()
    .map((rel) => ({ url: rel, hash: sha(fs.readFileSync(path.join(dist, rel))) }));
  const size = files.reduce((n, f) => n + fs.statSync(path.join(dist, f.url)).size, 0);
  if (size > CEILING) problems.push(`the list is ${size} bytes, over the ceiling of ${CEILING}: a file is in it that should not be`);

  const listed = new Set(files.map((f) => f.url));
  for (const rel of named(html, base)) if (!listed.has(rel)) problems.push(`index.html names ${rel}, which the list does not hold: add its pattern in scripts/shell-list.js, or the page cannot come up from the phone`);
  if (problems.length) return fail();

  const needs = ['index.html', entries[0], ...files.filter((f) => f.url.startsWith('_expo/static/css/')).map((f) => f.url)];
  const version = sha(files.map((f) => `${f.url}:${f.hash}`).join('\n')).slice(0, 16);
  const list = { version, page: 'index.html', needs, files };

  fs.writeFileSync(swPath, sw.replace(MARKER, () => `const SHELL = ${JSON.stringify(list)}; // @shell-list`));
  if (o.beforeVerify) o.beforeVerify();

  // Read it back as the browser will: the marker line holds the list, and every file it names is there with those bytes.
  const back = MARKER.exec(fs.readFileSync(swPath, 'utf8'));
  let written = null;
  try {
    written = JSON.parse(back[0].slice('const SHELL = '.length, -'; // @shell-list'.length));
  } catch {
    problems.push('dist/sw.js does not hold the list after the write');
  }
  if (written && JSON.stringify(written) !== JSON.stringify(list)) problems.push('dist/sw.js holds another list than the one written');
  for (const f of files) {
    const p = path.join(dist, f.url);
    if (!fs.existsSync(p)) problems.push(`${f.url} is listed and is not in dist/`);
    else if (sha(fs.readFileSync(p)) !== f.hash) problems.push(`${f.url} changed after it was hashed`);
  }
  return problems.length ? fail() : { ok: true, problems, list };
}

module.exports = { build, denied, CEILING };

if (require.main === module) {
  const dist = process.argv[2];
  if (!dist) {
    console.error('usage: node scripts/shell-list.js <dist>');
    process.exit(2);
  }
  const { ok, problems, list } = build(dist);
  if (!ok) {
    console.error(`the offline shell's list failed:\n  ${problems.join('\n  ')}`);
    process.exit(1);
  }
  const bytes = list.files.reduce((n, f) => n + fs.statSync(path.join(dist, f.url)).size, 0);
  console.log(`offline shell: ${list.files.length} files, ${(bytes / 1024 / 1024).toFixed(2)} MB, version ${list.version}`);
}
