"""Create the editable Blender set, bake its light, and export the runtime mesh."""

import importlib
import random
import sys
from math import pi
from pathlib import Path

import bmesh
import bpy
import numpy as np
from mathutils import Matrix

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
bpy.ops.wm.read_factory_settings(use_empty=True)
from studio import obj, rgb, scene, work

name, *args = sys.argv[sys.argv.index("--") + 2 :]
random.seed(37)
camera = obj(bpy.data.cameras.new("Selfie"), (0, 0, 0), "Selfie")
camera.rotation_euler.x = pi / 2
# Same 8:9 composition as the gallery's viewfinder (0.9 camera zoom).
camera.data.lens = 32.4
scene.camera = camera
scene.render.engine = "CYCLES"
scene.render.resolution_x = 896
scene.render.resolution_y = 1008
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
pitch = getattr(module, "PITCH", 0)
camera.rotation_euler.x -= pitch
# Only change Cycles device settings inside the factory-startup process.
cycles = bpy.context.preferences.addons["cycles"].preferences
if (
    sys.platform == "darwin"
    and "cpu" not in args
    and "METAL" in {entry[0] for entry in cycles.get_device_types(bpy.context)}
):
    cycles.compute_device_type = "METAL"
    cycles.refresh_devices()
    if any(d.type == "METAL" for d in cycles.devices):
        for device in cycles.devices:
            device.use = device.type == "METAL"
        scene.cycles.device = "GPU"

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
# A concave arch cap must remain open when an edge is split for lighting.
bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4], ngon_method="BEAUTY")
sky_ids = {i for i, m in enumerate(data.materials) if "heights" in m}
# Joining objects loses per-object shadow visibility. Make the sky transparent
# to bake rays, then restore its exact gradient as vertex data below.
for slot in sky_ids:
    tree = data.materials[slot].node_tree
    transparent = tree.nodes.new("ShaderNodeBsdfTransparent")
    tree.links.new(transparent.outputs[0], tree.nodes["Material Output"].inputs["Surface"])
for level in range(7):
    edges = []
    for edge in bm.edges:
        a, b = (v.co for v in edge.verts)
        p = (a + b) / 2
        if p.y < 0.4 or abs(p.x) > 1.3 * p.y or abs(p.z) > 0.7 * p.y:
            continue
        if edge.calc_length() > 0.027 * p.y and any(
            f.material_index not in sky_ids and f.calc_area() > 0.00010 * p.y**2 for f in edge.link_faces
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
print(f"{name}: {len(data.loops):,} corners to shade", flush=True)
scene.cycles.samples = 32 if "draft" in args else 128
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
slots = np.empty(len(data.polygons), dtype="i")
data.polygons.foreach_get("material_index", slots)
sizes = np.empty(len(data.polygons), dtype="i")
data.polygons.foreach_get("loop_total", sizes)
materials = np.repeat(slots, sizes)
keys = np.column_stack([verts, materials, np.round(normals * 20)])
_, group = np.unique(keys, axis=0, return_inverse=True)
group = group.ravel()
lit = values[:, :3].max(axis=1) > 1e-8
count = np.maximum(1, np.bincount(group, weights=lit))
for channel in range(3):
    avg = np.bincount(group, weights=values[:, channel]) / count
    values[:, channel] = avg[group]
light = values[:, :3]
light[:] = np.maximum(light, 0)
# The first sample on an intersecting edge can fall *inside* the adjacent
# solid. Preserve indirect light at the corners, especially under roof tiles.
base = np.array([tuple(m.diffuse_color[:3]) for m in data.materials], dtype="f")[materials]
ambient = scene.world.node_tree.nodes["Background"].inputs
ambient_rgb = np.array(ambient["Color"].default_value[:3]) * ambient["Strength"].default_value
fill = getattr(module, "FILL", 0.44)
light[:] = np.maximum(light, base * ambient_rgb * fill)
# Emissive geometry is independent of ambient occlusion and sample count.
for i, mat in enumerate(data.materials):
    if mat.name.startswith("*"):
        light[materials == i] = (
            np.array(mat.diffuse_color[:3])
            * mat.node_tree.nodes["Principled BSDF"].inputs["Emission Strength"].default_value
        )

# Compress each RGB channel separately so a hot light develops a bright core.
high = np.maximum(light - 0.67, 0)
light[:] = np.minimum(light, 0.67) + 0.33 * (1 - np.exp(-high / 0.33))
# Optional air perspective. The horizon itself keeps its exact ramp.
if hasattr(module, "HAZE"):
    start, density, tint = module.HAZE
    points = np.empty((len(data.vertices), 3), dtype="f")
    data.vertices.foreach_get("co", points.ravel())
    haze = 1 - np.exp(-np.maximum(points[verts, 1:2] - start, 0) * density)
    light[:] = light * (1 - haze) + haze * np.array(rgb(tint))
# The distant sky is unlit. Keep its gradient exact between the modeled
# horizon rings, independent of bake sampling and scene scale.
for slot in sky_ids:
    mat = data.materials[slot]
    corners = np.flatnonzero(materials == slot)
    heights = [data.vertices[int(verts[i])].co.z for i in corners]
    for c, channel in enumerate(np.array(mat["colors"]).T):
        values[corners, c] = np.interp(heights, mat["heights"], channel)
values[:, 3] = 1
baked.data.foreach_set("color", values.ravel())
# Some landscape compositions look down over water. Transform the finished
# vertices into the viewfinder frame, leaving the editable set upright.
if pitch:
    data.transform(Matrix.Rotation(pitch, 4, "X"))
    camera.rotation_euler.x += pitch
    data.update()
if "Pigment" in data.color_attributes:
    data.color_attributes.remove(data.color_attributes["Pigment"])
    data.color_attributes.active_color = data.color_attributes["Light"]
# Keep the backs for shadows, then omit permanently hidden faces. The
# standard view is at most 1.25 by 1/.9 at unit distance. A taller set
# can request a wider field of view for portrait phones in backdrop.ts.
min_zoom = getattr(module, "MIN_ZOOM", 0.9)
if hasattr(module, "MIN_ZOOM"):
    scene["minZoom"] = min_zoom
if hasattr(module, "PREVIEW_SPAN"):
    scene["previewSpan"] = module.PREVIEW_SPAN
vertical_limit = max(0.58, 0.5 / min_zoom + 0.02)
bm = bmesh.new()
bm.from_mesh(data)
hidden = []
for f in bm.faces:
    p, n = f.calc_center_median(), f.normal
    if (
        n.dot(p) > 0.29 * abs(n.x) + 0.15 * abs(n.z) + 0.06
        or all(v.co.y < 0.1 for v in f.verts)
        or any(
            all(sign * v.co[axis] > factor * v.co.y + margin for v in f.verts)
            for axis, factor, margin in [(0, 0.65, 0.35), (2, vertical_limit, 0.2)]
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
scene.cycles.samples = 8 if "draft" in args else 24
scene.cycles.use_denoising = False
scene.render.filepath = str(work / (name + "-baked.png"))
bpy.ops.render.render(write_still=True)
links.new(vertex.outputs["Color"], nodes["Material Output"].inputs["Surface"])
bpy.ops.export_scene.gltf(
    filepath=str(work / (name + ".glb")),
    export_format="GLB",
    export_vertex_color="ACTIVE",
    export_animations=False,
    export_extras="minZoom" in scene or "previewSpan" in scene,
    export_texcoords=False,
    export_normals=False,
    export_materials="EXPORT",
)
