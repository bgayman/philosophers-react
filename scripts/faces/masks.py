"""Build the Blender masks from the app's portraits. See README for export instructions."""

import sys
from functools import lru_cache
from itertools import pairwise
from math import cos, exp, pi, sin, tau
from pathlib import Path

import bmesh
import bpy
from mathutils import Vector

# Same linear colors and satin finish as the SceneKit heads.
SKIN = (0.9560, 0.5271, 0.4179)
CORAL = (0.9131, 0.2705, 0.1559)
EYE = (0.1095, 0.0130, 0.0048)
WALNUT = (0.1384, 0.0931, 0.0595)
CHESTNUT = (0.0823, 0.0482, 0.0262)
BLUE = (0.0356, 0.0887, 0.1812)
POWDER = (0.881, 0.813, 0.737)


@lru_cache(None)
def material(color):
    mat = bpy.data.materials.new("Porcelain")
    mat.use_nodes = True
    mat.use_backface_culling = True
    mat.diffuse_color = (*color, 1)
    shader = mat.node_tree.nodes["Principled BSDF"]
    shader.inputs["Base Color"].default_value = mat.diffuse_color
    shader.inputs["Roughness"].default_value = 0.64
    return mat


def xyz(point):
    # Work in glTF coordinates, in mm from the midpoint between the two eyes.
    x, y, z = point
    return Vector((x, -z, y)) * 0.001


def loft(name, color, origin, rings, closed=False):
    """Smooth a cage of cross-sections, keeping each part's pivot for the face rig."""
    n = len(rings[0])
    count = len(rings) * n
    faces = []
    for i in range(0, count if closed else count - n, n):
        for j in range(n):
            a, b = i + j, i + (j + 1) % n
            faces.append((a, b, (b + n) % count, (a + n) % count))
    if not closed:
        faces.extend([list(range(n)), list(range(count - n, count))])
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata([xyz(p) - xyz(origin) for ring in rings for p in ring], [], faces)
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
    # On the concave end of a rolled curl Blender may orient the entire shell inward.
    if bm.calc_volume(signed=True) < 0:
        bmesh.ops.reverse_faces(bm, faces=list(bm.faces))
    bm.to_mesh(mesh)
    bm.free()
    for face in mesh.polygons:
        face.use_smooth = True
    mesh.materials.append(material(color))
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    obj.location = xyz(origin)
    smooth = obj.modifiers.new("Round", "SUBSURF")
    smooth.levels = smooth.render_levels = 1
    return obj


def angles(n):
    return [tau * i / n for i in range(n)]


def oval(name, color, origin, width, height, depth, taper=0):
    x, y, z = origin
    rings = []
    for i in range(-4, 5):
        t = i * pi / 9
        r = cos(t) * (1 - taper * sin(t))
        rings.append(
            [(x + width * r * sin(a), y + height * sin(t), z + depth * r * cos(a)) for a in angles(12)]
        )
    loft(name, color, origin, rings)


def stroke(name, color, points, origin, closed=False, normal=(0, 0, 1)):
    """A tube with a round cross-section and variable weight."""
    rings = []
    for i, (x, y, z, r) in enumerate(points):
        before = i - 1 if i or closed else i
        after = (i + 1) % len(points) if closed else min(i + 1, len(points) - 1)
        tangent = (Vector(points[after][:3]) - Vector(points[before][:3])).normalized()
        side = tangent.cross(Vector(normal)).normalized()
        up = side.cross(tangent)
        rings.append([Vector((x, y, z)) + r * (side * cos(a) + up * sin(a)) for a in angles(8)])
    return loft(name, color, origin, rings, closed)


def lip_or_brow(name, color, origin, width, radius, slope=0, bend=0, curve=0, rounded=False):
    x, y, z = origin
    ends = [(1, 0.32), (0.98, 0.74), (0.9, 1), (0.73, 1), (0.38, 1)]
    if rounded:
        edge = 2 * radius / width
        ends = [(1 - edge * (1 - cos(t)), sin(t)) for t in (0.17, 0.53, 0.99, pi / 2)]
    points = [(-t, r) for t, r in ends] + [(0, 1)] + ends[::-1]
    stroke(
        name,
        color,
        [(x + t * width / 2, y + slope * t + bend * t * t, z - curve * t * t, r * radius) for t, r in points],
        origin,
    )


def signed_power(v, p):
    return (-1 if v < 0 else 1) * abs(v) ** p


