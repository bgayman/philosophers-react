"""Simone de Beauvoir. A sunlit literary salon, looking out over the zinc roofs."""

from math import cos, pi, sin
from random import choice, uniform

from landscape import bud, cloud, flowerbed, planter, sprig
from props import BRASS, book, coffee, shelves, turned_leg
from studio import (
    arc,
    arched,
    ball,
    box,
    horizon,
    layer,
    light,
    profile,
    relief,
    ring,
    rod,
    sky,
    surface,
    tube,
)

CREAM = "ffe6c8"
GOLD = "ce8739"
TEAL = "22596a"
ROSE = "c17067"
OAK = "9d5439"
BASE = -1.62
LEAVES = ("7e972b", "626d2b", "90a740", "6b7b2e")


def french_window():
    x, y = -1.91, 4.792
    box("eac6a1", -4.479, 4.93, 0.631, 3.55, 0.342, 4.71)
    box("e8c7aa", x, 4.93, -1.15, 1.757, 0.342, 1.031)
    box("eac6ad", x, 4.93, 2.991, 1.815, 0.342, 1.099)
    arch = 1.68
    arc("efd2b3", x, y, arch, 0.731, 1.123, 0.39, n=40, bevel=0.014)
    arc("fff0d6", x, y - 0.191, arch, 0.727, 0.791, 0.174, n=40, bevel=0.008)
    for dx in (-0.745, 0, 0.747):
        box(
            CREAM,
            x + dx,
            y - 0.011,
            0.507 + (0.351 if dx == 0 else 0),
            0.064,
            0.159,
            2.418 + (0.657 if dx == 0 else 0),
            0.011,
        )
    for z in (-0.652, 0.189, 0.965, 1.682):
        box(CREAM, x, y - 0.011, z, 1.55, 0.147, 0.061, 0.009)
    for xd in (-0.829, 0.829):
        box("ebc59f", x + xd, y - 0.112, 0.411, 0.124, 0.322, 2.718, 0.019)
        box("ffebcc", x + xd, y - 0.274, 0.41, 0.061, 0.055, 2.678, 0.01)
    # One casement is open into the room.
    for z in (-0.638, -0.073, 0.504, 1.087, 1.655):
        box(CREAM, -1.146, 4.294, z, 0.076, 0.683, 0.048, 0.009).rotation_euler.z = 0.07
    for i in [-1, 1]:
        box("ffe6be", -1.146 - i * 0.026, 4.298 + i * 0.343, 0.511, 0.069, 0.065, 2.371, 0.011)
    rod(BRASS, (-1.073, 3.942, 0.012), (-0.973, 3.956, 0.012), 0.014)
    ball(GOLD, -0.97, 3.956, 0.012, 0.029)
    box("ebc29f", x, 4.561, -0.704, 1.826, 0.749, 0.106, 0.019)
    # Iron guard and a flowering window box.
    for i in range(11):
        a = -3.123 + i * 0.21
        rod("4e3a33", (a, 5.091, -0.941), (a, 5.091, -0.294), 0.014, n=7)
        ring("574136", a + 0.087, 5.078, -0.451, 0.084, 0.009, 18)
    rod("553c34", (-3.232, 5.091, -0.286), (-1.041, 5.091, -0.286), 0.024)
    box("ac633b", x, 5.197, -0.481, 1.467, 0.287, 0.251, 0.029)
    for i in range(5):
        flowerbed(-2.589 + i * 0.281, 5.27, -0.249, 0.19, ("da4230", "ec6436", "fe9f43"), LEAVES, 7)

    def curtain(u, v):
        return (
            -3.081 + u * (1.269 - 0.143 * sin(pi * v) + 0.459 * v),
            3.942 + 0.118 * cos(27 * u),
            -1.771 + 4.538 * v,
        )

    surface("214e5d", 74, 28, curtain, "Teal velvet")
    tube(
        GOLD,
        [(-2.64, 3.834, 0.34), (-2.233, 3.762, 0.292), (-1.988, 3.844, 0.255), (-1.974, 4.015, 0.281)],
        0.044,
        steps=4,
    )
    rod(GOLD, (-1.929, 3.823, 0.273), (-1.879, 3.803, 0.032), 0.022)
    ball(BRASS, -1.879, 3.803, 0.037, 0.053)
    profile(GOLD, (-1.879, 3.803, -0.183), [(0, 0.078), (0.117, 0.068), (0.182, 0.041), (0.206, 0.025)], 16)


