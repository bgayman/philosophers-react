"""Rousseau. A botanist's landing on Lake Biel, looking toward Île Saint-Pierre."""

from math import atan2, cos, exp, pi, sin, tau
from random import choice, uniform

from landscape import bud, cloud, crown, cypress, pebble, ridge, tuft, wildflowers
from mathutils import Vector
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
    rgb,
    ring,
    rod,
    sky,
    surface,
    tube,
    turn,
)

WATER = -1.56
PITCH = 0.136
HAZE = (15, 0.012, "c1d9de")
FILL = 0.54
OLIVE = ("8e9f2d", "a1ab36", "b9b736", "889531", "b3ab34")
GREEN = ("708533", "879a36", "647f31", "a6aa42")
BARK = "794431"
STONE = ("c5956c", "b4a090", "e2c096", "d4b388")
CREAM = "ffe2b0"
BRICK = "c55a30"
WOOD = "ad6841"
OAK = "d79254"
# The hull and its reflection share a local frame.
BOW = Vector((0.734, 3.51, WATER))
KEEL = Vector((0.6, -0.8, 0))
BEAM = Vector((0.8, 0.6, 0))
LENGTH = 2.31


def jura():
    horizon(62, [(-0.15, "ffdba9"), (-0.036, "ffe2b9"), (0.11, "bcdff1"), (0.39, "88bbe9"), (0.60, "699bd9")])
    cloud(-8.1, 48, 10.15, 7.75, "fff4ed")
    cloud(12.9, 46, 10.3, 5.9, "fff6f1")
    cloud(-24, 46, 5.6, 5.4)
    ridge(
        "537e95",
        45,
        -1.7,
        48,
        [(-32, 8, 3), (-21, 5.8, 2.2), (-13.6, 4.6, 3.3), (-6, 4.2, 3.5), (1, 5, 2.4), (9, 7, 2.5)],
    )
    ridge("568481", 38, -1.6, 38, [(-22, 6.5, 2.2), (-14, 4.2, 1.5), (-9, 4, 2.3), (-1, 5, 2.4), (6, 4, 2.1)])
    ridge("92a648", 33, -1.6, 34, [(-23, 6, 1.2), (-13, 4, 2), (-5.2, 3.9, 1.7), (2, 4, 2.2)])
    for i in range(45):
        x = -23 + i * 0.68
        size = uniform(0.26, 0.86)
        ball(choice(GREEN), x, 31 + sin(x), WATER + 0.12, size * 1.4, size, size, level=2)


def hipped_roof(x, y, z, width, depth, height, color):
    w, d = width / 2, depth / 2
    top = max(0.005, w - d * 0.74)
    outline = [(-w, -d), (w, -d), (w, d), (-w, d)]
    verts = [(x + a, y + b, z) for a, b in outline] + [(x + a, y, z + height) for a in (-top, top)]
    mesh(color, verts, [(0, 1, 5, 4), (1, 2, 5), (2, 3, 4, 5), (3, 0, 4), (3, 2, 1, 0)], "Tile roof")
    rod("e68647", (x - top, y, z + height), (x + top, y, z + height), 0.038, n=7)
    for i, corner in enumerate(verts[:4]):
        rod("de7941", corner, verts[4 + (i in (1, 2))], 0.029, n=6)


