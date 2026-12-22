"""Sartre. The last light in a Left Bank bookshop after a shower."""

from math import cos, pi, sin, sqrt, tau
from random import choice, uniform

from landscape import cloud, crown, reflections, rose, sprig
from props import book, coffee
from studio import (
    arched,
    ball,
    box,
    horizon,
    layer,
    light,
    mesh,
    painted_surface,
    profile,
    relief,
    ring,
    rod,
    sky,
    surface,
    tube,
)

BRASS = "c69155"
IRON = "363040"
OAK = "ae633b"
JACQUARD = "701d29"
LIGHT = "*ffbe50/1.34"
LEAVES = ("475540", "676639", "7e7841", "565e3c")
Z = -1.494
HAZE = (7, 0.036, "586e9c")


def street_lamp(x, y, h=1):
    z = Z + 0.121
    profile(
        IRON,
        (x, y, z),
        [
            (a * h, r * h)
            for a, r in [
                (0, 0.127),
                (0.071, 0.128),
                (0.109, 0.089),
                (0.497, 0.073),
                (0.531, 0.087),
                (0.595, 0.043),
                (1.535, 0.026),
                (1.609, 0.061),
                (1.642, 0.073),
            ]
        ],
        n=14,
    )
    rod(LIGHT, (x, y, z + 1.64 * h), (x, y, z + 1.946 * h), 0.072 * h, 0.137 * h, n=8)
    for j in range(4):
        a = j * pi / 2 + 0.466
        rod(
            IRON,
            (x + 0.072 * h * cos(a), y + 0.072 * h * sin(a), z + 1.637 * h),
            (x + 0.137 * h * cos(a), y + 0.137 * h * sin(a), z + 1.95 * h),
            0.009 * h,
            n=6,
        )
    profile(
        IRON,
        (x, y, z + h * 1.928),
        [
            (a * h, r * h)
            for a, r in [(0, 0.158), (0.042, 0.152), (0.122, 0.063), (0.136, 0.03), (0.159, 0.026)]
        ],
        n=16,
    )
    ball(IRON, x, y, z + 2.116 * h, 0.034 * h)
    light("ffab4a", 38 * h, (x, y - 0.169 * h, z + 1.769 * h), 0.295 * h)


def road():
    reflections(
        "Wet boulevard",
        Z,
        2.076,
        27.2,
        ("302d49", "4d678e", "ffc071"),
        [
            (-0.301, 0.014, 0.355),
            (-0.218, 0.007, 0.668),
            (-0.141, 0.011, 0.514),
            (0.061, 0.009, 0.352),
            (0.176, 0.016, 0.591),
            (0.259, 0.017, 0.922),
            (0.356, 0.013, 1.417),
            (0.444, 0.014, 2.148),
        ],
        0.005,
    )

    # Paving stones and brass-edged curb beneath the terrace.
    # Clip the running bond to a single diagonal curb line.
    def edge(y):
        return 0.164 - 1.285 * (y - 3.715)

    for j in range(13):
        y = 1.816 + j * 0.337
        for i in range(-13, 1):

            def stone(u, v, i=i, y=y):
                b = y + v * 0.336
                a = edge(b) + (i + u - 0.994) * 0.399
                return a, b, Z + 0.094

            surface(choice(("494658", "46445b", "4b465b", "464456")), 2, 2, stone, "Setts")
    for i in range(23):
        a = 1.818 + i * 0.191
        surface(
            "837789", 2, 2, lambda u, v, a=a: (edge(a + v * 0.19) + u * 0.077, a + v * 0.19, Z + 0.098), "Curb"
        )
        surface(
            "574959",
            2,
            1,
            lambda u, v, a=a: (edge(a + u * 0.19) + 0.077, a + u * 0.19, Z + 0.098 * v),
            "Kerb face",
        )
    box("68657d", -5.774, 14.842, Z + 0.062, 7.032, 16.981, 0.141)
    box("544d69", 4.868, 17.862, Z + 0.067, 6.618, 13.121, 0.142)
    box("58556a", 5.268, 13.34, Z + 0.052, 7.034, 6.686, 0.126, 0.016)
    box("726979", 5.271, 10.015, Z + 0.039, 7.041, 0.11, 0.169, 0.016)
    for x in (1.905, 2.55, 5.666):
        profile(IRON, (x, 10.326, Z + 0.103), [(0, 0.058), (0.405, 0.053), (0.429, 0.064), (0.452, 0.033)])
    for x, y in [(-1.244, 4.851), (-1.278, 5.411), (-1.434, 6.021)]:
        profile(IRON, (x, y, Z + 0.061), [(0, 0.071), (0.519, 0.059), (0.55, 0.068), (0.589, 0.038)])
        ball(IRON, x, y, Z + 0.643, 0.058)
    for x, y in [
        (-2.398, 8.466),
        (-2.467, 11.3),
        (-2.375, 14.657),
        (-2.415, 17.806),
        (1.513, 18.332),
        (2.227, 13.478),
        (4.469, 10.227),
    ]:
        street_lamp(x, y, 1.364 if y < 12 else 1.189)


