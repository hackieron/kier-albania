"""Regenerate the traveller, the two space stations, the wormhole and the flight through it.

Run blender -b -t 4 -P scripts/make-wormhole.py, or python scripts/make-wormhole.py with the bpy package.

Then compress both files in src/cosmos/art:
  npx @gltf-transform/cli meshopt wormhole.glb wormhole.glb
  npx @gltf-transform/cli meshopt traveller.glb traveller.glb

The camera and the traveller are keyframed here. The page scrubs that clip with
the scroll position: STOPS are the frames for the first and last job.
"""
from math import cos, sin, pi, radians, tau
from pathlib import Path
import random
import bpy
from mathutils import Matrix, Quaternion, Vector

ART = Path(__file__).resolve().parents[1] / 'src/cosmos/art'
STOPS = (48, 288)
END = 336


# ---------------------------------------------------------------- materials
def material(name, color, metal=0.0, rough=.4, emit=0.0):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*color, 1)
    b.inputs['Metallic'].default_value = metal
    b.inputs['Roughness'].default_value = rough
    if emit:
        b.inputs['Emission Color'].default_value = (*color, 1)
        b.inputs['Emission Strength'].default_value = emit
    return m


def materials():
    material('Enamel', (.76, .80, .95), .12, .34)
    material('Panel', (.40, .44, .60), .35, .42)
    material('Graphite', (.028, .036, .075), .5, .42)
    material('Chrome', (.45, .50, .64), .85, .24)
    material('Visor', (.10, .07, .24), .95, .07)
    material('Solar', (.018, .035, .16), .4, .42)
    material('Paint', (.36, .20, .86), .2, .32)
    material('Glow', (.80, .62, 1.), 0, .5, 1)
    material('Window', (1., .74, .48), 0, .5, 1)


# ---------------------------------------------------------------- modelling
class Kit:
    """Collects primitives, then joins them into one object with an origin."""
    def __init__(self):
        self.parts = []

    def add(self, mat, at=(0, 0, 0), rot=(0, 0, 0), scale=(1, 1, 1), smooth=True, bevel=0, segments=2):
        o = bpy.context.object
        o.data.materials.append(bpy.data.materials[mat])
        o.scale = scale
        bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
        if bevel:
            mod = o.modifiers.new('Bevel', 'BEVEL')
            mod.width, mod.segments, mod.limit_method = bevel, segments, 'ANGLE'
            bpy.ops.object.modifier_apply(modifier='Bevel')
        o.rotation_euler, o.location = rot, at
        if smooth:
            bpy.ops.object.shade_smooth_by_angle(angle=radians(38))
        self.parts.append(o)
        return o

    def box(self, mat, at, size, bevel=.02, segments=2, **k):
        bpy.ops.mesh.primitive_cube_add(size=1)
        return self.add(mat, at, scale=size, bevel=bevel, segments=segments, **k)

    def ball(self, mat, at, size, seg=24, **k):
        bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=seg*2//3, radius=1)
        return self.add(mat, at, scale=size if isinstance(size, tuple) else (size,)*3, **k)

    def rod(self, mat, at, r, h, r2=None, seg=20, bevel=0, **k):
        bpy.ops.mesh.primitive_cone_add(vertices=seg, radius1=r, radius2=r if r2 is None else r2, depth=h)
        return self.add(mat, at, bevel=bevel, **k)

    def ring(self, mat, at, r, t, seg=32, minor=8, **k):
        bpy.ops.mesh.primitive_torus_add(major_radius=r, minor_radius=t, major_segments=seg, minor_segments=minor)
        return self.add(mat, at, **k)

    def beam(self, mat, a, b, r, seg=8):
        a, b = Vector(a), Vector(b)
        return self.rod(mat, (a+b)/2, r, (b-a).length, seg=seg, rot=(b-a).to_track_quat('Z', 'Y').to_euler())

    def limb(self, mat, top, bottom, r1, r2, seg=18):
        """A tapered capsule hanging from top to bottom."""
        self.ball(mat, (0, 0, top), r1, seg)
        self.ball(mat, (0, 0, bottom), r2, seg)
        self.rod(mat, (0, 0, (top+bottom)/2), r2, top-bottom, r1, seg)

    def star(self, mat, at, r, depth, rot=(0, 0, 0)):
        """The four-point star used across the site, facing -Y."""
        pts = []
        for i in range(32):
            c, s = cos(i*tau/32), sin(i*tau/32)
            pts.append((r*c*abs(c)**2.4, r*s*abs(s)**2.4))
        verts = [(x, -depth, z) for x, z in pts] + [(x, 0, z) for x, z in pts]
        n = len(pts)
        faces = [tuple(range(n))] + [(i, i+n, (i+1) % n+n, (i+1) % n) for i in range(n)]
        mesh = bpy.data.meshes.new('Star')
        mesh.from_pydata(verts, [], faces)
        o = bpy.data.objects.new('Star', mesh)
        bpy.context.collection.objects.link(o)
        activate(o)
        return self.add(mat, at, rot, smooth=False)

    def join(self, name, at=(0, 0, 0), parent=None, ao=0):
        bpy.ops.object.select_all(action='DESELECT')
        for o in self.parts:
            o.select_set(True)
        bpy.context.view_layer.objects.active = self.parts[0]
        bpy.ops.object.join()
        o = bpy.context.object
        bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
        o.name = o.data.name = name+'Mesh'
        for uv in list(o.data.uv_layers):
            o.data.uv_layers.remove(uv)
        if ao:
            occlusion(o, ao)
        # Mesh compression recentres mesh nodes. An empty keeps the exact pivot.
        pivot = empty(name, at, parent)
        o.parent = pivot
        return pivot