def priory():
    # Long stucco wings with green shutters, terracotta roofs and a bell tower.
    for x, y, z, w, h, n in [
        (2.72, 24, -0.55, 2.1, 1.18, 3),
        (5.12, 24.36, -0.47, 2.98, 1.04, 5),
        (7.65, 24, -0.38, 2.44, 1.41, 4),
        (9.6, 24.2, -0.37, 1.63, 1.16, 2),
    ]:
        box("f2cf98", x, y, z + h / 2, w, 1.64, h, 0.025)
        box(CREAM, x, y, z + h - 0.047, w + 0.072, 1.70, 0.09, 0.018)
        hipped_roof(x, y, z + h, w + 0.22, 1.9, 0.62, BRICK)
        box("e5b17a", x - w * 0.26, y + 0.1, z + h + 0.55, 0.158, 0.184, 0.45)
        box("ebb87a", x - w * 0.26, y + 0.1, z + h + 0.8, 0.205, 0.231, 0.085)
        for col in range(n):
            a = x + w * ((col + 0.5) / n - 0.5)
            for row in range(2):
                c = z + h * (0.236 + 0.457 * row)
                box(CREAM, a, y - 0.828, c, 0.224, 0.064, 0.372)
                box("483935", a, y - 0.868, c, 0.158, 0.035, 0.30)
                for s in (-1, 1):
                    box("4b6543", a + s * 0.141, y - 0.864, c, 0.083, 0.054, 0.304)
    x, y = 8.78, 23.8
    box("f9d59c", x, y, 0.86, 0.72, 1.35, 2.76, 0.036)
    for z in (1.56, 2.18):
        box(CREAM, x, y, z, 0.87, 1.48, 0.119, 0.025)
    for z, h, w in [(-0.4, 0.94, 0.39), (1.69, 0.38, 0.19)]:
        arched("c18b54", x, y - 0.692, z - 0.02, w + 0.13, h + 0.09, 0.08)
        arched("553d31", x, y - 0.74, z, w, h, 0.071)
    profile("445465", (x, y, 2.2), [(0, 0.68), (0.17, 0.48), (0.93, 0.086), (1.14, 0.03)], 6, False)
    ball("f5ad3a", x, y, 3.33, 0.078)
    box("ebaf49", x, y, 3.54, 0.038, 0.038, 0.36)
    box("ebaf49", x, y, 3.59, 0.21, 0.038, 0.039)


def orchard():
    def rise(x):
        return 0.13 + 1.26 * (1 - exp(-0.64 * max(x, 0))) + 2.02 / (1 + exp(9.8 - x))

    def bank(u, v):
        x = 21 * u
        return (
            x,
            19.82 + v * 8 - 0.14 * x,
            WATER - 0.14 + rise(x) * v**0.64 + 0.11 * sin(1.6 * x + v * 5) - exp(-3 * x),
        )

    surface("96ac39", 50, 16, bank, "Vineyard bank")
    for i in range(55):
        x = i * 0.292
        pebble(choice(STONE), x, 19.85 - 0.14 * x, WATER, uniform(0.16, 0.32), 0.24, uniform(0.079, 0.19))
    for i in range(17):
        x = 0.81 + 0.69 * i
        y = 20.11 - 0.14 * x
        box(choice(STONE), x, y, WATER + 0.081, 0.693, 0.278, 0.227, 0.025)
        box("e4c88b", x, y, WATER + 0.209, 0.689, 0.31, 0.068)
        if i % 3 == 1:
            crown(x, y - 0.24, WATER + 0.247, 0.318, GREEN, 2)
    for i in range(9):
        x = 0.97 + i * 1.24
        y = 21.7 - 0.11 * x
        z = WATER + 0.19 + 0.047 * x
        r = uniform(0.38, 0.56)
        rod(BARK, (x, y, z - 0.48), (x, y, z + 1.28 * r), r * 0.22, r * 0.13, 8)
        crown(x, y, z + 1.46 * r, r, GREEN)
        for j in range(12):
            a = uniform(-1.24, 1.24)
            ball(
                "fff2ca", x + r * sin(a), y - r * 0.88 * cos(a), z + r * uniform(1.13, 2.03), r * 0.087, level=1
            )
    for i in range(22):
        x = 10.8 + i * 0.43
        crown(x, 24.6, 1.11 + 0.42 * sin(2 * x), uniform(0.6, 1), GREEN, 2)
    for x, h in [(0.53, 1.62), (1.02, 2.63), (1.52, 2.17), (3.42, 2.5), (6.29, 2.86), (6.74, 2.48)]:
        cypress(x, 24, WATER + 0.5, h, "718430")
    for col in range(9):
        for i in range(7):
            a = 9.49 + 0.48 * col + 0.15 * i
            b = 19.5 + 0.58 * i
            ball(
                choice(OLIVE),
                a,
                b,
                WATER + rise(a) * ((b - 19.82 + 0.14 * a) / 8) ** 0.64,
                0.162,
                0.45,
                0.299,
                level=2,
            )


