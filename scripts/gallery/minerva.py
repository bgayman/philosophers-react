"""The Owl of Minerva. A little owl keeping watch on an Ionic capital.

The bird faces local -Y. All feather markings are shallow, curved pieces
of relief following the plumage underneath. The artist's unit is 2 cm.
"""

from math import cos, pi, sin, sqrt
from math import radians as rad

import bpy
import clay as c
import numpy as np
from clay import (
    Part,
    T,
    V,
    X,
    Y,
    Z,
    animate,
    circle,
    dye,
    keys,
    layer,
    pivot,
    spline,
    unit,
)

COVER = 0
VIEWS = {
    "cover": (-6, 5.4, 13.36, (-0.06, 0, 5.86)),
    "face": (2, 2, 7.65, (-0.08, -0.73, 9.67)),
    "front": (0, 0, 13.15, (0, 0, 5.95)),
    "wing": (-56, 10, 13.42, (-0.94, 0, 5.82)),
    "back": (162, 10, 13.35, (0, 0.25, 5.86)),
    "side": (87, 6, 13.45, (0, 0.70, 5.87)),
    "perch": (-9, 16, 9.1, (0.4, -0.75, 2.58), 1.48),
    "top": (-8, 68, 12.72, (0, 0, 5.7)),
}

PERCH = 2.78
NECK = 8.17
TURN = 36
SIDES = (-1, 1)


def palette():
    for name, hexcode, finish, grain in [
        ("Travertine", "D8BC9B", "matte", 19),
        ("Entasis", "CBAE8B", "matte", 18),
        ("Fillet", "EDD1A9", "matte", 20),
        ("Orichalcum", "E6AD52", "brass", 35),
        ("Tarnish", "AD6A2A", "brass", 30),
        ("Olive twig", "966638", "clay", 15),
        ("New shoot", "B38C50", "clay", 18),
        ("Bay", "69734F", "clay", 36),
        ("Olive leaf", "889061", "silk", 38),
        ("Silver leaf", "A6AA7B", "silk", 35),
        ("Stalk", "AFAC73", "silk", 20),
        ("Damson", "593745", "satin", 60),
        ("Aubergine", "694352", "satin", 40),
        ("Mantle", "77574A", "silk", 40),
        ("Cinnamon", "896555", "silk", 38),
        ("Flight", "60463C", "silk", 42),
        ("Primaries", "694A40", "silk", 42),
        ("Coverts", "805D50", "silk", 35),
        ("Rufous", "956D59", "silk", 42),
        ("Brow", "654539", "silk", 35),
        ("Speckles", "80594B", "silk", 50),
        ("Biscuit", "D6AF92", "clay", 35),
        ("Down", "EBCBA8", "clay", 45),
        ("Throat", "F3D7B4", "clay", 46),
        ("Fawn", "C39571", "clay", 39),
        ("Pearl down", "F3DBBD", "clay", 50),
        ("Oat", "E7C097", "clay", 33),
        ("Crown", "967360", "silk", 35),
        ("Tarsus", "D69750", "clay", 42),
        ("Scute", "E6AC66", "clay", 46),
        ("Horn", "483130", "satin", 31),
        ("Mandible", "382523", "satin", 40),
        ("Earthen rim", "513329", "silk", 36),
        ("Waterline", "35201D", "satin", 0),
        ("Gold leaf", "FBB638", "satin", 20),
        ("Jet", "190F15", "glass", 0),
        ("Catchlight", "FFF0D0", "satin", 0),
        ("Lid", "BD8964", "silk", 45),
    ]:
        dye(name, hexcode, finish, grain)


def light():
    # Soft daylight with a warm edge. The set is excluded from both AR files.
    backdrop = bpy.data.objects["Portrait backdrop"]
    backdrop.data.materials[0] = c.paint("D6CECB")
    bg = c.scene.world.node_tree.nodes.get("Background")
    bg.inputs[0].default_value = (0.94, 0.91, 1, 1)
    bg.inputs[1].default_value = 0.3
    for name, watts, radius, color in (
        ("Softbox", 7350, 13, "FFF5E9"),
        ("Bounce", 2100, 17, "E2E8FF"),
        ("Edge", 9900, 8.5, "FFDFB4"),
        ("Reflector", 990, 7, "FFF1E4"),
    ):
        lamp = bpy.data.objects[name].data
        lamp.energy, lamp.size, lamp.color = watts, radius, c.lin(color)
    rim = bpy.data.objects["Edge"].copy()
    rim.data = rim.data.copy()
    rim.name = "Last light"
    c.fc.objects.link(rim)
    rim.location = (-11.4, 6.08, 13.62)
    rim.rotation_euler = (V((0, 0, 6.35)) - rim.location).to_track_quat("-Z", "Y").to_euler()
    rim.data.energy = 1690
    rim.data.size = 5.2
    rim.data.color = c.lin("FFE5CD")
    c.scene.view_settings.exposure = 0.014


def almond(p, mat, a, b, width, surface, height=0.05, curl=0, n=10, k=12, sink=0):
    """A pointed, convex inlay on a curved surface. surface(u, v, height)
    maps the two design coordinates and the relief back to scene space."""
    a, b = np.array(a), np.array(b)
    d = b - a
    side = unit(np.array((-d[1], d[0])))
    ring = circle(k, 0.88)
    rows = []
    for u in np.linspace(0, 1, n + 1):
        f = max(0.016, sin(pi * u) ** 0.85)
        mid = a + d * u + side * (curl * 4 * u * (1 - u))
        rows.append([surface(*(mid + side * (x * width * f)), sink + height * f * y) for x, y in ring])
    p.grid(mat, rows)


def olive_leaf(p, color, a, b, w, bend, roll):
    # The blade has a turned centre ridge, two shoulders and a silver underside.
    a, b = np.array(a), np.array(b)
    axis = unit(b - a)
    d = unit(np.cross([0, -1, 0], axis))
    d = d * cos(rad(roll)) + np.cross(axis, d) * sin(rad(roll))
    front = unit(np.cross(axis, d))
    shape = [
        (-1, 0),
        (-0.85, 0.14),
        (-0.55, 0.30),
        (-0.16, 0.41),
        (0, 0.46),
        (0.16, 0.41),
        (0.55, 0.30),
        (0.85, 0.14),
        (1, 0),
        (0.74, 0.02),
        (0.42, 0.09),
        (0, 0.19),
        (-0.42, 0.09),
        (-0.74, 0.02),
    ]
    pts = []
    for u in np.linspace(0, 1, 15):
        f = max(0.013, sin(pi * u) ** 0.87) * (1.19 - 0.40 * u)
        mid = c.mix(a, b, u) + np.array(bend) * 4 * u * (1 - u)
        pts.append([mid + f * w * (v * d + z * front) for v, z in shape])
    p.grid(color, pts)
    p.tube("Stalk", [(*r[4], 0.016 * (1 - i / 15) + 0.003) for i, r in enumerate(pts)], n=6)


