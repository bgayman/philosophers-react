"""The Black Swan. The pond, four birds, and an observer in mid-count."""

import math
import random
from math import cos, exp, pi, sin, sqrt
from math import radians as rad

import numpy as np

import bench
import botany as plants
import clay as c
import figures
from clay import (
    Part,
    S,
    T,
    V,
    X,
    Y,
    Z,
    animate,
    between,
    circle,
    dye,
    layer,
    lin,
    mix,
    paint,
    pivot,
    spline,
    unit,
)

COVER = 0
VIEWS = {"cover": (0, 29.75, 13.43, (0, 0, 3.18)), "wide": (0, 29.75, 13.43, (0, 0, 3.18), 1.18)}


def build(args):
    bench.round_case()
    if args.no_set:
        return
    stage()


WATER = 1.345


def plumage():
    for name, code, kind, grain in [
        ("Midnight", "1A1C2B", "silk", 28),
        ("Quill", "343649", "silk", 32),
        ("Slate blue", "3E4259", "silk", 33),
        ("Charcoal", "272838", "silk", 32),
        ("Aubergine", "3B3348", "silk", 34),
        ("Raven", "181925", "silk", 33),
        ("Porcelain", "FFF3D9", "silk", 33),
        ("Snow", "FFFAED", "silk", 34),
        ("Almond", "EBD6B8", "silk", 28),
        ("Ecru", "F7E6C9", "silk", 26),
        ("Vanilla", "FFF0D3", "silk", 29),
        ("Coal", "171521", "satin", 0),
        ("Carmine", "D83222", "satin", 0),
        ("Vermilion", "ED3922", "satin", 0),
        ("Iris", "FF6314", "glass", 0),
        ("Mandarin", "F3891D", "satin", 0),
        ("Amber", "E9740D", "satin", 0),
        ("Copper", "C96319", "satin", 0),
        ("Glint", "FFFFEE", "satin", 0),
        ("Seafoam", "98DCD9", "glass", 0),
        ("Eddy", "60A7AA", "glass", 0),
        ("Water", "14686F", "water", 0),
        ("Lake", "247273", "water", 0),
    ]:
        dye(name, code, kind, grain)


def plumule(p, mat, start, end, half_width, depth, lift=0, curve=0, fine=False):
    # A curved teardrop with a slightly turned-up end. The contour remains
    # soft even in profile and the secondaries curl higher than the coverts.
    v = V(end) - V(start)
    points = []
    for t, r in (
        (0, 0.11),
        (0.068, 0.62),
        (0.22, 1),
        (0.53, 1),
        (0.77, 0.804),
        (0.924, 0.525),
        (0.987, 0.237),
        (1, 0.062),
    ):
        pt = V(start) + v * t
        pt.y += curve * 4 * t * (1 - t)
        pt.z += lift * t * (1.75 * t - 0.75)
        points.append((*pt, r * depth, r * half_width))
    p.tube(mat, points, n=10 if fine else 8, side=(0, 1, 0))


def wing(parent, i, black, pose, phase):
    pivot_at = (0.47, 0.32 * i, 0.39)
    wing = pivot("Port wing" if i < 0 else "Starboard wing", parent, pivot_at)
    pt = (
        ["Quill", "Charcoal", "Slate blue", "Aubergine", "Quill"]
        if black
        else ["Porcelain", "Vanilla", "Snow", "Ecru", "Snow"]
    )
    down = "Charcoal" if black else "Ecru"
    with Part("Flight feathers", wing, T(-V(pivot_at)) @ S((1, i, 1)), sharp=67) as p:
        p.tube(
            down,
            [
                (-1.29, 0.3, 0.62, 0.018, 0.032),
                (-0.95, 0.4, 0.67, 0.155, 0.24),
                (-0.35, 0.442, 0.62, 0.243, 0.41),
                (0.20, 0.414, 0.516, 0.206, 0.33),
                (0.56, 0.38, 0.49, 0.12, 0.2),
                (0.71, 0.313, 0.47, 0.015, 0.018),
            ],
            n=14,
            side=(0, 1, 0),
            steps=3,
        )
        for j, (a, b, w, tip) in enumerate(
            [
                ((0.24, 0.32, 0.68), (-0.84, 0.23, 1.02), 0.187, 0.34),
                ((-0.08, 0.35, 0.62), (-1.14, 0.32, 1.02), 0.189, 0.28),
                ((-0.24, 0.37, 0.57), (-1.47, 0.31, 0.94), 0.198, 0.23),
                ((-0.36, 0.39, 0.49), (-1.65, 0.27, 0.75), 0.19, 0.21),
                ((-0.41, 0.36, 0.38), (-1.7, 0.18, 0.55), 0.176, 0.18),
                ((-0.31, 0.32, 0.27), (-1.53, 0.22, 0.39), 0.161, 0.095),
            ]
        ):
            plumule(p, pt[(j + 2) % 5], a, b, w, 0.127, tip if black else tip * 0.59, 0.104, black)
        for j, (a, b, w, tip) in enumerate(
            [
                ((0.48, 0.405, 0.52), (-0.48, 0.475, 1.03), 0.142, 0.112),
                ((0.29, 0.47, 0.55), (-0.91, 0.5, 0.962), 0.158, 0.112),
                ((0.031, 0.49, 0.57), (-1.15, 0.567, 0.852), 0.154, 0.068),
                ((-0.105, 0.52, 0.49), (-1.20, 0.558, 0.641), 0.154, 0.082),
                ((-0.132, 0.524, 0.38), (-1.06, 0.55, 0.401), 0.153, 0.047),
                ((0.06, 0.49, 0.32), (-0.79, 0.52, 0.216), 0.123, 0.033),
            ]
        ):
            plumule(p, pt[(j + 3) % 5], a, b, w, 0.113, tip, 0.085, black)
        for j, (a, b, w) in enumerate(
            [
                ((0.62, 0.43, 0.47), (-0.21, 0.55, 0.902), 0.126),
                ((0.42, 0.544, 0.48), (-0.403, 0.64, 0.797), 0.143),
                ((0.29, 0.586, 0.447), (-0.496, 0.685, 0.59), 0.145),
                ((0.26, 0.57, 0.367), (-0.442, 0.655, 0.365), 0.137),
                ((0.602, 0.436, 0.532), (0.206, 0.612, 0.635), 0.139),
                ((0.582, 0.485, 0.448), (0.136, 0.624, 0.446), 0.134),
                ((0.489, 0.496, 0.387), (0.115, 0.594, 0.293), 0.092),
            ]
        ):
            plumule(p, pt[j % 5], a, b, w, 0.099, 0.013, 0.047, black)

    def fold(t):
        a = 2 * pi * t / 24
        spread = (0.054 + 0.10 * (0.5 + 0.5 * cos(2 * a + phase))) if black else 0.034
        if pose == "fanning":
            spread += 0.32 * (0.5 + 0.5 * cos(3 * a)) ** 4
        return (i * spread, 0.012 * sin(a * 4 + phase), -i * 0.32 * spread)

    animate(wing, fold, step=6)


