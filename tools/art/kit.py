# Shared Blender helpers. One compartment is one unit, seen straight from above, front towards +y.
import bpy, math, random
from mathutils import Vector
random.seed(4)
def reset(res, ortho, samples=48, sun=(-.55, .75, 1.25), flat=False): # flat: clean, saturated colours for things that must read small
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.engine = 'CYCLES'; c = s.cycles; c.samples = samples; c.use_denoising = True; c.device = 'CPU'; c.max_bounces = 5; c.caustics_reflective = c.caustics_refractive = False
    s.render.resolution_x, s.render.resolution_y = res; s.render.film_transparent = True; s.render.image_settings.file_format = 'PNG'; s.render.image_settings.color_mode = 'RGBA'; s.view_settings.view_transform = 'AgX'; s.view_settings.look = 'AgX - Medium High Contrast'; s.view_settings.exposure = .35
    cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; cam.ortho_scale = ortho; cam.clip_end = 100; o = bpy.data.objects.new('c', cam); o.location = (0, 0, 20); link(o); s.camera = o
    l = bpy.data.lights.new('sun', 'SUN'); l.energy = 4.2; l.angle = .12; l.color = (1, .95, .87); o = bpy.data.objects.new('sun', l); o.rotation_euler = Vector(sun).to_track_quat('Z', 'Y').to_euler(); link(o)
    l = bpy.data.lights.new('rim', 'SUN'); l.energy = 1.1; l.angle = .5; l.color = (.5, .65, 1); o = bpy.data.objects.new('rim', l); o.rotation_euler = Vector((.8, -.6, .7)).to_track_quat('Z', 'Y').to_euler(); link(o)
    w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; b = w.node_tree.nodes.get('Background') or w.node_tree.nodes.new('ShaderNodeBackground'); b.inputs[0].default_value = (.30, .36, .52, 1); b.inputs[1].default_value = .55
    if flat: s.view_settings.view_transform = 'Standard'; s.view_settings.look = 'None'; s.view_settings.exposure = 0; bpy.data.lights['sun'].energy = 2.3; bpy.data.lights['rim'].energy = .3; b.inputs[0].default_value = (.8, .85, 1, 1); b.inputs[1].default_value = .42
    MATS.clear(); return s
def link(o): bpy.context.scene.collection.objects.link(o)
MATS = {}
def hexc(h): f = lambda v: (v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4); return tuple(f(int(h[i:i + 2], 16) / 255) for i in (1, 3, 5)) + (1,)
def mat(c, metal=.0, rough=.45, wear=.35, glow=0):
    k = (c, metal, rough, wear, glow)
    if k in MATS: return MATS[k]
    m = bpy.data.materials.new('m'); m.use_nodes = True; t = m.node_tree; n = t.nodes; p = n.get('Principled BSDF'); col = hexc(c)
    if glow: p.inputs['Base Color'].default_value = (0, 0, 0, 1); p.inputs['Emission Color'].default_value = col; p.inputs['Emission Strength'].default_value = glow * .3
    else:
        p.inputs['Metallic'].default_value = metal; geo = n.new('ShaderNodeNewGeometry'); z = n.new('ShaderNodeTexNoise'); z.inputs['Scale'].default_value = 9 if wear > .3 else 5; z.inputs['Detail'].default_value = 8; t.links.new(geo.outputs['Position'], z.inputs['Vector'])
        ao = n.new('ShaderNodeAmbientOcclusion'); ao.inputs['Distance'].default_value = .09; ao.samples = 6
        r1 = n.new('ShaderNodeMapRange'); r1.inputs[1].default_value = .3; r1.inputs[2].default_value = .7; r1.inputs[3].default_value = 1 - wear * .6; r1.inputs[4].default_value = 1 + wear * .25; t.links.new(z.outputs[0], r1.inputs[0])
        r2 = n.new('ShaderNodeMapRange'); r2.inputs[1].default_value = .25; r2.inputs[2].default_value = .95; r2.inputs[3].default_value = .3; r2.inputs[4].default_value = 1; t.links.new(ao.outputs['AO'], r2.inputs[0])
        mu = n.new('ShaderNodeMath'); mu.operation = 'MULTIPLY'; t.links.new(r1.outputs[0], mu.inputs[0]); t.links.new(r2.outputs[0], mu.inputs[1])
        v = n.new('ShaderNodeVectorMath'); v.operation = 'SCALE'; v.inputs[0].default_value = col[:3]; t.links.new(mu.outputs[0], v.inputs['Scale']); t.links.new(v.outputs[0], p.inputs['Base Color'])
        r3 = n.new('ShaderNodeMapRange'); r3.inputs[3].default_value = max(.08, rough - .15); r3.inputs[4].default_value = rough + .15; t.links.new(z.outputs[0], r3.inputs[0]); t.links.new(r3.outputs[0], p.inputs['Roughness'])
    MATS[k] = m; return m