def olive():
    with Part("Olive • new shoot and silver leaves") as p:
        p.tube(
            "New shoot",
            [
                (1.27, -1.65, 2.832, 0.06),
                (1.65, -1.56, 2.88, 0.06),
                (1.98, -1.51, 3.06, 0.055),
                (2.28, -1.50, 3.32, 0.05),
                (2.55, -1.43, 3.48, 0.04),
                (3.14, -1.38, 3.72, 0.023),
            ],
            n=12,
            steps=4,
        )
        p.ball("Olive twig", (1.27, -1.65, 2.832), (0.022, 0.049, 0.049), 12)
        olive_leaf(p, "Olive leaf", (1.64, -1.56, 2.87), (2.24, -1.35, 4.44), 0.22, (-0.06, -0.16, 0.14), -14)
        olive_leaf(p, "Bay", (2.28, -1.51, 3.32), (3.55, -1.16, 4.91), 0.255, (0.05, -0.09, 0.16), 18)
        olive_leaf(p, "Olive leaf", (2.54, -1.44, 3.48), (4.68, -1.42, 3.46), 0.263, (0.17, -0.04, 0.23), -24)
        olive_leaf(p, "Bay", (2.72, -1.39, 3.43), (4.21, -1.80, 2.22), 0.23, (0.21, -0.12, 0.16), 10)
        olive_leaf(p, "Silver leaf", (1.57, -1.50, 2.87), (2.89, -1.24, 3.03), 0.18, (0, 0.03, 0.155), -25)
        for cx, cy, cz, rot, color in [
            (3.37, -1.74, 2.985, -0.61, "Aubergine"),
            (2.88, -1.99, 2.93, -0.96, "Damson"),
        ]:
            p.tube(
                "Olive twig",
                [
                    (2.22, -1.5, 3.27, 0.038),
                    (2.52, -1.58, 3.34, 0.042),
                    (cx - 0.28, cy + 0.18, cz + 0.27, 0.034),
                    (cx - 0.16, cy, cz + 0.14, 0.04),
                ],
                n=9,
                steps=4,
            )
            p.ball(color, (cx, cy, cz), (0.253, 0.26, 0.423), 26, 16, Y(rot) @ X(0.29))
            pt = V((cx, cy, cz)) + Y(rot) @ X(0.29) @ V((0, 0, -0.417))
            p.ball("Mandible", pt, 0.034, 10)


def capital():
    layer("01   •   Ionic capital")
    with Part("Low stone abacus • fluted bolster") as p:
        slab(p, "Entasis", 0.161, (5.93, 3.49, 0.322), 0.104)
        slab(p, "Travertine", 1.344, (4.59, 3.48, 2.31), 0.145)
        slab(p, "Travertine", 2.477, (6.97, 3.65, 0.606), 0.159)
        for side in SIDES:
            # A waisted bolster ending in the two volutes of the capital.
            profile = [
                (1.116, -1.92),
                (1.173, -1.905),
                (1.207, -1.864),
                (1.218, -1.78),
                (1.212, -1.65),
                (1.16, -1.60),
                (1.11, -1.58),
                (1.078, -1.35),
                (1.0, -0.92),
                (0.92, -0.56),
                (0.91, -0.30),
                (0.958, -0.28),
                (0.97, -0.25),
                (0.97, 0),
            ]
            p.turn(
                "Travertine",
                (2.27 * side, 0, 1.29),
                profile + [(r, -z) for r, z in profile[-2::-1]],
                64,
                X(-pi / 2),
            )
            for q in SIDES:
                for y, r, w, mat in [
                    (0.213, 0.97, 0.042, "Orichalcum"),
                    (1.54, 1.116, 0.05, "Fillet"),
                    (1.395, 1.089, 0.021, "Orichalcum"),
                ]:
                    p.torus(mat, (side * 2.27, q * y, 1.29), r, w, 52, 8, X(-pi / 2))
    for facing, label in [(0, "Obverse"), (pi, "Reverse")]:
        with Part(label + " • two gilt volutes and a palmette", mx=Z(facing)) as p:
            # One line winds out of the first scroll and into the other.
            turn = []
            for t in np.linspace(0, 2.93 * pi, 89):
                r = 1.093 - 0.102 * t
                turn.append((2.26 + r * sin(t), -1.938, 1.32 + r * cos(t), 0.074 - 0.018 * (t / 9.2)))
            mid = [
                (2.26 * sin(a), -1.938 + 0.13 * cos(a) ** 4, 2.413 - 0.067 * cos(a) ** 4, 0.074)
                for a in np.linspace(-pi / 2, pi / 2, 21)[1:-1]
            ]
            ribbon = [(-x, y, z, w) for x, y, z, w in reversed(turn)] + mid + turn
            p.tube("Orichalcum", ribbon, n=12, side=(0, 1, 0))
            for i in (0, -1):
                p.ball("Orichalcum", ribbon[i][:3], ribbon[i][3], 12)

            def surface(x, z, h):
                return x, -1.749 - h, z

            for s in [0, 1, -1]:
                a = (s * 0.147, 0.519 if s else 0.597)
                b = (s * 1.007, 1.729 if s else 2.025)
                for pigment, depth, w in [("Tarnish", 0.034, 0.20), ("Orichalcum", 0.062, 0.173)]:
                    almond(p, pigment, a, b, w, surface, depth, -s * 0.123, n=15)
            for i in SIDES:
                p.tube(
                    "Fillet",
                    [
                        (i * 0.084, -1.736, 0.339, 0.009),
                        (i * 0.423, -1.732, 0.507, 0.052),
                        (i * 0.714, -1.731, 0.572, 0.053),
                        (i * 0.962, -1.726, 0.54, 0.04),
                        (1.45 * i, -1.702, 0.437, 0.027),
                    ],
                    n=10,
                    steps=4,
                )
    layer("02   •   The olive branch")
    olive()


def build(args):
    palette()
    capital()
    if args.no_set:
        return
    feet()
    bird()


