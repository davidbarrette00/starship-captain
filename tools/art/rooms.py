# Compartments, seen from above: one plain floor colour and one big shape each, so they read at a glance.
# usage: rooms.py OUT [px per compartment] [samples]
import sys, math; sys.path.insert(0, __file__.rsplit('/', 1)[0])
from kit import *
OUT = sys.argv[1]; PX = int(sys.argv[2]) if len(sys.argv) > 2 else 128; SPP = int(sys.argv[3]) if len(sys.argv) > 3 else 16
pi = math.pi; m = lambda c, metal=0, rough=.55: mat(c, metal, rough, 0)
def pal():
    global WHITE, DARK, GOLD, RED, STEEL, VIO, CYAN
    WHITE = m('#f4f6fb'); DARK = m('#232a3d'); GOLD = m('#ffb21e'); RED = m('#e8412c'); STEEL = m('#aeb8cc'); VIO = m('#8b4dff'); CYAN = m('#38b8ff')
FLOOR = dict(bridge='#2f7fd6', corridor='#414b63', armour='#98a3b8', power='#d9481c', ammo='#7d6420', shield='#1d4fb0', engine='#56617c', repair='#1f8a5a', kinetic='#8a5f14', energy='#4a2f94')
def floor(k): add(prism([(-.485, -.485), (.485, -.485), (.485, .485), (-.485, .485)], .05), 0, 0, -.06, m(FLOOR[k]), .03, 0, 4)
def bridge(): # the captain's wheel
    floor('bridge'); [box(math.cos(a) * .2, math.sin(a) * .2, .03, .42, .065, .07, WHITE, .025, a) for a in [pi / 4 * i for i in range(8)]]; ring(0, 0, .08, .235, .05, WHITE); cyl(0, 0, .03, .1, .13, WHITE, .03, 48); cyl(0, 0, .155, .045, .02, m('#123a78'), .005, 32)
def corridor(): # a plain walkway
    a, b = .14, .47; floor('corridor'); poly([(a, b), (-a, b), (-a, a), (-b, a), (-b, -a), (-a, -a), (-a, -b), (a, -b), (a, -a), (b, -a), (b, a), (a, a)], -.01, .03, m('#7b88a6'), .01)
def armour(): # one thick plate, four bolts
    floor('armour'); add(prism([(-.39, -.39), (.39, -.39), (.39, .39), (-.39, .39)], .13), 0, 0, 0, m('#d3dae6'), .07, 0, 4); [cyl(x, y, .13, .05, .03, m('#7c879d'), .012, 32) for x in (-.24, .24) for y in (-.24, .24)]
def power(): # a lightning bolt
    floor('power'); cyl(0, 0, -.01, .4, .06, m('#7c2410'), .02, 64); poly([(.09, .36), (-.23, -.06), (-.03, -.06), (-.09, -.36), (.23, .07), (.03, .07)], .05, .11, m('#ffd83a'), .025)
def shell(x, s=1, tip=None): rod(x, -.31, .09, .105 * s, .36, GOLD, .02); rod(x, .05, .09, .105 * s, .27, tip or RED, .012, .025)
def ammo(): floor('ammo'); [shell(x) for x in (-.27, 0, .27)] # three big shells
def missile(): # two rockets
    floor('kinetic')
    for x in (-.2, .2): [box(x + s * .1, -.24, .02, .1, .16, .05, RED, .02) for s in (-1, 1)]; rod(x, -.31, .11, .105, .42, WHITE, .02); rod(x, .11, .11, .105, .25, RED, .012, .02)
def drones(): # one quadcopter
    floor('energy'); [box(0, 0, .04, .62, .075, .06, WHITE, .02, r) for r in (pi / 4, -pi / 4)]; cyl(0, 0, .04, .13, .13, WHITE, .04, 48); cyl(0, 0, .165, .06, .02, VIO, .008, 32); [ring(x, y, .1, .135, .03, WHITE) for x in (-.23, .23) for y in (-.23, .23)]
def shield(): # a crest
    half = [(.17, .31), (.33, .28), (.33, .02), (.25, -.18), (.12, -.31)]; crest = lambda s: [(x * s, y * s) for x, y in [(0, .38)] + [(-x, y) for x, y in half] + [(0, -.39)] + half[::-1]]
    floor('shield'); poly(crest(1), 0, .1, WHITE, .035); poly(crest(.72), .09, .04, CYAN, .015)