def activate(o):
    bpy.ops.object.select_all(action='DESELECT')
    o.select_set(True)
    bpy.context.view_layer.objects.active = o


def occlusion(o, distance):
    """Bake contact shading into vertex colours, so the page needs no shadow maps."""
    o.data.color_attributes.new('AO', 'BYTE_COLOR', 'CORNER')
    scene = bpy.context.scene
    scene.render.engine = 'CYCLES'
    scene.cycles.samples = 24
    scene.world.light_settings.distance = distance
    scene.render.bake.target = 'VERTEX_COLORS'
    activate(o)
    bpy.ops.object.bake(type='AO')
    for c in o.data.color_attributes['AO'].data:
        v = .2+.8*c.color[0]
        c.color = (v, v, v, 1)


def empty(name, at=(0, 0, 0), parent=None):
    o = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(o)
    o.location, o.parent = at, parent
    return o


# ---------------------------------------------------------------- traveller
def traveller():
    """Faces -Y, about two units tall. Every joint is its own object for the page to pose."""
    root = empty('Traveller')
    k = Kit()
    k.box('Enamel', (0, 0, .08), (.66, .46, .66), .17, 5)
    k.box('Graphite', (0, 0, -.27), (.50, .38, .16), .07, 3)
    k.box('Enamel', (0, 0, -.40), (.54, .42, .20), .09, 4)
    k.ring('Paint', (0, 0, -.27), .235, .035, scale=(1.08, .86, 1))
    k.ring('Chrome', (0, 0, .43), .235, .045)
    # Chest console and the star
    k.box('Graphite', (0, -.225, .08), (.40, .10, .30), .035, 3)
    k.star('Glow', (0, -.274, .12), .10, .012)
    for i in range(3):
        k.box(('Window', 'Paint', 'Glow')[i], (-.10+.10*i, -.277, -.02), (.055, .012, .026), .004, 1)
    for s in (-1, 1):
        k.beam('Chrome', (s*.19, -.235, .03), (s*.30, -.10, -.15), .024)
        k.beam('Paint', (s*.25, -.215, .33), (s*.25, .21, .36), .035)
    # Life support and thrusters
    k.box('Panel', (0, .33, .12), (.56, .26, .68), .08, 4)
    k.box('Graphite', (0, .455, .16), (.36, .06, .40), .025, 2)
    k.star('Glow', (0, .485, .20), .11, .012, (0, 0, pi))
    k.box('Glow', (0, .487, .01), (.24, .012, .022), .004, 1)
    for s in (-1, 1):
        k.rod('Enamel', (s*.30, .35, .12), .085, .46, seg=18)
        k.ball('Enamel', (s*.30, .35, .35), .085, 18)
        k.ring('Paint', (s*.30, .35, .20), .086, .016, 20)
        k.rod('Chrome', (s*.20, .35, -.27), .11, .15, .06)
        k.rod('Glow', (s*.20, .35, -.345), .085, .01)
    k.beam('Chrome', (.21, .37, .44), (.25, .37, .88), .011)
    k.ball('Glow', (.25, .37, .88), .03, 12)
    k.join('Torso', parent=root, ao=.5)

    k = Kit()
    k.ball('Enamel', (0, 0, .30), (.375, .365, .365), 36)
    k.ball('Graphite', (0, -.105, .295), (.335, .285, .275), 36)
    k.ball('Visor', (0, -.135, .295), (.305, .275, .245), 40)
    for s in (-1, 1):
        k.rod('Graphite', (s*.365, .01, .29), .125, .06, rot=(0, pi/2, 0), bevel=.015)
        k.rod('Paint', (s*.40, .01, .29), .09, .04, rot=(0, pi/2, 0), bevel=.012)
        k.box('Glow', (s*.215, -.225, .555), (.09, .05, .05), .018, 2)
        k.box('Panel', (s*.215, -.195, .56), (.12, .06, .08), .025, 2)
    k.box('Paint', (0, .03, .655), (.10, .42, .05), .024, 3)
    k.join('Head', (0, 0, .45), root, ao=.4)

    for s, side in ((-1, 'R'), (1, 'L')):
        k = Kit()
        k.ball('Graphite', (0, 0, 0), .145, 20)
        k.limb('Enamel', -.07, -.27, .135, .115)
        k.ring('Paint', (0, 0, -.16), .128, .022, 24)
        for j in range(3):
            k.ring('Graphite', (0, 0, -.32-.035*j), .092, .026, 20)
        arm = k.join('Arm'+side, (s*.40, 0, .29), root, ao=.3)
        k = Kit()
        k.limb('Enamel', -.04, -.20, .112, .12)
        k.ring('Chrome', (0, 0, -.285), .10, .028, 24)
        k.ring('Paint', (0, 0, -.24), .118, .018, 24)
        k.ball('Graphite', (0, -.005, -.37), (.092, .075, .10), 20)
        for j in range(4):
            x = -.063+.042*j
            k.beam('Graphite', (x, -.02, -.43), (x*1.12, -.05, -.505), .025, 10)
            k.ball('Graphite', (x*1.12, -.05, -.505), .025, 10)
        k.beam('Graphite', (-s*.07, -.03, -.36), (-s*.12, -.07, -.43), .029, 10)
        k.ball('Graphite', (-s*.12, -.07, -.43), .029, 10)
        k.join('Forearm'+side, (0, 0, -.38), arm, ao=.3)

        k = Kit()
        k.ball('Graphite', (0, 0, 0), .15, 20)
        k.limb('Enamel', -.08, -.34, .155, .135)
        for j in range(2):
            k.ring('Graphite', (0, 0, -.41-.04*j), .108, .028, 20)
        k.box('Paint', (0, -.115, -.43), (.16, .07, .15), .032, 3)
        leg = k.join('Leg'+side, (s*.165, 0, -.44), root, ao=.3)
        k = Kit()
        k.limb('Enamel', -.05, -.25, .13, .14)
        k.ring('Chrome', (0, 0, -.31), .125, .028, 24)
        k.box('Panel', (0, -.055, -.42), (.25, .40, .20), .08, 4)
        k.box('Graphite', (0, -.055, -.515), (.26, .42, .07), .025, 2)
        k.box('Paint', (0, -.255, -.42), (.15, .03, .07), .012, 2)
        k.join('Shin'+side, (0, 0, -.45), leg, ao=.3)
    return root