def lake():
    # Equal steps in inverse depth keep small ripples visible in the distance.
    def grid(u, v):
        y = 1 / ((1 - v) / 1.83 + v / 34)
        t = 2 * u - 1
        return (0.615 * t + 0.39 * t**9) * y, y, WATER

    blue, sky_tint, sun, deep = map(rgb, ("267c7c", "92bcca", "ffa854", "183d3c"))

    def light_on_water(x, y, z):
        t, v = x / y, 1 - 2.0 / y
        # Wind breaks reflections under the orchard and the sunlit stucco.
        wave = (
            sin(330 * v + 29 * t) + sin(506 * v - 18 * t) + sin(237 * v + 31 * t) + 0.63 * sin(799 * v + 8 * t)
        ) / 3.63
        drift = t + 0.032 * wave + 0.012 * sin(94 * v + 13 * t)
        glint = (0.56 + 0.44 * sin(297 * v + 32 * t + 3 * wave)) ** 6
        golden = (
            (0.05 + glint)
            * (0.16 + 0.84 * v)
            * (
                0.83 * exp(-(((drift + 0.34) / 0.047) ** 2))
                + (0.39 + 0.32 * sin(119 * drift)) * exp(-(((drift - 0.27) / 0.21) ** 4))
                + 0.25 * exp(-(((drift + 0.178) / 0.033) ** 2))
            )
        )
        relative = Vector((x, y, z)) - BOW
        along = relative.dot(KEEL) / LENGTH
        across = relative.dot(BEAM)
        shade = max(
            exp(-(((drift + 0.48) / 0.105) ** 2)) * max(0, 1 - y / 12),
            exp(-(((along - 0.5) / 0.53) ** 8) - (across / 0.62) ** 4),
            0.86 * exp(-(((x + 0.816 + 0.36 * (y - 2.3)) / 0.91) ** 6) - ((y - 2.3) / 0.88) ** 8),
            0.52 * exp(-(((y - 19.4) / 2.22) ** 2) - ((t - 0.32) / 0.28) ** 6),
            0.85 * exp(-(((drift + 0.38) / 0.27) ** 2) - ((y - 2.48) / 0.84) ** 2),
        )
        haze = min(1, max(0, 0.81 * v**2 + 0.142 * wave + 0.063))
        return tuple(
            ((1 - haze) * a + haze * b + golden * c) * (1 - shade) + d * shade
            for a, b, c, d in zip(blue, sky_tint, sun, deep)
        )

    painted_surface("Wind on Lake Biel", 164, 158, grid, light_on_water)