def head(p, at, a, black, flip=False):
    # The culmen widens where the bill meets the face and narrows to a hooked nail.
    with p.local(T(at) @ Z(pi if flip else 0) @ Y(rad(a))):
        color = "Midnight" if black else "Porcelain"
        p.ball(color, (0, 0, 0), (0.31, 0.226, 0.224), 24, 15)
        if not black:
            p.tube(
                "Coal",
                [
                    (0.095, 0, -0.014, 0.133, 0.111),
                    (0.191, 0, 0.014, 0.153, 0.135),
                    (0.272, 0, 0.035, 0.14, 0.145),
                    (0.322, 0, 0.027, 0.117, 0.095),
                    (0.345, 0, 0.006, 0.122, 0.072),
                ],
                n=15,
                steps=3,
                side=(0, 1, 0),
            )
            p.ball("Coal", (0.242, 0, 0.116), (0.1, 0.117, 0.092), 14, 9)
        a = 0.23 if black else 0.296
        p.tube(
            "Carmine" if black else "Amber",
            [
                (a - 0.055, 0, -0.026, 0.134, 0.117),
                (a + 0.02, 0, -0.027, 0.143, 0.113),
                (0.402, 0, -0.042, 0.121, 0.087),
                (0.54, 0, -0.055, 0.11, 0.072),
                (0.68, 0, -0.075, 0.092, 0.057),
                (0.721, 0, -0.077, 0.060, 0.036),
                (0.742, 0, -0.075, 0.012, 0.016),
            ],
            n=16,
            steps=2,
            side=(0, 1, 0),
        )
        if black:
            p.tube(
                "Pearl",
                [
                    (0.516, 0, -0.053, 0.117, 0.076),
                    (0.526, 0, -0.053, 0.12, 0.08),
                    (0.597, 0, -0.065, 0.112, 0.075),
                    (0.604, 0, -0.066, 0.107, 0.067),
                ],
                n=18,
                side=(0, 1, 0),
            )
        for sign in (-1, 1):
            p.ball(
                "Coal" if not black else "Lip", (0.404, sign * 0.097, 0.005), (0.043, 0.013, 0.012), 9, 6, Y(0.11)
            )
            p.ball("Coal", (0.079, sign * 0.208, 0.038), (0.061, 0.026, 0.063), 16, 9)
            if black:
                p.ball("Iris", (0.08, sign * 0.227, 0.038), (0.046, 0.015, 0.048), 16, 9)
            p.ball("Ink", (0.082, sign * 0.235, 0.04), (0.032, 0.018, 0.034), 13, 9)
            p.ball("Glint", (0.097, sign * 0.251, 0.055), 0.0105, 8, 5)


