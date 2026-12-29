# The shipyard floor under the 5 x 6 building grid. usage: dock.py OUT [px] [samples]
import sys; sys.path.insert(0, __file__.rsplit('/', 1)[0])
from kit import *
OUT = sys.argv[1]; PX = int(sys.argv[2]) if len(sys.argv) > 2 else 50; SPP = int(sys.argv[3]) if len(sys.argv) > 3 else 16
W, H = 11, 10; s = reset((W * PX, H * PX), W, SPP, flat=True); at(0, 0); m = lambda c: mat(c, 0, .6, 0) # plain floor, a sunken bay, a few clamps
for x, y, w, h in ((-4.8, 0, 3.92, 12), (4.8, 0, 3.92, 12), (0, 5.25, 5.7, 3.9), (0, -5.25, 5.7, 3.9)): box(x, y, -.2, w, h, .2, m('#212b47'), 0)
box(0, 0, -.5, 12, 12, .1, m('#161d30'), 0); [box(i - 2, j - 2.5, -.42, .95, .95, .04, m('#1e2740'), .02) for i in range(5) for j in range(6)]
for x in (-2.8, 2.8): box(x, 0, -.05, .1, 6.6, .12, m('#5c6b90'), .02)
for y in (-3.3, 3.3): box(0, y, -.05, 5.7, .1, .12, m('#5c6b90'), .02)
for s in (-1, 1): [box(s * 3.05, y, 0, .5, .5, .2, m('#e8862c'), .06) for y in (-2, 0, 2)]
render(f'{OUT}/dock.png')
