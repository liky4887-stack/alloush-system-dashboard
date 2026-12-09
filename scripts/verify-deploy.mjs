// Verifies the live Wasmer site serves exactly the local production build.
// Usage: npm run build && node scripts/verify-deploy.mjs [url]
// Exit 0 = live matches; exit 1 = mismatch or unreachable (prints what differs).
import { readFileSync, readdirSync } from 'node:fs';

const base = (process.argv[2] || 'https://h.e.wasmer.app').replace(/\/$/, '');

const localEntry = readdirSync('dist/assets').find(f => /^index-.*\.js$/.test(f));
if (!localEntry) {
  console.error('No dist/assets/index-*.js - run `npm run build` first.');
  process.exit(1);
}

const res = await fetch(`${base}/?cb=${Date.now()}`, { cache: 'no-store' });
if (!res.ok) {
  console.error(`Live site returned HTTP ${res.status}`);
  process.exit(1);
}
const html = await res.text();
const m = html.match(/\/assets\/(index-[A-Za-z0-9_-]+\.js)/);
if (!m) {
  console.error('Live index.html does not reference a built bundle (serving source?).');
  process.exit(1);
}
const liveEntry = m[1];
if (liveEntry !== localEntry) {
  console.error(`MISMATCH: live serves ${liveEntry}, local build is ${localEntry}.`);
  console.error('The deploy did not happen (or an older deploy is still live).');
  process.exit(1);
}

const liveJs = await (await fetch(`${base}/assets/${liveEntry}`, { cache: 'no-store' })).text();
const localJs = readFileSync(`dist/assets/${localEntry}`, 'utf8');
if (liveJs !== localJs) {
  console.error(`MISMATCH: ${liveEntry} content differs between live and local build.`);
  process.exit(1);
}
console.log(`OK: ${base} serves ${liveEntry}, byte-identical to the local build.`);