def silken_profile(p, pigment, rows, black, pose):
    """Sweep a single surface from the fantail over the breast to the nape.
    Store the upper and lower silhouettes independently at the turn: an ordinary
    pipe would pinch or fold back on itself at the base of the neck.
    """
    sections = [
        (-1.612, 0.552, -1.612, 0.505, 0.017),
        (-1.34, 0.606, -1.27, 0.205, 0.291),
        (-1.039, 0.701, -0.948, -0.067, 0.462),
        (-0.57, 0.814, -0.527, -0.181, 0.565),
        (-0.025, 0.813, 0.014, -0.202, 0.592),
        (0.309, 0.788, 0.454, -0.171, 0.564),
        (0.459, 0.786, 0.884, -0.068, 0.493),
        (0.608, 0.809, 1.22, 0.143, 0.426),
        (0.715, 0.876, 1.348, 0.472, 0.366),
    ]
    if pose == "drinking":
        sections[-2:] = [(0.681, 0.845, 1.206, 0.094, 0.434), (0.831, 0.939, 1.334, 0.328, 0.391)]
    n = 26 if black else 20
    ring = circle(n)
    # Smooth each longitudinal line as it changes from vertical to horizontal.
    controls = []
    for x1, z1, x2, z2, ry in sections:
        center = V(((x1 + x2) / 2, 0, (z1 + z2) / 2))
        up = V(((x1 - x2) / 2, 0, (z1 - z2) / 2))
        controls.append(np.array(center) + ring[:, 0:1] * np.array((0, ry, 0)) + ring[:, 1:2] * np.array(up))
    neck = np.asarray(rows)
    for j in range(1, len(rows)):
        d = unit(neck[min(j + 1, len(rows) - 1), :3] - neck[j - 1, :3])
        side = unit(np.array([0.0, 1.0, 0.0]) - d * d[1])
        up = np.cross(d, side)
        controls.append(neck[j, :3] + neck[j, 3] * (ring[:, 0:1] * side + ring[:, 1:2] * up))
    grid = spline(np.array(controls).reshape(len(controls), -1), 5).reshape(-1, n, 3)
    p.grid(pigment, grid)


def swan(index, x, y, s, yaw, pose):
    black = pose == "night"
    bg = "Midnight" if black else "Porcelain"
    shadow = "Raven" if black else "Ecru"
    phase = index * 1.48
    layer(f"{20 + index}   •   " + ("The black swan" if black else f"White swan   /   {pose}"))
    drift = pivot("Gliding   /   " + pose, c.root, (x, y, WATER), Z(rad(yaw)), s)

    def move(t):
        u = t * pi / 12
        dx = 0.408 * sin(u) + 0.089 * sin(2 * u) if black else 0.094 * sin(2 * u + phase)
        dy = 0.164 * sin(2 * u - 0.3) if black else 0.105 * cos(u + phase)
        return (x + dx, y + dy, WATER)

    animate(drift, move, "location", 6)
    animate(
        drift,
        lambda t: (
            0,
            0,
            rad(yaw) + (rad(11) if black else rad(9)) * sin(t * pi / 12 * (2 if black else 3) + phase),
        ),
        step=6,
    )
    body = pivot("Buoyancy", drift)
    animate(body, lambda t: (0, 0, 0.023 * cos(pi * t * (5 + index % 3) / 12 + phase)), "location", 4)
    with Part("Tail", body, sharp=68) as p:
        for j in [-1, 0, 1]:
            plumule(
                p,
                shadow,
                (-0.71, j * 0.113, 0.32),
                (-1.74 + 0.117 * abs(j), 0.197 * j, 0.46),
                0.149,
                0.175,
                0.112,
                0.012,
            )

    for i in (-1, 1):
        wing(body, i, black, pose, phase)
    # Chosen centre lines keep the neck a continuous surface right to the poll.
    necks = {
        "night": (
            [
                (1.015, 0, 0.63, 0.363),
                (1.044, 0, 1.021, 0.28),
                (0.864, 0, 1.446, 0.208),
                (0.621, 0, 1.92, 0.183),
                (0.655, 0, 2.26, 0.181),
                (0.875, 0, 2.49, 0.192),
                (1.105, 0, 2.513, 0.217),
                (1.264, 0, 2.44, 0.166),
            ],
            (1.153, 0, 2.493),
            22,
        ),
        "fanning": (
            [
                (1.006, 0, 0.67, 0.385),
                (1.079, 0, 1.01, 0.245),
                (0.91, 0, 1.52, 0.201),
                (0.643, 0, 2.147, 0.186),
                (0.686, 0, 2.502, 0.185),
                (0.824, 0, 2.719, 0.217),
                (1.063, 0, 2.758, 0.213),
                (1.192, 0, 2.712, 0.162),
            ],
            (1.047, 0, 2.752),
            18,
        ),
        "preening": (
            [
                (1.083, 0, 0.732, 0.341),
                (1.093, 0, 1.215, 0.238),
                (0.944, 0.018, 1.664, 0.221),
                (0.752, 0.04, 2.112, 0.204),
                (0.857, 0.026, 2.373, 0.201),
                (1.144, 0, 2.462, 0.199),
                (1.426, -0.031, 2.346, 0.197),
                (1.52, -0.069, 2.081, 0.186),
                (1.405, -0.11, 1.861, 0.136),
            ],
            (1.457, -0.105, 1.986),
            54,
        ),
        "drinking": (
            [
                (1.071, 0, 0.59, 0.334),
                (1.264, 0, 0.903, 0.237),
                (1.524, 0, 1.133, 0.205),
                (1.867, 0, 1.201, 0.189),
                (2.056, 0, 1.067, 0.182),
                (2.152, 0, 0.824, 0.218),
                (2.152, 0, 0.704, 0.163),
            ],
            (2.141, 0, 0.778),
            79,
        ),
    }
    rows, eye, tilt = necks[pose]
    with Part("Breast and neck", body, sharp=68) as p:
        silken_profile(p, bg, rows, black, pose)
    at = eye
    crown = pivot("Glance   /   " + pose, body, at)
    with Part("Head, eye and bill", crown, T(-V(at)), sharp=62) as p:
        head(p, eye, tilt, black, pose == "preening")

    def nod(t):
        u = t * pi / 12
        if pose == "drinking":
            return (0, 0.078 * cos(3 * u) - 0.040, 0.029 * sin(3 * u))
        if pose == "preening":
            return (0.034 * sin(3 * u), 0.084 * cos(4 * u) - 0.068, 0.091 * cos(3 * u) - 0.14)
        if black:
            return (0.023 * sin(3 * u), 0.052 * cos(2 * u) + 0.024 * cos(4 * u), 0.018 + 0.098 * sin(2 * u - 1))
        return (0.038 * sin(2 * u + phase), 0.069 * cos(3 * u + phase), 0.123 * sin(3 * u + phase))

    def breathe(t):
        lean, pitch, turn = nod(t)
        f = 0.74 if pose == "drinking" else 0.54
        return (
            0.026 * sin(t * pi / 3 + phase) + lean * 0.58,
            0.012 * cos(t * pi / 2 + phase) + f * pitch,
            0.47 * turn,
        )

    animate(body, breathe, step=4)

    def look(t):
        lean, pitch, turn = nod(t)
        return (lean, pitch * 1.23, turn * 1.41)

    animate(crown, look, step=4)
    wake(drift, black, pose)


