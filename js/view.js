// The scene: sky, both ships, crew, shots and floating text.
import * as D from './data.js';
import * as E from './engine.js';
import * as A from './art.js';

const SKY = [['#1d1a42', '#4a2a63', '#a24a63'], ['#2d1230', '#7a2c3f', '#c96a45'], ['#0d1530', '#1c3a55', '#3f7f83'], ['#10302e', '#2b5f52', '#a7a25a']];
const BODY = { planet: ['#7fae7a', '#5a8a6b', '#cfe0a0'], start: ['#d98b5f', '#b3614e', '#f3c58d'], signal: ['#6a5a98', '#4d3f7c', '#9a86c9'], raid: ['#a8574a', '#7d3a3e', '#d98b5f'], station: ['#7b8fb5', '#55658f', '#c3d2e8'], wreck: ['#7a7284', '#575064', '#a59cb0'], gate: ['#c9973f', '#8f5f2e', '#f3d58d'] };
export function makeView(cv) {
  const g = cv.getContext('2d'); let W = 0, H = 0, dpr = 1, sig = '', art = null, esig = '', eart = null, T = 0, shake = 0, fly = 0, cam = null, ecam = null, fl = [], sparks = [], beams = [], pops = [], flash = 0, chats = [];
  const stars = Array.from({ length: 90 }, (_, i) => ({ x: Math.random(), y: Math.random(), z: .25 + (i % 3) * .35 }));
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  function size() { const r = cv.getBoundingClientRect(); dpr = Math.min(3, devicePixelRatio || 1); if (r.width === W && r.height === H && cv.width) return; W = r.width; H = r.height; cv.width = W * dpr; cv.height = H * dpr; sig = esig = ''; cam = null; }
  function layer(k, pad, w, h, draw) { const c = document.createElement('canvas'); c.width = (w + pad * 2) * k; c.height = (h + pad * 2) * k; const x = c.getContext('2d'); x.scale(k, k); x.translate(pad, pad); draw(x); return c; }
  const PAD = .75;
  function target(S, box, ui) {
    const bat = S.mode === 'battle' || ui.enemyGone > 0, used = S.ship.cells.map((c, i) => c || ui.extend && E.canExtend(S, i) ? i : -1).filter(i => i >= 0), r0 = Math.min(...used.map(E.row)), r1 = Math.max(...used.map(E.row)), n = r1 - r0 + 1, top = box.top, bot = H - box.bottom, mid = bat ? top + (bot - top) * .38 : top;
    const k = Math.min((W - 36) / 3.3, (bot - mid) / (n + 1.05), 118); return { k, x: W / 2 - k * 1.5, y: mid + (bot - mid - (n + .95) * k) / 2 + (.7 - r0) * k, mid, top };
  }
  const toWorld = (c, x, y) => [(x - c.x) / c.k, (y - c.y) / c.k];
  function draw(S, dt, ui) {
    size(); if (!W) return; T += dt; g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const t = target(S, ui.box, ui); if (!cam) cam = { ...t }; const e = calm ? 1 : 1 - Math.pow(.004, dt); for (const k of ['k', 'x', 'y']) cam[k] += (t[k] - cam[k]) * e;
    fly += ((S.mode === 'travel' ? 1 : S.mode === 'battle' ? .16 : .03) - fly) * Math.min(1, dt * 1.5);
    const sky = SKY[Math.min(3, S.sector)], gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, sky[0]); gr.addColorStop(.6, sky[1]); gr.addColorStop(1, sky[2]); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    if (!calm) for (const s of stars) { s.y += dt * s.z * fly * ui.speed * .9; if (s.y > 1) { s.y -= 1; s.x = Math.random(); } }
    if (S.map) { const n = S.map.nodes[S.map.at], off = S.mode === 'travel' ? 1 - S.travel.left / S.travel.total : 0, to = S.map.to != null ? S.map.nodes[S.map.to] : null; body(n, off * 1.5, S.sector); if (to && off > .55) body(to, (off - 1) * 2.6, S.sector); }
    for (const s of stars) { g.globalAlpha = .25 + s.z * .7; g.fillStyle = '#fff3dc'; const l = 1 + fly * s.z * 26; g.fillRect(s.x * W, s.y * H, s.z * 1.8, s.z * 1.8 + (calm ? 0 : l - 1)); } g.globalAlpha = 1;
    g.save(); if (shake > 0) { shake = Math.max(0, shake - dt * 3); if (!calm) g.translate((Math.random() - .5) * shake * 9, (Math.random() - .5) * shake * 9); }
    if (S.enemy) foe(S, ui, t, dt); else ecam = null;
    ship(S, ui, dt); shots(S); fx(dt); g.restore();
    if (flash > 0) { g.fillStyle = `rgba(255,240,215,${flash * .5})`; g.fillRect(0, 0, W, H); flash = Math.max(0, flash - dt * 2); }
  }
  function body(n, off, sec) { if (n.type === 'signal' && n.id % 2) return; const c = BODY[n.type] || BODY.signal, r = W * (n.type === 'planet' ? .62 : .4), x = n.id % 2 ? W * .02 : W * .98, y = H * (.24 + (n.id * 37 % 30) / 100) + off * H * 1.2; if (y - r > H || y + r < 0) return;
    if (n.type === 'gate') { g.lineWidth = W * .07; g.strokeStyle = c[1]; g.beginPath(); g.ellipse(W / 2, y - H * .06, W * .46, W * .4, 0, 0, 7); g.stroke(); g.lineWidth = W * .02; g.strokeStyle = c[2]; g.beginPath(); g.ellipse(W / 2, y - H * .06, W * .435, W * .375, 0, 0, 7); g.stroke(); return; }
    g.fillStyle = c[0]; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.save(); g.clip(); g.fillStyle = c[1]; for (const k of [-.5, .05, .42]) { g.beginPath(); g.ellipse(x, y + r * k, r * 1.1, r * .13, .18, 0, 7); g.fill(); } g.fillStyle = '#120d2c70'; g.beginPath(); g.arc(x - r * .3, y - r * .28, r * 1.02, 0, 7); g.rect(x + r * 2, y - r * 2, -r * 4, r * 4); g.fill('evenodd'); g.restore();
    if (n.type === 'station') { g.strokeStyle = c[2]; g.lineWidth = 5; g.beginPath(); g.ellipse(x, y, r * 1.35, r * .3, -.35, 0, 7); g.stroke(); } }
  const lay = (im, c, w, h, rot = 0) => g.drawImage(im, c.x - PAD * c.k, c.y - PAD * c.k, (w + PAD * 2) * c.k, (h + PAD * 2) * c.k);
  function ship(S, ui, dt) {
    const s2 = JSON.stringify([S.ship.paint, S.ship.cells.map(c => c && [c.m, c.lv]), Math.round(t0() * dpr)]); function t0() { return 118; }
    if (s2 !== sig) { sig = s2; art = layer(Math.ceil(118 * dpr), PAD, 3, D.ROWS, x => { A.hull(x, S.ship.cells, D.PAINTS[S.ship.paint]); A.rooms(x, S.ship); }); }
    const c = cam, bobY = calm ? 0 : Math.sin(T * .9) * 1.6; g.save(); g.translate(0, bobY);
    g.save(); g.translate(c.x, c.y); g.scale(c.k, c.k); // engine flames
    const on = E.lvl(S, 'reactor'); S.ship.cells.forEach((q, i) => { if (!q || S.ship.cells[i + 3]) return; const x = i % 3, y = Math.floor(i / 3), l = (.12 + fly * .75) * (calm ? 1 : 1 + Math.sin(T * 31 + i) * .12); if (!on) return; for (const k of [.32, .68]) { g.fillStyle = '#ffb35c'; g.beginPath(); g.ellipse(x + k, y + 1.17 + l * .4, .085, l * .62, 0, 0, 7); g.fill(); g.fillStyle = '#fff3cf'; g.beginPath(); g.ellipse(x + k, y + 1.17 + l * .2, .045, l * .34, 0, 0, 7); g.fill(); } }); g.restore();
    lay(art, c, 3, D.ROWS); g.translate(c.x, c.y); g.scale(c.k, c.k);
    if (ui.extend) S.ship.cells.forEach((q, i) => { if (E.canExtend(S, i)) { g.setLineDash([.07, .05]); g.lineWidth = .03; g.strokeStyle = '#ffe2a3'; g.fillStyle = '#ffe2a326'; g.beginPath(); g.roundRect(i % 3 + .08, Math.floor(i / 3) + .08, .84, .84, .1); g.fill(); g.stroke(); g.setLineDash([]); g.fillStyle = '#ffe2a3'; g.fillRect(i % 3 + .38, Math.floor(i / 3) + .485, .24, .03); g.fillRect(i % 3 + .485, Math.floor(i / 3) + .38, .03, .24); } });
    S.ship.cells.forEach((q, i) => { if (!q) return; const x = i % 3, y = Math.floor(i / 3), box = f => { g.fillStyle = f; g.beginPath(); g.roundRect(x + .06, y + .06, .88, .88, .06); g.fill(); };
      if (q.m && !q.pow && D.MODS[q.m].w) box('#1c18367a'); if (q.hp < 100) { const d = 1 - q.hp / 100; g.strokeStyle = `rgba(28,24,54,${.35 + d * .5})`; g.lineWidth = .025; g.beginPath(); for (let k = 0; k < Math.ceil(d * 6); k++) { const a = x + .2 + (k * 37 % 60) / 100, b = y + .16 + (k * 53 % 62) / 100; g.moveTo(a, b); g.lineTo(a + .09, b + .05); g.lineTo(a + .04, b + .1); g.lineTo(a + .13, b + .15); } g.stroke(); if (q.hp <= 25) box('#7a1f2a3d'); }
      if (q.air < 70) box(`rgba(38,60,130,${(70 - q.air) / 70 * .55})`);
      if (q.breach > 0) { g.fillStyle = '#0c0a20'; g.beginPath(); for (let k = 0; k < 9; k++) { const a = k / 9 * 6.28, r = k % 2 ? .1 : .19; g.lineTo(x + .74 + Math.cos(a) * r, y + .74 + Math.sin(a) * r); } g.fill(); g.strokeStyle = '#ffd9a0'; g.lineWidth = .02; g.stroke(); bar(x, y + .84, q.breach / 100, '#8fb0ff'); }
      if (q.fire > 0) for (let k = 0; k < 2 + q.fire / 16; k++) { const a = x + .17 + (k * 41 % 66) / 100, b = y + .4 + (k * 29 % 48) / 100, h = (.1 + q.fire / 480) * (calm ? 1 : 1 + Math.sin(T * 9 + k * 2) * .25); flame(a, b, h); }
      if (q.seal > 0) { g.strokeStyle = '#8fd0ff'; g.lineWidth = .04; g.strokeRect(x + .07, y + .07, .86, .86); }
      if (S.enemy && D.MODS[q.m]?.gun && E.isOn(q)) bar(x, y + .84, 1 - q.cd / D.GUNS[q.m].cd, '#f0b23e');
      if ((ui.sel || ui.vent || ui.move != null)) { g.strokeStyle = ui.vent ? '#8fd0ff' : '#ffe2a3'; g.lineWidth = .025; g.globalAlpha = .55 + (calm ? 0 : Math.sin(T * 5) * .25); g.beginPath(); g.roundRect(x + .05, y + .05, .9, .9, .07); g.stroke(); g.globalAlpha = 1; }
      if (ui.move === i) box('#ffe2a355'); });
    function bar(x, y, v, col) { g.fillStyle = '#1c1836'; g.beginPath(); g.roundRect(x + .14, y, .72, .08, .04); g.fill(); g.fillStyle = col; g.beginPath(); g.roundRect(x + .155, y + .015, .69 * Math.max(.06, Math.min(1, v)), .05, .025); g.fill(); }
    const folk = [...S.crew.map(c => ({ c })), ...S.foes.map(c => ({ c, foe: 1 }))].sort((a, b) => a.c.y - b.c.y), z = Math.max(.37, 27 / c.k);
    for (const { c: p, foe } of folk) { const mv = p.path.length > 0, lie = p.down || p.task?.k === 'sleep' && !mv || p.task?.k === 'heal' && !mv, w = mv && !calm ? Math.sin(T * 16) * .08 : 0; g.save(); g.translate(p.x, p.y);
      if (ui.sel === p.id && !foe) { g.strokeStyle = '#1c1836'; g.lineWidth = .07; g.beginPath(); g.ellipse(0, z * .4, .17, .09, 0, 0, 7); g.stroke(); g.strokeStyle = '#ffe2a3'; g.lineWidth = .035; g.stroke(); }
      if (lie) g.rotate(-1.35); g.scale(z, z); A.person(g, p.look, foe ? '#6b3a45' : A.suit(p), { bob: w, cap: p.cap, asleep: lie, face: mv ? p.face : 0, mask: foe }); g.restore();
      const h = foe ? p.hp / p.max : E.hp(p) / 100; if (h < .97 && (S.enemy || h < .7 || foe)) { g.fillStyle = '#1c1836'; g.fillRect(p.x - .13, p.y - z * .62, .26, .045); g.fillStyle = foe ? '#d99a5f' : h > .5 ? '#8bcf7a' : '#ef5a4f'; g.fillRect(p.x - .125, p.y - z * .62 + .008, .25 * h, .029); }
      if (p.brk) mark(p, z, '!', '#ef5a4f'); else if (!foe && lie && !p.down && p.task.k === 'sleep' && !calm) { g.fillStyle = '#1c1836'; g.font = '700 .11px Gabarito'; g.globalAlpha = .6; text('z', p.x + .1 + Math.sin(T * 2) * .02, p.y - .2 - (T * .1 + p.id * .3) % .12); g.globalAlpha = 1; } }
    if (S.enemy && S.ship.shield > 0) { g.lineWidth = .022; const us = S.ship.cells.map((c, i) => c ? Math.floor(i / 3) : -1).filter(i => i >= 0), a = Math.min(...us), b = Math.max(...us) + 1; for (let k = 0; k < S.ship.shield; k++) { g.strokeStyle = `rgba(160,200,255,${.9 - k * .2})`; g.beginPath(); g.ellipse(1.5, (a + b) / 2, 1.85 + k * .08, (b - a) / 2 + .75 + k * .08, 0, Math.PI * 1.12, Math.PI * 1.88); g.stroke(); } }
    g.restore();
  }
  function text(s, x, y) { g.save(); g.translate(x, y); g.scale(.01, .01); g.font = g.font.replace(/[\d.]+px/, m => parseFloat(m) * 100 + 'px'); g.textAlign = 'center'; g.fillText(s, 0, 0); g.restore(); }
  function mark(p, z, s, col) { g.fillStyle = col; g.beginPath(); g.arc(p.x + .13, p.y - z * .55, .075, 0, 7); g.fill(); g.fillStyle = '#fff'; g.font = '800 .12px Gabarito'; text(s, p.x + .13, p.y - z * .55 + .042); }
  function flame(x, y, h) { g.fillStyle = '#ef5a2f'; g.beginPath(); g.moveTo(x - h * .42, y); g.quadraticCurveTo(x - h * .4, y - h * .6, x, y - h * 1.25); g.quadraticCurveTo(x + h * .45, y - h * .5, x + h * .42, y); g.quadraticCurveTo(x, y + h * .3, x - h * .42, y); g.fill(); g.fillStyle = '#ffd27a'; g.beginPath(); g.ellipse(x, y - h * .12, h * .2, h * .34, 0, 0, 7); g.fill(); }
  function foe(S, ui, t, dt) {
    const F = D.FOES[S.enemy.type], rows = S.enemy.cells.length / 3, top = t.top + 62, k = Math.min((t.mid - top) / (rows + .85), W / 5.2, 84), to = { k, x: W / 2 - k * 1.5, y: top + (t.mid - top) / 2 - rows / 2 * k - k * .1 };
    if (!ecam) ecam = { ...to, y: to.y - H * .5 }; const e = calm ? 1 : 1 - Math.pow(.03, dt); for (const q of ['k', 'x', 'y']) ecam[q] += (to[q] - ecam[q]) * e;
    if (esig !== S.enemy.type) { esig = S.enemy.type; eart = layer(Math.ceil(84 * dpr), PAD, 3, rows, x => { A.hull(x, S.enemy.cells, F.col, -1); A.foeRooms(x, S.enemy.cells); }); }
    const c = ecam; g.save(); g.translate(0, calm ? 0 : Math.sin(T * .7 + 2) * 2); lay(eart, c, 3, rows); g.translate(c.x, c.y); g.scale(c.k, c.k);
    S.enemy.cells.forEach((q, i) => { if (!q) return; const x = i % 3, y = Math.floor(i / 3); if (q.hp < 99) { g.fillStyle = q.hp <= 25 ? '#1c1836b8' : `rgba(28,24,54,${(100 - q.hp) / 220})`; g.beginPath(); g.roundRect(x + .07, y + .07, .86, .86, .07); g.fill(); g.fillStyle = '#1c1836'; g.fillRect(x + .16, y + .8, .68, .08); g.fillStyle = q.hp <= 25 ? '#ef5a4f' : '#ffe2a3'; g.fillRect(x + .175, y + .815, .65 * q.hp / 100, .05); } if (q.fire > 0) { flame(x + .35, y + .6, .22); flame(x + .62, y + .7, .17); }
      if (S.target === i) { g.strokeStyle = '#1c1836'; g.lineWidth = .09; const r = () => { g.beginPath(); for (const [a, b, s, u] of [[.04, .04, 1, 1], [.96, .04, -1, 1], [.04, .96, 1, -1], [.96, .96, -1, -1]]) { g.moveTo(x + a + s * .24, y + b); g.lineTo(x + a, y + b); g.lineTo(x + a, y + b + u * .24); } g.stroke(); }; r(); g.strokeStyle = '#ffe2a3'; g.lineWidth = .05; r(); } });
    for (let n = 0; n < S.enemy.shield; n++) { g.strokeStyle = `rgba(255,190,170,${.9 - n * .2})`; g.lineWidth = .028; g.beginPath(); g.ellipse(1.5, rows / 2, 1.85 + n * .09, rows / 2 + .62 + n * .09, 0, Math.PI * .14, Math.PI * .86); g.stroke(); } g.restore();
  }
  const pos = (mine, i) => { const c = mine ? cam : ecam; return c ? [c.x + (i % 3 + .5) * c.k, c.y + (Math.floor(i / 3) + .5) * c.k] : [W / 2, 0]; };
  const SHOT = { laser: ['#ff7a5c', 4], ion: ['#7fdcff', 6], rail: ['#ffd27a', 5], missile: ['#fff3dc', 6] };
  function shots(S) { if (S.mode !== 'battle') return; for (const s of S.shots) { if (s.p < 0) continue; const a = pos(s.me, s.from), b = pos(!s.me, s.to), at = p => [a[0] + (b[0] - a[0]) * p + (s.g === 'missile' ? Math.sin(p * 3.14) * 34 : 0), a[1] + (b[1] - a[1]) * p], p = at(s.p), q = at(Math.max(0, s.p - (s.g === 'rail' ? .2 : .09))); g.lineCap = 'round'; g.strokeStyle = SHOT[s.g][0] + '66'; g.lineWidth = SHOT[s.g][1] * 2; g.beginPath(); g.moveTo(...q); g.lineTo(...p); g.stroke(); g.strokeStyle = s.g === 'missile' ? '#fff3dc' : SHOT[s.g][0]; g.lineWidth = SHOT[s.g][1]; g.stroke(); } }
  function burst(x, y, n, col, v = 90) { if (calm) n = Math.min(n, 4); for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, s = v * (.3 + Math.random()); sparks.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, l: .5 + Math.random() * .4, r: 1.5 + Math.random() * 3, col }); } }
  const float = (s, x, y, col = '#fff3dc', big) => fl.push({ s, x, y, col, l: 1.1, big });
  function fx(dt) {
    for (const b of beams) { g.globalAlpha = Math.max(0, b.l / .16); g.strokeStyle = b.foe ? '#ff8a6a' : '#fff0b0'; g.lineWidth = 2; g.beginPath(); g.moveTo(cam.x + b.a[0] * cam.k, cam.y + b.a[1] * cam.k); g.lineTo(cam.x + b.b[0] * cam.k, cam.y + b.b[1] * cam.k); g.stroke(); b.l -= dt; } beams = beams.filter(b => b.l > 0);
    for (const s of sparks) { s.x += s.vx * dt; s.y += s.vy * dt; s.l -= dt; g.globalAlpha = Math.max(0, Math.min(1, s.l * 2)); g.fillStyle = s.col; g.beginPath(); g.arc(s.x, s.y, s.r, 0, 7); g.fill(); } sparks = sparks.filter(s => s.l > 0);
    for (const p of pops) { p.l -= dt; if (p.l > 0) { g.globalAlpha = p.l * 2; g.strokeStyle = p.col; g.lineWidth = 3; g.beginPath(); g.arc(p.x, p.y, (0.5 - p.l) * p.r * 2 + 6, 0, 7); g.stroke(); } } pops = pops.filter(p => p.l > 0);
    for (const c of chats) { c.l -= dt; const x = cam.x + c.c.x * cam.k, y = cam.y + c.c.y * cam.k - 24; g.globalAlpha = Math.min(1, c.l * 2); g.fillStyle = '#fff7e8'; g.beginPath(); g.roundRect(x, y - 13, 20, 14, 6); g.fill(); g.beginPath(); g.moveTo(x + 3, y); g.lineTo(x + 1, y + 5); g.lineTo(x + 9, y); g.fill(); g.fillStyle = c.ok ? '#3f9f95' : '#ef5a4f'; for (const k of [5, 10, 15]) { g.beginPath(); g.arc(x + k, y - 6, 1.7, 0, 7); g.fill(); } } chats = chats.filter(c => c.l > 0);
    g.textAlign = 'center'; for (const f of fl) { f.l -= dt; f.y -= dt * 22; g.globalAlpha = Math.max(0, Math.min(1, f.l * 2)); g.font = `800 ${f.big ? 21 : 14}px Gabarito`; g.lineWidth = 4; g.lineJoin = 'round'; g.strokeStyle = '#1c1836'; g.strokeText(f.s, f.x, f.y); g.fillStyle = f.col; g.fillText(f.s, f.x, f.y); } fl = fl.filter(f => f.l > 0); g.globalAlpha = 1;
  }
  function event(S, f) {
    if (!cam) return; const crew = id => S.crew.find(c => c.id === id), P = c => [cam.x + c.x * cam.k, cam.y + c.y * cam.k - 18];
    if (f.k === 'hit') { const p = pos(!f.me, f.to); burst(...p, 14, '#ffb35c'); burst(...p, 6, '#fff3cf'); pops.push({ x: p[0], y: p[1], l: .5, r: 34, col: '#ffd27a' }); if (f.v) float('-' + f.v, p[0], p[1] - 8, f.me ? '#fff3dc' : '#ff9c86', 1); shake = Math.max(shake, f.me ? .25 : .8); }
    if (f.k === 'block') { const p = pos(!f.me, f.to); pops.push({ x: p[0], y: p[1], l: .5, r: 44, col: '#a9c8ff' }); float('Blocked', p[0], p[1], '#bcd4ff'); }
    if (f.k === 'miss') { const p = pos(!f.me, f.to); float('Miss', p[0] + 20, p[1], '#d8cfe6'); }
    if (f.k === 'hurt') { const c = crew(f.id); if (c) { const p = P(c); float('-' + f.v, p[0], p[1], '#ff9c86'); } }
    if (f.k === 'float') { const c = crew(f.id); if (c) float(f.text, ...P(c), '#d8f0b8'); }
    if (f.k === 'chat') { const c = crew(f.id); if (c && chats.length < 3) chats.push({ c, ok: f.ok, l: 1.6 }); }
    if (f.k === 'shot') beams.push({ ...f, l: .16 }); if (f.k === 'pod') { const p = pos(1, f.to); burst(...p, 18, '#a9c07a'); shake = 1; }
    if (f.k === 'boom' && ecam) { const x = ecam.x + ecam.k * 1.5, y = ecam.y + ecam.k; for (let i = 0; i < 4; i++) burst(x + (i - 1.5) * 26, y, 22, ['#ffb35c', '#ef5a4f', '#fff3cf', '#a8574a'][i], 170); shake = 1.4; flash = 1; }
  }
  function hit(S, x, y) {
    if (S.enemy && ecam) { const [a, b] = toWorld(ecam, x, y), i = Math.floor(b) * 3 + Math.floor(a); if (a >= 0 && a < 3 && b >= 0 && S.enemy.cells[i]) return { foe: i }; }
    const [a, b] = toWorld(cam, x, y); if (a < -.1 || a > 3.1 || b < 0 || b >= D.ROWS) return {}; const i = Math.floor(b) * 3 + Math.max(0, Math.min(2, Math.floor(a)));
    const near = S.crew.map(c => ({ c, d: Math.hypot(c.x - a, c.y - b) * cam.k })).sort((p, q) => p.d - q.d)[0]; return { cell: i, crew: near && near.d < 20 ? near.c : null };
  }
  return { draw, event, hit };
}
