// Everything drawn by hand: people, rooms and ships. Units are one compartment = 1.
import * as D from './data.js';
export const INK = '#1c1836', CREAM = '#fbf1dd';
const SUITS = ['#2f9c95', '#5d7fd6', '#c65b8c', '#8a9a4b', '#b9683a', '#7663b5'];
export function shade(hex, k) { const n = parseInt(hex.slice(1), 16), f = v => Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k); return `rgb(${f(n >> 16)},${f(n >> 8 & 255)},${f(n & 255)})`; }
export const suit = c => c.cap ? '#f0b23e' : SUITS[c.id % SUITS.length];
const rr = (g, x, y, w, h, r, f) => { g.beginPath(); g.roundRect(x, y, w, h, r); if (f) { g.fillStyle = f; g.fill(); } };
const ci = (g, x, y, r, f) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = f; g.fill(); };

/* A person about 1 unit tall, centred on their belt. */
export function person(g, look, body, o = {}) {
  const skin = D.SKINS[look.skin], hair = D.HAIRS[look.hair], b = o.bob || 0;
  if (!o.bust) { ci(g, 0, .47, .2, '#1c183633'); rr(g, -.15, .24, .12, .24 - Math.max(0, b), .05, INK); rr(g, .03, .24, .12, .24 + Math.min(0, b), .05, INK); }
  rr(g, -.22, -.06, .44, .4, .14, body); g.save(); g.clip(); g.fillStyle = '#1c183630'; g.fillRect(.06, -.1, .2, .5); g.fillStyle = '#ffffffc0'; g.fillRect(-.22, .08, .44, .045); g.restore();
  rr(g, -.29, -.02 + b * .5, .1, .25, .05, body); rr(g, .19, -.02 - b * .5, .1, .25, .05, body);
  const s = look.style; if (s === 1) rr(g, -.24, -.42, .48, .44, .16, hair); if (s === 4) ci(g, 0, -.52, .11, hair); if (s === 5) { ci(g, -.22, -.3, .1, hair); ci(g, .22, -.3, .1, hair); }
  ci(g, 0, -.22, .21, skin); g.save(); g.beginPath(); g.arc(0, -.22, .21, 0, 7); g.clip(); g.fillStyle = '#1c183618'; g.fillRect(.09, -.45, .2, .5); g.restore();
  g.fillStyle = hair; g.beginPath();
  if (s === 0) { g.arc(0, -.24, .225, Math.PI * .98, Math.PI * 2.02); g.quadraticCurveTo(.08, -.3, -.06, -.33); g.quadraticCurveTo(-.16, -.3, -.225, -.22); }
  else if (s === 1) { g.arc(0, -.24, .235, Math.PI, 0); g.quadraticCurveTo(0, -.36, -.235, -.24); }
  else if (s === 2) { g.arc(0, -.25, .22, Math.PI * 1.08, Math.PI * 1.92); }
  else if (s === 3) { for (let a = -3; a <= 3; a++) g.arc(a * .066, -.4 + Math.abs(a) * .025, .075, 0, 7); }
  else { g.arc(0, -.24, .225, Math.PI, 0); g.quadraticCurveTo(0, -.31, -.225, -.24); }
  g.fill();
  if (o.asleep) { g.strokeStyle = INK; g.lineWidth = .025; g.beginPath(); g.moveTo(-.11, -.19); g.lineTo(-.04, -.19); g.moveTo(.04, -.19); g.lineTo(.11, -.19); g.stroke(); }
  else { const f = (o.face || 0) * .03; ci(g, -.075 + f, -.2, .025, INK); ci(g, .075 + f, -.2, .025, INK); if (o.bust) { g.strokeStyle = INK; g.lineWidth = .022; g.lineCap = 'round'; g.beginPath(); const m = o.mood ?? 60; if (m > 40) g.arc(0, -.15, .05, .3, Math.PI - .3); else g.arc(0, -.07, .05, Math.PI + .4, -.4); g.stroke(); } }
  if (o.mask) { rr(g, -.21, -.2, .42, .16, .05, '#3a2438'); }
  if (o.cap) { g.fillStyle = '#23305e'; g.beginPath(); g.roundRect(-.21, -.47, .42, .13, .05); g.fill(); rr(g, -.24, -.36, .48, .05, .02, '#111a3c'); ci(g, 0, -.41, .035, '#f0b23e'); }
}
const cache = {};
export function portrait(c, sz = 96) {
  const m = c.mood == null ? 60 : c.mood > 40 ? 60 : 20, k = [c.look.skin, c.look.hair, c.look.style, suit(c), c.cap, m, sz].join(); if (cache[k]) return cache[k];
  const e = document.createElement('canvas'); e.width = e.height = sz; const g = e.getContext('2d'); g.scale(sz, sz); g.translate(.5, .74); g.scale(1.18, 1.18); person(g, c.look, suit(c), { bust: 1, cap: c.cap, mood: m }); return cache[k] = e.toDataURL();
}