def wake(parent, black, pose):
    with Part("Broken rings on the surface", parent) as p:
        for j in range(3 if black else 2):
            r = 1.445 + j * 0.264
            for k, (a, b) in enumerate(((0.03, 1.68), (1.86, 3.89), (4.18, 5.92))):
                if not black and (j + k) % 4 == 2:
                    continue
                s = np.linspace(a - 0.36 * j, b - 0.36 * j, 21)
                path = []
                for m, t in enumerate(s):
                    w = (0.022 if not j else 0.013) * (0.072 + sin(pi * m / (len(s) - 1)) ** 0.68)
                    path.append((-0.077 + r * cos(t), (0.653 + j * 0.24) * sin(t), 0.016, w, w * 0.60))
                p.tube("Seafoam" if (k + j) % 3 else "Eddy", path, n=5, side=(0, 0, 1))
    if pose == "drinking":
        # The tip meets the water just before the low point of each eight-second dip.
        # Reset a ring only while it's completely below the enamel surface.
        for i in range(2):
            ring = pivot("Ripple   /   " + str(i + 1), parent)
            with Part("Silver ring", ring) as p:
                p.torus("Seafoam", (0, 0, 0), 0.52, 0.017, 36, 6)

            def lifetime(t):
                return (t + 1.02 - i * 0.64) % 8

            def radius(t):
                age = lifetime(t)
                r = (0.083 + 0.441 * math.log1p(min(4, age) * 1.4)) / 0.52
                return (r, r, 1)

            def depth(t):
                age = lifetime(t)
                show = between(age, 0.03, 0.38) * (1 - between(age, 1.34, 3.622))
                return (2.211, -0.02, -0.047 + 0.069 * show)

            animate(ring, radius, "scale", step=2)
            animate(ring, depth, "location", step=2)


def stage():
    plumage()
    layer("02   •   The water")
    water()
    bank()
    willow()
    pier()
    figures.scholar((3.966, -1.042, 1.941))
    flock = [
        (-0.747, -2.793, 1.024, -5, "night"),
        (-3.789, -0.1, 0.598, 5, "drinking"),
        (-2.436, 2.338, 0.608, -8, "fanning"),
        (0.487, 3.116, 0.601, -159, "preening"),
    ]
    for i, sw in enumerate(flock):
        swan(i, *sw)


