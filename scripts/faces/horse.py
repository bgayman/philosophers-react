"""Fit the app's SceneKit horse for a shoulder-to-shoulder portrait with Nietzsche."""

import sys
from math import cos, sin
from pathlib import Path

import bmesh
import bpy

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from masks import angles, loft

work = Path(sys.argv[sys.argv.index("--") + 1]).resolve()
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(work / "horse.gltf"))
# Keep the ears, dark eyes, diamond blaze, head, muzzle and nostrils from
# NietzchesHorse.scn. Smooth the seams on the original ceramic surfaces.
objects = bpy.data.objects
bpy.data.objects.remove(objects["neck"], do_unlink=True)
for ob in bpy.context.scene.objects:
    if ob.type != "MESH" or ob.name == "patch":
        continue
    mesh = ob.data
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.remove_doubles(bm, verts=list(bm.verts), dist=0.00001)
    bm.to_mesh(mesh)
    bm.free()
    mesh.normals_split_custom_set([(0, 0, 0)] * len(mesh.loops))
    for face in mesh.polygons:
        face.use_smooth = True
    if ob.name in ("earleft", "earright"):
        ob.scale.z *= 1.16
        ob.location.z += 0.004
    if ob.name in ("face", "nose", "nostrilRight", "nostrilLeft"):
        ob.modifiers.new("Round", "SUBSURF").levels = 1

# The long diagonal neck of the original bust obscures the wearer as
# they turn. Tuck it back under the poll in a short arch.
def section(name, color, path):
    rings = [[(x + rx * cos(a), y + ry * sin(a), z) for a in angles(16)] for x, y, z, rx, ry in path]
    return loft(name, color, (0, 0, 0), rings)


coat = tuple(objects["face"].active_material.diffuse_color[:3])
mane = (0.078, 0.045, 0.033)
section("Neck", coat, [
    (1, -43, -65, 28, 38), (1, -40, -90, 43, 56), (1, -49, -114, 46, 68),
    (1, -70, -138, 50, 73), (1, -91, -161, 57, 66), (1, -108, -184, 58, 54),
    (1, -125, -208, 43, 35), (1, -133, -216, 17, 13),
])
# With the camera running the wearer stands in front of the horse. Carry the
# neck down past the bottom of the picture so their shoulder has something to hide.
loft("Body", coat, (0, 0, 0), [
    [(1 + rx * cos(a), y, z + rz * sin(a)) for a in angles(16)] for y, z, rx, rz in [
        (-30, -128, 20, 24), (-52, -132, 47, 50), (-100, -140, 56, 60), (-160, -150, 64, 66),
        (-240, -160, 78, 74), (-340, -168, 96, 84), (-460, -172, 112, 92), (-640, -174, 120, 96),
    ]
])
section("Mane", mane, [
    (0, 27, -46, 9, 6), (0, 34, -69, 18, 14), (1, 32, -90, 16, 14),
    (1, 20, -117, 15, 16), (1, -1, -148, 15, 17), (1, -33, -177, 16, 16),
    (1, -77, -205, 15, 16), (1, -103, -218, 12, 14), (1, -128, -219, 4, 7),
])
section("Forelock", mane, [
    (1, 29, -79, 11, 6), (2, 38, -60, 19, 10), (4, 39, -35, 22, 11),
    (-2, 33, -15, 23, 11), (-8, 25, -3, 18, 11), (-17, 19, 0, 12, 7),
    (-23, 16, -1, 7, 4), (-26, 15, -3, 1, 1),
])
section("Flick", mane, [
    (8, 30, -53, 5, 4), (14, 35, -38, 13, 9), (18, 30, -21, 14, 8),
    (19, 23, -11, 11, 7), (14, 16, -4, 7, 5), (9, 14, -3, 1, 1),
])

# Preserve the common origin between the eyes in the packed model.
bpy.ops.object.select_all(action="DESELECT")
for area in bpy.context.screen.areas:
    if area.type == "VIEW_3D":
        view = area.spaces.active
        view.region_3d.view_perspective = "ORTHO"
        view.region_3d.view_rotation = (0.7071, 0.7071, 0, 0)
        view.region_3d.view_distance = 0.61
        view.overlay.show_overlays = False
        view.shading.color_type = "MATERIAL"
bpy.ops.wm.save_as_mainfile(filepath=str(work / "horse.blend"), compress=True)
bpy.ops.export_scene.gltf(
    filepath=str(work / "horse.glb"), export_format="GLB", export_apply=True, export_animations=False,
)
