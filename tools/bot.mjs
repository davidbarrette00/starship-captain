// A steady builder with human hands: buys towards a plan, patches up, and taps with `react` seconds of delay.
import * as E from '../js/engine.js';
import * as D from '../js/data.js';
export const HANDS = { slow: { react: .62, sigma: .16 }, average: { react: .4, sigma: .09 }, sharp: { react: .28, sigma: .06 } };
// What each starting ship grows into, in the order it is bought.
const GROW = { wren: [['P', 11], ['P', 8], ['S', 13], ['m', 10], ['#', 14], ['m', 15], ['P', 17], ['R', 16], ['d', 19], ['S', 18], ['P', 22], ['m', 20], ['A', 21], ['#', 23], ['#', 24]], pike: [['S', 17], ['#', 10], ['P', 14], ['m', 16], ['m', 18], ['#', 15], ['A', 19], ['S', 22], ['P', 21], ['#', 20]], mule: [['P', 14], ['m', 10], ['m', 15], ['S', 18], ['A', 16], ['P', 17], ['d', 19], ['m', 20], ['#', 21], ['#', 22]] };
export function play({ hands = 'average', ...o }, log) {
  const S = E.newGame(o), H = HANDS[hands]; let r = (o.seed | 0) || 1, guard = 0; const rand = () => { r = (r * 48271) % 2147483647; return Math.abs(r) / 2147483647; }, gauss = () => (rand() + rand() + rand() + rand() - 2) * 1.73; if (!E.launch(S)) throw Error('cannot launch ' + o.plan);
  while (!S.over && guard++ < 200) {
    if (S.fight) battle(S, H, gauss, log); else if (S.note) { const b = S.note.boss, w = S.note.why; if (S.note.loot) { const want = (GROW[o.plan] || []).filter(([, i]) => !S.cells[i]).map(([ch]) => D.BY[ch]), k = want.find(k => S.note.loot.includes(k)); k ? E.capture(S, k) : E.strip(S); } S.note = null; if (w === 'won' && b === 3) { E.retire(S); break; } if (w === 'won' && b) E.nextSector(S); }
    else { E.fix(S); for (const [ch, i] of GROW[o.plan] || []) { if (S.cells[i]) continue; const k = D.BY[ch]; if (!E.near(i).some(n => S.cells[n])) continue; if (S.scrap < E.price(S, k) + 12) break; E.put(S, k, i); }
      const to = E.here(S).to; if (!to.length) { E.startFight(S, 'boss' + Math.min(3, S.sector + 1)); continue; } const hurt = E.list(S.cells).some(c => c.hp < c.max * .6), w = { dock: hurt ? 6 : 2, wreck: 4, elite: hurt ? 0 : 3, fight: 2, gate: 1 }; if (!E.go(S, [...to].sort((a, b) => w[S.map.nodes[b].type] - w[S.map.nodes[a].type])[0])) throw Error('stuck: ' + JSON.stringify(E.problems(S.cells))); }
  } return S;
}
function battle(S, H, gauss, log) {
  const F = S.fight, live = E.list(S.cells).filter(c => c.hp > 0).length; let t = 0, due = null;
  while (F.phase !== 'done' && F.turn < 60) {
    if (F.phase === 'aim') { const st = E.status(F.foe), v = c => c.k === 'bridge' ? (E.path(F.foe, 'cannon', c.i)[0] === c.i ? 9 : 2) : E.P(c).gun && st[c.i].ok ? 5 : c.k === 'power' || c.k === 'ammo' ? 3 : 1; const c = E.list(F.foe).filter(c => c.hp > 0).sort((a, b) => v(b) - v(a))[0]; if (!E.guns(S.cells).length && !F.queue.length && F.turn > 3) { if (E.escape(S)) { log?.push({ foe: F.type, t, turns: F.turn, wrecked: 9, won: false }); return; } } E.aim(S, c.i); E.volley(S); t += 1.5; }
    if (F.beat) { due ??= F.beat.at + Math.max(.14, H.react + gauss() * H.sigma); if (F.beat.t >= due) { E.tap(S); due = null; } } else due = null; E.step(S, 1 / 60); t += 1 / 60; S.fx.length = 0;
  }
  log?.push({ foe: F.type + (F.elite ? '*' : ''), t, turns: F.turn, wrecked: live - E.list(S.cells).filter(c => c.hp > 0).length, won: !!F.won, gave: !!F.yield }); if (F.won) E.finish(S); else if (F.phase !== 'done') { S.over = { how: 'lost', by: 'stalemate' }; }
}