/* ---------- rooms: each draws into a 1×1 box ---------- */
const FLOOR = { bridge: '#cfe0e6', reactor: '#f3cf9b', life: '#cfe9d8', shield: '#cdd6f3', quarters: '#ecd3c0', galley: '#f7dfae', garden: '#cfe0ae', med: '#f6f4ee', lounge: '#eec9c1', shop: '#dfd3bd', armory: '#d3c9c9', laser: '#d5d0de', ion: '#d5d0de', rail: '#d5d0de', missile: '#d5d0de', '': '#8d86a3' };
const R = {
  '': g => { g.strokeStyle = '#1c183626'; g.lineWidth = .02; for (let i = 0; i < 3; i++) { g.strokeRect(.2 + i * .06, .2 + i * .06, .6 - i * .12, .6 - i * .12); } rr(g, .3, .62, .16, .14, .02, '#b98d5b'); rr(g, .5, .58, .2, .18, .02, '#a87b4b'); },
  bridge: g => { rr(g, .12, .1, .76, .13, .05, INK); rr(g, .16, .125, .68, .07, .03, '#7fd3e6'); rr(g, .2, .26, .6, .11, .05, '#4a5b86'); ci(g, .36, .315, .025, '#ef6a4f'); ci(g, .44, .315, .025, '#f0b23e'); rr(g, .54, .295, .18, .04, .02, '#7fd3e6'); rr(g, .22, .44, .16, .14, .05, '#33406b'); rr(g, .62, .44, .16, .14, .05, '#33406b'); },
  reactor: g => { ci(g, .5, .45, .27, '#7c4a34'); ci(g, .5, .45, .21, '#ef6a4f'); ci(g, .5, .45, .13, '#ffd27a'); ci(g, .5, .45, .06, '#fff6df'); for (const x of [.1, .8]) { rr(g, x, .2, .1, .5, .04, '#a8633d'); rr(g, x, .3, .1, .03, 0, '#7c4a34'); rr(g, x, .5, .1, .03, 0, '#7c4a34'); } },
  life: g => { for (const x of [.14, .4, .66]) { rr(g, x, .12, .2, .42, .09, '#3f9f95'); rr(g, x + .035, .16, .05, .32, .025, '#a5e2d3'); rr(g, x + .06, .54, .08, .08, 0, '#2a6b66'); } rr(g, .14, .6, .72, .05, .02, '#2a6b66'); },
  shield: g => { g.strokeStyle = '#5d7fd6'; g.lineWidth = .05; for (const r of [.28, .19]) { g.beginPath(); g.arc(.5, .52, r, Math.PI * 1.05, Math.PI * 1.95); g.stroke(); } rr(g, .4, .45, .2, .22, .05, '#33406b'); ci(g, .5, .45, .09, '#8fb0ff'); ci(g, .47, .42, .03, '#fff'); },
  quarters: (g, lv) => { const n = Math.min(4, lv + 1); for (let i = 0; i < n; i++) { const x = n < 4 ? .1 + i * (.8 / n) + .02 : .09 + i * .21, w = Math.min(.24, .8 / n - .04); rr(g, x, .1, w, .46, .05, '#8b5a4a'); rr(g, x + .02, .12, w - .04, .12, .03, '#fff7e8'); rr(g, x + .02, .24, w - .04, .3, .03, ['#5d7fd6', '#3f9f95', '#c65b8c', '#f0b23e'][i]); } },
  galley: g => { rr(g, .1, .1, .8, .17, .03, '#a8633d'); ci(g, .26, .18, .055, INK); ci(g, .42, .18, .055, INK); ci(g, .26, .17, .035, '#ef6a4f'); rr(g, .6, .12, .22, .1, .02, '#dfe7ea'); ci(g, .5, .55, .19, '#1c183622'); ci(g, .5, .53, .19, '#c98a55'); ci(g, .43, .5, .05, '#fff7e8'); ci(g, .57, .55, .05, '#fff7e8'); ci(g, .57, .55, .025, '#ef6a4f'); },
  garden: (g, lv) => { for (const y of [.12, .42]) { rr(g, .1, y, .8, .2, .04, '#7a5138'); for (let i = 0; i < 4; i++) { const x = .2 + i * .2; ci(g, x, y + .06, .075, '#5c8a3a'); ci(g, x - .03, y + .02, .05, '#83b04a'); if ((i + lv) % 2) ci(g, x + .03, y + .07, .025, '#ef6a4f'); } } },
  med: (g, lv) => { for (let i = 0; i < Math.min(3, lv + 1); i++) { const x = .1 + i * .28; rr(g, x, .28, .22, .4, .05, '#9fb6bd'); rr(g, x + .02, .3, .18, .1, .03, '#fff'); rr(g, x + .02, .42, .18, .24, .03, '#bfe3df'); } rr(g, .62, .08, .26, .15, .03, '#dfe7ea'); rr(g, .73, .1, .04, .11, 0, '#ef6a4f'); rr(g, .695, .135, .11, .04, 0, '#ef6a4f'); },
  lounge: g => { ci(g, .5, .5, .3, '#d99a8e'); rr(g, .12, .12, .56, .17, .07, '#b34d5e'); rr(g, .16, .2, .22, .1, .04, '#d06b78'); rr(g, .41, .2, .22, .1, .04, '#d06b78'); ci(g, .8, .19, .08, '#5c8a3a'); ci(g, .78, .16, .05, '#83b04a'); rr(g, .36, .46, .28, .14, .06, '#8b5a4a'); ci(g, .45, .52, .03, '#fff7e8'); },
  shop: g => { rr(g, .1, .1, .8, .16, .03, '#8b6a44'); rr(g, .16, .13, .14, .04, .01, '#dfe7ea'); rr(g, .36, .12, .06, .1, .01, '#ef6a4f'); rr(g, .5, .13, .3, .03, .01, INK); rr(g, .6, .42, .24, .24, .04, '#4a5b86'); ci(g, .72, .54, .07, '#f0b23e'); ci(g, .72, .54, .03, INK); rr(g, .14, .52, .18, .15, .02, '#b98d5b'); },
  armory: g => { rr(g, .1, .1, .8, .3, .03, '#6b5a5f'); for (const x of [.18, .36, .54]) { rr(g, x, .14, .04, .2, .01, INK); rr(g, x, .15, .1, .05, .01, INK); } rr(g, .7, .14, .14, .2, .04, '#5d7fd6'); rr(g, .16, .52, .26, .15, .02, '#5f7044'); },
  laser: g => gun(g, '#ef6a4f', [.42, .54]), ion: g => { gun(g, '#5fc4e8', [.5]); g.strokeStyle = '#5fc4e8'; g.lineWidth = .025; for (const y of [.14, .2, .26]) { g.beginPath(); g.ellipse(.5, y, .1, .03, 0, 0, 7); g.stroke(); } },
  rail: g => { gun(g, '#f0b23e', []); rr(g, .38, -.02, .07, .5, .01, '#4a4563'); rr(g, .55, -.02, .07, .5, .01, '#4a4563'); rr(g, .47, .06, .06, .3, .02, '#f0b23e'); },
  missile: g => { rr(g, .16, .12, .68, .4, .05, '#4a4563'); for (const x of [.27, .5, .73]) { rr(g, x - .06, .16, .12, .3, .05, INK); rr(g, x - .04, .2, .08, .26, .03, '#fff7e8'); g.fillStyle = '#ef6a4f'; g.beginPath(); g.moveTo(x - .04, .24); g.quadraticCurveTo(x, .13, x + .04, .24); g.fill(); } },
};
function gun(g, c, xs) { ci(g, .5, .42, .24, '#4a4563'); ci(g, .5, .42, .16, '#67618a'); rr(g, .43, .36, .14, .12, .04, c); for (const x of xs) { rr(g, x, -.04, .05, .4, .02, INK); rr(g, x, -.04, .05, .06, .01, c); } }