def willow():
    trunk = [
        (-1.79, 3.55, -1.64, 0.45),
        (-1.83, 3.59, -1.18, 0.32),
        (-1.93, 3.63, -0.67, 0.231),
        (-1.81, 3.65, -0.15, 0.193),
        (-1.89, 3.7, 0.39, 0.214),
        (-1.74, 3.74, 0.86, 0.201),
        (-1.56, 3.78, 1.24, 0.155),
        (-1.46, 3.78, 1.69, 0.131),
        (-1.29, 3.89, 2.02, 0.105),
    ]
    limb = [
        (-1.83, 3.74, 0.61, 0.138),
        (-1.58, 3.62, 1.01, 0.15),
        (-1.23, 3.57, 1.18, 0.124),
        (-0.95, 3.57, 1.24, 0.105),
        (-0.55, 3.56, 1.35, 0.083),
        (-0.01, 3.52, 1.29, 0.051),
        (0.36, 3.54, 1.46, 0.023),
        (0.76, 3.53, 1.48, 0.013),
    ]
    for path in (trunk, limb):
        tube("895131", path, n=18, steps=5, name="Willow")
        for i in range(5):
            ribs = []
            for j, (x, y, z, r) in enumerate(path):
                a = 0.66 * i - 1.32 + 0.29 * sin(i + 2 * j)
                f = 0.94 * r * sin(a)
                ribs.append(
                    (
                        x + (f if path is trunk else 0),
                        y - 0.93 * r * cos(a),
                        z + (0 if path is trunk else f),
                        0.14 * r,
                    )
                )
            tube(choice(("9d633a", "905433", "75402c")), ribs, n=7, steps=4, name="Twisted bark")
    tube(
        BARK,
        [(-1.86, 3.66, 0.08, 0.066), (-1.55, 3.71, 0.48, 0.054), (-1.52, 3.52, 0.792, 0.012)],
        n=8,
        steps=4,
    )
    tube(
        BARK,
        [
            (2.69, 3.97, 1.77, 0.21),
            (1.72, 3.68, 1.39, 0.126),
            (0.95, 3.59, 1.52, 0.062),
            (0.66, 3.63, 1.38, 0.012),
        ],
        n=10,
        steps=4,
    )
    for k in range(5):
        x, y = -1.85 + 0.28 * k, 2.71 + 0.14 * k
        tube(
            "895331",
            [
                (-1.91, 3.63, -0.58, 0.12),
                (-1.83, 3.46, -1.02, 0.14),
                ((x - 1.9) / 2, (y + 3.48) / 2, -1.25, 0.11),
                (x, y, -1.5, 0.068),
            ],
            n=10,
            steps=4,
        )
    # Alternate narrow pendulous leaves along the flexible shoots.
    for x, y, z, length in [
        (-1.51, 3.6, 1.35, 1.24),
        (-1.27, 3.48, 1.26, 0.55),
        (-1.02, 3.49, 1.52, 0.48),
        (-0.7, 3.18, 1.44, 0.31),
        (-0.42, 3.42, 1.5, 0.333),
        (-0.13, 3.56, 1.63, 0.509),
        (0.38, 3.51, 1.74, 0.59),
        (0.54, 3.45, 1.72, 0.66),
        (0.74, 3.49, 1.68, 0.43),
        (1.23, 3.48, 1.58, 0.52),
        (1.49, 3.52, 1.55, 0.85),
        (1.69, 3.56, 1.39, 0.92),
        (1.93, 3.63, 1.48, 1.15),
        (2.15, 3.7, 1.43, 0.94),
        (-2.1, 3.71, 1.35, 1.25),
    ]:
        n = max(2, round(length / 0.139))
        spray = [
            (x + 0.041 * sin(5 * x + 0.84 * i), y - 0.06 * i / n, z - length * i / n) for i in range(n + 1)
        ]
        tube("797627", spray, 0.011, 5)
        for i, (a, b, c) in enumerate(spray):
            for side in [-1, 1] if i < n else [0]:
                s = uniform(0.85, 1.17)
                bud(
                    choice(OLIVE),
                    (a, b, c),
                    (a + side * 0.085 * s + 0.035 * cos(6 * a + i), b + uniform(-0.11, 0.075), c - 0.254 * s),
                    s * 0.08,
                    0.53,
                    7,
                )
    for i in range(10):
        x, y = uniform(-2.5, -1.28), uniform(2.89, 3.43)
        pebble(choice(GREEN), x, y, -1.43, 0.33, 0.34, 0.168)
        tuft(x, y, -1.317, uniform(0.185, 0.34), GREEN, 4)
        if i % 2 == 0:
            wildflowers(x, y, -1.32, 0.29, ("f497a2", "fff3cc", "ffc33c"), 3)
    for i in range(3):
        a, b = -1.46 + 0.142 * i, 3.07 + 0.056 * i
        rod("829638", (a, b, -1.49), (a - 0.095, b, -0.92 + i * 0.051), 0.011, n=6)
        for j in range(8):
            ball(
                "fff0c6",
                a - 0.095 + 0.066 * cos(j * 2.4),
                b + 0.043 * sin(j * 2.4),
                -0.9 + i * 0.051 + uniform(-0.028, 0.018),
                0.033,
                level=2,
            )