def outside():
    horizon(27, [(-0.168, "fff7ce"), (0.121, "ffe6bb"), (0.371, "bcdcf6"), (0.56, "7bb1e2")])
    cloud(-7.313, 19, 6.464, 3.516)
    cloud(-5.979, 19, 5.292, 2.284)
    box("f7d5ab", -4.065, 10.417, -0.393, 4.543, 1.696, 2.761)
    for j in range(5):
        x = -5.873 + j * 0.901
        box("887975", x, 9.524, 0.471, 0.467, 0.082, 0.839)
        for i in [-1, 1]:
            box("ffedce", x + 0.234 * i, 9.464, 0.477, 0.036, 0.085, 0.924)
        box("ffe7c0", x, 9.458, 0.616, 0.494, 0.066, 0.047)
        box("ffe7c0", x, 9.44, 0.407, 0.041, 0.069, 0.86)
        arched("ffe3b9", x, 9.492, 1.129, 0.493, 0.711, 0.463, 0.018)
        arched("777582", x, 9.236, 1.188, 0.351, 0.541, 0.062)
        box("ffe4b9", x, 9.184, 1.437, 0.029, 0.052, 0.532)
        box("f5c992", x, 9.242, 1.196, 0.396, 0.121, 0.079)
    box("696b7b", -4.065, 10.411, 1.484, 4.519, 1.527, 0.941, 0.04).rotation_euler.x = -0.213
    box("f3ce9e", -4.064, 10.416, 1.045, 4.668, 1.916, 0.107, 0.018)
    box("f0bf8e", -3.504, 10.306, 2.141, 0.819, 0.493, 0.619, 0.027)
    for k in range(4):
        rod("b7623e", (-3.785 + 0.182 * k, 10.294, 2.453), (-3.785 + 0.182 * k, 10.294, 2.671), 0.068, 0.05)
    light("ffe3b8", 493, (-6.202, 6.961, 3.037), 3.974, (-3.429, 9.431, 0.716))


def molding():
    # Inset paneling and a shell motif in plaster.
    box("e7b997", 0.211, 4.909, 0.462, 2.614, 0.264, 4.924)
    for inset in [0, 0.041]:
        for x in [-0.86 + inset, 1.303 - inset]:
            box(CREAM, x, 4.735, 0.227, 0.028, 0.07, 3.478, 0.009)
        for h in [-1.396 + inset, -0.956 + inset, 2.262 - inset]:
            box("f6d9bc", 0.219, 4.723, h, 2.178, 0.064, 0.031, 0.007)
    for side in [-1, 1]:
        a = 0.199
        for size, dx in [(1, 0), (0.795, 0.014)]:
            path = [
                (a + side * (dx + size * t), 4.656, z)
                for t, z in [
                    (0, 2.102),
                    (0.188, 2.134),
                    (0.393, 2.098),
                    (0.701, 1.847),
                    (0.893, 1.82),
                    (1.049, 1.642),
                    (1.079, 1.381),
                ]
            ]
            tube("ffe7c6", path, 0.021, n=7, steps=5)
        for k in range(4):
            a = 0.211 + side * (0.289 + 0.196 * k)
            z = 2.132 - 0.118 * k
            path = [
                (a + 0.091 * side * t / 27 * cos(t * 0.246), 4.648, z + 0.091 * t / 27 * sin(t * 0.246))
                for t in range(28)
            ]
            tube("fcdab9", path, 0.017, n=6)
    for i in range(-3, 4):
        bud(CREAM, (0.206, 4.629, 2.095), (0.217 + i * 0.069, 4.611, 2.362 - 0.026 * abs(i)), 0.071)
    for z in [-1.551, -0.999, 2.477]:
        box("f6d4b3", 0.21, 4.675, z, 2.738, 0.131, 0.076, 0.015)
    # Books in a deep arched recess.
    shelves(2.436, 4.98, -1.547, 1.926, 3.573, 7)
    for k in [-1, 1]:
        box(CREAM, 2.462 + k * 0.959, 4.53, 0.064, 0.124, 0.265, 3.753, 0.017)
    for j in range(8):
        box("f4d3b2", 2.451, 4.539, -1.543 + j * 0.509, 1.975, 0.14, 0.068, 0.011)
    arc("f1ceab", 2.464, 4.557, 1.563, 0.91, 1.123, 0.395, n=36, bevel=0.02)
    box("ecc4a4", 4.17, 4.913, 0.351, 1.476, 0.292, 4.907)
    box("e2bfa4", 2.444, 4.907, 2.552, 1.916, 0.292, 1.054)
    for i in range(11):
        z = 2.021 - 0.096 * i
        x = 1.973 + 0.128 * sin(i * 0.742)
        sprig(x, 4.387, z, 0.146, LEAVES, 5)
        if i < 10:
            rod("527333", (x, 4.388, z), (1.973 + 0.128 * sin((i + 1) * 0.742), 4.388, z - 0.096), 0.015)


