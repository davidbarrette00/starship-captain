// A pilot with human hands. `react` is their usual reaction time and `sigma` how much their timing wobbles, in seconds.
import * as E from '../js/engine.js';
import * as D from '../js/data.js';
export const HANDS = { slow: { react: .5, sigma: .15, miss: .22 }, average: { react: .36, sigma: .1, miss: .1 }, sharp: { react: .27, sigma: .06, miss: .04 } };
export function play({ hands = 'average', ...opts }, log) {
  const S = E.newGame(opts), H = HANDS[hands]; let r = opts.seed | 0; const rand = () => { r = (r * 48271 + 11) % 2147483647; return Math.abs(r) / 2147483647; }, gauss = () => (rand() + rand() + rand() + rand() - 2) * 1.73; let guard = 0;
  while (!S.over && guard++ < 400) {
    if (S.fight) battle(S, H, rand, gauss, log); else if (S.reward) { const R = S.reward; if (!R.parts.length) S.reward = null; else { E.choose(S, best(S, R.parts)); } if (R.boss) { if (R.boss === 3) { E.retire(S); break; } E.nextSector(S); } }
    else { build(S); const to = E.here(S).to, w = { station: S.scrap > 60 || S.hp < E.maxHp(S) * .5 ? 5 : 1, wreck: 4, rocks: 2, elite: S.hp > E.maxHp(S) * .75 ? 3 : 0, fight: 2, gate: 1 }; E.go(S, [...to].sort((a, b) => w[S.map.nodes[b].type] - w[S.map.nodes[a].type])[0]); if (S.shop) { S.shop.items.forEach((o, i) => { if (S.scrap > o.cost + 10) E.buy(S, i); }); } }
  }
  return S;
}
function best(S, ps) { const g = E.guns(S).length, els = new Set(E.guns(S).map(p => E.def(p).e)), v = o => { const P = D.PARTS[o.k]; return (E.owned(S, o.k) ? 3 : 0) + (P.gun ? (g < 4 ? 5 + (els.has(P.e) ? 0 : 2) : -2) : ['reactor', 'catalyst', 'armour', 'lens'].includes(o.k) ? 4 : 2) + o.lv; }; return ps.map((p, i) => [v(p), i]).sort((a, b) => b[0] - a[0])[0][1]; }
function build(S) {
  while (S.hp < E.maxHp(S) * .8 && E.repair(S));
  for (const p of [...S.bay]) { if (E.def(p).gun && E.guns(S).length >= D.MAX_GUNS) { E.sell(S, p.id); continue; } let free = S.cells.map((c, i) => c && !c.p ? i : -1).filter(i => i >= 0); if (!free.length) { const g = S.cells.findIndex((c, i) => E.canGrow(S, i)); if (g >= 0 && E.grow(S, g)) free = [g]; } if (free.length) { const s = i => E.near(i).filter(n => { const q = S.cells[n]?.p; return q && !!E.def(q).gun !== !!E.def(p).gun; }).length; free.sort((a, b) => s(b) - s(a)); E.place(S, p.id, free[0]); } }
  for (const p of E.fitted(S).sort((a, b) => a.lv - b.lv || !!E.def(b).gun - !!E.def(a).gun)) if (S.scrap > E.upCost(p) + 25) E.upgrade(S, p.id);
}
function battle(S, H, rand, gauss, log) {
  const F = S.fight, dt = 1 / 60, seen = {}, plan = {}, h0 = S.hp; let busy = 0;
  while (!F.done && F.t < 400) {
    busy -= dt;
    F.guns.forEach((g, n) => { if (g.ready < 0) { delete seen[n]; return; } seen[n] ??= Math.max(.12, H.react + gauss() * H.sigma) + (rand() < H.miss ? .5 : 0); if (g.ready >= seen[n] && busy <= 0) { E.fire(S, n); busy = .09; } });
    for (const s of F.shots) { plan[s.id] ??= { at: gauss() * H.sigma + .02, skip: s.k === 'e' ? rand() > H.miss * .8 : rand() < H.miss, up: 0 }; const p = plan[s.id]; if (!p.skip && !p.did && s.t <= p.at && busy <= 0) { p.did = 1; F.lanes[s.lane] = 0; E.press(S, s.lane); if (s.k !== 'h') E.release(S, s.lane); busy = .09; } if (s.k === 'h' && s.t < -D.BEAM + .05) E.release(S, s.lane); }
    if (F.spot && F.spot.t > H.react + .15 && busy <= 0 && rand() < .08) { E.strike(S); busy = .15; } if (F.surge >= 100 && busy <= 0) E.overdrive(S);
    E.step(S, dt); S.fx.length = 0;
  }
  log?.push({ foe: F.type, elite: F.elite, step: S.step, t: F.t, lost: h0 - S.hp, won: F.done === 'won' }); E.finish(S);
}
