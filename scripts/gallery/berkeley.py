"""Berkeley’s Tree. A single still sculpture with a privileged line of sight.

Blender +Z is up, -Y faces the viewer, 1 unit is 2 cm. Paths for the tree
use the 1254-unit square of the drawing. All of its shapes are solid. The
drawing and camera are absent from the exports.
"""

from math import cos, pi, radians, sin, tau
from random import Random

import bpy
import clay as c
import numpy as np
from clay import Part, S, T, V, X, Y, Z, circle, dye, layer, pivot, spline, unit

COVER = 0
ELEVATION = 15
DISTANCE = 31.0
LEVEL = 6.0
CO, SI = cos(radians(ELEVATION)), sin(radians(ELEVATION))
EYE = V((0, -DISTANCE * CO, LEVEL + DISTANCE * SI))
CENTRE = (0, 0, LEVEL)
# Place the low cloud at the bottom of the drawing, tangent to the ground.
HORIZON = 1198 - 100 * LEVEL * CO / (1 + LEVEL * SI / DISTANCE)
VIEWS = {
    "cover": (0, ELEVATION, 13.06, CENTRE, 1, DISTANCE),
    "aside": (56, ELEVATION, 13.9, CENTRE, 1, DISTANCE),
    "other": (-54, ELEVATION, 13.9, CENTRE, 1, DISTANCE),
    "side": (90, ELEVATION, 13.9, CENTRE, 1, DISTANCE),
    "top": (-12, 80, 12.0, CENTRE, 1, DISTANCE),
    "back": (172, 14, 14.0, CENTRE, 1, DISTANCE),
    "island": (0, ELEVATION, 8.4, (0, 0, 3.16)),
    "bishop": (4, 8, 3.45, (1.78, -0.5, 4.89)),
    "crown": (0, ELEVATION, 6.6, (0, 0, 9.66)),
}


def sight(u, v, y=0):
    """Intersect a ray through a pencil mark with the depth of a control point."""
    x, z = (u - 620) / 100, (HORIZON - v) / 100
    height = (z * (1 + y * CO / DISTANCE) - y * SI) / (CO + z * SI / DISTANCE)
    return np.array([x * (1 + (y * CO - height * SI) / DISTANCE), y, LEVEL + height])


def fragment(name, shift):
    """Move the entire branch along its sightlines. Preserve its apparent size."""
    layer(name)
    offset = 1 + shift / DISTANCE
    group = pivot(name, c.root, EYE * (1 - offset), s=offset)
    group["sightline_shift"] = shift
    return group


def palette():
    for name, pigment, finish in [
        ("Porcelain", "FFF4DF", "silk"),
        ("Vapour", "F8EEE4", "silk"),
        ("Linen", "F6E2C9", "silk"),
        ("Soil", "A7613B", "matte"),
        ("Cut stone", "DFA766", "matte"),
        ("Velvet", "82913E", "matte"),
        ("Cushion", "9DA83D", "matte"),
        ("Spurge", "9BA441", "matte"),
        ("Dapple", "B3B955", "matte"),
        ("Bog myrtle", "68782A", "matte"),
        ("Rust", "98512C", "clay"),
        ("Cedar", "AE6334", "clay"),
        ("Sapwood", "C58049", "clay"),
        ("Pitch", "733C26", "clay"),
        ("Deep pine", "17483E", "matte"),
        ("Bottle", "215748", "matte"),
        ("Forest", "306449", "silk"),
        ("Yew", "427954", "matte"),
        ("Needles", "538455", "silk"),
        ("Spruce", "2B7561", "silk"),
        ("Beryl", "2A8879", "silk"),
        ("Fir", "469571", "silk"),
        ("Jade", "3CA591", "silk"),
        ("Surf", "50B5AB", "silk"),
        ("Frost", "73C9B1", "silk"),
        ("Orchard", "729448", "silk"),
        ("Quince", "90AC53", "silk"),
        ("Juniper", "568852", "silk"),
        ("Parchment", "FFE9B4", "silk"),
        ("Petal", "FFF5D5", "silk"),
        ("Foxglove", "C86571", "silk"),
        ("Heather", "EC9692", "silk"),
        ("Aster", "FFB595", "silk"),
        ("Flock", "EFE2D2", "matte"),
        ("Powder", "FFEFDB", "silk"),
        ("Lace", "FFFAF0", "silk"),
        ("Cassock", "302F38", "matte"),
        ("Worsted", "403F45", "silk"),
        ("Waistcoat", "5C4C45", "matte"),
        ("Scholar", "FFBA8F", "clay"),
        ("Copper", "E57C49", "matte"),
        ("Hazelnut", "4A271E", "silk"),
        ("Brows", "94877C", "clay"),
    ]:
        grain = 32 if finish == "matte" else 42
        dye(name, pigment, finish, 0 if name in {"Scholar", "Brows", "Copper", "Flock", "Powder"} else grain)


def light():
    """Diffuse daylight and a warm edge to separate the curls."""
    scene = c.scene
    scene.objects["Portrait backdrop"].data.materials[0] = c.paint("DACECA")
    bg = scene.world.node_tree.nodes["Background"]
    bg.inputs[0].default_value = (0.98, 0.94, 1, 1)
    bg.inputs[1].default_value = 0.34
    for name, power, size, color in [
        ("Softbox", 6750, 15.0, "FFF4DF"),
        ("Bounce", 2680, 16.3, "E0EBFF"),
        ("Edge", 8000, 9.5, "FFDFBB"),
        ("Reflector", 1080, 7.6, "FFF4E6"),
    ]:
        lamp = scene.objects[name].data
        lamp.energy, lamp.size, lamp.color = power, size, c.lin(color)


def build(args):
    palette()
    island()
    trunk()
    fuse_trunk()
    canopy()
    cones()
    foliage_glaze()
    scholar()
    garden()


def clouds():
    """A bank of porcelain and two loose beads from the thought bubble."""
    with Part("Cumulus") as p:
        for m, x, y, z, w, d, h in [
            ("Porcelain", 0.00, -0.35, 0.65, 0.82, 0.79, 0.65),
            ("Vapour", -0.72, -0.35, 0.96, 0.90, 0.85, 0.89),
            ("Porcelain", -1.67, -0.05, 1.20, 0.76, 0.72, 0.70),
            ("Vapour", 0.75, -0.38, 0.88, 0.63, 0.57, 0.62),
            ("Porcelain", 1.59, 0.14, 1.17, 0.76, 0.81, 0.74),
            ("Linen", -1.33, 0.70, 1.11, 0.88, 0.69, 0.63),
            ("Vapour", -0.64, 0.90, 0.90, 0.68, 0.64, 0.67),
            ("Porcelain", 0.15, 0.72, 0.65, 0.71, 0.64, 0.61),
            ("Vapour", 1.05, 0.88, 0.99, 0.81, 0.72, 0.65),
        ]:
            p.ball(m, (x - 0.11, y, z), (w, d, h), 32, 20)
    with Part("A thought") as p:
        p.ball("Vapour", sight(893, 1018, -0.35), 0.355, 28, 18)
        p.ball("Porcelain", sight(938, 959, -0.62), 0.195, 24, 16)


CX, CY = -0.17, 0.1
RX, RY = 3.19, 2.39


