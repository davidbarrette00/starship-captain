// Everything drawn by hand: parts, compartments and ships. Units are one compartment = 1.
import * as D from './data.js';
export const INK = '#1c1836', CREAM = '#fbf1dd';
export function shade(hex, k) { const n = parseInt(hex.slice(1), 16), f = v => Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k); return `rgb(${f(n >> 16)},${f(n >> 8 & 255)},${f(n & 255)})`; }
const rr = (g, x, y, w, h, r, f) => { g.beginPath(); g.roundRect(x, y, w, h, r); if (f) { g.fillStyle = f; g.fill(); } };
const ci = (g, x, y, r, f) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = f; g.fill(); };

const el = k => D.ELEMENTS[D.PARTS[k]?.e]?.c;
const tint = (hex, k) => { const n = parseInt(hex.slice(1), 16), f = (v, t) => Math.round(v * k + t * (1 - k)); return `rgb(${f(n >> 16, 251)},${f(n >> 8 & 255, 241)},${f(n & 255, 221)})`; };
const line = (g, pts, w, c) => { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.lineWidth = w; g.strokeStyle = c; g.lineCap = g.lineJoin = 'round'; g.stroke(); };
const poly = (g, pts, f) => { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fillStyle = f; g.fill(); };
const base = (g, r = .3) => { ci(g, .5, .6, r, '#39335f'); ci(g, .5, .57, r * .86, '#5b5488'); };
/* ---------- parts: each draws into a 1x1 box, guns point up ---------- */
const P = {
  laser: (g, c) => { base(g, .27); for (const x of [.36, .56]) { rr(g, x, .1, .08, .44, .03, INK); rr(g, x + .015, .1, .05, .09, .02, c); } rr(g, .36, .46, .28, .18, .06, c); rr(g, .4, .5, .08, .05, .02, '#ffffff90'); },
  plasma: (g, c) => { base(g, .31); rr(g, .39, .08, .22, .5, .08, INK); rr(g, .44, .1, .12, .36, .06, '#ffd27a'); rr(g, .47, .1, .06, .36, .03, '#fff6df'); for (const y of [.2, .32]) rr(g, .35, y, .3, .06, .02, c); ci(g, .5, .62, .12, c); ci(g, .5, .62, .06, '#ffd27a'); },
  cryo: (g, c) => { base(g, .28); poly(g, [[.5, .06], [.61, .34], [.5, .56], [.39, .34]], '#bfe9ff'); poly(g, [[.5, .06], [.61, .34], [.5, .56]], c); poly(g, [[.3, .28], [.38, .46], [.32, .6], [.24, .44]], c); poly(g, [[.7, .28], [.76, .44], [.68, .6], [.62, .46]], '#2f7fb4'); rr(g, .34, .56, .32, .12, .05, INK); },
  hail: (g, c) => { base(g, .32); for (const [x, y] of [[.34, .2], [.52, .2], [.34, .38], [.52, .38]]) { rr(g, x, y - .06, .14, .2, .05, INK); ci(g, x + .07, y, .045, '#bfe9ff'); } rr(g, .32, .54, .36, .13, .05, c); },
  ion: (g, c) => { base(g, .27); rr(g, .44, .16, .12, .42, .04, INK); for (const y of [.18, .28, .38]) { g.beginPath(); g.ellipse(.5, y, .17 - (.38 - y) * .25, .045, 0, 0, 7); g.lineWidth = .035; g.strokeStyle = c; g.stroke(); } ci(g, .5, .12, .06, '#e3d8ff'); ci(g, .5, .6, .09, c); },
  arc: (g, c) => { base(g, .31); for (const x of [.24, .62]) { rr(g, x, .16, .14, .44, .05, INK); for (const y of [.24, .34, .44]) rr(g, x - .015, y, .17, .045, .02, c); ci(g, x + .07, .14, .075, '#e3d8ff'); } line(g, [[.33, .13], [.42, .2], [.49, .09], [.57, .19], [.67, .13]], .03, '#fff'); },
  rail: (g, c) => { base(g, .29); for (const x of [.34, .56]) { rr(g, x, .04, .1, .58, .02, INK); rr(g, x + .025, .04, .03, .56, .01, '#8d86b8'); } rr(g, .46, .12, .08, .4, .03, c); rr(g, .3, .52, .4, .12, .04, '#7d5a22'); rr(g, .3, .52, .4, .05, .02, c); },
  missile: (g, c) => { rr(g, .15, .2, .7, .54, .08, '#39335f'); for (const x of [.28, .5, .72]) { rr(g, x - .085, .22, .17, .48, .06, INK); rr(g, x - .06, .3, .12, .34, .03, '#fff7e8'); poly(g, [[x - .06, .32], [x, .15], [x + .06, .32]], c); rr(g, x - .06, .5, .12, .05, 0, c); } },
  reactor: g => { for (const [a, b] of [[.5, .12], [.5, .88], [.12, .5], [.88, .5]]) rr(g, a - .08, b - .08, .16, .16, .04, '#7c4a34'); ci(g, .5, .5, .33, '#7c4a34'); ci(g, .5, .5, .26, '#ef6a4f'); ci(g, .5, .5, .17, '#ffd27a'); ci(g, .5, .5, .08, '#fff6df'); },
  lens: g => { ci(g, .5, .5, .36, INK); ci(g, .5, .5, .29, '#7fd3e6'); g.fillStyle = '#c9f1fa'; g.beginPath(); g.ellipse(.42, .4, .13, .08, -.7, 0, 7); g.fill(); line(g, [[.5, .06], [.5, .3]], .035, '#ef6a4f'); line(g, [[.5, .7], [.5, .94]], .035, '#ef6a4f'); line(g, [[.06, .5], [.3, .5]], .035, '#ef6a4f'); line(g, [[.7, .5], [.94, .5]], .035, '#ef6a4f'); },
  catalyst: g => { poly(g, [[.4, .14], [.6, .14], [.6, .38], [.82, .78], [.74, .88], [.26, .88], [.18, .78], [.4, .38]], INK); poly(g, [[.44, .5], [.56, .5], [.75, .8], [.25, .8]], '#c65b8c'); poly(g, [[.35, .64], [.65, .64], [.75, .8], [.25, .8]], '#ef6a4f'); ci(g, .45, .7, .035, '#ffd27a'); ci(g, .57, .74, .025, '#ffd27a'); ci(g, .5, .58, .02, '#fff'); rr(g, .36, .1, .28, .08, .03, '#8d86b8'); },
  relay: g => { line(g, [[.24, .3], [.5, .5], [.76, .3]], .06, INK); line(g, [[.24, .72], [.5, .5], [.76, .72]], .06, INK); for (const [x, y] of [[.22, .28], [.78, .28], [.22, .74], [.78, .74]]) { ci(g, x, y, .12, '#2a6b66'); ci(g, x, y, .065, '#a5e2d3'); } ci(g, .5, .5, .17, '#3f9f95'); ci(g, .5, .5, .08, '#fff7e8'); },
  capacitor: g => { rr(g, .2, .2, .6, .62, .1, '#33406b'); rr(g, .28, .1, .12, .12, .03, '#f0b23e'); rr(g, .6, .1, .12, .12, .03, '#f0b23e'); rr(g, .26, .27, .48, .48, .06, '#8fb0ff'); poly(g, [[.55, .28], [.36, .54], [.48, .54], [.44, .74], [.64, .46], [.52, .46]], '#fff7e8'); },
  loader: g => { ci(g, .42, .56, .27, '#4a5b86'); for (let k = 0; k < 8; k++) { const a = k * .785; ci(g, .42 + Math.cos(a) * .27, .56 + Math.sin(a) * .27, .065, '#4a5b86'); } ci(g, .42, .56, .12, '#dfd3bd'); for (const y of [.18, .36, .54]) { rr(g, .68, y, .2, .11, .04, '#c98612'); rr(g, .8, y, .08, .11, .04, '#7d5a22'); } },
  shield: g => { poly(g, [[.5, .1], [.84, .22], [.8, .6], [.5, .9], [.2, .6], [.16, .22]], '#33406b'); poly(g, [[.5, .2], [.74, .29], [.71, .56], [.5, .77], [.29, .56], [.26, .29]], '#8fb0ff'); poly(g, [[.5, .2], [.74, .29], [.71, .56], [.5, .77]], '#5d7fd6'); },
  mirror: g => { poly(g, [[.18, .78], [.3, .14], [.86, .3], [.7, .88]], INK); poly(g, [[.27, .7], [.36, .24], [.76, .36], [.64, .78]], '#cfe9f2'); poly(g, [[.36, .24], [.5, .28], [.4, .74], [.27, .7]], '#fff'); line(g, [[.06, .3], [.42, .5], [.1, .62]], .045, '#ef6a4f'); },
  armour: g => { for (const [x, y] of [[.12, .14], [.52, .14], [.12, .52], [.52, .52]]) { rr(g, x, y, .36, .34, .05, '#6a6488'); rr(g, x, y, .36, .08, .04, '#a49dc4'); ci(g, x + .07, y + .16, .025, INK); ci(g, x + .29, y + .16, .025, INK); } },
  repair: g => { rr(g, .14, .28, .72, .56, .08, '#c93f34'); rr(g, .34, .16, .32, .16, .05, INK); rr(g, .4, .21, .2, .1, .02, '#fbf1dd'); rr(g, .14, .28, .72, .1, .05, '#ef6a4f'); rr(g, .44, .42, .12, .34, .02, '#fff7e8'); rr(g, .33, .53, .34, .12, .02, '#fff7e8'); },
};
export function part(g, k) { P[k](g, el(k)); }
const cache = {};
export function icon(k, sz = 112) { if (cache[k]) return cache[k]; const e = document.createElement('canvas'); e.width = e.height = sz; const g = e.getContext('2d'); g.scale(sz, sz); part(g, k); return cache[k] = e.toDataURL(); }
export function room(g, p) { // one compartment, with its part
  g.save(); g.translate(.04, .04); g.scale(.92, .92); rr(g, 0, 0, 1, 1, .1, INK); if (!p) { rr(g, .025, .025, .95, .95, .08, '#6e6690'); g.strokeStyle = '#1c183630'; g.lineWidth = .02; g.strokeRect(.24, .24, .52, .52); g.strokeRect(.32, .32, .36, .36); }
  else { const c = el(p.k); rr(g, .025, .025, .95, .95, .08, c ? tint(c, .34) : '#f3e4c6'); g.save(); g.clip(); g.fillStyle = '#1c183612'; g.fillRect(0, .9, 1, .1); g.fillStyle = c || '#c9b78f'; g.fillRect(0, .945, 1, .06); g.restore(); g.save(); g.translate(.09, .06); g.scale(.82, .82); part(g, p.k); g.restore(); for (let n = 0; n < p.lv; n++) { ci(g, .12 + n * .1, .12, .042, INK); ci(g, .12 + n * .1, .12, .028, '#ffd27a'); } }
  g.restore();
}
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
export function rooms(g, cells) {
  cells.forEach((c, i) => { if (!c) return; g.save(); g.translate(i % 3, Math.floor(i / 3)); room(g, c.p); g.restore(); });
}
const FOE = {
  engine: ['#d9a26a', g => { for (const k of [.18, .54]) { rr(g, k, .14, .28, .72, .1, '#7c4a34'); rr(g, k + .06, .24, .16, .24, .06, '#ffd27a'); } }], core: ['#d97a6a', g => { ci(g, .5, .5, .34, '#7c2f35'); ci(g, .5, .5, .23, '#ffd27a'); ci(g, .5, .5, .11, '#fff6df'); }],
  gun: ['#c9c3d6', g => { ci(g, .5, .42, .27, '#39335f'); for (const x of [.36, .54]) { rr(g, x, .42, .1, .5, .03, INK); rr(g, x, .82, .1, .1, .02, '#ef6a4f'); } }], lance: ['#c9c3d6', g => { ci(g, .5, .4, .3, '#39335f'); rr(g, .4, .36, .2, .58, .06, INK); rr(g, .45, .4, .1, .54, .04, '#ff9c86'); }],
  dish: ['#b9d6b0', g => { g.fillStyle = '#39335f'; g.beginPath(); g.arc(.5, .4, .32, 0, Math.PI); g.fill(); g.lineWidth = .05; g.strokeStyle = '#4f9a62'; for (const r of [.12, .22]) { g.beginPath(); g.arc(.5, .52, r, .5, 2.64); g.stroke(); } ci(g, .5, .5, .06, '#8ee0a4'); }], shield: ['#8fa5dc', g => { P.shield(g); }],
};
export function foeRooms(g, cells) { cells.forEach((c, i) => { if (!c) return; g.save(); g.translate(i % 3 + .06, Math.floor(i / 3) + .06); g.scale(.88, .88); rr(g, 0, 0, 1, 1, .1, INK); rr(g, .03, .03, .94, .94, .08, FOE[c][0]); FOE[c][1](g); g.restore(); }); }
