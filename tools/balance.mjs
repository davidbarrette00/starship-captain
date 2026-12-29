import { play } from './bot.mjs';
import { LEVELS, HULLS } from '../js/data.js';
const N = +process.argv[2] || 60;
for (const level in LEVELS) for (const hull in HULLS) {
  const r = Array.from({ length: N }, (_, i) => play({ seed: 1000 + i * 77, level, hull })), avg = f => (r.reduce((s, x) => s + f(x), 0) / N).toFixed(1);
  const why = {}; for (const x of r) { const w = x.over ? (x.over.how === 'won' ? 'won' : /broke/.test(x.over.text) ? 'hull' : 'crew') : 'timeout'; why[w] = (why[w] || 0) + 1; }
  console.log(level.padEnd(7), hull.padEnd(5), 'sector', avg(x => x.sector + 1), 'jumps', avg(x => x.stats.jumps), 'days', avg(x => x.t / 24), 'dead', avg(x => x.lost.length), 'crew', avg(x => x.crew.length), JSON.stringify(why));
  if (process.argv[3]) { const c = {}; r.forEach(x => x.lost.forEach(l => c[l.cause] = (c[l.cause] || 0) + 1)); console.log('  ', c, 'gates lost at jump', r.filter(x => x.over?.how === 'lost').map(x => x.stats.jumps).sort((a, b) => a - b).join(' ')); }
}