# Horizontal sections of the breast. The widest part slopes forward above
# the feet and turns continuously into the rump behind the folded wings.
BODY = spline(
    [
        (4.16, 0.29, 0.55, 0, 0.62),
        (4.25, 0.99, 1.68, 0, 0.61),
        (4.54, 1.53, 2.28, 0, 0.31),
        (4.95, 1.94, 2.64, 0, 0.07),
        (5.68, 2.25, 2.85, 0, -0.10),
        (6.37, 2.36, 2.83, 0, -0.24),
        (7.1, 2.29, 2.68, 0, -0.38),
        (7.93, 2.19, 2.30, 0, -0.55),
        (8.51, 1.98, 1.98, 0, -0.67),
        (9.00, 1.35, 1.29, 0, -0.76),
        (9.27, 0.29, 0.33, 0, -0.77),
    ],
    5,
)


def surface(rows, x, z, h, reverse=False):
    rx, ry, _, y = [np.interp(z, rows[:, 0], a) for a in rows[:, 1:].T]
    d = ry * sqrt(max(0, 1 - (x / rx) ** 2)) + h
    return x, y + (d if reverse else -d), z


def breast(x, z, h):
    return surface(BODY, x, z, h)


def torso(parent):
    with Part("Breast • buff slip", parent) as p:
        p.loft("Down", BODY, 64)
        # The three-leaf device from the avatar recurs on the crown and base.
        almond(p, "Speckles", (0, 6.66), (0, 7.83), 0.201, breast, 0.055, 0.005, n=14)
        for s in SIDES:
            almond(p, "Speckles", (s * 0.24, 6.04), (s * 1.07, 7.11), 0.22, breast, 0.076, -s * 0.03, n=14)
            almond(
                p, "Speckles", (s * 0.316, 5.236), (s * 1.251, 6.083), 0.181, breast, 0.057, -s * 0.05, n=15
            )
            with p.local(c.S((s, 1, 1))):
                # Soft, swept layers along the flank, beneath the folded wings.
                p.tube(
                    "Oat",
                    [
                        (1.67, -0.88, 6.15, 0.35, 0.221),
                        (2.067, -1.074, 5.834, 0.514, 0.256),
                        (2.161, -0.654, 5.399, 0.420, 0.227),
                        (2.076, -0.080, 4.997, 0.278, 0.158),
                        (1.954, 0.681, 4.663, 0.023, 0.019),
                    ],
                    side=(0, 1, 1.494),
                    steps=5,
                    n=18,
                )
                p.tube(
                    "Down",
                    [
                        (1.29, -1.309, 6.261, 0.329, 0.196),
                        (1.718, -1.579, 5.711, 0.449, 0.212),
                        (1.928, -1.228, 5.214, 0.368, 0.19),
                        (1.838, -0.664, 4.798, 0.225, 0.153),
                        (1.804, -0.058, 4.56, 0.016, 0.016),
                    ],
                    side=(0, 1, 1.229),
                    steps=5,
                    n=18,
                )


def vane(p, mat, rows, side, spot=None):
    """Curved quills. Form each by bending a sequence of elliptical sections.
    The width of a spot is measured across its own quill so it hugs the bend."""
    data = spline(rows, 4)
    mid = data[:, :3]
    directions = np.array([unit(v) for v in np.gradient(mid, axis=0)])
    depth = np.array([unit(side - v * np.dot(side, v)) for v in directions])
    broad = np.cross(directions, depth)
    ring = circle(16, 0.94)
    radii = np.maximum(data[:, 3:], 0.009)
    sections = radii[:, None, :] * ring
    p.grid(
        mat, mid[:, None, :] + depth[:, None, :] * sections[:, :, :1] + broad[:, None, :] * sections[:, :, 1:]
    )
    if spot:
        start, end, width = spot[:3]
        bias = spot[3] if len(spot) > 3 else 0

        def on_vane(t, q, h):
            u = np.clip(t, 0, 1) * (len(data) - 1)
            j = int(u)
            q = np.clip(q, -0.92, 0.92)

            def point(i):
                d, w = radii[i]
                return mid[i] + broad[i] * w * q + depth[i] * (d * (1 - abs(q) ** (2 / 0.94)) ** 0.47 + h)

            return c.mix(point(j), point(min(j + 1, len(data) - 1)), u - j)

        almond(p, "Throat", (start, bias), (end, bias), width, on_vane, 0.056, n=13, k=10, sink=-0.001)


def tail(parent):
    with Part("Tail • seven overlapping rectrices", parent) as p:
        for j in (3, -3, 2, -2, 1, -1, 0):
            s = abs(j) / 3
            x = j * 0.43
            vane(
                p,
                ("Primaries", "Cinnamon", "Flight", "Fawn")[abs(j)],
                [
                    (x * 0.54, 1.23, 5.72, 0.11, 0.25),
                    (x * 0.79, 2.77, 4.56 + 0.32 * (1 - s), 0.24, 0.68),
                    (x * 0.97, 4.26, 2.66 + 0.36 * s, 0.18, 0.64),
                    (x * 1.02, 5.30 - 0.21 * s, 1.32 + 0.46 * s, 0.15, 0.46),
                    (x * 1.02, 5.62 - 0.28 * s, 0.94 + 0.47 * s, 0.084, 0.245),
                    (x * 0.98, 5.71 - 0.27 * s, 0.83 + 0.46 * s, 0.014, 0.034),
                ],
                (0, 1, 1),
            )
        for j in (2, -2, 1, -1, 0):
            s = abs(j) / 2
            x = j * 0.65
            vane(
                p,
                "Coverts" if j % 2 else "Cinnamon",
                [
                    (x * 0.61, 1.19, 6.72, 0.084, 0.29),
                    (x * 0.9, 2.26, 5.96, 0.31, 0.68),
                    (x, 2.95, 4.97 + 0.11 * s, 0.25, 0.575),
                    (x * 0.87, 3.61, 4.06 + 0.24 * s, 0.17, 0.43),
                    (x * 0.77, 3.92, 3.54 + 0.28 * s, 0.02, 0.04),
                ],
                (0, 1, 1),
            )


