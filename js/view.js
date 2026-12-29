// The scene: sky, both ships, the three shield lanes, shots and sparks.
import * as D from './data.js';
import * as E from './engine.js';
import * as A from './art.js';

const SKY = [['#1d1a42', '#4a2a63', '#a24a63'], ['#2d1230', '#7a2c3f', '#c96a45'], ['#0d1530', '#1c3a55', '#3f7f83'], ['#10302e', '#2b5f52', '#a7a25a']];
const BODY = { fight: ['#7fae7a', '#5a8a6b', '#cfe0a0'], start: ['#d98b5f', '#b3614e', '#f3c58d'], rocks: ['#7a7284', '#575064', '#a59cb0'], elite: ['#a8574a', '#7d3a3e', '#d98b5f'], station: ['#7b8fb5', '#55658f', '#c3d2e8'], wreck: ['#6a5a98', '#4d3f7c', '#9a86c9'], gate: ['#c9973f', '#8f5f2e', '#f3d58d'] };
const EL = k => D.ELEMENTS[k].c, SAFE = '#8ee0a4', HOT = '#ff8466';
export function makeView(cv) {
  const g = cv.getContext('2d'); let W = 0, H = 0, dpr = 1, sig = '', art = null, esig = '', eart = null, T = 0, shake = 0, cam = null, foe = null, fl = [], sp = [], pops = [], rays = [], flash = 0, boom = 0, guard = [0, 0, 0], gcol = ['', '', ''], kick = 0, warp = 0, rn = 0;
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, stars = Array.from({ length: 90 }, (_, i) => ({ x: Math.random(), y: Math.random(), z: .25 + (i % 3) * .35 })), PAD = .75;
  function size() { const w = cv.clientWidth, h = cv.clientHeight; dpr = Math.min(3, devicePixelRatio || 1); if (w === W && h === H) return; W = w; H = h; cv.width = W * dpr; cv.height = H * dpr; sig = esig = ''; cam = foe = null; }
  function layer(k, w, h, draw) { const c = document.createElement('canvas'); c.width = (w + PAD * 2) * k; c.height = (h + PAD * 2) * k; const x = c.getContext('2d'); x.scale(k, k); x.translate(PAD, PAD); draw(x); return c; }
  const laneX = l => W * (l * 2 + 1) / 6;
  function lay(S, ui) { // where the ship and the shield line go
    const used = S.cells.map((c, i) => c || ui.build && E.canGrow(S, i) ? i : -1).filter(i => i >= 0), r0 = Math.min(...used.map(E.row)), n = Math.max(...used.map(E.row)) - r0 + 1, top = ui.box.top, bot = H - ui.box.bottom, fight = !!S.fight, y0 = fight ? top + (bot - top) * .64 : top, k = Math.min((W - 30) / 3.3, (bot - y0) / (n + (fight ? .72 : 1.02)), 116);
    return { k, x: W / 2 - k * 1.5, y: y0 + (fight ? .66 * k : (bot - y0 - (n + .95) * k) / 2 + .7 * k) - r0 * k, line: y0 - 16, top };
  }
  function draw(S, dt, ui) {
    size(); if (!W) return; T += dt; g.setTransform(dpr, 0, 0, dpr, 0, 0); const F = S.fight, t = lay(S, ui); cam ||= { ...t }; const e = calm ? 1 : 1 - Math.pow(.002, dt); for (const k of ['k', 'x', 'y']) cam[k] += (t[k] - cam[k]) * e; cam.line = t.line; cam.top = t.top;
    const sky = SKY[Math.min(3, S.sector)], gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, sky[0]); gr.addColorStop(.6, sky[1]); gr.addColorStop(1, sky[2]); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    warp = Math.max(0, warp - dt); const fly = ui.title ? 1 : warp > 0 ? 3 : F ? .35 : .06; if (!calm && !ui.frozen) for (const s of stars) { s.y += dt * s.z * fly * .8; if (s.y > 1) { s.y -= 1; s.x = Math.random(); } }
    if (S.map) body(S.map.nodes[S.map.at]); g.fillStyle = '#fff3dc'; for (const s of stars) { g.globalAlpha = .25 + s.z * .7; g.fillRect(s.x * W, s.y * H, s.z * 1.8, s.z * 1.8 + (calm ? 0 : fly * s.z * 26)); } g.globalAlpha = 1;
    g.save(); if (shake > 0) { shake = Math.max(0, shake - dt * 3.2); if (!calm) g.translate((Math.random() - .5) * shake * 10, (Math.random() - .5) * shake * 10); }
    if (F && F.type !== 'rocks') enemy(S, F, dt); else if (!F) foe = null; ship(S, ui, dt); if (F) { lanes(S, F, ui, dt); bolts(F); } fx(dt); g.restore();
    if (flash > 0) { g.fillStyle = `rgba(255,240,215,${flash * .5})`; g.fillRect(0, 0, W, H); flash = Math.max(0, flash - dt * 2.4); }
  }
  function body(n) { const c = BODY[n.type], r = W * (n.type === 'fight' ? .6 : .42), x = n.id % 2 ? W * .02 : W * .98, y = H * (.26 + (n.id * 37 % 26) / 100);
    if (n.type === 'gate') { g.lineWidth = W * .07; g.strokeStyle = c[1]; g.beginPath(); g.ellipse(W / 2, H * .3, W * .46, W * .4, 0, 0, 7); g.stroke(); g.lineWidth = W * .02; g.strokeStyle = c[2]; g.beginPath(); g.ellipse(W / 2, H * .3, W * .435, W * .375, 0, 0, 7); g.stroke(); return; }
    g.fillStyle = c[0]; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.save(); g.clip(); g.fillStyle = c[1]; for (const k of [-.5, .05, .42]) { g.beginPath(); g.ellipse(x, y + r * k, r * 1.1, r * .13, .18, 0, 7); g.fill(); } g.fillStyle = '#120d2c70'; g.beginPath(); g.arc(x - r * .3, y - r * .28, r * 1.02, 0, 7); g.rect(x + r * 2, y - r * 2, -r * 4, r * 4); g.fill('evenodd'); g.restore(); }
  function ship(S, ui, dt) {
    const s2 = JSON.stringify([S.paint, S.cells.map(c => c && (c.p ? [c.p.k, c.p.lv] : 0)), dpr]); if (s2 !== sig) { sig = s2; art = layer(Math.ceil(116 * dpr), 3, D.ROWS, x => { A.hull(x, S.cells, D.PAINTS[S.paint]); A.rooms(x, S.cells); }); }
    const c = cam, F = S.fight; kick = Math.max(0, kick - dt * 6); g.save(); g.translate(0, (calm ? 0 : Math.sin(T * .9) * 1.6) + kick * 4); g.save(); g.translate(c.x, c.y); g.scale(c.k, c.k);
    S.cells.forEach((q, i) => { if (!q || S.cells[i + 3]) return; const x = i % 3, y = Math.floor(i / 3), l = (ui.title || warp > 0 ? .8 : .22) * (calm ? 1 : 1 + Math.sin(T * 31 + i) * .12); for (const k of [.32, .68]) { g.fillStyle = '#ffb35c'; g.beginPath(); g.ellipse(x + k, y + 1.17 + l * .4, .085, l * .62, 0, 0, 7); g.fill(); g.fillStyle = '#fff3cf'; g.beginPath(); g.ellipse(x + k, y + 1.17 + l * .2, .045, l * .34, 0, 0, 7); g.fill(); } }); g.restore();
    g.drawImage(art, c.x - PAD * c.k, c.y - PAD * c.k, (3 + PAD * 2) * c.k, (D.ROWS + PAD * 2) * c.k); g.translate(c.x, c.y); g.scale(c.k, c.k);
    // wires from each support to the guns it works on
    S.cells.forEach((q, i) => { if (!q?.p || !D.PARTS[q.p.k].near) return; for (const n of E.near(i)) { const o = S.cells[n]?.p; if (!o || !D.PARTS[o.k].gun) continue; const x = (i % 3 + n % 3) / 2 + .5, y = (Math.floor(i / 3) + Math.floor(n / 3)) / 2 + .5, v = Math.abs(n - i) === 3; g.fillStyle = '#1c1836'; g.beginPath(); g.roundRect(x - (v ? .1 : .13), y - (v ? .13 : .1), v ? .2 : .26, v ? .26 : .2, .06); g.fill(); g.fillStyle = `rgba(255,216,120,${calm ? 1 : .78 + Math.sin(T * 4 + i) * .22})`; g.beginPath(); g.roundRect(x - (v ? .055 : .09), y - (v ? .09 : .055), v ? .11 : .18, v ? .18 : .11, .04); g.fill(); } });
    if (F) F.guns.forEach(u => { const x = u.i % 3, y = Math.floor(u.i / 3); if (u.off > 0) { g.fillStyle = '#1c1836a8'; g.beginPath(); g.roundRect(x + .06, y + .06, .88, .88, .08); g.fill(); } else if (u.ready >= 0) { g.strokeStyle = EL(u.e); g.lineWidth = .1; g.beginPath(); g.roundRect(x + .06, y + .06, .88, .88, .1); g.stroke(); } });
    if (ui.build) { S.cells.forEach((q, i) => { const x = i % 3, y = Math.floor(i / 3), box = (a, b, w) => { g.lineWidth = w; g.strokeStyle = a; g.beginPath(); g.roundRect(x + .06, y + .06, .88, .88, .1); if (b) { g.fillStyle = b; g.fill(); } g.stroke(); };
        if (!q) { if (E.canGrow(S, i)) { g.setLineDash([.07, .06]); box(ui.grow === i ? '#ffe2a3' : '#ffe2a388', ui.grow === i ? '#ffe2a340' : '#ffe2a312', .025); g.setLineDash([]); g.fillStyle = ui.grow === i ? '#ffe2a3' : '#ffe2a3aa'; g.fillRect(x + .38, y + .485, .24, .03); g.fillRect(x + .485, y + .38, .03, .24); } return; }
        if (q.p && q.p.id === ui.sel) { box('#1c1836', '', .11); box('#ffe2a3', '', .06); } else if (ui.sel != null) { g.globalAlpha = .6 + (calm ? 0 : Math.sin(T * 5) * .25); box('#ffe2a3', '', .025); g.globalAlpha = 1; } }); }
    g.restore();
    if (ui.drag) { g.save(); g.translate(ui.drag.x - 40, ui.drag.y - 62); g.scale(80, 80); g.shadowColor = '#0008'; g.shadowBlur = 20; A.room(g, ui.drag.p); g.restore(); }
  }
  function enemy(S, F, dt) {
    const X = D.FOES[F.type], rows = X.cells.length / 3, top = cam.top + 76, room = (cam.line - top) * .64, k = Math.min(room / (rows + .5), W / 4.6, 92), to = { k, x: W / 2 - k * 1.5, y: top + Math.max(0, room - (rows + .5) * k) / 2 + .1 * k }; foe ||= { ...to, y: to.y - H * .5 }; const e = calm ? 1 : 1 - Math.pow(.02, dt); for (const q of ['k', 'x', 'y']) foe[q] += (to[q] - foe[q]) * e;
    if (F.done === 'won') { boom += dt; if (boom > .25) return; } else boom = 0;
    if (esig !== F.type) { esig = F.type; eart = layer(Math.ceil(92 * dpr), 3, rows, x => { A.hull(x, X.cells, X.col, -1); A.foeRooms(x, X.cells); }); }
    const c = foe; g.save(); g.translate(calm ? 0 : Math.sin(T * .6) * 5, calm ? 0 : Math.sin(T * .8 + 2) * 3); g.drawImage(eart, c.x - PAD * k, c.y - PAD * c.k, (3 + PAD * 2) * c.k, (rows + PAD * 2) * c.k); g.translate(c.x, c.y); g.scale(c.k, c.k);
    if (F.slow > 0) { g.fillStyle = '#4fa9e033'; g.beginPath(); g.roundRect(-.1, -.1, 3.2, rows + .2, .3); g.fill(); } if (F.burn > 0) for (let n = 0; n < 5; n++) flame(.4 + n * .55, rows * .5 + (n * 37 % 50) / 100, .2 * (calm ? 1 : 1 + Math.sin(T * 11 + n * 2) * .25));
    if (F.crack > 0) { g.strokeStyle = '#fff3dc'; g.lineWidth = .05; g.beginPath(); for (const x of [.5, 1.5, 2.4]) { g.moveTo(x, .1); g.lineTo(x + .25, .45); g.lineTo(x - .05, .8); g.lineTo(x + .22, 1.25); } g.stroke(); }
    if (F.stun > 0) { g.strokeStyle = '#d9c9ff'; g.lineWidth = .05; for (let n = 0; n < 3; n++) { g.beginPath(); let x = .2 + n, y = .2; g.moveTo(x, y); for (let j = 0; j < 4; j++) { x += (Math.random() - .4) * .4; y += rows / 5; g.lineTo(x, y); } g.stroke(); } }
    if (F.spot) { const x = F.spot.i % 3 + .5, y = Math.floor(F.spot.i / 3) + .5, r = .34 + (calm ? 0 : Math.sin(T * 14) * .05); g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.fillStyle = '#ffd23f'; g.beginPath(); g.arc(x, y, r * .72, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = .06; g.beginPath(); g.arc(x, y, .4 + Math.max(0, 1.15 - F.spot.t) * .7, 0, 7); g.stroke(); }
    if (F.sh > 0) { g.strokeStyle = `rgba(190,205,255,${.4 + .55 * F.sh / F.shMax})`; g.lineWidth = .045; g.beginPath(); g.ellipse(1.5, rows / 2 - .1, 1.95, rows / 2 + .62, 0, Math.PI * .12, Math.PI * .88); g.stroke(); g.fillStyle = 'rgba(160,185,255,.10)'; g.beginPath(); g.ellipse(1.5, rows / 2 - .1, 1.95, rows / 2 + .62, 0, 0, 7); g.fill(); }
    if (F.mark) { const r = .19; for (let n = 0; n < F.mark.n; n++) { const x = -.5, y = .25 + n * .5; g.fillStyle = '#1c1836'; g.beginPath(); g.arc(x, y, r + .05, 0, 7); g.fill(); g.fillStyle = EL(F.mark.e); g.beginPath(); g.moveTo(x, y); g.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + 6.283 * F.mark.t / 7); g.fill(); } }
    g.restore();
  }
  function flame(x, y, h) { g.fillStyle = '#ef5a2f'; g.beginPath(); g.moveTo(x - h * .42, y); g.quadraticCurveTo(x - h * .4, y - h * .6, x, y - h * 1.25); g.quadraticCurveTo(x + h * .45, y - h * .5, x + h * .42, y); g.quadraticCurveTo(x, y + h * .3, x - h * .42, y); g.fill(); g.fillStyle = '#ffd27a'; g.beginPath(); g.ellipse(x, y - h * .12, h * .2, h * .34, 0, 0, 7); g.fill(); }
  const src = (F, s) => { if (F.type === 'rocks') return [laneX(s.lane), cam.top - 40]; const c = foe || { x: W / 2, y: 100, k: 1 }; return [c.x + (s.from + .5) * c.k, c.y + D.FOES[F.type].cells.length / 3 * c.k]; };
  function lanes(S, F, ui, dt) {
    const y = cam.line, w = E.windows(S), pw = W / 3 - 14; for (let l = 0; l < 3; l++) { const x = laneX(l), a = guard[l] = Math.max(0, guard[l] - dt * 4), lock = F.lanes[l] > 0, held = F.held[l] && F.shots.some(s => s.lane === l && s.on);
      g.lineCap = 'round'; g.lineWidth = held ? 13 : 7 + a * 7; g.strokeStyle = held ? '#fff3dc' : a > 0 ? gcol[l] : lock ? '#ffffff30' : '#bcd4ff8c'; g.beginPath(); g.moveTo(x - pw / 2, y + 7); g.quadraticCurveTo(x, y - 9, x + pw / 2, y + 7); g.stroke(); }
    for (const s of F.shots) { const [sx, sy] = src(F, s), tx = laneX(s.lane), p = 1 - s.t / s.T, x = sx + (tx - sx) * Math.min(1, p * 1.35), X = Math.min(1, Math.max(0, p)), yy = sy + (y - sy) * X, col = s.k === 'e' ? SAFE : s.k === 'B' ? '#ffcf5a' : HOT;
      if (s.k === 'h') { const on = s.t <= 0; g.strokeStyle = on ? HOT : '#ff846655'; g.lineWidth = on ? 20 + Math.sin(T * 40) * 3 : 3 + p * 7; g.beginPath(); g.moveTo(sx, sy); g.lineTo(tx, s.on || !on ? y - 5 : cam.y + cam.k * .3); g.stroke(); if (on) { g.strokeStyle = '#fff3dc'; g.lineWidth = 8; g.stroke(); if (s.on && !calm) spark(tx, y - 6, 1, '#fff3dc', 120); } word(on || s.t < .5 ? 'Hold' : '', tx, y - 46, '#fff3dc'); }
      else if (s.k === 'e') { g.save(); g.translate(x, yy); g.rotate(Math.PI / 4 + T * 2); g.strokeStyle = '#1c1836'; g.lineWidth = 9; g.strokeRect(-10, -10, 20, 20); g.strokeStyle = SAFE; g.lineWidth = 5; g.strokeRect(-10, -10, 20, 20); g.restore(); }
      else if (F.type === 'rocks') { g.save(); g.translate(x, yy); g.rotate(T * 2 + s.id); g.fillStyle = '#1c1836'; rock(19); g.fillStyle = s.k === 'f' ? '#d98b5f' : '#b3a9c2'; rock(15); g.restore(); }
      else { const r = s.k === 'B' ? 17 : s.k === 'f' ? 9 : 11, q = Math.max(0, X - .13), bx = sx + (tx - sx) * Math.min(1, q * 1.35), by = sy + (y - sy) * q; g.strokeStyle = col + '70'; g.lineWidth = r * 1.5; g.beginPath(); g.moveTo(bx, by); g.lineTo(x, yy); g.stroke(); g.fillStyle = '#1c1836'; g.beginPath(); g.arc(x, yy, r + 3, 0, 7); g.fill(); g.fillStyle = col; g.beginPath(); g.arc(x, yy, r, 0, 7); g.fill(); g.fillStyle = '#fff3dc'; g.beginPath(); g.arc(x, yy, r * .45, 0, 7); g.fill(); }
      if (s.k !== 'e' && s.t > -.05 && s.t < .62) { const z = Math.max(0, s.t), ok = z <= w.block, par = z <= w.parry; g.strokeStyle = par ? '#ffe27a' : ok ? '#fff3dc' : '#fff3dc70'; g.lineWidth = par ? 6 : ok ? 4 : 2.5; g.beginPath(); g.arc(tx, y, 21 + z * 78, 0, 7); g.stroke(); } }
  }
  function rock(r) { g.beginPath(); for (let k = 0; k < 7; k++) { const a = k * .9, q = r * (.8 + (k * 5 % 4) * .1); g.lineTo(Math.cos(a) * q, Math.sin(a) * q); } g.fill(); }
  function bolts(F) { if (!foe || F.type === 'rocks') return; for (const b of F.bolts) { if (b.t > b.T) continue; const p = 1 - b.t / b.T, sx = cam.x + (b.i % 3 + .5) * cam.k, sy = cam.y + Math.floor(b.i / 3) * cam.k, rows = D.FOES[F.type].cells.length / 3, ex = foe.x + foe.k * 1.5 + Math.sin(b.i * 7 + b.n * 3) * foe.k * .7, ey = foe.y + foe.k * rows * .6, at = p => [sx + (ex - sx) * p + (b.k === 'missile' ? Math.sin(p * 3.14) * 46 : 0), sy + (ey - sy) * p], c = EL(b.e), w = b.grade === 'perfect' ? 8 : b.grade === 'quick' ? 6 : 4; g.lineCap = 'round'; g.strokeStyle = c + '60'; g.lineWidth = w * 2.4; g.beginPath(); g.moveTo(...at(Math.max(0, p - .3))); g.lineTo(...at(p)); g.stroke(); g.strokeStyle = c; g.lineWidth = w; g.stroke(); g.strokeStyle = '#fff3dc'; g.lineWidth = w * .35; g.stroke(); } }
  function spark(x, y, n, col, v = 100) { if (calm) n = Math.min(n, 3); for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, s = v * (.3 + Math.random()); sp.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, l: .45 + Math.random() * .4, r: 1.5 + Math.random() * 3, col }); } }
  const say = (s, x, y, col = '#fff3dc', z = 15, l = 1) => fl.push({ s, x: E.clamp(x, 44, W - 44), y, col, l, z }), pop = (x, y, r, col) => pops.push({ x, y, l: .45, r, col });
  function word(s, x, y, col, z = 17) { if (!s) return; g.textAlign = 'center'; g.font = `800 ${z}px Gabarito`; g.lineWidth = 5; g.lineJoin = 'round'; g.strokeStyle = '#1c1836'; g.strokeText(s, x, y); g.fillStyle = col; g.fillText(s, x, y); }
  function fx(dt) {
    for (const s of sp) { s.x += s.vx * dt; s.y += s.vy * dt; s.l -= dt; g.globalAlpha = Math.max(0, Math.min(1, s.l * 2)); g.fillStyle = s.col; g.beginPath(); g.arc(s.x, s.y, s.r, 0, 7); g.fill(); } sp = sp.filter(s => s.l > 0);
    for (const p of pops) { p.l -= dt; if (p.l > 0) { g.globalAlpha = p.l * 2.2; g.strokeStyle = p.col; g.lineWidth = 4; g.beginPath(); g.arc(p.x, p.y, (.45 - p.l) * p.r * 2.4 + 8, 0, 7); g.stroke(); } } pops = pops.filter(p => p.l > 0);
    for (const r of rays) { r.l -= dt; if (r.l > 0) { g.globalAlpha = r.l * 4; g.strokeStyle = r.col; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(...r.a); g.lineTo(...r.b); g.stroke(); } } rays = rays.filter(r => r.l > 0);
    for (const f of fl) { f.l -= dt; f.y -= dt * 26; g.globalAlpha = Math.max(0, Math.min(1, f.l * 2.5)); word(f.s, f.x, f.y, f.col, f.z); } fl = fl.filter(f => f.l > 0); g.globalAlpha = 1;
  }
  function event(S, f) {
    if (!cam) return; const fc = foe ? [foe.x + foe.k * 1.5, foe.y + foe.k] : [W / 2, H * .25], X = f.lane != null ? laneX(f.lane) : 0, Y = cam.line, glow = (c, v = 1) => { guard[f.lane] = v; gcol[f.lane] = c; }, cell = i => [cam.x + (i % 3 + .5) * cam.k, cam.y + (Math.floor(i / 3) + .5) * cam.k];
    switch (f.k) {
      case 'dmg': if (f.v > 0) say(f.shield ? `${f.v}` : `${f.v}`, fc[0] + (Math.random() - .5) * foe?.k * 2, fc[1] + (Math.random() - .5) * 30, f.shield ? '#bcd4ff' : f.e ? '#fff3dc' : '#ffe27a', f.big ? 24 : 17, .8); break;
      case 'hit': spark(...fc, f.grade === 'perfect' ? 16 : 7, EL(f.e), 130); if (f.grade === 'perfect') { pop(...fc, 40, EL(f.e)); shake = Math.max(shake, .3); } break;
      case 'fire': { const p = cell(f.i); spark(p[0], p[1] - cam.k * .5, 5, '#fff3dc', 60); kick = 1; if (f.grade === 'perfect') say('Perfect', p[0], p[1] - cam.k * .5, '#ffe27a', 19); else if (f.grade === 'quick') say('Quick', p[0], p[1] - cam.k * .5, '#fff3dc', 16); break; }
      case 'early': say('Too soon', cell(S.fight.guns[f.n].i)[0], cell(S.fight.guns[f.n].i)[1], '#ff9c86'); break;
      case 'link': { const p = cell(f.i); pop(...p, 26, '#a5e2d3'); break; }
      case 'react': say(`${f.n}!`, W / 2, fc[1] + 74 + (rn = (rn + 1) % 2) * 32, '#fff3dc', 29, 1.2); spark(...fc, 26, EL(f.a), 210); spark(...fc, 26, EL(f.b), 210); pop(...fc, 95, EL(f.a)); pop(...fc, 65, EL(f.b)); shake = Math.max(shake, .8); flash = Math.max(flash, .35); break;
      case 'parry': glow('#ffe27a', 1.4); say('Parry', X, Y - 24, '#ffe27a', 21); spark(X, Y, 16, '#ffe27a', 170); pop(X, Y, 46, '#ffe27a'); break;
      case 'block': glow('#bcd4ff'); say('Block', X, Y - 24, '#bcd4ff', 17); spark(X, Y, 7, '#bcd4ff'); break;
      case 'raise': glow('#ffffff60', .6); break; case 'soon': glow('#ff9c86', .7); say('Too soon', X, Y - 24, '#ff9c86', 15, .7); break;
      case 'short': glow(SAFE, 1.4); say('Shorted!', X, Y - 24, SAFE, 21); shake = 1; for (const u of S.fight.guns) spark(...cell(u.i), 8, SAFE); break;
      case 'passed': say('Let go', X, Y + 6, SAFE, 14, .6); break;
      case 'reflect': rays.push({ a: [X, Y], b: fc, col: '#cfe9f2', l: .25 }); break;
      case 'ouch': say('-' + f.v, X, Y + 34, '#ff9c86', 23); spark(X, Y + 40, 18, '#ffb35c', 150); shake = 1; break; case 'chip': say('-' + f.v, X + 32, Y + 14, '#ff9c86', 14, .7); break;
      case 'off': say('Gun hit', ...cell(f.i), '#ff9c86', 15); break; case 'spot': spark(...fc, 24, '#ffd23f', 200); say('Weak spot', fc[0], fc[1] - 20, '#ffd23f', 22); shake = .5; break;
      case 'broke': say('Shield down', fc[0], fc[1] + 44, '#bcd4ff', 20, 1.2); pop(...fc, 110, '#bcd4ff'); break; case 'boom': for (let i = 0; i < 5; i++) spark(fc[0] + (i - 2) * 26, fc[1], 24, ['#ffb35c', '#ef5a4f', '#fff3cf', '#a8574a', '#ffd27a'][i], 230); pop(...fc, 150, '#fff3cf'); shake = 1.5; flash = 1; break;
      case 'lost': for (const c of E.fitted(S)) spark(...cell(c.i), 16, '#ffb35c', 170); shake = 1.6; flash = 1; break; case 'warp': warp = .9; break; case 'fit': pop(...cell(f.i), 40, '#ffe2a3'); spark(...cell(f.i), 8, '#ffe2a3'); break;
    }
  }
  const cellAt = (x, y) => { if (!cam) return -1; const a = Math.floor((x - cam.x) / cam.k), b = Math.floor((y - cam.y) / cam.k); return a < 0 || a > 2 || b < 0 || b >= D.ROWS ? -1 : b * 3 + a; };
  return { draw, event, cellAt, spotHit: (S, x, y) => { const F = S.fight; if (!F?.spot || !foe) return false; return Math.hypot(foe.x + (F.spot.i % 3 + .5) * foe.k - x, foe.y + (Math.floor(F.spot.i / 3) + .5) * foe.k - y) < Math.max(48, foe.k * .8); }, lane: x => E.clamp(Math.floor(x / (W / 3)), 0, 2), line: () => cam?.line ?? 0 };
}
