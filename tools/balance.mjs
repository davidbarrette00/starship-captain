import { play, HANDS } from './bot.mjs';
import { LEVELS } from '../js/data.js';
const N = +process.argv[2] || 60, log = [];
for (const level in LEVELS) for (const hands in HANDS) console.log(level.padEnd(7), hands.padEnd(8), ['wren', 'pike', 'mule'].map(plan => { const r = Array.from({ length: N }, (_, i) => play({ seed: 1000 + i * 77, level, plan, hands }, level === 'steady' && hands === 'average' ? log : null)); return `${plan} won ${Math.round(r.filter(x => x.over?.how === 'won').length / N * 100)}% (stop ${(r.reduce((s, x) => s + x.step, 0) / N).toFixed(1)}, stalemates ${r.filter(x => x.over?.by === 'stalemate').length})`; }).join('  '));
const by = {}; for (const l of log) (by[l.foe] ||= []).push(l); console.log('steady, average hands: count, seconds, turns, compartments wrecked, win rate');
for (const k in by) { const a = by[k], m = f => a.reduce((s, x) => s + f(x), 0) / a.length; console.log(' ', k.padEnd(9), String(a.length).padStart(4), m(x => x.t).toFixed(0).padStart(4) + 's', m(x => x.turns).toFixed(1).padStart(5), m(x => x.wrecked).toFixed(1).padStart(5), (m(x => +x.won) * 100).toFixed(0) + '%', 'gave up', (m(x => +!!x.gave) * 100).toFixed(0) + '%'); }