def contour(a, y, rx, front, back):
    return (
        rx * signed_power(sin(a), 0.72),
        y,
        (front + back) / 2 + (front - back) / 2 * signed_power(cos(a), 0.66),
    )


def skull(profile, fit_scale):
    face = loft("face", SKIN, (0, 0, -81), [[contour(a, *row) for a in angles(24)] for row in profile])
    face["metresPerUnit"] = 0.26
    face["fitScale"] = fit_scale


def head(rawls):
    # The jaw narrows into a high little chin on Machiavelli. Rawls has wider,
    # squarer cheeks. Both share the softly flattened planes of the app's faces.
    jaw = (
        [
            (-115, 26, -22, -111),
            (-111, 51, -11, -136),
            (-94, 73, 0, -153),
            (-70, 84, 5, -163),
            (-38, 86, 6, -168),
        ]
        if rawls
        else [
            (-119, 15, -24, -98),
            (-115, 34, -10, -119),
            (-98, 56, -2, -143),
            (-75, 69, 3, -157),
            (-37, 78, 6, -165),
        ]
    )
    profile = jaw + [
        (-5, 86 if rawls else 82, 6, -169),
        (35, 86, 6, -170),
        (75, 86, 5, -168),
        (101, 81, 0, -162),
        (121, 66, -13, -149),
        (134, 42, -33, -129),
        (137, 17, -61, -103),
    ]
    # The close-cropped hair needs more clearance around the wearer's temples.
    skull(profile, 1.065 if rawls else 1.135)


def features(rawls):
    brown = CHESTNUT if rawls else WALNUT
    for sign, side in [(-1, "Right"), (1, "Left")]:
        center = sign * (39 if rawls else 38)
        oval("ear" + side, CORAL, (sign * (86 if rawls else 83), -7, -64), 13.4, 26, 15)
        oval("eye" + side, EYE, (center, 0, 0), 10.7, 11.2, 10.7)
        lift = 0 if rawls else (2.5 if sign > 0 else -0.6)
        lip_or_brow(
            "eyebrow" + side,
            brown,
            (center, 33 + lift, 4.8),
            46,
            7.2,
            0.3 * sign if rawls else 1.6 * sign,
            -0.7,
            2,
        )
        oval(
            "nostril" + side, CORAL, (sign * (19.3 if rawls else 14.7), -29, 7), 7.1 if rawls else 5.8, 10.4, 8
        )
    if rawls:
        oval("nose", CORAL, (0, -8, 8), 19, 39, 20, 0.31)
        lip_or_brow("mouth", (0.913, 0.338, 0.228), (0, -72, 4.8), 64, 5.8, bend=-1.5)
        folds = stroke(
            "smileLine",
            (0.902, 0.393, 0.292),
            [
                (36, -48, 2.8, 0.4),
                (43, -55, 1.1, 2),
                (46, -65, -0.9, 2.8),
                (44, -78, -3.1, 2.8),
                (35, -90, -7.4, 0.35),
            ],
            (0, -66, 0),
        )
        # Mirror around the center of the face so both folds share one expression pivot.
        folds.modifiers.new("Both cheeks", "MIRROR")
    else:
        oval("nose", CORAL, (0, -10, 7.7), 13.6, 42, 17.8, 0.38)
        lip_or_brow("mouth", CORAL, (0, -76, 2.6), 54, 5.5, curve=2.1)


def interpolate(points, x):
    for (a, start), (b, end) in pairwise(points):
        if x <= b:
            return start + (end - start) * (x - a) / (b - a)
    return points[-1][1]


