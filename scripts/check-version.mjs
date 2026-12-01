// Checks that the version is the same everywhere before a release.
//
//   node scripts/check-version.mjs           package.json and VERSION in src/findort.js
//   node scripts/check-version.mjs v1.2.3    the same, plus the Git tag

import { readFileSync } from 'node:fs';

const { version } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
const src = readFileSync(new URL('../src/findort.js', import.meta.url), 'utf8');
const inSource = src.match(/export const VERSION = '([^']+)'/)?.[1];
const tag = process.argv[2]?.replace(/^refs\/tags\//, '');

const problems = [];
if (inSource !== version) problems.push(`src/findort.js has VERSION ${inSource}, package.json has ${version}`);
if (tag && tag !== `v${version}`) problems.push(`tag ${tag} does not match package.json version ${version} (expected v${version})`);
if (!/^\d+\.\d+\.\d+(-[0-9A-Za-z.-]+)?$/.test(version)) problems.push(`${version} is not a semantic version`);

if (problems.length) {
  for (const p of problems) console.error(`✖ ${p}`);
  process.exit(1);
}
console.log(`✔ version ${version}${tag ? ` matches ${tag}` : ''}`);