def water():
    def point(x, y):
        z = (
            0.0068 * sin(y * 13 + 1.84 * cos(1.81 * x - 0.5 * y))
            + 0.0041 * cos(9.53 * x - 7.29 * y)
            + 0.0031 * sin(x * 3.13 + 17.7 * y)
            + 0.002 * sin(x * 8.9 + y * 29)
        )
        return x, y, WATER + z

    n = 132
    with Part("Water   /   enamel ripples", sharp=64) as lake:
        r = circle(n)
        lake.grid(
            "Water",
            [[(cos(a) * 5.87, sin(a) * 5.87, 1.152) for a in np.arange(n) * pi * 2 / n]]
            + [[point(d * x, d * y) for x, y in r] for d in np.linspace(5.87, 0.025, 66)],
        )
    # A deep pool of teal, with light in the shallows. The palette travels with the mesh.
    ob = lake.obj
    data = ob.data
    color = data.color_attributes.new("Pool", "FLOAT_COLOR", "POINT")
    for v, px in zip(data.vertices, color.data):
        x, y, z = v.co
        d = np.hypot(x, y)
        t = (
            0.54
            + 0.065 * y
            - 0.354 * sin(0.61 * x - 0.303 * y + 1.295)
            - 0.056 * sin(2.8 * y + sin(3.8 * x))
            + 0.044 * sin(5 * x + 7 * y)
            + 0.118 * (d / 6) ** 5
        )
        t = max(0, min(1, t))
        rgb = mix(lin("249A9D"), lin("10404A"), t)
        px.color = (*rgb, 1)
    sh = paint("Water")
    tree = sh.node_tree
    attr = tree.nodes.new("ShaderNodeVertexColor")
    attr.layer_name = "Pool"
    attr.location = (-520, 310)
    shader = tree.nodes["Principled BSDF"]
    tree.links.new(attr.outputs[0], shader.inputs["Base Color"])
    shader.inputs["Roughness"].default_value = 0.12
    shader.inputs["Metallic"].default_value = 0.28
    shader.inputs["Coat Weight"].default_value = 0.52
    coord = tree.nodes.new("ShaderNodeTexCoord")
    coord.location = (-1000, -430)
    vec = tree.nodes.new("ShaderNodeVectorMath")
    vec.operation = "MULTIPLY"
    vec.location = (-785, -430)
    vec.inputs[1].default_value = (0.67, 1.93, 1)
    noise = tree.nodes.new("ShaderNodeTexNoise")
    noise.location = (-565, -430)
    noise.inputs["Scale"].default_value = 4.4
    bump = tree.nodes.new("ShaderNodeBump")
    bump.location = (-325, -245)
    bump.inputs["Strength"].default_value = 0.22
    bump.inputs["Distance"].default_value = 0.035
    for a, b in (
        (coord.outputs["Object"], vec.inputs[0]),
        (vec.outputs[0], noise.inputs["Vector"]),
        (noise.outputs[0], bump.inputs["Height"]),
        (bump.outputs[0], shader.inputs["Normal"]),
    ):
        tree.links.new(a, b)


def bank():
    random.seed(128)
    for a in [("Lotus", "FFAE99"), ("Coral", "EC7766"), ("Milk", "FFE0C8"), ("Pad", "82933B"), ("Jade", "8F9F49")]:
        dye(*a, "satin")
    layer("04   •   Far bank")
    with Part("A sloping crescent of lawn") as p:
        # A continuous bank under the tree, with a deep inlet on the left.
        rows = []
        for a in np.linspace(-0.26, 3.17, 89):
            w = (
                2.02 * exp(-0.5 * ((a - 0.89) / 0.61) ** 2)
                + 0.975 * exp(-0.5 * ((a - 2.1) / 0.42) ** 2)
                + 0.242
                + 0.096 * sin(a * 13)
            )
            d = 5.798 - w
            h = w * 0.295
            rows.append(
                [
                    (r * cos(a), r * sin(a), WATER + z)
                    for r, z in [
                        (5.838, -0.175),
                        (5.822, 0.167),
                        (5.735, 0.175 + h * 0.3),
                        (d + 0.655 * w, h * 0.91),
                        (d + 0.389 * w, h),
                        (d + 0.19 * w, h * 0.791),
                        (d + 0.071 * w, h * 0.454),
                        (d, 0.02),
                        (d - 0.03, -0.134),
                    ]
                ]
            )
        p.grid("Hedge", rows)
        for j in range(47):
            a = j * 0.073 - 0.21
            w = (
                2.02 * exp(-0.5 * ((a - 0.89) / 0.61) ** 2)
                + 0.975 * exp(-0.5 * ((a - 2.1) / 0.42) ** 2)
                + 0.242
                + 0.096 * sin(a * 13)
            )
            d = 5.836 - w
            r = random.uniform(0.151, 0.337)
            plants.pebble(p, (d * cos(a), d * sin(a), WATER + 0.039), r)
            if j % 3 == 2:
                plants.sprig(p, ((d + 0.225) * cos(a), (d + 0.225) * sin(a), WATER + 0.22), 0.586, 5)
    with Part("Moss and river stones") as p:
        for a in (2.95, 3.12, 3.41, 3.81, 3.99, 4.141, 4.247, 5.24, 5.388, 5.593, 5.94, 6.157, 6.267):
            for j in range(3):
                t = a + j * 0.049
                r = random.uniform(5.438, 5.703)
                plants.pebble(
                    p,
                    (r * cos(t), r * sin(t), WATER + 0.07),
                    random.uniform(0.143, 0.367),
                    random.choice(("Sandstone", "Pebble", "Granite", "Hedge", "Moss")),
                )
            plants.sprig(p, (5.513 * cos(a), 5.513 * sin(a), WATER + 0.136), random.uniform(0.33, 0.55), 6)
    with Part("Buttercups and roses") as p:
        for a, h in [
            (2.25, 0.75),
            (2.86, 0.53),
            (1.7, 0.56),
            (1.37, 0.71),
            (0.944, 0.7),
            (0.415, 0.48),
            (0.133, 0.63),
            (-0.095, 0.5),
        ]:
            d = 5.097
            plants.round_bush(p, (d * cos(a), d * sin(a), WATER + h * 0.87), h, count=6)
        plants.rose_bush(p, -1.286, 4.579, WATER + 0.37, 0.886)
        plants.rose_bush(p, -4.404, 2.82, WATER + 0.123, 0.709, 5, ("Rose", "Lotus"))
        plants.rose_bush(p, 5.079, 0.91, WATER + 0.373, 0.68, 4)
        plants.rose_bush(p, 3.826, -3.942, WATER + 0.075, 0.493, 4)
    layer("05   •   The shallows")
    with Part("Reed beds") as p:
        for x, y, h in [
            (-5.32, -0.51, 1.74),
            (-4.854, -2.284, 1.05),
            (-3.605, 3.722, 1.816),
            (4.331, -3.31, 1.446),
            (4.875, 1.336, 1.46),
            (-3.29, -4.291, 0.765),
        ]:
            plants.cattail(p, x, y, WATER - 0.06, h)
    with Part("Lotus pads and flowers", sharp=47) as p:
        for x, y, r, a in [
            (-4.552, -2.111, 0.443, 1.2),
            (-4.15, -2.756, 0.37, 2.33),
            (-3.43, -3.34, 0.51, 0.3),
            (-2.781, -3.921, 0.451, 2.29),
            (2.16, -4.05, 0.51, 0.57),
            (1.60, -4.39, 0.33, 5.66),
            (3.14, -3.502, 0.46, 3.4),
            (2.488, 1.107, 0.407, 2.4),
            (1.877, 1.30, 0.348, -0.6),
            (1.908, 0.885, 0.204, 0.23),
        ]:
            plants.lily(p, x, y, WATER + 0.062, r, a)
        plants.waterflower(p, -3.581, -3.377, WATER + 0.053, 0.553)
        plants.waterflower(p, 2.022, -4.16, WATER + 0.062, 0.389)
        plants.waterflower(p, 2.401, 1.151, WATER + 0.053, 0.327)