# ---------------------------------------------------------------- stations
def solar(k, at, along, cells=4, width=1.5):
    """A truss with paired panels, extending from at in the x direction."""
    x, y, z = at
    length = cells*1.12+.5
    for dz in (-.12, .12):
        k.beam('Chrome', (x, y, z+dz), (x+along*length, y, z+dz), .035)
    for i in range(cells):
        cx = x+along*(.95+i*1.12)
        k.beam('Chrome', (cx-.5, y, z-.12), (cx+.5, y, z+.12), .022, 6)
        for s in (-1, 1):
            cz = z+s*(width/2+.28)
            k.box('Chrome', (cx, y+.015, cz), (1.04, .035, width+.06), .008, 1)
            for a in (-1, 0, 1):
                for b in range(4):
                    k.box('Solar', (cx+a*.33, y-.012, cz+(b-1.5)*width/4), (.30, .04, width/4-.035), .006, 1)


def station_a():
    """Pixel8: eight pixel pods around a stepped core."""
    rng = random.Random(8)
    root = empty('StationA')
    k = Kit()
    n, R = 8, 3.7
    for i in range(n):
        a = i*tau/n+tau/16
        out = Vector((cos(a), 0, sin(a)))
        rot = Matrix.Rotation(-a, 4, 'Y')
        def place(mat, x, y, z, size, bevel=.03, segments=2):
            k.box(mat, rot @ Vector((R+x, y, z)), size, bevel, segments, rot=(0, -a, 0))
        place('Enamel' if i % 2 else 'Panel', 0, 0, 0, (1.35, 1.35, 1.35), .16, 3)
        place('Graphite', .02, 0, 0, (1.42, 1.05, 1.05), .08)
        place('Paint', 0, 0, 0, (1.0, 1.42, 1.0), .08)
        place('Graphite', 0, 0, 0, (.88, 1.46, .88), .05)
        # Lit pixels, a different sprite on each pod
        for px in range(4):
            for pz in range(4):
                lit = rng.random()
                mat = 'Glow' if lit > .68 else 'Window' if lit > .5 else 'Solar'
                place(mat, -.3+.2*px, -.735, -.3+.2*pz, (.155, .05, .155), .012, 1)
        for _ in range(3):
            s = rng.choice((.24, .34, .46))
            place('Enamel', .72+s*.2, rng.uniform(-.35, .35), rng.uniform(-.38, .38), (s, s, s), .025, 1)
        b = a+tau/n
        k.beam('Chrome', out*R, (R*cos(b), 0, R*sin(b)), .30, 14)
        k.beam('Graphite', (R*cos(a+.24)*.97, 0, R*sin(a+.24)*.97), (R*cos(b-.24)*.97, 0, R*sin(b-.24)*.97), .36, 14)
        if i % 2:
            k.beam('Enamel', out*1.0, out*3.1, .15, 12)
            k.beam('Paint', out*1.9, out*2.2, .21, 12)
    k.join('RingA', parent=root, ao=1.4)
    k = Kit()
    k.box('Panel', (0, .25, 0), (1.7, 2.2, 1.7), .14, 3)
    k.box('Enamel', (0, -.75, 0), (1.25, 1.1, 1.25), .12, 3)
    k.box('Graphite', (0, -1.31, 0), (.86, .12, .86), .04)
    k.star('Glow', (0, -1.38, 0), .36, .03)
    for x in (-1, 1):
        for z in (-1, 1):
            k.box('Paint', (x*.72, .35, z*.72), (.42, 1.3, .42), .05)
    k.rod('Chrome', (0, 1.9, 0), .30, 1.4, rot=(pi/2, 0, 0))
    for s in (-1, 1):
        solar(k, (s*.2, 2.35, 0), s, 5, 1.7)
    k.beam('Chrome', (.5, .6, .8), (1.0, .6, 2.5), .04)
    k.rod('Enamel', (1.03, .55, 2.62), .06, .22, .42, rot=(radians(62), 0, radians(-18)))
    k.join('CoreA', parent=root, ao=1.4)
    return root