def herbarium(x, y, z):
    # Pressed specimens follow the curve of the pages, right down to the gutter.
    box("80472e", x, y, z + 0.019, 0.742, 0.495, 0.04, 0.017, "Calfskin")
    box("e6b57a", x, y, z + 0.053, 0.688, 0.45, 0.048, 0.011, "Leaves")

    def page_height(a):
        u = min(1, abs(a) / 0.349)
        return z + 0.078 + 0.031 * sin(pi * u**0.57) + 0.009 * u

    for side in (-1, 1):

        def paper(u, v, side=side):
            a = 0.35 * (u if side > 0 else u - 1)
            return x + a, y + (v - 0.5) * 0.458, page_height(a)

        surface("ffe5aa", 20, 6, paper, "Parchment")
        for j in range(4):
            path = []
            for k in range(17):
                a, b, c = paper(k / 16, 0)
                path.append((a, b - j * 0.002, c - 0.002 - j * 0.008))
            tube("f9d897" if j % 2 == 0 else "dca86a", path, 0.0048, 6)
    for i, (a, b, h, color) in enumerate(
        [
            (-0.205, -0.17, 0.294, "fff4d8"),
            (-0.108, -0.16, 0.188, "5b659c"),
            (0.123, -0.169, 0.29, "dc7377"),
            (0.214, -0.156, 0.204, "efac25"),
        ]
    ):

        def stem(t, offset=0, a=a, b=b, h=h):
            u = a + (-1 if a < 0 else 1) * 0.052 * t + 0.019 * sin(t * 4) + offset
            return u + x, b + y + t * h, page_height(u) + 0.006

        tube("6f7b35", [stem(k / 10) for k in range(11)], 0.0045, 6)
        for j in range(4):
            t = 0.12 + j * 0.149
            bud("738237" if j % 2 else "9a9c43", stem(t), stem(t + 0.236, (-1) ** j * 0.052), 0.032, 0.27, 6)
        a, b, c = stem(1)
        for j in range(6):
            t = j * tau / 6
            petal = ball(color, a + 0.026 * cos(t), b + 0.026 * sin(t), c + 0.004, 0.027, 0.014, 0.009, 2)
            petal.rotation_euler.z = t
        ball("d89832", a, b, c + 0.011, 0.016, 0.016, 0.01)


def landing():
    z = WATER + 0.31
    with layer("Jetty") as boards:
        for i in range(8):
            y = 1.55 + i * 0.178
            x = -1.084 + uniform(-0.012, 0.012)
            box(
                choice(("a0603c", "915034", "aa6b47", "9b5938")),
                x,
                y,
                z - 0.061,
                1.846,
                0.173,
                0.122,
                0.019,
                "Oak board",
            )
            for j in range(3):
                b = y + (-1 + j) * 0.044
                grain = [
                    (x - 0.9 + k * 0.15, b + uniform(-0.012, 0.012), z, uniform(0.001, 0.004))
                    for k in range(13)
                ]
                tube(choice(("804328", "bd7546", "874931")), grain, n=5, steps=2, name="Wood grain")
            for dx in (-0.65, 0.833):
                ball("473834", x + dx, y, z + 0.002, 0.016, 0.016, 0.006)
        for x in (-1.49, -0.285):
            box("6e3927", x, 2.14, z - 0.2, 0.158, 1.47, 0.18, 0.018)
        for x, y, h in [(-0.115, 1.77, 0.147), (-0.355, 2.98, 0.189), (-1.96, 2.91, 0.224)]:
            profile("a5683d", (x, y, z), [(-0.56, 0.101), (h - 0.023, 0.101), (h, 0.093)], 16)
            rod("c28b57", (x, y, z + h), (x, y, z + h + 0.003), 0.089, n=18)
            for r in (0.031, 0.063):
                ring("925331", x - 0.012, y, z + h + 0.003, r, 0.0027, 16, 4, (pi / 2, 0, 0))
        turn(boards, -1.05, 2.24, 0.294)
    with layer("Rousseau’s herbarium") as book:
        herbarium(-0.68, 2.222, z)
        turn(book, -0.68, 2.222, 0.271)
    for i in range(26):
        x, y = uniform(-1.76, -0.69), uniform(2.91, 3.64)
        pebble(choice(("86963f", "a4a345", "879638")), x, y, -1.52, 0.34, 0.32, uniform(0.13, 0.24))
        if i % 2 == 0:
            tuft(x, y, -1.363, uniform(0.127, 0.231), GREEN, 5)


