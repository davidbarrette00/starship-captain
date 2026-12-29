// The whole simulation. No DOM in here, so tests and the balance bot can run it.
import * as D from './data.js';
import { makeEvent, incident } from './events.js';

/* ---------- random ---------- */
export function rnd(S) { let t = S.seed = (S.seed + 0x6D2B79F5) | 0; t = Math.imul(t ^ t >>> 15, 1 | t); t ^= t + Math.imul(t ^ t >>> 7, 61 | t); return ((t ^ t >>> 14) >>> 0) / 4294967296; }
export const chance = (S, p) => rnd(S) < p;
export const ri = (S, a, b) => a + Math.floor(rnd(S) * (b - a + 1));
export const pick = (S, a) => a[Math.floor(rnd(S) * a.length)];
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* ---------- crew ---------- */
export function makeCrew(S, o = {}) {
  const used = S.crew.map(c => c.name).concat(S.lost.map(c => c.name), o.not || []);
  const back = o.back || pick(S, Object.keys(D.BACKS)), sk = {};
  for (const j in D.JOBS) sk[j] = clamp(ri(S, 0, 3) + (D.BACKS[back].sk[j] || 0), 0, 10);
  const traits = [];
  while (traits.length < (chance(S, .55) ? 2 : 1)) {
    const t = pick(S, Object.keys(D.TRAITS));
    if (!traits.includes(t) && !D.CLASH.some(p => p.includes(t) && traits.some(x => p.includes(x)))) traits.push(t);
  }
  const c = {
    id: S.next++, name: o.name || pick(S, D.NAMES.filter(n => !used.includes(n))), back, sk, xp: {}, traits, scars: [],
    look: o.look || { skin: ri(S, 0, 4), hair: ri(S, 0, 5), style: ri(S, 0, D.STYLES - 1) },
    food: 80, rest: 85, fun: 70, mood: 65, inj: [], thoughts: [], prio: {}, x: 1.5, y: 1.5, path: [], act: 'Idle', cap: !!o.cap, since: S.t,
  };
  setPrio(c); return c;
}
export function setPrio(c) {
  const best = Object.keys(D.JOBS).sort((a, b) => c.sk[b] - c.sk[a]);
  for (const j in D.JOBS) c.prio[j] = 1;
  c.prio[best[0]] = 2;
}
export const hp = c => clamp(100 - c.inj.reduce((s, i) => s + i.sev, 0), 0, 100);
export const has = (c, t) => c.traits.includes(t);
export const skill = (c, j) => clamp(c.sk[j] + c.scars.reduce((s, k) => s + (D.SCARS[k].sk?.[j] || 0), 0) + (c.mood > 82 ? 1 : 0), 0, 12);
const mul = (c, k) => c.traits.reduce((m, t) => m * (D.TRAITS[t][k] ?? 1), 1) * c.scars.reduce((m, t) => m * (D.SCARS[t][k] ?? 1), 1);
const workRate = (c, j) => (.55 + skill(c, j) * .1) * mul(c, 'work');
export const relKey = (a, b) => a.id < b.id ? a.id + '-' + b.id : b.id + '-' + a.id;
export const rel = (S, a, b) => S.rel[relKey(a, b)] || 0;
export const up = S => S.crew.filter(c => !c.down);
export function best(S, j) { return up(S).filter(c => !c.brk).sort((a, b) => skill(b, j) - skill(a, j))[0] || S.crew[0]; }

export function say(S, text, kind = '') { S.log.push({ t: S.t, text, kind }); if (S.log.length > 120) S.log.shift(); S.fx.push({ k: 'say', text, kind }); }
export function think(c, S, n, v, hours) {
  const old = c.thoughts.find(t => t.n === n);
  if (old) { old.v = v; old.end = S.t + hours; } else c.thoughts.push({ n, v, end: S.t + hours });
}
export function moodTarget(c) {
  let m = 56 + c.traits.reduce((s, t) => s + (D.TRAITS[t].mood || 0), 0) + c.thoughts.reduce((s, t) => s + t.v, 0);
  if (c.food < 15) m -= 16; if (c.rest < 15) m -= 12; if (c.fun < 20) m -= 10; else if (c.fun > 70) m += 5;
  if (hp(c) < 60) m -= 8;
  return clamp(m, 0, 100);
}
function learn(S, c, j, v) {
  c.xp[j] = (c.xp[j] || 0) + v; const need = 20 + c.sk[j] * 14;
  if (c.xp[j] >= need && c.sk[j] < 10) { c.xp[j] -= need; c.sk[j]++; say(S, `${c.name} got better at ${D.JOBS[j].n === 'Food' ? 'growing and cooking' : JOBWORD[j]} (${c.sk[j]}).`, 'good'); }
}
const JOBWORD = { fly: 'flying', guns: 'gunnery', fix: 'repairs', heal: 'medicine', craft: 'crafting', fight: 'fighting' };

export function injure(S, c, n, sev, o = {}) {
  if (S.crew.indexOf(c) < 0) return;
  const hard = o.slow ? 1 : D.LEVELS[S.level].hurt, arm = o.gun ? 1 - .15 * lvl(S, 'armory') : 1;
  sev *= mul(c, 'hurt') * hard * arm * (S.brace > 0 && !o.slow ? .5 : 1);
  if (!c.down && !o.slow) sev = Math.min(sev, Math.max(3, hp(c) - 6)); // a blow drops people; it is neglect that kills them
  const old = o.slow && c.inj.find(i => i.n === n);
  if (old) old.sev += sev; else c.inj.push({ n, sev, bleed: o.bleed ? Math.min(1, sev * .03) : 0, at: S.t, q: 0, inf: !!o.inf });
  if (!o.slow) { S.fx.push({ k: 'hurt', id: c.id, v: Math.round(sev) }); if (sev > 16 && chance(S, .1) && c.scars.length < 2) { const s = pick(S, Object.keys(D.SCARS).filter(k => !c.scars.includes(k))); c.scars.push(s); say(S, `${c.name} will carry this one: ${D.SCARS[s].n.toLowerCase()}.`, 'bad'); } }
  c.cause = n; checkDown(S, c);
}
function checkDown(S, c) {
  const h = hp(c);
  if (h <= 0) return die(S, c);
  if (!c.down && h <= 22) { c.down = true; c.path = []; c.task = null; c.order = null; c.brk = null; c.act = 'Down'; say(S, `${c.name} is down!`, 'bad'); S.fx.push({ k: 'sound', n: 'down' }); }
  else if (c.down && h > 34) { c.down = false; c.carried = 0; say(S, `${c.name} is back on their feet.`, 'good'); }
}
export function die(S, c) {
  S.crew = S.crew.filter(x => x !== c);
  S.lost.push({ name: c.name, back: c.back, look: c.look, cap: c.cap, cause: c.cause || 'Unknown', day: day(S), n: S.lost.length });
  say(S, `${c.name} has died. ${causeText(c.cause)}`, 'bad'); S.fx.push({ k: 'sound', n: 'death' });
  for (const o of S.crew) if (!has(o, 'cold')) { const r = rel(S, o, c); think(o, S, r > 60 ? `${c.name}, my dearest friend, died` : r > 25 ? `My friend ${c.name} died` : r < -30 ? `${c.name} is gone, and I'm not sorry` : `${c.name} died`, r > 60 ? -32 : r > 25 ? -20 : r < -30 ? 4 : -11, 72); }
  if (c.cap && S.crew.length) { const n = [...S.crew].sort((a, b) => a.since - b.since || b.mood - a.mood)[0]; n.cap = true; say(S, `${n.name} takes the captain's chair.`); }
  if (!S.crew.length) end(S, 'lost', 'The last of the crew is gone. The ship drifts on without them.');
}
const causeText = n => ({ Suffocation: 'There was no air.', Burns: 'The fire was too much.', Infection: 'The infection won.', Starvation: 'There was nothing left to eat.', Fever: 'The fever never broke.' }[n] || 'The wounds were too deep.');