def mantle(parent):
    # Broad tapered feathers meet along the spine, without a flat back panel.
    with Part("Mantle • scapulars", parent) as p:
        for row, z in enumerate([5.73, 6.79, 7.68]):
            for j in [-2, 2, -1, 1, 0]:
                x = j * 0.77
                k = abs(j) / 2
                b = z + 0.36 * k
                rows = []
                for t, d, w in [
                    (1.64, 0.07, 0.245),
                    (1.29, 0.24, 0.545),
                    (0.73, 0.255, 0.644),
                    (0.27, 0.17, 0.472),
                    (0, 0.02, 0.057),
                ]:
                    h = min(b + t, 9.03)
                    x1 = x * (0.77 + 0.24 * sin(pi * t / 1.74))
                    xx, yy, _ = surface(BODY, x1, h, 0.02 - 0.044 * t, True)
                    rows.append((xx, yy, h, d, w))
                vane(
                    p,
                    ("Coverts", "Mantle", "Cinnamon")[(row + abs(j)) % 3],
                    rows,
                    (0.42 * x, 1, 0.23),
                    (0.25, 0.89, 0.21) if (row, j) in ((0, 0), (1, -1), (1, 1)) else None,
                )


def wings(parent):
    for s, name in [(-1, "Right"), (1, "Left")]:
        hinge = V((s * 1.79, -0.67, 7.86))
        wing = pivot(name + " wing • settle", parent, hinge)

        def fold(t, s=s):
            open_ = float(keys(t, [(0, 0), (8.06, 0), (8.68, 1), (8.93, 0.92), (9.51, 0), (16, 0)]))
            return (rad(4.2 * open_), rad(-s * 3.3 * open_), rad(-s * 3.8 * open_))

        animate(wing, fold, step=2)
        mx = T(-hinge) @ c.S((s, 1, 1))
        with Part(name + " • shoulder", wing, mx) as p:
            p.loft(
                "Mantle",
                [
                    (4.52, 0.10, 0.18, 1.50, 1.62),
                    (4.89, 0.41, 0.79, 1.68, 1.48),
                    (5.71, 0.65, 1.66, 1.87, 0.68),
                    (6.88, 0.74, 2.27, 1.92, 0.06),
                    (7.72, 0.66, 2.07, 1.77, -0.36),
                    (8.22, 0.58, 1.68, 1.65, -0.45),
                    (8.58, 0.37, 1.04, 1.57, -0.55),
                    (8.69, 0.12, 0.39, 1.48, -0.66),
                ],
                32,
                samples=3,
            )
        with Part(name + " • flight feathers", wing, mx) as p:
            # Long, darker primaries, folded beneath the coverts.
            for i, (mat, x, y, z) in enumerate(
                [
                    ("Flight", 1.34, 4.49, 2.92),
                    ("Primaries", 1.75, 4.42, 3.47),
                    ("Flight", 1.99, 4.23, 4.14),
                    ("Primaries", 2.07, 3.91, 4.94),
                ]
            ):
                vane(
                    p,
                    mat,
                    [
                        (1.64, -1.10 + 0.59 * i, 7.46 + 0.16 * i, 0.144, 0.268),
                        (2.27 + 0.008 * i, 0.24 + 0.58 * i, 6.26 + 0.49 * i, 0.34, 0.855),
                        (2.09 + 0.12 * i, 2.04 + 0.29 * i, 4.97 + 0.47 * i, 0.31, 0.745),
                        ((x + 1.94) * 0.57, 3.46 - 0.07 * i, 3.71 + 0.60 * i, 0.22, 0.54),
                        (x + 0.14, y - 0.28, z + 0.18, 0.13, 0.31),
                        (x, y, z, 0.017, 0.043),
                    ],
                    (1, 0, 0),
                )
            # The long outside primary rests just over the edge of the fan.
            vane(
                p,
                "Primaries",
                [
                    (1.95, -1.46, 7.574, 0.144, 0.286),
                    (2.372, -0.316, 6.653, 0.312, 0.728),
                    (2.46, 1.516, 5.47, 0.264, 0.69),
                    (2.16, 2.923, 4.27, 0.212, 0.522),
                    (1.736, 3.95, 3.497, 0.156, 0.32),
                    (1.491, 4.28, 3.316, 0.023, 0.046),
                ],
                (1, 0, 0),
            )
        with Part(name + " • greater coverts", wing, mx) as p:
            for mat, pts, spot in [
                (
                    "Mantle",
                    [
                        (1.59, 1.09, 8.25, 0.17, 0.3),
                        (2.03, 1.78, 7.91, 0.42, 0.81),
                        (2.22, 2.51, 7.22, 0.358, 0.728),
                        (2.29, 3.12, 6.48, 0.252, 0.508),
                        (2.18, 3.61, 5.86, 0.02, 0.04),
                    ],
                    None,
                ),
                (
                    "Rufous",
                    [
                        (1.94, 0.49, 8.52, 0.16, 0.32),
                        (2.41, 1.10, 7.92, 0.37, 0.735),
                        (2.65, 1.86, 7.17, 0.355, 0.775),
                        (2.69, 2.62, 6.46, 0.273, 0.568),
                        (2.53, 3.35, 5.986, 0.023, 0.05),
                    ],
                    (0.458, 0.823, 0.289, -0.18),
                ),
                (
                    "Coverts",
                    [
                        (1.78, -0.34, 8.5, 0.22, 0.43),
                        (2.49, 0.084, 7.99, 0.35, 0.716),
                        (2.78, 0.949, 7.15, 0.361, 0.775),
                        (2.88, 1.78, 6.45, 0.28, 0.634),
                        (2.775, 2.58, 5.99, 0.025, 0.07),
                    ],
                    (0.469, 0.823, 0.297, -0.12),
                ),
                (
                    "Mantle",
                    [
                        (1.76, -1.19, 8.61, 0.16, 0.28),
                        (2.43, -0.91, 8.04, 0.34, 0.74),
                        (2.76, -0.18, 7.29, 0.32, 0.78),
                        (2.91, 0.59, 6.68, 0.245, 0.56),
                        (2.85, 1.46, 6.32, 0.025, 0.047),
                    ],
                    None,
                ),
                (
                    "Cinnamon",
                    [
                        (1.56, -1.71, 8.48, 0.16, 0.22),
                        (2.07, -1.60, 8.12, 0.43, 0.63),
                        (2.56, -1.48, 7.5, 0.40, 0.665),
                        (2.73, -1.05, 6.83, 0.25, 0.514),
                        (2.74, -0.53, 6.21, 0.038, 0.053),
                    ],
                    None,
                ),
            ]:
                vane(p, mat, pts, (1, 0, 0), spot)
        with Part(name + " • shoulder feathers", wing, mx) as p:
            for i, (x, y, z) in enumerate(
                [(3.015, 1.528, 7.666), (3.239, 0.73, 7.42), (3.187, -0.216, 7.286), (3.043, -1.12, 7.275)]
            ):
                vane(
                    p,
                    ("Cinnamon", "Rufous", "Cinnamon", "Coverts")[i],
                    [
                        (1.54, -0.78 + 0.33 * y, 8.53, 0.175, 0.28),
                        (1.913, -0.63 + 0.67 * y, 8.565 - 0.045 * i, 0.27, 0.61),
                        (x - 0.49, y * 0.98 - 0.54, 8.246 - 0.060 * i, 0.33, 0.538),
                        (x - 0.151, y - 0.235, z + 0.30, 0.191, 0.394),
                        (x, y + 0.084, z, 0.016, 0.029),
                    ],
                    (1, 0, 0.85),
                )


