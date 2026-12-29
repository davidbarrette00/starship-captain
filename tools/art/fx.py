# Skies and fire, from layered noise. usage: fx.py OUT
import sys, numpy as np; from PIL import Image
OUT = sys.argv[1]; R = np.random.default_rng(5)
def noise(h, w, f, asp=1): # smooth value noise
    gy, gx = int(f * asp) + 3, int(f) + 3; g = R.random((gy, gx)); y, x = np.linspace(0, gy - 2.001, h), np.linspace(0, gx - 2.001, w); y0, x0 = y.astype(int), x.astype(int); fy, fx = y - y0, x - x0; fy, fx = (fy * fy * (3 - 2 * fy))[:, None], (fx * fx * (3 - 2 * fx))[None]
    a = lambda i, j: g[np.ix_(y0 + i, x0 + j)]; return (a(0, 0) * (1 - fx) + a(0, 1) * fx) * (1 - fy) + (a(1, 0) * (1 - fx) + a(1, 1) * fx) * fy
def fbm(h, w, f, o=7, asp=1): s = 0; t = 0; [None for _ in ()]; return sum(noise(h, w, f * 2 ** i, asp) * .55 ** i for i in range(o)) / sum(.55 ** i for i in range(o))
def warp(a, dx, dy): h, w = a.shape; y, x = np.mgrid[0:h, 0:w]; return a[np.clip(y + dy, 0, h - 1).astype(int), np.clip(x + dx, 0, w - 1).astype(int)]
rgb = lambda c: np.array([int(c[i:i + 2], 16) for i in (1, 3, 5)], float) / 255
def ramp(v, stops): v = np.clip(v, 0, 1); return np.stack([np.interp(v, [s[0] for s in stops], [s[1][k] for s in stops]) for k in range(len(stops[0][1]))], -1)
H, W = 1120, 560
for i, (deep, mid, hot, star) in enumerate([('#0a0c22', '#2a2a70', '#e0703c', '#ffd8a0'), ('#12070f', '#5a1a30', '#ff8a4a', '#ffc090'), ('#040a18', '#0f3f5c', '#4ad0c0', '#c8f0ff'), ('#0c1020', '#2c5a8c', '#ffd890', '#ffffff')]):
    a, b, c = fbm(H, W, 2.2, asp=2), fbm(H, W, 2.6, asp=2), fbm(H, W, 3, asp=2); n = warp(a, (b - .5) * 420, (c - .5) * 420); m = warp(b, (c - .5) * 300, (a - .5) * 300); y, x = np.mgrid[0:H, 0:W]; band = np.exp(-(((x / W - .5) * .9 + (y / H - .5) * 1.5) / .5) ** 2)
    d = np.clip((n - .42) * 3.4, 0, 1) * (.35 + .65 * band); e = np.clip((m - .54) * 4.6, 0, 1) * band; dark = np.clip((c - .5) * 3, 0, 1)
    im = rgb(deep) + (rgb(mid) - rgb(deep)) * d[..., None] + rgb(hot) * (e ** 1.6 * .62)[..., None]; im *= (1 - .45 * dark)[..., None]
    for k, (cnt, lo, hi) in enumerate(((900, .12, .5), (120, .5, .95))):
        for _ in range(cnt): X, Y = R.integers(2, W - 2), R.integers(2, H - 2); v = R.uniform(lo, hi); im[Y, X] += rgb(star) * v; 
        if k:
            for _ in range(26): X, Y = R.integers(9, W - 9), R.integers(9, H - 9); q = np.exp(-((np.mgrid[-8:9, -8:9] ** 2).sum(0)) / 7) * R.uniform(.4, .9); im[Y - 8:Y + 9, X - 8:X + 9] += rgb(star) * q[..., None]
    Image.fromarray((np.clip(im, 0, 1) * 255).astype('uint8')).save(f'{OUT}/sky{i}.png')
Z = 200; y, x = np.mgrid[0:Z, 0:Z] / (Z - 1) * 2 - 1; r = np.hypot(x, y); an = np.arctan2(y, x); sheet = np.zeros((4 * Z, 4 * Z, 4)); N, M = fbm(Z, Z, 4), fbm(Z, Z, 7)
FIRE = [(0, (.10, .08, .10)), (.25, (.32, .12, .08)), (.45, (.85, .25, .05)), (.65, (1, .58, .12)), (.85, (1, .9, .5)), (1, (1, 1, .95))]
for f in range(16):
    t = (f + 1) / 16; rad = .25 + .68 * t ** .45; q = warp(N, (M - .5) * 60 * t, (M - .5) * -60 * t); edge = rad * (.62 + .75 * q); body = np.clip((edge - r) / (.05 + .2 * t), 0, 1); heat = np.clip(1.25 - t * 1.25 + (q - .5) * 1.5 - r * .55, 0, 1); hole = np.clip((q - .28 - t * .52 + .5) * 3, 0, 1) if t > .3 else 1
    al = body * hole * np.clip((1.02 - t) * 2.6, 0, 1) * np.clip((1 - r) * 8, 0, 1); c = ramp(heat, FIRE); sheet[f // 4 * Z:(f // 4 + 1) * Z, f % 4 * Z:(f % 4 + 1) * Z] = np.dstack([c, al])
Image.fromarray((np.clip(sheet, 0, 1) * 255).astype('uint8')).save(f'{OUT}/boom.png')