def willow():
    random.seed(91)
    layer("07   •   Under the willow")
    for a in [
        ("Willow gold", "C6B43E"),
        ("Willow", "ADB034"),
        ("Young leaves", "D4C74C"),
        ("In shade", "838C2D"),
        ("New wood", "A75F32"),
    ]:
        dye(*a, "clay" if a[0] != "New wood" else "wood", 26 if a[0] != "New wood" else 2)
    # A leaning, bifurcated trunk. Each woody arm ends inside its own spray.
    with Part("Twisted trunk and roots", sharp=64) as p:
        p.tube(
            "Bark",
            [
                (3.442, 3.19, 1.539, 0.797),
                (3.456, 3.237, 2.202, 0.602),
                (3.032, 3.101, 2.775, 0.478),
                (3.147, 3.04, 3.396, 0.432),
                (3.729, 3.089, 4.221, 0.392),
                (3.782, 3.137, 4.833, 0.334),
                (3.379, 3.261, 5.604, 0.212),
                (3.157, 3.183, 6.735, 0.082),
            ],
            n=24,
            steps=4,
            side=(0, 1, 0),
        )
        for k in range(6):
            a = 2.41 * k
            p.tube(
                random.choice(("Bark", "Bough")),
                [
                    (3.214 + 0.254 * cos(a), 3.16 + 0.215 * sin(a), 2.772, 0.135),
                    (3.367 + 0.367 * cos(a), 3.14 + 0.34 * sin(a), 2.415, 0.174),
                    (3.388 + 0.675 * cos(a + 0.18), 3.17 + 0.782 * sin(a + 0.18), 2.021, 0.147),
                    (3.375 + 1.152 * cos(a + 0.28), 3.12 + 1.079 * sin(a + 0.28), 1.746, 0.038),
                ],
                n=9,
                steps=3,
            )
        p.tube(
            "Bough",
            [
                (3.49, 3.107, 4.148, 0.153),
                (3.626, 2.984, 4.628, 0.311),
                (3.177, 2.91, 5.293, 0.266),
                (2.312, 2.989, 5.69, 0.231),
                (1.716, 3.171, 6.004, 0.179),
                (0.84, 3.157, 6.007, 0.123),
                (0.362, 3.171, 5.907, 0.072),
                (-0.476, 3.207, 5.416, 0.026),
            ],
            n=14,
            steps=4,
            side=(0, 1, 0),
        )
        p.tube(
            "Bough",
            [
                (3.545, 3.236, 4.43, 0.277),
                (4.106, 3.286, 4.912, 0.234),
                (4.622, 3.281, 5.135, 0.203),
                (4.797, 3.338, 5.757, 0.134),
                (4.489, 3.269, 6.647, 0.073),
            ],
            n=12,
            steps=4,
        )
        for src, dst, r in [
            ((2.206, 2.996, 5.697), (2.156, 3.129, 6.643), 0.142),
            ((3.397, 3.175, 5.611), (3.68, 3.618, 7.028), 0.138),
            ((1.692, 3.168, 5.991), (1.37, 2.953, 6.416), 0.099),
            ((0.455, 3.174, 5.95), (0.267, 3.158, 6.144), 0.067),
            ((4.738, 3.337, 5.728), (5.12, 3.045, 6.21), 0.127),
            ((3.722, 3.142, 4.966), (3.938, 4.056, 6.491), 0.199),
            ((3.478, 3.169, 5.39), (2.866, 4.288, 6.343), 0.183),
        ]:
            p.tube(
                "New wood",
                [(*src, r), (*(mix(V(src), V(dst), 0.53) + V((0.063, 0.026, 0.15))), r * 0.69), (*dst, r * 0.281)],
                n=10,
                steps=3,
            )

    def spray(ix, x, y, z, s, arms, count):
        cluster = pivot("Willow frond " + str(ix + 1), c.root, (x, y, z), s=s)
        with Part("Trailing leaves", cluster, sharp=72) as p:
            for j in range(arms):
                with p.local(Z(2.399 * j + ix)):
                    length = random.uniform(0.8, 1.097)
                    height = random.uniform(0.555, 1.086)
                    base = random.uniform(0.034, 0.397)

                    def curve(t):
                        return V(
                            (
                                length * (base + 0.515 * (1 - exp(-3.6 * t)) + 0.21 * t),
                                0.115 * sin(pi * t),
                                0.081 + 0.244 * sin(1.77 * pi * t) - height * t**1.8,
                            )
                        )

                    path = [(0, 0, 0, 0.039)] + [
                        (*curve(t), 0.03 * (1.37 - 0.94 * t)) for t in np.linspace(0.02, 0.97, 7)
                    ]
                    p.tube("Bough", path, n=5)
                    color = random.choice(("Willow gold", "Willow", "Willow", "Olive tip"))
                    for k in range(count):
                        t = k / count
                        q = curve(t)
                        v = 1 if k % 2 else -1
                        dst = q + V(
                            (0.295 - 0.165 * t, 0.142 * v + 0.033 * cos(k), 0.055 - 0.741 * sqrt(t + 0.034))
                        ) * random.uniform(0.87, 1.18)
                        if k == count - 1:
                            dst.z -= 0.087
                        mat = (
                            random.choice((color, color, "Willow gold", "Young leaves"))
                            if k < 3
                            else random.choice((color, "Willow", "In shade"))
                        )
                        p.leaf(
                            mat,
                            q,
                            dst,
                            0.109 + random.random() * 0.046,
                            (0.133 + 0.06 * t, v * 0.053, 0.13 - 0.11 * t),
                            (-0.337 * v, 1, 0.094),
                            0.465,
                            7,
                            5,
                        )
            for j in range(8):
                with p.local(Z(2.399 * j)):
                    r = 0.52 + 0.108 * cos(j)
                    p.leaf(
                        random.choice(("Young leaves", "Willow gold", "Willow")),
                        (0, 0, 0.044),
                        (r, 0, 0.176 + random.uniform(-0.31, 0.07)),
                        0.157,
                        (0.091, -0.069, 0.266),
                        (0, 1, 0),
                        0.538,
                        n=7,
                        segments=6,
                    )
        animate(
            cluster,
            lambda t: (
                0.016 * sin(pi * t / 4 + ix),
                0.043 * sin(pi * t / 4 + 0.84 * x) + 0.018 * cos(pi * t * 0.583333333 + ix) * sin(pi * t / 24) ** 2,
                0,
            ),
            step=8,
        )

    for i, data in enumerate(
        [
            (-0.38, 3.20, 5.57, 0.798, 6, 7),
            (0.408, 3.11, 6.02, 0.856, 5, 8),
            (1.366, 2.938, 6.46, 0.865, 6, 8),
            (2.15, 3.107, 6.766, 1.003, 7, 9),
            (1.938, 2.801, 6.011, 0.871, 6, 9),
            (2.945, 4.203, 6.366, 0.986, 6, 8),
            (3.988, 4.01, 6.337, 0.96, 6, 8),
            (3.324, 3.574, 7.033, 1.056, 7, 8),
            (3.46, 2.895, 6.605, 0.924, 7, 9),
            (4.379, 3.341, 6.637, 1.067, 7, 9),
            (5.127, 3.033, 6.131, 0.839, 7, 9),
        ]
    ):
        spray(i, *data)
    pendant()