def bird():
    layer("04   •   Breast and tail")
    base = pivot("At dusk", c.root, (-0.39, 0.03, 0), (0, 0, rad(TURN)))
    breath = pivot("Breath", base, (0, 0, 4.08))

    def inhale(t):
        a = sin(pi * t * 0.5)
        return (1 + 0.005 * a, 1 + 0.009 * a, 1 + 0.004 * a)

    animate(breath, inhale, "scale", step=3)
    torso_root = pivot("Plumage", breath, (0, 0, -4.08))
    torso(torso_root)
    tail(torso_root)
    mantle(torso_root)
    layer("05   •   The folded wings")
    wings(torso_root)
    watch(torso_root)


def feet():
    layer("03   •   Talons")
    for s, name in [(-1, "Near"), (1, "Far")]:
        xx, yy = (-1.40, -0.89) if s < 0 else (0.34, -0.35)
        with Part(name + " • feathered hock") as p:
            p.loft(
                "Oat",
                [
                    (3.23, 0.115, 0.165, xx + 0.023, yy - 0.022),
                    (3.30, 0.286, 0.332, xx, yy),
                    (3.51, 0.396, 0.46, xx - 0.103, yy + 0.052),
                    (3.87, 0.631, 0.705, xx - 0.113, yy + 0.223),
                    (4.30, 0.814, 0.946, xx - 0.018, yy + 0.248),
                    (4.88, 0.866, 1.07, xx + 0.198, yy + 0.12),
                    (5.58, 0.569, 0.58, xx + 0.222, yy),
                    (5.84, 0.18, 0.26, xx + 0.206, yy),
                ],
                32,
                samples=3,
            )
            for j in (-1, 0, 1):
                angle = j * 0.742
                ca = s * cos(angle)
                sa = sin(angle)
                p.tube(
                    "Down" if j != 0 else "Oat",
                    [
                        (xx + 0.242 + 0.351 * ca, yy - 0.155 + 0.61 * sa, 5.16, 0.225, 0.117),
                        (xx + 0.12 + 0.723 * ca, yy - 0.061 + 0.91 * sa, 4.765, 0.386, 0.159),
                        (xx - 0.067 + 0.769 * ca, yy + 0.198 + 0.86 * sa, 4.327, 0.366, 0.155),
                        (xx - 0.137 + 0.646 * ca, yy + 0.397 + 0.71 * sa, 3.988, 0.266, 0.13),
                        (xx - 0.152 + 0.535 * ca, yy + 0.552 + 0.563 * sa, 3.818, 0.135, 0.085),
                        (xx - 0.183 + 0.492 * ca, yy + 0.73 + 0.536 * sa, 3.755, 0.024, 0.018),
                    ],
                    n=16,
                    steps=3,
                    side=(sa, -ca, -0.129),
                )
        with Part(name + " • foot, two forward and two opposing digits") as p:
            palm = np.array((xx + 0.093, yy - 0.18, PERCH + 0.205))
            p.tube(
                "Tarsus",
                [
                    (xx - 0.086, yy + 0.172, 3.665, 0.174, 0.152),
                    (xx - 0.048, yy + 0.064, 3.405, 0.21, 0.195),
                    (xx + 0.006, yy - 0.008, 3.245, 0.23, 0.22),
                    (xx + 0.103, yy - 0.182, 3.034, 0.309, 0.201),
                    (xx + 0.165, yy - 0.288, 2.996, 0.279, 0.172),
                    (xx + 0.26, yy - 0.38, 2.981, 0.126, 0.108),
                ],
                side=(1, 0, 0),
                steps=3,
                n=20,
            )
            for j in SIDES:
                # Two long toes fan out, then the talons curl around the abacus.
                tip = np.array((xx + 0.365 + 0.243 * j, -1.728 + 0.039 * j, PERCH + 0.153))
                a = palm + np.array((0.10 * j, 0, 0.015))
                path = [(*a, 0.155, 0.133)]
                for t, r in [(0.28, 0.185), (0.56, 0.208), (0.81, 0.196), (0.941, 0.171), (1, 0.102)]:
                    mid = c.mix(a, tip, t)
                    mid[0] += 0.056 * j * sin(pi * t)
                    mid[2] += 0.014 * sin(3 * pi * t)
                    path.append((*mid, r, r * 0.966))
                p.tube("Tarsus", path, side=(1, 0, 0), steps=3, n=16)
                # Short dorsal scales break the silhouette on the knuckles.
                for t in [0.29, 0.47, 0.64]:
                    mid = c.mix(a, tip, t)
                    mid[0] += 0.056 * j * sin(pi * t)
                    mid[2] += 0.143 + 0.014 * sin(3 * pi * t)
                    p.ball("Scute", mid, (0.157, 0.104, 0.067), 14, 8, Z(0.32 + 0.12 * j))
                with p.local(T(V(tip))):
                    p.tube(
                        "Horn",
                        [
                            (-0.022, 0.102, 0.009, 0.089, 0.069),
                            (0.002, 0, 0.018, 0.14, 0.131),
                            (0.052, -0.141, -0.035, 0.139, 0.125),
                            (0.105, -0.224, -0.167, 0.109, 0.088),
                            (0.118, -0.24, -0.30, 0.068, 0.059),
                            (0.094, -0.199, -0.422, 0.013, 0.014),
                        ],
                        n=16,
                        steps=3,
                        side=(1, 0, 0.1),
                    )
            for j in SIDES:
                end = (xx + 0.631 * s, yy - 0.281) if j == 1 else (xx - 0.19 * s, yy + 0.61)
                tip = np.array((*end, PERCH + 0.141))
                spread = tip - palm
                ax = unit(np.cross(spread, [0, 0, 1]))
                p.tube(
                    "Tarsus",
                    [
                        (*palm, 0.219, 0.156),
                        (*(palm + 0.44 * spread), 0.18, 0.164),
                        (*(tip - 0.21 * spread), 0.166, 0.154),
                        (*tip, 0.11, 0.12),
                    ],
                    side=ax,
                    steps=3,
                    n=15,
                )
                delta = unit(np.array([s, -0.71, 0]) if j == 1 else np.array([-0.47 * s, 1, 0]))
                p.tube(
                    "Horn",
                    [
                        (*(tip - delta * 0.044), 0.10, 0.085),
                        (*(tip + delta * 0.094 + [0, 0, 0.022]), 0.129, 0.11),
                        (*(tip + delta * 0.23 + [0, 0, -0.02]), 0.095, 0.085),
                        (*(tip + delta * 0.337 + [0, 0, -0.126]), 0.017, 0.021),
                    ],
                    steps=4,
                    n=14,
                )


