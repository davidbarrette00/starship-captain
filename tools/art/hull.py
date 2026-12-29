# Hull plating as marching squares: one tile per way the four compartments around a grid corner can be filled.
# Bit 1 top left, 2 top right, 4 bottom left, 8 bottom right. Rendered pale, the game tints it. usage: hull.py OUT [px] [samples]
import sys; sys.path.insert(0, __file__.rsplit('/', 1)[0])
from kit import *
from shapely.geometry import Polygon, box as rect
from shapely.ops import unary_union
OUT = sys.argv[1]; PX = int(sys.argv[2]) if len(sys.argv) > 2 else 128; SPP = int(sys.argv[3]) if len(sys.argv) > 3 else 24
N, S, W = .32, .17, .2; B = 1.15; Q = {1: (-1, 1), 2: (1, 1), 4: (-1, -1), 8: (1, -1)}
def shape(m): # the outline around the filled quarters, running past the tile so light and joints match
    has = lambda b: bool(m & b); out = []
    for b, (x, y) in Q.items():
        if has(b): out.append(rect(min(0, x * B), min(0, y * B), max(0, x * B), max(0, y * B)))
    for a, b in ((1, 4), (2, 8)): # up/down neighbours
        x = Q[a][0]; lo, hi = sorted((0, x * B))
        if has(b) and not has(a): out.append(rect(lo, 0, hi, N))
        if has(a) and not has(b): out.append(rect(lo, -S, hi, 0))
    for a, b in ((1, 2), (4, 8)): # side neighbours
        y = Q[a][1]; lo, hi = sorted((0, y * B))
        if has(b) and not has(a): out.append(rect(-W, lo, 0, hi))
        if has(a) and not has(b): out.append(rect(0, lo, W, hi))
    for b, (x, y) in Q.items(): # outer corners: a swept shoulder in front, a fin behind
        if not has(b): continue
        ox, oy = [k for k, v in Q.items() if v == (-x, y)][0], [k for k, v in Q.items() if v == (x, -y)][0]
        if has(ox) or has(oy) or m & [k for k, v in Q.items() if v == (-x, -y)][0]: continue
        s = -x
        if y < 0: out.append(Polygon([(0, N), (-s * .3, N), (-s * .3, -.3), (s * W, -.42), (s * W, -.16), (s * .06, N)]))
        else: out.append(Polygon([(-s * .2, .2), (s * W, .46), (s * .27, .3), (s * .42, -.12), (s * .42, -.4), (s * .33, -.42), (s * .2, -.2), (s * .06, -S), (-s * .2, -S)]))
    u = unary_union(out).buffer(.035, join_style=1).buffer(-.07, join_style=1).buffer(.035, join_style=2); return u
def pieces(g): return [p for p in (g.geoms if hasattr(g, 'geoms') else [g]) if p.geom_type == 'Polygon' and p.area > .002]
def ex(p, z, h, m, bev): c = list(p.simplify(.004).exterior.coords)[:-1]; c = c if p.exterior.is_ccw else c[::-1]; poly(c, z, h, m, bev)
if __name__ == '__main__':
    G = 3
    for name, turn in (('me', 0), ('foe', math.pi)):
        reset((int(4 * G * PX), int(4 * G * PX)), 4 * G, SPP); a, b, d = mat('#d9dce2', .35, .42, .3), mat('#eceef2', .3, .4, .25), mat('#3a3f4c', .7, .4)
        for m in range(1, 16):
            at((m % 4 - 1.5) * G, (1.5 - m // 4) * G, turn); g = shape(m); cells = unary_union([rect(min(0, x * B), min(0, y * B), max(0, x * B), max(0, y * B)) for k, (x, y) in Q.items() if m & k])
            for p in pieces(g): ex(p, -.16, .2, a, .075)
            skirt = g.buffer(-.06).difference(cells.buffer(.03, join_style=2)); cuts = unary_union([rect(-.5 - .01, -9, -.5 + .01, 9), rect(.5 - .01, -9, .5 + .01, 9), rect(-9, -.51, 9, -.49), rect(-9, .49, 9, .51)] + [rect(-.012, -9, .012, 9)] * 0)
            for p in pieces(skirt.difference(cuts).buffer(-.004)): ex(p, .03, .035, b, .012)
            for k, (x, y) in Q.items(): # vents and lights along the open edges
                if not m & k: continue
                if y < 0 and not m & (1 if x < 0 else 2): box(x * .32, .15, .06, .16, .1, .02, d, .008); [box(x * .32 - .045 + i * .045, .15, .075, .014, .075, .012, a, .003) for i in range(3)]
                if not m & (2 if x < 0 else 1) and y > 0 and not (m & (8 if x < 0 else 4)): cyl(-x * .11, .36, .055, .022, .02, d, .004, 14)
                if y > 0 and not m & (4 if x < 0 else 8): [box(x * (.24 + i * .12), -.1, .055, .07, .05, .02, d, .008) for i in range(2)]
        render(f'{OUT}/hull_{name}.png')