def paving():
    # Reflections break at the staggered joints between the wet paving stones.
    points, faces = [], []

    def seam(x, y, w, d):
        a = len(points)
        points.extend((x + u * w, y + v * d, Z + 0.004) for u, v in [(0, 0), (1, 0), (1, 1), (0, 1)])
        faces.append((a, a + 1, a + 2, a + 3))

    for j in range(34):
        y = 2.36 + j * 0.345
        seam(-6, y, 12, 0.011)
        for i in range(-10, 11):
            x = (i + 0.5 * (j % 2)) * 0.54
            seam(x, y + 0.011, 0.008, 0.334)
    mesh("*3c415d/1", points, faces, "Paving joints")

    # Fallen plane leaves from the two trees above the terrace.
    lobes = [
        (0, -1),
        (0.29, -0.288),
        (0.613, -0.581),
        (0.501, -0.122),
        (1, -0.122),
        (0.662, 0.159),
        (0.78, 0.46),
        (0.074, 0.529),
        (0.043, 1),
        (-0.051, 1),
        (-0.022, 0.529),
        (-0.766, 0.46),
        (-0.65, 0.111),
        (-1, -0.111),
        (-0.486, -0.14),
        (-0.615, -0.551),
        (-0.267, -0.286),
    ]
    for x, y in [
        (-0.838, 4.84),
        (-0.638, 4.74),
        (-0.387, 5.159),
        (-1.148, 6.8),
        (0.351, 3.834),
        (0.807, 3.727),
        (0.728, 4.668),
        (1.889, 5.744),
        (1.684, 6.56),
        (2.035, 6.819),
        (2.819, 7.143),
        (-0.056, 3.274),
        (0.221, 2.963),
        (-0.162, 3.532),
    ]:
        h = uniform(0.061, 0.119)
        ground = Z + (0.094 if x < 0.164 - 1.285 * (y - 3.715) else 0)
        leaf = relief(
            choice(("ba7735", "e4a947", "a88434", "b46932")),
            x,
            y,
            ground + 0.012,
            [(a * h, b * h) for a, b in lobes],
            0.009,
            0.002,
            "Plane leaf",
        )
        leaf.rotation_euler = (-pi / 2, uniform(-0.052, 0.052), uniform(-pi, pi))


def bookshop():
    x, y = 5.268, 11.716
    box("37514e", x, y, -0.327, 3.861, 1.748, 2.315, 0.029)
    for i in range(5):
        a = x + (i - 2) * 0.746
        arched("704433", a, 10.819, -1.085, 0.652, 1.792, 0.156, 0.016)
        arched("*ca7738/1", a, 10.703, -1.05, 0.566, 1.66, 0.129)
        rod(LIGHT, (a, 10.568, 0.333), (a, 10.568, 0.493), 0.104, 0.054, n=14)
        for j in range(4):
            z = -1.025 + j * 0.319
            box("bc7950", a, 10.59, z, 0.644, 0.202, 0.042, 0.007)
            for k in range(7):
                h = uniform(0.128, 0.264)
                box(
                    choice(("d68349", "7b4b3a", "9c4a32", "ecbc7a", "865e49")),
                    a + (k - 3) * 0.081,
                    10.611,
                    z + 0.018 + h * 0.5,
                    0.075,
                    0.095,
                    h,
                    0.006,
                )
        box("384c4b", a + 0.355, 10.598, -0.313, 0.065, 0.212, 2.165, 0.009)
        light("ffb156", 18, (a, 10.373, 0.145), 0.438)
    for dz, c in [(0.793, "365455"), (0.942, "9a6953"), (1.056, "eac39b")]:
        box(c, x, y - 0.098, dz, 4.127, 2.243, 0.14, 0.014)
    box("d69d7b", x, 11.772, 1.988, 3.916, 1.938, 1.961, 0.05)
    for i in range(5):
        a = x + 0.739 * (i - 2)
        box("edbb8c", a, 10.771, 2.03, 0.479, 0.123, 1.193, 0.019)
        box("*fab970/1", a, 10.699, 2.017, 0.345, 0.068, 0.981)
        box("7d5141", a, 10.647, 2.017, 0.032, 0.066, 0.981)
        box("7d5141", a, 10.647, 2.184, 0.411, 0.071, 0.041)
    box("c9997e", x, 11.724, 2.976, 4.128, 2.254, 0.14, 0.025)
    box("485373", x, 11.751, 3.321, 3.932, 1.836, 0.688, 0.145)
    for i in range(48):
        rod(IRON, (x - 1.927 + i * 0.082, 10.399, 1.088), (x - 1.927 + i * 0.082, 10.399, 1.516), 0.013, n=6)
    rod(IRON, (x - 2.04, 10.396, 1.517), (x + 2.04, 10.396, 1.517), 0.029)
    # Plane tree, editorially framing the far corner.
    tube(
        "71594b",
        [
            (2.817, 11.362, -1.399, 0.109),
            (2.755, 11.366, -0.119, 0.097),
            (2.606, 11.432, 0.849, 0.073),
            (2.098, 11.439, 1.48, 0.014),
        ],
        steps=4,
    )
    for k in range(6):
        a, b = 2.678 + uniform(-0.538, 0.468), 0.596 + k * 0.239
        crown(a, 11.447, b, 0.526, LEAVES, 3)