# The mask is built around two recessed sockets. The lid pivots and optical
# axes are the centres of the same spheres, even when the head is tilted.
EYE_X, EYE_Y, EYE_Z = 1.02, -1.845, 10.225
EYE_R = 0.686
EYE_YAW = 7

SKULL = spline(
    [
        (7.86, 0.39, 0.56, 0, 0.23),
        (7.97, 1.09, 1.22, 0, 0.24),
        (8.34, 1.89, 1.71, 0, 0.232),
        (8.82, 2.29, 1.98, 0, 0.178),
        (9.42, 2.559, 2.122, 0, 0.14),
        (10.07, 2.601, 2.181, 0, 0.119),
        (10.62, 2.446, 2.115, 0, 0.096),
        (11.09, 2.134, 1.961, 0, 0.112),
        (11.52, 1.64, 1.55, 0, 0.119),
        (11.83, 0.943, 1.012, 0, 0.082),
        (11.963, 0.36, 0.444, 0, 0.047),
        (11.986, 0.058, 0.067, 0, 0.042),
    ],
    4,
)

BLAZE = spline(
    [
        (10.092, 0.025, -2.501, 0.006),
        (10.31, 0.38, -2.44, 0.049),
        (10.70, 1.377, -2.321, 0.242),
        (11.02, 1.636, -2.115, 0.424),
        (11.32, 1.684, -1.807, 0.462),
        (11.55, 1.426, -1.476, 0.49),
        (11.769, 1.078, -1.131, 0.356),
        (11.894, 0.71, -0.878, 0.215),
        (11.956, 0.398, -0.655, 0.084),
        (11.979, 0.012, -0.558, 0.001),
    ],
    4,
)


def forehead(x, z, h):
    w, front, bend = [np.interp(z, BLAZE[:, 0], a) for a in BLAZE[:, 1:].T]
    return (x, front + bend * (x / w) ** 2 - h, z)


def hood(head):
    with Part("Crown • soft rounded occiput", head, T((0, 0, -NECK))) as p:
        p.loft("Crown", SKULL, 64)

        def nape(x, z, h):
            return surface(SKULL, x, z, h, True)

        # Sparse paired markings on the back of the head.
        for s in SIDES:
            for x, z, sz in [
                (0.29, 10.05, 0.70),
                (0.88, 9.81, 0.75),
                (1.56, 9.725, 0.621),
                (0.53, 10.83, 0.50),
                (1.081, 10.69, 0.505),
            ]:
                almond(p, "Oat", (x * s, z), ((x + 0.258) * s, z + sz), 0.123, nape, 0.049, s * 0.025, n=9)
            with p.local(c.S((s, 1, 1))):
                p.tube(
                    "Mantle",
                    [
                        (2.09, -0.755, 10.597, 0.25, 0.17),
                        (2.372, -0.524, 9.996, 0.427, 0.253),
                        (2.433, 0.116, 9.52, 0.473, 0.267),
                        (2.333, 0.79, 9.197, 0.347, 0.204),
                        (1.996, 1.306, 8.964, 0.027, 0.02),
                    ],
                    side=(0, 0.67, 1),
                    steps=4,
                    n=14,
                )
        p.ball("Down", (0, -1.146, 9.167), (1.69, 1.109, 1.104), 32, 18)
        for j in (-2, 2, -1, 1, 0):
            k = abs(j)
            # Cream ruff with long, swept points, tucked under the facial disks.
            x = 0.405 * j
            p.tube(
                ("Throat", "Throat", "Down")[k],
                [
                    (x * 0.8, -1.49, 9.543, 0.42, 0.258),
                    (x, -1.976 + 0.049 * k, 9.12, 0.65, 0.282),
                    (x * 1.16, -2.062 + 0.087 * k, 8.77, 0.655, 0.23),
                    (x * 1.45, -2.145 + 0.142 * k, 8.439 + 0.069 * k, 0.419, 0.178),
                    (x * 1.644, -2.185 + 0.163 * k, 8.14 + 0.11 * k, 0.21, 0.107),
                    (x * 1.895, -2.208 + 0.177 * k, 7.896 + 0.12 * k, 0.014, 0.013),
                ],
                side=(1, 0, 0.22 * j),
                steps=4,
                n=20,
            )
    with Part("Forehead • buff blaze with three walnut leaves", head, T((0, 0, -NECK))) as p:
        # A tapered fairing joins the two brows to the curve of the crown.
        q = np.linspace(-1, 1, 29)
        rows = []
        for z, w, y, k in BLAZE:
            fall = c.between(z, 11.56, 11.98)
            rows.append(
                [(w * u, y + k * u * u + 0.052 * u**12 * min(w, 1), z) for u in q]
                + [
                    (w * u, y + k * u * u + 0.356 - 0.196 * u**4 - 0.151 * fall, z - 0.12 * fall)
                    for u in q[::-1]
                ]
            )
        p.grid("Biscuit", rows)
        for s in SIDES:
            almond(
                p, "Brow", (s * 0.006, 10.513), (s * 0.764, 11.466), 0.167, forehead, 0.044, -s * 0.014, n=16
            )
        almond(p, "Brow", (0, 11.118), (0, 11.838), 0.179, forehead, 0.067, n=18)