def bank(x, y):
    """Local height of the surface beneath the roots, stones and plants."""
    r2 = ((x - CX) / RX) ** 2 + ((y - CY) / RY) ** 2
    return (
        3.75
        + 0.27 * np.exp(-1.38 * ((x + 0.54) ** 2 + 0.67 * y**2))
        + 0.037 * np.sin(2.45 * x + 3 * y)
        + 0.035 * np.sin(3.41 * x - 2.25 * y)
        + 0.048 * np.cos(4.44 * y - 0.65 * x)
        - 0.105 * r2
        - 0.10 * r2**4
    )


def shore(angle):
    return 1 + 0.032 * np.sin(angle * 5 - 0.9) + 0.016 * np.cos(9 * angle) + 0.009 * np.sin(15 * angle)


def turf():
    a = np.arange(168) * tau / 168
    u = np.cos(a) * shore(a) * RX
    v = np.sin(a) * shore(a) * RY
    drips = (
        0.46 + 0.26 * np.cos(13 * a) - 0.135 * np.sin(19 * a) + 0.143 * np.cos(29 * a) + 0.072 * np.sin(38 * a + 1.1)
    ) ** 2
    rolls = []
    for rad, drop, depth in [
        (0.55, -0.4, 0.0),
        (0.9, -0.36, 0.37),
        (0.99, -0.249, 0.55),
        (1.015, -0.184, 0.5),
        (1.019, -0.13, 0.44),
        (1.01, -0.045, 0.25),
    ]:
        r = rad + 0.022 * drips
        x, y = CX + u * r, CY + v * r
        h = bank(CX + u, CY + v) + drop - depth * drips
        rolls.append(np.stack([x, y, h], axis=1))
    for r in np.linspace(0.986, 0.01, 26):
        x, y = CX + u * r, CY + v * r
        h = bank(x, y) - drips * 0.106 * r**22
        rolls.append(np.stack([x, y, h], axis=1))
    with Part("The clearing") as p:
        p.grid("Velvet", rolls)


def rock():
    """Weathered facets fan out beneath the moss."""
    rng = Random(811)
    n = 22
    ring = np.array([i * tau / n + rng.uniform(-0.062, 0.062) for i in range(n)])
    toes = ring + np.array([rng.uniform(-0.14, 0.14) for _ in ring])
    slope = np.array([rng.uniform(-0.141, 0.064) for _ in ring])
    shelf = np.array([rng.uniform(-0.405, 0.287) for _ in ring])
    layers = []
    for radius, z, twist, cut in [
        (0.22, 1.03, 1.0, 0.1),
        (0.46, 1.49, 0.98, 0.25),
        (0.61, 1.93, 0.89, 0.42),
        (0.69, 2.32, 0.66, 0.81),
        (0.86, 2.79, 0.37, 1.0),
        (0.96, 3.15, 0.04, 0.27),
        (0.96, 3.33, 0, 0.04),
        (0.78, 3.42, 0, 0),
    ]:
        a = (1 - twist) * ring + twist * toes
        r = (radius + cut * slope) * shore(a)
        x = CX + RX * np.cos(a) * r + 0.17 * twist
        y = CY + RY * np.sin(a) * r
        h = z + cut * shelf + cut * 0.087 * np.sin(5 * a - 2 * z)
        coords = np.stack([x, y, h], axis=1)
        # A soft arris catches the light on each otherwise flat stone.
        layers.append(
            np.stack(
                [0.85 * coords + 0.15 * np.roll(coords, 1, 0), coords, 0.85 * coords + 0.15 * np.roll(coords, -1, 0)],
                axis=1,
            ).reshape(-1, 3)
        )
    outcrop = []
    for j in range(1, len(layers) - 1):
        a, b, d = layers[j - 1 : j + 2]
        outcrop.extend([0.86 * b + 0.14 * a, b, 0.86 * b + 0.14 * d])
    with Part("Outcrop", sharp=69) as p:
        p.grid("Cut stone", [layers[0], *outcrop, layers[-1]])
    c.glaze(
        p.obj,
        [
            0.81
            + 0.1 * (z - 2.1)
            + 0.128 * cos(x * 5 + y * 4 - z * 5)
            + 0.086 * sin(8 * x - 3 * y + z)
            + 0.041 * sin(18 * z + 3 * y)
            for x, y, z in p.verts
        ],
    )
    with Part("Peat") as p:
        p.loft("Soil", [(3.0, 2.63, 1.98, CX, CY), (3.26, 2.92, 2.12, CX, CY), (3.45, 2.71, 1.91, CX, CY)], 32)


def undergrowth():
    rng = Random(1069)
    with Part("Banks of moss") as p:
        for i in range(45):
            a = rng.uniform(0, tau)
            x, y = CX + RX * cos(a) * shore(a), CY + RY * sin(a) * shore(a)
            for j in range(rng.randint(2, 5)):
                u = rng.uniform(0.87, 0.98)
                xx, yy = x * u, y * u
                r = rng.uniform(0.064, 0.192)
                p.ball(
                    rng.choice(("Velvet", "Cushion", "Velvet")),
                    (xx, yy, bank(xx, yy) - 0.049),
                    (r, r * 0.95, r * 0.55),
                    n=9,
                    k=6,
                )
    # Seat each cushion on the outcrop, including where a face recedes.
    stone = bpy.data.objects["Outcrop"]
    with Part("Cliff garden") as p:
        for a, h, r0 in [
            (-2.42, 2.86, 0.22),
            (-1.57, 3.21, 0.135),
            (-0.53, 2.97, 0.18),
            (0.42, 2.97, 0.19),
            (2, 2.87, 0.2),
        ]:
            for i in range(8):
                t, r = a + rng.uniform(-0.10, 0.10), rng.uniform(r0 * 0.43, r0)
                z = h + rng.uniform(-0.04, 0.23)
                ray = V((RX * cos(t), RY * sin(t), 0))
                found, at, normal, _ = stone.ray_cast(V((CX, CY, z)) + ray * 1.4, -ray)
                if not found:
                    continue
                p.ball(
                    "Bog myrtle" if i % 3 else "Velvet",
                    at - normal * (r * 0.35),
                    (r * 0.78, r * 0.94, r * 0.82),
                    n=10,
                    k=6,
                )


def island():
    layer("01   •   A thought")
    clouds()
    layer("02   •   The island")
    rock()
    turf()
    undergrowth()


def branch(p, rows, material="Cedar", n=14, steps=4):
    """Swooping limbs laid out from the viewing point."""
    path = [(*sight(u, v, y), r * 0.01) for u, v, y, r in rows]
    p.tube(material, path, n=n, steps=steps)


def wood(p, path, wood, thickness, n=20):
    """Tapered, slightly fluted wood following the curve down to the roots."""
    rows = spline(path, 5)
    centers = rows[:, :3]
    dirs = np.gradient(centers, axis=0)
    side = np.array([0.0, 1.0, 0.0])
    start = 0.169 * path[0][1]
    a = np.arange(n) * tau / n
    rings = []
    for index, (center, direction, row) in enumerate(zip(centers, dirs, rows)):
        direction = unit(direction)
        if index == 0:
            side = np.eye(3)[np.argmin(abs(direction))]
        side = unit(side - direction * np.dot(direction, side))
        along = np.cross(direction, side)
        t = index / (len(rows) - 1)
        phi = a + 0.78 * cos(3.05 * t + start) + start
        mod = 1 + 0.047 * np.cos(5 * phi + 3 * t) + 0.024 * np.cos(9 * phi)
        widths = mod * max(row[3], 0.003)
        cross = np.outer(np.cos(phi), side) + thickness * np.outer(np.sin(phi), along)
        rings.append(center + cross * widths[:, None])
    p.grid(wood, rings)