def city():
    for side in [-1, 1]:
        for i in range(5):
            x = side * (4.372 + 0.014 * i) - i * 0.419
            y = 12.94 + i * 2.649
            z = uniform(1.252, 1.993)
            box(choice(("caa384", "cc9677", "d9b699")), x, y, z - 1.768, 3.217, 2.671, 3.55)
            box("515778", x, y, z + 0.324, 3.135, 2.637, 0.735, 0.126)
            box("e9c5a5", x, y, z, 3.261, 2.87, 0.146)
            for j in range(3):
                a = x + (j - 1) * 0.864
                box("ad6c56", a, y - 0.363, z + 0.829, 0.267, 0.326, 0.452)
                for k in range(3):
                    box(
                        choice(("*e5ad69/1", "4e5163", "7e7980")),
                        a,
                        y - 1.351,
                        z + 0.237 - k * 0.719,
                        0.279,
                        0.061,
                        0.431,
                    )
            # Windows facing down the boulevard, visible between the trees.
            for j in range(4):
                for k in range(3):
                    b = y + (j - 1.5) * 0.58
                    box(
                        choice(("*e7af6d/1", "737185", "3e4262")),
                        x - side * 1.62,
                        b,
                        z - 0.421 - 0.699 * k,
                        0.034,
                        0.316,
                        0.435,
                    )
                    box("bd9d87", x - side * 1.65, b, z - 0.652 - 0.699 * k, 0.11, 0.374, 0.046)
            crown(x - side * 1.71, y - 1.15, 0.377, 0.737, LEAVES, 3)
            rod("67443a", (x - side * 1.71, y - 1.15, Z), (x - side * 1.71, y - 1.15, 0.455), 0.083, n=7)
    for a in range(-7, 3):
        for b in range(3):
            box(choice(("*dca060/1", "40445d")), a * 0.693, 25.417, 0.608 - 0.749 * b, 0.267, 0.072, 0.481)
    box("7a7890", -2.427, 26.471, -0.897, 16.81, 1.752, 3.712)
    a = -2.313
    profile(
        "97899a",
        (a, 25.94, 0.251),
        [(0, 1.379), (1.08, 1.286), (1.24, 1.435), (1.436, 1.388), (1.48, 1.196)],
        28,
    )
    for i in range(17):
        t = tau * i / 17
        rod(
            "a69ba6",
            (a + 1.284 * cos(t), 25.94 + 1.284 * sin(t), 0.311),
            (a + 1.284 * cos(t), 25.94 + 1.284 * sin(t), 1.497),
            0.084,
        )
    ball("575b75", a, 25.94, 1.696, 1.078, 1.078, 1.328, 3)
    profile("62667e", (a, 25.94, 2.811), [(0, 0.238), (0.395, 0.206), (0.449, 0.257), (0.741, 0.035)])


