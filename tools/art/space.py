# Planets and big things drifting by. usage: space.py OUT [px] [samples]
import sys; sys.path.insert(0, __file__.rsplit('/', 1)[0])
from kit import *
OUT = sys.argv[1]; PX = int(sys.argv[2]) if len(sys.argv) > 2 else 200; SPP = int(sys.argv[3]) if len(sys.argv) > 3 else 24
def world(ramp, scale=(1.6, 1.6, 1.6), warp=.6, clouds=None, bump=.25, rough=.8, sea=None, seed=0, air='#88aaff'):
    m = bpy.data.materials.new('w'); m.use_nodes = True; t = m.node_tree; n = t.nodes; p = n.get('Principled BSDF'); L = t.links.new; new = lambda k: n.new('ShaderNode' + k)
    tc = new('TexCoord'); mp = new('Mapping'); mp.inputs['Scale'].default_value = scale; mp.inputs['Location'].default_value = (seed, seed * 2, 0); mp.inputs['Rotation'].default_value = (.5, .35, 0); L(tc.outputs['Object'], mp.inputs[0]); z = new('TexNoise'); z.inputs['Detail'].default_value = 14; z.inputs['Roughness'].default_value = .62; z.inputs['Distortion'].default_value = warp; z.inputs['Scale'].default_value = 1; L(mp.outputs[0], z.inputs['Vector'])
    r = new('ValToRGB'); e = r.color_ramp.elements; e[0].position, e[0].color = ramp[0][0], hexc(ramp[0][1]); e[1].position, e[1].color = ramp[-1][0], hexc(ramp[-1][1])
    for a, c in ramp[1:-1]: x = e.new(a); x.color = hexc(c)
    L(z.outputs[0], r.inputs[0]); col = r.outputs[0]
    if clouds: q = new('TexNoise'); q.inputs['Scale'].default_value = 2.2; q.inputs['Detail'].default_value = 12; q.inputs['Distortion'].default_value = 1.4; L(mp.outputs[0], q.inputs['Vector']); f = new('MapRange'); f.inputs[1].default_value = .52; f.inputs[2].default_value = .68; f.inputs[4].default_value = .92; L(q.outputs[0], f.inputs[0]); x = new('Mix'); x.data_type = 'RGBA'; L(f.outputs[0], x.inputs[0]); L(col, x.inputs[6]); x.inputs[7].default_value = hexc(clouds); col = x.outputs[2]
    L(col, p.inputs['Base Color']); p.inputs['Roughness'].default_value = rough; b = new('Bump'); b.inputs['Strength'].default_value = bump; b.inputs['Distance'].default_value = .1; L(z.outputs[0], b.inputs['Height']); L(b.outputs[0], p.inputs['Normal'])
    lw = new('LayerWeight'); lw.inputs[0].default_value = .25; pw = new('Math'); pw.operation = 'POWER'; pw.inputs[1].default_value = 1.6; L(lw.outputs['Facing'], pw.inputs[0]); geo = new('NewGeometry'); dot = new('VectorMath'); dot.operation = 'DOT_PRODUCT'; dot.inputs[1].default_value = Vector((-.6, .62, .5)).normalized(); L(geo.outputs['Normal'], dot.inputs[0]); mr = new('MapRange'); mr.inputs[1].default_value = -.25; mr.inputs[2].default_value = .7; mr.inputs[4].default_value = 1.6; L(dot.outputs['Value'], mr.inputs[0]); mu = new('Math'); mu.operation = 'MULTIPLY'; L(pw.outputs[0], mu.inputs[0]); L(mr.outputs[0], mu.inputs[1]); p.inputs['Emission Color'].default_value = hexc(air); L(mu.outputs[0], p.inputs['Emission Strength']); return m
def station():
    w, d, o, g = mat('#dfe3ea', .3, .4), mat('#3a4152', .7, .4), mat('#ea6a2c', .1, .4), mat('#ffcf8a', glow=6); ring(0, 0, 0, .74, .075, w); ring(0, 0, .02, .74, .02, d)
    for i in range(24): a = i * math.pi / 12; box(math.cos(a) * .74, math.sin(a) * .74, .066, .03, .05, .02, g if i % 3 else o, .004, a)
    for i in range(4): a = i * math.pi / 2 + .3; box(math.cos(a) * .42, math.sin(a) * .42, -.03, .6, .06, .06, d, .01, a); box(math.cos(a) * .74, math.sin(a) * .74, -.05, .2, .26, .16, w, .03, a); box(math.cos(a) * .74, math.sin(a) * .74, .1, .1, .16, .02, o, .008, a)
    cyl(0, 0, -.1, .24, .2, w, .04, 48); cyl(0, 0, .1, .17, .06, d, .02, 48); ring(0, 0, .15, .13, .012, g); cyl(0, 0, .15, .07, .1, o, .02)
    for s in (-1, 1): box(s * .2, s * -.36, .1, .5, .2, .012, mat('#2b4fa8', .5, .25), .004, .3); 