def trunk():
    layer("03   •   Cedarwood")
    with Part("Twisted trunk") as p:
        wood(
            p,
            [
                (-0.74, 0.11, 3.79, 0.98),
                (-0.76, 0.07, 4.13, 0.90),
                (-0.68, 0.02, 4.50, 0.66),
                (-0.44, -0.03, 4.94, 0.609),
                (-0.15, 0.05, 5.44, 0.56),
                (-0.02, 0.1, 5.94, 0.5),
                (-0.07, 0.13, 6.57, 0.399),
                (0.04, 0.16, 7.11, 0.34),
                (0.09, 0.13, 7.62, 0.28),
                (-0.05, 0.09, 7.79, 0.235),
                (-0.13, 0.1, 7.84, 0.158),
                (-0.13, 0.09, 7.9, 0.065),
            ],
            "Cedar",
            0.90,
            n=36,
        )
    with Part("Surface roots") as p:
        # Coordinates in plan. Height at the tips follows the curved ground.
        for x, y, mx, my, length, size, color in [
            (-2.48, -1.32, -1.49, -0.59, 0.54, 0.39, "Cedar"),
            (-1.49, -1.92, -1.315, -0.99, 0.38, 0.26, "Rust"),
            (0.49, -2.04, -0.25, -1.07, 0.43, 0.45, "Sapwood"),
            (1.42, -1.06, 0.32, -0.54, 0.57, 0.31, "Cedar"),
            (1.20, 0.40, 0.23, 0.17, 0.42, 0.30, "Rust"),
            (0.76, 1.75, 0.18, 0.99, 0.41, 0.38, "Cedar"),
            (-1.33, 2.12, -0.82, 1.21, 0.45, 0.32, "Rust"),
            (-2.50, 1.28, -1.46, 0.84, 0.42, 0.43, "Sapwood"),
            (-2.91, 0.21, -1.81, -0.12, 0.49, 0.29, "Cedar"),
        ]:
            dx, dy = x - mx, y - my
            tx, ty = x - 0.36 * dx - 0.10 * dy, y - 0.33 * dy + 0.09 * dx
            wood(
                p,
                [
                    (-0.49, 0.01, 5.06, size * 0.48),
                    (-0.53 + 0.27 * (mx + 0.52), 0.34 * my, 4.61, size),
                    (0.78 * mx - 0.14, 0.74 * my, bank(mx, my) + length * 0.62, size * 0.91),
                    (mx, my, bank(mx, my) + 0.164, size * 0.70),
                    (tx, ty, bank(tx, ty) + 0.123, size * 0.50),
                    (x, y, bank(x, y) - 0.057, size * 0.28),
                    (x + 0.06 * dx, y + 0.07 * dy, bank(x, y) - 0.185, 0.019),
                ],
                color,
                0.87,
                16,
            )
        # The two spreading toes at the front of the island.
        wood(
            p,
            [
                (-0.2, -0.95, 4.08, 0.18),
                (0.24, -1.24, 3.99, 0.15),
                (0.70, -1.38, 3.86, 0.114),
                (1.11, -1.74, 3.56, 0.013),
            ],
            "Cedar",
            0.84,
            12,
        )
        wood(
            p, [(-1.65, -0.80, 4, 0.18), (-1.78, -1.21, 3.94, 0.13), (-2.00, -1.68, 3.63, 0.013)], "Sapwood", 0.9, 12
        )
    with Part("Low crotches") as p:
        branch(
            p,
            [
                (575, 730, 0, 25),
                (562, 684, -0.05, 19),
                (533, 647, -0.055, 15.8),
                (485, 627, 0.09, 13),
                (458, 609, 0.13, 9),
                (435, 547, 0.21, 2.6),
            ],
            "Cedar",
            16,
        )
        branch(
            p,
            [
                (572, 722, 0.1, 25),
                (564, 664, 0.04, 19),
                (544, 606, -0.1, 15),
                (510, 570, -0.27, 11),
                (511, 535, -0.49, 5),
                (494, 521, -0.48, 1),
            ],
            "Rust",
            18,
        )
        branch(
            p,
            [
                (625, 683, -0.01, 20),
                (645, 615, 0.0, 17),
                (664, 570, 0.09, 12),
                (709, 539, 0.14, 11),
                (711, 477, 0.25, 2),
            ],
            "Cedar",
            18,
        )


def fuse_trunk():
    # Grow the forks and spreading roots into one continuous surface.
    bpy.ops.object.select_all(action="DESELECT")
    trunk = bpy.data.objects["Twisted trunk"]
    for name in ("Twisted trunk", "Surface roots", "Low crotches"):
        bpy.data.objects[name].select_set(True)
    bpy.context.view_layer.objects.active = trunk
    bpy.ops.object.join()
    trunk.data.remesh_voxel_size = 0.034
    trunk.data.use_remesh_preserve_volume = True
    bpy.ops.object.voxel_remesh()
    smooth = trunk.modifiers.new("Round the joints", "SMOOTH")
    smooth.factor, smooth.iterations = 0.75, 8
    bpy.ops.object.modifier_apply(modifier=smooth.name)
    reduction = trunk.modifiers.new("Carved contours", "DECIMATE")
    reduction.ratio = 0.179
    bpy.ops.object.modifier_apply(modifier=reduction.name)
    trunk.data.shade_smooth()
    trunk.data.materials.clear()
    trunk.data.materials.append(c.paint("Cedar"))
    grain(trunk)
    bpy.ops.object.select_all(action="DESELECT")


def spray(p, mat, width, coords, depth, curl=0.0, twist=0.0, neck=0):
    """One arched spray with a rounded lip and a gently folded central ridge.

    The four points locate the spine in the drawing. Curl bows the middle
    of the blade forward or back and the cross-section rolls toward its tip.
    """
    a, b, d, e = np.array(coords).reshape(4, 2)
    steps = 21 if width >= 20 else 16
    t = 0.5 - 0.5 * np.cos(np.linspace(0.0, pi, steps))
    s = t[:, None]
    uv = (1 - s) ** 3 * a + 3 * s * (1 - s) ** 2 * b + 3 * s * s * (1 - s) * d + s**3 * e
    ys = (1 - t) * neck + t * depth + 4 * t * (1 - t) * curl
    pts = np.array([sight(u, v, y) for (u, v), y in zip(uv, ys)])
    axes = np.gradient(pts, axis=0)
    axes /= np.linalg.norm(axes, axis=1)[:, None]
    rings = []
    rx, ry = circle(14 if width >= 19 else 10).T
    fold = 1 - 0.072 * abs(rx) + 0.068 * np.exp(-35 * rx**2)
    for point, forward, t in zip(pts, axes, t):
        w = unit(np.cross(np.asarray(EYE) - point, forward))
        h = np.cross(forward, w)
        roll = twist * (t * 1.55 - 0.55)
        lateral = w * cos(roll) + h * sin(roll)
        outward = h * cos(roll) - w * sin(roll)
        radius = width * 0.01 * (0.97 + 0.59 * t) * (max(0.0001, t * (1 - t)) ** 0.46) / 0.67
        r = radius * (0.60 + 0.44 * t) * (1 - 0.19 * t**4)
        thick = radius * (0.76 - 0.27 * t)
        ring = point + np.outer(rx * r, lateral) + np.outer(thick * ry * fold, outward)
        rings.append(ring)
    p.grid(mat, rings)


