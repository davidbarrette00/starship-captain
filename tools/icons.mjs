// Draws the app icons from the game's own art. Needs Playwright and `npm start` running on port 8080.
import { createRequire } from 'node:module'; import { writeFileSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright'), b = await chromium.launch(), p = await b.newPage(); await p.goto(process.argv[2] || 'http://localhost:8080/');
for (const [n, s, m] of [['icon-180', 180, 1], ['icon-192', 192, 1], ['icon-512', 512, 1], ['icon-maskable-512', 512, .78]]) {
  const u = await p.evaluate(async ([s, m]) => { const A = await import('./js/art.js'), c = document.createElement('canvas'); c.width = c.height = s; const g = c.getContext('2d'); g.scale(s, s); const k = g.createLinearGradient(0, 0, 0, 1); k.addColorStop(0, '#2b2650'); k.addColorStop(.65, '#8a3f66'); k.addColorStop(1, '#ef8a5a'); g.fillStyle = k; g.fillRect(0, 0, 1, 1);
    g.fillStyle = '#fff3dc'; for (let i = 0; i < 26; i++) { g.beginPath(); g.arc(i * .381 % 1, i * .617 % 1, .004 + i % 3 * .002, 0, 7); g.fill(); }
    g.translate(.5, .5); g.scale(m * .27, m * .27); g.translate(-1.5, -.86); const ship = Array(30).fill(null); for (const [i, k] of [[1, 'cannon'], [5, 'ammo'], [6, 'bridge'], [7, 'power']]) ship[i] = { k };
    for (const x of [.32, .68, 1.32, 1.68, 2.32, 2.68]) { g.fillStyle = '#ffd27a'; g.beginPath(); g.ellipse(x, 2.3, .1, .24, 0, 0, 7); g.fill(); } A.hull(g, ship, '#ef6a4f'); ship.forEach((q, i) => { if (!q) return; g.save(); g.translate(i % 5, Math.floor(i / 5)); A.room(g, q.k); g.restore(); }); return c.toDataURL(); }, [s, m]);
  writeFileSync(new URL(`../icons/${n}.png`, import.meta.url), Buffer.from(u.split(',')[1], 'base64'));
} await b.close();