/* ---------- ship ---------- */
export const at = (r, c) => r * D.COLS + c;
export const col = i => i % D.COLS, row = i => Math.floor(i / D.COLS);
export function near(i) { const o = []; if (col(i) > 0) o.push(i - 1); if (col(i) < D.COLS - 1) o.push(i + 1); if (i >= D.COLS) o.push(i - D.COLS); if (i < D.COLS * (D.ROWS - 1)) o.push(i + D.COLS); return o; }
export const cells = S => S.ship.cells.map((c, i) => c && { ...c, i, c }).filter(Boolean);
export const roomsOf = (S, m) => { const o = []; S.ship.cells.forEach((c, i) => { if (c && c.m === m) o.push(i); }); return o; };
export const isOn = c => c && c.m && c.pow && c.hp > 25;
export const lvl = (S, m) => S.ship.cells.reduce((s, c) => s + (c && c.m === m && isOn(c) ? c.lv : 0), 0);
export const room = (m = '', lv = 1) => ({ m, lv, hp: 100, on: true, pow: true, air: 100, fire: 0, breach: 0, seal: 0, cd: 0, grow: 0 });
export function power(S) {
  const have = Math.round(S.ship.cells.reduce((s, c) => s + (c && c.m === 'reactor' ? D.REACTOR[c.lv] * (c.hp > 50 ? 1 : c.hp > 25 ? .6 : 0) : 0), 0));
  let used = 0, want = 0;
  for (const c of S.ship.cells.filter(c => c && c.m).sort((a, b) => D.MODS[a.m].pr - D.MODS[b.m].pr)) {
    const w = D.MODS[c.m].w; if (c.on) want += w;
    if (c.on && used + w <= have) { used += w; c.pow = true; } else c.pow = !w && c.on;
  }
  return { have, used, want };
}
export const beds = S => S.ship.cells.reduce((s, c) => s + (c && c.m === 'quarters' ? D.BEDS[c.lv] : 0), 0);
export const buildCost = (S, m) => D.MODS[m].cost;
export const upCost = c => Math.round(D.MODS[c.m].cost * (.7 + c.lv * .5));
export const hullCost = S => 25 + 10 * Math.max(0, cells(S).length - 9);
export function canBuild(S, m) { return !(D.MODS[m].one && roomsOf(S, m).length); }
export function build(S, i, m) {
  const c = S.ship.cells[i], cost = buildCost(S, m); if (!c || c.m || S.res.scrap < cost || !canBuild(S, m) || S.mode === 'battle') return false;
  S.res.scrap -= cost; Object.assign(c, room(m), { air: c.air, fire: c.fire, breach: c.breach }); power(S); say(S, `${D.MODS[m].n} built.`, 'good'); return true;
}
export function upgrade(S, i) {
  const c = S.ship.cells[i]; if (!c?.m || c.lv >= 3 || S.res.scrap < upCost(c) || S.mode === 'battle') return false;
  S.res.scrap -= upCost(c); c.lv++; if (c.m === 'bridge' || c.m === 'reactor') { S.ship.max += 5; S.ship.hull += 5; } power(S); say(S, `${D.MODS[c.m].n} upgraded to level ${c.lv}.`, 'good'); return true;
}
export function scrapRoom(S, i) {
  const c = S.ship.cells[i]; if (!c?.m || S.mode === 'battle' || (D.ESSENTIAL.includes(c.m) && roomsOf(S, c.m).length < 2)) return false;
  S.res.scrap += Math.round(D.MODS[c.m].cost * .5); c.m = ''; c.lv = 1; c.hp = 100; power(S); return true;
}
export function moveRoom(S, i, j) {
  const a = S.ship.cells[i], b = S.ship.cells[j]; if (!a || !b || i === j || S.mode === 'battle') return false;
  for (const k of ['m', 'lv', 'hp', 'on', 'grow', 'cd']) [a[k], b[k]] = [b[k], a[k]]; power(S); return true;
}
export const canExtend = (S, i) => !S.ship.cells[i] && near(i).some(n => S.ship.cells[n]);
export function extend(S, i) {
  if (!canExtend(S, i) || S.res.scrap < hullCost(S) || S.mode === 'battle') return false;
  S.res.scrap -= hullCost(S); S.ship.cells[i] = room(); S.ship.max += 6; S.ship.hull += 6; say(S, 'The ship has a new compartment.', 'good'); return true;
}
export function patch(S) { if (S.mode === 'battle' || S.res.scrap < 8 || S.ship.hull >= S.ship.max) return false; S.res.scrap -= 8; S.ship.hull = Math.min(S.ship.max, S.ship.hull + 10); return true; }
export function manned(S, i) { const c = S.crew.find(c => c.station === i && !c.down && cellOf(c) === i && !c.path.length); return c || null; }
export function evasion(S) {
  let e = 4; for (const i of roomsOf(S, 'bridge')) { const c = S.ship.cells[i]; if (isOn(c)) { const p = manned(S, i); e += c.lv * 3 + (p ? 6 + skill(p, 'fly') * 1.6 : 0); } } return clamp(e, 0, 42);
}
export const maxShield = S => { const i = roomsOf(S, 'shield')[0]; return i != null && isOn(S.ship.cells[i]) ? S.ship.cells[i].lv : 0; };

/* ---------- new game ---------- */
export function blank(seed = Date.now() | 0) {
  return { v: 1, seed, next: 1, t: 8, crew: [], lost: [], rel: {}, foes: [], log: [], fx: [], res: {}, stats: { wins: 0, jumps: 0, scrap: 0 }, mode: 'orbit', enemy: null, event: null, brace: 0, cds: {}, sector: 0, step: 0, meals: 0 };
}
export function newGame({ seed, hull = 'wren', paint = 0, name = 'Second Wind', level = 'steady', captain, crew } = {}) {
  const S = blank(seed); const H = D.HULLS[hull];
  S.level = level; S.res = { ...H.res };
  S.ship = { name, paint, type: hull, hull: H.hull, max: H.hull, shield: 1, scd: 0, cells: H.cells.map(m => m === null ? null : room(m)) };
  if (captain) { captain.cap = true; S.next = Math.max(captain.id, ...crew.map(c => c.id)) + 1; S.crew = [captain, ...crew]; }
  else { S.crew.push(makeCrew(S, { cap: true, back: 'pilot' })); S.crew.push(makeCrew(S, { back: 'engineer' })); S.crew.push(makeCrew(S, { back: 'gunner' })); }
  const spots = cells(S); S.crew.forEach((c, n) => { const r = spots[n % spots.length]; c.x = col(r.i) + .5; c.y = row(r.i) + .5; c.since = S.t; });
  power(S); S.ship.shield = maxShield(S); S.nextInc = S.t + 16 * D.LEVELS[level].gap;
  makeMap(S); say(S, `The ${name} leaves home. Haven is three gates away.`); return S;
}
export const day = S => Math.floor(S.t / 24) + 1;
export const hour = S => S.t % 24;

