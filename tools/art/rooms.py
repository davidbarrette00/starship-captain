# Compartments, seen from above. usage: rooms.py OUT [px per compartment] [samples]
import sys, math; sys.path.insert(0, __file__.rsplit('/', 1)[0])
from kit import *; import kit
OUT = sys.argv[1]; PX = int(sys.argv[2]) if len(sys.argv) > 2 else 128; SPP = int(sys.argv[3]) if len(sys.argv) > 3 else 24
pi = math.pi
def pal():
    global STEEL, DARK, FLOOR, LIGHT, BRASS, GUN, AMB, VIO, RED, WHITE, BLUE, ORNG, COPPER, YEL, HOT, VGL, CYG, RGL, GGL, WGL
    STEEL = mat('#8f97a8', .75, .38); DARK = mat('#2a2e3b', .6, .45); FLOOR = mat('#454b5c', .35, .55, .5); LIGHT = mat('#c9cfdb', .35, .4); BRASS = mat('#d79a3c', .85, .28); GUN = mat('#4c5468', .8, .33); AMB = mat('#f0a02a', .1, .4); VIO = mat('#8456e0', .15, .38); RED = mat('#cf3a2c', .05, .4); WHITE = mat('#eceef2', .05, .4); BLUE = mat('#3868c8', .2, .4); ORNG = mat('#ea6a2c', .05, .42); COPPER = mat('#c86f42', .9, .3); YEL = mat('#f4bf2e', .05, .45)
    HOT = mat('#ff6a10', glow=8); VGL = mat('#7a35ff', glow=9); CYG = mat('#22b4ff', glow=6); RGL = mat('#ff4630', glow=6); GGL = mat('#2ee06a', glow=5); WGL = mat('#ffcf8a', glow=5)
def shell(tone='#454b5c', strip=None): # floor plates and a raised rim
    f = mat(tone, .35, .55, .5); box(0, 0, -.06, .98, .98, .02, DARK, 0)
    for x in (-.225, .225):
        for y in (-.225, .225): box(x, y, -.05, .435, .435, .03, f, .012)
    for a in range(4):
        r = a * pi / 2; c, s = math.cos(r), math.sin(r); box(.468 * c, .468 * s, -.05, .05, .985, .17, GUN, .014, rot=r)
        for t in (-.33, .33): box(.468 * c - t * s, .468 * s + t * c, .12, .03, .1, .012, STEEL, .004, rot=r)
    for x in (-1, 1):
        for y in (-1, 1): box(x * .45, y * .45, -.05, .085, .085, .19, STEEL, .018); cyl(x * .45, y * .45, .14, .016, .01, DARK, .003, 12)
    if strip:
        for x in (-1, 1): box(x * .432, 0, .02, .012, .5, .03, strip, 0)
def hazard(x, y, z, w, d, n=7): # striped edge
    box(x, y, z, w, d, .014, YEL, .003)
    for i in range(n): t = (i + .5) / n - .5; box(x + t * (w - .03), y, z + .008, .025, d * .98, .009, DARK, 0, rot=-.5 if w > d else 0)
def pad(c, r=.36): cyl(0, 0, -.03, r, .06, DARK, .015, 48); ring(0, 0, .035, r - .03, .014, c); cyl(0, 0, .02, r - .07, .035, mat('#5a6275', .75, .4), .01, 48); [cyl(math.cos(a) * (r - .035), math.sin(a) * (r - .035), .03, .012, .02, LIGHT, .003, 10) for a in [pi / 4 * i + .39 for i in range(8)]]
def bridge():
    shell('#3a5070', CYG); poly([(-.4, .16), (.4, .16), (.3, .41), (-.3, .41)], -.03, .1, LIGHT, .02); poly([(-.33, .2), (.33, .2), (.26, .37), (-.26, .37)], .06, .03, DARK, .008)
    for x, w, m in ((-.18, .14, CYG), (0, .17, CYG), (.18, .14, CYG)): box(x, .29, .088, w, .1, .008, m, 0)
    cyl(0, -.1, -.03, .17, .05, DARK, .012); ring(0, -.1, .03, .155, .013, CYG); cyl(0, -.1, .01, .11, .03, BLUE, .01); ball(0, -.1, .1, .06, mat('#4accff', glow=7)); lamp(0, -.1, .3, '#5fd8ff', 1.4)
    for x, y, r in ((-.27, 0, .5), (.27, 0, -.5), (0, -.35, 0)): box(x, y, -.02, .12, .12, .07, ORNG, .025, r); box(x + math.sin(r) * .05, y - math.cos(r) * .055, .03, .12, .035, .08, RED, .014, r)
    for x in (-.35, .35): box(x, -.27, -.02, .11, .24, .11, STEEL, .015); [box(x, -.35 + i * .07, .09, .07, .035, .008, m, 0) for i, m in enumerate((RGL, GGL, WGL))]
