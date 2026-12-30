"""The shared exhibition cases and the miniature photography studio."""

import os
from math import cos, sin
from math import radians as rad

import bmesh
import bpy
import numpy as np

import clay as c
from clay import I, Part, T, V, Z, block, dye, layer, lin, paint


def palette():
    for a in [
        ("Case", "633626", "wood", 4),
        ("Foot", "42261F", "wood", 5),
        ("Bead", "92563C", "wood", 5),
        ("Panel", "623525", "wood", 5),
        ("Gilt", "F4B857", "brass"),
        ("Burnish", "B77934", "brass"),
        ("Light gold", "FFD283", "brass"),
        ("Gold", "E3A048", "brass"),
        ("Bronze", "794938", "metal"),
        ("Flame", "FFBF56", "glow"),
        ("Lamp", "FFDF84", "glow"),
        ("Silk", "FFE6C2", "silk", 32),
        ("Shoe", "422C25", "satin"),
        ("Sole", "2B2120", "clay"),
        ("Ink", "291E23", "satin"),
        ("Black felt", "39333B", "silk", 32),
        ("Ebony", "332424", "clay", 24),
        ("Pearl", "FFF2DB", "satin"),
        ("Tan", "CF9A64", "wood", 6),
        ("Bark", "8C4C2D", "wood", 3),
        ("Bough", "9B5732", "wood", 3),
        ("Oak", "B87242", "wood", 3.6),
        ("Honey", "CD874B", "wood", 5),
        ("Birch", "F1D29C", "wood", 6),
        ("Cream", "F8DEAD", "clay", 22),
        ("Walnut", "6F402B", "wood", 2),
        ("Rope", "E8B173", "clay", 26),
        ("Twine", "F5D198", "clay", 30),
        ("Reed", "839034", "matte", 22),
        ("Olive", "777C31", "matte", 23),
        ("New leaf", "B8BB49", "matte", 22),
        ("Grass", "929545", "matte", 27),
        ("Lawn", "80873B", "matte", 30),
        ("Sage", "717B3B", "matte", 25),
        ("Moss", "777C2C", "matte", 24),
        ("Fern", "536230", "matte", 23),
        ("Marigold", "F9BE51", "silk", 20),
        ("Butter", "FFD668", "silk"),
        ("Pollen", "D88725", "satin"),
        ("Rose", "F58C76", "silk"),
        ("Woodland", "4C5330", "matte", 20),
        ("Hedge", "79843B", "matte", 24),
        ("Olive tip", "A2A745", "matte", 22),
        ("Sandstone", "DFC297", "matte", 22),
        ("Pebble", "AF9175", "matte", 18),
        ("Shale", "857565", "matte", 21),
        ("Granite", "BAB098", "matte", 17),
        ("Mortar", "96755C", "matte", 21),
        ("Lip", "913E30"),
        ("Blush", "D87955"),
        ("Peach", "F4A578", "clay", 32),
        ("Skin", "ED996B", "clay", 34),
        ("Golden", "F4B883", "clay", 38),
        ("Chestnut", "B56540", "clay", 30),
        ("Umber", "925033", "clay", 30),
        ("Dark hair", "412721", "silk", 27),
        ("Hazel", "6D3525", "silk", 27),
        ("Curls", "935137", "silk", 32),
        ("Auburn", "9D4726", "silk", 29),
        ("Ash", "847261", "silk", 26),
        ("Wig", "F9DFC0", "silk", 32),
        ("Tweed", "4B4038", "matte", 38),
        ("Navy", "283954", "silk", 31),
        ("Blue", "354C68", "silk", 30),
        ("Flannel", "645553", "matte", 25),
        ("Biscuit", "D6AF78", "matte", 32),
        ("Claret", "723447", "silk", 35),
        ("Plum", "853C51", "silk", 35),
        ("Berry", "A65762", "silk", 31),
        ("Ochre", "C27C26", "silk", 30),
        ("Mustard", "E49E30", "silk", 30),
        ("Lemon", "F8BD49", "silk", 25),
        ("Petrol", "27525C", "silk", 30),
        ("Teal", "346975", "silk", 33),
        ("Scarf", "A92C26", "silk", 32),
    ]:
        dye(*a)