def station_b():
    """NCMH: a ward ring turning around a hub that carries a medical cross."""
    root = empty('StationB')
    k = Kit()
    R = 4.5
    k.ring('Enamel', (0, 0, 0), R, .62, 72, 18, rot=(pi/2, 0, 0))
    k.ring('Graphite', (0, -.36, 0), R, .40, 72, 12, rot=(pi/2, 0, 0))
    for r in (R-.60, R+.60):
        k.ring('Paint', (0, 0, 0), r, .075, 72, 8, rot=(pi/2, 0, 0))
    for i in range(48):
        a = i*tau/48
        if i % 12 == 0:
            continue
        k.box('Window' if i % 5 else 'Glow', (R*cos(a), -.755, R*sin(a)), (.17, .05, .34), .015, 1, rot=(0, -a, 0))
    for i in range(12):
        a = i*tau/12
        k.box('Panel', ((R+.55)*cos(a), .08, (R+.55)*sin(a)), (.30, .82, .74), .07, 2, rot=(0, -a, 0))
    for i in range(4):
        d = Vector((cos(i*pi/2), 0, sin(i*pi/2)))
        e = Vector((-d.z, 0, d.x))
        k.beam('Enamel', d*1.0, d*4.1, .25, 16)
        for s in (-1, 1):
            k.beam('Chrome', d*1.0+e*s*.42, d*4.0+e*s*.42, .04)
        for r in (1.7, 2.45, 3.2):
            k.box('Graphite', d*r, (.62, .62, .62), .07, rot=(0, -i*pi/2, 0))
            k.box('Window', d*r+Vector((0, -.32, 0)), (.26, .03, .10), .008, 1, rot=(0, -i*pi/2, 0))
        k.box('Panel', d*R, (1.15, 1.55, 1.7), .17, 3, rot=(0, -i*pi/2, 0))
        k.box('Paint', d*R+Vector((0, -.80, 0)), (.55, .06, 1.1), .025, 2, rot=(0, -i*pi/2, 0))
    k.join('RingB', parent=root, ao=1.6)
    k = Kit()
    k.rod('Enamel', (0, 0, 0), 1.16, 1.5, rot=(pi/2, 0, 0), seg=40, bevel=.16)
    k.ring('Paint', (0, -.62, 0), 1.10, .07, 48, rot=(pi/2, 0, 0))
    k.rod('Graphite', (0, -.75, 0), .92, .12, rot=(pi/2, 0, 0), seg=40, bevel=.03)
    k.box('Glow', (0, -.85, 0), (1.12, .16, .36), .05, 3)
    k.box('Glow', (0, -.85, 0), (.36, .16, 1.12), .05, 3)
    k.rod('Panel', (0, 1.6, 0), .82, 1.9, rot=(pi/2, 0, 0), seg=32, bevel=.10)
    for y in (1.0, 1.6, 2.2):
        k.ring('Graphite', (0, y, 0), .84, .06, 40, rot=(pi/2, 0, 0))
    k.rod('Chrome', (0, 3.2, 0), .34, 1.5, rot=(pi/2, 0, 0))
    k.rod('Enamel', (0, 4.2, 0), .72, .9, .5, rot=(pi/2, 0, 0), seg=28, bevel=.06)
    for s in (-1, 1):
        solar(k, (s*.2, 3.4, 0), s, 6, 2.2)
        k.beam('Chrome', (s*.5, 1.9, .5), (s*1.0, 1.9, 2.4), .035)
        k.ball('Glow', (s*1.0, 1.9, 2.4), .07, 12)
    k.join('CoreB', parent=root, ao=1.6)
    return root