def lower_left():
    group = fragment("10   •   West bough", -1.86)
    with Part("Branch reaching west", group) as p:
        branch(
            p,
            [
                (486, 604, 0.16, 2.0),
                (469, 612, 0.11, 6),
                (446, 609, 0.13, 9),
                (412, 569, 0.35, 7),
                (346, 559, 0.58, 1.6),
            ],
            "Cedar",
            16,
        )
        branch(p, [(465, 614, 0.14, 5), (477, 602, 0.18, 9), (474, 576, 0.24, 7), (498, 517, 0.53, 2)], "Rust")
    with Part("West • dusk", group) as p:
        spray(p, "Bottle", 39, (542, 456, 544, 521, 513, 597, 451, 642), 0.85, 0.28, -0.46)
        spray(p, "Forest", 38, (507, 480, 413, 521, 395, 602, 396, 681), 0.62, 0.67, 0.65)
        spray(p, "Forest", 41, (456, 507, 377, 549, 304, 641, 367, 708), 0.99, 0.61, 0.17)
        spray(p, "Juniper", 34, (425, 513, 333, 561, 284, 617, 311, 680), 0.32, 0.15, 0.20)
        spray(p, "Orchard", 33, (395, 536, 332, 571, 194, 577, 247, 701), 0.46, 0.44, -0.42)
        spray(p, "Yew", 27, (410, 523, 344, 597, 226, 536, 194, 651), 0.82, -0.06, -0.11)
        spray(p, "Deep pine", 37, (578, 433, 569, 531, 522, 567, 526, 607), 0.19, 0.21, 0.72)
    with Part("West • curls", group) as p:
        spray(p, "Juniper", 26, (588, 413, 466, 413, 409, 531, 326, 482), 0.92, 0.28, 0.43)
        spray(p, "Orchard", 32, (591, 417, 490, 408, 305, 599, 284, 498), 0.36, 0.11, -0.45)
        spray(p, "Quince", 28, (539, 450, 422, 489, 286, 639, 228, 533), 0.11, -0.17, 0.23)
        spray(p, "Yew", 30, (549, 458, 458, 487, 278, 603, 222, 606), 0.22, -0.13, 0.05)
        spray(p, "Fir", 36, (540, 449, 425, 460, 329, 662, 257, 647), -0.53, 0.05, -0.41)
    with Part("West • turquoise", group) as p:
        spray(p, "Spruce", 31, (573, 427, 475, 445, 445, 632, 372, 673), -0.07, -0.04, 0.24)
        spray(p, "Beryl", 30, (598, 417, 445, 415, 431, 621, 330, 659), 0.08, -0.42, -0.73)
        spray(p, "Frost", 30, (594, 419, 429, 428, 405, 624, 295, 621), -0.61, -0.36, -0.35)
        spray(p, "Jade", 39, (582, 426, 488, 468, 380, 569, 423, 645), -0.94, -0.42, 0.34)
        spray(p, "Spruce", 35, (590, 422, 539, 446, 425, 529, 465, 604), -0.21, -0.51, 0.37)
        spray(p, "Bottle", 30, (586, 423, 555, 438, 485, 493, 501, 578), -0.04, -0.3, -0.65)
        spray(p, "Beryl", 24, (592, 416, 566, 457, 527, 478, 527, 548), -0.75, -0.19, -0.54)


def canopy():
    lower_left()
    lower_right()
    central()
    upper_left()
    upper_right()
    leader()


def lower_right():
    group = fragment("11   •   East bough", 2.35)
    with Part("Branch reaching east", group) as p:
        branch(
            p,
            [
                (588, 699, 0.09, 4),
                (608, 712, 0.1, 11),
                (618, 664, 0.11, 20),
                (662, 625, 0.03, 16),
                (715, 601, 0.07, 13),
                (760, 580, 0.13, 10),
                (820, 572, 0.22, 6),
                (874, 562, 0.39, 1.5),
            ],
            "Cedar",
            17,
        )
        branch(p, [(665, 629, 0.09, 6), (713, 601, 0.07, 12), (741, 559, 0.37, 7), (760, 515, 0.46, 2)], "Rust")
        branch(p, [(800, 575, 0.18, 6), (852, 580, 0.32, 6), (886, 607, 0.56, 1)], "Sapwood")
    with Part("East • understorey", group) as p:
        spray(p, "Deep pine", 29, (663, 441, 698, 501, 746, 584, 731, 630), 0.71, 0.3)
        spray(p, "Bottle", 34, (753, 490, 747, 548, 738, 603, 810, 631), 0.89, 0.25, 0.38)
        spray(p, "Forest", 34, (780, 490, 839, 553, 879, 599, 866, 659), 1.10, -0.1, 0.47)
        spray(p, "Forest", 36, (796, 501, 894, 545, 938, 616, 918, 683), 0.25, 0.45, 0.15)
        spray(p, "Needles", 36, (808, 501, 941, 536, 940, 617, 949, 675), -0.05, 0.46, -0.5)
        spray(p, "Juniper", 29, (822, 517, 913, 564, 991, 547, 990, 643), 0.54, 0.33, -0.16)
        spray(p, "Forest", 21, (872, 535, 893, 563, 1022, 551, 1017, 636), 0.73, 0.36, 0.13)
    with Part("East • low sprays", group) as p:
        spray(p, "Yew", 33, (626, 435, 668, 484, 666, 571, 672, 615), 0.3, 0.43, 0.34)
        spray(p, "Juniper", 33, (641, 409, 721, 423, 735, 545, 707, 577), -0.02, 0.14, -0.65)
        spray(p, "Yew", 27, (704, 442, 748, 458, 816, 567, 775, 584), -0.13, -0.36, -0.4)
        spray(p, "Spruce", 39, (715, 433, 755, 482, 841, 616, 850, 605), 0.06, -0.31, 0.22)
        spray(p, "Fir", 38, (730, 453, 803, 434, 883, 623, 930, 647), -0.13, -0.09, 0.61)
        spray(p, "Needles", 35, (689, 450, 819, 484, 945, 634, 970, 604), -0.65, -0.31, 0.49)
    with Part("East • sunlit tips", group) as p:
        spray(p, "Juniper", 33, (647, 410, 754, 388, 866, 562, 933, 514), 0.84, 0.25, 0.39)
        spray(p, "Orchard", 33, (681, 422, 762, 403, 902, 619, 956, 550), 0.49, -0.17)
        spray(p, "Quince", 30, (676, 418, 763, 411, 923, 637, 1012, 531), -0.22, -0.22, -0.38)
        spray(p, "Orchard", 36, (685, 411, 803, 444, 867, 608, 923, 588), -0.73, -0.57, 0.19)
        spray(p, "Needles", 35, (678, 423, 799, 475, 759, 558, 834, 610), -0.82, -0.54, -0.15)
        spray(p, "Quince", 39, (668, 413, 721, 449, 789, 563, 721, 573), -0.92, -0.69, -0.42)