/* ---------- map ---------- */
export function makeMap(S) {
  const nodes = [{ id: 0, l: 0, x: .5, type: 'start', done: 1, to: [] }], L = 6;
  let prev = [0];
  for (let l = 1; l < L; l++) {
    const n = l === L - 1 ? 2 : ri(S, 2, 3), cur = [];
    for (let k = 0; k < n; k++) { cur.push(nodes.length); nodes.push({ id: nodes.length, l, x: (k + .5) / n + (rnd(S) - .5) * .12, type: '', to: [] }); }
    for (const p of prev) { const s = [...cur].sort((a, b) => Math.abs(nodes[a].x - nodes[p].x) - Math.abs(nodes[b].x - nodes[p].x)); nodes[p].to = s.slice(0, prev.length === 1 ? n : 2); }
    for (const c of cur) if (!prev.some(p => nodes[p].to.includes(c))) nodes[prev.sort((a, b) => Math.abs(nodes[a].x - nodes[c].x) - Math.abs(nodes[b].x - nodes[c].x))[0]].to.push(c);
    prev = cur;
  }
  const bag = []; const mid = nodes.filter(n => n.type === '');
  const base = ['raid', 'signal', 'planet', 'wreck', 'signal', 'raid', 'planet', 'signal', 'raid', 'wreck', 'signal', 'raid', 'planet', 'signal', 'raid'];
  for (let i = 0; i < mid.length; i++) bag.push(base[i % base.length]);
  for (const n of mid) n.type = bag.splice(Math.floor(rnd(S) * bag.length), 1)[0];
  pick(S, mid.filter(n => n.l === 3)).type = 'station'; pick(S, mid.filter(n => n.l === 5)).type = 'station';
  const g = nodes.length; nodes.push({ id: g, l: L, x: .5, type: 'gate', to: [] }); for (const p of prev) nodes[p].to = [g];
  S.map = { nodes, at: 0 };
}
export const here = S => S.map.nodes[S.map.at];
export function jump(S, id) {
  if (S.mode !== 'orbit' || S.event || !here(S).to.includes(id) || S.res.fuel < 1) return false;
  S.res.fuel--; S.mode = 'travel'; S.map.to = id; S.travel = { left: 26, total: 26 }; S.shop = null; S.stats.jumps++;
  S.fx.push({ k: 'sound', n: 'jump' }); return true;
}
export function drift(S) { if (S.mode !== 'orbit' || S.res.fuel > 0) return false; S.mode = 'travel'; S.map.to = null; S.travel = { left: 30, total: 30 }; say(S, 'Out of fuel. The crew sweeps the area for anything that burns.'); return true; }
function arrive(S) {
  S.mode = 'orbit'; S.travel = null;
  if (S.map.to == null) { S.res.fuel += 1; say(S, 'You scraped together one fuel.', 'good'); if (chance(S, .4)) startBattle(S); return; }
  S.map.at = S.map.to; S.map.to = null; S.step++; const n = here(S); if (n.done) return; n.done = 1;
  if (n.type === 'raid') startBattle(S);
  else if (n.type === 'gate') startBattle(S, 'boss' + Math.min(3, S.sector + 1));
  else if (n.type === 'station') { S.shop = makeShop(S); S.fx.push({ k: 'shop' }); say(S, 'Docked at a station.'); }
  else S.event = makeEvent(S, n.type);
}
export function nextSector(S) {
  S.sector++; makeMap(S); S.res.fuel += 3; for (const c of S.crew) think(c, S, 'We made it through the gate', 12, 60);
  say(S, `You enter ${D.SECTOR_NAMES[Math.min(3, S.sector)]}.`, 'good');
}
export function makeShop(S) {
  const crew = S.crew.length < D.MAX_CREW ? [makeCrew(S), makeCrew(S)] : []; if (crew[1] && crew[1].name === crew[0].name) crew.pop();
  return { food: 14, fuel: 6, meds: 5, crew, price: { food: 3, fuel: 7, meds: 9, hire: 40, bionic: 45, hull: 5 } };
}
export function buy(S, k, arg) {
  const sh = S.shop; if (!sh) return false; const p = sh.price[k]; if (S.res.scrap < p) return false;
  if (k === 'hull') { if (S.ship.hull >= S.ship.max) return false; S.ship.hull = Math.min(S.ship.max, S.ship.hull + 10); }
  else if (k === 'hire') { if (S.crew.length >= D.MAX_CREW) return false; const c = sh.crew[arg]; if (!c) return false; sh.crew.splice(arg, 1); join(S, c); }
  else if (k === 'bionic') { const c = S.crew.find(c => c.id === arg); if (!c?.scars.length) return false; const s = c.scars.shift(); think(c, S, 'Good as new', 10, 72); say(S, `The station surgeon fixed ${c.name}: ${D.SCARS[s].n.toLowerCase()} no more.`, 'good'); }
  else { if (!sh[k]) return false; sh[k]--; S.res[k]++; }
  S.res.scrap -= p; return true;
}
export function join(S, c) {
  c.since = S.t; const r = pick(S, cells(S)); c.x = col(r.i) + .5; c.y = row(r.i) + .5; c.path = []; S.crew.push(c);
  say(S, `${c.name} joined the crew.`, 'good'); for (const o of S.crew) if (o !== c) think(o, S, 'A new face aboard', 4, 30);
}
export function gain(S, o) { for (const k in o) { S.res[k] = Math.max(0, S.res[k] + o[k]); if (k === 'scrap' && o[k] > 0) S.stats.scrap += o[k]; } }