# ---------------------------------------------------------------- wormhole
GATE_A, GATE_B = 44, 164


def center(y):
    """The bend of the throat. Straight at both mouths."""
    s = min(1, max(0, (y-GATE_A)/(GATE_B-GATE_A)))
    w = sin(pi*s)**2
    return Vector((14*w*sin(tau*s), y, 7*w*cos(3*pi*s)))


def frame(y):
    t = (center(y+.05)-center(y-.05)).normalized()
    side = t.cross(Vector((0, 0, 1))).normalized()
    return t, side, side.cross(t)


def tunnel():
    rings, sides = 128, 56
    verts, uvs, faces = [], [], []
    for i in range(rings+1):
        s = i/rings
        # Denser rings where the trumpets flare
        s = .5-.5*cos(pi*s)*(.6+.4*abs(cos(pi*s)))
        y = GATE_A+(GATE_B-GATE_A)*s
        d = min(y-GATE_A, GATE_B-y)
        r = 4.6+7.7*(max(0, 1-d/15)**2.6)
        _, side, up = frame(y)
        for j in range(sides+1):
            a = tau*j/sides
            verts.append(center(y)+r*(cos(a)*side+sin(a)*up))
            uvs.append((j/sides, s))
    w = sides+1
    for i in range(rings):
        for j in range(sides):
            faces.append((i*w+j, (i+1)*w+j, (i+1)*w+j+1, i*w+j+1))
    mesh = bpy.data.meshes.new('Tunnel')
    mesh.from_pydata(verts, [], faces)
    layer = mesh.uv_layers.new(name='UVMap')
    for loop in mesh.loops:
        layer.data[loop.index].uv = uvs[loop.vertex_index]
    o = bpy.data.objects.new('Tunnel', mesh)
    bpy.context.collection.objects.link(o)
    return o