def corridor():
    shell(); m = mat('#7a8296', .6, .4)
    for r in (0, pi / 2): box(0, 0, -.02, .3, .93, .03, m, .008, r)
    for r in range(4):
        a = r * pi / 2; c, s = math.cos(a), math.sin(a)
        for i in range(4): y = .2 + i * .065; box(-y * s, y * c, .01, .24, .02, .012, DARK, 0, a)
        for t in (-.165, .165): box(t * c - .3 * s, t * s + .3 * c, 0, .018, .27, .035, WGL, 0, a)
        x, y = .315 * (1 if r in (0, 3) else -1), .315 * (1 if r < 2 else -1); box(x, y, -.02, .17, .17, .09, [STEEL, GUN, STEEL, ORNG][r], .02); box(x, y, .07, .11, .11, .02, DARK, .006)
    cyl(0, 0, 0, .11, .03, STEEL, .01); ring(0, 0, .03, .08, .01, WGL)
def armour():
    box(0, 0, -.05, .98, .98, .1, DARK, .02); a, b = mat('#a7afbf', .7, .4, .6), mat('#8a93a6', .75, .42, .6)
    for i, (x, y) in enumerate(((-.235, .235), (.235, .235), (-.235, -.235), (.235, -.235))):
        s, t = (1 if x > 0 else -1), (1 if y > 0 else -1); w = .222; p = [(-w, -w), (w, -w), (w, w), (-w, w)]; j = {(1, 1): 0, (-1, 1): 1, (-1, -1): 2, (1, -1): 3}[(s, t)]
        cut = {0: [(-w + .1, -w), (w, -w), (w, w), (-w, w), (-w, -w + .1)], 1: [(-w, -w), (w - .1, -w), (w, -w + .1), (w, w), (-w, w)], 2: [(-w, -w), (w, -w), (w, w - .1), (w - .1, w), (-w, w)], 3: [(-w, -w), (w, -w), (w, w), (-w + .1, w), (-w, w - .1)]}[j]
        poly(cut, .03, .13, [a, b, b, a][i], .035, x, y); poly([(u * .72, v * .72) for u, v in cut], .155, .025, [a, b, b, a][i], .012, x, y)
        for u, v in ((s * .16, t * .16), (s * .16, -t * .08), (-s * .08, t * .16)): cyl(x + u, y + v, .175, .02, .015, LIGHT, .005, 6)
    cyl(0, 0, .02, .1, .12, STEEL, .02, 6); cyl(0, 0, .13, .055, .03, AMB, .008, 6)
def power():
    shell('#4a4038', HOT); 
    for i in range(4): a = i * pi / 2 + pi / 4; box(math.cos(a) * .37, math.sin(a) * .37, -.02, .17, .13, .12, COPPER, .02, a); [box(math.cos(a) * (.33 + j * .04), math.sin(a) * (.33 + j * .04), .1, .012, .12, .02, DARK, 0, a) for j in range(3)]
    for i in range(4): a = i * pi / 2; box(math.cos(a) * .36, math.sin(a) * .36, 0, .16, .06, .06, STEEL, .014, a); box(math.cos(a) * .37, math.sin(a) * .37, .055, .1, .02, .012, HOT, 0, a)
    cyl(0, 0, -.03, .32, .07, DARK, .02, 56); ring(0, 0, .1, .25, .055, STEEL); [box(math.cos(a) * .25, math.sin(a) * .25, .05, .05, .13, .12, GUN, .015, a) for a in [pi / 4 * i for i in range(8)]]
    cyl(0, 0, 0, .19, .05, mat('#ff4a08', glow=5), .01); ball(0, 0, .11, .115, mat('#ff9a30', glow=16)); lamp(0, 0, .32, '#ff9040', 3.6)
