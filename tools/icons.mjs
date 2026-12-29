// Draws the app icons from the game's own art. Needs Playwright and `npm start` running on port 8080.
import { createRequire } from 'node:module'; import { writeFileSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright'), b = await chromium.launch(), p = await b.newPage(); await p.goto(process.argv[2] || 'http://localhost:8080/');
for (const [n, s, m] of [['icon-180', 180, 1], ['icon-192', 192, 1], ['icon-512', 512, 1], ['icon-maskable-512', 512, .78]]) {
  const u = await p.evaluate(async ([s, m]) => { const A = await import('./js/art.js'); await A.ready; const c = document.createElement('canvas'); c.width = c.height = s; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.scale(s, s); const im = A.IMG.sky0; g.drawImage(im, 0, im.height * .22, im.width, im.width, 0, 0, 1, 1);
    g.save(); g.translate(.8, .24); g.drawImage(A.IMG.home, -.42, -.42, .84, .84); g.restore(); g.translate(.5, .5); g.scale(m, m); const z = .27, y = -.37, ship = Array(30).fill(null); for (const [i, k] of [[1, 'cannon'], [5, 'ammo'], [6, 'bridge'], [7, 'power']]) ship[i] = { k };
    g.globalCompositeOperation = 'lighter'; for (const x of [-.27, 0, .27]) { const f = g.createLinearGradient(0, .29, 0, .47); f.addColorStop(0, '#ffc860'); f.addColorStop(.35, '#ff8a2cd0'); f.addColorStop(1, '#ff6a1c00'); g.fillStyle = f; g.beginPath(); g.moveTo(x - .07, .2); g.quadraticCurveTo(x - .06, .36, x, .47); g.quadraticCurveTo(x + .06, .36, x + .07, .2); g.fill(); } g.globalCompositeOperation = 'source-over';
    A.ship(g, ship.slice(0, 10), 2, '#e2583c', -z * 1.5, y + .06, z); return c.toDataURL(); }, [s, m]);
  writeFileSync(new URL(`../icons/${n}.png`, import.meta.url), Buffer.from(u.split(',')[1], 'base64'));
} await b.close();