def gate():
    k = Kit()
    R = 12.7
    k.ring('Panel', (0, 0, 0), R, .40, 128, 10, rot=(pi/2, 0, 0))
    k.ring('Glow', (0, -.10, 0), R-.42, .08, 128, 6, rot=(pi/2, 0, 0))
    k.ring('Graphite', (0, .55, 0), R+.18, .30, 96, 8, rot=(pi/2, 0, 0))
    for i in range(16):
        a = i*tau/16
        big = i % 4 == 0
        size = (1.9, 1.7, 2.3) if big else (1.15, 1.3, 1.25)
        rot = Matrix.Rotation(-a, 4, 'Y')
        def place(mat, x, y, z, s, bevel=.06):
            k.box(mat, rot @ Vector((R+x, y, z)), s, bevel, rot=(0, -a, 0))
        place('Enamel', .25, .1, 0, size, .18)
        place('Graphite', .3, .1, 0, (size[0]+.12, size[1]*.62, size[2]*.62))
        place('Paint', .25, .1, 0, (size[0]*.55, size[1]+.10, size[2]*.7))
        place('Glow', -.05, -.12-size[1]/2, 0, (size[0]*.5, .12, .16), .03)
        if big:
            place('Chrome', 1.6, .3, 0, (1.3, .3, .3), .08)
    first = k.join('GateA', (0, GATE_A, 0), ao=1.5)
    second = empty('GateB', (0, GATE_B, 0))
    second.rotation_euler = (0, 0, pi)
    copy = bpy.data.objects.new('GateBMesh', first.children[0].data)
    bpy.context.collection.objects.link(copy)
    copy.parent = second


# ---------------------------------------------------------------- flight
def key(o, f, at, q=None):
    o.location = at
    o.keyframe_insert('location', frame=f)
    if q is not None:
        o.rotation_mode = 'QUATERNION'
        if o.get('last'):
            q.make_compatible(Quaternion(o['last']))
        o['last'] = tuple(q)
        o.rotation_quaternion = q
        o.keyframe_insert('rotation_quaternion', frame=f)


def basis(face, head):
    """Orientation for a figure modelled facing -Y with its head along +Z."""
    z = Vector(head).normalized()
    y = -(Vector(face)-Vector(face).dot(z)*z).normalized()
    return Matrix((y.cross(z), y, z)).transposed().to_quaternion()