/* ---------- battle ---------- */
export function threat(S) { return S.step + S.sector * 1.5; }
export function startBattle(S, type) {
  const d = threat(S), L = D.LEVELS[S.level].foe;
  if (!type) { const ok = Object.keys(D.FOES).filter(k => !D.FOES[k].boss && D.FOES[k].min <= d && D.FOES[k].min > d - 9); type = pick(S, ok.length ? ok : ['corsair', 'burner']); }
  const F = D.FOES[type], extra = F.boss ? Math.max(0, S.sector - 2) * 60 : Math.max(0, d - F.min) * 2.2, h = Math.round((F.hull + extra) * (.4 + .6 * L));
  S.enemy = { type, name: F.n, hull: h, max: h, shMax: F.sh, shield: F.sh, scd: 0, pow: (1 + d * .02) * L, board: F.board, bcd: F.board ? 14 : 1e9, t: 0,
    cells: F.cells.map(m => m ? { m, hp: 100, fire: 0, cd: 4 + rnd(S) * 5 } : null), offered: false };
  S.mode = 'battle'; S.shots = []; S.cds = { volley: 0, brace: 0, vent: 0 }; S.brace = 0; S.flee = 0; S.ship.shield = maxShield(S);
  const e = S.enemy.cells; S.target = Math.max(0, e.findIndex(c => c && D.GUNS[c.m]));
  for (const c of S.ship.cells) if (c && D.MODS[c.m]?.gun) c.cd = D.GUNS[c.m].cd * .5;
  for (const c of S.crew) { c.think = 0; if (c.task?.k === 'sleep' || c.task?.k === 'fun' || c.task?.k === 'eat') c.task = null; }
  say(S, F.boss ? `${F.n} blocks the gate!` : `${F.n} attacks!`, 'bad'); S.fx.push({ k: 'battle' });
}
export function order(S, k, arg) {
  if (S.mode !== 'battle' && k !== 'vent') return false; if ((S.cds[k] || 0) > 0) return false;
  if (k === 'volley') { let n = 0; for (const i of gunRooms(S)) { fireGun(S, i); n++; } if (!n) return false; say(S, 'All guns, fire!'); }
  if (k === 'brace') { S.brace = 8; say(S, 'Brace for impact!'); }
  if (k === 'vent') { const c = S.ship.cells[arg]; if (!c) return false; c.seal = 7; for (const m of S.crew) if (cellOf(m) === arg && !m.down) { m.task = null; m.think = 0; } say(S, `Venting the ${c.m ? D.MODS[c.m].n.toLowerCase() : 'empty compartment'}.`); S.fx.push({ k: 'sound', n: 'vent' }); }
  S.cds[k] = D.ORDERS[k].cd; return true;
}
export const canFlee = S => S.mode === 'battle' && !S.flee && S.res.fuel > 0;
export function flee(S) { if (!canFlee(S)) return false; S.flee = 14; say(S, 'Charging the jump drive. Hold on.'); return true; }
export const gunRooms = S => S.ship.cells.map((c, i) => c && D.MODS[c.m]?.gun && isOn(c) ? i : -1).filter(i => i >= 0);
export const gunCd = (S, i) => { const c = S.ship.cells[i], m = manned(S, i); return D.GUNS[c.m].cd * (1 - .08 * (c.lv - 1)) / (m ? 1 + skill(m, 'guns') * .05 : .5); };
function fireGun(S, i) {
  const c = S.ship.cells[i], G = D.GUNS[c.m], E = S.enemy; if (!E) return;
  if (!E.cells[S.target]) S.target = E.cells.findIndex(Boolean);
  const m = manned(S, i); if (m) learn(S, m, 'guns', 1.6);
  for (let n = 0; n < G.shots; n++) S.shots.push({ me: 1, g: c.m, from: i, to: S.target, p: -.28 * n, mul: 1 + .3 * (c.lv - 1), aim: m ? skill(m, 'guns') : 0 });
  S.fx.push({ k: 'sound', n: c.m });
}
function foeFire(S, i) {
  const E = S.enemy, c = E.cells[i], G = D.GUNS[c.m], full = cells(S).filter(r => r.m), to = pick(S, full).i;
  for (let n = 0; n < G.shots; n++) S.shots.push({ me: 0, g: c.m, from: i, to: chance(S, .7) ? to : pick(S, full).i, p: -.28 * n, mul: E.pow });
  S.fx.push({ k: 'sound', n: c.m });
}
function land(S, s) {
  const G = D.GUNS[s.g], E = S.enemy; if (!E) return;
  if (s.me) {
    const eng = E.cells.find(c => c?.m === 'engine'), dodge = (eng && eng.hp > 25 ? D.FOES[E.type].dodge : 0) + G.dodge - s.aim * .8;
    if (rnd(S) * 100 < dodge) return S.fx.push({ k: 'miss', me: 1, to: s.to });
    const layers = E.shield; if (layers > 0) { E.shield = Math.max(0, layers - (G.strip || 1)); if (layers > (G.pierce || 0)) return S.fx.push({ k: 'block', me: 1, to: s.to }); if (G.pierce > 1) E.shield = layers; }
    const c = E.cells[s.to]; c.hp = Math.max(0, c.hp - G.room * s.mul); if (chance(S, G.fire)) c.fire = 12;
    E.hull -= G.hull * s.mul * (c.m === 'core' ? 1.25 : 1); S.fx.push({ k: 'hit', me: 1, to: s.to, v: Math.round(G.hull * s.mul), g: s.g });
    if (E.hull <= 0) win(S);
  } else {
    if (rnd(S) * 100 < evasion(S) + G.dodge) return S.fx.push({ k: 'miss', me: 0, to: s.to });
    const layers = S.ship.shield; if (layers > 0) { S.ship.shield = Math.max(0, layers - (G.strip || 1)); if (layers > (G.pierce || 0)) return S.fx.push({ k: 'block', me: 0, to: s.to }); if (G.pierce > 1) S.ship.shield = layers; }
    const c = S.ship.cells[s.to], b = S.brace > 0 ? .5 : 1; c.hp = Math.max(0, c.hp - G.room * s.mul * b * .9); damageHull(S, G.hull * s.mul * b * .6, 'Torn apart in battle.');
    if (chance(S, G.fire * b)) c.fire = Math.max(c.fire, 22); if (chance(S, G.breach * b)) c.breach = 100;
    S.fx.push({ k: 'hit', me: 0, to: s.to, v: Math.round(G.hull * s.mul * b * .6), g: s.g });
    for (const m of [...S.crew]) if (cellOf(m) === s.to && chance(S, .8)) injure(S, m, s.g === 'missile' ? 'Burns' : s.g === 'ion' ? 'Shock' : 'Shrapnel', G.hurt * 1.7 * s.mul * (.6 + rnd(S) * .8), { bleed: s.g === 'laser' || s.g === 'rail' });
  }
}
export function damageHull(S, v, why) { S.ship.hull -= v; if (S.ship.hull <= 0) { S.ship.hull = 0; end(S, 'lost', `The ${S.ship.name} broke apart. ${why || ''}`); } }
export function end(S, how, text) { if (S.over) return; S.over = { how, text, day: day(S) }; S.event = null; S.fx.push({ k: 'over' }); }
function boardShip(S) {
  const E = S.enemy, n = Math.max(1, Math.round(E.board * (.6 + rnd(S) * .5))), edge = cells(S).filter(c => near(c.i).length < 4 || near(c.i).some(k => !S.ship.cells[k])), to = pick(S, edge).i;
  for (let k = 0; k < n; k++) S.foes.push({ id: S.next++, hp: 34 + threat(S) * 1.6, max: 34 + threat(S) * 1.6, pow: 6 * E.pow, x: col(to) + .3 + k * .2, y: row(to) + .5, path: [], cd: 1 + rnd(S), look: { skin: ri(S, 0, 4), hair: ri(S, 0, 5), style: ri(S, 0, 5) } });
  say(S, n > 1 ? `${n} boarders are in the ${roomName(S, to)}!` : `A boarder is in the ${roomName(S, to)}!`, 'bad'); S.fx.push({ k: 'pod', to }); S.ship.cells[to].hp = Math.max(20, S.ship.cells[to].hp - 15);
}
export const roomName = (S, i) => S.ship.cells[i]?.m ? D.MODS[S.ship.cells[i].m].n.toLowerCase() : 'empty compartment';
function leaveBattle(S) { S.enemy = null; S.shots = []; S.mode = 'orbit'; S.flee = 0; S.brace = 0; S.ship.shield = maxShield(S); S.nextInc = Math.max(S.nextInc, S.t + 10); }
export function spoils(S, part = 1) {
  const F = D.FOES[S.enemy.type], d = threat(S), g = { scrap: Math.round((17 + d * 3 + (F.boss ? 45 : 0)) * part * (.85 + rnd(S) * .3)) };
  if (F.boss || chance(S, .6)) g.fuel = F.boss ? 3 : ri(S, 1, 2); if (chance(S, .5)) g.food = ri(S, 2, 5); if (chance(S, .3)) g.meds = ri(S, 1, 2); return g;
}
function win(S) {
  const boss = D.FOES[S.enemy.type].boss, g = spoils(S), name = S.enemy.name; gain(S, g); S.stats.wins++; S.fx.push({ k: 'boom' });
  for (const c of S.crew) think(c, S, 'We won the fight', boss ? 14 : 8, 30);
  leaveBattle(S); say(S, `${name} destroyed.`, 'good');
  S.event = { id: 'won', d: { name, g, boss } };
}
export function truce(S) { const g = spoils(S, .75), name = S.enemy.name; gain(S, g); S.stats.wins++; leaveBattle(S); for (const c of S.crew) think(c, S, 'We showed mercy', 5, 30); return { g, name }; }