def brow(head, s, label):
    # A broad swept arch, slightly sharper along the lower edge of each feather.
    shape = [
        (0, 0.16),
        (0.036, 0.50),
        (0.097, 0.78),
        (0.205, 0.982),
        (0.43, 1),
        (0.72, 0.859),
        (0.90, 0.54),
        (0.979, 0.19),
        (1, -0.16),
        (0.93, -0.52),
        (0.741, -0.84),
        (0.51, -1),
        (0.27, -0.927),
        (0.124, -0.736),
        (0.046, -0.47),
    ]
    with Part(label + " • swept eyebrow", head, T((0, 0, -NECK))) as p:
        arch = spline(
            [
                (0.001, -2.513, 10.082, 10.14, 0.026, 0.039),
                (0.287, -2.516, 10.24, 10.515, 0.172, 0.134),
                (0.704, -2.493, 10.497, 10.87, 0.221, 0.234),
                (1.34, -2.387, 10.66, 11.183, 0.271, 0.291),
                (1.918, -2.173, 10.727, 11.302, 0.288, 0.277),
                (2.382, -1.945, 10.761, 11.265, 0.232, 0.201),
                (2.872, -1.663, 10.713, 11.073, 0.151, 0.086),
                (3.23, -1.478, 10.541, 10.578, 0.018, 0.017),
            ],
            5,
        )
        p.grid(
            "Brow",
            [
                [(s * x, y + u * k - d * v, lower + (upper - lower) * u) for u, v in shape]
                for x, y, lower, upper, d, k in arch
            ],
        )


def mask(head, s, label):
    # Annular facial disc. Each section runs from the dark eyelid groove
    # out over a convex field of short radiating feathers, then folds under.
    eye = T((s * EYE_X, EYE_Y, EYE_Z - NECK)) @ Z(rad(s * EYE_YAW))
    with Part(label + " • cream feather disc", head, eye) as p:
        for mat, extra, level in [("Fawn", 0.207, 0.183), ("Pearl down", 0, 0)]:
            rings = []
            for t, depth in [
                (0, -0.287),
                (0.032, -0.366),
                (0.09, -0.448),
                (0.181, -0.486),
                (0.41, -0.552),
                (0.63, -0.528),
                (0.82, -0.439),
                (0.94, -0.303),
                (1, -0.126),
                (0.96, 0.182),
                (0.82, 0.38),
                (0.5, 0.46),
                (0, 0.39),
            ]:
                row = []
                for a in np.linspace(0, 2 * pi, 97)[:-1]:
                    x = cos(a)
                    z = sin(a)
                    fan = 0.006 * cos(16 * a + 0.49 * t) * t**2
                    w = 1.168 + 0.102 * x + extra * (0.63 + 0.37 * x)
                    h = 1.184 - 0.09 * z + extra * 0.86
                    rx = 0.55 * (1 - t) + t * w
                    rz = 0.55 * (1 - t) + t * h
                    retreat = (0.261 * x + 0.265 * x * x - 0.029 * abs(z)) * (t**1.8)
                    retreat += (max(0, z) * min(t * 1.96, 1)) ** 1.9 * (0.976 - 0.684 * x)
                    y = depth + level + retreat + fan + 0.017 * t
                    row.append((s * (rx + fan) * x, y, (rz + fan) * z))
                rings.append(row)
            p.grid(mat, rings, loop=True)
        p.turn(
            "Earthen rim",
            (0, 0, 0),
            [
                (0.50, 0.271),
                (0.599, 0.273),
                (0.625, 0.337),
                (0.613, 0.397),
                (0.581, 0.436),
                (0.556, 0.454),
                (0.502, 0.408),
            ],
            52,
            X(pi / 2),
            loop=True,
        )


def beak(head):
    with Part("Hooked horn bill", head, T((0, 0, -NECK))) as p:
        p.ball("Throat", (0, -2.147, 9.798), (0.395, 0.399, 0.545), 32, 22)
        p.loft(
            "Mandible",
            [
                (8.865, 0.02, 0.04, 0, -2.55),
                (9.094, 0.162, 0.22, 0, -2.396),
                (9.33, 0.216, 0.26, 0, -2.32),
                (9.48, 0.14, 0.153, 0, -2.315),
            ],
            22,
            samples=3,
        )
        p.loft(
            "Horn",
            [
                (8.878, 0.026, 0.033, 0, -2.578),
                (8.97, 0.088, 0.091, 0, -2.647),
                (9.244, 0.202, 0.231, 0, -2.604),
                (9.482, 0.258, 0.308, 0, -2.528),
                (9.696, 0.179, 0.195, 0, -2.465),
                (9.816, 0.05, 0.088, 0, -2.338),
            ],
            32,
            samples=4,
        )
        for s in SIDES:
            p.ball(
                "Mandible",
                (s * 0.152, -2.649, 9.631),
                (0.026, 0.014, 0.052),
                14,
                9,
                Z(s * 0.68) @ Y(-s * 0.51),
            )


def blink(t):
    # The lids meet briefly. Opening takes a little longer than closing.
    return max(
        float(keys(t, [(at - 0.15, 0), (at - 0.023, 1), (at + 0.033, 1), (at + 0.203, 0)]))
        for at in (1.5, 4.5, 8.0, 11.0, 13.92)
    )