def hair(rawls):
    # Follow the temples around the ears into the nape. Wrap the rim under
    # the scalp so there is no open edge when viewed from the side.
    if rawls:
        hairline = [
            (0, 108),
            (0.36, 104),
            (0.62, 98),
            (0.95, 76),
            (1.07, 51),
            (1.12, -7),
            (1.24, -15),
            (1.35, -10),
            (1.47, 9),
            (1.83, 5),
            (2.1, -47),
            (2.6, -63),
            (pi, -64),
        ]
    else:
        hairline = [
            (0, 101),
            (0.24, 103),
            (0.53, 111),
            (0.7, 118),
            (0.9, 112),
            (1.12, 92),
            (1.29, 58),
            (1.36, 12),
            (1.48, 6),
            (1.65, 12),
            (2.02, -26),
            (2.55, -44),
            (pi, -49),
        ]
    # Rounded crown, separate from the brow so it can move with expressions.
    profile = [
        (-80, 81),
        (-25, 85),
        (60, 86),
        (80, 85),
        (97, 81),
        (108, 75),
        (119, 66),
        (128, 53),
        (133, 41),
        (137, 16),
    ]

    def point(a, t, thickness):
        start = interpolate(hairline, abs(a))
        sweep = exp(-(((a + 0.65) / 0.72) ** 2)) if rawls else 0
        if rawls:
            start += 7 * exp(-(((a - 0.48) / 0.32) ** 2)) - 23 * sweep
        y = start + (137 - start) * t
        radius = interpolate(profile, y)
        x, _, z = contour(a, y, radius, radius - 81, -81 - radius)
        # Extra volume beyond the temples on the long side of Rawls's part.
        rise = max(0, (y - 78) / 59)
        offset = thickness * (1 + sweep * (1 - rise**4) * 0.95)
        x += offset * (1 - rise**3) * sin(a)
        z += offset * (1 - rise**3) * cos(a)
        y += offset * rise**2
        if rawls:
            # Combed over the left temple with a low, rounded crest.
            x -= 13 * rise**3 + 10 * rise * max(0, -sin(a)) ** 2 * (1 - rise**6)
            y += (4 - 0.115 * x) * rise**2
        return (x, y, z)

    depth = 10 if rawls else 6
    sections = [(0.08, -18), (0, -5), (0, depth * 0.65), (0.028, depth), (0.07, depth)]
    sections += [(t, depth) for t in (0.14, 0.25, 0.37, 0.49, 0.6, 0.7, 0.8, 0.88, 0.94, 0.98, 1)]
    loft(
        "hairtop",
        CHESTNUT if rawls else WALNUT,
        (0, 0, -81),
        [[point(a - pi, t, thickness) for a in angles(64)] for t, thickness in sections],
    )


def peruke(*, in_the_round=False):
    """Sweep the crown from the hairline to the nape, with a soft side part."""
    # Depth, width, top and bottom of each section, setback at temples, comb direction.
    sections = [
        (-42, 56, 89, 34, 10, -25),
        (-19, 74, 103, 35, 25, -34),
        (-10, 78, 111, 33, 21, -34),
        (-8, 81, 120, 28, 24, -28),
        (-14, 84, 131, 22, 26, -16),
        (-27, 89, 143, 11, 27, -2),
        (-48, 94, 152, -11, 20, 10),
        (-75, 97, 155, -40, 13, 20),
        (-101, 98, 154, -66, 5, 21),
        (-128, 98, 148, -77, -3, 18),
        (-153, 94, 135, -80, -11, 11),
        (-171, 82, 113, -79, -15, 3),
        (-183, 65, 89, -67, -12, -3),
        (-190, 39, 62, -47, -6, -8),
        (-193, 18, 39, -20, -2, -11),
    ]
    if in_the_round:
        # On a rotating bust the back is visible. Close the swept locks at the nape.
        sections.append((-194, 6, 19, -1, 0, -11))
    rings = []
    for z, width, top, bottom, bow, comb in sections:
        ring = []
        for a in angles(80):
            u, c = sin(a), cos(a)
            x = width * u
            y = (top + bottom + (top - bottom) * signed_power(c, 0.68)) / 2
            # Broad, curved ridges flow back from the slightly off-center part.
            wave = (1 + cos((x - comb + 8 * u**2) * tau / 58)) / 2
            lock = (wave**0.37 - 0.55) * max(0, c)
            if in_the_round:
                lock *= max(0, min(1, (190 + z) / 42))
            fringe = max(0, 1 + z / 38)
            y += lock * (18 - fringe * 13) + fringe * 9 * sin(pi * u) ** 2
            front = z - bow * u**2 + lock * (16 - fringe * 11)
            ring.append((x, y, front))
        rings.append(ring)
    crown = loft("hairtop", POWDER, (0, 0, -81), rings)

    # Taper the groove where the roll turns in on itself at the temple.
    def roll(side, x, y, z, r, slope):
        rings = []
        for radius, depth in [
            (0.12, 0.89),
            (0.27, 0.87),
            (0.32, 0.66),
            (0.36, 0.67),
            (0.48, 0.91),
            (0.65, 0.92),
            (0.88, 0.72),
            (1.02, 0.36),
            (1.08, -0.27),
            (1.15, -1.78),
            (1.05, -3.20),
            (0.74, -4.18),
            (0.23, -4.66),
        ]:
            ring = []
            for a in angles(16):
                curl = max(0, 1 - radius) if depth > 0 else 0
                turn = ((a + 2.4 + 0.04 * slope) % tau) / tau
                groove = min(1, 4 * min(turn, 1 - turn)) ** 2
                d = depth + min(1, 2 * curl) * (1 - groove) * (0.98 - depth)
                t = max(0, -depth) / 4.66
                arc = radius * (1 + 1.9 * curl * (turn - 0.5) * groove)
                dx = r * (arc * cos(a) - 0.22 * curl + 0.34 * sin(pi * t) - 1.55 * t * t)
                dy = r * (arc * sin(a) - 0.10 * curl) + slope * t + sin(pi * t) * 7
                ring.append((side * (x + dx), y + dy, z + r * d - 0.38 * dx))
            rings.append(ring)
        return loft("Roll", POWDER, (0, 0, -81), rings)

    locks = [
        (91, 77, -39, 24, 19),
        (97, 36, -34, 26, 10),
        (99, -6, -61, 26, -1),
        (93, -44, -65, 24, -7),
    ]
    # One pivot keeps the entire wig fitted when the jaw opens.
    bpy.ops.object.select_all(action="DESELECT")
    for side in (-1, 1):
        for section in locks:
            roll(side, *section).select_set(True)
    crown.select_set(True)
    bpy.context.view_layer.objects.active = crown
    bpy.ops.object.join()