def car():
    x, y = 2.496, 10.684
    blue = "607087"
    box(blue, x, y, -1.103, 1.386, 0.671, 0.368, 0.125)
    box(blue, x - 0.108, y, -0.861, 0.869, 0.664, 0.423, 0.146)
    for dx in [-0.279, 0.061]:
        arched("374356", x + dx, y - 0.326, -1.017, 0.287, 0.331, 0.03, 0.018)
    for dx in [-0.446, 0.421]:
        for c, r, v in [("272530", 0.158, 0), ("c6a587", 0.092, -0.061), ("826959", 0.069, -0.066)]:
            rod(c, (x + dx, y - 0.361 + v, -1.218), (x + dx, y - 0.292, -1.218), r, n=20)
    box("3c3b4f", x + 0.325, y, -0.872, 0.073, 0.481, 0.31, 0.034).rotation_euler.y = -0.37
    box("d1b18f", x + 0.703, y, -1.196, 0.08, 0.683, 0.042, 0.015)
    for k in [-1, 1]:
        ball(LIGHT, x + 0.641, y + 0.241 * k, -0.962, 0.072)
        ball("acacb6", x + 0.189, y + 0.399 * k, -0.906, 0.044)


def cane_chair(x, y, z, r, lean):
    def edge(u):
        return z + r * sqrt(max(0.001, 1 - u * u))

    def base(u):
        return z - r * 1.607 + 0.245 * r * u * u

    def at(u, h, dy=0):
        return x + u * r, y + u * lean - 0.302 * r * u * u + dy, h

    for offset, c, sz in [(0.043, OAK, 0.029), (-0.008, "db9261", 0.014)]:
        rim = [at(-1, z - r * 1.868, offset)]
        rim.extend(at(-cos(k * pi / 32), z + r * sin(k * pi / 32), offset) for k in range(33))
        rim.append(at(1, z - r * 1.868, offset))
        tube(c, rim, sz, n=9)

    def cloth(u, v):
        t = 2 * u - 1
        return at(t, (1 - v) * base(t) + v * edge(t))

    surface("832d27", 24, 5, cloth, "Woven back")
    for i in range(17):
        u = (i - 8) / 8.695
        tube("efbc77", [at(u, base(u), -0.009), at(u, edge(u), -0.009)], r * 0.043, n=5)
    for j in range(17):
        h = z + r * (j - 10) * 0.14
        w = sqrt(1 - max(0, j - 10) ** 2 * 0.0196)
        pts = [at(w * (i / 10 - 1), h, -0.016) for i in range(21)]
        tube("e4ac64" if j % 2 else "842e23", pts, 0.015, n=5)


def terrace():
    # Striped canvas roof and scalloped hem with brass piping.
    def fascia(x):
        return 1.084 + 0.127 * x

    for j in range(15):
        x = -3.097 + j * 0.454
        for a, b, c in [(0, 0.411, JACQUARD), (0.411, 0.454, "f4b887")]:
            surface(
                c,
                2,
                4,
                lambda u, v, x=x, a=a, b=b: (
                    x + a + u * (b - a),
                    1.065 + v * 1.271,
                    fascia(x + a + u * (b - a)) + 0.711 * (1 - v),
                ),
                "Awning",
                flip=True,
            )

        def scallop(u, v, x=x):
            a = x + u * 0.454
            return a, 2.323, fascia(a) - (0.047 + 0.191 * sin(pi * u) ** 0.573) * (1 - v)

        surface(JACQUARD, 24, 4, scallop, "Valance")
        tube("e4a863", [scallop(i / 24, 0) for i in range(25)], 0.011)
    rod(BRASS, (-3.14, 2.29, fascia(-3.14)), (3.182, 2.29, fascia(3.182)), 0.018, n=12)
    box("935133", -1.44, 1.996, 0.163, 0.205, 2.062, 3.617, 0.04)
    box("9d5a37", -1.299, 2.691, 0.074, 0.156, 0.23, 2.809, 0.018)
    tube(
        BRASS,
        [(-1.289, 2.564, 0.661), (-1.194, 2.543, 0.88), (-1.046, 2.536, 0.879), (-1.007, 2.54, 0.703)],
        0.019,
        n=10,
        steps=6,
    )

    def glass(u, v):
        angle = (v - 0.5) * 3.12
        r = 0.122 * cos(angle)
        return -1.006 + r * cos(tau * u), 2.532 + r * sin(tau * u), 0.611 + 0.122 * sin(angle)

    def glow(x, y, z):
        center = max(0, (2.532 - y) / 0.122) ** 4
        return 1.34 + 0.791 * center, 0.437 + 0.797 * center, 0.056 + 0.5 * center

    painted_surface("Opal glass", 32, 18, glass, glow)
    for z in [0.494, 0.73]:
        ball(BRASS, -1.007, 2.533, z, 0.07, 0.071, 0.032)
    light("ff9738", 18, (-0.861, 2.319, 0.651), 0.174)
    # Café table, cup, leather notebook, and a geranium box.
    a, b, z = -0.666, 2.164, -0.853
    rod("b57c4d", (a, b, z - 0.043), (a, b, z), 0.644, n=64)
    rod("c2afae", (a, b, z - 0.002), (a, b, z + 0.014), 0.631, n=64)
    ring("bf7d42", a, b, z, 0.64, 0.014, 64, 7, (pi / 2, 0, 0))
    rod("543027", (a, b, -1.514), (a, b, z - 0.031), 0.068, n=14)
    coffee(-0.826, 2.36, z + 0.014, 1.093)
    book(-0.727, 1.935, z + 0.017, 0.324, 0.221, 0.054, "8c4030", -0.38)
    box("5c3731", -0.667, 1.913, z + 0.078, 0.023, 0.223, 0.009, 0.003).rotation_euler.z = -0.38
    cane_chair(-1.015, 2.643, -0.612, 0.311, 0.089)
    cane_chair(0.829, 1.936, -0.913, 0.364, -0.053)
    box("ad6440", -1.336, 3.212, -0.511, 0.587, 0.372, 0.241, 0.022)
    for i in range(5):
        x, y = -1.533 + i * 0.114, 3.153 + uniform(-0.093, 0.097)
        h = uniform(0.142, 0.283)
        sprig(x, y, -0.377, 0.168, LEAVES, 9)
        rod("697337", (x, y, -0.389), (x + 0.037, y, -0.411 + h), 0.01, n=6)
        rose(x + 0.037, y, -0.392 + h, 0.061, ("b13130", "d94731", "c02e25"))