def typewriter(x, y, z):
    # Curved enamel body, feed roller, sheet, inset key bed and brass keys.
    box("393139", x, y, z + 0.031, 0.644, 0.466, 0.063, 0.018)
    box("ead4b3", x, y, z + 0.078, 0.661, 0.465, 0.069, 0.023)
    box("433738", x, y - 0.064, z + 0.146, 0.489, 0.263, 0.04, 0.008).rotation_euler.x = 0.326
    for side in [-1, 1]:
        ob = relief(
            "fae5c6",
            x + 0.279 * side,
            y,
            z,
            [(-0.232, 0.071), (-0.221, 0.12), (-0.098, 0.207), (0.052, 0.247), (0.209, 0.226), (0.226, 0.054)],
            0.092,
            0.018,
        )
        ob.rotation_euler.z = pi / 2
    for i in range(4):
        for j in range(9):
            a = x + (j - 4) * 0.0516 + i % 2 * 0.012
            b = y - 0.174 + i * 0.052
            h = z + 0.136 + i * 0.022
            rod("6b4c36", (a, b, h - 0.049), (a, b, h), 0.007, n=6)
            rod("271f25", (a, b, h - 0.006), (a, b, h + 0.007), 0.022, n=12)
            rod("f6dfaf", (a, b, h + 0.006), (a, b, h + 0.011), 0.017, n=12)
    box("473737", x, y - 0.207, z + 0.123, 0.263, 0.039, 0.024, 0.006)
    rod("3b3041", (x - 0.307, y + 0.161, z + 0.259), (x + 0.307, y + 0.161, z + 0.259), 0.048, n=18)
    for k in [-1, 1]:
        rod("4c4042", (x + k * 0.313, y + 0.161, z + 0.259), (x + k * 0.369, y + 0.161, z + 0.259), 0.038, n=16)
    surface(
        "fff0cc",
        7,
        8,
        lambda u, v: (x - 0.173 + 0.346 * u, y + 0.111 + 0.095 * v * v, z + 0.228 + 0.183 * v),
        "Manuscript",
    )