def rousseau(*, in_the_round=False):
    # Gallery bust proportions relative to the eye line, scaled to the wearable heads.
    skull(
        [
            (-128, 18, -24, -113),
            (-122, 42, -13, -133),
            (-104, 65, -4, -145),
            (-81, 78, 2, -155),
            (-47, 81, 5, -159),
            (-12, 82, 6, -161),
            (29, 85, 7, -163),
            (61, 86, 8, -164),
            (82, 83, 5, -161),
            (100, 74, -4, -152),
            (116, 57, -21, -135),
            (126, 31, -47, -109),
        ],
        1.09,
    )
    for sign, side in [(-1, "Right"), (1, "Left")]:
        oval("ear" + side, (0.935, 0.391, 0.271), (sign * 80, -9, -34), 15, 17, 16)
        oval("eye" + side, EYE, (sign * 39, 0, 0), 10.7, 11.2, 10.7)
        lip_or_brow("eyebrow" + side, POWDER, (sign * 39, 31, 4.2), 50, 10.4, curve=3.2, rounded=True)
        oval("nostril" + side, CORAL, (sign * 17.5, -26, 7.8), 6.7, 9.8, 9)
    oval("nose", CORAL, (0, -6, 9), 16, 39, 19, 0.32)
    lip_or_brow("mouth", CORAL, (0, -71, 2.8), 45, 6.9, curve=1.3, rounded=True)
    for part, y in [("wrinkletop", 73), ("wrinklebottom", 58)]:
        line = []
        for i in range(-8, 9):
            t = i / 8
            height = y - 3.5 * cos(4.5 * t)
            depth = 6.4 - 8 * abs(t) ** 2.5 - 0.13 * max(0, height - 63)
            line.append((52 * t, height, depth, 2.5 - 2 * t**6))
        stroke(part, (0.914, 0.367, 0.252), line, (0, y, 5))
    peruke(in_the_round=in_the_round)