function battle(S, dt) {
  const E = S.enemy; E.t += dt; S.brace = Math.max(0, S.brace - dt);
  for (const s of S.shots) { s.p += dt * (s.g === 'missile' ? .75 : 1.5); } const done = S.shots.filter(s => s.p >= 1); S.shots = S.shots.filter(s => s.p < 1);
  for (const s of done) { if (S.over || S.mode !== 'battle') return; land(S, s); }
  if (S.mode !== 'battle' || S.over) return;
  const ms = maxShield(S); if (S.ship.shield < ms) { S.ship.scd += dt; if (S.ship.scd > 6.5) { S.ship.scd = 0; S.ship.shield++; } } else { S.ship.shield = ms; S.ship.scd = 0; }
  const es = E.cells.find(c => c?.m === 'shield'), em = es ? (es.hp > 25 ? E.shMax : 0) : E.shMax; if (E.shield < em) { E.scd += dt; if (E.scd > 7) { E.scd = 0; E.shield++; } } else E.shield = em;
  for (const i of S.ship.cells.keys()) { const c = S.ship.cells[i]; if (!c || !D.MODS[c.m]?.gun || !isOn(c)) continue; c.cd -= dt * D.GUNS[c.m].cd / gunCd(S, i); if (c.cd <= 0) { c.cd = D.GUNS[c.m].cd; fireGun(S, i); } }
  E.cells.forEach((c, i) => { if (!c) return;
    if (c.fire > 0) { c.fire -= dt; c.hp = Math.max(0, c.hp - 2.2 * dt); E.hull -= .35 * dt; } else if (c.hp < 100) c.hp = Math.min(100, c.hp + 1.5 * dt);
    if (D.GUNS[c.m] && c.hp > 25) { c.cd -= dt; if (c.cd <= 0) { c.cd = D.GUNS[c.m].cd * 1.12 * (.9 + rnd(S) * .25); foeFire(S, i); } } });
  if (E.hull <= 0) return win(S);
  if (E.cells.some(c => c?.m === 'pods' && c.hp > 25)) { E.bcd -= dt; if (E.bcd <= 0) { E.bcd = 48; if (S.foes.length < 4) boardShip(S); } }
  if (S.flee) { const b = roomsOf(S, 'bridge').some(i => isOn(S.ship.cells[i]) && manned(S, i)); S.flee -= dt * (b ? 1 : .45); if (S.flee <= 0) { S.res.fuel--; const boss = D.FOES[E.type].boss; leaveBattle(S); say(S, 'You slipped away.', 'good'); if (boss) S.map.nodes[S.map.at].locked = 1; return; } }
  if (!E.offered && !D.FOES[E.type].boss && E.hull < E.max * .28) { E.offered = true; if (chance(S, .4)) S.event = { id: 'surrender', d: { name: E.name } }; }
}

/* ---------- walking ---------- */
export const cellOf = c => at(clamp(Math.floor(c.y), 0, D.ROWS - 1), clamp(Math.floor(c.x), 0, D.COLS - 1));
export function route(S, a, b) {
  if (a === b) return [a]; const prev = { [a]: -1 }, q = [a];
  while (q.length) { const i = q.shift(); for (const n of near(i)) if (S.ship.cells[n] && !(n in prev)) { prev[n] = i; if (n === b) { const p = [n]; let k = i; while (k !== -1) { p.unshift(k); k = prev[k]; } return p; } q.push(n); } } return null;
}
const SPOTS = [[.3, .36], [.7, .36], [.3, .72], [.7, .72], [.5, .55], [.5, .8], [.2, .55], [.8, .55]];
function send(S, c, to) {
  const r = route(S, cellOf(c), to); if (!r) return false;
  const taken = S.crew.concat(S.foes).filter(o => o !== c && (o.dest ?? cellOf(o)) === to).map(o => o.spot); let s = 0; while (taken.includes(s) && s < 7) s++;
  c.spot = s; c.dest = to; c.path = [];
  for (let k = 0; k < r.length - 1; k++) c.path.push([(col(r[k]) + col(r[k + 1]) + 1) / 2, (row(r[k]) + row(r[k + 1]) + 1) / 2]);
  c.path.push([col(to) + SPOTS[s][0], row(to) + SPOTS[s][1]]); return true;
}
function walk(c, v) { while (v > 0 && c.path.length) { const [x, y] = c.path[0], dx = x - c.x, dy = y - c.y, d = Math.hypot(dx, dy); if (d <= v) { c.x = x; c.y = y; c.path.shift(); v -= d; } else { c.x += dx / d * v; c.y += dy / d * v; c.face = dx < 0 ? -1 : 1; v = 0; } } }
const dist = (S, c, to) => (route(S, cellOf(c), to) || { length: 99 }).length - 1;