def flowers(x, y, z):
    profile(
        "ebcfa4",
        (x, y, z),
        [
            (0, 0.086),
            (0.018, 0.094),
            (0.117, 0.136),
            (0.195, 0.109),
            (0.241, 0.057),
            (0.286, 0.054),
            (0.297, 0.073),
            (0.312, 0.069),
            (0.311, 0.048),
            (0.264, 0.044),
        ],
        24,
    )
    ring("e9c495", x + 0.105, y, z + 0.196, 0.086, 0.012, 26)
    for i in range(7):
        a = x + [-0.137, 0.011, 0.156, -0.007, -0.189, 0.211, -0.031][i]
        b = y + uniform(-0.067, 0.077)
        c = z + [0.626, 0.757, 0.594, 0.499, 0.477, 0.412, 0.64][i]
        tube("597339", [(x, y, z + 0.277), (x + 0.041, y, z + 0.376), (a, b, c)], 0.009, steps=7, n=6)
        bud(
            choice(LEAVES),
            (x, y, z + 0.289),
            (x + uniform(-0.18, 0.189), y - 0.042, z + uniform(0.331, 0.495)),
            0.067,
        )
        if i < 4:
            for j in range(6):
                t = j * pi / 3 + 0.31 * i
                ob = ball(
                    choice(("db341d", "cd371c", "e34327")),
                    a + 0.049 * cos(t),
                    b,
                    c + 0.049 * sin(t),
                    0.066,
                    0.032,
                    0.048,
                    level=2,
                )
                ob.rotation_euler.y = pi / 2 - t
                ob.rotation_euler.x = 0.39
            ball("543222", a, b - 0.036, c, 0.037)
            ball("dc9e3d", a, b - 0.058, c, 0.018)
        else:
            ball("ba2318", a, b, c, 0.026, 0.031, 0.041)


def lamp(x, y, z):
    profile(
        GOLD,
        (x, y, z),
        [
            (0, 0.152),
            (0.033, 0.148),
            (0.066, 0.116),
            (0.129, 0.089),
            (0.171, 0.094),
            (0.231, 0.057),
            (0.33, 0.029),
            (0.367, 0.041),
            (0.381, 0.047),
            (0.395, 0.031),
            (0.648, 0.022),
            (0.674, 0.06),
            (0.792, 0.038),
        ],
        24,
    )

    def silk(u, v):
        a = u * pi * 2
        r = (0.319 - 0.159 * v + 0.027 * sin(pi * v)) * (1 + 0.024 * cos(26 * a))
        return x + cos(a) * r, y + sin(a) * r, z + 0.721 + 0.432 * v

    surface("eda12e", 130, 16, silk, "Pleated silk")
    for h, r in [(0.707, 0.321), (0.749, 0.314), (1.144, 0.169)]:
        ring(BRASS, x, y, z + h, r, 0.014, 54, 6, (pi / 2, 0, 0))
    for i in range(67):
        a = i * 2 * pi / 67
        u, v = x + cos(a) * 0.319, y + sin(a) * 0.319
        rod("f1b14b", (u, v, z + 0.664), (u, v, z + 0.722), 0.009, 0.011, n=5)
    ball(GOLD, x, y, z + 1.174, 0.034)


def desk():
    x, y, z = 1.194, 3.397, -0.701
    # Oval desk with a single curved drawer.
    top = profile(
        OAK,
        (x, y, z - 0.217),
        [(0, 0.803), (0.014, 0.844), (0.164, 0.844), (0.182, 0.926), (0.222, 0.943), (0.246, 0.914)],
        54,
    )
    top.scale.y = 0.471
    for a in [-0.607, 0.592]:
        for b in [-0.217, 0.217]:
            leg = turned_leg(x + a, y + b, BASE, 0.73, 0.053)
            leg.rotation_euler.y = -0.099 * a
    ball(GOLD, x, y - 0.411, z - 0.115, 0.033)
    flowers(0.735, 3.398, z + 0.031)
    lamp(1.388, 3.636, z + 0.032)
    typewriter(1.317, 3.273, z + 0.03)
    for i in range(2):
        book(0.522, 3.28, z + 0.031 + i * 0.052, 0.197, 0.158, 0.046, ("853431", "cf8353")[i], -0.117 * (i + 1))