def inscription(text, width, h, depth, z, front, radius=0, space=1.26):
    """Cut the lettering to fit the panel. On the round case the glyphs wrap the rim."""
    name = "Gilding    /    " + text.title()
    f = bpy.data.curves.new(name, "FONT")
    path = "/System/Library/Fonts/Supplemental/Georgia.ttf"
    font = bpy.data.fonts.load(path, check_existing=False) if os.path.exists(path) else None
    if font:
        f.font = font
    f.body = text
    f.align_x = "CENTER"
    f.align_y = "CENTER"
    f.space_character = space
    f.extrude = 0.012
    f.bevel_depth = 0.0014
    f.bevel_resolution = 0
    f.resolution_u = 5
    ob = bpy.data.objects.new(name, f)
    c.fc.objects.link(ob)
    mesh = bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(ob, do_unlink=True)
    if f.users == 0:
        bpy.data.curves.remove(f)
    # The inscription is now geometry. Leave no machine-specific font reference.
    if font:
        bpy.data.fonts.remove(font)
    v = np.array([a.co[:] for a in mesh.vertices])
    v = (v - 0.5 * (v.min(0) + v.max(0))) / (v.max(0) - v.min(0)) * [width, h, depth]
    for a, (x, y, l) in zip(mesh.vertices, v):
        if radius:
            a.co = ((radius + l) * sin(x / radius), front + radius - (radius + l) * cos(x / radius), z + y)
        else:
            a.co = (x, front - l, z + y)
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=0.00003)
    bmesh.ops.dissolve_limit(
        bm, angle_limit=0.0005, verts=bm.verts[:], edges=bm.edges[:], use_dissolve_boundaries=False
    )
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    bm.to_mesh(mesh)
    bm.free()
    mesh.update()
    mesh.materials.append(paint("Gilt"))
    ob = bpy.data.objects.new(name, mesh)
    c.fc.objects.link(ob)
    ob.parent = c.root


def gem(p, at, s, rot=I):
    with p.local(T(at) @ rot):
        p.relief(
            "Gilt",
            [
                (0, s),
                (s * 0.38, s * 0.35),
                (s * 0.84, 0),
                (s * 0.38, -s * 0.35),
                (0, -s),
                (-s * 0.38, -s * 0.35),
                (-s * 0.84, 0),
                (-s * 0.38, s * 0.35),
            ],
            0.035,
            0.009,
        )


def round_case():
    layer("01   •   The turned case")
    with Part("Burr walnut   /   stepped foot") as p:
        p.turn("Foot", (0, 0, 0), [(5.75, 0), (5.84, 0.015), (5.9, 0.055), (5.91, 0.12), (5.87, 0.22)], 160)
        p.turn(
            "Case",
            (0, 0, 0),
            [
                (5.84, 0.1),
                (5.93, 0.125),
                (6, 0.195),
                (6.026, 0.28),
                (6.026, 1.41),
                (6.014, 1.47),
                (5.98, 1.505),
                (5.91, 1.512),
                (5.84, 1.474),
                (5.82, 1.42),
                (5.82, 0.93),
                (5.77, 0.87),
                (5.6, 0.84),
            ],
            192,
        )
        for z in (0.401, 1.221):
            p.turn(
                "Gilt",
                (0, 0, 0),
                [(6.024, z - 0.022), (6.035, z - 0.017), (6.035, z + 0.017), (6.024, z + 0.022)],
                192,
                loop=True,
            )
        for i in (-1, 1):
            a = i * 0.558
            gem(p, (6.036 * sin(a), -6.036 * cos(a), 0.811), 0.105, Z(a))
    inscription("THE BLACK SWAN", 5.76, 0.393, 0.026, 0.815, -6.036, 6.036, 1.245)


def long_case(w=15.4, d=9.35, h=1.45, r=1.65):
    layer("01   •   The lettered case")
    with Part("Stepped walnut plinth and gilt frame") as p:
        block(p, "Foot", (0, 0, 0.145), w - 0.38, d - 0.38, 0.29, r - 0.19, 0.105, 16)
        block(p, "Case", (0, 0, (h + 0.18) / 2), w, d, h - 0.18, r, 0.15, 16)
        fy = -d * 0.5
        z = 0.84
        # Raised, clipped-corner moulding. The inscription stays centered on the long side.
        corners = [
            (5.90, 0.413),
            (5.985, 0.33),
            (5.985, -0.33),
            (5.90, -0.413),
            (-5.90, -0.413),
            (-5.985, -0.33),
            (-5.985, 0.33),
            (-5.90, 0.413),
        ]
        p.tube("Gilt", [(x, fy - 0.014, z + t) for x, t in corners], 0.023, n=8, side=(0, 1, 0), loop=True)
        for i in (-1, 1):
            gem(p, (i * 3.91, fy - 0.022, z), 0.103)
            p.rod("Gilt", (i * 4.022, fy - 0.019, z), (i * 5.43, fy - 0.019, z), 0.014, 8)
    inscription("THE TROLLEY PROBLEM", 6.69, 0.368, 0.029, z, fy - 0.012, space=1.24)


def camera(az, el, span, target, aspect=1, distance=None):
    scene = c.scene
    if not scene.camera:
        camera = bpy.data.objects.new("Catalogue camera", bpy.data.cameras.new("Studio lens"))
        c.fc.objects.link(camera)
        scene.camera = camera
    camera = scene.camera
    camera.data.type = "ORTHO"
    camera.data.ortho_scale = span
    v = V((sin(rad(az)) * cos(rad(el)), -cos(rad(az)) * cos(rad(el)), sin(rad(el))))
    if distance:
        # Match the gallery's perspective at the given distance and framing.
        camera.data.type = "PERSP"
        camera.data.lens = camera.data.sensor_width * distance / span
    camera.location = V(target) + v * (distance or 32)
    camera.rotation_euler = (-v).to_track_quat("-Z", "Y").to_euler()
    camera.data.clip_end = 1000
    if sweep := scene.objects.get("Portrait backdrop"):
        sweep.rotation_euler.z = rad(az)