/* ---------- what the crew chooses to do ---------- */
const EMPTY = c => c.air < 22;
function patientBed(S, c) {
  const m = roomsOf(S, 'med').filter(i => S.ship.cells[i].hp > 25 && !EMPTY(S.ship.cells[i]) && S.crew.filter(o => o !== c && o.dest === i && (o.task?.k === 'heal' || o.down)).length < S.ship.cells[i].lv + 1);
  return m[0] ?? roomsOf(S, 'quarters')[0] ?? cellOf(c);
}
const untended = c => c.inj.filter(i => !i.q && i.sev > .5 && !SELF.includes(i.n));
const SELF = ['Suffocation', 'Starvation'];
function jobs(S) {
  const o = [], bat = S.mode === 'battle', hot = bat || S.foes.length;
  S.ship.cells.forEach((c, i) => { if (!c) return;
    const gas = c.seal > 0;
    if (c.fire > 0 && !gas) { o.push({ j: 'fix', k: 'douse', to: i, u: 85, id: 'f' + i }); if (c.fire > 40) o.push({ j: 'fix', k: 'douse', to: i, u: 60, id: 'f2' + i }); }
    if (c.breach > 0 && !gas) o.push({ j: 'fix', k: 'seal', to: i, u: 74, id: 'b' + i });
    if (!c.m) return; const M = D.MODS[c.m];
    if (c.hp < 100 && !gas) o.push({ j: 'fix', k: 'repair', to: i, u: (c.hp < 30 ? 48 : 22) + (M.pr < 6 ? 12 : 0) + (100 - c.hp) * .1, id: 'r' + i });
    if (!isOn(c) || c.fire > 0 || gas) return;
    if (c.m === 'bridge' && (bat || S.mode === 'travel')) o.push({ j: 'fly', k: 'fly', to: i, u: bat ? 52 : 12, id: 'h' + i });
    if (M.gun && bat) o.push({ j: 'guns', k: 'man', to: i, u: 50, id: 'g' + i });
    if (hot) return;
    if (c.m === 'garden') o.push({ j: 'grow', k: 'tend', to: i, u: S.res.food < S.crew.length * 3 ? 26 : 9, id: 't' + i });
    if (c.m === 'galley' && S.meals < S.crew.length && S.res.food >= 1) o.push({ j: 'grow', k: 'cook', to: i, u: 18, id: 'c' + i });
    if (c.m === 'shop') o.push({ j: 'craft', k: 'craft', to: i, u: 5, id: 'w' + i });
  });
  for (const c of S.crew) {
    if (c.down && !c.bed && !c.carried) o.push({ j: 'heal', k: 'rescue', to: cellOf(c), who: c.id, u: 78, id: 'x' + c.id });
    else if (untended(c).length && (c.down || c.task?.k === 'heal' && !c.path.length)) o.push({ j: 'heal', k: 'treat', to: cellOf(c), who: c.id, u: 64 + (hp(c) < 40 ? 14 : 0), id: 'p' + c.id });
  }
  return o;
}
function decide(S, c) {
  const i = cellOf(c), R = S.ship.cells[i], h = hp(c), bat = S.mode === 'battle', set = (k, to, act, x = {}) => { if (c.task && c.task.k === k && c.task.to === to && c.task.who === x.who) { c.act = act; return; } c.task = { k, to, ...x }; c.act = act; c.station = null; if (cellOf(c) !== to || c.dest !== to) send(S, c, to); };
  if (c.task?.k === 'rescue' && c.task.has) return;
  if (EMPTY(R) || R.seal > 0) { // get out of a room with no air, unless ordered in or fixing the leak
    if (!(c.task?.k === 'seal' && h > 45 && !R.seal)) { const s = cells(S).filter(r => !EMPTY(r) && !r.seal).sort((a, b) => dist(S, c, a.i) - dist(S, c, b.i))[0]; if (s) return set('flee', s.i, 'Needs air!'); }
  }
  if (c.brk) { const b = c.brk.k; const q = roomsOf(S, b === 'binge' ? 'galley' : 'quarters')[0] ?? i; return set('brk', b === 'rage' ? c.brk.to : q, { sulk: 'On strike', binge: 'Bingeing', rage: 'Raging' }[b]); }
  const foe = S.foes.length && [...S.foes].sort((a, b) => dist(S, c, cellOf(a)) - dist(S, c, cellOf(b)))[0], limit = has(c, 'brave') ? 25 : 42;
  const fi = foe ? cellOf(foe) : -1, same = fi === i;
  if (foe && (same || c.order == null)) {
    if (h < limit && same) { const s = cells(S).filter(r => !S.foes.some(f => cellOf(f) === r.i) && !EMPTY(r)).sort((a, b) => dist(S, c, a.i) - dist(S, c, b.i))[0]; if (s) return set('flee', s.i, 'Falling back'); }
    if (same) return set('fight', fi, 'Fighting');
    if (c.order == null) {
    const guards = up(S).filter(o => o !== c && o.task?.k === 'fight').length;
    if (c.prio.fight && h >= limit + 8 && (c.prio.fight > 1 || guards < S.foes.length + 1)) return set('fight', fi, 'On guard'); }
  }
  if (c.order != null) {
    if (!S.ship.cells[c.order]) c.order = null;
    else if (!bat && (c.food < 8 || c.rest < 4)) c.order = null;
    else { const js = jobs(S).filter(j => j.to === c.order && !(j.who === c.id)).sort((a, b) => b.u - a.u)[0]; return js ? set(js.k, c.order, ACT[js.k], { who: js.who, j: js.j }) : set('stand', c.order, 'Standing by'); }
  }
  const hurt = untended(c).reduce((s, x) => s + x.sev, 0);
  if (h < (bat ? 38 : 62) || (!bat && !S.foes.length && hurt > 6)) return set('heal', c.task?.k === 'heal' ? c.task.to : patientBed(S, c), 'Recovering');
  const js = jobs(S).filter(j => c.prio[j.j] > 0 && j.who !== c.id && !S.crew.some(o => o !== c && o.task?.id === j.id));
  const val = j => j.u + (c.prio[j.j] === 2 ? 14 : 0) + skill(c, j.j) * 1.8 - dist(S, c, j.to) * 2 + (c.task?.id === j.id ? 7 : 0);
  js.sort((a, b) => val(b) - val(a)); const top = js[0], urgent = top && top.u >= 45;
  if (!urgent && !bat) {
    const T = c.task?.k, night = hour(S) > 21.5 || hour(S) < 6;
    if (c.food < 30 || (T === 'eat' && c.food < 60)) { if (S.res.food >= 1 || S.meals >= 1) return set('eat', roomsOf(S, 'galley')[0] ?? i, 'Eating'); }
    if (c.rest < 22 || (night && c.rest < 72) || (T === 'sleep' && c.rest < 97)) return set('sleep', roomsOf(S, 'quarters')[0] ?? i, 'Sleeping');
    if (c.fun < 25 || (T === 'fun' && c.fun < 85)) { const l = roomsOf(S, 'lounge').find(k => isOn(S.ship.cells[k])); return set('fun', l ?? roomsOf(S, 'galley')[0] ?? i, 'Unwinding'); }
  }
  if (top) return set(top.k, top.to, ACT[top.k], { who: top.who, j: top.j, id: top.id });
  if (c.task?.k === 'idle' && S.t < c.task.end) return;
  const l = roomsOf(S, 'lounge').find(k => isOn(S.ship.cells[k])), to = l != null && chance(S, .6) ? l : pick(S, cells(S).filter(r => !EMPTY(r) && !r.fire))?.i ?? i;
  c.task = null; set('idle', bat ? i : to, bat ? 'Standing by' : 'On a break', { end: S.t + 1.5 + rnd(S) * 2 });
}
const ACT = { douse: 'Firefighting', seal: 'Sealing hull', repair: 'Repairing', fly: 'Piloting', man: 'On the guns', tend: 'Gardening', cook: 'Cooking', craft: 'Crafting', rescue: 'On a rescue', treat: 'Doctoring' };