def hulk():
    r = random.Random(8); c = [mat('#5b5a66', .6, .6, .8), mat('#7a5348', .4, .7, .8), mat('#33343f', .6, .6, .8)]
    poly([(-.2, -.75), (.16, -.7), (.22, -.1), (.05, .02), (-.02, -.08), (-.14, .05), (-.26, -.12)], 0, .2, c[0], .04, -.1, 0, .25); poly([(-.2, .12), (-.06, .2), (.03, .1), (.2, .16), (.14, .5), (0, .78), (-.12, .52)], 0, .2, c[1], .04, .14, .02, -.18); [box(-.1 + r.uniform(-.14, .14), r.uniform(-.6, .55), .18, r.uniform(.06, .2), r.uniform(.05, .16), .05, r.choice(c), .012, r.uniform(-.3, .3)) for _ in range(16)]
    for _ in range(46): a = r.random() * 6.3; d = r.uniform(.2, .85); box(math.cos(a) * d, math.sin(a) * d * .6, r.uniform(0, .3), r.uniform(.02, .12), r.uniform(.02, .07), .02, r.choice(c), .004, r.random() * 6, (r.random(), r.random(), 0))
    for s in (-1, 1): box(s * .32, -.42, .05, .3, .14, .05, c[2], .02, s * .3)
def gate():
    d, g, b, l = mat('#3b3550', .7, .4), mat('#c98f3a', .8, .32), mat('#8a5f2a', .8, .4), mat('#ffa030', glow=9)
    for i in range(12):
        a = i * math.pi / 6; x, y = math.cos(a), math.sin(a); box(x * .82, y * .82, -.1, .17, .4, .2, d, .04, a); box(x * .82, y * .82, .09, .1, .24, .03, g, .01, a); box(x * .72, y * .72, .0, .03, .3, .12, l, .005, a)
        if i % 3 == 0: box(x * .93, y * .93, -.12, .13, .22, .3, g, .03, a); box(x * .93, y * .93, .17, .07, .12, .03, l, .01, a)
    ring(0, 0, -.02, .68, .025, b)
PLANETS = {'dust': dict(ramp=[(.3, '#6e2f24'), (.45, '#b0603c'), (.58, '#d99a62'), (.72, '#f1cd98')], scale=(.7, 3.2, .7), warp=1.1, air='#ffb27a', bump=.12, seed=1), 'moss': dict(ramp=[(.32, '#0e3a44'), (.47, '#1f6a63'), (.52, '#7fa05a'), (.7, '#3d5c33')], clouds='#eaf4ea', air='#8ff0d0', seed=5), 'ice': dict(ramp=[(.3, '#2b4a86'), (.46, '#6fa2d8'), (.6, '#cfe6f6'), (.72, '#ffffff')], scale=(1.2, 2.2, 1.2), warp=1.6, air='#a8d4ff', rough=.4, seed=7), 'ember': dict(ramp=[(.36, '#160d12'), (.5, '#3a1a1c'), (.56, '#a8321a'), (.64, '#ffb04a')], warp=.9, air='#ff6a3a', bump=.5, seed=9), 'violet': dict(ramp=[(.3, '#2a1a56'), (.45, '#5a3aa0'), (.58, '#a06ad0'), (.72, '#f0b8e0')], scale=(.6, 4, .6), warp=1.5, air='#c9a0ff', bump=.08, seed=12), 'home': dict(ramp=[(.3, '#123c86'), (.49, '#2a78c0'), (.515, '#d8c48a'), (.55, '#4f8f4a'), (.72, '#2f5a34')], clouds='#ffffff', air='#7ab8ff', seed=3)}
if __name__ == '__main__':
    G = 2.2; s = reset((int(6 * G * PX), int(G * PX)), 6 * G, SPP, sun=(-.8, .7, .55)); s.world.node_tree.nodes['Background'].inputs[1].default_value = .06; bpy.data.lights['rim'].energy = .12
    for i, (k, v) in enumerate(PLANETS.items()):
        at((i - 2.5) * G, 0); o = ball(0, 0, 0, 1 if k != 'violet' else .72, world(**v), 1, 96)
        if k == 'violet': [ring(0, 0, 0, .86 + j * .05, .018, mat(c, 0, .6), (1.15, .35, 0)).scale.__setitem__(2, .1) for j, c in enumerate(('#b99ad0', '#8a6fae', '#d8bfe0', '#7a5f9e'))]
    render(f'{OUT}/planets.png')
    s = reset((int(3 * G * PX), int(G * PX)), 3 * G, SPP)
    for i, f in enumerate((station, hulk, gate)): at((i - 1) * G, 0); f()
    render(f'{OUT}/things.png')