def optics(head, s, name):
    at = V((s * EYE_X, EYE_Y, EYE_Z - NECK))
    orbit = pivot(name + " eye", head, at, (0, 0, rad(s * EYE_YAW)))

    def radius(r):
        return sqrt(EYE_R**2 - r * r)

    with Part(name + " • amber iris", orbit) as p:
        profile = (
            [(0.223, 0.390)]
            + [(r, radius(r)) for r in np.linspace(0.232, 0.522, 13)]
            + [(0.528, 0.412), (0.519, 0.38)]
        )
        p.turn("Gold leaf", (0, 0, 0), profile, 96, X(pi / 2), loop=True)

    def honey(x, y, z):
        r = sqrt(x * x + z * z)
        a = np.arctan2(x, z)
        ray = 0.051 * sin(27 * a) + 0.043 * sin(39 * a + 0.8) + 0.032 * sin(17 * a + 0.2)
        return np.interp(
            r, [0.258, 0.31, 0.377, 0.455, 0.497, 0.524], [0.46, 0.78, 0.955, 0.98, 0.747, 0.26]
        ) * (1 - 0.55 * z + ray)

    glaze(p.obj, honey)
    with Part(name + " • limbus and polished pupil", orbit) as p:
        p.ball("Waterline", (0, 0, 0), (0.673, 0.682, 0.673), 44, 24)
        p.ball("Jet", (0, -0.613, 0), (0.276, 0.082, 0.276), 48, 22)
        for x, z, r in [(-0.116, 0.145, 0.048), (-0.204, 0.097, 0.014)]:
            p.ball(
                "Catchlight",
                (x, -radius(sqrt(x * x + z * z)) - 0.01, z),
                (r, 0.012, r * 0.85),
                16,
                10,
                Z(-0.218) @ X(-0.16),
            )
    for upper in (True, False):
        sign = 1 if upper else -1
        ob = pivot(name + (" • upper lid" if upper else " • lower lid"), orbit)

        def action(t, upper=upper):
            return (rad((74 if upper else -51) * blink(t)), 0, 0)

        animate(ob, action, step=1)
        r = EYE_R + (0.042 if upper else 0.027)
        start = rad(63 * sign)

        def edge(a, b, d):
            return d * sin(a), -d * cos(a) * cos(b), d * cos(a) * sin(b)

        with Part(name + (" • upper eyelid" if upper else " • lower eyelid"), ob) as p:
            rings = [
                (0, r - 0.018),
                (0.026, r),
                (0.18, r),
                (0.32, r),
                (0.48, r),
                (0.675, r),
                (0.86, r),
                (1.056, r),
                (1.23, r),
                (1.42, r),
                (1.60, r),
                (1.64, r - 0.055),
                (1.2, r - 0.125),
                (0.70, r - 0.125),
                (0.25, r - 0.125),
                (0, r - 0.094),
            ]
            p.grid(
                "Lid",
                [[edge(a, b * sign + start, d) for b, d in rings] for a in np.linspace(-1.10, 1.10, 30)],
            )
            p.tube(
                "Earthen rim",
                [(*edge(a, start, r - 0.007), 0.023) for a in np.linspace(-1.11, 1.11, 30)],
                n=8,
            )
        p.obj["skip_occlusion"] = True


def watch(parent):
    layer("06   •   Crown and facial plumage")
    head = pivot("Lookout", parent, (-0.21, -0.807, NECK))

    def gaze(t):
        pitch, roll, yaw = keys(
            t,
            [
                (time, angles)
                for time, *angles in [
                    (0, -1.5, 0, 2),
                    (1.48, -1.5, 0, 2),
                    (2.18, -3.4, -8, -7),
                    (2.86, -3.4, -8, -7),
                    (3.59, -2.1, -2.4, -4.5),
                    (4.3, -2.1, -2.4, -4.5),
                    (5.07, 1.7, 1.6, -49),
                    (5.48, -1.2, 1, -46),
                    (6.26, -1.2, 1, -46),
                    (6.78, -3.8, 1.8, -51.5),
                    (7.68, -3.8, 1.8, -51.5),
                    (8.36, 3.1, 1, -1.5),
                    (8.92, -4.8, 0, 4),
                    (9.6, -1.1, 0, 4),
                    (10.85, -1.1, 0, 4),
                    (11.65, 11.4, 5.5, 40),
                    (12.29, 11.4, 5.5, 40),
                    (12.81, 9, -0.5, 36),
                    (13.72, 9, -0.5, 36),
                    (14.46, -3.5, 0, 1),
                    (14.95, -1.5, 0, 2),
                    (16, -1.5, 0, 2),
                ]
            ],
        )
        return rad(pitch), rad(roll), rad(yaw - TURN)

    head["separate_bake"] = True
    animate(head, gaze, step=1)
    hood(head)
    beak(head)
    for s, label in [(-1, "Right"), (1, "Left")]:
        layer("06   •   Crown and facial plumage")
        mask(head, s, label)
        brow(head, s, label)
        layer("07   •   Amber eyes and eyelids")
        optics(head, s, label)


def slab(p, material, z, dimensions, radius):
    """Round a regularly sampled box. Keep enough vertices in the stone faces
    for soft ambient shadows behind the relief, especially between the scrolls."""
    half = np.array(dimensions) * 0.5
    core = half - radius
    series = []
    for length in core:
        roll = np.linspace(0, radius, 4)[1:]
        mid = np.linspace(-length, length, int(np.ceil(2 * length / 0.213)) + 1)
        series.append(np.r_[-length - roll[::-1], mid, length + roll])
    points = []
    index = {}
    faces = []
    for axis in range(3):
        a = (axis + 1) % 3
        b = (axis + 2) % 3
        for sign in SIDES:
            surface = np.empty((len(series[a]), len(series[b])), dtype=int)
            for i, u in enumerate(series[a]):
                for j, v in enumerate(series[b]):
                    pt = np.zeros(3)
                    pt[axis] = sign * half[axis]
                    pt[a], pt[b] = u, v
                    key = tuple(pt.round(6))
                    if key not in index:
                        inner = np.clip(pt, -core, core)
                        index[key] = len(points)
                        points.append(inner + radius * unit(pt - inner) + [0, 0, z])
                    surface[i, j] = index[key]
            for i in range(len(series[a]) - 1):
                for j in range(len(series[b]) - 1):
                    faces.append((surface[i, j], surface[i + 1, j], surface[i + 1, j + 1], surface[i, j + 1]))
    p.add(material, points, faces)


def glaze(obj, fn):
    """Per-vertex translucent wash. One pigment value feeds the Blender
    material and the mobile lighting ramp in both delivery formats."""
    mesh = obj.data
    strength = np.array([fn(*v.co) for v in mesh.vertices], dtype=np.float32)
    data = np.column_stack((strength, strength, strength, np.ones_like(strength)))
    mesh.color_attributes.new("Glaze", "FLOAT_COLOR", "POINT").data.foreach_set("color", data.ravel())
    for mat in mesh.materials:
        nt = mat.node_tree
        if nt.nodes.get("Underglaze"):
            continue
        attr = nt.nodes.new("ShaderNodeVertexColor")
        attr.name = "Underglaze"
        attr.layer_name = "Glaze"
        attr.location = (-462, 513)
        color = nt.nodes["Principled BSDF"].inputs["Base Color"]
        mult = nt.nodes.new("ShaderNodeMixRGB")
        mult.blend_type = "MULTIPLY"
        mult.location = (-212, 383)
        if color.links:
            nt.links.new(color.links[0].from_socket, mult.inputs[1])
        else:
            mult.inputs[1].default_value = color.default_value
        nt.links.new(attr.outputs["Alpha"], mult.inputs[0])
        nt.links.new(attr.outputs["Color"], mult.inputs[2])
        nt.links.new(mult.outputs[0], color)