def skiff():
    def at(t, offset, h):
        return BOW + LENGTH * t * KEEL + offset * BEAM + Vector((0, 0, h))

    def width(t):
        return 0.02 + 0.489 * sin(pi * t) ** 0.66 + 0.172 * t

    def side(t, sign, h, inset=0):
        r = width(t) * (1 - 0.45 * (1 - h) ** 2)
        return at(t, sign * (r - inset), -0.031 + h * (0.404 + 0.13 * (1 - 2 * t) ** 2))

    def rail(color, sign, h, inset, r):
        tube(color, [side(k / 40, sign, h, inset) for k in range(41)], r, 8)

    for s in (-1, 1):
        for i, color in enumerate(("99522e", "869469", "758969", "87936c", "d5904e")):
            surface(color, 40, 2, lambda u, v, s=s, i=i: side(u, s, (i + v) / 5), "Painted strake", flip=s == 1)
            rail("845335", s, i * 0.2, 0, 0.006)
        surface("885034", 40, 8, lambda u, v, s=s: side(u, s, v, 0.033), "Oak lining", flip=s < 0)
        for j in range(1, 12):
            tube(WOOD, [side(j / 12, s, v / 6, 0.046) for v in range(1, 7)], 0.016, 6)
        rail("e7a564", s, 1, 0.013, 0.035)
        rail("eeb772", s, 0.79, 0, 0.012)
        for t in (0.127, 0.32, 0.55):
            ball("8a4e2a", *side(t, s, 1, 0.015), 0.012, 0.012, 0.041, 1)
    surface(WOOD, 32, 6, lambda u, v: at(u, (v * 2 - 1) * width(u) * 0.73, 0.069), "Floorboards")
    angle = atan2(BEAM.y, BEAM.x)
    for t in (0.147, 0.419, 0.746):
        plank = box("b47549", *at(t, 0, 0.281), 1.89 * width(t), 0.166, 0.05, 0.013, "Thwart")
        plank.rotation_euler.z = angle
    ring("bb7b37", *at(0.296, -width(0.296), 0.429), 0.048, 0.011, 16, 6, (0, 0, angle))
    for i in range(2):
        grip = at(0.149 + 0.079 * i, 0.61, 0.528)
        tip = at(0.312 + 0.079 * i, -0.409, 0.225)
        neck = grip.lerp(tip, 0.506)
        rod(OAK, grip, neck, 0.024, 0.031)
        ball("e3a457", *grip, 0.039)
        paddle = profile(
            "d89351",
            neck,
            [(0, 0.03), (0.12, 0.071), ((tip - neck).length - 0.034, 0.079), ((tip - neck).length, 0.061)],
            10,
        )
        paddle.rotation_euler = (tip - neck).to_track_quat("Z", "Y").to_euler()
        paddle.scale.y = 0.28
        rod("924829", grip.lerp(neck, 0.23), grip.lerp(neck, 0.32), 0.029)


