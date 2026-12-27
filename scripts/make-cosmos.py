"""Regenerate the unlit orbital meshes. Run blender -b -t 4 -P scripts/make-cosmos.py."""
from pathlib import Path
from math import cos, sin, tau
import bpy
from mathutils import noise

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.mesh.primitive_uv_sphere_add(segments=96, ring_count=48)
planet = bpy.context.object
planet.name = 'Planet'
bpy.ops.object.shade_smooth()

# Plane normal points up in glTF. Ring density and ice glints are animated in the shader.
segments = 360
verts = [(r*cos(tau*i/segments), r*sin(tau*i/segments), 0)
         for i in range(segments) for r in (1.13, 2.15)]
faces = [(i, i+1, (i+3)%len(verts), (i+2)%len(verts)) for i in range(0,len(verts),2)]
mesh = bpy.data.meshes.new('Ice')
mesh.from_pydata(verts, [], faces)
bpy.context.collection.objects.link(bpy.data.objects.new('Ice', mesh))

for i, (x, y, radius) in enumerate([(0.27,1.16,.077),(-0.24,-1.18,.085)]):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=4, location=(x, -0.4, y))
    moon = bpy.context.object
    moon.name = f'Moon{i}'
    for v in moon.data.vertices:
        p = v.co
        pits = noise.fractal(p * 4.2 + moon.location, 1, 2, 4)
        v.co *= radius * (1 + .045*pits)
    bpy.ops.object.shade_smooth()

out = Path(__file__).resolve().parents[1]/'src/cosmos/art/orbit.glb'
bpy.ops.export_scene.gltf(filepath=str(out),export_format='GLB',export_materials='NONE')
