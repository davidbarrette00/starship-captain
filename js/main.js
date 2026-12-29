import * as D from './data.js';
import * as E from './engine.js';
import { describe, choose } from './events.js';
import { makeView } from './view.js';
import { portrait } from './art.js';
import { play, setSound, unlock } from './audio.js';

const $ = id => document.getElementById(id), KEY = 'starship-captain-v1', PREF = 'starship-captain-prefs';
const store = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } }, del: k => { try { localStorage.removeItem(k); } catch { /* fine */ } } };
let prefs = { sound: true, tips: {}, best: 0 }; try { Object.assign(prefs, JSON.parse(store.get(PREF) || '{}')); } catch { /* start fresh */ }
const keep = () => store.set(PREF, JSON.stringify(prefs)); setSound(prefs.sound);
const esc = s => String(s).replace(/[&<>"']/g, m => `&#${m.charCodeAt(0)};`), hide = (id, v) => { $(id).hidden = v; };
const IC = {
  food: '<path fill="#e8735a" d="M9 5C5 3 2 6 2.5 10S6 17 9 16c3 1 6-2 6.5-6S13 3 9 5"/><path fill="#7fae4a" d="M9 5c0-3 2-4 4-4 0 3-2 4-4 4"/>', fuel: '<path fill="#5fb7e8" d="M9 1c3 4 5 6.5 5 10a5 5 0 0 1-10 0c0-3.5 2-6 5-10"/>',
  scrap: '<path fill="#c9a36a" fill-rule="evenodd" d="M5 2h8l4 7-4 7H5L1 9zm4 4a3 3 0 1 0 0 6 3 3 0 0 0 0-6"/>', meds: '<rect width="16" height="16" x="1" y="1" fill="#e9574a" rx="4"/><path fill="#fff" d="M7.5 4h3v3.5H14v3h-3.5V14h-3v-3.5H4v-3h3.5z"/>', power: '<path fill="#d9931a" d="M10 1 3 10h5l-1 7 8-10H9z"/>',
  menu: '<path stroke="currentColor" stroke-linecap="round" stroke-width="2.5" d="M3 5h12M3 9h12M3 13h12"/>' };
const ic = k => `<svg class="icon" viewBox="0 0 18 18" aria-hidden="true">${IC[k]}</svg>`;
const LAB = { food: 'food', fuel: 'fuel', scrap: 'scrap', meds: 'medicine' };
const view = makeView($('scene'));
let S = null, run = false, speed = 1, last = 0, acc = 0, sheet = null, dockSig = '', tick = 0, saveT = 0, demo = null, setup = null, was = 1;
const ui = { sel: null, vent: false, move: null, extend: false, speed: 1, enemyGone: 0, box: { top: 90, bottom: 200 } };

/* ---------- saving ---------- */
function save() { if (S && !S.over) store.set(KEY, E.save(S)); }
function saved() { try { return E.load(store.get(KEY)); } catch { return null; } }
addEventListener('visibilitychange', () => { if (document.hidden) save(); last = 0; }); addEventListener('pagehide', save);

/* ---------- title ---------- */
function title() {
  run = false; S = null; closeSheet(); demo = E.newGame({ seed: 5, paint: 0 }); demo.mode = 'travel'; demo.travel = { left: 1e9, total: 1e9 }; demo.nextInc = 1e9; demo.map.at = 0;
  hide('title', false); hide('game', true); hide('setup', true); const g = saved();
  $('menu').innerHTML = (g ? `<button class="main" data-a="continue">Continue<small>The ${esc(g.ship.name)}, day ${E.day(g)}</small></button><button class="wide" data-a="new">New voyage</button>` : '<button class="main" data-a="new">New voyage</button>')
    + `<button data-a="help">How to play</button><button data-a="sound">Sound ${prefs.sound ? 'on' : 'off'}</button>`;
}
function start(s) { S = s; demo = setup = null; run = true; speed = 1; ui.sel = ui.move = null; ui.vent = ui.extend = false; dockSig = ''; $('feed').innerHTML = ''; hide('title', true); hide('setup', true); hide('game', false); closeSheet(); if (S.over) overSheet(); else if (S.event) eventSheet(); draw(); tip('start'); }

/* ---------- new voyage ---------- */
function openSetup() {
  const T = E.blank(Date.now() | 0); T.level = 'steady'; const cap = E.makeCrew(T, { cap: true, back: 'pilot' }); T.crew.push(cap);
  setup = { step: 0, T, hull: 'wren', paint: 0, name: E.pick(T, D.SHIPS), level: 'steady', cap, mates: [] }; T.crew.push(setup.mates[0] = E.makeCrew(T, { back: 'engineer' })); T.crew.push(setup.mates[1] = E.makeCrew(T));
  hide('title', true); hide('setup', false); drawSetup();
}
function setupShip() { demo = E.newGame({ seed: 5, hull: setup.hull, paint: setup.paint }); demo.nextInc = 1e9; demo.crew = [setup.cap, ...(setup.step > 1 ? setup.mates : [])]; demo.crew.forEach((c, i) => { c.x = 1.5; c.y = 1.5 + i * .5; c.path = []; c.task = null; }); }
const skills = c => { const top = Object.keys(D.JOBS).sort((a, b) => c.sk[b] - c.sk[a])[0]; return `<div class="skills">${Object.keys(D.JOBS).map(j => `<div class="${j === top || c.sk[j] >= 6 ? 'hi' : ''}">${E.skill(c, j)}<small>${D.JOBS[j].n}</small></div>`).join('')}</div>`; };
const traits = c => c.traits.map(t => D.TRAITS[t].n).join(', ');
function drawSetup(anew = true) {
  const u = setup, on = v => v ? 'class="on"' : ''; if (anew) setupShip(); let h = '';
  if (u.step === 0) h = `<h2>Choose your ship</h2><div class="seg">${Object.entries(D.HULLS).map(([k, x]) => `<button data-a="hull" data-v="${k}" ${on(k === u.hull)}>${x.n}</button>`).join('')}</div><p>${D.HULLS[u.hull].d}</p>
    <div class="sw">${D.PAINTS.map((p, i) => `<button data-a="paint" data-v="${i}" aria-label="Paint ${i + 1}" style="background:${p}" ${on(i === u.paint)}></button>`).join('')}</div>
    <div class="nm-row"><input id="shipname" aria-label="Ship name" maxlength="20" value="${esc(u.name)}"><button data-a="shipname">Another</button></div>
    <div class="seg">${Object.entries(D.LEVELS).map(([k, x]) => `<button data-a="level" data-v="${k}" ${on(k === u.level)}>${x.n}</button>`).join('')}</div><small>${D.LEVELS[u.level].d}</small><button class="main" data-a="next">Next: the captain</button>`;
  if (u.step === 1) h = `<div class="who"><img alt="" src="${portrait(u.cap, 168)}"><div><h2>You, the captain</h2><small>${traits(u.cap)}</small></div></div>
    <div class="nm-row"><input id="capname" aria-label="Captain's name" maxlength="12" value="${esc(u.cap.name)}"><button data-a="caproll">Surprise me</button></div>
    <div class="seg">${['skin', 'hair', 'style'].map(k => `<button data-a="look" data-v="${k}">${{ skin: 'Skin', hair: 'Hair colour', style: 'Hairstyle' }[k]}</button>`).join('')}</div>
    <div class="two">${D.CAPTAIN_BACKS.map(b => `<button data-a="back" data-v="${b}" ${b === u.cap.back ? 'style="background:var(--ink);color:var(--cream)"' : ''}>${D.BACKS[b].n}</button>`).join('')}</div>${skills(u.cap)}<button class="main" data-a="next">Next: the crew</button>`;
  if (u.step === 2) h = `<div><h2>Choose your first crew</h2><small>You will want someone who can Fix and someone who can Heal.</small></div>${u.mates.map((c, i) => `<div class="cand"><img alt="" src="${portrait(c, 128)}"><div><strong>${c.name}</strong><small>${D.BACKS[c.back].n}. ${traits(c)}</small></div><button data-a="reroll" data-v="${i}">Swap</button>${skills(c)}</div>`).join('')}<button class="main" data-a="launch">Launch the ${esc(u.name)}</button>`;
  $('setup').innerHTML = `<button class="bk" data-a="back1">Back</button><div class="panel">${h}</div>`;
}

/* ---------- heads-up display ---------- */
const low = { food: () => S.res.food + S.meals < S.crew.length, fuel: () => S.res.fuel < 2, scrap: () => false, meds: () => S.res.meds < 1 };
function place() { return S.mode === 'battle' ? 'Under attack' : S.mode === 'travel' ? S.map.to == null ? 'Drifting' : `On the way: ${D.NODES[S.map.nodes[S.map.to].type].n}` : `${D.SECTOR_NAMES[Math.min(3, S.sector)]}`; }
let topSig = '';
function draw() {
  if (!S) return; const h = Math.floor(E.hour(S)), eta = S.mode === 'travel' ? `, arriving in ${Math.max(1, Math.ceil(S.travel.left))}h` : '', hull = S.ship.hull / S.ship.max;
  const t = JSON.stringify([place(), h, E.day(S), eta, speed, S.res, S.meals, Math.ceil(S.ship.hull), S.ship.max]);
  if (t !== topSig) { topSig = t; if (!$('top').firstChild) $('top').innerHTML = `<div class="where"><strong></strong><small></small></div><div id="speed">${[0, 1, 3].map(v => `<button data-a="speed" data-v="${v}" aria-label="${v ? v + ' times speed' : 'Pause'}">${v ? v + '×' : '<svg class="icon" viewBox="0 0 18 18"><path fill="currentColor" d="M4 3h4v12H4zM10 3h4v12h-4z"/></svg>'}</button>`).join('')}</div><button data-a="pause" aria-label="Menu">${ic('menu')}</button><div class="res">${Object.keys(LAB).map(k => `<span data-r="${k}">${ic(k)}<b></b><span class="sr">${LAB[k]}</span></span>`).join('')}<div class="meter" id="hull"><i></i><b></b></div></div>`;
    const q = s => $('top').querySelector(s); q('strong').textContent = place(); q('small').textContent = `Day ${E.day(S)}, ${h}:00${eta}`; q('#speed').querySelectorAll('button').forEach(b => b.classList.toggle('on', +b.dataset.v === speed));
    for (const k in LAB) { const e = q(`[data-r=${k}]`); e.className = low[k]() ? 'low' : ''; e.querySelector('b').textContent = Math.floor(S.res[k] + (k === 'food' ? S.meals : 0)); }
    q('#hull i').style.transform = `scaleX(${hull})`; q('#hull b').textContent = `Hull ${Math.ceil(S.ship.hull)}`; q('#hull').classList.toggle('bad', hull < .35); }
  hide('foebar', !S.enemy); if (S.enemy) { const F = $('foebar'); if (F.dataset.n !== S.enemy.name) { F.dataset.n = S.enemy.name; F.innerHTML = '<strong></strong><span></span><div class="meter"><i></i><b></b></div>'; F.firstChild.textContent = S.enemy.name; } F.children[1].textContent = S.flee ? `Jumping in ${Math.ceil(S.flee)}s` : S.enemy.shMax ? `Shield ${S.enemy.shield} of ${S.enemy.shMax}` : 'No shield'; F.querySelector('i').style.transform = `scaleX(${Math.max(0, S.enemy.hull / S.enemy.max)})`; F.querySelector('b').textContent = `Hull ${Math.max(0, Math.ceil(S.enemy.hull))}`; }
  dock();
  ui.box = { top: $('top').offsetHeight, bottom: $('dock').offsetHeight + 4 };
}
function dock() {
  const sel = S.crew.find(c => c.id === ui.sel); if (!sel) ui.sel = null; const mode = ui.move != null ? 'move' : ui.extend ? 'extend' : sel ? 'pick' : S.mode === 'battle' ? 'fight' : 'calm';
  const n = nextUp(), sig = JSON.stringify([mode, sel?.id, sel?.order != null, S.crew.map(c => [c.id, c.name, c.cap, c.mood > 40, c.down]), mode === 'calm' && n, S.shop && 1]);
  if (sig !== dockSig) { dockSig = sig;
    const cards = S.crew.map(c => `<button class="cm" data-a="crew" data-v="${c.id}"><img alt="" src="${portrait(c)}"><span><strong>${esc(c.name)}</strong><span class="bars"><span class="bar"><i></i></span><span class="bar mood"><i></i></span></span></span><span class="act"></span></button>`).join('');
    const tabs = { calm: `<div class="tabs"><button data-a="jobs">Jobs</button><button data-a="shipyard">Ship</button><button data-a="log">Log</button><button class="main" data-a="${n[0]}" ${n[0] ? '' : 'disabled'}>${n[1]}${n[2] ? `<small>${n[2]}</small>` : ''}</button></div>`,
      fight: `<div class="tabs fight">${Object.entries(D.ORDERS).map(([k, o]) => `<button data-a="order" data-v="${k}"><strong>${o.n}</strong><small>${{ volley: 'Fire all now', brace: 'Half damage', vent: 'Air out a room' }[k]}</small><span class="cd"></span></button>`).join('')}<button data-a="flee"><strong>Escape</strong><small>1 fuel</small></button></div>`,
      pick: sel && `<div class="tabs pick"><p>Tap a room to send ${esc(sel.name)} there</p><button data-a="who">About</button><button data-a="free">${sel.order != null ? 'Let go' : 'Cancel'}</button></div>`,
      move: '<div class="tabs pick"><p>Tap the compartment to swap with</p><span></span><button data-a="cancel">Cancel</button></div>', extend: `<div class="tabs pick"><p>Tap a dotted space to build there (${E.hullCost(S)} scrap)</p><span></span><button data-a="cancel">Cancel</button></div>` }[mode];
    $('dock').innerHTML = `<div id="crew" style="grid-template-columns:repeat(${Math.min(4, Math.max(3, S.crew.length))},1fr)">${cards}</div>${tabs}`; }
  $('crew').querySelectorAll('.cm').forEach((el, i) => { const c = S.crew[i]; if (!c) return; const h = E.hp(c), [a, b] = el.querySelectorAll('.bar'); el.classList.toggle('on', c.id === ui.sel); el.classList.toggle('down', !!c.down); a.firstChild.style.transform = `scaleX(${h / 100})`; a.classList.toggle('bad', h < 45); b.firstChild.style.transform = `scaleX(${c.mood / 100})`; b.classList.toggle('bad', c.mood < 28);
    const t = c.down ? c.bed ? 'Recovering' : 'Down!' : c.act; const x = el.querySelector('.act'); if (x.textContent !== t) x.textContent = t; });
  if (mode === 'fight') { $('dock').querySelectorAll('[data-a=order]').forEach(b => { const k = b.dataset.v, v = (S.cds[k] || 0) / D.ORDERS[k].cd; b.querySelector('.cd').style.transform = `scaleX(${v})`; b.classList.toggle('hot', v <= 0 && k === 'volley'); b.classList.toggle('live', k === 'vent' && ui.vent || k === 'brace' && S.brace > 0); }); $('dock').querySelector('[data-a=flee]').disabled = !E.canFlee(S); }
}
function nextUp() { if (S.mode === 'travel') return ['', 'Under way', '']; const h = E.here(S); if (S.shop) return ['shop', 'Station', 'Trade and hire']; if (h.type === 'gate') return ['guard', 'Face the guardian', '']; if (S.res.fuel < 1) return ['drift', 'Search for fuel', 'Takes a day']; return ['map', 'Star map', 'Pick a route']; }
function feed(f) { const e = document.createElement('div'); e.className = f.kind; e.textContent = f.text; const F = $('feed'); F.append(e); while (F.children.length > 3) F.firstChild.remove(); setTimeout(() => e.remove(), f.kind === 'bad' ? 5200 : 3600); }

/* ---------- tips, once each ---------- */
const TIPS = {
  start: 'Your crew looks after itself. Tap a room to see what it does, or tap a person and then a room to send them there. When you are ready, open the star map.',
  battle: 'Tap a room on the enemy ship to aim there. Your guns fire on their own. Volley, Brace and Vent are yours to time.',
  board: 'Boarders! Guards will fight them. You can also vent the room they are in: no air, no boarders.',
  down: 'Someone is down. A crewmate will carry them to the medbay. Untreated wounds bleed.',
};
function tip(k) { if (prefs.tips[k] || !$('hint').hidden) return; prefs.tips[k] = 1; keep(); $('hint').innerHTML = `<span>${TIPS[k]}</span><button data-a="gotit">Got it</button>`; hide('hint', false); if (k !== 'start') { was = speed || 1; speed = 0; } }

/* ---------- sheets ---------- */
let sheetScroll = 0;
function open(kind, html, full, keepScroll) { const old = sheet; sheet = kind; const c = $('sheet').firstChild; sheetScroll = keepScroll && c ? c.scrollTop : 0; $('sheet').innerHTML = `<div class="card ${full ? 'full' : ''} ${old === kind ? '' : 'in'}" role="dialog">${html}</div>`; hide('sheet', false); if (sheetScroll) $('sheet').firstChild.scrollTop = sheetScroll; }
function closeSheet() { sheet = null; hide('sheet', true); $('sheet').innerHTML = ''; }
const head = (t, s = '', x = 1) => `<div class="head"><div><h2>${t}</h2>${s ? `<small>${s}</small>` : ''}</div>${x ? '<button class="x" data-a="close" aria-label="Close">×</button>' : ''}</div>`;
const money = (...ks) => `<div class="money">${ks.map(k => `<span>${ic(k)}${Math.floor(S.res[k])} ${LAB[k]}</span>`).join('')}</div>`;
const cost = n => `<span class="v">${ic('scrap')}${n}</span>`;
const opt = (a, v, t, s, right = '', o = {}) => `<button class="opt ${o.img ? 'pic' : ''} ${o.lead ? 'lead' : ''}" data-a="${a}" data-v="${v}" ${o.off ? 'disabled' : ''}>${o.img ? `<img alt="" src="${o.img}">` : ''}<span><strong>${t}</strong>${s ? `<small>${s}</small>` : ''}</span>${right}</button>`;
const stat = (n, v, bad) => `<div class="stat"><span>${n}</span><div class="bar ${bad ? 'bad' : ''}"><i style="transform:scaleX(${v / 100})"></i></div><b>${Math.round(v)}</b></div>`;

function eventSheet() {
  const d = describe(S); let who = d.card ? `<div class="cand"><img alt="" src="${portrait(d.card, 128)}"><div><strong>${esc(d.card.name)}</strong><small>${D.BACKS[d.card.back].n}. ${traits(d.card)}</small></div><span></span>${skills(d.card)}</div>` : '';
  open('event', `<h2>${esc(d.title)}</h2><p class="big">${esc(d.text)}</p>${who}<div class="opts">${d.choices.map((c, i) => { const w = c.who && S.crew.find(x => x.id === c.who); return opt('choose', i, esc(c.label), c.sub ? esc(c.sub) : '', c.odds ? `<span class="odds">${c.odds}%</span>` : '', { img: w && portrait(w), off: c.off, lead: d.choices.length === 1 }); }).join('')}</div>`);
}
function crewSheet(id) {
  const c = S.crew.find(c => c.id === id); if (!c) return closeSheet(); const h = E.hp(c), th = [...c.thoughts].sort((a, b) => Math.abs(b.v) - Math.abs(a.v)).slice(0, 6);
  if (c.food < 15) th.unshift({ n: 'Starving', v: -16 }); if (c.rest < 15) th.unshift({ n: 'Exhausted', v: -12 }); if (c.fun < 20) th.unshift({ n: 'Bored stiff', v: -10 });
  const rs = S.crew.filter(o => o !== c && Math.abs(E.rel(S, c, o)) >= 12).map(o => ({ o, v: E.rel(S, c, o) })).sort((a, b) => b.v - a.v), word = v => v >= 70 ? 'Inseparable' : v >= 30 ? 'Friend' : v > 0 ? 'Gets along' : v > -35 ? 'Tense' : 'Rival';
  open('who', `<div class="head"><div class="who"><img alt="" src="${portrait(c, 168)}"><div><h2>${esc(c.name)}</h2><small>${c.cap ? 'Captain. ' : ''}${D.BACKS[c.back].n}</small></div></div><button class="x" data-a="close" aria-label="Close">×</button></div>
    <div class="opts" style="gap:6px">${stat('Health', h, h < 45)}${stat('Spirits', c.mood, c.mood < 28)}${stat('Food', c.food, c.food < 20)}${stat('Rest', c.rest, c.rest < 20)}${stat('Fun', c.fun, c.fun < 20)}</div>
    ${c.inj.some(i => i.sev > 1) ? `<h3>Wounds</h3><div class="chips">${c.inj.filter(i => i.sev > 1).map(i => `<span class="chip ${i.q ? '' : 'bad'}">${i.n} ${Math.round(i.sev)} <small>${i.q ? 'treated' : i.bleed > .05 ? 'bleeding' : 'untreated'}</small></span>`).join('')}</div>` : ''}
    ${skills(c)}<div class="lines">${c.traits.map(t => `<div><span><b>${D.TRAITS[t].n}.</b> ${D.TRAITS[t].d}</span></div>`).join('')}${c.scars.map(t => `<div><span class="dn"><b>${D.SCARS[t].n}.</b> A station surgeon can fix this</span></div>`).join('')}</div>
    ${th.length ? `<h3>On their mind</h3><div class="lines">${th.map(t => `<div><span>${esc(t.n)}</span><b class="${t.v > 0 ? 'up' : 'dn'}">${t.v > 0 ? '+' : '−'}${Math.abs(t.v)}</b></div>`).join('')}</div>` : ''}
    ${rs.length ? `<h3>Crewmates</h3><div class="lines">${rs.map(r => `<div><span>${esc(r.o.name)}</span><b class="${r.v > 0 ? 'up' : 'dn'}">${word(r.v)}</b></div>`).join('')}</div>` : ''}`);
}
function jobsSheet(k) {
  open('jobs', `${head('Who does what', 'Tap to change. Numbers are skill.')}<div class="grid"><span></span>${Object.values(D.JOBS).map(j => `<small>${j.n}</small>`).join('')}${S.crew.map(c => `<span><img alt="" src="${portrait(c)}"><span class="nm">${esc(c.name)}</span></span>${Object.keys(D.JOBS).map(j => `<button class="p${c.prio[j]}" data-a="prio" data-v="${c.id}:${j}" aria-label="${esc(c.name)}, ${D.JOBS[j].n}: ${['never', 'normal', 'first'][c.prio[j]]}">${E.skill(c, j)}</button>`).join('')}`).join('')}</div>
    <div class="key"><span><i style="background:var(--teal)"></i>First</span><span><i></i>When needed</span><span><i style="background:none;box-shadow:inset 0 0 0 1.5px #1c183655"></i>Never</span></div><div class="lines">${Object.values(D.JOBS).map(j => `<div><span><b>${j.n}.</b> ${j.d}</span></div>`).join('')}</div>`, 0, k);
}
const pw = () => { const p = E.power(S); return `<span class="money"><span>${ic('scrap')}${S.res.scrap} scrap</span><span ${p.want > p.have ? 'class="dn"' : ''}>${ic('power')}${p.want} of ${p.have} power</span></span>`; };
function roomSheet(i, k) {
  const c = S.ship.cells[i]; if (!c) return; const bat = S.mode === 'battle';
  if (!c.m) return open('room', `${head('Empty compartment', 'What should go here?')}${pw()}<div class="opts">${Object.entries(D.MODS).filter(([m]) => E.canBuild(S, m)).map(([m, x]) => opt('build', i + ':' + m, x.n, `${x.d}${x.w ? ` Uses ${x.w} power.` : ''}`, cost(x.cost), { off: bat || S.res.scrap < x.cost })).join('')}</div>`, 1, k);
  const M = D.MODS[c.m], who = S.crew.filter(x => E.cellOf(x) === i), G = D.GUNS[c.m], st = [];
  if (c.fire > 0) st.push('On fire'); if (c.breach > 0) st.push('Open to space'); if (c.air < 50) st.push('Thin air'); if (M.w && !c.on) st.push('Switched off'); else if (M.w && !c.pow) st.push('No power'); if (c.hp <= 25) st.push('Broken'); else if (c.hp < 100) st.push(`Damaged, ${Math.round(c.hp)}%`);
  const f = []; if (c.m === 'reactor') f.push(['Power', D.REACTOR[c.lv]]); else if (M.w) f.push(['Uses power', M.w]); if (c.m === 'quarters') f.push(['Beds', `${D.BEDS[c.lv]} here, ${E.beds(S)} on the ship`]); if (c.m === 'bridge') f.push(['Chance to dodge', Math.round(E.evasion(S)) + '%']); if (c.m === 'shield') f.push(['Layers', c.lv]); if (G) f.push(['Hull damage', `${G.shots > 1 ? G.shots + ' × ' : ''}${Math.round(G.hull * (1 + .3 * (c.lv - 1)))}`], ['Room damage', Math.round(G.room * (1 + .3 * (c.lv - 1)))], ['Reload with a gunner', `${(G.cd * (1 - .08 * (c.lv - 1))).toFixed(0)}s`]);
  if (who.length) f.push(['Here now', who.map(c => esc(c.name)).join(', ')]);
  open('room', `${head(M.n, `Level ${c.lv}`)}${st.length ? `<div class="chips">${st.map(s => `<span class="chip bad">${s}</span>`).join('')}</div>` : ''}<p>${M.d}</p><div class="lines">${f.map(([a, b]) => `<div><span>${a}</span><b>${b}</b></div>`).join('')}</div>${pw()}
    <div class="opts">${c.lv < 3 ? opt('up', i, `Upgrade to level ${c.lv + 1}`, M.up, cost(E.upCost(c)), { off: bat || S.res.scrap < E.upCost(c), lead: 1 }) : ''}<div class="two">${M.w ? `<button data-a="toggle" data-v="${i}">Switch ${c.on ? 'off' : 'on'}</button>` : ''}<button data-a="moveroom" data-v="${i}" ${bat ? 'disabled' : ''}>Move</button>${D.ESSENTIAL.includes(c.m) && E.roomsOf(S, c.m).length < 2 ? '' : `<button data-a="scrap" data-v="${i}" ${bat ? 'disabled' : ''}>Take apart (+${Math.round(M.cost * .5)})</button>`}</div></div>`, 0, k);
}
function shipSheet(k) {
  const n = E.cells(S).length, empty = S.ship.cells.findIndex(c => c && !c.m), b = E.beds(S), eat = S.crew.length * 1.4;
  open('ship', `${head(`The ${esc(S.ship.name)}`)}${pw()}<div class="lines"><div><span>Hull</span><b>${Math.ceil(S.ship.hull)} of ${S.ship.max}</b></div><div><span>Beds</span><b class="${b < S.crew.length ? 'dn' : ''}">${b} for ${S.crew.length} crew</b></div><div><span>Food</span><b>About ${Math.floor((S.res.food + S.meals) / eat)} days</b></div><div><span>Chance to dodge</span><b>${Math.round(E.evasion(S))}%</b></div></div>
    <div class="opts">${opt('patch', '', 'Patch the hull', '+10 hull', cost(8), { off: S.res.scrap < 8 || S.ship.hull >= S.ship.max })}${empty >= 0 ? opt('room', empty, 'Fill an empty compartment', 'Choose a room to build') : ''}${n < 15 ? opt('extend', '', 'Add a compartment', 'Pick where the ship grows', cost(E.hullCost(S)), { off: S.res.scrap < E.hullCost(S) }) : ''}</div><h3>Paint</h3><div class="sw">${D.PAINTS.map((p, i) => `<button data-a="repaint" data-v="${i}" aria-label="Paint ${i + 1}" style="background:${p}" class="${i === S.ship.paint ? 'on' : ''}"></button>`).join('')}</div><small>To change a room, tap it on the ship.</small>`, 0, k);
}
const NC = { start: '#8d86a3', raid: '#ef6a4f', signal: '#7663b5', station: '#1f7a74', planet: '#7a9a3f', wreck: '#8d86a3', gate: '#d9931a' };
const NI = { start: '', raid: '<path d="M-7-7 7 7M7-7-7 7" stroke="#fff" stroke-width="4" stroke-linecap="round"/>', signal: '<path d="M-4-4a4 4 0 1 1 5 4c-1 .5-1 1-1 2.5M0 7v.1" stroke="#fff" stroke-width="3.5" stroke-linecap="round" fill="none"/>', station: '<path d="M-8 0H8M0-8V8" stroke="#fff" stroke-width="3"/><circle r="5" fill="#fff"/>', planet: '<circle r="6" fill="#fff"/><ellipse rx="11" ry="3" fill="none" stroke="#fff" stroke-width="2" transform="rotate(-20)"/>', wreck: '<path d="M-7 5-3-6 1 0 5-5 7 6z" fill="#fff"/>', gate: '<circle r="7" fill="none" stroke="#fff" stroke-width="4"/>' };
let pickNode = null;
function mapSheet() {
  const N = S.map.nodes, me = E.here(S), W = 340, Y = l => 392 - l * 60, X = n => 34 + n.x * (W - 68), can = me.to; if (!can.includes(pickNode)) pickNode = null; const p = pickNode != null && N[pickNode];
  open('map', `${head(D.SECTOR_NAMES[Math.min(3, S.sector)], `Gate ${Math.min(S.sector + 1, 9)}${S.sector < 3 ? ' of 3' : ''}. Tap a glowing place.`)}<svg class="map" viewBox="0 0 ${W} 424" role="group">
    ${N.map(n => n.to.map(t => { const on = n === me; return `<line x1="${X(n)}" y1="${Y(n.l)}" x2="${X(N[t])}" y2="${Y(N[t].l)}" stroke="${on ? '#1c1836' : '#1c183630'}" stroke-width="${on ? 3 : 2}" ${on ? '' : 'stroke-dasharray="3 6"'} stroke-linecap="round"/>`; }).join('')).join('')}
    ${N.map(n => { const on = can.includes(n.id), at = n === me; return `<g class="n" ${on ? `data-a="node" data-v="${n.id}" role="button" tabindex="0" aria-label="${D.NODES[n.type].n}"` : ''} transform="translate(${X(n)} ${Y(n.l)})" opacity="${on || at || n.l > me.l ? 1 : .35}">${on ? `<circle r="28" fill="transparent"/><circle r="24" fill="${pickNode === n.id ? '#1c1836' : '#ffd88a'}"/>` : ''}${at ? '<circle r="23" fill="none" stroke="#1c1836" stroke-width="3"/>' : ''}<circle r="18" fill="${NC[n.type]}"/>${NI[n.type]}</g>`; }).join('')}</svg>
    ${p ? `<div><strong>${D.NODES[p.type].n}</strong><small>${D.NODES[p.type].d}</small></div><button class="main" data-a="jump">Jump there (1 of ${S.res.fuel} fuel)</button>` : `<div class="key">${['raid', 'signal', 'planet', 'wreck', 'station'].map(k => `<span><i style="background:${NC[k]}"></i>${D.NODES[k].n}</span>`).join('')}</div>`}`, 0, 1);
}
function shopSheet(k) {
  const s = S.shop, P = s.price, m = S.res.scrap, sc = S.crew.filter(c => c.scars.length);
  open('shop', `${head('Station', 'Tap to buy one')}${money('scrap', 'food', 'fuel', 'meds')}<div class="opts">${['food', 'fuel', 'meds'].map(r => opt('buy', r, { food: 'Food', fuel: 'Fuel', meds: 'Medicine' }[r], `${s[r]} left`, cost(P[r]), { off: !s[r] || m < P[r] })).join('')}${opt('buy', 'hull', 'Repair hull', `${Math.ceil(S.ship.hull)} of ${S.ship.max}, +10`, cost(P.hull), { off: m < P.hull || S.ship.hull >= S.ship.max })}
    ${sc.map(c => opt('buy', 'bionic:' + c.id, `Surgery for ${esc(c.name)}`, `Fixes: ${D.SCARS[c.scars[0]].n.toLowerCase()}`, cost(P.bionic), { off: m < P.bionic, img: portrait(c) })).join('')}</div>
    ${s.crew.length ? `<h3>Looking for work</h3>${s.crew.map((c, i) => `<div class="cand"><img alt="" src="${portrait(c, 128)}"><div><strong>${esc(c.name)}</strong><small>${D.BACKS[c.back].n}. ${traits(c)}</small></div><button data-a="buy" data-v="hire:${i}" ${m < P.hire || S.crew.length >= D.MAX_CREW ? 'disabled' : ''}>${cost(P.hire)}</button>${skills(c)}</div>`).join('')}` : ''}<button class="main" data-a="undock">Leave the station</button>`, 0, k);
}
const stamp = l => `Day ${Math.floor(l.t / 24) + 1}, ${Math.floor(l.t % 24)}:00`;
function logSheet() { open('log', `${head('Ship\'s log')}<div class="log">${[...S.log].reverse().map(l => `<div class="${l.kind}"><time>${stamp(l)}</time><span>${esc(l.text)}</span></div>`).join('')}</div>`, 1); }
function helpSheet() { open('help', `${head('How to play')}<div class="lines big">${[
  ['Your crew are people.', 'They eat, sleep, make friends, bear grudges and do the most useful job they can. The green bar is health, the yellow one is spirits. When spirits run out, so does patience.'],
  ['Keep them alive.', 'The wounded need treatment from someone who can Heal, best in a medbay with medicine. Untreated wounds bleed and get infected.'],
  ['Give orders when it matters.', 'Tap a person, then a room. They stay until you let them go. Under Jobs you set what each person does first, or never.'],
  ['Build the ship you want.', 'Tap any room to upgrade, move or replace it. Add compartments under Ship. Every room draws on the reactor.'],
  ['Fight.', 'Tap an enemy room to aim. Knock out shields, guns or boarding pods first. Volley fires everything at once, Brace halves damage, and Vent empties a room of air, which kills fires and stops boarders.'],
  ['Reach Haven.', 'Cross three sectors. Each jump costs one fuel, and each gate has a guardian. If the whole crew or the hull is lost, the voyage is over.']].map(([a, b]) => `<div><span><b style="white-space:normal">${a}</b> ${b}</span></div>`).join('')}</div>`, 1); }
function pauseSheet() { open('menu', `${head('Paused')}<div class="opts">${opt('help', '', 'How to play')}${opt('sound', '', `Sound ${prefs.sound ? 'on' : 'off'}`)}${opt('home', '', 'Save and leave')}${opt('abandon', '', 'Abandon this voyage', 'The ship and crew are lost for good')}</div>`); }
function overSheet() {
  store.del(KEY); const o = S.over, won = o.how === 'won'; if (S.stats.jumps > prefs.best) { prefs.best = S.stats.jumps; keep(); }
  open('over', `<h2>${won ? 'You reached Haven' : 'The voyage is over'}</h2><p class="big">${esc(o.text)}</p><div class="sum">${[['Days', o.day], ['Jumps', S.stats.jumps], ['Ships beaten', S.stats.wins], [won ? 'Came home' : 'Lost', won ? S.crew.length : S.lost.length]].map(([a, b]) => `<div><b>${b}</b><small>${a}</small></div>`).join('')}</div>
    ${S.lost.length ? `<h3>Remembered</h3><div class="dead">${S.lost.map(c => `<div><img alt="" src="${portrait({ ...c, id: c.n })}"><strong>${esc(c.name)}</strong><small>Day ${c.day}, ${c.cause ? c.cause.toLowerCase() : 'unknown'}</small></div>`).join('')}</div>` : ''}<button class="main" data-a="new">New voyage</button><button data-a="home" style="text-align:center">Main menu</button>`);
}

/* ---------- actions ---------- */
const later = () => { topSig = dockSig = ''; draw(); save(); };
const A = {
  continue: () => { const g = saved(); g ? start(g) : title(); }, new: () => { closeSheet(); hide('game', true); run = false; S = null; openSetup(); }, help: helpSheet, home: () => { save(); title(); },
  sound: () => { prefs.sound = !prefs.sound; setSound(prefs.sound); keep(); S ? pauseSheet() : title(); },
  abandon: v => { if (v !== 'yes') { open('menu', `${head('Abandon this voyage?', `The ${esc(S.ship.name)} and everyone aboard will be lost.`)}<div class="two"><button data-a="close">Keep flying</button><button data-a="abandon" data-v="yes" style="background:var(--red);color:#fff">Abandon</button></div>`); return; } store.del(KEY); title(); },
  hull: v => { setup.hull = v; drawSetup(); }, paint: v => { setup.paint = +v; drawSetup(); }, level: v => { setup.level = v; drawSetup(0); }, shipname: () => { setup.name = E.pick(setup.T, D.SHIPS.filter(n => n !== setup.name)); drawSetup(0); },
  next: () => { setup.step++; drawSetup(); }, back1: () => { if (setup.step-- === 0) { setup = null; title(); } else drawSetup(); },
  look: k => { const l = setup.cap.look, n = { skin: D.SKINS.length, hair: D.HAIRS.length, style: D.STYLES }[k]; l[k] = (l[k] + 1) % n; drawSetup(0); },
  back: v => { const o = setup.cap, c = E.makeCrew(setup.T, { cap: true, back: v, name: o.name, look: o.look }); Object.assign(o, { back: v, sk: c.sk, prio: c.prio }); drawSetup(0); },
  caproll: () => { const o = setup.cap, c = E.makeCrew(setup.T, { cap: true, back: o.back }); Object.assign(o, { name: c.name, look: c.look, traits: c.traits, sk: c.sk, prio: c.prio }); drawSetup(0); },
  reroll: v => { const c = E.makeCrew(setup.T, {}); setup.T.crew[+v + 1] = setup.mates[v] = c; drawSetup(); },
  launch: () => { const u = setup; start(E.newGame({ seed: Date.now() | 0, hull: u.hull, paint: u.paint, name: u.name.trim() || 'Second Wind', level: u.level, captain: u.cap, crew: u.mates })); play('jump'); save(); },
  speed: v => { speed = +v; hide('hint', true); draw(); }, pause: pauseSheet, close: () => { closeSheet(); later(); },
  gotit: () => { hide('hint', true); if (!speed) speed = was; draw(); },
  crew: v => { v = +v; ui.vent = false; ui.move = null; ui.extend = false; if (ui.sel === v) { ui.sel = null; crewSheet(v); } else ui.sel = v; draw(); }, who: () => { crewSheet(ui.sel); ui.sel = null; }, free: () => { const c = S.crew.find(c => c.id === ui.sel); if (c?.order != null) E.release(c); ui.sel = null; draw(); }, cancel: () => { ui.move = null; ui.extend = false; draw(); },
  jobs: () => jobsSheet(), prio: v => { const [i, j] = v.split(':'), c = S.crew.find(c => c.id === +i); c.prio[j] = (c.prio[j] + 1) % 3; if (c.task?.j === j && !c.prio[j]) c.task = null; c.think = 0; jobsSheet(1); },
  shipyard: () => shipSheet(), patch: () => { E.patch(S) && play('build'); shipSheet(1); }, repaint: v => { S.ship.paint = +v; shipSheet(1); }, extend: () => { closeSheet(); ui.extend = true; ui.sel = null; draw(); },
  room: v => roomSheet(+v), build: v => { const [i, m] = v.split(':'); if (E.build(S, +i, m)) { play('build'); closeSheet(); later(); } }, up: v => { if (E.upgrade(S, +v)) play('build'); roomSheet(+v, 1); }, toggle: v => { const c = S.ship.cells[v]; c.on = !c.on; E.power(S); roomSheet(+v, 1); }, moveroom: v => { closeSheet(); ui.move = +v; ui.sel = null; draw(); }, scrap: v => { E.scrapRoom(S, +v); closeSheet(); later(); },
  log: logSheet, map: () => { pickNode = null; mapSheet(); }, node: v => { pickNode = +v; mapSheet(); }, jump: () => { if (E.jump(S, pickNode)) { closeSheet(); speed ||= 1; later(); } }, drift: () => { E.drift(S); later(); }, guard: () => { E.startBattle(S, 'boss' + Math.min(3, S.sector + 1)); draw(); },
  shop: () => shopSheet(), buy: v => { const [k, a] = v.split(':'); if (E.buy(S, k, a == null ? undefined : +a)) play('build'); shopSheet(1); }, undock: () => { S.shop = null; closeSheet(); later(); },
  choose: v => { choose(S, +v); if (S.over) return overSheet(); if (S.event) eventSheet(); else closeSheet(); later(); },
  order: k => { if (S.cds[k] > 0) return; if (k === 'vent') { ui.vent = !ui.vent; if (ui.vent) feed({ text: 'Tap a room on your ship to vent it', kind: '' }); } else E.order(S, k); draw(); }, flee: () => { E.flee(S); draw(); },
};
document.addEventListener('click', e => { unlock(); if (e.target.id === 'sheet' && !['event', 'over'].includes(sheet)) return A.close(); const b = e.target.closest('[data-a]'); if (!b || b.disabled || !A[b.dataset.a]) return; play('tap'); A[b.dataset.a](b.dataset.v); });
document.addEventListener('input', e => { if (e.target.id === 'shipname') setup.name = e.target.value; if (e.target.id === 'capname') setup.cap.name = e.target.value.trim() || 'Captain'; });
document.addEventListener('gesturestart', e => e.preventDefault());
document.addEventListener('keydown', e => { if (e.target.tagName === 'INPUT') return; if (e.key === ' ' && run && !sheet && e.target.tagName !== 'BUTTON') { e.preventDefault(); A.speed(speed ? 0 : 1); } if (e.key === 'Escape' && sheet && !['event', 'over'].includes(sheet)) A.close(); if ((e.key === 'Enter' || e.key === ' ') && e.target.closest?.('g[data-a]')) { e.preventDefault(); A.node(e.target.dataset.v); } });
$('scene').addEventListener('pointerup', e => {
  if (!run || sheet) return; const r = $('scene').getBoundingClientRect(), h = view.hit(S, e.clientX - r.left, e.clientY - r.top); play('tap');
  if (h.foe != null) { S.target = h.foe; feed({ text: `Aiming at: ${D.ROOMS[S.enemy.cells[h.foe].m].toLowerCase()}`, kind: '' }); return; }
  if (h.cell == null) { ui.sel = null; return draw(); } const c = S.ship.cells[h.cell];
  if (ui.extend) { if (E.canExtend(S, h.cell) && E.extend(S, h.cell)) { play('build'); ui.extend = false; roomSheet(h.cell); later(); } return; }
  if (!c) { ui.sel = null; return draw(); }
  if (ui.move != null) { E.moveRoom(S, ui.move, h.cell); ui.move = null; play('build'); return later(); }
  if (ui.vent) { E.order(S, 'vent', h.cell); ui.vent = false; return draw(); }
  if (ui.sel != null) { const p = S.crew.find(c => c.id === ui.sel); if (p && E.assign(S, p, h.cell)) feed({ text: `${p.name} will hold the ${E.roomName(S, h.cell)}`, kind: '' }); ui.sel = null; return draw(); }
  if (h.crew) { ui.sel = h.crew.id; return draw(); } roomSheet(h.cell);
});

/* ---------- loop ---------- */
function effects(f) {
  view.event(S, f); if (f.k === 'say') feed(f); if (f.k === 'sound') { play(f.n); if (f.n === 'down') tip('down'); } if (f.k === 'hit') play(f.me ? 'hit' : 'ouch'); if (f.k === 'block') play('block'); if (f.k === 'shot') play('shot'); if (f.k === 'pod') { play('boom'); tip('board'); }
  if (f.k === 'battle') { speed = 1; ui.sel = null; ui.extend = false; ui.move = null; if (sheet && sheet !== 'event') closeSheet(); play('alert'); tip('battle'); } if (f.k === 'boom') { play('boom'); ui.enemyGone = 1; ui.vent = false; } if (f.k === 'shop') shopSheet(); if (f.k === 'over') { play(S.over.how === 'won' ? 'good' : 'boom'); setTimeout(() => S?.over && overSheet(), 1100); }
}
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(.1, (now - (last || now)) / 1000); last = now; const w = S || demo; if (!w) return;
  if (S && run && !sheet && speed) { acc += dt * speed; while (acc >= .05 && !S.event && !S.over && speed && !sheet) { acc -= .05; E.step(S, .05); const q = S.fx; S.fx = []; q.forEach(effects); } if (acc > .2) acc = 0; }
  else if (S) { const q = S.fx; S.fx = []; q.forEach(effects); } else { demo.crew.forEach(c => { c.food = c.rest = c.fun = 80; }); E.step(demo, dt); demo.fx = []; demo.log = []; }
  if (ui.enemyGone > 0) ui.enemyGone -= dt;
  if (S && run) { if (S.event && !sheet && !(ui.enemyGone > 0)) { eventSheet(); play(S.event.id === 'won' ? 'good' : 'tap'); } if ((tick += dt) > .2) { tick = 0; draw(); } if ((saveT += dt) > 4) { saveT = 0; if (!S.over) save(); } }
  else { const H = $('app').clientHeight; ui.box = setup ? { top: 50, bottom: ($('setup').querySelector('.panel')?.offsetHeight || 0) } : { top: H * .27, bottom: 200 }; }
  ui.speed = S ? (sheet ? 0 : speed) : 1; view.draw(w, dt, S ? ui : { ...ui, sel: null, extend: false, move: null, vent: false });
}
title(); requestAnimationFrame(frame);
if (/[?&]dev/.test(location.search)) window.__game = { get S() { return S; }, E, ui, start, set speed(v) { speed = v; } };
if ('serviceWorker' in navigator) {
  if (navigator.serviceWorker.controller) navigator.serviceWorker.addEventListener('controllerchange', () => { if (!$('title').hidden && !sheet) location.reload(); });
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
