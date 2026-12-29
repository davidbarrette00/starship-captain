// The picture side of the game: sheets rendered by tools/art, cut up and coloured here. One compartment is one unit.
import * as D from './data.js';
const NAMES = ['rooms', 'turrets', 'hull', 'boom', 'dock', 'sky0', 'sky1', 'sky2', 'sky3', 'dust', 'moss', 'ice', 'ember', 'violet', 'home', 'station', 'hulk', 'gate'];
export const IMG = {};
export const ready = Promise.all(NAMES.map(n => new Promise((ok, no) => { const i = IMG[n] = new Image(); i.onload = ok; i.onerror = () => no(Error('missing ' + n)); i.src = `img/${n}.webp`; })));
const ROOM = Object.fromEntries('bridge corridor armour power ammo cannon missile rail laser ion plasma drones shield engine repair wreck'.split(' ').map((k, i) => [k, i])), TURRET = { cannon: 0, rail: 1, laser: 2, ion: 3, plasma: 4 }, C = 224, M = 14, R = C + 2 * M, T = C + 4;
export const turret = k => k in TURRET;
// enemy ships face down and have their own renders, so the light always falls the same way
export function room(g, k, x, y, z, foe) { const i = ROOM[k], m = z * M / C; g.drawImage(IMG.rooms, i % 8 * R, ((foe ? 2 : 0) + (i >> 3)) * R, R, R, x - m, y - m, z + 2 * m, z + 2 * m); }
export function gun(g, k, cx, cy, z, foe, a = 0, kick = 0) { if (!turret(k)) return; g.save(); g.translate(cx, cy); g.rotate(a); g.translate(0, (foe ? -1 : 1) * kick * z * .13); g.drawImage(IMG.turrets, TURRET[k] * C, foe ? 2 * C : 0, C, 2 * C, -z / 2, -z, z, 2 * z); g.restore(); }
// Hull plating: one tile around every grid corner, chosen by which of its four compartments exist.
const hulls = new Map();
export function hull(cells, rows, paint, foe) {
  const key = paint + foe + rows + cells.map(c => c ? 1 : 0).join(''); let e = hulls.get(key); if (e) return e; const z = 176; e = document.createElement('canvas'); e.width = (D.COLS + 1) * z; e.height = (rows + 1) * z; const g = e.getContext('2d');
  const has = (r, c) => c >= 0 && c < D.COLS && r >= 0 && r < rows && cells[(foe ? rows - 1 - r : r) * D.COLS + c] ? 1 : 0, lay = () => { for (let r = 0; r <= rows; r++) for (let c = 0; c <= D.COLS; c++) { const q = [has(r - 1, c - 1), has(r - 1, c), has(r, c - 1), has(r, c)], m = foe ? q[3] + q[2] * 2 + q[1] * 4 + q[0] * 8 : q[0] + q[1] * 2 + q[2] * 4 + q[3] * 8; if (m) g.drawImage(IMG.hull, m % 8 * T + 2, ((foe ? 2 : 0) + (m >> 3)) * T + 2, C, C, c * z, r * z, z, z); } };
  lay(); g.globalCompositeOperation = 'multiply'; for (const c of [paint, '#c9cdd8']) { g.fillStyle = c; g.fillRect(0, 0, e.width, e.height); } g.globalCompositeOperation = 'destination-in'; const f = document.createElement('canvas'); f.width = e.width; f.height = e.height; const h = f.getContext('2d'); h.drawImage(e, 0, 0); // keep only where plating was laid
  g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, e.width, e.height); lay(); g.globalCompositeOperation = 'source-atop'; g.drawImage(f, 0, 0); h.clearRect(0, 0, f.width, f.height); h.shadowColor = 'rgba(0,0,0,.6)'; h.shadowBlur = z * .26; h.shadowOffsetX = z * .08; h.shadowOffsetY = z * .13; h.drawImage(e, 0, 0); e = f; if (hulls.size > 24) hulls.clear(); hulls.set(key, e); return e;
}
export function ship(g, cells, rows, paint, x, y, z) { g.drawImage(hull(cells, rows, paint, false), x - z / 2, y - z / 2, (D.COLS + 1) * z, (rows + 1) * z); const each = f => cells.forEach((c, i) => c && f(c.k, x + i % D.COLS * z, y + Math.floor(i / D.COLS) * z)); each((k, a, b) => room(g, k, a, b, z)); each((k, a, b) => gun(g, k, a + z / 2, b + z / 2, z)); }
const icons = {};
export function icon(k, s = 132) { if (icons[k]) return icons[k]; const e = document.createElement('canvas'); e.width = e.height = s; const g = e.getContext('2d'), z = turret(k) ? s * .8 : s * .94; room(g, k, (s - z) / 2, turret(k) ? s - z - 2 : (s - z) / 2, z); gun(g, k, s / 2, s - z / 2 - 2, z * .92); return icons[k] = e.toDataURL(); }
export function boom(g, t, x, y, r, turn = 0) { const f = Math.min(15, Math.floor(t * 16)); g.save(); g.translate(x, y); g.rotate(turn); g.drawImage(IMG.boom, f % 4 * 200, (f >> 2) * 200, 200, 200, -r, -r, r * 2, r * 2); g.restore(); }
