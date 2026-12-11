"""Renders the site's banner: philosopher busts from the iOS app's USDZ models in a row, seen straight on by an
orthographic camera.

    /Applications/Blender.app/Contents/MacOS/Blender -b -P render_banner.py -- OUT.png [WIDTH HEIGHT SAMPLES]

The busts come from ../../../Philosophers/Philosophers/*Bust.usdz (override with BUSTS_DIR).
"""
import math
import os
import sys

import bpy
from mathutils import Vector

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
OUT = os.path.abspath(argv[0]) if argv else os.path.abspath("banner.png")
WIDTH = int(argv[1]) if len(argv) > 1 else 2400
HEIGHT = int(argv[2]) if len(argv) > 2 else 1260
SAMPLES = int(argv[3]) if len(argv) > 3 else 256

HERE = os.path.dirname(os.path.abspath(__file__))
BUSTS_DIR = os.environ.get("BUSTS_DIR") or os.path.normpath(os.path.join(HERE, "../../../Philosophers/Philosophers"))
# Left to right across the picture.
BUSTS = ["millBust", "heideggerBust", "platoBust", "hobbesBust", "deBeauvoirBust"]
SPACING = 0.19
# How far each bust is turned towards the camera, and how far alternate busts step back. Both zero: a flat row
# of busts facing forwards, as in the original banner.
TURN = math.radians(float(os.environ.get("BANNER_TURN", 0)))
STAGGER = float(os.environ.get("BANNER_STAGGER", 0))

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

# Straight on, from slightly above so that the plinths' tops and the floor shadows show. For the classic
# isometric view use BANNER_ELEVATION=35.264 BANNER_AZIMUTH=45.
ELEVATION = math.radians(float(os.environ.get("BANNER_ELEVATION", 7)))
AZIMUTH = math.radians(float(os.environ.get("BANNER_AZIMUTH", 0)))
to_camera = Vector((math.sin(AZIMUTH) * math.cos(ELEVATION), -math.cos(AZIMUTH) * math.cos(ELEVATION), math.sin(ELEVATION)))
# The directions that run left to right on screen and away from the camera, along the ground.
across = Vector((math.cos(AZIMUTH), math.sin(AZIMUTH), 0))
away = Vector((-math.sin(AZIMUTH), math.cos(AZIMUTH), 0))


def import_bust(name):
    before = set(bpy.data.objects)
    bpy.ops.wm.usd_import(filepath=os.path.join(BUSTS_DIR, name + ".usdz"))
    added = [o for o in bpy.data.objects if o not in before]
    root = bpy.data.objects.new(name, None)
    scene.collection.objects.link(root)
    for obj in added:
        if obj.parent is None:
            obj.parent = root
    return root, [o for o in added if o.type == "MESH"]


def bounds(meshes):
    bpy.context.view_layer.update()
    lo, hi = Vector((1e9,) * 3), Vector((-1e9,) * 3)
    for obj in meshes:
        for corner in obj.bound_box:
            world = obj.matrix_world @ Vector(corner)
            lo = Vector(map(min, lo, world))
            hi = Vector(map(max, hi, world))
    return lo, hi


top = 0.0
for index, name in enumerate(BUSTS):
    root, meshes = import_bust(name)
    lo, hi = bounds(meshes)
    centre = (lo + hi) / 2
    offset = across * ((index - (len(BUSTS) - 1) / 2) * SPACING) + away * (STAGGER if index % 2 else -STAGGER)
    # Turn each bust about its own centre, put it on its spot and stand it on the floor.
    root.rotation_euler = (0, 0, TURN)
    turned = Vector((centre.x * math.cos(TURN) - centre.y * math.sin(TURN),
                     centre.x * math.sin(TURN) + centre.y * math.cos(TURN)))
    root.location = Vector((offset.x - turned.x, offset.y - turned.y, -lo.z))
    top = max(top, hi.z - lo.z)
    for obj in meshes:
        for polygon in obj.data.polygons:
            polygon.use_smooth = True

# Floor that catches shadows and fades into the backdrop colour.
bpy.ops.mesh.primitive_plane_add(size=40)
floor = bpy.context.object
material = bpy.data.materials.new("Floor")
material.use_nodes = True
bsdf = material.node_tree.nodes["Principled BSDF"]
bsdf.inputs["Base Color"].default_value = (0.82, 0.82, 0.83, 1)
bsdf.inputs["Roughness"].default_value = 0.85
floor.data.materials.append(material)

world = bpy.data.worlds.new("World")
world.use_nodes = True
world.node_tree.nodes["Background"].inputs["Color"].default_value = (0.9, 0.9, 0.92, 1)
world.node_tree.nodes["Background"].inputs["Strength"].default_value = 0.75
scene.world = world


def area_light(name, location, size, power, colour=(1, 1, 1)):
    data = bpy.data.lights.new(name, "AREA")
    data.shape = "DISK"
    data.size = size
    data.energy = power
    data.color = colour
    light = bpy.data.objects.new(name, data)
    light.location = location
    scene.collection.objects.link(light)
    target = Vector((0, 0, top / 2))
    light.rotation_euler = (target - Vector(location)).to_track_quat("-Z", "Y").to_euler()
    return light


# A large, soft key from the upper left of the picture, a fill from the right nearly as strong (so the right
# end of the row is not left dim), and plenty of ambient light,
# so that shadows are gentle and the highlights on the polished busts are broad.
area_light("Key", (-0.7, -2.0, 2.2), 4.5, 26, (1.0, 0.97, 0.93))
area_light("Fill", (1.3, -1.9, 1.5), 4.0, 24, (0.96, 0.97, 1.0))

camera_data = bpy.data.cameras.new("Camera")
camera_data.type = "ORTHO"
camera = bpy.data.objects.new("Camera", camera_data)
scene.collection.objects.link(camera)
scene.camera = camera
look_at = Vector((0, 0, top * 0.47))
camera.location = look_at + to_camera * 6
camera.rotation_euler = (look_at - camera.location).to_track_quat("-Z", "Y").to_euler()
# Wide enough for the row with a margin; tall enough for the busts at this picture shape.
row = SPACING * (len(BUSTS) - 1) + 0.24
needed_height = top * math.cos(ELEVATION) + 0.14
camera_data.ortho_scale = max(row, needed_height * WIDTH / HEIGHT)

scene.render.engine = "CYCLES"
scene.cycles.samples = SAMPLES
scene.cycles.use_denoising = True
preferences = bpy.context.preferences.addons["cycles"].preferences
try:
    preferences.compute_device_type = "METAL"
    preferences.get_devices()
    for device in preferences.devices:
        device.use = True
    scene.cycles.device = "GPU"
except Exception as error:  # CPU still renders it, slower.
    print("GPU unavailable:", error)
scene.render.resolution_x = WIDTH
scene.render.resolution_y = HEIGHT
scene.render.resolution_percentage = 100
scene.render.film_transparent = False
scene.view_settings.view_transform = "Standard"
scene.render.image_settings.file_format = "PNG"
scene.render.filepath = OUT
bpy.ops.render.render(write_still=True)
print("RENDERED", OUT)
