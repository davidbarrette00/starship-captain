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
        reset((int(4 * G * PX), int(4 * G * PX)), 4 * G, SPP, flat=True); a = mat('#e6e9ef', 0, .55, 0)
        for m in range(1, 16):
            at((m % 4 - 1.5) * G, (1.5 - m // 4) * G, turn); g = shape(m)
            for p in pieces(g): ex(p, -.16, .2, a, .06)
        render(f'{OUT}/hull_{name}.png')
