#!/usr/bin/env node

/**
 * Hugeicons sync — hugolify-theme-icons-hugeicons
 *
 * Copies the free Hugeicons (Stroke Rounded) from a checkout of
 * github.com/hugeicons/hugeicons to assets/icons/hugeicons/, normalized for
 * hugolify-theme-icons, and records the upstream commit in upstream.json:
 *
 *   git clone --depth 1 https://github.com/hugeicons/hugeicons.git ../hugeicons
 *   node scripts/sync.mjs ../hugeicons
 *
 * Why a copy, not a Hugo module import like the other sets: Go refuses the
 * upstream repository as a module, because a few of its file names hold
 * characters Go does not allow in a module (rubik's-cube.svg, c++.svg, names
 * with a space). A single such name is enough to refuse the whole repository:
 *   create zip: icons/rubik's-cube.svg: malformed file path
 *
 * Normalization:
 *
 * 1. Names. Lowercase; "+" becomes "p" (c++ is cpp, the name of its React
 *    export); apostrophes are dropped; any other run of characters outside
 *    a-z and 0-9 becomes one hyphen. These odd names are mostly duplicates of
 *    a well-named file. When two files end up with one name, the one that
 *    already had it wins, then the one drawn on the 24x24 grid; every file
 *    left out is listed.
 * 2. Colour. The hard-coded #141B34 becomes currentColor, as in Lucide and
 *    Tabler, so the files also work inline. The engine draws icons as masks,
 *    where only their alpha counts.
 * 3. Stroke. Every stroke-width becomes 2, the base weight of the outline sets,
 *    which the engine rewrites to the site's params.icons.strokeWidth, so
 *    Hugeicons follow the same weight as Lucide and Tabler. Hugeicons draw at
 *    1.5: a site gets their own weight back with icons.strokeWidth: 1.5. A few
 *    icons (about 30) draw a dot or a detail at another weight: it takes the
 *    line weight, as Lucide's dots do.
 *
 * Icons the upstream no longer has are removed from assets/icons/hugeicons/.
 * No dependency: Node 18 or later.
 */

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TARGET = path.join(ROOT, 'assets/icons/hugeicons');
const UPSTREAM = path.join(ROOT, 'upstream.json');
const COLOR = /#141B34/gi;
const STROKE = /stroke-width="[0-9.]+"/g;
const GRID = 'viewBox="0 0 24 24"';

const fail = (message) => {
  console.error(`❌ ${message}`);
  process.exit(1);
};

const source = process.argv[2];
if (!source) {
  fail('usage: node scripts/sync.mjs <path to a hugeicons/hugeicons checkout>');
}
const iconsDir = path.resolve(source, 'icons');
if (!fs.existsSync(iconsDir)) {
  fail(
    `${iconsDir} not found: is ${source} a checkout of hugeicons/hugeicons?`
  );
}

const git = (...args) =>
  execFileSync('git', ['-C', source, ...args], { encoding: 'utf-8' }).trim();

// The name the engine resolves: partials "icon" "hugeicons:<slug>"
const slugify = (name) =>
  name
    .toLowerCase()
    .replace(/\+/g, 'p')
    .replace(/'/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

// Lower is better: the file that already had the name, then the 24x24 grid
const rank = (file) => [
  file.name === file.slug ? 0 : 1,
  file.svg.includes(GRID) ? 0 : 1,
  file.name
];
const better = (a, b) => {
  const [ra, rb] = [rank(a), rank(b)];
  for (let i = 0; i < ra.length; i++) {
    if (ra[i] !== rb[i]) return ra[i] < rb[i];
  }
  return false;
};

// 1. Read and pick one file per name
const icons = new Map();
const dropped = [];
for (const entry of fs.readdirSync(iconsDir).sort()) {
  if (path.extname(entry) !== '.svg') continue;
  const name = path.basename(entry, '.svg');
  const slug = slugify(name);
  if (!slug) fail(`no usable name for "${entry}"`);
  const file = {
    entry,
    name,
    slug,
    svg: fs.readFileSync(path.join(iconsDir, entry), 'utf-8')
  };
  const kept = icons.get(slug);
  if (!kept) {
    icons.set(slug, file);
  } else if (better(file, kept)) {
    icons.set(slug, file);
    dropped.push([kept.entry, entry]);
  } else {
    dropped.push([entry, kept.entry]);
  }
}

// 2. Normalize and check
const out = new Map();
for (const [slug, { entry, svg }] of icons) {
  const normalized =
    svg
      .replace(/\r\n?/g, '\n')
      .replace(COLOR, 'currentColor')
      .replace(STROKE, 'stroke-width="2"')
      .trimEnd() + '\n';
  if (
    (normalized.match(/<svg[\s>]/g) || []).length !== 1 ||
    (normalized.match(/<\/svg>/g) || []).length !== 1
  ) {
    fail(`"${entry}" does not hold exactly one <svg>`);
  }
  // solid: fills an outline icon by turning its fill="none" into currentColor: it must be the root's only one
  if ((normalized.match(/fill="none"/g) || []).length !== 1) {
    console.warn(
      `⚠️ "${entry}": not exactly one fill="none", solid: may fill it oddly`
    );
  }
  out.set(slug, normalized);
}

// 3. Write, and remove the icons upstream dropped
fs.mkdirSync(TARGET, { recursive: true });
let written = 0;
for (const [slug, svg] of out) {
  const file = path.join(TARGET, `${slug}.svg`);
  if (!fs.existsSync(file) || fs.readFileSync(file, 'utf-8') !== svg) {
    fs.writeFileSync(file, svg);
    written++;
  }
}
const stale = fs
  .readdirSync(TARGET)
  .filter(
    (entry) =>
      path.extname(entry) === '.svg' && !out.has(path.basename(entry, '.svg'))
  );
for (const entry of stale) {
  fs.rmSync(path.join(TARGET, entry));
}

// 4. Record the upstream
let version = null;
const corePackage = path.resolve(
  source,
  'packages/core-free-icons/package.json'
);
if (fs.existsSync(corePackage)) {
  version = JSON.parse(fs.readFileSync(corePackage, 'utf-8')).version || null;
}
const upstream = {
  repository: 'https://github.com/hugeicons/hugeicons',
  commit: git('rev-parse', 'HEAD'),
  date: git('log', '-1', '--format=%cI'),
  version,
  icons: out.size
};
fs.writeFileSync(UPSTREAM, JSON.stringify(upstream, null, 2) + '\n');

for (const [left, kept] of dropped) {
  console.log(`↪️  "${left}" left out, same name as "${kept}"`);
}
console.log(
  `✅ ${out.size} icons from ${upstream.commit.slice(0, 12)} (${
    upstream.date
  }): ${written} written, ${stale.length} removed`
);
