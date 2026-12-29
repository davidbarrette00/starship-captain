// Stamps sw.js with a hash of the game's files. Run after any change.
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const root = new URL('../', import.meta.url), sw = readFileSync(new URL('sw.js', root), 'utf8');
const files = [...sw.match(/FILES = \[([\s\S]*?)\]/)[1].matchAll(/'([^']+)'/g)].map(m => m[1]).filter(f => f !== './');
const h = createHash('sha256'); for (const f of files) h.update(f).update(readFileSync(new URL(f, root)));
h.update(sw.replace(/VERSION = '.*'/, ''));
const v = h.digest('hex').slice(0, 10), out = sw.replace(/VERSION = '.*'/, `VERSION = '${v}'`);
if (process.argv.includes('--check')) { if (out !== sw) { console.error('sw.js is out of date: run npm run build'); process.exit(1); } }
else writeFileSync(new URL('sw.js', root), out);
console.log('version', v);