/* ---------- doing it ---------- */
function act(S, c, dt, dh) {
  const T = c.task; if (!T || c.path.length) return; const i = cellOf(c), R = S.ship.cells[i], r = j => workRate(c, j), stop = () => { c.task = null; c.think = 0; };
  switch (T.k) {
    case 'douse': R.fire = Math.max(0, R.fire - (7 + 9 * r('fix')) * dt); learn(S, c, 'fix', dt * .5); if (chance(S, .05 * dt)) injure(S, c, 'Burns', 5); if (!R.fire) stop(); break;
    case 'seal': R.breach = Math.max(0, R.breach - (9 + 13 * r('fix')) * dt); learn(S, c, 'fix', dt * .5); if (!R.breach) { say(S, `${c.name} sealed the breach.`, 'good'); stop(); } break;
    case 'repair': R.hp = Math.min(100, R.hp + (2 + 5.5 * r('fix')) * dt); learn(S, c, 'fix', dt * .35); if (R.hp >= 100) stop(); break;
    case 'fly': c.station = i; learn(S, c, 'fly', dt * .22); break;
    case 'man': c.station = i; if (S.mode !== 'battle') stop(); break;
    case 'tend': R.grow += dh * .19 * r('grow') * (.7 + .5 * R.lv); learn(S, c, 'grow', dh * 1.3); if (R.grow >= 1) { R.grow--; S.res.food++; S.fx.push({ k: 'float', id: c.id, text: '+1 food' }); } break;
    case 'cook': c.prog = (c.prog || 0) + dh * 3 * r('grow'); learn(S, c, 'grow', dh * 1.3); if (c.prog >= 1) { c.prog = 0; if (S.res.food >= 1) { S.res.food--; S.meals += 1; S.cook = skill(c, 'grow') + R.lv * 2; } if (S.meals >= S.crew.length + 1) stop(); } break;
    case 'craft': R.grow += dh * .26 * r('craft') * (.7 + .4 * R.lv); learn(S, c, 'craft', dh * 1.3); if (R.grow >= (S.res.meds < 2 ? 3 : 1)) { const med = S.res.meds < 2; R.grow = 0; gain(S, med ? { meds: 1 } : { scrap: 1 }); S.fx.push({ k: 'float', id: c.id, text: med ? '+1 medicine' : '+1 scrap' }); } break;
    case 'eat': c.prog = (c.prog || 0) + dh; if (c.prog > .6) { c.prog = 0;
      if (S.meals >= 1) { S.meals--; c.food = Math.min(100, c.food + 65); const g = (S.cook || 0) >= 9; think(c, S, 'Ate a hot meal', g ? 9 : 5, 14); c.thoughts = c.thoughts.filter(t => t.n !== 'Ate cold rations'); }
      else if (S.res.food >= 1) { S.res.food--; c.food = Math.min(100, c.food + 50); think(c, S, 'Ate cold rations', -5, 12); }
      stop(); } break;
    case 'sleep': c.rest = Math.min(100, c.rest + dh * 11); if (!c.slept) { c.slept = 1; const q = R.m === 'quarters', b = q && S.crew.filter(o => o !== c && o.dest === i && o.task?.k === 'sleep').length < D.BEDS[R.lv]; think(c, S, b ? 'Slept in a real bed' : 'Slept on the floor', b ? 3 : -9, 18); } if (c.rest >= 97) { c.slept = 0; stop(); } break;
    case 'fun': c.fun = Math.min(100, c.fun + dh * (R.m === 'lounge' && isOn(R) ? 18 + R.lv * 8 : 10)); if (c.fun >= 90) { if (R.m === 'lounge') think(c, S, 'Good times in the lounge', 3 + R.lv * 2, 20); stop(); } break;
    case 'idle': c.fun = Math.min(100, c.fun + dh * (R.m === 'lounge' ? 10 : 3)); break;
    case 'heal': c.rest = Math.min(100, c.rest + dh * 6); if (!S.enemy && c.food < 35 && (S.meals >= 1 || S.res.food >= 1)) { S.meals >= 1 ? S.meals-- : S.res.food--; c.food += 50; } break;
    case 'rescue': { const p = S.crew.find(o => o.id === T.who); if (!p || !p.down || p.bed) return stop();
      if (!T.has) { if (cellOf(p) !== i) return stop(); T.has = 1; p.carried = c.id; T.to = patientBed(S, p); send(S, c, T.to); c.act = `Carrying ${p.name}`; }
      else { p.carried = 0; p.bed = 1; p.x = c.x; p.y = c.y; p.dest = i; p.spot = c.spot; stop(); } break; }
    case 'treat': { const p = S.crew.find(o => o.id === T.who), w = p && untended(p).sort((a, b) => b.sev - a.sev)[0]; if (!w || cellOf(p) !== i) return stop();
      c.prog = (c.prog || 0) + dt * r('heal') * .32; if (c.prog >= 1) { c.prog = 0; const med = w.sev > 7 && S.res.meds >= 1; if (med) S.res.meds--; w.q = clamp(.2 + skill(c, 'heal') * .06 + (R.m === 'med' ? .1 * R.lv : 0) + (med ? .35 : 0), .1, 1.2); w.bleed = 0; w.at = S.t; learn(S, c, 'heal', 4); bond(S, c, p, 4); S.fx.push({ k: 'float', id: p.id, text: 'Treated' }); if (!untended(p).length) think(p, S, `${c.name} patched me up`, 4, 24); } break; }
    case 'fight': { c.cd = (c.cd ?? .5) - dt; if (c.cd > 0) break; c.cd = 1; const f = S.foes.find(f => cellOf(f) === i); if (!f) { c.think = 0; break; }
      S.fx.push({ k: 'shot', a: [c.x, c.y], b: [f.x, f.y] }); if (chance(S, .45 + skill(c, 'fight') * .04)) { f.hp -= (5 + skill(c, 'fight') * .95 + lvl(S, 'armory') * 3); learn(S, c, 'fight', 2); if (f.hp <= 0) dropFoe(S, f, c); } break; }
    case 'brk': if (c.brk?.k === 'binge' && chance(S, dh * .6) && S.res.food > 0) { S.res.food = Math.max(0, S.res.food - 1); c.food = 100; } if (c.brk?.k === 'rage') { R.hp = Math.max(15, R.hp - dh * 14); } break;
  }
}
function dropFoe(S, f, c) { S.foes = S.foes.filter(x => x !== f); say(S, `${c.name} took down a boarder.`, 'good'); if (chance(S, .3) && !S.captive && S.crew.length < D.MAX_CREW) S.captive = { look: f.look }; }
function foeStep(S, f, dt) {
  const i = cellOf(f), R = S.ship.cells[i]; if (R.air < 15) { f.hp -= 5 * dt; if (f.hp <= 0) { S.foes = S.foes.filter(x => x !== f); say(S, 'A boarder ran out of air.', 'good'); return; } }
  walk(f, dt * .8); if (f.path.length) return; f.cd -= dt; if (f.cd > 0) return; f.cd = 1.15;
  const c = S.crew.find(c => cellOf(c) === i && !c.down);
  if (c) { S.fx.push({ k: 'shot', foe: 1, a: [f.x, f.y], b: [c.x, c.y] }); if (chance(S, .5)) injure(S, c, chance(S, .7) ? 'Gunshot' : 'Knife wound', f.pow * (.7 + rnd(S) * .8), { bleed: 1, gun: 1 }); return; }
  if (R.m && R.hp > 12) { R.hp = Math.max(10, R.hp - 6); if (chance(S, .02)) R.fire = Math.max(R.fire, 15); return; }
  const n = near(i).filter(k => S.ship.cells[k] && S.ship.cells[k].air > 20); if (n.length) send(S, f, pick(S, n));
}

/* ---------- people ---------- */
export function bond(S, a, b, v) {
  const k = relKey(a, b), was = S.rel[k] || 0, now = S.rel[k] = clamp(was + v, -100, 100);
  if (was < 30 && now >= 30) say(S, `${a.name} and ${b.name} are friends now.`, 'good');
  if (was < 70 && now >= 70) { say(S, `${a.name} and ${b.name} are inseparable.`, 'good'); think(a, S, `I have ${b.name}`, 12, 1e6); think(b, S, `I have ${a.name}`, 12, 1e6); }
  if (was > -35 && now <= -35) say(S, `${a.name} and ${b.name} can't stand each other.`, 'bad');
}
const GOOD = ['swapped stories with', 'laughed at a joke from', 'shared a snack with', 'beat everyone at cards with', 'talked about home with', 'watched the stars with'], BAD = ['argued with', 'mocked the singing of', 'blamed the mess on', 'was snubbed by'];
function social(S, dh) {
  const free = up(S).filter(c => !c.path.length && !c.brk && ['idle', 'fun', 'eat', 'heal', 'fly'].includes(c.task?.k));
  for (let x = 0; x < free.length; x++) for (let y = x + 1; y < free.length; y++) { const a = free[x], b = free[y]; if (cellOf(a) !== cellOf(b) || !chance(S, dh * .35)) continue;
    const fit = Math.sin(a.id * 12.9 + b.id * 12.9) * .22 + rel(S, a, b) * .002, k = [a, b].reduce((s, c) => s + c.traits.reduce((q, t) => q + (D.TRAITS[t].chat || 0), 0), 0), ok = chance(S, clamp(.66 + fit + k * .5 + (a.mood + b.mood - 110) * .002, .08, .96));
    if (ok) { bond(S, a, b, ri(S, 5, 10)); think(a, S, `Good talk with ${b.name}`, 3, 14); think(b, S, `Good talk with ${a.name}`, 3, 14); S.fx.push({ k: 'chat', id: a.id, ok: 1 }); if (chance(S, .25)) say(S, `${a.name} ${pick(S, GOOD)} ${b.name}.`); }
    else { bond(S, a, b, -ri(S, 6, 12)); think(b, S, `${a.name} was rude`, -5, 14); S.fx.push({ k: 'chat', id: a.id, ok: 0 }); if (chance(S, .4)) say(S, `${a.name} ${pick(S, BAD)} ${b.name}.`);
      if (rel(S, a, b) < -40 && chance(S, .3)) { say(S, `${a.name} and ${b.name} came to blows!`, 'bad'); injure(S, a, 'Bruises', 7); injure(S, b, 'Bruises', 7); } } }
}
function body(S, c, dt, dh) {
  const asleep = c.task?.k === 'sleep' && !c.path.length, R = S.ship.cells[cellOf(c)];
  c.food = Math.max(0, c.food - dh * 2.9 * mul(c, 'eat') * (asleep ? .6 : 1)); if (!asleep && c.task?.k !== 'heal') c.rest = Math.max(0, c.rest - dh * 4.3 * mul(c, 'tire')); if (c.task?.k !== 'fun') c.fun = Math.max(0, c.fun - dh * 1.7);
  if (c.down) { c.rest = Math.min(100, c.rest + dh * 6); if (c.bed && c.food < 30 && (S.meals >= 1 || S.res.food >= 1) && up(S).length) { S.meals >= 1 ? S.meals-- : S.res.food--; c.food += 50; } } else c.bed = 0;
  if (c.food <= 0) injure(S, c, 'Starvation', dh * 1.3, { slow: 1 }); else heal1(c, 'Starvation', dh * 2);
  if (EMPTY(R)) injure(S, c, 'Suffocation', dt * (c.task?.k === 'seal' ? 1.4 : 3), { slow: 1 }); else heal1(c, 'Suffocation', dt * 1.6);
  if (S.crew.indexOf(c) < 0) return;
  if (R.fire > 15) injure(S, c, 'Burns', dt * (c.task?.k === 'douse' ? .35 : 1.1), { slow: 1 }); if (S.crew.indexOf(c) < 0) return;
  const bed = c.task?.k === 'heal' || c.bed, rate = (bed ? (R.m === 'med' && isOn(R) ? 2.1 + R.lv * .4 : 1.5) : 1) * (c.food < 10 ? .3 : 1);
  for (const w of c.inj) { if (SELF.includes(w.n)) continue;
    if (w.bleed > 0) { w.sev += w.bleed * dh * (S.enemy ? 2.5 : 1); w.bleed = Math.max(0, w.bleed - dh * .05); }
    if (w.inf) w.sev += dh * (w.q ? -(.5 + w.q * 1.6) * rate : 1.5 - (bed ? .5 : 0));
    else w.sev -= dh * (w.q ? .7 + w.q * 1.1 : .3) * rate;
    if (w.inf && w.q && S.t - w.at > 9) w.q = 0; // illness needs treating again and again
    if (!w.inf && !w.q && w.sev > 6 && S.t - w.at > 9) { w.at = S.t; if (chance(S, .3) && !c.inj.some(x => x.n === 'Infection')) { c.inj.push({ n: 'Infection', sev: 10, bleed: 0, at: S.t, q: 0, inf: true }); say(S, `${c.name}'s wound is infected.`, 'bad'); } }
  }
  c.inj = c.inj.filter(w => w.sev > 0); checkDown(S, c); if (S.crew.indexOf(c) < 0) return;
  c.thoughts = c.thoughts.filter(t => t.end > S.t); const m = moodTarget(c); c.mood += clamp(m - c.mood, -dh * 5, dh * 5);
  if (!c.down && !c.brk && !S.enemy && c.mood < 24 && chance(S, dh * (24 - c.mood) * .008)) { const k = pick(S, ['sulk', 'binge', 'rage']); c.brk = { k, end: S.t + ri(S, 3, 6), to: pick(S, cells(S).filter(r => r.m)).i }; c.order = null; c.think = 0;
    say(S, `${c.name} has had enough and ${{ sulk: 'refuses to work', binge: 'is raiding the food store', rage: 'is smashing up the ship' }[k]}.`, 'bad'); }
  if (c.brk && (S.t > c.brk.end || S.enemy && c.brk.k !== 'sulk')) { c.brk = null; c.think = 0; think(c, S, 'Got it out of my system', 24, 48); say(S, `${c.name} has calmed down.`); }
}
const heal1 = (c, n, v) => { const w = c.inj.find(i => i.n === n); if (w) w.sev -= v; };