const FOE_ROOM = { engine: '#d9a26a', core: '#d97a6a', shield: '#8fa5dc', pods: '#a9c07a', laser: '#c9c3d6', ion: '#c9c3d6', rail: '#c9c3d6', missile: '#c9c3d6' };

/* hull silhouette for a set of compartments. dir 1 = nose up, -1 = nose down */
export function hull(g, cells, paint, dir = 1) {
  const has = (r, c) => c >= 0 && c < 3 && r >= 0 && cells[r * 3 + c], rows = Math.ceil(cells.length / 3), dark = shade(paint, -.42), lite = shade(paint, .28), f = [];
  g.save(); if (dir < 0) { g.translate(0, rows); g.scale(1, -1); }
  const each = fn => cells.forEach((c, i) => c && fn(dir < 0 ? rows - 1 - Math.floor(i / 3) : Math.floor(i / 3), i % 3)), H = (r, c) => has(dir < 0 ? rows - 1 - r : r, c);
  each((r, c) => { // engines, fins and noses go under the body
    if (!H(r + 1, c)) { rr(g, c + .2, r + .98, .24, .22, .05, INK); rr(g, c + .56, r + .98, .24, .22, .05, INK); rr(g, c + .22, r + 1.13, .2, .04, 0, dark); rr(g, c + .58, r + 1.13, .2, .04, 0, dark); }
    for (const s of [-1, 1]) if (!H(r, c + s) && !H(r + 1, c)) { const x = s < 0 ? c : c + 1; g.fillStyle = s < 0 ? paint : dark; g.beginPath(); g.moveTo(x, r + .3); g.quadraticCurveTo(x + s * .2, r + .6, x + s * .3, r + 1.12); g.lineTo(x, r + .98); g.fill(); }
    if (!H(r - 1, c)) { const wide = H(r, c - 1) || H(r, c + 1); g.fillStyle = paint; g.beginPath(); g.moveTo(c - .1, r + .1); g.bezierCurveTo(c - .06, r - (wide ? .3 : .45), c + .3, r - (wide ? .34 : .62), c + .5, r - (wide ? .34 : .66)); g.bezierCurveTo(c + .7, r - (wide ? .34 : .62), c + 1.06, r - (wide ? .3 : .45), c + 1.1, r + .1); g.fill();
      if (!H(r, c + 1)) { g.save(); g.clip(); g.fillStyle = dark; g.globalAlpha = .4; g.fillRect(c + .66, r - 1, 1, 2); g.restore(); } if (!wide) { g.fillStyle = '#bfe9f2'; g.beginPath(); g.ellipse(c + .5, r - .3, .16, .13, 0, 0, 7); g.fill(); g.fillStyle = '#ffffffb0'; g.beginPath(); g.ellipse(c + .45, r - .34, .06, .04, -.5, 0, 7); g.fill(); } }
  });
  each((r, c) => rr(g, c - .1, r - .1, 1.2, 1.2, .2, paint));
  each((r, c) => { if (!H(r, c + 1)) { rr(g, c + 1.01, r - .05, .09, 1.1, .04, dark); } if (!H(r, c - 1)) rr(g, c - .085, r - .02, .035, 1.04, .02, lite); });
  g.restore();
}
export function rooms(g, ship) {
  ship.cells.forEach((c, i) => { if (!c) return; const x = i % 3, y = Math.floor(i / 3);
    g.save(); g.translate(x + .04, y + .04); g.scale(.92, .92); rr(g, 0, 0, 1, 1, .07, INK); g.save(); rr(g, .02, .02, .96, .96, .055, FLOOR[c.m]); g.clip();
    g.strokeStyle = '#1c18360d'; g.lineWidth = .012; for (let k = 1; k < 4; k++) { g.beginPath(); g.moveTo(k / 4, 0); g.lineTo(k / 4, 1); g.moveTo(0, k / 4); g.lineTo(1, k / 4); g.stroke(); }
    R[c.m](g, c.lv); g.fillStyle = '#1c183614'; g.fillRect(0, .9, 1, .1); g.restore();
    for (let k = 1; k < c.lv; k++) ci(g, .93 - (k - 1) * .075, .925, .025, '#f0b23e'); g.restore(); });
  ship.cells.forEach((c, i) => { if (!c) return; const x = i % 3, y = Math.floor(i / 3), D1 = '#e9d6b0'; if (x < 2 && ship.cells[i + 1]) rr(g, x + .93, y + .43, .14, .2, .02, D1); if (ship.cells[i + 3]) rr(g, x + .4, y + .93, .2, .14, .02, D1); });
}
export function foeRooms(g, cells) {
  cells.forEach((c, i) => { if (!c) return; const x = i % 3, y = Math.floor(i / 3); g.save(); g.translate(x + .05, y + .05); g.scale(.9, .9); rr(g, 0, 0, 1, 1, .08, INK); rr(g, .025, .025, .95, .95, .06, FOE_ROOM[c.m]); g.translate(.5, .5); g.scale(.62, .62);
    if (R[c.m]) { g.scale(1, -1); g.translate(-.5, -.42); R[c.m](g, 1); }
    else if (c.m === 'engine') { for (const k of [-.28, .08]) { rr(g, k, -.4, .22, .75, .08, '#7c4a34'); rr(g, k + .04, -.3, .14, .2, .05, '#ffd27a'); } }
    else if (c.m === 'core') { ci(g, 0, 0, .36, '#7c2f35'); ci(g, 0, 0, .24, '#ffd27a'); ci(g, 0, 0, .12, '#fff6df'); }
    else if (c.m === 'pods') { for (const k of [-.24, .24]) { rr(g, k - .17, -.35, .34, .7, .17, '#5f7044'); ci(g, k, .1, .09, '#dfe7a8'); } }
    g.restore(); });
}