def pier():
    layer("12   •   Oak landing")
    frame = T((4.071, -1.196, 1.94)) @ Z(rad(-11))
    with Part("Pinned oak boards", mx=frame) as p:
        for j in range(8):
            x = (j - 3.5) * 0.347
            p.box(("Oak", "Honey", "Oak", "Bough")[j % 4], (x, 0, -0.075), (0.343, 1.661, 0.15), 0.036, 3)
            for i in (-1, 1):
                p.rod("Bronze", (x, i * 0.667, -0.016), (x, i * 0.667, 0.006), 0.018, 9)
        for i in (-1, 1):
            p.box("Bough", (0, i * 0.68, -0.23), (2.755, 0.233, 0.214), 0.035)
            for j in [-1, 0, 1]:
                p.rod("Gold", (j * 1.13, i * 0.78, -0.23), (j * 1.13, i * 0.803, -0.23), 0.041, 11, 0.008)
            for j in [-1, 1]:
                p.rod("Walnut", (j * 1.115, i * 0.618, -0.89), (j * 1.115, i * 0.618, -0.19), 0.143, 12, 0.014)
                p.torus("Burnish", (j * 1.115, i * 0.618, -0.402), 0.147, 0.014, 12, 5)
        # A knotted lashing on the outer pair of posts.
        for i in (-1, 1):
            at = (-1.367, i * 0.717, 0)
            with p.local(T(at)):
                p.turn(
                    "Bough",
                    (0, 0, 0),
                    [(0.148, -0.814), (0.166, -0.61), (0.16, 0.291), (0.16, 0.394), (0.142, 0.425)],
                    20,
                )
                for k in range(2):
                    p.torus("Walnut", (0, 0, 0.425), 0.082 + 0.031 * k, 0.005, 15, 4)
                for k in range(2):
                    for l in range(3):
                        path = []
                        for u in np.linspace(0, pi * 2, 60, endpoint=False):
                            angle = 9 * u + l * pi * 2 / 3
                            r = 0.17 + 0.014 * cos(angle)
                            path.append((r * cos(u), r * sin(u), 0.104 + 0.087 * k + 0.016 * sin(angle)))
                        p.tube("Twine" if l else "Rope", path, 0.029, 5, loop=True)
        for v in range(3):
            p.tube(
                ("Rope", "Twine", "Rope")[v],
                [
                    (
                        -1.421 + 0.018 * cos(k * pi / 2 + 2.09 * v),
                        -0.68 + 0.034 * k,
                        0.142 - 0.216 * sin(pi * k / 40) + 0.022 * sin(k * pi / 2 + 2.09 * v),
                    )
                    for k in range(41)
                ],
                0.025,
                n=6,
            )
    with Part("Glowing oil lamp", mx=frame @ T((0.926, 0.184, 0.006)) @ S(0.849)) as p:
        p.turn(
            "Burnish",
            (0, 0, 0),
            [(0.27, 0), (0.339, 0.029), (0.344, 0.098), (0.314, 0.14), (0.268, 0.188), (0.275, 0.225)],
            10,
        )
        p.torus("Gilt", (0, 0, 0.175), 0.298, 0.02, 10)
        p.turn("Flame", (0, 0, 0), [(0.245, 0.199), (0.252, 0.242), (0.259, 0.778), (0.24, 0.842)], 8)
        for i in range(8):
            a = i * pi / 4
            with p.local(Z(a)):
                p.rod("Bronze", (0.27, 0, 0.192), (0.278, 0, 0.796), 0.026, 8)
                p.rod("Gilt", (0.274, 0, 0.191), (0.28, 0, 0.797), 0.019, 7)
        p.turn(
            "Gold",
            (0, 0, 0),
            [
                (0.296, 0.789),
                (0.346, 0.802),
                (0.34, 0.854),
                (0.208, 0.939),
                (0.123, 1.023),
                (0.122, 1.097),
                (0.078, 1.114),
            ],
            12,
        )
        p.torus("Burnish", (0, 0, 0.847), 0.337, 0.017, 12)
        p.torus("Gilt", (0, 0, 1.248), 0.15, 0.03, 18, 8, X(pi / 2))