def hegel():
    """The avatar's tall domed brow, level eyebrows and small flared lip."""
    profile = [
        (-107, 24, -15, -114),
        (-106, 38, -9, -128),
        (-98, 56, -2, -143),
        (-82, 73, 2, -156),
        (-64, 83, 5, -165),
        (-38, 87, 6, -168),
        (0, 87, 6, -169),
        (44, 87, 6, -169),
        (69, 87, 5, -167),
        (89, 83, 1, -163),
        (107, 73, -8, -154),
        (120, 59, -22, -140),
        (130, 39, -42, -120),
        (133, 19, -62, -100),
    ]
    skull(profile, 1.085)
    for sign, side in [(-1, "Right"), (1, "Left")]:
        x = sign * 38.5
        oval("eye" + side, EYE, (x, 0, 0), 10.6, 11.1, 10.7)
        oval("ear" + side, CORAL, (sign * 88, -6, -62), 12.2, 24, 15)
        lip_or_brow("eyebrow" + side, WALNUT, (x, 33.5, 4.5), 49, 7.6, curve=3, rounded=True)
        oval("nostril" + side, CORAL, (sign * 16, -28, 7.5), 6.5, 10.6, 8.2)
    oval("nose", CORAL, (0, -7, 8), 14.8, 40, 18, 0.33)

    # A shallow trapezoid wrapped around the lower face, with soft corners.
    lip = [(-6.6, 31, 1.1), (-6.2, 34, 3.4), (-4, 34, 5), (3.4, 31, 5), (6.1, 28, 3.4), (6.4, 26, 1.1)]
    rings = []
    for y, width, depth in lip:
        ring = []
        for a in angles(20):
            x = width * signed_power(sin(a), 0.7)
            ring.append((x, y - 72, 3.1 - 0.002 * x * x + depth * signed_power(cos(a), 0.5)))
        rings.append(ring)
    loft("mouth", (0.942, 0.362, 0.256), (0, -72, 3.1), rings)
    hegel_hair(profile)


def hegel_hair(profile):
    # Sweep a thin cap from the receding hairline, around each ear and down to the nape.
    edge = [
        (0, 131), (0.5, 130), (0.84, 126), (1.06, 113), (1.15, 89), (1.16, 44),
        (1.17, 0), (1.2, -26), (1.27, -39), (1.34, -38), (1.4, -20), (1.45, 17),
        (1.68, 13), (1.94, -39), (2.6, -56), (pi, -59),
    ]
    sections = [[(row[0], row[i]) for row in profile] for i in (1, 2, 3)]

    def point(a, t, thickness):
        low = interpolate(edge, abs(a))
        y = low + (133 - low) * t
        x, _, z = contour(a, y, *(interpolate(section, y) for section in sections))
        rise = max(0, (y - 75) / 58)
        # Turn out the ends of the hair just in front of each ear.
        curl = exp(-(((abs(a) - 1.31) / 0.143) ** 2)) * min(1, max(0, (-y - 11) / 24))**1.7
        d = thickness * (1 - rise**3) + 13.5 * curl
        return x + d * sin(a), y + thickness * 0.79 * rise**2, z + d * cos(a)

    bpy.ops.object.select_all(action="DESELECT")
    rim = [(0.06, -13), (0, -4), (0, 4), (0.025, 8)]
    rim += [(t, 8) for t in (0.07, 0.17, 0.3, 0.44, 0.58, 0.7, 0.79, 0.87, 0.93, 0.97, 0.99, 1)]
    pivot = (0, 0, -81)
    crown = loft("hairtop", WALNUT, pivot, [[point(a - pi, t, d) for a in angles(104)] for t, d in rim])
    crown.select_set(True)
    # Six tapered locks. Follow the curvature of the high forehead, from
    # the crown down to the individual tips in the flat illustration.
    locks = [(-19, -54, 100, 6.2), (-12, -23, 89, 3.3), (-6, -16, 80, 3.1),
             (0, -4, 80, 3.1), (7, 24, 105, 4.6), (14, 38, 119, 5.5)]
    for root, tip, end, width in locks:
        rings = []
        for t in (0, 0.09, 0.19, 0.3, 0.43, 0.58, 0.72, 0.84, 0.94, 0.99, 1):
            x = root + (tip - root) * t ** (2.25 if root < -15 else 1.57)
            y = 133 - (133 - end) * t**1.65
            rx, front, back = [interpolate(section, y) for section in sections]
            z = (front + back) / 2 + (front - back) / 2 * max(0, 1 - abs(x / rx)**(2 / 0.72))**0.33
            radius = width * (1 - t**1.8) + 0.61
            rings.append([(x + radius * sin(a), y + (3 + 4 * cos(a)) * (1 - t)**4,
                           z + 0.58 + min(5.6, radius * 1.5) * cos(a)) for a in angles(10)])
        loft("Lock", WALNUT, pivot, rings).select_set(True)
    bpy.context.view_layer.objects.active = crown
    bpy.ops.object.join()

    # Both sideburns use the same cheek displacement as the face.
    side = [(83, -13, -39, 3, 5), (85, -24, -37, 7, 12), (86, -39, -37, 7, 16),
            (84, -54, -35, 7, 15), (78, -66, -34, 6.6, 12), (75, -73, -33, 5, 9),
            (74, -77, -33, 2.6, 5), (74, -78, -33, 0.8, 2)]
    rings = [[(x + w * sin(a), y, z + d * cos(a)) for a in angles(12)] for x, y, z, w, d in side]
    sideburns = loft("sideburns", (0.326, 0.24, 0.19), pivot, rings)
    sideburns.modifiers.new("Both sides", "MIRROR")
    puff_cheeks(sideburns)


