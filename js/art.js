// Everything drawn by hand: parts, compartments and ships. Units are one compartment = 1.
import * as D from './data.js';
export const INK = '#1c1836', CREAM = '#fbf1dd';
export function shade(hex, k) { const n = parseInt(hex.slice(1), 16), f = v => Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k); return `rgb(${f(n >> 16)},${f(n >> 8 & 255)},${f(n & 255)})`; }
const rr = (g, x, y, w, h, r, f) => { g.beginPath(); g.roundRect(x, y, w, h, r); if (f) { g.fillStyle = f; g.fill(); } };
const ci = (g, x, y, r, f) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = f; g.fill(); };

const el = k => D.PARTS[k].gun ? D.PARTS[k].ammo ? D.KIND.ammo.c : D.KIND.power.c : null;
const tint = (hex, k) => { const n = parseInt(hex.slice(1), 16), f = (v, t) => Math.round(v * k + t * (1 - k)); return `rgb(${f(n >> 16, 251)},${f(n >> 8 & 255, 241)},${f(n & 255, 221)})`; };
const line = (g, pts, w, c) => { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.lineWidth = w; g.strokeStyle = c; g.lineCap = g.lineJoin = 'round'; g.stroke(); };
const poly = (g, pts, f) => { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fillStyle = f; g.fill(); };
const base = (g, r = .3) => { ci(g, .5, .6, r, '#39335f'); ci(g, .5, .57, r * .86, '#5b5488'); };
/* ---------- parts: each draws into a 1x1 box, guns point up ---------- */
const P = {
  laser: (g, c) => { base(g, .27); for (const x of [.36, .56]) { rr(g, x, .1, .08, .44, .03, INK); rr(g, x + .015, .1, .05, .09, .02, c); } rr(g, .36, .46, .28, .18, .06, c); rr(g, .4, .5, .08, .05, .02, '#ffffff90'); },
  plasma: (g, c) => { base(g, .31); rr(g, .39, .08, .22, .5, .08, INK); rr(g, .44, .1, .12, .36, .06, '#ffd27a'); rr(g, .47, .1, .06, .36, .03, '#fff6df'); for (const y of [.2, .32]) rr(g, .35, y, .3, .06, .02, c); ci(g, .5, .62, .12, c); ci(g, .5, .62, .06, '#ffd27a'); },
  ion: (g, c) => { base(g, .27); rr(g, .44, .16, .12, .42, .04, INK); for (const y of [.18, .28, .38]) { g.beginPath(); g.ellipse(.5, y, .17 - (.38 - y) * .25, .045, 0, 0, 7); g.lineWidth = .035; g.strokeStyle = c; g.stroke(); } ci(g, .5, .12, .06, '#e3d8ff'); ci(g, .5, .6, .09, c); },
  cannon: (g, c) => { base(g, .31); rr(g, .37, .06, .26, .52, .06, INK); rr(g, .37, .06, .26, .1, .04, c); rr(g, .43, .2, .06, .3, .02, '#8d86b8'); rr(g, .3, .5, .4, .2, .07, '#7d5a22'); rr(g, .3, .5, .4, .07, .04, c); },
  drones: (g, c) => { rr(g, .12, .16, .76, .68, .1, '#39335f'); for (const [x, y] of [[.32, .36], [.68, .36], [.5, .66]]) { line(g, [[x - .13, y - .08], [x + .13, y + .08]], .035, INK); line(g, [[x - .13, y + .08], [x + .13, y - .08]], .035, INK); ci(g, x, y, .085, c); ci(g, x, y, .035, '#fff7e8'); } },
  bridge: g => { rr(g, .1, .16, .8, .3, .1, INK); rr(g, .15, .2, .7, .2, .06, '#7fd3e6'); poly(g, [[.2, .22], [.4, .22], [.3, .38], [.2, .38]], '#c9f1fa'); rr(g, .16, .54, .68, .16, .06, '#4a5b86'); for (const [x, c] of [[.28, '#ef6a4f'], [.4, '#f0b23e'], [.52, '#8ee0a4']]) ci(g, x, .62, .038, c); rr(g, .62, .59, .15, .06, .02, '#7fd3e6'); rr(g, .36, .76, .28, .14, .06, '#33406b'); },
  corridor: g => { rr(g, .38, .06, .24, .88, .04, '#cdb98c'); rr(g, .06, .38, .88, .24, .04, '#cdb98c'); rr(g, .42, .1, .16, .8, .02, '#e9d6b0'); rr(g, .1, .42, .8, .16, .02, '#e9d6b0'); },
  ammo: g => { rr(g, .12, .2, .76, .62, .07, '#5f7044'); rr(g, .12, .2, .76, .1, .05, '#83995c'); for (const x of [.27, .43, .59]) { rr(g, x - .055, .42, .11, .3, .02, '#e9a52c'); poly(g, [[x - .055, .43], [x, .32], [x + .055, .43]], '#c93f34'); } poly(g, [[.75, .4], [.84, .56], [.66, .56]], '#ffd27a'); rr(g, .74, .455, .02, .05, .01, INK); ci(g, .75, .535, .012, INK); },
  engine: g => { rr(g, .24, .08, .52, .3, .08, '#4a5b86'); poly(g, [[.3, .36], [.7, .36], [.84, .72], [.16, .72]], INK); poly(g, [[.34, .4], [.66, .4], [.75, .66], [.25, .66]], '#8d86b8'); poly(g, [[.28, .74], [.72, .74], [.5, .98]], '#ffb35c'); poly(g, [[.38, .74], [.62, .74], [.5, .9]], '#fff3cf'); rr(g, .32, .16, .36, .06, .02, '#7fd3e6'); },
  rail: (g, c) => { base(g, .29); for (const x of [.34, .56]) { rr(g, x, .04, .1, .58, .02, INK); rr(g, x + .025, .04, .03, .56, .01, '#8d86b8'); } rr(g, .46, .12, .08, .4, .03, c); rr(g, .3, .52, .4, .12, .04, '#7d5a22'); rr(g, .3, .52, .4, .05, .02, c); },
  missile: (g, c) => { rr(g, .15, .2, .7, .54, .08, '#39335f'); for (const x of [.28, .5, .72]) { rr(g, x - .085, .22, .17, .48, .06, INK); rr(g, x - .06, .3, .12, .34, .03, '#fff7e8'); poly(g, [[x - .06, .32], [x, .15], [x + .06, .32]], c); rr(g, x - .06, .5, .12, .05, 0, c); } },
  power: g => { for (const [a, b] of [[.5, .12], [.5, .88], [.12, .5], [.88, .5]]) rr(g, a - .08, b - .08, .16, .16, .04, '#7c4a34'); ci(g, .5, .5, .33, '#7c4a34'); ci(g, .5, .5, .26, '#ef6a4f'); ci(g, .5, .5, .17, '#ffd27a'); ci(g, .5, .5, .08, '#fff6df'); },
  shield: g => { poly(g, [[.5, .1], [.84, .22], [.8, .6], [.5, .9], [.2, .6], [.16, .22]], '#33406b'); poly(g, [[.5, .2], [.74, .29], [.71, .56], [.5, .77], [.29, .56], [.26, .29]], '#8fb0ff'); poly(g, [[.5, .2], [.74, .29], [.71, .56], [.5, .77]], '#5d7fd6'); },
  armour: g => { for (const [x, y] of [[.12, .14], [.52, .14], [.12, .52], [.52, .52]]) { rr(g, x, y, .36, .34, .05, '#6a6488'); rr(g, x, y, .36, .08, .04, '#a49dc4'); ci(g, x + .07, y + .16, .025, INK); ci(g, x + .29, y + .16, .025, INK); } },
  repair: g => { rr(g, .14, .28, .72, .56, .08, '#c93f34'); rr(g, .34, .16, .32, .16, .05, INK); rr(g, .4, .21, .2, .1, .02, '#fbf1dd'); rr(g, .14, .28, .72, .1, .05, '#ef6a4f'); rr(g, .44, .42, .12, .34, .02, '#fff7e8'); rr(g, .33, .53, .34, .12, .02, '#fff7e8'); },
};
export function part(g, k) { P[k](g, el(k)); }
const cache = {};
export function icon(k, sz = 112) { if (cache[k]) return cache[k]; const e = document.createElement('canvas'); e.width = e.height = sz; const g = e.getContext('2d'); g.scale(sz, sz); part(g, k); return cache[k] = e.toDataURL(); }
const WALL = { bridge: '#cfe7ee', corridor: '#a79dbd', armour: '#cfc9de', power: '#f6cda4', ammo: '#dfe0b2', shield: '#cbd7f6', engine: '#d9d3e6', repair: '#f7dcd2' };
export function room(g, k) { // one compartment
  const c = el(k); g.save(); g.translate(.035, .035); g.scale(.93, .93); rr(g, 0, 0, 1, 1, .1, INK); rr(g, .03, .03, .94, .94, .08, c ? tint(c, .34) : WALL[k]); g.save(); g.clip(); g.fillStyle = '#1c183614'; g.fillRect(0, .9, 1, .1); if (c) { g.fillStyle = c; g.fillRect(0, .94, 1, .06); } g.restore();
  g.save(); g.translate(.08, .05); g.scale(.84, .84); part(g, k); g.restore(); g.restore();
}
/* hull silhouette for a set of compartments. dir 1 = nose up, -1 = nose down */
export function hull(g, cells, paint, dir = 1) {
  const has = (r, c) => c >= 0 && c < D.COLS && r >= 0 && cells[r * D.COLS + c], rows = Math.ceil(cells.length / D.COLS), dark = shade(paint, -.42), lite = shade(paint, .28), f = [];
  g.save(); if (dir < 0) { g.translate(0, rows); g.scale(1, -1); }
  const each = fn => cells.forEach((c, i) => c && fn(dir < 0 ? rows - 1 - Math.floor(i / D.COLS) : Math.floor(i / D.COLS), i % D.COLS)), H = (r, c) => has(dir < 0 ? rows - 1 - r : r, c);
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
