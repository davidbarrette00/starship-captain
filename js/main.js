import * as D from './data.js';
import * as E from './engine.js';
import { makeView } from './view.js';
import { icon } from './art.js';
import { play, setSound, unlock } from './audio.js';

const $ = id => document.getElementById(id), KEY = 'starship-captain-v2', PREF = 'starship-captain-prefs2', store = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } }, del: k => { try { localStorage.removeItem(k); } catch { /* fine */ } } };
store.del('starship-captain-v1'); store.del('starship-captain-prefs'); // the crew game that came before
let prefs = { sound: true, tips: {}, best: null }; try { Object.assign(prefs, JSON.parse(store.get(PREF) || '{}')); } catch { /* start fresh */ }
const keep = () => store.set(PREF, JSON.stringify(prefs)); setSound(prefs.sound);
const esc = s => String(s).replace(/[&<>"']/g, m => `&#${m.charCodeAt(0)};`), hide = (id, v) => { $(id).hidden = v; };
const IC = { scrap: '<path fill="#d9ae6c" fill-rule="evenodd" d="M5 2h8l4 7-4 7H5L1 9zm4 4a3 3 0 1 0 0 6 3 3 0 0 0 0-6"/>', menu: '<path stroke="currentColor" stroke-linecap="round" stroke-width="2.5" d="M3 5h12M3 9h12M3 13h12"/>' }, ic = k => `<svg class="icon" viewBox="0 0 18 18" aria-hidden="true">${IC[k]}</svg>`, cash = n => `${ic('scrap')}${n}<span class="sr"> scrap</span>`;
const view = makeView($('scene')); let S = null, demo = null, setup = null, sheet = null, last = 0, frozen = null, doneT = 0, node = null, topSig = '';
const ui = { box: { top: 90, bottom: 200 }, build: false, sel: null, grow: null, drag: null, title: false, frozen: false };

/* ---------- saving: between battles, a battle left halfway starts again ---------- */
let mark = null; const save = () => { if (!S || S.over) return; if (!S.fight) mark = E.save(S); if (mark) store.set(KEY, mark); }, saved = () => { try { return E.load(store.get(KEY)); } catch { return null; } };
addEventListener('visibilitychange', () => { if (document.hidden && S?.fight && !S.fight.done && !sheet) pause(); last = 0; }); addEventListener('pagehide', save);

/* ---------- title and new voyage ---------- */
const show = id => { for (const k of ['title', 'hangar', 'fight', 'setup']) hide(k, k !== id); };
function title() {
  S = null; setup = null; mark = null; closeSheet(); const v = saved(); demo = v || E.newGame({ seed: 5 }); demo.fight = null; if (!v) { demo.cells[1].p = { id: 90, k: 'laser', lv: 2 }; demo.cells[3].p = { id: 91, k: 'cryo', lv: 1 }; demo.cells[5].p = { id: 92, k: 'missile', lv: 1 }; } show('title');
  $('menu').innerHTML = (v ? `<button class="main" data-a="continue">Continue<small>The ${esc(v.name)}, ${D.SECTOR_NAMES[Math.min(3, v.sector)]}</small></button><button class="wide" data-a="new">New voyage</button>` : '<button class="main" data-a="new">New voyage</button>') + `<button data-a="help">How to play</button><button data-a="sound">Sound ${prefs.sound ? 'on' : 'off'}</button>`;
}
function openSetup() { setup = { hull: 'wren', paint: 0, name: D.SHIPS[Math.floor(Math.random() * D.SHIPS.length)], level: prefs.level || 'steady' }; closeSheet(); S = null; show('setup'); drawSetup(); }
function drawSetup() {
  const u = setup, on = v => v ? 'class="on"' : ''; demo = E.newGame({ seed: 5, hull: u.hull, paint: u.paint });
  $('setup').innerHTML = `<button class="bk" data-a="home">Back</button><div class="panel"><h2>Choose your ship</h2><div class="seg">${Object.entries(D.HULLS).map(([k, x]) => `<button data-a="hull" data-v="${k}" ${on(k === u.hull)}>${x.n}</button>`).join('')}</div><p>${D.HULLS[u.hull].d}</p><div class="sw">${D.PAINTS.map((p, i) => `<button data-a="paint" data-v="${i}" aria-label="Paint ${i + 1}" style="background:${p}" ${on(i === u.paint)}></button>`).join('')}</div>
    <div class="nm-row"><input id="shipname" aria-label="Ship name" maxlength="20" value="${esc(u.name)}"><button data-a="shipname">Another</button></div><div class="seg">${Object.entries(D.LEVELS).map(([k, x]) => `<button data-a="level" data-v="${k}" ${on(k === u.level)}>${x.n}</button>`).join('')}</div><small>${D.LEVELS[u.level].d}</small><button class="main" data-a="launch">Launch</button></div>`;
}
function start(s) { S = s; demo = setup = null; S.fx = []; ui.sel = ui.grow = null; closeSheet(); toHangar(); if (S.reward) rewardSheet(); else if (S.shop && !S.shop.left) shopSheet(); }

/* ---------- the hangar ---------- */
function toHangar() { show('hangar'); topSig = ''; hangar(); save(); }
let toastT = 0; function toast(s) { $('toast').innerHTML = `<span>${esc(s)}</span>`; $('toast').classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => $('toast').classList.remove('on'), 2200); }
const tag = k => { const e = D.PARTS[k].e; return e ? `<span class="tag" style="--c:${D.ELEMENTS[e].c}">${D.ELEMENTS[e].n}</span>` : ''; };
const hullbar = () => { const m = E.maxHp(S), v = S.hp / m; return `<div class="meter ${v < .35 ? 'bad' : ''}"><i style="transform:scaleX(${v})"></i><b>Hull ${Math.ceil(S.hp)} of ${m}</b></div>`; };
function boosts(p) { // what a fitted gun gets, or what a support reaches
  const i = S.cells.findIndex(c => c?.p?.id === p.id), P = D.PARTS[p.k]; if (P.gun) { const g = i >= 0 ? E.gunStats(S, i) : null, dmg = Math.round(g ? g.dmg : P.dmg * D.LV[p.lv]), up = i < 0 ? [] : E.near(i).map(n => S.cells[n]?.p).filter(q => q && D.PARTS[q.k].near).map(q => D.PARTS[q.k].n); return `${P.shots ? P.shots + ' × ' : ''}${dmg} damage every ${(g ? g.cd : P.cd).toFixed(1)}s${up.length ? `. Boosted by ${up.join(', ')}` : ''}`; }
  if (!P.near) return ''; if (i < 0) return 'Fit it beside your guns.'; const n = E.near(i).map(n => S.cells[n]?.p).filter(q => q && D.PARTS[q.k].gun); return n.length ? `Working on: ${n.map(q => D.PARTS[q.k].n).join(', ')}` : 'Not touching any guns yet.';
}
function hangar() {
  const T = $('hangar').querySelector('.top'); T.innerHTML = `<div><strong>The ${esc(S.name)}</strong><small>${D.SECTOR_NAMES[Math.min(3, S.sector)]}, stop ${E.here(S).l} of 6</small></div><span class="cash">${cash(S.scrap)}</span><button data-a="pause" aria-label="Menu">${ic('menu')}</button>${hullbar()}`;
  const p = ui.sel != null ? E.find(S, ui.sel) : null; if (!p) ui.sel = null; let h;
  if (p) { const P = D.PARTS[p.k], fit = S.cells.some(c => c?.p?.id === p.id), lastGun = fit && P.gun && E.guns(S).length < 2;
    h = `<div id="info"><div class="hd"><img alt="" src="${icon(p.k)}"><div><strong>${P.n}</strong>${tag(p.k)}<small>Level ${p.lv}. Tap a compartment to ${fit ? 'move' : 'fit'} it</small></div></div><p>${E.text(p)}${boosts(p) ? `<small>${boosts(p)}</small>` : ''}</p><div class="acts"><button class="go" data-a="up" ${p.lv > 2 || S.scrap < E.upCost(p) ? 'disabled' : ''}>${p.lv > 2 ? 'Best level' : `Upgrade ${cash(E.upCost(p))}`}</button>${fit ? `<button data-a="stow" ${lastGun ? 'disabled' : ''}>Take out</button>` : ''}<button data-a="sell" ${lastGun ? 'disabled' : ''}>Sell +${E.sellFor(p)}</button></div></div>`; }
  else if (ui.grow != null) h = `<div id="info"><p>Add a compartment here. More room means more parts, and more of them touching.</p><div class="acts"><button class="go" data-a="grow" ${S.scrap < E.growCost(S) ? 'disabled' : ''}>Build it ${cash(E.growCost(S))}</button><button data-a="nogrow">Cancel</button></div></div>`;
  else h = `<div id="bay">${S.bay.length ? S.bay.map(b => `<button class="pt" data-part="${b.id}" aria-label="${D.PARTS[b.k].n}, level ${b.lv}"><img alt="" src="${icon(b.k)}"><span class="lv">${b.lv}</span></button>`).join('') : '<p>No spare parts. Tap a part on the ship to upgrade or move it. Gold wires show which supports are boosting which guns.</p>'}</div>`;
  const hurt = S.hp < E.maxHp(S), st = S.shop && !S.shop.left, gate = E.here(S).type === 'gate';
  $('tray').innerHTML = `${h}<div class="foot"><button data-a="repair" ${!hurt || S.scrap < E.repairCost ? 'disabled' : ''}>Repair ${hurt ? cash(E.repairCost) : ''}</button><button class="main" data-a="${st ? 'shop' : gate ? 'regate' : 'map'}">${st ? 'Back to the station' : gate ? 'Face the guardian' : 'Star map'}</button></div>`;
}
function tapCell(i) {
  if (i < 0) { ui.sel = ui.grow = null; return hangar(); } const c = S.cells[i];
  if (!c) { ui.sel = null; ui.grow = E.canGrow(S, i) ? i : null; return hangar(); } ui.grow = null;
  if (ui.sel != null && c.p?.id !== ui.sel) return drop(ui.sel, i); if (c.p) ui.sel = ui.sel === c.p.id ? null : c.p.id; else { ui.sel = null; toast(S.bay.length ? 'Pick a spare part first, then tap here' : 'Win a battle to find a part for this space'); } hangar();
}
function drop(id, i) { const r = E.place(S, id, i); if (r === true) { play('build'); view.event(S, { k: 'fit', i }); ui.sel = null; } else { play('no'); toast(r); } hangar(); save(); }
// Drag a part from the ship or the tray, or just tap.
let drag = null;
$('hangar').addEventListener('pointerdown', e => { const b = e.target.closest('[data-part]'); if (b) drag = { id: +b.dataset.part, x: e.clientX, y: e.clientY, tray: 1 }; });
$('scene').addEventListener('pointerdown', e => { unlock(); if (!S || sheet) return; if (S.fight) return battleTap(e); const { x, y } = pt(e), i = view.cellAt(x, y), p = S.cells[i]?.p; drag = { id: p?.id, x: e.clientX, y: e.clientY, cell: i }; });
const pt = e => { const r = $('scene').getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
addEventListener('pointermove', e => { if (!drag || S?.fight) return; if (!ui.drag && drag.id != null && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 12) { const p = E.find(S, drag.id); if (p) { ui.sel = null; ui.grow = null; ui.drag = { p }; } } if (ui.drag) Object.assign(ui.drag, pt(e)); });
addEventListener('pointerup', e => { const d = drag, m = ui.drag; drag = null; ui.drag = null; if (!d || !S || S.fight) return; const q = pt(e);
  if (m) { const i = view.cellAt(q.x, q.y - 22); if (S.cells[i]) drop(d.id, i); else hangar(); return; } play('tap'); if (d.tray) { ui.sel = d.id; ui.grow = null; hangar(); } else tapCell(d.cell); });
addEventListener('pointercancel', () => { drag = null; ui.drag = null; if (S?.fight) [0, 1, 2].forEach(l => E.release(S, l)); held.clear(); });

/* ---------- battle ---------- */
const held = new Map();
function battleTap(e) { e.preventDefault(); if (frozen?.wait) return; const { x, y } = pt(e); if (frozen) { if (frozen.k === 'spot' ? view.spotHit(S, x, y) : view.lane(x) === frozen.lane) { const f = frozen; thaw(); if (f.k === 'spot') E.strike(S); else { S.fight.lanes[f.lane] = 0; E.press(S, f.lane); held.set(e.pointerId, f.lane); } } return; }
  if (view.spotHit(S, x, y)) { E.strike(S); return; } const l = view.lane(x); held.set(e.pointerId, l); E.press(S, l); }
for (const k of ['pointerup', 'pointercancel']) addEventListener(k, e => { const l = held.get(e.pointerId); if (l == null) return; held.delete(e.pointerId); if (S?.fight && ![...held.values()].includes(l)) E.release(S, l); });
$('fight').addEventListener('pointerdown', e => { unlock(); if (!S?.fight || sheet) return; const g = e.target.closest('.gun'), s = e.target.closest('#surge'); if (g) { e.preventDefault(); const n = +g.dataset.n; if (frozen) { if (frozen.k !== 'gun' || frozen.n !== n) return; thaw(); } E.fire(S, n); } else if (s && !frozen) { e.preventDefault(); E.overdrive(S); } });
function toFight() {
  show('fight'); ui.sel = ui.grow = null; topSig = ''; frozen = null; hide('hint', true); held.clear(); doneT = 0; const F = S.fight;
  $('fight').querySelector('.top').innerHTML = `<div><strong>The ${esc(S.name)}</strong></div><span></span><button data-a="pause" aria-label="Pause"><svg class="icon" viewBox="0 0 18 18"><path fill="currentColor" d="M4 3h4v12H4zM10 3h4v12h-4z"/></svg></button><div class="meter"><i></i><b></b></div>`;
  $('foebar').innerHTML = F.type === 'rocks' ? '<strong>Asteroid field</strong><span></span>' : `<strong>${esc(F.name)}</strong><span></span><div class="meter"><i></i><u></u><b></b></div>`;
  $('guns').innerHTML = F.type === 'rocks' ? '<div id="rk"><b></b><span>scrap caught. Parry for 3, block for 1.</span></div>' : `<button id="surge"><i></i><span>Overdrive</span></button><div id="pads">${F.guns.map((g, n) => `<button class="gun" data-n="${n}" style="--c:${D.ELEMENTS[g.e].c}" aria-label="Fire ${D.PARTS[g.k].n}"><i></i><u></u><img alt="" src="${icon(g.k)}"><b>${D.PARTS[g.k].n}</b></button>`).join('')}</div>`;
}
function hud() {
  const F = S.fight, q = (r, s) => $(r).querySelector(s), m = E.maxHp(S); const M = q('fight', '.top .meter'); M.classList.toggle('bad', S.hp < m * .35); M.children[0].style.transform = `scaleX(${S.hp / m})`; M.children[1].textContent = `Hull ${Math.ceil(S.hp)}`;
  if (F.type === 'rocks') { $('rk').firstChild.textContent = F.earned; $('foebar').children[1].textContent = `${Math.max(0, Math.ceil(D.ROCK_TIME - F.t))}s`; return; }
  const B = q('foebar', '.meter'); B.children[0].style.transform = `scaleX(${Math.max(0, F.hp / F.max)})`; B.children[1].style.transform = `scaleX(${F.shMax ? F.sh / F.shMax : 0})`; B.children[2].textContent = Math.max(0, Math.ceil(F.hp)); $('foebar').children[1].textContent = F.stun > 0 ? 'Overloaded' : F.crack > 0 ? 'Cracked, +25% damage' : F.sh > 0 ? `Shield ${Math.ceil(F.sh)}` : '';
  const w = E.windows(S); $('pads').querySelectorAll('.gun').forEach((b, n) => { const g = F.guns[n], r = g.ready >= 0; b.classList.toggle('rdy', r); b.classList.toggle('late', r && g.ready > w.perfect); b.classList.toggle('jam', g.jam > 0); b.classList.toggle('off', g.off > 0); b.children[0].style.transform = `scaleY(${g.off > 0 ? 0 : g.ch})`; const t = r ? g.ready <= w.perfect ? 'Perfect' : g.ready <= w.quick ? 'Quick' : 'Fire' : g.off > 0 ? 'Damaged' : D.PARTS[g.k].n; if (b.children[3].textContent !== t) b.children[3].textContent = t; });
  $('surge').classList.toggle('full', F.surge >= 100); $('surge').firstChild.style.transform = `scaleX(${F.surging ? 1 : F.surge / 100})`; $('surge').children[1].textContent = F.surging ? 'Overdrive!' : F.surge >= 100 ? 'Tap for Overdrive' : 'Overdrive';
}
/* First time each thing happens, time stops and says what to do. */
const TIPS = { gun: 'Your gun is charged. Tap it now! The quicker you tap once it lights up, the harder it hits.', shot: 'A shot is about to land. Tap this lane as the ring closes. The later you dare, the better: right at the end is a parry.', hold: 'A beam! Press this lane and hold until it stops.', spot: 'A weak spot! Tap it before it closes.', decoy: 'Green diamonds are decoys. Leave them alone: touching one shorts out your guns.', react: 'Two different elements on one enemy set off a reaction. Each pair does something different. Same element twice makes the next reaction stronger.', over: 'Overdrive is full. Tap the gold bar and every gun fires twice, all perfect.' };
function freeze(k, o = {}) { if (prefs.tips[k] || frozen) return; prefs.tips[k] = 1; keep(); frozen = { k, ...o }; $('hint').innerHTML = `<span>${TIPS[k]}</span>${o.wait ? '<button data-a="gotit">Got it</button>' : ''}`; $('hint').style.top = k === 'spot' ? '52%' : k === 'gun' ? '46%' : '30%'; hide('hint', false); }
function thaw() { frozen = null; hide('hint', true); last = 0; }
function teach() { const F = S.fight, t = prefs.tips; if (frozen || F.done) return;
  if (!t.gun) { const n = F.guns.findIndex(g => g.ready > .1); if (n >= 0) return freeze('gun', { n }); }
  for (const s of F.shots) { if (!t.shot && 'bfB'.includes(s.k) && s.t < .09) return freeze('shot', { lane: s.lane }); if (!t.hold && s.k === 'h' && s.t < .09) return freeze('hold', { lane: s.lane }); if (!t.decoy && s.k === 'e' && s.t < s.T * .6) return freeze('decoy', { wait: 1 }); }
  if (!t.spot && F.spot?.t > .3) return freeze('spot'); if (!t.over && F.surge >= 100) return freeze('over', { wait: 1 }); }

/* ---------- sheets ---------- */
function open(kind, html, full) { const c = $('sheet').firstChild, y = sheet === kind && c ? c.scrollTop : 0; $('sheet').innerHTML = `<div class="card ${full ? 'full' : ''} ${sheet === kind ? '' : 'in'}" role="dialog">${html}</div>`; sheet = kind; hide('sheet', false); if (y) $('sheet').firstChild.scrollTop = y; }
function closeSheet() { sheet = null; hide('sheet', true); $('sheet').innerHTML = ''; last = 0; }
const head = (t, s = '', x = 1) => `<div class="head"><div><h2>${t}</h2>${s ? `<small>${s}</small>` : ''}</div>${x ? '<button class="x" data-a="close" aria-label="Close">×</button>' : ''}</div>`;
const card = (o, a, v, right = '', off) => { const own = E.owned(S, o.k), P = D.PARTS[o.k]; return `<button class="pc" data-a="${a}" data-v="${v}" ${off ? 'disabled' : ''}><img alt="" src="${icon(o.k)}"><span><strong>${P.n}</strong>${tag(o.k)}${own ? `<em>Raises yours to level ${Math.min(3, own.lv + o.lv)}</em>` : o.lv > 1 ? '<em>Level 2</em>' : ''}<small>${P.gun ? `${P.shots ? P.shots + ' × ' : ''}${Math.round(P.dmg * D.LV[o.lv])} damage every ${P.cd}s. ` : ''}${E.text(o)}</small></span><b class="cash">${right}</b></button>`; };
function rewardSheet() { const R = S.reward; play('win');
  if (R.why === 'rocks') return open('reward', `<h2>Through the rocks</h2><p class="big">You caught ${R.earned} scrap on the way.</p><button class="main" data-a="take" data-v="-2">Carry on</button>`);
  open('reward', `${head(R.why === 'wreck' ? 'A drifting wreck' : `${esc(R.name)} destroyed`, R.why === 'wreck' ? 'You have time to pull out one thing.' : `+${R.scrap} scrap. Choose one part to keep.`, 0)}<div class="opts">${R.parts.map((o, i) => card(o, 'take', i)).join('')}</div><button data-a="take" data-v="-1" style="text-align:center;font-weight:700">Take ${R.skip} scrap instead</button>`); }
function shopSheet() { open('shop', `${head('Station', '', 0)}<div class="lines"><div><span class="cash" style="display:flex;gap:5px;font-weight:750">${cash(S.scrap)} scrap</span><b>Hull ${Math.ceil(S.hp)} of ${E.maxHp(S)}</b></div></div><div class="opts">${S.shop.items.map((o, i) => o.sold ? '' : card(o, 'buy', i, `<span style="display:flex;gap:4px;align-items:center">${cash(o.cost)}</span>`, S.scrap < o.cost)).join('')}</div><div class="two"><button data-a="srepair" ${S.hp >= E.maxHp(S) || S.scrap < E.repairCost ? 'disabled' : ''}>Repair +10 ${cash(E.repairCost)}</button><button data-a="undock" style="background:var(--coral)">Go to the hangar</button></div>`); }
const NC = { start: '#8d86a3', fight: '#ef6a4f', elite: '#a02c44', station: '#1f7a74', wreck: '#7663b5', rocks: '#8d86a3', gate: '#d9931a' }, X = '<path d="M-7-7 7 7M7-7-7 7" stroke="#fff" stroke-width="4" stroke-linecap="round"/>';
const NI = { start: '', fight: X, elite: '<path d="M0-10 3-3 10-3 4 2 6 9 0 5-6 9-4 2-10-3-3-3z" fill="#fff"/>', station: '<path d="M-8 0H8M0-8V8" stroke="#fff" stroke-width="3"/><circle r="5" fill="#fff"/>', wreck: '<path d="M-7 5-3-6 1 0 5-5 7 6z" fill="#fff"/>', rocks: '<circle cx="-4" cy="-3" r="5" fill="#fff"/><circle cx="5" cy="1" r="3.5" fill="#fff"/><circle cx="-1" cy="7" r="2.5" fill="#fff"/>', gate: '<circle r="7" fill="none" stroke="#fff" stroke-width="4"/>' };
function mapSheet() {
  const N = S.map.nodes, me = E.here(S), W = 340, Y = l => 388 - l * 58, x = n => 34 + n.x * (W - 68), can = me.to; if (!can.includes(node)) node = null; const p = node != null && N[node];
  open('map', `${head(D.SECTOR_NAMES[Math.min(3, S.sector)], 'Tap a glowing place')}<svg class="map" viewBox="0 0 ${W} 418" role="group">${N.map(n => n.to.map(t => { const on = n === me; return `<line x1="${x(n)}" y1="${Y(n.l)}" x2="${x(N[t])}" y2="${Y(N[t].l)}" stroke="${on ? '#1c1836' : '#1c183630'}" stroke-width="${on ? 3 : 2}" ${on ? '' : 'stroke-dasharray="3 6"'} stroke-linecap="round"/>`; }).join('')).join('')}
    ${N.map(n => { const on = can.includes(n.id), at = n === me; return `<g class="n" ${on ? `data-a="node" data-v="${n.id}" role="button" tabindex="0" aria-label="${D.NODES[n.type].n}"` : ''} transform="translate(${x(n)} ${Y(n.l)})" opacity="${on || at || n.l > me.l ? 1 : .35}">${on ? `<circle r="30" fill="transparent"/><circle r="24" fill="${node === n.id ? '#1c1836' : '#ffd88a'}"/>` : ''}${at ? '<circle r="23" fill="none" stroke="#1c1836" stroke-width="3"/>' : ''}<circle r="18" fill="${NC[n.type]}"/>${NI[n.type]}</g>`; }).join('')}</svg>
    ${p ? `<div><strong>${D.NODES[p.type].n}</strong><small>${D.NODES[p.type].d}</small></div><button class="main" data-a="go">Go there</button>` : `<div class="key">${['fight', 'elite', 'station', 'wreck', 'rocks'].map(k => `<span><i style="background:${NC[k]}"></i>${D.NODES[k].n}</span>`).join('')}</div>`}`);
}
const reactions = () => `<div class="opts" style="gap:11px">${Object.entries(D.REACTIONS).map(([k, r]) => { const [a, b] = k.split('+').map(e => D.ELEMENTS[e]); return `<div class="rx"><span><i style="background:${a.c}"></i><i style="background:${b.c}"></i></span><span><strong>${r.n}</strong><small>${a.n} and ${b.n}. ${r.d}</small></span><b>${r.dmg}</b></div>`; }).join('')}</div>`;
function help() { open('help', `${head('How to play')}<div class="lines">${[['Fire fast.', 'Guns charge by themselves. Tap one the moment it lights up for a Perfect shot. Wait too long and it fires weakly on its own. Tap before it is ready and it loses charge.'], ['Block late.', 'Tap a lane as the ring closes to block. In the last instant it becomes a parry: no damage at all. Hold for beams. Never touch green diamonds.'], ['Mix elements.', 'Each gun leaves its element on the enemy. Hit it with a different one to set off a reaction. The same one again makes the next reaction stronger.'], ['Build tight.', 'Supports work on the guns they touch, shown by gold wires. Drag parts around, add compartments, and level parts up with scrap. A second copy of a part levels it up for free.'], ['Fill Overdrive.', 'Perfect shots, parries and reactions fill the bar. Tap it to fire everything twice.']].map(([a, b]) => `<div><span><b>${a}</b> ${b}</span></div>`).join('')}</div><h3>Reactions and their damage</h3>${reactions()}`, 1); }
function pause() { open('menu', `${head(S.fight ? 'Paused' : 'Menu')}<div class="opts">${[['close', 'Carry on'], ['help', 'How to play'], ['sound', `Sound ${prefs.sound ? 'on' : 'off'}`], ['tips', 'Show the tips again'], ['home', 'Save and leave'], ['abandon', 'Abandon this voyage']].map(([a, t]) => `<button class="opt" data-a="${a}"><strong>${t}</strong></button>`).join('')}</div>${S.fight ? '<small>If you leave now, this battle starts again when you come back.</small>' : ''}`); }
function overSheet() {
  store.del(KEY); mark = null; const s = S.stats, won = S.over.how === 'won', pc = (a, b) => b ? Math.round(a / b * 100) + '%' : '0%', rt = s.rn ? Math.round(s.rt / s.rn * 1000) : 0, first = !prefs.best || rt && rt < prefs.best; if (first && s.rn > 15) { prefs.best = rt; keep(); }
  open('over', `<h2>${won ? 'You reached Haven' : 'Your ship is lost'}</h2><p class="big">${won ? `The ${esc(S.name)} comes in to land with ${Math.ceil(S.hp)} hull to spare.` : `The ${esc(S.name)} fell to ${esc(S.over.by.replace(/^([A-Z])(?=[a-z]+ [a-z]|[a-z]+$)/, m => 'the ' + m.toLowerCase()))} in ${D.SECTOR_NAMES[Math.min(3, S.sector)]}.`}</p><div class="sum">${[['Ships beaten', s.wins], ['Perfect shots', pc(s.perfect, s.shots)], ['Parries', pc(s.parry, s.faced)], ['Reactions', s.react]].map(([a, b]) => `<div><b>${b}</b><small>${a}</small></div>`).join('')}</div><p class="big">Your average reaction was <b>${rt} ms</b>${first && s.rn > 15 ? ', a new best' : prefs.best ? `. Your best is ${prefs.best} ms` : ''}.</p><button class="main" data-a="new">New voyage</button><button data-a="home" style="text-align:center">Main menu</button>`);
}

/* ---------- actions ---------- */
const A = {
  continue: () => { const v = saved(); v ? start(v) : title(); }, new: openSetup, home: () => { save(); title(); }, help, sound: () => { prefs.sound = !prefs.sound; setSound(prefs.sound); keep(); S ? pause() : title(); }, tips: () => { prefs.tips = {}; keep(); closeSheet(); }, pause,
  abandon: v => { if (v !== 'yes') return open('menu', `${head('Abandon this voyage?', `The ${esc(S.name)} will be lost.`)}<div class="two"><button data-a="close">Keep flying</button><button data-a="abandon" data-v="yes" style="background:var(--red);color:#fff">Abandon</button></div>`); store.del(KEY); mark = null; S = null; title(); },
  hull: v => { setup.hull = v; drawSetup(); }, paint: v => { setup.paint = +v; drawSetup(); }, level: v => { setup.level = v; drawSetup(); }, shipname: () => { const o = D.SHIPS.filter(n => n !== setup.name); setup.name = o[Math.floor(Math.random() * o.length)]; drawSetup(); },
  launch: () => { const u = setup; prefs.level = u.level; keep(); start(E.newGame({ ...u, seed: Date.now() | 0, name: u.name.trim() || 'Second Wind' })); play('warp'); },
  close: () => { closeSheet(); if (S && !S.fight) hangar(); }, gotit: thaw, map: () => { node = null; S.reward ? rewardSheet() : mapSheet(); }, node: v => { node = +v; mapSheet(); },
  go: () => { if (S.shop) S.shop = null; save(); if (!E.go(S, node)) return; closeSheet(); view.event(S, { k: 'warp' }); play('warp'); if (S.fight) toFight(); else { toHangar(); S.shop ? shopSheet() : rewardSheet(); } }, regate: () => { E.startFight(S, 'boss' + Math.min(3, S.sector + 1)); toFight(); },
  take: v => { const R = S.reward; let id = null; if (+v === -2) S.reward = null; else id = E.choose(S, +v); if (R.boss === 3) return haven(); if (R.boss) E.nextSector(S); closeSheet(); if (S.bay.some(p => p.id === id)) ui.sel = id; toHangar(); if (id != null && ui.sel == null) { const p = E.find(S, id); toast(`${D.PARTS[p.k].n} is now level ${p.lv}`); } },
  haven: v => { if (v === 'land') { E.retire(S); overSheet(); } else { E.nextSector(S); closeSheet(); toHangar(); } },
  shop: shopSheet, buy: v => { if (E.buy(S, +v) != null) { play('build'); save(); } shopSheet(); }, srepair: () => { if (E.repair(S)) play('build'); save(); shopSheet(); }, undock: () => { closeSheet(); toHangar(); },
  up: () => { if (E.upgrade(S, ui.sel)) play('build'); hangar(); save(); }, stow: () => { E.stow(S, ui.sel); hangar(); save(); }, sell: () => { if (E.sell(S, ui.sel)) { play('build'); ui.sel = null; } hangar(); save(); }, grow: () => { if (E.grow(S, ui.grow)) { play('build'); view.event(S, { k: 'fit', i: ui.grow }); ui.grow = null; } hangar(); save(); }, nogrow: () => { ui.grow = null; hangar(); }, repair: () => { if (E.repair(S)) play('build'); hangar(); save(); },
};
function haven() { open('haven', `<h2>Haven</h2><p class="big">The last gate is open. Past it hangs a small blue world with its lights on.</p><div class="opts"><button class="main" data-a="haven" data-v="land">Land and finish</button><button class="opt" data-a="haven" data-v="on"><span><strong>Keep flying</strong><small>Past Haven, enemies only get stronger</small></span></button></div>`); }
document.addEventListener('click', e => { unlock(); if (e.target.id === 'sheet' && ['map', 'menu', 'help'].includes(sheet)) return A.close(); const b = e.target.closest('[data-a]'); if (!b || b.disabled || !A[b.dataset.a]) return; play('tap'); A[b.dataset.a](b.dataset.v); });
document.addEventListener('input', e => { if (e.target.id === 'shipname') setup.name = e.target.value; }); document.addEventListener('gesturestart', e => e.preventDefault()); document.addEventListener('touchmove', e => { if (S?.fight && !sheet) e.preventDefault(); }, { passive: false });
document.addEventListener('keydown', e => { if (e.target.tagName === 'INPUT' || e.repeat) return; const g = e.target.closest?.('g[data-a]'); if (g && (e.key === 'Enter' || e.key === ' ')) return A.node(g.dataset.v); if (S?.fight && !sheet && !frozen) { const n = '1234'.indexOf(e.key), l = ['a', 's', 'd'].indexOf(e.key); if (n >= 0) E.fire(S, n); if (l >= 0) E.press(S, l); if (e.key === ' ') { e.preventDefault(); E.strike(S) || E.overdrive(S); } } if (e.key === 'Escape') { if (S && !sheet) pause(); else if (['map', 'menu', 'help'].includes(sheet)) A.close(); } });
document.addEventListener('keyup', e => { const l = ['a', 's', 'd'].indexOf(e.key); if (l >= 0 && S?.fight) E.release(S, l); });

/* ---------- loop ---------- */
function effects(f) { view.event(S, f); const k = { fire: f.grade === 'auto' ? 'slow' : f.grade, hit: f.e, lost: 'boom' }[f.k] || f.k; play(k); if (f.k === 'react') freeze('react', { wait: 1 }); if (f.k === 'shoot' && f.s === 'h') play('beam'); }
function frame(now) {
  requestAnimationFrame(frame); const dt = last ? Math.min(.05, (now - last) / 1000) : 0; last = now; const w = S || demo; if (!w) return; ui.frozen = !!(frozen || sheet && S?.fight);
  if (S?.fight) { const F = S.fight; if (!sheet && !frozen) { for (let t = dt; t > 0; t -= 1 / 120) E.step(S, Math.min(t, 1 / 120)); teach(); } const q = S.fx; S.fx = []; q.forEach(effects); hud();
    if (F.done && !sheet) { doneT += dt; if (doneT > 1.3) { if (F.done === 'lost') overSheet(); else { E.finish(S); toHangar(); rewardSheet(); } } } }
  const h = (id, s) => $(id).querySelector(s)?.offsetHeight || 0, H = $('app').clientHeight; ui.title = !S && !setup; ui.build = !!S && !S.fight; ui.box = S ? S.fight ? { top: h('fight', '.top'), bottom: $('guns').offsetHeight } : { top: h('hangar', '.top') + 6, bottom: $('tray').offsetHeight + 8 } : setup ? { top: 46, bottom: h('setup', '.panel') + 4 } : { top: H * .27, bottom: 200 };
  view.draw(w, ui.frozen ? 0 : dt || .001, S ? ui : { ...ui, sel: null, grow: null, drag: null });
}
title(); requestAnimationFrame(frame);
if (/[?&]dev/.test(location.search)) window.__game = { get S() { return S; }, E, D, ui, start, toFight, get frozen() { return frozen; } };
if ('serviceWorker' in navigator) {
  if (navigator.serviceWorker.controller) navigator.serviceWorker.addEventListener('controllerchange', () => { if (!$('title').hidden && !sheet) location.reload(); });
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