def flight():
    """Rig with a look-at target, then bake one transform per frame for glTF."""
    eye, aim, body = empty('Eye'), empty('Aim'), empty('Body')
    # Station A in front of the first mouth, station B seen with the second behind it.
    key(eye, 0, (-9, -9, 5));      key(aim, 0, (1.5, 18, 0))
    key(eye, 48, (-4.2, -3, 2.2)); key(aim, 48, (.6, 18, .3))
    key(eye, 84, (-5.2, 14, 3.4)); key(aim, 84, (-.4, 36, .4))
    key(eye, 106, (-1.4, 33, 1));  key(aim, 106, center(56))
    first, last, a, b = 118, 230, 45, 158
    for i in range(17):
        f = first+(last-first)*i/16
        y = a+(b-a)*i/16
        t, _, up = frame(y)
        key(eye, f, center(y)+up*.5)
        key(aim, f, center(y+7))
    key(eye, 248, (5.2, 175, 1.5));   key(aim, 248, (-2, 192, .4))
    key(eye, 268, (10.5, 196, 3.2));  key(aim, 268, (-1.4, 190, .2))
    key(eye, 288, (4.6, 209, 2.4));   key(aim, 288, (-.6, 187, .1))
    key(eye, 336, (-3.5, 213, 5));    key(aim, 336, (-.6, 187, -.5))

    up = Vector((0, 0, 1))
    key(body, 0, (-5.4, 3.4, -.6), basis((.9, -.5, .1), (.1, .1, 1)))
    key(body, 48, (-3.3, 5.4, .1), basis((.12, -.95, .05), (-.2, .05, 1)))
    key(body, 76, (-3.4, 17, 1.6), basis((.2, .3, -1), (.1, 1, .3)))
    key(body, 100, (-1.1, 35, .4), basis((0, .4, -1), (0, 1, .35)))
    for i in range(1, 17):
        f = first+(last-first)*(i-.4)/16
        y = a+(b-a)*(i-.4)/16+6.4
        t, side, n = frame(min(y, GATE_B))
        roll = tau*i/16
        off = Vector((sin(roll)*1.05, cos(roll)*.4+.45))
        belly = -(n*cos(.7*sin(roll))+side*sin(.7*sin(roll)))
        key(body, f, center(y)+side*off.x+n*off.y, basis(belly+t*.45, t+n*.42))
    key(body, 246, (1.6, 182, 1.2), basis((.2, .3, -1), (.1, 1, .25)))
    key(body, 268, (4.6, 195, .4), basis((.5, .8, -.3), (-.2, .4, 1)))
    key(body, 288, (.2, 200.6, .05), basis((.3, .92, .05), (-.16, 0, 1)))
    key(body, 336, (-.6, 201.6, .5), basis((.1, .98, .1), (.08, 0, 1)))

    camera = bpy.data.objects.new('Flight', bpy.data.cameras.new('Flight'))
    bpy.context.collection.objects.link(camera)
    camera.data.sensor_fit = 'VERTICAL'
    camera.data.angle = radians(44)
    camera.data.clip_end = 400
    bpy.context.scene.camera = camera
    rider = empty('Rider')
    baked = []
    for f in range(END+1):
        bpy.context.scene.frame_set(f)
        at = eye.matrix_world.translation.copy()
        d = aim.matrix_world.translation-at
        baked.append((at, d.to_track_quat('-Z', 'Y'), body.matrix_world.translation.copy(),
                      body.matrix_world.to_quaternion()))
    for f, (at, q, where, turn) in enumerate(baked):
        if f % 2 == 0:
            key(camera, f, at, q)
            key(rider, f, where, turn)
    for o in (eye, aim, body):
        bpy.data.objects.remove(o)
    bpy.context.scene.frame_end = END


def export(name, **options):
    bpy.ops.export_scene.gltf(filepath=str(ART/name), export_format='GLB', export_apply=True,
                              export_vertex_color='ACTIVE', export_all_vertex_colors=False,
                              export_extras=False, export_yup=True, **options)


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.world = bpy.data.worlds.new('World')
    bpy.context.scene.render.fps = 24
    materials()


if __name__ == '__main__':
    reset()
    traveller()
    export('traveller.glb', export_animations=False)
    reset()
    a, b = station_a(), station_b()
    a.location, a.rotation_euler = (3.4, 20, -.4), (radians(8), radians(6), radians(-24))
    b.location, b.rotation_euler = (-1.6, 187, .2), (radians(-7), radians(-5), radians(180+24))
    tunnel()
    gate()
    flight()
    export('wormhole.glb', export_cameras=True, export_animations=True,
           export_animation_mode='SCENE', export_force_sampling=True, export_optimize_animation_size=True)