def central():
    group = fragment("12   •   The crossing", 1.15)
    with Part("Second leader", group) as p:
        branch(
            p,
            [
                (620, 529, 0.17, 2),
                (626, 510, 0, 17),
                (635, 445, -0.12, 26),
                (609, 391, -0.08, 20),
                (594, 309, 0.09, 15),
                (637, 211, 0.21, 12),
                (652, 172, 0.29, 2),
            ],
            "Rust",
            20,
        )
        branch(
            p,
            [
                (625, 463, -0.02, 13),
                (599, 403, -0.03, 15),
                (565, 382, -0.01, 12),
                (529, 371, 0.15, 10),
                (550, 318, 0.49, 1.5),
            ],
            "Cedar",
        )
        branch(p, [(620, 419, -0.09, 14), (607, 349, 0, 14), (698, 327, 0.29, 9), (705, 284, 0.37, 3)], "Cedar")
    group = fragment("17   •   Heart of the fir", -3.52)
    with Part("The front curl", group) as p:
        spray(p, "Forest", 26, (627, 345, 647, 385, 692, 465, 620, 557), 0.03, -0.12)
        spray(p, "Juniper", 24, (603, 359, 623, 387, 648, 506, 580, 545), -0.13, -0.15, 0.65)
        spray(p, "Yew", 32, (625, 361, 640, 459, 678, 468, 710, 535), 0.16, 0.17, -0.52)
        spray(p, "Orchard", 29, (630, 352, 659, 398, 705, 500, 613, 536), -0.21, -0.5, 0.56)
        spray(p, "Quince", 39, (639, 352, 662, 426, 571, 547, 507, 505), -0.32, -0.23, 0.16)


def upper_left():
    group = fragment("13   •   Upper west", 4.19)
    with Part("High fork", group) as p:
        branch(
            p,
            [(611, 413, 0.06, 2), (604, 384, 0.06, 10), (555, 375, 0, 12), (524, 341, 0.07, 8), (408, 309, 0.38, 2)],
            "Cedar",
        )
        branch(p, [(518, 347, 0.12, 7), (463, 349, -0.16, 8), (424, 364, -0.31, 4)], "Rust")
    with Part("Shade beneath the left fork", group) as p:
        spray(p, "Deep pine", 32, (519, 266, 555, 302, 463, 391, 457, 425), 0.64, 0.31, -0.68)
        spray(p, "Bottle", 29, (502, 265, 450, 306, 453, 392, 435, 405), 0.19, 0.4, -0.73)
        spray(p, "Spruce", 31, (485, 282, 442, 333, 359, 371, 367, 451), 0.81, -0.23, -0.16)
        spray(p, "Juniper", 32, (468, 287, 419, 360, 351, 313, 323, 450), 0.31, -0.31, 0.32)
        spray(p, "Yew", 20, (507, 268, 444, 365, 297, 294, 289, 423), 0.72, -0.38, -0.25)
        spray(p, "Bottle", 32, (646, 211, 539, 225, 474, 323, 478, 401), 0.73, 0.28, -0.34)
        spray(p, "Forest", 34, (620, 225, 596, 276, 574, 384, 514, 398), 0.52, -0.23, 0.43)
    with Part("West • the falling wave", group) as p:
        spray(p, "Yew", 23, (636, 226, 552, 212, 432, 222, 419, 250), 0.32, 0.59, 0.24)
        spray(p, "Orchard", 30, (627, 213, 543, 206, 428, 321, 406, 242), 0.59, 0.33, 0.16)
        spray(p, "Fir", 30, (636, 217, 520, 193, 405, 319, 392, 278), 0.06, 0.15, -0.06)
        spray(p, "Beryl", 28, (596, 215, 479, 235, 359, 408, 316, 349), 0.08, -0.1, 0.5)
        spray(p, "Frost", 29, (625, 213, 497, 189, 351, 424, 324, 298), -0.37, -0.30, 0.3)
        spray(p, "Surf", 35, (626, 212, 533, 214, 434, 405, 354, 371), -0.41, -0.34, -0.44)
        spray(p, "Jade", 35, (613, 218, 567, 263, 478, 344, 443, 398), -0.87, -0.32, -0.27)
        spray(p, "Beryl", 27, (628, 219, 533, 233, 547, 352, 463, 371), -0.39, -0.46, 0.22)


def upper_right():
    group = fragment("14   •   Upper east", -4.95)
    with Part("Opposite fork", group) as p:
        branch(
            p,
            [(701, 348, 0, 1), (678, 328, 0.06, 9), (714, 338, 0.07, 12), (779, 404, -0.04, 8), (871, 438, 0.02, 1)],
            "Rust",
        )
    with Part("Behind the needles", group) as p:
        spray(p, "Bottle", 29, (643, 221, 612, 261, 649, 377, 713, 456), 0.61, 0.14, -0.46)
        spray(p, "Deep pine", 31, (658, 224, 651, 335, 748, 421, 821, 492), 0.66, 0.12, -0.33)
        spray(p, "Forest", 34, (734, 333, 792, 424, 906, 416, 903, 511), 0.57, 0.31, -0.61)
        spray(p, "Yew", 33, (756, 332, 839, 445, 931, 393, 939, 510), 0.42, 0.09, -0.58)
        spray(p, "Juniper", 24, (770, 320, 803, 458, 951, 339, 976, 469), 0.7, 0.22, 0.43)
        spray(p, "Orchard", 26, (638, 211, 743, 234, 805, 427, 852, 317), 0.62, 0.27, 0.5)
        spray(p, "Needles", 30, (649, 221, 710, 255, 848, 401, 875, 374), 0.05, 0.14, -0.43)
        spray(p, "Spruce", 31, (640, 209, 735, 262, 842, 443, 884, 397), -0.08, 0.07, 0.5)
    with Part("East • the crest", group) as p:
        spray(p, "Fir", 29, (641, 200, 686, 297, 721, 422, 796, 463), 0.5, 0.02, 0.4)
        spray(p, "Surf", 34, (640, 210, 744, 243, 875, 520, 919, 380), -0.53, -0.44, 0.43)
        spray(p, "Jade", 32, (642, 217, 700, 289, 770, 431, 864, 445), -0.25, -0.42, 0.02)
        spray(p, "Beryl", 32, (643, 207, 679, 310, 731, 437, 801, 462), 0, -0.17, 0.56)
        spray(p, "Frost", 35, (642, 200, 669, 307, 834, 402, 722, 447), -0.94, -0.39, -0.44)
        spray(p, "Spruce", 28, (643, 241, 692, 335, 787, 388, 707, 426), -0.74, -0.22, -0.47)
        spray(p, "Beryl", 25, (647, 222, 686, 331, 709, 365, 674, 397), -0.67, -0.46, 0.21)


