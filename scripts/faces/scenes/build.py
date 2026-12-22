"""Create the editable Blender set, bake its light, and export the runtime mesh."""

import importlib
import random
import sys
from math import pi
from pathlib import Path

import bmesh
import bpy
import numpy as np

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
bpy.ops.wm.read_factory_settings(use_empty=True)
from studio import obj, scene, work

name, *args = sys.argv[sys.argv.index("--") + 2 :]
random.seed(37)
camera = obj(bpy.data.cameras.new("Selfie"), (0, 0, 0), "Selfie")
camera.rotation_euler.x = pi / 2
camera.data.lens = 36
scene.camera = camera
scene.render.engine = "CYCLES"
scene.render.resolution_x = scene.render.resolution_y = 768
scene.render.resolution_percentage = 100
scene.view_settings.view_transform = "Standard"
scene.cycles.samples = 24
scene.cycles.max_bounces = 3
scene.cycles.diffuse_bounces = 2
scene.cycles.use_denoising = True
scene.render.image_settings.file_format = "PNG"
scene.render.filepath = "//" + name + ".png"
module = importlib.import_module(name)
module.build()
bpy.context.view_layer.update()
# Open an editable set in the same view as the selfie preview.
bpy.ops.object.select_all(action="DESELECT")
for area in bpy.context.screen.areas:
    if area.type == "VIEW_3D":
        view = area.spaces.active
        view.region_3d.view_perspective = "CAMERA"
        view.overlay.show_overlays = False
        view.shading.color_type = "MATERIAL"
bpy.ops.wm.save_as_mainfile(filepath=str(work / (name + ".blend")), compress=True, relative_remap=False)
if "render" in args:
    bpy.ops.render.render(write_still=True)
if "bake" not in args:
    sys.exit()

bpy.ops.object.select_all(action="DESELECT")
for ob in scene.objects:
    if ob.type == "MESH":
        ob.select_set(True)
        bpy.context.view_layer.objects.active = ob
bpy.ops.object.join()
ob = bpy.context.object
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
data = ob.data

# Spend vertices on the surfaces where baked shadows are visible. A wall
# with only its four corners would interpolate straight through a shadow.
bm = bmesh.new()
bm.from_mesh(data)
sky_ids = {i for i, m in enumerate(data.materials) if "heights" in m}
for level in range(7):
    edges = []
    for edge in bm.edges:
        a, b = (v.co for v in edge.verts)
        p = (a + b) / 2
        if p.y < 0.4 or abs(p.x) > 1.3 * p.y or abs(p.z) > 0.7 * p.y:
            continue
        if edge.calc_length() > 0.045 * p.y and any(
            f.material_index not in sky_ids and f.calc_area() > 0.00015 * p.y**2 for f in edge.link_faces
        ):
            edges.append(edge)
    if not edges:
        break
    bmesh.ops.subdivide_edges(bm, edges=edges, cuts=1, use_grid_fill=True)
bm.to_mesh(data)
bm.free()
data.update()
baked = data.color_attributes.new(name="Light", type="FLOAT_COLOR", domain="CORNER")
data.color_attributes.active_color = baked
scene.cycles.samples = 64
bpy.ops.object.bake(
    type="COMBINED", target="VERTEX_COLORS", pass_filter={"COLOR", "DIFFUSE", "EMIT", "DIRECT", "INDIRECT"}
)
values = np.empty((len(data.loops), 4), dtype="f")
baked.data.foreach_get("color", values.ravel())
# Reconcile bake samples on either side of a shared edge without rounding
# corners or mixing colors across the boundaries of materials.
normals = np.empty((len(data.loops), 3), dtype="f")
data.corner_normals.foreach_get("vector", normals.ravel())
verts = np.empty(len(data.loops), dtype="i")
data.loops.foreach_get("vertex_index", verts)
keys = np.column_stack([verts, np.round(normals * 20)])
_, group = np.unique(keys, axis=0, return_inverse=True)
group = group.ravel()
lit = values[:, :3].max(axis=1) > 1e-8
count = np.maximum(1, np.bincount(group, weights=lit))
for channel in range(3):
    avg = np.bincount(group, weights=values[:, channel]) / count
    values[:, channel] = avg[group]
# The distant sky is unlit. Keep its gradient exact between the modeled
# horizon rings, independent of bake sampling and scene scale.
for slot in sky_ids:
    mat = data.materials[slot]
    corners = [i for p in data.polygons if p.material_index == slot for i in p.loop_indices]
    heights = [data.vertices[verts[i]].co.z for i in corners]
    for c, channel in enumerate(np.array(mat["colors"]).T):
        values[corners, c] = np.interp(heights, mat["heights"], channel)
values[:, 3] = 1
baked.data.foreach_set("color", values.ravel())
# The view moves only within a small box around the origin. Leave the
# backs on during baking for shadows, then omit permanently hidden faces.
bm = bmesh.new()
bm.from_mesh(data)
hidden = []
for f in bm.faces:
    p, n = f.calc_center_median(), f.normal
    if (
        n.dot(p) > 0.29 * abs(n.x) + 0.15 * abs(n.z) + 0.06
        or all(v.co.y < 0.1 for v in f.verts)
        or any(
            all(sign * v.co[axis] > factor * v.co.y + 0.35 for v in f.verts)
            for axis, factor in [(0, 1.1), (2, 0.6)]
            for sign in (-1, 1)
        )
    ):
        hidden.append(f)
bmesh.ops.delete(bm, geom=hidden, context="FACES")
bm.to_mesh(data)
bm.free()
data.update()
material = bpy.data.materials.new(name)
material.use_nodes = True
nodes, links = material.node_tree.nodes, material.node_tree.links
vertex = nodes.new("ShaderNodeVertexColor")
vertex.layer_name = "Light"
emission = nodes.new("ShaderNodeEmission")
links.new(vertex.outputs["Color"], emission.inputs["Color"])
links.new(emission.outputs[0], nodes["Material Output"].inputs["Surface"])
data.materials.clear()
data.materials.append(material)
scene.cycles.samples = 4
scene.cycles.use_denoising = False
scene.render.filepath = str(work / (name + "-baked.png"))
bpy.ops.render.render(write_still=True)
links.new(vertex.outputs["Color"], nodes["Material Output"].inputs["Surface"])
bpy.ops.export_scene.gltf(
    filepath=str(work / (name + ".glb")),
    export_format="GLB",
    export_vertex_color="ACTIVE",
    export_animations=False,
    export_texcoords=False,
    export_normals=False,
    export_materials="EXPORT",
)