def plane_trees():
    tube(
        "9b6b4c",
        [
            (-1.643, 5.182, -1.47, 0.177),
            (-1.733, 5.236, -0.372, 0.135),
            (-1.823, 5.331, 0.893, 0.151),
            (-1.59, 5.38, 1.529, 0.109),
            (-1.15, 5.431, 2.068, 0.074),
            (-0.551, 5.494, 2.352, 0.042),
        ],
        steps=5,
        n=12,
    )
    for k in range(3):
        x, z = -1.744 + 0.487 * k, 1.941 + 0.143 * k
        tube(
            "986746",
            [(-1.819, 5.29, 0.783, 0.086), (-1.782, 5.329, 1.231, 0.058), (x, 5.485, z, 0.029)],
            steps=4,
        )
        crown(x, 5.439, z, 0.412, LEAVES)
        for i in range(4):
            sprig(x - 0.32 + i * 0.19, 5.22, z - 0.259 + uniform(-0.126, 0.115), 0.206, LEAVES, 8)
    tube(
        "98684b",
        [
            (5.269, 8.65, -1.58, 0.239),
            (4.821, 8.731, 1.324, 0.213),
            (4.218, 8.866, 2.446, 0.167),
            (3.054, 8.88, 3.585, 0.086),
        ],
        steps=4,
    )
    for k in range(5):
        crown(2.737 + uniform(-1.076, 1.075), 8.621, 3.694 + uniform(-0.591, 0.59), 0.681, LEAVES, 3)
        sprig(1.239 + 0.377 * k, 8.062, 3.072 + uniform(-0.195, 0.203), 0.437, LEAVES, 10)


def build():
    sky("a7b8ec", 0.559)
    light("ffb869", 36, (-1.163, 2.563, 0.35), 0.962, (-0.413, 1.939, -0.666))
    light("ffce9a", 21, (0.612, 1.216, 0.417), 1.213, (-0.316, 2.374, -0.653))
    light("ffcb94", 107, (3.796, 9.257, 1.016), 1.347, (4.377, 10.679, 0.306))
    light("ffcd94", 39, (-1.441, 4.13, 0.724), 1.023, (-1.732, 5.031, 1.102))
    horizon(39, [(-0.174, "f5a681"), (0.072, "a687a1"), (0.214, "627eb3"), (0.534, "344a8b")])
    with layer("Paris at dusk"):
        cloud(-1.986, 28, 5.648, 3.122, "*9f92ac/1")
        cloud(4.013, 28, 7.308, 3.951, "*8b88a6/1")
        city()
        road()
    with layer("Bookshop and motorcar"):
        bookshop()
        car()
        plane_trees()
    with layer("Café terrace"):
        terrace()
    with layer("Wet paving and fallen leaves"):
        paving()