def portrait_studio(area, bg):
    # The marble portraits are photographed at eye level against a seamless grey sweep.
    panel = [(-100, 0), (15, 0)]
    panel += [(15 + 22 * sin(rad(a)), 22 * (1 - cos(rad(a)))) for a in range(3, 91, 3)]
    panel.append((37, 100))
    verts = [(x, y, z - 0.001) for y, z in panel for x in (-100, 100)]
    mesh = bpy.data.meshes.new("Sweep")
    mesh.from_pydata(verts, [], [(i, i + 1, i + 3, i + 2) for i in range(0, len(verts) - 2, 2)])
    mesh.shade_smooth()
    mesh.materials.append(paint("999DA3"))
    backdrop = bpy.data.objects.new("Portrait backdrop", mesh)
    c.fc.objects.link(backdrop)
    backdrop.display_type = "WIRE"
    bg.inputs[0].default_value = (0.74, 0.8, 1.0, 1)
    bg.inputs[1].default_value = 0.20
    at = (0, 0, 5.37)
    area("Softbox", (-17, -20.5, 27.6), 8940, 15.8, "FFF3E5", at)
    area("Bounce", (24.78, -3.82, 14.016), 1330, 22.2, "E2EFFF", at)
    area("Edge", (8.5, 18.9, 20.4), 6500, 11.6, "F5FAFF", at)
    area("Reflector", (19.27, -11.28, 7.767), 700, 7.42, "F0F5FF", at)


def studio(name, view, metal=True):
    layer("90   •   Photography")
    scene = c.scene
    portrait = name.endswith("Bust") or name in ("owlOfMinerva", "berkeleysTree")
    scene.world = bpy.data.worlds.new("Softbox")
    scene.world.use_nodes = True
    bg = scene.world.node_tree.nodes.get("Background")

    def area(name, at, w, size, hexcode, target=(0, 0, 1)):
        l = bpy.data.lights.new(name, "AREA")
        l.energy = w
        l.shape = "DISK"
        l.size = size
        l.color = lin(hexcode)
        ob = bpy.data.objects.new(name, l)
        c.fc.objects.link(ob)
        ob.location = at
        ob.rotation_euler = (V(target) - V(at)).to_track_quat("-Z", "Y").to_euler()

    if portrait:
        portrait_studio(area, bg)
    else:
        bg.inputs[0].default_value = (0.88, 0.904, 1.0, 1)
        bg.inputs[1].default_value = 0.44
        floor = bpy.data.meshes.new("Sweep")
        floor.from_pydata(
            [(-100, -100, -0.001), (100, -100, -0.001), (100, 100, -0.001), (-100, 100, -0.001)],
            [],
            [(0, 1, 2, 3)],
        )
        floor.materials.append(paint("DDD8D4"))
        backdrop = bpy.data.objects.new("Studio floor", floor)
        c.fc.objects.link(backdrop)
        backdrop.display_type = "WIRE"
        area("Warm key", (-8.5, -8, 15), 1740, 7, "FFE3C3")
        area("Window", (9, -5, 10), 760, 11, "E1EBFF")
        area("Honey edge", (-5, 7.8, 11.4), 3050, 4.2, "FFD09A", (0, 0, 2.5))
        area("Edge light", (4.6, 4.8, 13.5), 1080, 4.5, "FFF0D2", (0, 1, 1.8))
        area("Lettering bounce", (0, -13, 4.2), 445, 8, "FFF0D9", (0, -4, 1.4))
    camera(*view)
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 96
    scene.cycles.max_bounces = 5
    scene.cycles.diffuse_bounces = 3
    scene.cycles.glossy_bounces = 3
    scene.cycles.use_denoising = True
    scene.cycles.use_adaptive_sampling = True
    scene.cycles.adaptive_threshold = 0.014
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGB"
    scene.render.resolution_percentage = 100
    scene.render.resolution_x = scene.render.resolution_y = 1800
    scene.render.filepath = "//../Previews/" + name + ".png"
    scene.view_settings.view_transform = "AgX"
    try:
        scene.view_settings.look = "AgX - Medium High Contrast" if portrait else "AgX - High Contrast"
    except TypeError:
        pass
    scene.view_settings.exposure = -0.02
    if metal:
        cycles = bpy.context.preferences.addons["cycles"].preferences
        if "METAL" in {entry[0] for entry in cycles.get_device_types(bpy.context)}:
            cycles.compute_device_type = "METAL"
            cycles.refresh_devices()
            if any(d.type == "METAL" for d in cycles.devices):
                for d in cycles.devices:
                    d.use = d.type == "METAL"
                scene.cycles.device = "GPU"
    bpy.ops.object.select_all(action="DESELECT")
    for area in bpy.context.screen.areas:
        if area.type == "VIEW_3D":
            view = area.spaces.active
            view.region_3d.view_perspective = "CAMERA"
            view.overlay.show_overlays = False
            view.shading.color_type = "MATERIAL"
            view.region_3d.view_camera_zoom = 1
            view.clip_end = 1000
            view.region_3d.view_location = V((0, 0, 3))
            view.region_3d.view_distance = 18
