// The rules. No DOM in here, so tests and the balance bot can run them.
import * as D from './data.js';

export function rnd(S) { let t = S.seed = (S.seed + 0x6D2B79F5) | 0; t = Math.imul(t ^ t >>> 15, 1 | t); t ^= t + Math.imul(t ^ t >>> 7, 61 | t); return ((t ^ t >>> 14) >>> 0) / 4294967296; }
export const chance = (S, p) => rnd(S) < p;
export const ri = (S, a, b) => a + Math.floor(rnd(S) * (b - a + 1));
export const pick = (S, a) => a[Math.floor(rnd(S) * a.length)];
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const shuffle = (S, a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = ri(S, 0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const L = S => D.LEVELS[S.level];

/* ---------- the ship ---------- */
export const col = i => i % D.COLS, row = i => Math.floor(i / D.COLS);
export function near(i) { const o = []; if (col(i) > 0) o.push(i - 1); if (col(i) < D.COLS - 1) o.push(i + 1); if (i >= D.COLS) o.push(i - D.COLS); if (i < D.COLS * (D.ROWS - 1)) o.push(i + D.COLS); return o; }
const part = (S, k, lv = 1) => ({ id: S.next++, k, lv });
export const def = p => D.PARTS[p.k];
export const val = p => def(p).v?.[p.lv] ?? 0;
export const text = p => typeof def(p).d === 'function' ? def(p).d(val(p)) : def(p).d;
export const fitted = S => S.cells.map((c, i) => c?.p ? { ...c.p, i } : null).filter(Boolean);
export const guns = S => fitted(S).filter(p => def(p).gun);
const touching = (S, i, k) => near(i).map(n => S.cells[n]?.p).filter(p => p?.k === k).reduce((s, p) => s + val(p), 0);
const total = (S, k) => fitted(S).filter(p => p.k === k).reduce((s, p) => s + val(p), 0);

// Everything a gun gets from the parts around it.
export function gunStats(S, i) {
  const p = S.cells[i].p, G = def(p), m = D.LV[p.lv], dmg = (G.dmg + (G.per ? G.per * (guns(S).length - 1) : 0)) * m;
  return { i, k: p.k, lv: p.lv, e: G.e, dmg, shots: G.shots || 1, cd: G.cd / (1 + touching(S, i, 'reactor') / 100), lens: touching(S, i, 'lens') / 100, react: touching(S, i, 'catalyst') / 100, auto: Math.max(0, ...near(i).map(n => S.cells[n]?.p).filter(q => q?.k === 'loader').map(val)) };
}
export const maxHp = S => S.base + total(S, 'armour');
export const windows = S => { const l = L(S), k = 1 + total(S, 'shield') / 100; return { perfect: l.perfect, quick: l.quick, parry: l.parry * k, block: l.block * k }; };
export const upCost = p => Math.round(def(p).cost * (p.lv === 1 ? 1 : 1.7));
export const sellFor = p => Math.round(def(p).cost * .4 * p.lv);
export const growCost = S => 22 + 8 * Math.max(0, S.cells.filter(Boolean).length - 5);
export const canGrow = (S, i) => !S.cells[i] && near(i).some(n => S.cells[n]);
export function grow(S, i) { if (S.fight || !canGrow(S, i) || S.scrap < growCost(S)) return false; S.scrap -= growCost(S); S.cells[i] = { p: null }; return true; }
const fix = S => { S.hp = Math.min(S.hp, maxHp(S)); };
export const find = (S, id) => S.bay.find(p => p.id === id) || S.cells.find(c => c?.p?.id === id)?.p;
const whereIs = (S, id) => S.cells.findIndex(c => c?.p?.id === id);
// Put a part in a compartment, swapping with whatever is there. Returns true, or why not.
export function place(S, id, to) {
  if (S.fight || !S.cells[to]) return 'There is no room there'; const p = find(S, id), from = whereIs(S, id), q = S.cells[to].p; if (!p || from === to) return 'It is already there';
  if (from < 0 && def(p).gun && !(q && def(q).gun) && guns(S).length >= D.MAX_GUNS) return `A ship can carry ${D.MAX_GUNS} guns`;
  const before = maxHp(S); if (from >= 0) S.cells[from].p = q; else { S.bay = S.bay.filter(x => x !== p); if (q) S.bay.push(q); } S.cells[to].p = p; const d = maxHp(S) - before; if (d > 0) S.hp += d; fix(S); return true;
}
export function stow(S, id) { const i = whereIs(S, id); if (i < 0 || S.fight || (def(S.cells[i].p).gun && guns(S).length < 2)) return false; S.bay.push(S.cells[i].p); S.cells[i].p = null; fix(S); return true; }
export function upgrade(S, id) { const p = find(S, id); if (!p || p.lv >= 3 || S.scrap < upCost(p) || S.fight) return false; S.scrap -= upCost(p); levelUp(S, p); return true; }
function levelUp(S, p) { const b = maxHp(S); p.lv++; S.hp += maxHp(S) - b; }
export function sell(S, id) { const p = find(S, id), i = whereIs(S, id); if (!p || S.fight || (i >= 0 && def(p).gun && guns(S).length < 2)) return false; S.scrap += sellFor(p); if (i >= 0) S.cells[i].p = null; else S.bay = S.bay.filter(x => x !== p); fix(S); return true; }
export const owned = (S, k) => [...fitted(S).map(p => S.cells[p.i].p), ...S.bay].filter(p => p.k === k && p.lv < 3).sort((a, b) => b.lv - a.lv)[0];
// A second copy of a part you own levels it up.
export function take(S, o) { const have = owned(S, o.k); if (have) { for (let i = 0; i < o.lv && have.lv < 3; i++) levelUp(S, have); return have.id; } const p = part(S, o.k, o.lv); S.bay.push(p); return p.id; }
export const repairCost = 6;
export function repair(S) { if (S.scrap < repairCost || S.hp >= maxHp(S) || S.fight) return false; S.scrap -= repairCost; S.hp = Math.min(maxHp(S), S.hp + 10); return true; }

/* ---------- a voyage ---------- */
export function newGame({ seed = Date.now() | 0, hull = 'wren', paint = 0, name = 'Second Wind', level = 'steady' } = {}) {
  const H = D.HULLS[hull], S = { v: 2, seed, next: 1, hull, paint, name, level, base: H.hull, hp: 0, scrap: H.scrap, cells: [], bay: [], sector: 0, step: 0, fight: null, reward: null, shop: null, over: null, fx: [], stats: { wins: 0, perfect: 0, shots: 0, parry: 0, faced: 0, react: 0, rt: 0, rn: 0, best: 0 } };
  S.cells = H.cells.map(k => k === null ? null : { p: k ? part(S, k) : null }); S.hp = maxHp(S); makeMap(S); return S;
}
export function makeMap(S) {
  const nodes = [{ id: 0, l: 0, x: .5, type: 'start', done: 1, to: [] }], N = 6; let prev = [0];
  for (let l = 1; l < N; l++) {
    const n = l === 1 || l === N - 1 ? 2 : 3, cur = [];
    for (let k = 0; k < n; k++) { cur.push(nodes.length); nodes.push({ id: nodes.length, l, x: (k + .5) / n + (rnd(S) - .5) * .1, type: 'fight', to: [] }); }
    const by = x => (a, b) => Math.abs(nodes[a].x - nodes[x].x) - Math.abs(nodes[b].x - nodes[x].x);
    for (const p of prev) nodes[p].to = [...cur].sort(by(p)).slice(0, 2);
    for (const c of cur) if (!prev.some(p => nodes[p].to.includes(c))) nodes[[...prev].sort(by(c))[0]].to.push(c);
    prev = cur;
  }
  const row = l => shuffle(S, nodes.filter(n => n.l === l)); row(2)[0].type = 'wreck'; const a = row(3); a[0].type = 'station'; a[1].type = 'elite'; const b = row(4); b[0].type = 'rocks'; b[1].type = 'elite'; row(5)[0].type = 'station';
  const g = nodes.length; nodes.push({ id: g, l: N, x: .5, type: 'gate', to: [] }); for (const p of prev) nodes[p].to = [g]; S.map = { nodes, at: 0 };
}
export const here = S => S.map.nodes[S.map.at];
export function go(S, id) {
  if (S.fight || S.reward || !here(S).to.includes(id)) return false; S.map.at = id; S.step++; S.shop = null; const t = here(S).type;
  if (t === 'fight' || t === 'elite') startFight(S, null, t === 'elite'); else if (t === 'rocks') startFight(S, 'rocks'); else if (t === 'gate') startFight(S, 'boss' + Math.min(3, S.sector + 1));
  else if (t === 'station') S.shop = { items: offers(S, 4, 0).map(o => ({ ...o, cost: Math.round(D.PARTS[o.k].cost * (o.lv > 1 ? 1.9 : 1.05)) })) };
  else S.reward = { why: 'wreck', scrap: 0, parts: offers(S, 3, 0), skip: 30 + S.step * 2 };
  return true;
}
// Parts to choose from: always a gun while the ship has few, and never one that is already at its best.
export function offers(S, n, good) {
  const full = k => [...fitted(S), ...S.bay].some(p => p.k === k && p.lv >= 3), all = shuffle(S, Object.keys(D.PARTS).filter(k => !full(k))), isGun = k => D.PARTS[k].gun, g = guns(S).length + S.bay.filter(p => def(p).gun).length, out = [], want = g < 3 ? 2 : 1;
  const els = guns(S).map(p => def(p).e); out.push(...all.filter(k => isGun(k)).sort((a, b) => (g < 3 ? els.includes(D.PARTS[a].e) - els.includes(D.PARTS[b].e) : 0)).slice(0, want)); out.push(...all.filter(k => !isGun(k)).slice(0, n - out.length));
  return shuffle(S, out).map((k, i) => ({ k, lv: good && i < 2 || chance(S, S.sector * .22) ? 2 : 1 }));
}
export function choose(S, n) { // n = which part, or -1 for the scrap instead
  const R = S.reward; if (!R) return null; let id = null; if (n < 0) S.scrap += R.skip; else id = take(S, R.parts[n]); S.reward = null; return id;
}
export function buy(S, n) { const o = S.shop?.items[n]; if (!o || o.sold || S.scrap < o.cost) return null; S.scrap -= o.cost; o.sold = 1; return take(S, o); }
export function nextSector(S) { S.sector++; S.hp = Math.min(maxHp(S), S.hp + Math.round(maxHp(S) * .4)); makeMap(S); }

/* ---------- battle ---------- */
export const threat = S => S.step;
export function startFight(S, type, elite) {
  const d = threat(S), l = L(S); if (!type) { const ok = Object.keys(D.FOES).filter(k => { const F = D.FOES[k]; return F.at != null && F.at <= d && F.at > d - 6; }), fresh = ok.filter(k => k !== S.lastFoe); type = pick(S, fresh.length ? fresh : Object.keys(D.FOES).filter(k => D.FOES[k].at > 7)); S.lastFoe = type; }
  const F = D.FOES[type], late = F.boss ? Math.max(0, S.sector - 2) * 9 : Math.max(0, d - (F.at ?? d - 3)), k = (1 + late * .07) * (elite ? 1.35 : 1) * (.55 + .45 * l.foe), hp = Math.round(F.hp * k), sh = Math.round(F.sh * k) + (elite ? 20 : 0);
  S.fight = { type, elite: !!elite, name: elite ? `Elite ${F.n.toLowerCase()}` : F.n, hp, max: hp, sh, shMax: sh, hit: F.hit * .85 * (1 + (F.boss ? 0 : late * .035)) * l.hit * (elite ? 1.15 : 1), t: 0, wait: 2, queue: [], shots: [], bolts: [], lane: 1, mark: null, crack: 0, stun: 0, slow: 0, burn: 0, spot: null, spotIn: 9, surge: 0, surging: null, lanes: [0, 0, 0], held: [false, false, false], n: 0, earned: 0,
    guns: guns(S).map((p, n) => ({ ...gunStats(S, p.i), ch: .35 + (n % 2) * .3, ready: -1, off: 0 })) };
  S.fx.push({ k: 'start' });
}
const fx = (S, k, o) => S.fx.push({ k, ...o });
const charge = (g, v) => { if (g.ready < 0) g.ch = Math.min(.999, g.ch + v); };

// Tap a gun. Returns how it went.
export function fire(S, n) {
  const F = S.fight, g = F?.guns[n]; if (!g || F.done || F.surging || F.type === 'rocks') return null;
  if (g.ready < 0) { if (g.ch > .12 && !g.jam) { g.ch = Math.max(0, g.ch - .16); g.jam = .4; fx(S, 'early', { n }); return 'early'; } return null; }
  const w = windows(S), grade = g.ready <= w.perfect ? 'perfect' : g.ready <= w.quick ? 'quick' : 'slow'; S.stats.rt += g.ready; S.stats.rn++; if (!S.stats.best || g.ready < S.stats.best) S.stats.best = g.ready; shoot(S, g, n, grade); return grade;
}
function shoot(S, g, n, grade, free) {
  const F = S.fight, mul = { perfect: 1.6 + g.lens, quick: 1.25, slow: 1, auto: g.auto || .75 }[grade]; if (!free) { g.ch = 0; g.ready = -1; } S.stats.shots++; if (grade === 'perfect') { S.stats.perfect++; const r = fitted(S).filter(p => p.k === 'repair').length; if (r) S.hp = Math.min(maxHp(S), S.hp + r); }
  surge(S, { perfect: 6, quick: 3, slow: 1, auto: 1 }[grade]);
  for (let s = 0; s < g.shots; s++) F.bolts.push({ n, k: g.k, i: g.i, t: (g.k === 'missile' ? .55 : .24) + s * .09, T: g.k === 'missile' ? .55 : .24, dmg: g.dmg * mul, e: g.e, grade, first: s === 0, react: g.react, lv: g.lv });
  fx(S, 'fire', { n, i: g.i, g: g.k, grade });
  if (!free) for (const c of near(g.i)) { const p = S.cells[c]?.p; if (p?.k === 'relay') { for (const h of F.guns) if (h !== g && near(c).includes(h.i)) charge(h, val(p) / 100); fx(S, 'link', { i: c }); } }
}
function surge(S, v) { const F = S.fight; if (!F.surging) F.surge = clamp(F.surge + v, 0, 100); }
export function overdrive(S) { const F = S.fight; if (!F || F.surge < 100 || F.surging || F.done || F.type === 'rocks') return false; F.surging = { n: 0, t: 0, left: F.guns.length * 2 }; F.surge = 0; fx(S, 'over'); return true; }

export function damage(S, v, o = {}) {
  const F = S.fight; if (!F || F.done || F.type === 'rocks') return; if (F.crack > 0) v *= 1.25; let sh = 0; const shown = v;
  if (F.sh > 0 && !o.pierce) { const k = o.sh || 1; sh = Math.min(F.sh, v * k); F.sh -= sh; v -= sh / k; if (F.sh <= 0) { F.sh = 0; fx(S, 'broke'); } }
  F.hp -= v; fx(S, 'dmg', { v: Math.round(shown), e: o.e, big: o.big, shield: sh > 0 && v <= 0 }); if (F.hp <= 0) win(S);
}
function land(S, b) {
  const F = S.fight, G = D.PARTS[b.k]; damage(S, b.dmg, { sh: G.sh, pierce: G.pierce, e: b.e, big: b.grade === 'perfect' }); fx(S, 'hit', { e: b.e, grade: b.grade }); if (F.done || !b.first) return;
  if (G.burn) F.burn = Math.max(F.burn, 0) + G.burn * D.LV[b.lv]; if (G.slow) F.slow = G.slow;
  const m = F.mark; if (!m || m.e === b.e) { F.mark = { e: b.e, t: 7, n: Math.min(3, (m?.n || 0) + 1) }; return; }
  const key = D.pair(m.e, b.e), R = D.REACTIONS[key], v = R.dmg * (.75 + .35 * b.lv) * (1 + .3 * (m.n - 1)) * (1 + b.react) * (b.grade === 'perfect' ? 1.3 : 1) * (1 + S.sector * .15); F.mark = null; S.stats.react++; surge(S, 6); fx(S, 'react', { key, n: R.n, a: m.e, b: b.e });
  if (key === 'frost+heat') F.crack = 5; if (key === 'heat+static') { F.stun = 2; F.queue = []; } if (key === 'frost+static') F.guns.forEach(g => charge(g, .25)); if (key === 'blast+static') S.hp = Math.min(maxHp(S), S.hp + 4);
  damage(S, v, { big: 1, sh: key === 'blast+frost' ? 3 : 1 });
}
/* ---------- defence: three lanes ---------- */
export function press(S, lane) {
  const F = S.fight; if (!F || F.done || F.lanes[lane] > 0) return null; F.held[lane] = true; const w = windows(S);
  const s = F.shots.filter(s => s.lane === lane && !s.out && s.t <= w.block).sort((a, b) => a.t - b.t)[0];
  if (!s) { const soon = F.shots.some(s => s.lane === lane && !s.out && s.t < .75); F.lanes[lane] = .42; if (soon) { fx(S, 'soon', { lane }); surge(S, -4); } else fx(S, 'raise', { lane }); return 'miss'; }
  if (s.k === 'e') { s.out = 1; F.guns.forEach(g => { g.ch *= .4; g.ready = -1; }); fx(S, 'short', { lane }); return 'short'; }
  const parry = Math.abs(s.t) <= w.parry; S.stats.faced++; if (parry) { S.stats.parry++; parried(S, lane); } else { surge(S, 3); fx(S, 'block', { lane }); if (s.k !== 'h') take_hit(S, s, s.k === 'B' ? .5 : .25); if (F.type === 'rocks') earn(S, 1); }
  if (s.k === 'h') s.on = 1; else s.out = 1; return parry ? 'parry' : 'block';
}
export function release(S, lane) { if (S.fight) S.fight.held[lane] = false; }
const earn = (S, v) => { S.fight.earned += v; S.scrap += v; };
function parried(S, lane) {
  const F = S.fight; surge(S, 9); fx(S, 'parry', { lane }); if (F.type === 'rocks') return earn(S, 3);
  for (const p of fitted(S)) if (p.k === 'capacitor') for (const g of F.guns) if (near(p.i).includes(g.i)) charge(g, val(p) / 100);
  const m = total(S, 'mirror'); if (m) { fx(S, 'reflect', { lane }); damage(S, m); }
}
function take_hit(S, s, k) {
  const F = S.fight, v = Math.max(1, Math.round(s.dmg * k)); S.hp -= v; fx(S, k < 1 ? 'chip' : 'ouch', { lane: s.lane, v }); if (k === 1 && s.k !== 'h') { const c = pick(S, F.guns.filter(g => col(g.i) === s.lane)); if (c) { c.off = 2; c.ready = -1; c.ch *= .5; fx(S, 'off', { i: c.i }); } }
  if (S.hp <= 0) { S.hp = 0; F.done = 'lost'; S.over = { how: 'lost', by: F.type === 'rocks' ? 'the asteroid field' : F.name }; fx(S, 'lost'); }
}
// Tap the glowing weak spot on the enemy.
export function strike(S) { const F = S.fight; if (!F?.spot || F.done) return false; const q = F.spot.t; F.spot = null; F.spotIn = 8 + rnd(S) * 5; surge(S, 8); fx(S, 'spot'); S.stats.rt += q; S.stats.rn++; F.guns.forEach(g => charge(g, .15)); damage(S, 8 + S.step * 1.6, { big: 1, pierce: 1 }); return true; }

const KIND = { b: { T: 1.45, d: 1 }, f: { T: .95, d: .8 }, B: { T: 1.75, d: 2 }, h: { T: 1.5, d: 1.7 }, e: { T: 1.4, d: 0 } };
export function step(S, dt) {
  const F = S.fight; if (!F || F.done) return; F.t += dt; const w = windows(S), rocks = F.type === 'rocks', E = D.FOES[F.type];
  F.guns.forEach((g, n) => { if (rocks) return; if (g.jam > 0) g.jam = Math.max(0, g.jam - dt); if (g.off > 0) { g.off -= dt; return; } if (F.surging) return;
    if (g.ready < 0) { g.ch += dt / g.cd; if (g.ch >= 1) { g.ch = 1; g.ready = 0; fx(S, 'ready', { n }); } }
    else { g.ready += dt; if (g.ready > (g.auto ? w.quick + .1 : D.AUTO)) shoot(S, g, n, 'auto'); } });
  if (F.surging) { const s = F.surging; s.t -= dt; if (s.t <= 0) { const n = s.n++ % F.guns.length; shoot(S, F.guns[n], n, 'perfect', 1); s.t = .2; if (--s.left <= 0) { F.surging = null; } } }
  for (const b of F.bolts) b.t -= dt; const hit = F.bolts.filter(b => b.t <= 0); F.bolts = F.bolts.filter(b => b.t > 0); for (const b of hit) { land(S, b); if (F.done) return; }
  for (const k of ['crack', 'stun', 'slow']) if (F[k] > 0) F[k] = Math.max(0, F[k] - dt); if (F.mark && (F.mark.t -= dt) <= 0) F.mark = null;
  if (F.burn > 0) { const v = Math.min(F.burn, dt * 4); F.burn -= v; F.hp -= v; if (F.hp <= 0) return win(S); }
  F.lanes = F.lanes.map(v => Math.max(0, v - dt));
  // the enemy
  if (F.stun <= 0) { const d = dt * (F.slow > 0 ? .7 : 1); if (F.queue.length) { F.queue[0].w -= d; while (F.queue.length && F.queue[0].w <= 0) { const q = F.queue.shift(); spawn(S, q.k, q.same); if (F.queue[0]) F.queue[0].w += q.w; } } else if ((F.wait -= d) <= 0) { plan(S); F.wait = E.gap * (F.boss && F.hp < F.max * .4 ? .75 : 1) * (.85 + rnd(S) * .4) * L(S).eta; } }
  for (const s of F.shots) { s.t -= dt; if (s.out) continue;
    if (s.k === 'h') { if (s.t <= 0) { if (s.on && !F.held[s.lane]) s.on = 0; if (!s.on) { s.acc = (s.acc || 0) + dt; if (s.acc >= .2) { s.acc -= .2; take_hit(S, { ...s, dmg: s.dmg * .2 / D.BEAM }, 1); if (F.done) return; } if (F.held[s.lane] && s.t > -.1) s.on = 1; } } if (s.t <= -D.BEAM) { s.out = 1; if (!s.on) S.stats.faced++; } }
    else if (s.t <= -D.LATE) { s.out = 1; if (s.k !== 'e') { S.stats.faced++; take_hit(S, s, 1); if (F.done) return; } else fx(S, 'passed', { lane: s.lane }); } }
  F.shots = F.shots.filter(s => !s.out);
  if (!rocks) { if (F.spot) { F.spot.t += dt; if (F.spot.t > 1.15 * L(S).eta) { F.spot = null; F.spotIn = 6 + rnd(S) * 5; } } else if ((F.spotIn -= dt) <= 0) { const c = E.cells.map((c, i) => c ? i : -1).filter(i => i >= 0); F.spot = { i: pick(S, c), t: 0 }; fx(S, 'spotOn'); } }
  if (rocks && F.t > D.ROCK_TIME && !F.shots.length) { F.done = 'won'; S.stats.wins += 0; fx(S, 'clear'); }
}
function plan(S) { const F = S.fight; if (F.type === 'rocks' && F.t > D.ROCK_TIME - 2) return; let p = pick(S, D.FOES[F.type].pat), w = 0, same = 0; for (const c of p) { if (c === '.') w += .42; else if (c === '_') w += .85; else if (c === '=') same = 1; else { F.queue.push({ k: c, w: w * L(S).eta, same }); w = 0; same = 0; } } }
function spawn(S, k, same) {
  const F = S.fight, K = KIND[k]; let lane = F.lane; if (!same) { const busy = F.shots.filter(s => s.k === 'h').map(s => s.lane), o = [0, 1, 2].filter(l => l !== F.lane && !busy.includes(l)); lane = o.length ? pick(S, o) : F.lane; } F.lane = lane;
  const T = K.T * L(S).eta * (1 - Math.min(.18, S.step * .011)); F.shots.push({ id: F.n++, k, lane, t: T, T, dmg: F.hit * K.d, from: ri(S, 0, 2) }); fx(S, 'shoot', { s: k });
}
function win(S) { const F = S.fight; F.hp = 0; F.done = 'won'; F.shots = []; F.spot = null; S.stats.wins++; fx(S, 'boom'); }
// Called once the explosion has been enjoyed.
export function finish(S) {
  const F = S.fight; if (!F?.done || F.done === 'lost') return; const E = D.FOES[F.type]; S.fight = null; S.hp = Math.min(maxHp(S), S.hp + total(S, 'repair') + (E.rocks ? 0 : Math.round(maxHp(S) * .08)));
  if (E.rocks) { S.reward = { why: 'rocks', earned: F.earned, parts: [] }; return; }
  const scrap = Math.round((18 + S.step * 1.8) * (F.elite ? 1.6 : E.boss ? 2 : 1)); S.scrap += scrap; S.reward = { why: E.boss ? 'gate' : 'won', name: F.name, boss: E.boss, scrap, parts: offers(S, 3, F.elite || E.boss), skip: 18 + S.step };
}
export function retire(S) { S.over = { how: 'won' }; S.reward = null; }
export const save = S => { const { fx, ...r } = S; return JSON.stringify(r); };
export function load(s) { const S = JSON.parse(s); if (!S || S.v !== 2) return null; S.fx = []; return S; }