def water_lily(x, y, r, blossom):
    # Split pads with a raised gold-green rim.
    def pad(u, v):
        a = 2.96 + u * 6.03
        d = max(v, 0.007) * r * (1 + 0.056 * sin(3 * a))
        return x + d * cos(a), y + d * sin(a), WATER + 0.006 + v * 0.016 + 0.005 * sin(4 * a) * v

    surface(choice(("a1a83c", "8f9c3e", "96aa4e")), 24, 3, pad, "Lily pad", flip=True)
    ball("315c42", x, y, WATER - 0.018, r * 1.046, r * 1.037, 0.026)
    tube("c0b14d", [pad(i / 24, 1) for i in range(25)], 0.005, 5)
    if blossom:
        a, b = x + 0.33 * r, y - 0.226 * r
        for i in range(12):
            t = i * 2.4
            size = r * (0.67 + 0.29 * (i > 4))
            bud(
                blossom,
                (a, b, WATER + 0.019),
                (a + size * cos(t), b + size * sin(t), WATER + size * (1.18 if i < 5 else 0.59)),
                size * 0.56,
                0.63,
                6,
            )
        ball("ffb334", a, b, WATER + 0.074, 0.038)


def shallows():
    for x, y, r, color in [
        (0.20, 4.22, 0.184, None),
        (0.031, 4.1, 0.141, "fff5d8"),
        (0.76, 4.56, 0.17, None),
        (1.14, 4.98, 0.168, "ffad82"),
        (1.4, 5.19, 0.195, None),
        (1.737, 5.61, 0.206, "fff0ce"),
        (1.27, 5.85, 0.212, None),
        (1.95, 6.22, 0.167, None),
        (2.44, 6.82, 0.155, "ffb390"),
    ]:
        water_lily(x, y, r, color)
    for i in range(30):
        x, y = uniform(1.68, 2.97), uniform(4.25, 4.56)
        d = uniform(-0.34, 0.34)
        bud(
            choice(GREEN),
            (x, y, WATER - 0.123),
            (x + d, y + 0.043, WATER + uniform(0.153, 0.593)),
            0.107,
            0.52,
            6,
        )
    for x, lean, h in [(1.911, -0.201, 1.04), (1.936, -0.038, 1.19), (1.986, 0.12, 0.96), (2.41, 0.061, 1.12)]:
        stem = Vector((x, 4.176, WATER))
        axis = Vector((lean, 0, h))
        rod("85913b", stem, stem + axis, 0.018, 0.009)
        rod("b46431", stem + axis * 0.718, stem + axis * 0.946, 0.041, 0.041)
        for t in (0.718, 0.946):
            ball("b46431", *(stem + axis * t), 0.042)
    for i in range(96):
        x = uniform(-0.18, 1.95)
        y = 1.84 + 0.344 * x + uniform(-0.093, 0.224)
        r = uniform(0.061, 0.188)
        pebble(choice(STONE), x, y, WATER - 0.038, r, r * 0.96, r * 0.78, 0.065, 3 if r > 0.131 else 2)
    for i in range(12):
        x = uniform(-0.17, 1.55)
        tuft(x, 1.82 + 0.186 * x, WATER - 0.022, uniform(0.093, 0.208), GREEN, 4)
    for i in range(8):
        x = -0.769 - i * 0.087
        tuft(x, 1.602, -1.281, uniform(0.12, 0.22), OLIVE, 4)
    for x, y in [(-1.137, 3.03), (-1.454, 3.12), (-0.79, 3.16)]:
        tuft(x, y, -1.32, 0.284, GREEN)
        wildflowers(x, y, -1.29, 0.202, ("fff0b8", "de6d88", "f3989d"), 3)


def build():
    sky("edf0ff", 0.52)
    light("ffe0ae", 4.74, (-7, -3.1, 5.4), 0.136, (1, 5, 0), True)
    with layer("Jura foothills"):
        jura()
    with layer("The island"):
        orchard()
        priory()
    with layer("Late afternoon on Lake Biel"):
        lake()
    with layer("Weeping willow"):
        willow()
    with layer("The landing"):
        landing()
    with layer("Rowboat and sculls"):
        skiff()
    with layer("Lily pads and reeds"):
        shallows()