def leader():
    group = fragment("15   •   The crown", -1.84)
    with Part("Leading shoot", group) as p:
        branch(
            p,
            [(590, 299, 0, 2), (602, 270, 0.04, 12), (665, 216, 0.2, 11), (647, 169, 0.35, 9), (642, 89, 0.23, 3.5)],
            "Cedar",
        )
        branch(p, [(660, 230, 0.13, 8), (695, 207, 0.19, 7), (746, 223, 0.17, 2)], "Rust")
    with Part("Chandelle • the shelter", group) as p:
        spray(p, "Forest", 25, (634, 65, 614, 141, 568, 173, 589, 221), 0.89, 0.24)
        spray(p, "Bottle", 32, (643, 54, 660, 151, 594, 149, 603, 220), 0.41, 0.27)
        spray(p, "Spruce", 24, (632, 76, 616, 101, 561, 178, 559, 230), 0.08, 0.19)
        spray(p, "Forest", 27, (643, 87, 580, 133, 537, 155, 520, 225), 0.64, -0.10, 0.27)
        spray(p, "Juniper", 21, (628, 82, 597, 165, 484, 145, 474, 239), 0.89, 0.20, -0.7)
        spray(p, "Orchard", 25, (633, 62, 587, 158, 429, 177, 458, 236), 0.49, 0.43)
        spray(p, "Yew", 28, (643, 69, 631, 156, 675, 171, 684, 226), 0.92, 0.18, 0.42)
        spray(p, "Forest", 27, (652, 124, 665, 196, 775, 230, 771, 283), 0.75, 0.38, 0.54)
        spray(p, "Juniper", 27, (649, 130, 693, 203, 831, 204, 807, 294), 0.48, 0.13)
        spray(p, "Orchard", 24, (637, 116, 655, 211, 760, 248, 774, 173), 0.09, 0.32, 0.38)
        spray(p, "Quince", 26, (632, 50, 607, 132, 510, 199, 503, 127), -0.18, 0.01, 0.33)
    with Part("Chandelle • young growth", group) as p:
        spray(p, "Fir", 19, (640, 37, 628, 89, 552, 128, 536, 111), -0.6, -0.12, -0.33)
        spray(p, "Fir", 19, (637, 37, 646, 79, 676, 129, 701, 111), 0.58, -0.14, 0.29)
        spray(p, "Frost", 26, (632, 38, 654, 111, 730, 170, 744, 145), -0.12, 0.06, -0.08)
        spray(p, "Jade", 31, (640, 38, 612, 135, 653, 166, 696, 193), -0.21, -0.24, -0.44)
        spray(p, "Beryl", 28, (633, 36, 623, 98, 604, 149, 611, 181), -0.37, -0.13, 0.38)
        spray(p, "Frost", 23, (638, 33, 615, 69, 615, 142, 565, 146), -0.54, -0.33, -0.44)
        spray(p, "Surf", 27, (636, 36, 629, 89, 620, 178, 651, 193), -0.85, -0.18, 0.15)
        p.ball("Jade", sight(637, 48, 0), (0.153, 0.177, 0.163), 17)
    group = fragment("16   •   Green tassels", 0.11)
    with Part("New shoots", group) as p:
        spray(p, "Juniper", 23, (656, 196, 578, 258, 594, 285, 553, 332), -0.28, 0.29)
        spray(p, "Yew", 31, (634, 214, 577, 254, 621, 308, 611, 345), 0.55, -0.15, 0.33)
        spray(p, "Needles", 29, (650, 189, 665, 229, 557, 298, 632, 333), 0.38, 0.12, -0.47)
        spray(p, "Orchard", 33, (647, 203, 588, 241, 495, 278, 556, 350), -0.67, -0.13, 0.27)
        spray(p, "Quince", 35, (648, 201, 589, 250, 614, 352, 684, 316), -0.71, -0.36, -0.39)


def scholar():
    """A small onlooker from the sticker, hands folded behind his coat."""
    layer("20   •   The bishop")
    x, y = 1.83, -0.095
    floor = float(bank(x, y))
    body = pivot("George Berkeley", c.root, (x, y, floor - 0.045), Z(-0.34))
    with Part("Knee breeches", body) as p:
        for s in (-1, 1):
            with p.local(T((s * 0.136, -0.012 if s < 0 else 0.043, 0)) @ Z(s * 0.11)):
                p.loft(
                    "Lace",
                    [(0.08, 0.059, 0.056), (0.19, 0.051, 0.054), (0.28, 0.067, 0.066), (0.49, 0.064, 0.072)],
                    n=12,
                    samples=2,
                )
                p.loft(
                    "Cassock",
                    [
                        (0.334, 0.094, 0.097),
                        (0.35, 0.108, 0.109),
                        (0.415, 0.118, 0.120),
                        (0.6, 0.122, 0.137),
                        (0.672, 0.109, 0.109),
                    ],
                    n=16,
                    samples=2,
                )
                p.torus("Worsted", (0, 0, 0.351), 0.108, 0.011, 14, 5)
                p.ball("Gold", (s * 0.076, -0.067, 0.38), 0.017, 8, 5)
                p.ball("Sole", (0, -0.047, 0.048), (0.10, 0.162, 0.042), 14, 7, power=0.68)
                p.ball("Ink", (0, -0.048, 0.094), (0.094, 0.151, 0.068), 16, 9, X(0.21), power=0.79)
                p.ball("Ink", (0, -0.012, 0.136), (0.086, 0.094, 0.060), 12)
                p.box("Gilt", (0, -0.142, 0.146), (0.102, 0.018, 0.068), 0.008, 2, X(-0.6))
                p.box("Shoe", (0, -0.151, 0.152), (0.065, 0.009, 0.038), 0.004, 2, X(-0.6))
    with Part("Frock coat", body) as p:
        p.loft(
            "Waistcoat",
            [
                (0.549, 0.157, 0.149),
                (0.591, 0.22, 0.168),
                (0.9, 0.184, 0.155),
                (1.123, 0.206, 0.148),
                (1.245, 0.113, 0.102),
            ],
            n=18,
            samples=2,
        )
        # The cutaway coat wraps around the waistcoat. The hem falls away
        # towards the back and the lapels show a line of the shirt.
        rings = []
        for z, a, rx, ry in [
            (0.465, 0.58, 0.335, 0.234),
            (0.478, 0.58, 0.347, 0.249),
            (0.512, 0.55, 0.350, 0.245),
            (0.681, 0.46, 0.305, 0.211),
            (0.829, 0.35, 0.262, 0.191),
            (0.981, 0.24, 0.27, 0.19),
            (1.079, 0.21, 0.288, 0.183),
            (1.143, 0.23, 0.255, 0.168),
            (1.192, 0.14, 0.198, 0.14),
            (1.213, 0.09, 0.145, 0.12),
        ]:
            ring = []
            for r, angles in [(1, np.linspace(a, tau - a, 25)), (0.75, np.linspace(tau - a, a, 25))]:
                for t in angles:
                    drop = min(0, (z - 0.81) * 0.23) * (1 - cos(t))
                    ring.append((rx * sin(t) * r, -ry * cos(t) * r, z + drop))
            rings.append(ring)
        p.grid("Cassock", rings)
        for i in range(3):
            p.ball("Gilt", (0, -0.167 + 0.006 * i, 0.63 + 0.13 * i), (0.026, 0.016, 0.026), 10, 6)
        for s in (-1, 1):
            p.tube(
                "Cassock",
                [
                    (s * 0.17, -0.016, 1.165, 0.07),
                    (s * 0.24, 0.0, 1.046, 0.106),
                    (s * 0.303, 0.083, 0.882, 0.091),
                    (s * 0.28, 0.155, 0.793, 0.084),
                    (s * 0.17, 0.235, 0.747, 0.071),
                    (s * 0.067, 0.25, 0.740, 0.056),
                ],
                n=14,
                steps=3,
            )
            p.rod("Worsted", (s * 0.148, 0.24, 0.75), (s * 0.086, 0.264, 0.747), 0.081, 14, b=0.013)
            p.ball("Lace", (s * 0.077, 0.262, 0.747), (0.026, 0.066, 0.063), 12)
            p.ball("Scholar", (s * 0.022, 0.276, 0.745 + 0.026 * s), (0.078, 0.055, 0.053), 14)
        p.rod("Scholar", (0, 0, 1.182), (0, 0, 1.462), 0.125, n=18)
        p.loft(
            "Lace",
            [(1.155, 0.15, 0.142), (1.19, 0.189, 0.185), (1.309, 0.154, 0.151), (1.313, 0.14, 0.137)],
            n=22,
            samples=2,
        )
        for s in (-1, 1):
            p.relief(
                "Lace",
                [(s * 0.012, 1.261), (s * 0.108, 1.254), (s * 0.144, 0.975), (s * 0.014, 0.962)],
                0.037,
                0.011,
                T((0, -0.206, 1.1)) @ X(-0.151) @ T((0, 0, -1.1)),
            )
    head = pivot("Looking up", body, (0, -0.005, 1.632), Z(-0.13) @ X(-0.513) @ Y(0.042))
    likeness(head)
    wig(head)