def engine(): # a nozzle and its flame
    floor('engine'); poly([(-.13, .4), (.13, .4), (.15, .22), (.29, -.02), (-.29, -.02), (-.15, .22)], 0, .15, WHITE, .035); box(0, .2, .14, .3, .05, .02, DARK, .006); poly([(-.21, -.05), (.21, -.05), (.15, -.25), (0, -.45), (-.15, -.25)], 0, .08, m('#ff8a1c'), .02); poly([(-.1, -.05), (.1, -.05), (.07, -.17), (0, -.28), (-.07, -.17)], .08, .03, m('#ffe27a'), .01)
def repair(): # a white cross
    floor('repair'); a, b = .125, .36; poly([(a, b), (-a, b), (-a, a), (-b, a), (-b, -a), (-a, -a), (-a, -b), (a, -b), (a, -a), (b, -a), (b, a), (a, a)], 0, .12, WHITE, .035)
def base(k): floor(k); cyl(0, 0, -.01, .4, .05, m({'kinetic': '#5e3f0a', 'energy': '#2d1a63'}[k]), .02, 64)
def t_cannon(): cyl(0, 0, .04, .29, .16, GOLD, .06, 64); rod(0, .12, .15, .105, .56, DARK, .02); rod(0, .62, .15, .14, .17, DARK, .03)
def t_rail(): box(0, -.08, .04, .5, .4, .16, GOLD, .05); [box(s * .13, .44, .08, .11, .92, .11, DARK, .025) for s in (-1, 1)]; box(0, .42, .07, .1, .78, .05, m('#ffd25a'), 0)
def t_laser(): cyl(0, 0, .04, .25, .15, WHITE, .05, 64); poly([(-.1, .05), (.1, .05), (.05, .68), (-.05, .68)], .08, .12, WHITE, .025); ball(0, .7, .15, .085, m('#b06cff')); cyl(0, 0, .18, .12, .03, VIO, .01, 48)
def t_ion(): cyl(0, 0, .04, .25, .15, WHITE, .05, 64); rod(0, .12, .15, .05, .5, WHITE, .01); [ring(0, y, .15, r, .035, CYAN, (pi / 2, 0, 0)) for y, r in ((.3, .17), (.46, .135))]; ball(0, .68, .16, .12, CYAN)
def t_plasma(): p = m('#ff62c0'); cyl(0, 0, .04, .31, .17, p, .06, 64); rod(0, .14, .17, .19, .42, p, .04); rod(0, .5, .17, .23, .12, WHITE, .03); rod(0, .6, .17, .17, .03, mat('#f09aff', glow=2), 0)
def wreck(): # burnt out
    add(prism([(-.485, -.485), (.485, -.485), (.485, .485), (-.485, .485)], .04), 0, 0, -.06, m('#1b1a22'), .03, 0, 4); c = [m('#35323d'), m('#2a2831')]
    for x, y, w, h, r in ((-.2, .18, .4, .22, .5), (.2, .22, .3, .2, -.4), (.16, -.18, .42, .24, .7), (-.24, -.22, .28, .22, -.6)): box(x, y, -.01, w, h, .07, c[int(w * 100) % 2], .02, r)
    ball(0, 0, 0, .075, mat('#ff6a1c', glow=3.2), .5); ball(-.12, -.04, 0, .035, mat('#ff6a1c', glow=3.2), .5); ball(.1, .06, 0, .03, mat('#ff6a1c', glow=3.2), .5)
ROOMS = [bridge, corridor, armour, power, ammo, lambda: base('kinetic'), missile, lambda: base('kinetic'), lambda: base('energy'), lambda: base('energy'), lambda: base('energy'), drones, shield, engine, repair, wreck]
TURRETS = [t_cannon, t_rail, t_laser, t_ion, t_plasma]
if __name__ == '__main__':
    G = 1.6
    for name, turn in (('me', 0), ('foe', pi)):
        reset((int(8 * G * PX), int(2 * G * PX)), 8 * G, SPP, flat=True); pal()
        for i, f in enumerate(ROOMS): at((i % 8 - 3.5) * G, (.5 - i // 8) * G, turn if i in (4, 6, 13) else 0); f()  # shells, rockets and engines point the way the ship flies
        render(f'{OUT}/rooms_{name}.png'); G2 = 2
        reset((int(5 * G2 * PX), int(G2 * PX)), 5 * G2, SPP, flat=True); pal()
        for i, f in enumerate(TURRETS): at((i - 2) * G2, 0, turn); f()
        catcher(z=.03); render(f'{OUT}/turrets_{name}.png')