def ammo():
    shell('#4a4c40'); hazard(0, .4, -.01, .8, .055, 12); hazard(0, -.4, -.01, .8, .055, 12); tray = mat('#55614a', .3, .5, .6)
    for y in (.19, -.19):
        box(0, y, -.02, .82, .33, .06, tray, .015); 
        for x in range(5):
            u = -.315 + x * .1575; rod(u, y - .135, .085, .062, .17, BRASS, .01); rod(u, y + .035, .085, .062, .1, RED, .004, .016); ring(u, y - .11, .085, .0625, .007, DARK, (pi / 2, 0, 0))
        for s in (-1, 1): box(s * .41, y, -.02, .025, .34, .13, tray, .008)
    lamp(0, 0, .5, '#ffc060', .7)
def shield():
    shell('#34466e', CYG); cyl(0, 0, -.03, .37, .06, DARK, .02, 56); ring(0, 0, .04, .33, .022, STEEL)
    for i in range(6): a = i * pi / 3 + pi / 6; box(math.cos(a) * .32, math.sin(a) * .32, 0, .13, .1, .13, LIGHT, .022, a); box(math.cos(a) * .3, math.sin(a) * .3, .12, .08, .03, .014, CYG, 0, a)
    cyl(0, 0, 0, .235, .05, BLUE, .015, 56); ring(0, 0, .055, .2, .012, CYG); ring(0, 0, .055, .12, .01, CYG); ball(0, 0, .05, .06, mat('#9ae0ff', glow=8)); ball(0, 0, .04, .215, glass('#8fc4ff'), .85); lamp(0, 0, .45, '#58a8ff', 1.8)
def engine():
    shell('#3c4150'); body = mat('#b7bfcd', .7, .32)
    for x in (-.35, .35): rod(x, -.4, .06, .055, .76, GUN, .02); [ring(x, y, .06, .058, .008, COPPER, (pi / 2, 0, 0)) for y in (-.25, -.05, .15)]
    rod(0, -.12, .1, .235, .4, body, .02); rod(0, .28, .1, .235, .13, GUN, .01, .13); [ring(0, y, .1, .237, .012, ORNG, (pi / 2, 0, 0)) for y in (.2, -.02)]
    for a in (-.6, -.2, .2, .6): box(math.sin(a) * .232, .09, .1 + math.cos(a) * .232, .02, .16, .015, DARK, .004, tilt=(0, a, 0))
    rod(0, -.5, .1, .285, .38, STEEL, .01, .2); rod(0, -.52, .1, .245, .05, mat('#ff6a10', glow=10), .0, .22); [box(math.sin(a) * .255, -.33, .1 + math.cos(a) * .25, .03, .3, .02, GUN, .005, tilt=(-.12, a, 0)) for a in (-.9, -.45, 0, .45, .9)]
    lamp(0, -.46, .5, '#ff8a3c', .6)
def repair():
    shell('#39544f', GGL); box(-.12, -.1, -.02, .5, .5, .05, STEEL, .02); hazard(-.12, .12, .02, .46, .035, 8); hazard(-.12, -.32, .02, .46, .035, 8); box(-.12, -.1, .03, .24, .24, .09, LIGHT, .025); box(-.12, -.1, .118, .16, .05, .008, RED, 0); box(-.12, -.1, .118, .05, .16, .008, RED, 0)
    cyl(.28, .27, -.02, .12, .08, DARK, .02); cyl(.28, .27, .06, .08, .08, ORNG, .02); a = math.atan2(-.02, -.34); 
    box(.11, .26, .12, .36, .075, .06, ORNG, .02, .06); cyl(-.06, .25, .1, .06, .1, DARK, .015); box(-.09, .13, .17, .06, .25, .05, ORNG, .018, -.12); cyl(-.105, .01, .14, .035, .09, STEEL, .01); ball(-.105, .0, .14, .028, mat('#c6ffe0', glow=14)); lamp(-.1, -.02, .3, '#7dffc0', 1.1)
    box(.3, -.18, -.02, .16, .42, .12, RED, .02); [box(.3, -.32 + i * .095, .095, .12, .06, .02, DARK if i % 2 else WHITE, .005) for i in range(4)]