def likeness(head):
    with Part("Portrait", head) as p:
        p.loft(
            "Scholar",
            [
                (-0.426, 0.059, 0.069, 0, -0.064),
                (-0.412, 0.156, 0.155, 0, -0.054),
                (-0.352, 0.252, 0.260, 0, -0.023),
                (-0.233, 0.314, 0.310),
                (-0.057, 0.334, 0.329),
                (0.108, 0.329, 0.333),
                (0.262, 0.314, 0.298),
                (0.363, 0.253, 0.246),
                (0.414, 0.115, 0.108),
            ],
            n=26,
            power=0.842,
            samples=3,
        )
        for s in (-1, 1):
            p.ball("Hazelnut", (0.131 * s, -0.309, -0.009), (0.044, 0.025, 0.048), 16, 10, Z(s * 0.28))
            p.tube(
                "Brows",
                [
                    (0.054 * s, -0.33, 0.116, 0.005),
                    (0.075 * s, -0.331, 0.12, 0.031),
                    (0.167 * s, -0.302, 0.124, 0.034),
                    (0.208 * s, -0.279, 0.119, 0.027),
                    (0.218 * s, -0.27, 0.106, 0.005),
                ],
                n=10,
                steps=3,
            )
            p.ball("Peach", (s * 0.325, -0.032, -0.104), (0.066, 0.044, 0.093), 14, 9)
        p.loft(
            "Copper",
            [
                (-0.146, 0.019, 0.02, 0, -0.377),
                (-0.131, 0.056, 0.059, 0, -0.378),
                (-0.085, 0.068, 0.074, 0, -0.376),
                (-0.015, 0.058, 0.057, 0, -0.359),
                (0.058, 0.036, 0.038, 0, -0.343),
                (0.093, 0.01, 0.012, 0, -0.329),
            ],
            n=16,
            samples=2,
        )
        p.ball("Blush", (0, -0.308, -0.221), (0.068, 0.014, 0.016), 12, 7)


def wig(head):
    with Part("Powdered curls", head) as p:
        p.ball("Flock", (0, 0.206, 0.068), (0.395, 0.311, 0.435), 26, 16, power=0.81)
        p.ball("Powder", (0, 0.011, 0.338), (0.369, 0.36, 0.205), 22)
        for s in (-1, 1):
            p.ball("Flock", (s * 0.36, 0.022, -0.042), (0.112, 0.205, 0.36), 18)
            # Pair the narrow curls at the part, then follow the hairline
            # down each temple. The side rolls cover the ears.
            for i, (x, y, z, r) in enumerate(
                [
                    (0.053, -0.231, 0.393, 0.113),
                    (0.151, -0.212, 0.382, 0.119),
                    (0.25, -0.191, 0.343, 0.123),
                    (0.317, -0.157, 0.275, 0.125),
                    (0.367, -0.122, 0.165, 0.126),
                    (0.374, -0.11, 0.039, 0.12),
                    (0.393, -0.105, -0.086, 0.108),
                    (0.39, -0.082, -0.211, 0.104),
                    (0.35, -0.061, -0.329, 0.105),
                    (0.30, -0.035, -0.402, 0.086),
                ]
            ):
                p.ball(
                    "Powder",
                    (s * x, y, z),
                    (r * 0.84, r * 1.59, r),
                    14,
                    9,
                    Z(0.28 * s) @ X(0.32 if i < 4 else -0.26) @ Y(s * 0.34),
                )
            for j in range(5):
                p.ball(
                    "Flock",
                    (s * (0.357 - 0.008 * j), 0.159, 0.192 - 0.145 * j),
                    (0.133, 0.153, 0.115),
                    13,
                    8,
                    X(-0.27),
                )
        for j in range(7):
            a = (j - 3) * 0.377
            p.ball(
                "Powder",
                (0.37 * sin(a), 0.163 + 0.256 * cos(a), -0.18),
                (0.099, 0.114, 0.295),
                14,
                9,
                Z(-a) @ X(-0.056),
            )


def cone(p):
    """The bud points down. Each whorl covers the tops of the one below."""
    p.rod("Bough", (0, 0, 0.265), (0, 0, 0.57), 0.026, end=0.044)
    p.loft(
        "Pitch",
        [
            (-0.301, 0.013, 0.013),
            (-0.215, 0.094, 0.094),
            (0.105, 0.163, 0.163),
            (0.251, 0.113, 0.113),
            (0.285, 0.04, 0.04),
        ],
        14,
    )
    for j, (h, w, count) in enumerate(
        [
            (-0.18, 0.072, 4),
            (-0.10, 0.116, 5),
            (-0.02, 0.155, 6),
            (0.08, 0.178, 7),
            (0.17, 0.155, 6),
            (0.246, 0.102, 5),
        ]
    ):
        for i in range(count):
            a = tau * (i + 0.43 * j) / count
            with p.local(Z(a) @ T((0, -w + 0.046, h)) @ X(-0.51)):
                mat = ("Honey", "Oak", "Sapwood", "Oak")[int((i + j * 3) % 4)]
                b = 2.81 * w / count
                p.loft(
                    mat,
                    [
                        (-0.133, b * 0.28, 0.009),
                        (-0.113, b * 0.95, 0.027),
                        (-0.073, b * 1.13, 0.037),
                        (-0.017, b * 0.96, 0.033),
                        (0.053, b * 0.33, 0.012),
                    ],
                    8,
                )


def cones():
    for idx, u, v, y, size, tilt in [
        (13, 417, 418, -0.30, 1.04, 0.1),
        (14, 864, 468, -0.42, 1.01, -0.29),
        (15, 729, 234, -0.36, 0.91, -0.19),
        (11, 863, 619, -0.28, 0.67, -0.19),
    ]:
        group = next(ob for ob in c.root.children if ob.name.startswith(str(idx)))
        layer(group.name)
        socket = T(sight(u, v, y)) @ Y(tilt) @ X(0.151) @ S(size)
        with Part("Fir cone", group, socket) as p:
            cone(p)
        if idx == 15:
            with Part("Leading shoot • side twig", group) as p:
                p.tube(
                    "Rust",
                    [
                        (*socket @ V((0, 0, 0.535)), 0.039),
                        (*sight(717, 181, -0.24), 0.044),
                        (*sight(691, 163, -0.05), 0.051),
                        (*sight(646, 149, 0.18), 0.047),
                    ],
                    steps=4,
                )