def glass(c='#7fb8ff'):
    if ('g', c) in MATS: return MATS['g', c]
    m = bpy.data.materials.new('g'); m.use_nodes = True; p = m.node_tree.nodes.get('Principled BSDF'); p.inputs['Base Color'].default_value = hexc(c); p.inputs['Transmission Weight'].default_value = 1; p.inputs['Roughness'].default_value = .04; p.inputs['IOR'].default_value = 1.2; MATS['g', c] = m; return m
AT = [Vector((0, 0, 0)), 0, None]                       # where things are being built: origin, turn, list of made objects
def at(x, y, turn=0): AT[0] = Vector((x, y, 0)); AT[1] = turn; AT[2] = []; return AT[2]
def add(me, x, y, z, m, bev=0, rot=0, seg=2, smooth=True, tilt=None):
    o = bpy.data.objects.new('o', me); link(o); me.materials.append(m); v = Vector((x, y, z)); v.rotate(__import__('mathutils').Euler((0, 0, AT[1]))); o.location = AT[0] + v
    e = __import__('mathutils').Euler(tilt or (0, 0, 0)).to_matrix(); e = __import__('mathutils').Euler((0, 0, AT[1] + rot)).to_matrix() @ e; o.rotation_euler = e.to_euler()
    if smooth: me.shade_smooth()
    if bev: b = o.modifiers.new('b', 'BEVEL'); b.width = bev; b.segments = seg; b.limit_method = 'ANGLE'; b.angle_limit = .6
    if smooth: w = o.modifiers.new('w', 'WEIGHTED_NORMAL'); w.keep_sharp = False
    if AT[2] is not None: AT[2].append(o)
    return o
def prism(pts, h): # pts anticlockwise, from z=0 to h
    n = len(pts); me = bpy.data.meshes.new('p'); me.from_pydata([(x, y, 0) for x, y in pts] + [(x, y, h) for x, y in pts], [], [list(range(n))[::-1], list(range(n, 2 * n))] + [[i, (i + 1) % n, n + (i + 1) % n, n + i] for i in range(n)]); return me
def box(x, y, z, w, d, h, m, bev=.012, rot=0, tilt=None): return add(prism([(-w / 2, -d / 2), (w / 2, -d / 2), (w / 2, d / 2), (-w / 2, d / 2)], h), x, y, z, m, bev, rot, tilt=tilt)
def poly(pts, z, h, m, bev=.012, x=0, y=0, rot=0): return add(prism(pts, h), x, y, z, m, bev, rot)
def cyl(x, y, z, r, h, m, bev=.01, n=40, r2=None, tilt=None, rot=0):
    r2 = r if r2 is None else r2; me = bpy.data.meshes.new('c'); a = [2 * math.pi * i / n for i in range(n)]
    me.from_pydata([(r * math.cos(t), r * math.sin(t), 0) for t in a] + [(r2 * math.cos(t), r2 * math.sin(t), h) for t in a], [], [list(range(n))[::-1], list(range(n, 2 * n))] + [[i, (i + 1) % n, n + (i + 1) % n, n + i] for i in range(n)]); return add(me, x, y, z, m, bev, rot, tilt=tilt)
def rod(x, y, z, r, l, m, bev=.006, r2=None, rot=0): return cyl(x, y, z, r, l, m, bev, 28, r2, tilt=(-math.pi / 2, 0, 0), rot=rot)  # lies along +y from (x, y)
def ring(x, y, z, R, r, m, tilt=None):
    me = bpy.data.meshes.new('t'); A, B = 48, 14; me.from_pydata([((R + r * math.cos(b)) * math.cos(a), (R + r * math.cos(b)) * math.sin(a), r * math.sin(b)) for a in (2 * math.pi * i / A for i in range(A)) for b in (2 * math.pi * j / B for j in range(B))], [], [[i * B + j, (i + 1) % A * B + j, (i + 1) % A * B + (j + 1) % B, i * B + (j + 1) % B] for i in range(A) for j in range(B)]); return add(me, x, y, z, m, tilt=tilt)
def ball(x, y, z, r, m, sz=1, seg=48):
    import bmesh; b = bmesh.new(); bmesh.ops.create_uvsphere(b, u_segments=seg, v_segments=seg // 2, radius=r); me = bpy.data.meshes.new('s'); b.to_mesh(me); b.free(); o = add(me, x, y, z, m); o.scale = (1, 1, sz); return o
def lamp(x, y, z, c, e, r=.05):
    l = bpy.data.lights.new('l', 'POINT'); l.energy = e; l.color = hexc(c)[:3]; l.shadow_soft_size = r; o = bpy.data.objects.new('l', l); v = Vector((x, y, z)); v.rotate(__import__('mathutils').Euler((0, 0, AT[1]))); o.location = AT[0] + v; link(o)
def catcher(size=40, z=0): AT[0] = Vector((0, 0, 0)); AT[1] = 0; o = box(0, 0, z - .01, size, size, .01, mat('#888888'), 0); o.is_shadow_catcher = True
def render(path): s = bpy.context.scene; s.render.filepath = path; bpy.ops.render.render(write_still=True)