def missile():
    shell('#4b4238'); box(0, 0, -.03, .82, .84, .12, GUN, .03); hazard(0, -.395, .085, .7, .04, 11)
    for x in (-.245, 0, .245):
        for y in (.2, -.17): cyl(x, y, .03, .112, .09, DARK, .012, 40); ring(x, y, .12, .108, .013, AMB); cyl(x, y, .06, .078, .1, WHITE, .01); cyl(x, y, .16, .078, .09, RED, .005, 40, .018); [box(x + math.cos(a) * .088, y + math.sin(a) * .088, .08, .035, .012, .05, DARK, 0, a) for a in (pi / 4, 3 * pi / 4, 5 * pi / 4, 7 * pi / 4)]
def drones():
    shell('#3d3a56', VGL); 
    for x, y in ((-.215, .2), (.215, .2), (0, -.2)):
        cyl(x, y, -.02, .185, .02, DARK, .006, 6); ring(x, y, .005, .165, .008, VGL); cyl(x, y, .04, .062, .06, VIO, .02, 24); ball(x, y + .02, .1, .026, mat('#e6d6ff', glow=6))
        for a in (pi / 4, 3 * pi / 4, 5 * pi / 4, 7 * pi / 4): u, v = x + math.cos(a) * .115, y + math.sin(a) * .115; box((x + u) / 2, (y + v) / 2, .055, .13, .022, .018, STEEL, .005, a); ring(u, v, .075, .044, .009, LIGHT); cyl(u, v, .06, .014, .03, DARK, .003, 12)
    for x in (-.33, .33): box(x, -.27, -.02, .13, .24, .1, GUN, .018); box(x, -.27, .078, .07, .16, .01, VGL, 0)
def base(c, tone): shell(tone); pad(c, .37)
def t_cannon(): # turrets: drawn separately so they can turn and kick
    cyl(0, 0, .06, .24, .07, GUN, .02, 48); poly([(-.19, -.27), (.19, -.27), (.25, -.12), (.23, .13), (.12, .24), (-.12, .24), (-.23, .13), (-.25, -.12)], .11, .13, mat('#d8932c', .35, .4, .55), .035); poly([(-.12, -.2), (.12, -.2), (.13, .06), (-.13, .06)], .235, .035, DARK, .012); cyl(.0, -.07, .26, .05, .02, STEEL, .008); 
    rod(0, .2, .19, .098, .2, GUN, .015); rod(0, .36, .19, .068, .3, STEEL, .008); rod(0, .62, .19, .092, .13, DARK, .015); ring(0, .745, .19, .055, .016, AMB, (pi / 2, 0, 0)); [box(s * .21, -.06, .16, .05, .2, .07, GUN, .015) for s in (-1, 1)]
def t_laser():
    cyl(0, 0, .06, .2, .07, GUN, .02, 48); poly([(-.14, -.25), (.14, -.25), (.19, -.05), (.12, .2), (-.12, .2), (-.19, -.05)], .11, .11, mat('#7c50d8', .4, .35, .4), .03); box(0, -.1, .215, .15, .16, .03, DARK, .01); [box(0, -.15 + i * .05, .24, .11, .02, .01, VGL, 0) for i in range(3)]
    for s in (-1, 1): box(s * .062, .38, .13, .045, .5, .07, LIGHT, .012)
    rod(0, .1, .17, .03, .52, VGL, 0); ring(0, .56, .17, .055, .018, STEEL, (pi / 2, 0, 0)); ball(0, .63, .17, .042, mat('#dcc4ff', glow=10))
def t_ion():
    cyl(0, 0, .06, .22, .09, GUN, .02, 48); cyl(0, 0, .14, .17, .05, mat('#6f8ee6', .4, .35), .02); cyl(0, -.02, .18, .1, .03, DARK, .01); rod(0, .08, .19, .042, .5, DARK, .01)
    for i, r in enumerate((.135, .115, .095, .075)): ring(0, .2 + i * .1, .19, r, .024, COPPER, (pi / 2, 0, 0)); ring(0, .25 + i * .1, .19, r * .6, .012, CYG, (pi / 2, 0, 0))
    ball(0, .63, .19, .062, mat('#bfe9ff', glow=9))