def rosette(p, rng, x, y, size, n=8):
    z = bank(x, y)
    for j in range(n):
        a = j * 2.39996 + x
        r = size * rng.uniform(0.72, 1.12)
        length = r * (1.04 - 0.42 * j / n)
        height = r * (0.1 + 0.63 * j / n)
        m = rng.choice(["Bog myrtle", "Spurge", "Olive", "Dapple"])
        p.leaf(
            m,
            (x, y, z - 0.047),
            (x + length * cos(a), y + length * sin(a), z + height),
            0.26 * r,
            bow=(0, 0, 0.31 * r),
            width=(-sin(a), cos(a), 0),
            n=8,
            segments=6,
            tip=0.135,
        )


def flower(p, x, y, h, scale, tilt, pink=False):
    z = bank(x, y)
    center = (x, y, z + h)
    p.rod("Woodland", (x, y, z - 0.07), center, scale * 0.13, n=7)
    with p.local(T(center) @ Z(tilt) @ X(0.94) @ Z(x + y) @ S(scale)):
        for j in range(5):
            a = j * tau / 5
            with p.local(Z(a)):
                petal = ("Heather" if j % 3 else "Aster") if pink else ("Petal" if j % 2 else "Parchment")
                p.ball(petal, (0, 0.60, 0.05), (0.328, 0.508, 0.21), 10, 6, X(0.19), power=0.88)
        p.ball("Marigold", (0, 0, 0.14), (0.315, 0.315, 0.262), 10, 7)


def heather(p, x, y, h, dx, dy, rng):
    b = V((x, y, float(bank(x, y))))
    p.rod("Woodland", b - V((0, 0, 0.05)), b + V((dx, dy, h)), 0.019, 7, end=0.009)
    for j in range(9):
        f = j / 8
        a = j * 2.39996
        r = 0.055 * (1 - f * 0.48)
        at = b + V((dx, dy, h)) * (0.38 + 0.62 * f) + V((r * cos(a), r * sin(a), 0))
        p.ball(rng.choice(["Heather", "Foxglove", "Aster"]), at, (r, r, r * 1.6), 8, 5, Z(a) @ Y(0.55))


def garden():
    layer("21   •   Small things")
    rng = Random(823)
    with Part("Pebbles") as p:
        for x, y, r, m in [
            (-1.80, -1.52, 0.315, "Sandstone"),
            (-1.24, -1.81, 0.222, "Pebble"),
            (2.38, -0.59, 0.208, "Granite"),
            (-2.60, -0.38, 0.178, "Shale"),
            (0.51, 1.73, 0.19, "Shale"),
            (1.64, 1.12, 0.37, "Granite"),
            (-1.96, 1.01, 0.26, "Pebble"),
            (0.85, -1.60, 0.084, "Granite"),
            (2.43, -0.35, 0.10, "Shale"),
        ]:
            p.ball(m, (x, y, bank(x, y) - 0.033), (r, r * 0.94, r * 0.63), 14, 9, Z(r * 8) @ Y(0.21))
    with Part("Primroses") as p:
        for x, y, size, h, tone, a in [
            (-0.45, -1.79, 0.50, 0.36, False, 0.03),
            (-2.51, -0.53, 0.49, 0.39, False, -0.46),
            (2.50, 0.11, 0.38, 0.28, True, 0.34),
            (0.52, 0.61, 0.42, 0.52, False, 0.5),
            (-1.69, 1.40, 0.42, 0.37, True, 2.83),
            (1.12, 1.61, 0.35, 0.35, False, 3.35),
        ]:
            rosette(p, rng, x, y, size, n=12)
            for dx, dy, dz in [(-0.34, 0, 0.05), (0.11, -0.37, -0.076), (0.47, -0.04, 0.018)]:
                flower(
                    p,
                    x + size * dx,
                    y + size * dy,
                    h + dz,
                    size * rng.uniform(0.236, 0.34),
                    a + rng.uniform(-0.59, 0.59),
                    tone,
                )
    with Part("Heather") as p:
        for x, y, angle, size in [
            (-1.93, -0.14, -0.24, 1.04),
            (-2.26, 0.61, 0.27, 0.79),
            (0.37, 1.35, 0.42, 0.667),
            (2.26, 0.49, 0.10, 0.58),
        ]:
            rosette(p, rng, x, y, size * 0.51)
            for j in range(4):
                heather(
                    p,
                    x + 0.09 * j,
                    y + 0.04 * j,
                    rng.uniform(0.54, 0.98) * size,
                    size * (angle + 0.16 * (j - 1.5)),
                    rng.uniform(-0.12, 0.26),
                    rng,
                )
    with Part("Ground cover") as p:
        for x, y, size in [
            (-2.83, 0.47, 0.32),
            (-2.17, 0.08, 0.38),
            (0.88, 0.43, 0.32),
            (-1.27, -0.66, 0.26),
            (1.33, 0.82, 0.31),
            (2.79, -0.05, 0.19),
            (-0.82, -1.33, 0.25),
            (-0.46, 1.75, 0.35),
            (0.35, 1.83, 0.22),
        ]:
            rosette(p, rng, x, y, size, n=8)


def grain(obj):
    """A wind in the grain at the bend of the trunk, fanning out into the roots."""
    mesh = obj.data
    coords = np.array([vert.co[:] for vert in mesh.vertices])
    x, y, z = coords.T
    dx = x + 0.385 - 0.347 * np.tanh(2.2 * (z - 4.97)) - 0.086 * np.cos(3 * z + 0.47)
    dy = y - 0.046 - 0.055 * np.cos(3.3 * z - 0.49)
    a = np.arctan2(dx, -dy)
    r = np.hypot(dx, dy)
    twist = np.sin(2.25 * z - 0.45 + 2.5 * np.minimum(r, 1.2)) + 0.38 * np.cos(4.0 * z + a)
    line = 14 * a + twist + 0.74 * np.cos(4.6 * z - 3 * a) + 0.37 * np.abs(x - z)
    # A narrow grain line with a broader lighter band alongside.
    valley = (0.5 + 0.5 * np.cos(line)) ** 4
    height = (0.015 * np.sin(7 * a + twist) - 0.015 * valley) * np.clip(r * 1.9, 0, 1)
    normals = np.array([vert.normal[:] for vert in mesh.vertices])
    mesh.vertices.foreach_set("co", (coords + normals * height[:, None]).astype("f").ravel())
    mesh.update()
    wash = (
        1.02
        + 0.088 * np.sin(line + 1.75)
        + 0.078 * np.sin(6 * a + 0.8 * twist)
        - 0.32 * valley
        - 0.065 * np.cos(25 * a + 3 * twist)
        + 0.04 * np.cos(27 * x - 37 * y + z)
    )
    c.glaze(obj, wash)


def foliage_glaze():
    # A pale margin and a hint of the folded rib, retained in the phone assets.
    for obj in c.root.children_recursive:
        if obj.type != "MESH" or "sightline_shift" not in obj.parent:
            continue
        if obj.name.startswith("Fir cone"):
            continue
        xyz = np.array([v.co[:] for v in obj.data.vertices])
        x, y, z = xyz.T
        h = (z - z.min()) / max(0.08, np.ptp(z))
        if obj.data.materials[0].name in ("Cedar", "Rust", "Sapwood"):
            tint = 0.91 + 0.06 * np.sin(20 * z - 14 * x + 17 * y)
        else:
            tint = (
                1.125
                - 0.24 * h
                - 0.10 * y
                + 0.055 * np.sin(7.2 * x + 3.1 * y + 2.1 * z)
                + 0.021 * np.cos(26 * x + 13 * y)
            )
        c.glaze(obj, tint)
