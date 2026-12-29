// The rules. No DOM in here, so tests and the balance bot can run them.
import * as D from './data.js';

export function rnd(S) { let t = S.seed = (S.seed + 0x6D2B79F5) | 0; t = Math.imul(t ^ t >>> 15, 1 | t); t ^= t + Math.imul(t ^ t >>> 7, 61 | t); return ((t ^ t >>> 14) >>> 0) / 4294967296; }
export const chance = (S, p) => rnd(S) < p, pick = (S, a) => a[Math.floor(rnd(S) * a.length)], clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const shuffle = (S, a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd(S) * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/* ---------- compartments ---------- */
const N = D.COLS * D.ROWS;
export const col = i => i % D.COLS, row = i => Math.floor(i / D.COLS), P = c => D.PARTS[c.k];
export function near(i) { const o = []; if (col(i) > 0) o.push(i - 1); if (col(i) < D.COLS - 1) o.push(i + 1); if (i >= D.COLS) o.push(i - D.COLS); if (i < N - D.COLS) o.push(i + D.COLS); return o; }
const around = (a, b) => Math.abs(col(a) - col(b)) < 2 && Math.abs(row(a) - row(b)) < 2;
export const cell = (k, m = 1) => { const hp = Math.round(D.PARTS[k].hp * m); return { k, hp, max: hp, ...(k === 'shield' ? { pips: D.SHIELD } : {}) }; };
export function fromPlan(plan, m) { const o = Array(N).fill(null); plan.forEach((l, r) => [...l].forEach((ch, c) => { if (ch !== '.') o[r * D.COLS + c] = cell(D.BY[ch], m); })); return o; }
export const list = cells => cells.map((c, i) => c && { ...c, i }).filter(Boolean);
const PRI = c => c.k === 'shield' ? 0 : P(c).gun ? 1 : c.k === 'engine' ? 2 : 3;

/* What works and what does not. `gone` holds compartments to treat as wrecked.
   Power and ammo travel through compartments that touch, and a wreck breaks the path. */
export function status(cells, gone) {
  const live = i => cells[i] && cells[i].hp > 0 && !gone?.has(i), st = cells.map((c, i) => c ? { live: live(i), ok: live(i), why: live(i) ? null : 'wrecked' } : null), seen = new Set(), nets = [];
  for (let s = 0; s < N; s++) {
    if (!live(s) || seen.has(s)) continue; const net = [s]; seen.add(s); for (let q = 0; q < net.length; q++) for (const n of near(net[q])) if (live(n) && !seen.has(n)) { seen.add(n); net.push(n); }
    const is = k => net.filter(i => cells[i].k === k && !cells[i].jam), src = is('power'), ammo = is('ammo').length > 0, dist = {}; const q = [...src]; q.forEach(i => { dist[i] = 0; }); for (let a = 0; a < q.length; a++) for (const n of near(q[a])) if (live(n) && !(n in dist)) { dist[n] = dist[q[a]] + 1; q.push(n); }
    const users = net.filter(i => P(cells[i]).w).sort((a, b) => PRI(cells[a]) - PRI(cells[b]) || (dist[a] ?? 99) - (dist[b] ?? 99) || a - b), have = src.length * D.PARTS.power.gives; let used = 0, want = 0;
    for (const i of users) { const w = P(cells[i]).w; want += w; if (used + w <= have) used += w; else Object.assign(st[i], { ok: false, why: 'power' }); }
    for (const i of net) { const c = cells[i], p = P(c); st[i].net = nets.length; if (p.ammo && !ammo) Object.assign(st[i], { ok: false, why: 'ammo' }); if (c.jam) Object.assign(st[i], { ok: false, why: 'jammed' });
      if (p.front) for (let n = i - D.COLS; n >= 0; n -= D.COLS) if (live(n)) { Object.assign(st[i], { ok: false, why: 'front', by: n }); break; } if (p.back) for (let n = i + D.COLS; n < N; n += D.COLS) if (live(n)) { Object.assign(st[i], { ok: false, why: 'back', by: n }); break; } }
    nets.push({ have, want, used, ammo, bridge: is('bridge').length > 0, cells: net });
  }
  st.nets = nets; return st;
}
export const guns = (cells, st = status(cells)) => list(cells).filter(c => P(c).gun && st[c.i].ok).sort((a, b) => col(a.i) - col(b.i) || row(a.i) - row(b.i));
export const dodge = (cells, st = status(cells)) => list(cells).filter(c => c.k === 'engine' && st[c.i].ok).length * D.DODGE;
export const shieldOver = (cells, i, st = status(cells)) => list(cells).filter(c => c.k === 'shield' && st[c.i].ok && c.pips > 0 && around(c.i, i)).sort((a, b) => b.pips - a.pips)[0] || null;
// What else stops working if these compartments are wrecked.
export function fallout(cells, gone) { const a = status(cells), b = status(cells, gone); return list(cells).filter(c => a[c.i].ok && !b[c.i].ok && !gone.has(c.i) && (P(c).w || P(c).gun || P(c).back)).map(c => c.i); }
export const WHY = { power: 'has no power', ammo: 'has no ammo', front: 'is blocked in front', back: 'is blocked behind', jammed: 'is jammed', wrecked: 'is wrecked' };
export function problems(cells) {
  const st = status(cells), o = [], b = st.nets.find(n => n.bridge); if (st.nets.length > 1) o.push({ stop: 1, t: 'Every compartment must connect to the bridge', at: list(cells).filter(c => st[c.i].live && st.nets[st[c.i].net] !== b).map(c => c.i) });
  if (!list(cells).some(c => P(c).gun)) o.push({ stop: 1, t: 'You need at least one gun', at: [] }); else if (!guns(cells, st).length) o.push({ stop: 1, t: 'None of your guns can fire', at: list(cells).filter(c => P(c).gun).map(c => c.i) });
  for (const c of list(cells)) if (!st[c.i].ok && st[c.i].why !== 'wrecked') o.push({ t: `${P(c).n} ${WHY[st[c.i].why]}`, at: [c.i] }); return o;
}

/* ---------- building ---------- */
const deal = S => S.flying && S.map && here(S).type === 'dock' ? .75 : 1;
export const price = (S, k) => S.hold?.[k] ? 0 : Math.round(D.PARTS[k].cost * deal(S));
export const refund = (S, c) => Math.round(D.PARTS[c.k].cost * (S.flying ? .6 : 1) * c.hp / c.max);
const snap = S => { S.undo.push(JSON.stringify([S.cells, S.scrap, S.hold])); if (S.undo.length > 40) S.undo.shift(); };
export function put(S, k, i) { // returns true, or why not
  const c = S.cells[i]; if (S.fight || i < 0 || i >= N) return 'Not there'; if (c?.k === 'bridge') return 'The bridge has to stay. You can move it instead'; if (c?.k === k) return `That is already ${/^[aeiou]/i.test(P(c).n) ? 'an' : 'a'} ${P(c).n.toLowerCase()}`;
  const back = c ? refund(S, c) : 0; if (S.scrap + back < price(S, k)) return 'Not enough scrap'; snap(S); S.scrap += back - price(S, k); if (S.hold[k]) S.hold[k]--; S.cells[i] = cell(k); return true;
}
export function move(S, a, b) { if (S.fight || !S.cells[a] || a === b || b < 0 || b >= N) return false; snap(S); [S.cells[a], S.cells[b]] = [S.cells[b], S.cells[a]]; return true; }
export function sell(S, i) { const c = S.cells[i]; if (S.fight || !c || c.k === 'bridge') return false; snap(S); S.scrap += refund(S, c); S.cells[i] = null; return true; }
export function undo(S) { const u = S.undo.pop(); if (!u || S.fight) return false; [S.cells, S.scrap, S.hold] = JSON.parse(u); return true; }
export const planCost = cells => list(cells).reduce((s, c) => s + P(c).cost, 0);
export function usePlan(S, cells) { if (S.flying) return false; snap(S); S.cells = cells; S.scrap = D.BUDGET - planCost(cells); return true; }
export const fixCost = S => Math.ceil(list(S.cells).reduce((s, c) => s + (c.max - c.hp) * .22, 0));
export function fix(S) { // worst first, as far as the scrap goes
  if (S.fight) return false; let any = false; for (const c of S.cells.filter(Boolean).sort((a, b) => a.hp / a.max - b.hp / b.max)) { const n = Math.min(c.max - c.hp, Math.floor(S.scrap / .22)); if (n > 0) { c.hp += n; S.scrap -= Math.min(S.scrap, Math.ceil(n * .22)); any = true; } } if (any) S.undo = []; return any;
}

/* ---------- a voyage ---------- */
export function newGame({ seed = Date.now() | 0, plan = 'wren', paint = 0, name = 'Second Wind', level = 'steady' } = {}) {
  const cells = Array.isArray(plan) ? plan : fromPlan(D.PLANS[plan].plan); return { v: 3, seed, paint, name, level, cells, scrap: D.BUDGET - planCost(cells), hold: {}, flying: false, sector: 0, step: 0, map: null, fight: null, note: null, over: null, undo: [], fx: [], stats: { wins: 0, perfect: 0, taps: 0, rt: 0, rn: 0, blocked: 0 } };
}
export function launch(S) { if (S.flying || problems(S.cells).some(p => p.stop)) return false; S.flying = true; S.undo = []; makeMap(S); return true; }
export function makeMap(S) {
  const nodes = [{ id: 0, l: 0, x: .5, type: 'start', to: [] }], L = 6; let prev = [0];
  for (let l = 1; l < L; l++) { const n = l === 1 || l === L - 1 ? 2 : 3, cur = []; for (let k = 0; k < n; k++) { cur.push(nodes.length); nodes.push({ id: nodes.length, l, x: (k + .5) / n + (rnd(S) - .5) * .1, type: 'fight', to: [] }); }
    const by = x => (a, b) => Math.abs(nodes[a].x - nodes[x].x) - Math.abs(nodes[b].x - nodes[x].x); for (const p of prev) nodes[p].to = [...cur].sort(by(p)).slice(0, 2); for (const c of cur) if (!prev.some(p => nodes[p].to.includes(c))) nodes[[...prev].sort(by(c))[0]].to.push(c); prev = cur; }
  const r = l => shuffle(S, nodes.filter(n => n.l === l)); r(2)[0].type = 'wreck'; const a = r(3); a[0].type = 'dock'; a[1].type = 'elite'; r(4)[0].type = 'elite'; r(5)[0].type = 'dock'; const g = nodes.length; nodes.push({ id: g, l: L, x: .5, type: 'gate', to: [] }); for (const p of prev) nodes[p].to = [g]; S.map = { nodes, at: 0 };
}
export const here = S => S.map.nodes[S.map.at];
export function go(S, id) {
  if (S.fight || S.note || !here(S).to.includes(id) || problems(S.cells).some(p => p.stop)) return false; S.map.at = id; S.step++; S.undo = []; const t = here(S).type;
  if (t === 'fight' || t === 'elite') startFight(S, null, t === 'elite'); else if (t === 'gate') startFight(S, 'boss' + Math.min(3, S.sector + 1));
  else if (t === 'dock') { S.cells.forEach(c => { if (c) c.hp = c.max; }); S.note = { why: 'dock' }; } else { const g = 34 + S.step * 3; S.scrap += g; S.note = { why: 'wreck', scrap: g }; } return true;
}
export function nextSector(S) { S.sector++; makeMap(S); }

/* ---------- battle: one shot at a time ---------- */
export function startFight(S, type, elite) {
  const d = S.step, L = D.LEVELS[S.level]; if (!type) { const ok = Object.keys(D.FOES).filter(k => D.FOES[k].at <= d && D.FOES[k].at > d - 6), fresh = ok.filter(k => k !== S.lastFoe); type = pick(S, fresh.length ? fresh : ['fort', 'siege', 'dread']); S.lastFoe = type; }
  const F = D.FOES[type], m = (.9 + d * .008) * L.foe * (elite ? 1.3 : 1); S.cells.forEach(c => { if (c?.k === 'shield') c.pips = D.SHIELD; if (c) c.jam = 0; });
  const foe = fromPlan(F.plan, m); S.fight = { type, elite: !!elite, name: elite ? `Elite ${F.n.toLowerCase()}` : F.n, foe, phase: 'aim', turn: 1, queue: [], beat: null, wait: 0, target: null, hit: (3 + d * .06) * L.hit * (elite ? 1.1 : 1) };
  S.fight.armed = guns(foe).length; plot(S); S.fight.target = list(foe).find(c => P(c).gun)?.i ?? 0; S.fx.push({ k: 'start' });
}
const fx = (S, k, o) => S.fx.push({ k, ...o });
// Which compartments a shot from gun k aimed at t would strike.
export function path(cells, k, t) {
  const G = D.PARTS[k], live = i => cells[i]?.hp > 0; if (G.way === 'lob') return live(t) ? [t] : [];
  if (G.way === 'side') { const r = [0, 1, 2, 3, 4].map(c => row(t) * D.COLS + c).filter(live), left = r.filter(i => i <= t).length, right = r.filter(i => i >= t).length; return r.length ? [left <= right ? r[0] : r[r.length - 1]] : []; }
  const o = []; for (let i = col(t); i < N; i += D.COLS) if (live(i)) { o.push(i); if (o.length >= (G.pierce || 1)) break; } return o;
}
// A gun that is only jammed will be back, so it still counts.
export const armed = cells => guns(cells.map(c => c && { ...c, jam: 0 }));
// What the enemy will do this turn, settled before you fire: knock a gun out and its shot never comes. A last gun fires twice.
function plot(S) { const F = S.fight, g = guns(F.foe), all = armed(F.foe), last = F.armed > 1 && all.length === 1 && g.length === 1; if (last && !F.last) { F.last = true; fx(S, 'last', { me: false, i: g[0].i }); } F.plan = [...g, ...(last ? g : [])].map(c => ({ i: c.i, t: foeAim(S, c.k) })); }
export const threats = S => S.fight.plan.map(p => ({ ...p, hits: path(S.cells, S.fight.foe[p.i].k, aliveNear(S.cells, p.t)) }));
export function aim(S, i) { const F = S.fight; if (!F || F.phase !== 'aim' || !(F.foe[i]?.hp > 0)) return false; F.target = i; return true; }
export function volley(S) { const F = S.fight; if (!F || F.phase !== 'aim') return false; F.phase = 'me'; F.queue = guns(S.cells).map(c => c.i); F.wait = .25; fx(S, 'turn', { who: 'me' }); return true; }
const aliveNear = (cells, t) => cells[t]?.hp > 0 ? t : list(cells).filter(c => c.hp > 0).sort((a, b) => Math.abs(col(a.i) - col(t)) - Math.abs(col(b.i) - col(t)) || Math.abs(row(a.i) - row(t)) - Math.abs(row(b.i) - row(t)))[0]?.i;
function foeAim(S, k) { // missiles look for ammo and power, the rest pick a side of the ship
  const c = list(S.cells).filter(c => c.hp > 0); if (D.PARTS[k].way !== 'lob') return pick(S, c).i; const w = c.map(c => ({ ammo: 3, power: 3, shield: 2, bridge: 1.2 }[c.k] || 1)); let r = rnd(S) * w.reduce((a, b) => a + b); return c[w.findIndex(v => (r -= v) <= 0)]?.i ?? c[0].i;
}
export function tap(S) { // when it flashes
  const b = S.fight?.beat; if (!b || b.grade) return null; if (b.t < b.at) { b.grade = 'early'; fx(S, 'early', {}); return 'early'; }
  const L = D.LEVELS[S.level], r = b.t - b.at; b.grade = r <= L.perfect ? 'perfect' : r <= L.quick ? 'quick' : 'slow'; S.stats.rt += r; S.stats.rn++; S.stats.taps++; if (b.grade === 'perfect') S.stats.perfect++; resolve(S); return b.grade;
}
export function step(S, dt) {
  const F = S.fight; if (!F || F.phase === 'aim' || F.phase === 'done') return; if (F.fly) { if ((F.fly.t -= dt) <= 0) { const b = F.fly; F.fly = null; land(S, b); } return; } if (F.beat) { const b = F.beat; b.t += dt; if (b.t >= b.at && !b.lit) { b.lit = 1; if (!b.grade) fx(S, 'flash', {}); } if (b.t >= b.at + (b.grade ? 0 : D.LEVELS[S.level].quick)) { b.grade ||= 'slow'; resolve(S); } return; }
  if ((F.wait -= dt) > 0) return; const me = F.phase === 'me', mine = me ? S.cells : F.foe, them = me ? F.foe : S.cells;
  while (F.queue.length) { const q = F.queue.shift(), i = me ? q : q.i, st = status(mine); if (!st[i]?.ok) { if (!me) { fx(S, 'stopped', { me: false, i }); F.wait = .5; return; } continue; } const k = mine[i].k, t = aliveNear(them, me ? F.target : q.t), hits = path(them, k, t); if (!hits.length) continue; if (me) F.target = t; F.beat = { me, i, k, hits, t: 0, at: .5 + rnd(S) * .75, grade: null }; fx(S, 'beat', { me }); return; }
  if (me) { F.phase = 'foe'; F.queue = [...F.plan]; F.wait = .55; if (F.queue.length) fx(S, 'turn', { who: 'foe' }); return; }
  F.phase = 'aim'; F.turn++; for (const cs of [S.cells, F.foe]) tidy(S, cs, cs === S.cells); plot(S); F.target = aliveNear(F.foe, F.target); fx(S, 'turn', { who: 'aim' });
}
function tidy(S, cells, me) { // end of a turn: shields recharge and repair bays work, but not forever
  const worn = S.fight.turn > D.LATE, st = status(cells); cells.forEach((c, i) => { if (!c) return; if (c.k === 'shield' && st[i].ok && !worn) c.pips = Math.min(D.SHIELD, c.pips + 1); if (c.k === 'repair' && st[i].ok && !worn) { const n = near(i).filter(n => cells[n]?.hp > 0 && cells[n].hp < cells[n].max).sort((a, b) => cells[a].hp / cells[a].max - cells[b].hp / cells[b].max)[0]; if (n != null) { cells[n].hp = Math.min(cells[n].max, cells[n].hp + D.MEND); fx(S, 'mend', { me, i: n }); } } }); cells.forEach(c => { if (c?.jam) c.jam--; });
}
function resolve(S) {
  const F = S.fight, b = F.beat, G = D.PARTS[b.k]; F.beat = null; F.wait = .5; F.fly = { me: b.me, i: b.i, k: b.k, hits: b.hits, grade: b.grade, t: G.beam ? .1 : .26 }; fx(S, 'fire', { me: b.me, i: b.i, g: b.k, hits: b.hits, grade: b.grade, t: F.fly.t });
}
function land(S, b) { // the shot arrives
  const F = S.fight, them = b.me ? F.foe : S.cells, G = D.PARTS[b.k];
  if (!b.me && b.grade === 'perfect') { S.stats.blocked++; return fx(S, 'block', { me: true, i: b.hits[0] }); } if (rnd(S) * 100 < dodge(them)) return fx(S, 'miss', { me: !b.me, i: b.hits[0] });
  const dmg = G.dmg * (b.me ? D.AIM[b.grade] : F.hit * D.BRACE[b.grade]); for (const i of b.hits) { if (F.phase === 'done') return; const s = shieldOver(them, i); if (s) { const c = them[s.i]; c.pips = Math.max(0, c.pips - (G.strip || 1)); fx(S, 'shield', { me: !b.me, i, by: s.i }); continue; } if (G.jam && them[i].hp > 0) them[i].jam = b.me ? 1 : 2; hurt(S, them, !b.me, i, dmg); }
  if (b.me && F.phase !== 'done' && !armed(F.foe).length) { F.phase = 'done'; F.won = F.yield = true; F.queue = []; S.stats.wins++; S.stats.taken = (S.stats.taken || 0) + 1; fx(S, 'yield', { me: false }); }
}
function hurt(S, cells, me, i, v) {
  const c = cells[i], F = S.fight; if (!(c?.hp > 0) || F.phase === 'done') return; v = Math.max(1, Math.round(v)); const gone = new Set([i]), lost = c.hp - v <= 0 ? fallout(cells, gone) : []; c.hp = Math.max(0, c.hp - v); fx(S, 'hurt', { me, i, v }); if (c.hp > 0) return;
  fx(S, 'wreck', { me, i, part: c.k, lost: lost.map(n => cells[n].k) });
  if (c.k === 'bridge') { F.phase = 'done'; F.won = !me; if (me) { S.over = { how: 'lost', by: F.name }; } else S.stats.wins++; return fx(S, 'boom', { me }); }
  if (c.k === 'ammo') { fx(S, 'blast', { me, i }); for (const n of near(i)) hurt(S, cells, me, n, D.BLAST * (me ? 1 : D.LEVELS[S.level].foe)); }
}
const limp = S => S.cells.forEach(c => { if (c) { c.jam = 0; c.hp = Math.max(c.hp, Math.ceil(c.max / 4)); } }); // wrecks are patched just enough to fly
export function escape(S) { const F = S.fight; if (!F || F.phase !== 'aim') return false; const boss = D.FOES[F.type].boss; S.fight = null; limp(S); const loss = Math.min(S.scrap, 15); S.scrap -= loss; S.note = { why: 'fled', scrap: loss, boss }; return true; }
export function finish(S) {
  const F = S.fight; if (F?.phase !== 'done' || !F.won) return; const boss = D.FOES[F.type].boss, g = Math.round((34 + S.step * 4) * (F.elite ? 1.7 : boss ? 2.2 : 1)); const left = F.yield ? shuffle(S, [...new Set(list(F.foe).filter(c => c.hp > 0 && !['bridge', 'corridor'].includes(c.k)).map(c => c.k))]).sort((a, b) => D.PARTS[b].cost - D.PARTS[a].cost).slice(0, 3) : null; S.fight = null; S.scrap += g; limp(S); S.note = { why: 'won', name: F.name, scrap: g, boss, turns: F.turn, yield: !!F.yield, loot: left?.length ? left : null };
}
// A ship that gives up hands over one compartment, or the scrap it is worth.
export function capture(S, k) { const n = S.note; if (!n?.loot?.includes(k)) return false; S.hold[k] = (S.hold[k] || 0) + 1; n.loot = null; return true; }
export function strip(S) { const n = S.note; if (!n?.loot) return 0; n.loot = null; S.scrap += D.STRIP; return D.STRIP; }
export function retire(S) { S.over = { how: 'won' }; S.note = null; }
export const save = S => { const { fx, ...r } = S; return JSON.stringify(r); };
export function load(s) { const S = JSON.parse(s); if (!S || S.v !== 3) return null; S.fx = []; S.hold ||= {}; return S; }