def t_rail():
    cyl(0, 0, .06, .23, .07, GUN, .02, 48); poly([(-.21, -.29), (.21, -.29), (.22, .05), (.15, .16), (-.15, .16), (-.22, .05)], .11, .13, mat('#c9cfdb', .5, .35, .5), .028); box(0, -.12, .235, .24, .18, .03, AMB, .012); [box(-.075 + i * .05, -.12, .262, .02, .13, .008, DARK, 0) for i in range(4)]
    for s in (-1, 1): box(s * .085, .47, .11, .065, .82, .1, GUN, .012); box(s * .085, .47, .205, .03, .8, .012, LIGHT, .003)
    [box(0, .2 + i * .125, .13, .11, .035, .05, HOT, .004) for i in range(5)]
def t_plasma():
    cyl(0, 0, .06, .27, .08, GUN, .02, 48); cyl(0, -.02, .13, .22, .1, mat('#5b3b94', .4, .38), .04, 48); ball(0, -.03, .2, .115, mat('#b04aff', glow=9), .7); ring(0, -.03, .22, .14, .025, STEEL); rod(0, .16, .18, .13, .22, STEEL, .02); rod(0, .36, .18, .15, .2, mat('#5b3b94', .4, .38), .02, .12); rod(0, .54, .18, .125, .1, DARK, .01, .14); rod(0, .6, .18, .1, .045, mat('#c45cff', glow=12), 0)
    [box(s * .2, -.05, .12, .08, .28, .12, GUN, .025) for s in (-1, 1)]; [ring(0, y, .18, .14, .014, VGL, (pi / 2, 0, 0)) for y in (.22, .32)]
def wreck(n):
    r = random.Random(n); box(0, 0, -.06, .98, .98, .02, mat('#17151a', .2, .9), 0); ch = [mat('#2b2728', .5, .75, .8), mat('#3b3433', .5, .7, .8), mat('#1d1b1e', .4, .8, .8)]
    for a in range(4):
        q = a * pi / 2; c, s = math.cos(q), math.sin(q)
        for t in (-.36, -.12, .12, .36):
            if r.random() < .75: box(.465 * c - t * s, .465 * s + t * c, -.05, .055, .22, .05 + r.random() * .12, r.choice(ch), .008, q + r.uniform(-.14, .14))
    for i in range(46): d = r.random() ** .6 * .4; a = r.random() * 6.3; box(math.cos(a) * d, math.sin(a) * d, -.04 + r.random() * .06, r.uniform(.04, .26), r.uniform(.03, .12), r.uniform(.01, .06), r.choice(ch), .004, r.random() * 3, (r.uniform(-.5, .5), r.uniform(-.5, .5), 0))
    for i in range(9): a = r.random() * 6.3; d = r.random() * .3; ball(math.cos(a) * d, math.sin(a) * d, -.01, r.uniform(.01, .03), mat('#ff6a1c', glow=9), .5, 12)
    lamp(r.uniform(-.1, .1), r.uniform(-.1, .1), .15, '#ff5a1c', 1.6)
ROOMS = [bridge, corridor, armour, power, ammo, lambda: base(AMB, '#4b4640'), missile, lambda: base(AMB, '#4b4640'), lambda: base(VGL, '#413d58'), lambda: base(CYG, '#3d4660'), lambda: base(VGL, '#413d58'), drones, shield, engine, repair, lambda: wreck(3)]
TURRETS = [t_cannon, t_rail, t_laser, t_ion, t_plasma]
if __name__ == '__main__':
    G = 1.6
    for name, turn in (('me', 0), ('foe', pi)):
        s = reset((int(8 * G * PX), int(2 * G * PX)), 8 * G, SPP); pal()
        for i, f in enumerate(ROOMS): at((i % 8 - 3.5) * G, (.5 - i // 8) * G, turn); f()
        render(f'{OUT}/rooms_{name}.png'); G2 = 2
        s = reset((int(5 * G2 * PX), int(G2 * PX)), 5 * G2, SPP); pal(); 
        for i, f in enumerate(TURRETS): at((i - 2) * G2, 0, turn); f()
        catcher(z=.03); render(f'{OUT}/turrets_{name}.png')