def upholstery():
    x, y = -1.159, 3.103
    for a in [-0.457, 0.457]:
        for b in [-0.294, 0.294]:
            turned_leg(x + a, y + b, BASE, 0.282, 0.064)
    box("1c505a", x, y, -1.309, 1.169, 0.912, 0.366, 0.123, segments=6)
    box("2f6674", x, y - 0.11, -1.094, 1.038, 0.841, 0.272, 0.134, segments=7)
    box(TEAL, x, y + 0.328, -0.882, 1.164, 0.367, 1.12, 0.166, segments=7).rotation_euler.x = -0.146
    ball(TEAL, x, y + 0.413, -0.477, 0.562, 0.197, 0.274, 4)
    for dx in [-0.494, 0.494]:
        box("275f68", x + dx, y, -0.894, 0.234, 0.967, 0.454, 0.113, segments=6)
    pillow = box(ROSE, x + 0.128, y + 0.077, -0.757, 0.464, 0.215, 0.532, 0.09, segments=5)
    pillow.rotation_euler = (-0.327, -0.266, -0.167)

    # Folded wool throw draped over the arm.
    def blanket(u, v):
        r = 0.146 + 0.017 * sin(u * 15)
        return x - 0.385 + 0.397 * u, y - 0.312 - 0.365 * v, -0.991 + r * cos(1.581 * v) - 0.193 * v**3

    surface("ffe1b4", 29, 19, blanket, "Cashmere")
    a, b, z = -0.961, 2.349, -0.998
    profile(
        "934926",
        (a, b, BASE),
        [
            (0, 0.264),
            (0.062, 0.253),
            (0.126, 0.133),
            (0.297, 0.089),
            (0.386, 0.118),
            (0.476, 0.181),
            (0.537, 0.345),
            (0.583, 0.387),
            (0.632, 0.387),
        ],
        36,
    )
    for i in range(2):
        book(
            a - 0.054,
            b - 0.066,
            z + 0.013 + i * 0.061,
            0.26,
            0.175,
            0.056,
            ("a14829", "b6422e")[i],
            0.13 - 0.225 * i,
        )
    coffee(a + 0.172, b + 0.015, z + 0.009, 0.668)
    h = planter(a - 0.19, b + 0.116, z + 0.013, 0.113, 0.145, "ba6855")
    sprig(a - 0.158, b + 0.112, h + 0.141, 0.184, LEAVES, 9)


def build():
    sky("ffe8de", 0.412)
    light("fff1d5", 2.866, (-7.505, 6.113, 5.691), 0.126, (1.574, 3.481, -0.796), True)
    light("ffdfbe", 89, (-1.736, 3.989, 1.529), 1.917, (0.738, 4.751, 0.476))
    light("ffe8d3", 84, (0.082, 1.791, 1.084), 2.86, (0, 3.16, -0.399))
    light("ffc368", 14, (1.083, 3.376, 0.042), 0.329)
    with layer("Morning in Paris"):
        outside()
        french_window()
    with layer("Boiserie, parquet and library"):
        molding()
        # Two perpendicular 4:1 boards on a diagonal lattice.
        unit = 0.136
        for i in range(-6, 7):
            for j in range(-26, 27):
                for dx, dy, turn in [(2, 0.5, 1), (4.5, 2, -1)]:
                    x = (2 * j + dx - dy) * unit * 0.707107
                    y = (8 * i + dx + dy) * unit * 0.707107 + 3.318
                    if abs(x) > 4.35 or y < 0.997 or y > 5.259:
                        continue
                    box(
                        choice(("bd8358", "bc7b52", "c18354", "c28a5c")),
                        x,
                        y,
                        -1.65,
                        4 * unit - 0.001,
                        unit - 0.001,
                        0.06,
                        0.003,
                    ).rotation_euler.z = turn * pi / 4
        box("a5653e", 0, 2.826, -1.693, 11.947, 6.657, 0.113)
        for i, c in enumerate(("b57653", "f1b485", "b95552")):
            rug = rod(
                c,
                (-0.115, 2.741, BASE + 0.009 * i),
                (-0.115, 2.741, BASE + 0.009 * (i + 1)),
                1.379 - 0.074 * i,
                n=64,
            )
            rug.scale.y = 0.678
    with layer("Writing desk"):
        desk()
    with layer("Reading chair"):
        upholstery()
