# The shipyard floor under the 5 x 6 building grid. usage: dock.py OUT [px] [samples]
import sys; sys.path.insert(0, __file__.rsplit('/', 1)[0])
from kit import *
OUT = sys.argv[1]; PX = int(sys.argv[2]) if len(sys.argv) > 2 else 50; SPP = int(sys.argv[3]) if len(sys.argv) > 3 else 16
W, H = 11, 10; s = reset((W * PX, H * PX), W, SPP, sun=(-.6, .7, 1)); at(0, 0)
f = [mat(c, .4, .5, .5) for c in ('#27324c', '#2b3753', '#232d45')]; d, st, y, o = mat('#151b2c', .5, .5), mat('#66718c', .7, .4), mat('#d9a52c', .1, .5, .6), mat('#c85a2c', .2, .45, .5); g = mat('#ffb45c', glow=9); c = mat('#38b6ff', glow=7); r = random.Random(3)
box(0, 0, -.5, 14, 14, .1, d, 0)
for i in range(-6, 6):
    for j in range(-6, 6):
        x, z = i + .5, j + .5
        if abs(x) < 2.6 and abs(z) < 3.1: continue
        box(x, z, -.1, .975, .975, .1, r.choice(f), .025)
        if r.random() < .22: box(x + r.uniform(-.15, .15), z + r.uniform(-.15, .15), 0, .5, .34, .02, d, .02); [box(x - .15 + k * .1, z, .02, .04, .26, .015, st, .004) for k in range(4)]
for i in range(5):
    for j in range(6): box(i - 2, j - 2.5, -.42, .97, .97, .05, d, .02)
for x in (-2.78, 2.78): box(x, 0, -.02, .16, 6.9, .1, st, .02); [box(x, -3.1 + i * .62, .085, .05, .22, .012, g if i % 2 else y, .003) for i in range(11)]
for z in (-3.28, 3.28): box(0, z, -.02, 5.7, .16, .1, st, .02); [box(-2.5 + i * .5, z, .085, .2, .05, .012, c if i % 2 else y, .003) for i in range(11)]
for sx in (-1, 1):
    for z in (-2, 0, 2): box(sx * 3.15, z, 0, .55, .5, .3, o, .05); box(sx * 2.85, z, .12, .5, .2, .14, st, .03); cyl(sx * 3.2, z, .3, .13, .08, d, .02)
    box(sx * 4.1, 0, 0, .5, 12, .16, d, .03); [box(sx * 4.1, -5.6 + i * .8, .16, .34, .2, .03, st, .01) for i in range(15)]
    for z in (-3.6, 1.2, 4): box(sx * 4.8, z, 0, .7, .9, .45, r.choice([o, st, f[1]]), .05); box(sx * 4.8, z, .45, .5, .7, .03, d, .02)
for x, z in ((-3.6, 3.9), (3.6, 3.9), (-3.6, -3.9), (3.6, -3.9)): lamp(x, z, 1.2, '#ffb45c', 26, .2)
lamp(0, 0, 2.5, '#5a9cff', 45, 1); render(f'{OUT}/dock.png')