def glasses():
    for sign, side in [(-1, "Right"), (1, "Left")]:
        # Soft square acetate frames. A little heavier above the lenses.
        rim = []
        for i, (dx, dy) in enumerate([(17, 12), (-17, 12), (-17, -12), (17, -12)]):
            for j in range(5):
                a = (i + j / 4) * pi / 2
                x, y = dx + 10 * cos(a), dy + 10 * sin(a)
                rim.append((sign * 39 + x, y, 20 - sign * x * 0.09, 3.3 + 0.026 * y))
        stroke("frame" + side, BLUE, rim, (sign * 39, 0, 20), closed=True)
        arm = [
            (64, 11, 17.5, 3),
            (69, 12, 17, 3.2),
            (80, 13, 10, 3),
            (91, 15, -6, 2.7),
            (99, 18, -35, 2.7),
            (100, 19, -55, 2.7),
            (100, 17, -70, 3),
            (96, 8, -82, 3),
        ]
        stroke(
            "temple" + side,
            BLUE,
            [(sign * x, y, z, r) for x, y, z, r in arm],
            (sign * 86, 16, -20),
            normal=(0, 1, 0),
        )
    stroke(
        "bridge",
        BLUE,
        [
            (-15, 19, 21.7, 2.9),
            (-12, 19, 22.5, 2.9),
            (-8, 20, 24, 2.8),
            (0, 20.5, 25, 2.8),
            (8, 20, 24, 2.8),
            (12, 19, 22.5, 2.9),
            (15, 19, 21.7, 2.9),
        ],
        (0, 20, 25),
    )


def puff_cheeks(obj):
    """Move the cheeks and both folds together, leaving the scalp and ears alone."""
    bpy.context.view_layer.objects.active = obj
    for modifier in list(obj.modifiers):
        bpy.ops.object.modifier_apply(modifier=modifier.name)
    obj.shape_key_add(name="Basis")
    cheek = obj.shape_key_add(name="cheekPuff")
    cheek.value = 0
    for point in cheek.data:
        x, y, z = point.co + obj.location
        amount = exp(-(((z + 0.047) / 0.034) ** 2) - ((y - 0.019) / 0.049) ** 2)
        point.co.x += x * 0.184 * amount


def build(folder, name):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    material.cache_clear()
    if name == "hegel":
        hegel()
    elif name == "rousseau":
        rousseau()
    else:
        rawls = name == "rawls"
        head(rawls)
        hair(rawls)
        features(rawls)
    puff_cheeks(bpy.data.objects["face"])
    if name == "rawls":
        puff_cheeks(bpy.data.objects["smileLine"])
        glasses()
    for area in bpy.context.screen.areas:
        if area.type == "VIEW_3D":
            view = area.spaces.active
            view.region_3d.view_perspective = "ORTHO"
            view.region_3d.view_rotation = (0.7071, 0.7071, 0, 0)
            view.region_3d.view_distance = 0.57
            view.overlay.show_overlays = False
            view.shading.color_type = "MATERIAL"
    bpy.ops.wm.save_as_mainfile(filepath=str(folder / (name + ".blend")), compress=True)
    # Applying modifiers in the exporter discards shape keys. Apply only
    # the remaining subdivision cages here, after saving the editable file.
    for obj in bpy.context.scene.objects:
        if obj.modifiers:
            bpy.context.view_layer.objects.active = obj
            bpy.ops.object.modifier_apply(modifier="Round")
    bpy.ops.export_scene.gltf(
        filepath=str(folder / (name + ".glb")),
        export_format="GLB",
        export_extras=True,
        export_yup=True,
        export_animations=False,
    )


if __name__ == "__main__":
    work = Path(sys.argv[sys.argv.index("--") + 1]).resolve()
    work.mkdir(parents=True, exist_ok=True)
    names = ("machiavelli", "rawls", "rousseau", "hegel")
    for mask in sys.argv[sys.argv.index("--") + 2:] or names:
        if mask not in names:
            raise ValueError(f"Unknown mask: {mask}")
        build(work, mask)
