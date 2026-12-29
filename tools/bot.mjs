// A sensible, not brilliant, captain. Used by the tests and the balance report.
import * as E from '../js/engine.js';
import * as D from '../js/data.js';
import { describe, choose } from '../js/events.js';
export function play(opts, maxT = 24 * 60) {
  const S = E.newGame(opts); let n = 0, sig = {};
  while (!S.over && S.t < maxT && n++ < 2e6) {
    if (S.event) { const id = S.event.id; sig[id] = (sig[id] || 0) + 1; const cs = describe(S).choices.map((c, i) => ({ ...c, i })).filter(c => !c.off);
      const v = c => /airlock|Take their|Fight on|Turn it off/.test(c.label) ? -1 : (c.odds ? c.odds / 100 : .6) + (/Refuse|Move on|Leave|Stay in|Respect/.test(c.label) ? -.3 : 0); cs.sort((a, b) => v(b) - v(a)); choose(S, cs[0].i); continue; }
    if (S.mode === 'battle') { const c = S.enemy.cells, w = c.findIndex(x => x?.m === 'shield' && x.hp > 25), g = c.findIndex(x => x && D.GUNS[x.m] && x.hp > 25); S.target = w >= 0 && S.enemy.shMax > 1 ? w : g >= 0 ? g : c.findIndex(Boolean);
      if (!S.cds.volley && S.enemy.t > 5) E.order(S, 'volley'); if (S.shots.some(s => !s.me) && !S.cds.brace) E.order(S, 'brace');
      const F = D.FOES[S.enemy.type]; if (S.ship.hull < S.ship.max * .22 && S.enemy.hull > S.enemy.max * .3) E.flee(S); }
    if (S.mode === 'orbit' && n % 20 === 0) manage(S);
    E.step(S); S.fx.length = 0;
  }
  S.sig = sig; return S;
}
const PLAN = ['garden', 'shield', 'laser', 'lounge', 'galley', 'med', 'quarters', 'rail', 'armory', 'reactor', 'missile', 'quarters', 'laser'];
function manage(S) {
  if (S.shop) { while (S.ship.hull < S.ship.max * .8 && E.buy(S, 'hull')); while (S.res.fuel < 6 && E.buy(S, 'fuel')); while (S.res.food < S.crew.length * 5 && E.buy(S, 'food')); while (S.res.meds < 4 && E.buy(S, 'meds')); if (S.crew.length < 6) E.buy(S, 'hire', 0); }
  while (S.ship.hull < S.ship.max * .75 && E.patch(S));
  if (S.res.scrap > 20) { const p = E.power(S), i = S.ship.cells.findIndex(c => c && !c.m);
    const re = E.roomsOf(S, 'reactor')[0]; if (p.have - p.want < 2 && S.ship.cells[re].lv < 3) E.upgrade(S, re);
    else { const want = PLAN.find((m, k) => E.roomsOf(S, m).length < PLAN.slice(0, k + 1).filter(x => x === m).length && E.canBuild(S, m)); if (want && i >= 0) E.build(S, i, want); else if (want && S.res.scrap > E.hullCost(S)) { const j = S.ship.cells.findIndex((c, i) => E.canExtend(S, i)); if (j >= 0) E.extend(S, j); }
      for (const m of ['shield', 'laser', 'rail', 'med', 'life', 'bridge']) for (const k of E.roomsOf(S, m)) if (S.res.scrap > 90) E.upgrade(S, k); } }
  const well = S.crew.every(c => E.hp(c) > 65) && S.ship.cells.every(c => !c || c.hp > 80);
  if (well || S.res.food < 3) { if (S.res.fuel < 1) E.drift(S); else { const h = E.here(S); if (h.type === 'gate' && !h.to.length) { E.startBattle(S, 'boss' + Math.min(3, S.sector + 1)); return; }
    const rank = { station: 3, planet: 2, wreck: 2, signal: 1, raid: 1.5, gate: 1 }; E.jump(S, [...h.to].sort((a, b) => rank[S.map.nodes[b].type] - rank[S.map.nodes[a].type])[0]); } }
}