/* ---------- rooms ---------- */
function rooms(S, dt) {
  const A = S.ship.cells, life = lvl(S, 'life'), n = cells(S).length;
  A.forEach((c, i) => { if (!c) return;
    c.air += dt * (life ? (2.2 + life * 2.4) * 8 / n : -.3 - S.crew.length * .02);
    if (c.breach > 0) c.air -= dt * 26; if (c.seal > 0) { c.seal -= dt; c.air -= dt * 45; }
    if (c.fire > 0) { c.air -= dt * 1.5; if (c.air < 18) c.fire = Math.max(0, c.fire - dt * 22); else { c.fire = Math.min(100, c.fire + dt * 1.9); c.hp = Math.max(0, c.hp - dt * c.fire * .03); if (c.fire > 60 && chance(S, dt * .04)) { const t = near(i).filter(k => A[k] && !A[k].fire && !A[k].seal); if (t.length) { A[pick(S, t)].fire = 12; say(S, 'The fire is spreading!', 'bad'); } } if (c.fire > 80) damageHull(S, dt * .25, 'Fire reached the core.'); } }
  });
  for (let i = 0; i < A.length; i++) for (const k of [i + 1, i + D.COLS]) { const a = A[i], b = A[k]; if (!a || !b || (k === i + 1 && col(i) === D.COLS - 1) || a.seal > 0 || b.seal > 0) continue; const shut = a.breach > 0 || b.breach > 0 ? .12 : 1, f = (a.air - b.air) * .35 * shut * dt; a.air -= f; b.air += f; }
  for (const c of A) if (c) c.air = clamp(c.air, 0, 100);
}

/* ---------- the clock ---------- */
export const HOUR = 2.4; // seconds in an hour
export function step(S, dt = .1) {
  if (S.over || S.event) return;
  const dh = dt / HOUR / (S.mode === 'battle' ? 4 : 1); S.t += dh; power(S); rooms(S, dt);
  for (const k in S.cds) if (S.cds[k] > 0) S.cds[k] = Math.max(0, S.cds[k] - dt);
  if (S.mode === 'battle') battle(S, dt); if (S.over) return;
  for (const f of [...S.foes]) foeStep(S, f, dt);
  for (const c of [...S.crew]) {
    if (c.down) { const k = c.carried && S.crew.find(o => o.id === c.carried && !o.down); if (k) { c.x = k.x; c.y = k.y + .06; } else c.carried = 0; if (c.bed && EMPTY(S.ship.cells[cellOf(c)])) c.bed = 0; body(S, c, dt, dh); continue; }
    c.think = (c.think ?? 0) - dt; if (c.think <= 0) { c.think = .5 + rnd(S) * .3; decide(S, c); }
    walk(c, dt * .95 * mul(c, 'speed') * (c.task?.has ? .6 : 1) * (hp(c) < 45 ? .75 : 1)); act(S, c, dt, dh); if (S.over) return; body(S, c, dt, dh);
  }
  if (S.over) return;
  if (!S.grit && !S.enemy && !S.foes.length && S.crew.length && S.crew.every(c => c.down)) { // once a voyage, somebody gets up anyway
    S.grit = 1; const c = [...S.crew].sort((a, b) => hp(b) - hp(a))[0]; c.inj.forEach(w => { w.bleed = 0; }); const k = Math.min(1, 55 / Math.max(1, 100 - hp(c))); c.inj.forEach(w => { w.sev *= k; }); c.food = Math.max(c.food, 25); checkDown(S, c); say(S, `Against all sense, ${c.name} gets up.`, 'good'); }
  social(S, dh);
  if (S.mode === 'travel') { const p = roomsOf(S, 'bridge').map(i => isOn(S.ship.cells[i]) && manned(S, i)).find(Boolean); S.travel.left -= dh * (p ? 1 + skill(p, 'fly') * .06 : .65); if (S.travel.left <= 0) return arrive(S); }
  if (S.mode !== 'battle' && !S.foes.length && !S.event) {
    if (S.captive) { const k = S.captive; S.captive = null; S.event = { id: 'captive', d: { c: makeCrew(S, { look: k.look, back: chance(S, .6) ? 'marine' : undefined }) } }; return; }
    if (S.t > S.nextInc) { S.nextInc = S.t + (17 + rnd(S) * 15) * D.LEVELS[S.level].gap; incident(S); }
  }
}
export function assign(S, c, i) { if (c.down || !S.ship.cells[i]) return false; c.order = i; c.brk = null; c.task = null; c.think = 0; return true; }
export function release(c) { c.order = null; c.task = null; c.think = 0; }
export function save(S) { const { fx, ...r } = S; return JSON.stringify(r); }
export function load(s) { const S = JSON.parse(s); if (S.v !== 1) return null; S.fx = []; return S; }