def pendant():
    # Lower bough with gently trailing whips, facing the open water.
    with Part("Lower bough") as p:
        p.tube(
            "Bough",
            [
                (3.661, 3.031, 4.279, 0.198),
                (3.352, 2.889, 4.712, 0.187),
                (2.767, 2.611, 5.006, 0.138),
                (2.043, 2.533, 5.086, 0.088),
                (1.514, 2.505, 4.861, 0.045),
                (0.99, 2.502, 4.593, 0.017),
            ],
            steps=4,
            n=12,
        )
        for k, (x, z, h) in enumerate(
            [(0.99, 4.593, 0.773), (1.59, 4.926, 1.025), (2.18, 5.091, 1.313), (2.67, 5.012, 0.728)]
        ):

            def stem(t):
                return V((x - 0.245 * sin(pi * t + 0.03) + 0.037 * k * t, 2.499 - 0.239 * t, z - 0.724 * h * t))

            p.tube("Bough", [(*stem(t), 0.033 - 0.023 * t) for t in np.linspace(0, 1, 12)], n=6)
            for j in range(10):
                t = j / 10
                v = 1 if j % 2 else -1
                a = stem(t)
                tip = a + V((v * 0.218 - 0.06, -0.071, -0.333 - 0.11 * t))
                p.leaf(
                    random.choice(("Willow", "In shade", "Willow gold")),
                    a,
                    tip,
                    0.119,
                    (0.124 * v, -0.073, 0.062),
                    (1, 0, -0.384 * v),
                    0.493,
                    7,
                    5,
                )
    layer("04   •   Far bank")
    with Part("Fern garden") as p:
        for x, y, z, r in [
            (1.71, 4.54, 2.116, 0.336),
            (2.955, 2.577, 1.974, 0.447),
            (3.45, 2.337, 1.859, 0.466),
            (3.524, 1.985, 1.734, 0.278),
        ]:
            plants.pebble(p, (x, y, z), r, "Pebble", 1.264)
            plants.sprig(p, (x - 0.197, y - 0.136, z + 0.077), r * 1.555, 7)
        plants.rose_bush(p, 1.834, 4.175, 1.97, 0.518, 3, ("Rose", "Lotus"))
        for x, y, r in [(0.69, 4.831, 0.61), (2.66, 3.226, 0.53), (3.689, 2.043, 0.591), (-2.838, 4.062, 0.564)]:
            plants.sprig(p, (x, y, 2.095), r, 8)
