"""Machiavelli. A sealed dispatch on a loggia overlooking the roofs of Florence."""

from math import cos, pi, sin
from random import choice, uniform

from landscape import bud, cloud, crown, cypress, planter, ridge
from studio import (
    arc,
    arched,
    ball,
    box,
    horizon,
    layer,
    light,
    mesh,
    profile,
    relief,
    ring,
    rod,
    sky,
    surface,
    tube,
    turn,
)

HAZE = (9, 0.016, "e8be96")
FILL = 0.6
STONE = "edc196"
IVORY = "ffedcd"
MARBLE = "ede4cf"
INLAY = "64867b"
GLASS = "45353a"
TERRA = "c35533"
GOLD = "ffc259"
GREEN = ("778141", "899244", "6b773a", "565d36")


def cupola(x, y, z, r, h, full=True):
    # Eight clay gores, with a marble rib over each seam.
    def radius(t):
        return r * (1 - 0.94 * t**1.8) ** 0.61

    sections = [(i * h / 16, radius(i / 16)) for i in range(17)]
    spin = pi / 8 - 0.19
    for i in range(8):
        a, b = i * pi / 4 + spin, (i + 1) * pi / 4 + spin

        # Interior vertices sample the sun between the terracotta seams.
        def panel(u, v, a=a, b=b):
            s = radius(v)
            return (x + s * ((1 - u) * cos(a) + u * cos(b)), y + s * ((1 - u) * sin(a) + u * sin(b)), z + h * v)

        surface("fa713e" if full else TERRA, 24 if full else 4, 48 if full else 10, panel, "Terracotta")
        path = [(x + s * cos(a), y + s * sin(a), z + height) for height, s in sections]
        tube(IVORY if full else "df7044", path, r * (0.032 if full else 0.023), 10)
        if full:
            for k in range(1, 8):
                dx = cos(a) + (cos(b) - cos(a)) * k / 8
                dy = sin(a) + (sin(b) - sin(a)) * k / 8
                tube("a5472c", [(x + s * dx, y + s * dy, z + v) for v, s in sections], 0.008, 4)
    if not full:
        return
    for height, s in sections[1:-1]:
        ring("ac482e", x, y, z + height, s, 0.009, 8, 4, (pi / 2, 0, spin))
    for a in [i * pi / 4 - 0.19 for i in range(8)]:
        u, v = sin(a), -cos(a)
        dx, dy = x + r * u * cos(pi / 8), y + r * v * cos(pi / 8)
        rod(GLASS, (dx, dy, z - 0.62), (dx + u * 0.024, dy + v * 0.024, z - 0.62), 0.218, n=20)
        for width, color in [(0.236, STONE), (0.29, INLAY)]:
            ring(color, dx, dy, z - 0.62, width, 0.031, 24, 6, (0, 0, a))
        for k in range(-3, 4):
            arched(
                "a4765c", dx - v * k * 0.17, dy + u * k * 0.17, z - 0.24, 0.11, 0.16, 0.03, steps=6
            ).rotation_euler.z = a
        px, py = x + r * sin(a + pi / 8), y - r * cos(a + pi / 8)
        rod(IVORY, (px, py, z - 1.62), (px, py, z), 0.066)
    for dz, extent, color, height in [
        (-2.6, r, MARBLE, 2.6),
        (-1.08, r + 0.026, INLAY, 0.049),
        (-0.969, r + 0.05, STONE, 0.079),
        (-0.322, r + 0.035, INLAY, 0.038),
        (-0.27, r + 0.028, STONE, 0.052),
        (-0.038, r + 0.062, IVORY, 0.096),
    ]:
        profile(color, (x, y, z + dz), [(0, extent), (height, extent)], 8, False).rotation_euler.z = spin
    # The open lantern rises from a ring of buttresses.
    top = z + h
    profile(IVORY, (x, y, top), [(0, 0.48), (0.08, 0.47), (0.13, 0.38)], 16)
    profile("796353", (x, y, top), [(0.091, 0.25), (0.7, 0.25)])
    for i in range(8):
        a = i * pi / 4 + spin
        u, v = cos(a), sin(a)
        rod(
            IVORY,
            (x + 0.37 * u, y + 0.37 * v, top + 0.081),
            (x + 0.303 * u, y + 0.303 * v, top + 0.76),
            0.077,
            0.055,
        )
        ball(STONE, x + 0.303 * u, y + 0.303 * v, top + 0.82, 0.058)
    profile(IVORY, (x, y, top), [(0.67, 0.38), (0.77, 0.39), (0.81, 0.32), (1.17, 0.051)], 8)
    ball(GOLD, x, y, top + 1.23, 0.126, level=3)
    rod(GOLD, (x, y, top + 1.3), (x, y, top + 1.46), 0.018)


def cathedral():
    cupola(5.18, 15.65, 2.55, 1.79, 2.08)
    for x, y, z in [(4.06, 14, 0.827), (5.03, 13.81, 1), (6.24, 14.45, 0.87)]:
        cupola(x, y, z, 0.63, 0.623, False)
        profile(MARBLE, (x, y, z), [(-2, 0.591), (0, 0.591)], 8, False)
        for a in [-1, -0.22, 0.56]:
            arched(INLAY, x + 0.54 * sin(a), y - 0.54 * cos(a), z - 1, 0.21, 0.84, 0.041).rotation_euler.z = a
    box(MARBLE, 2.67, 15.2, -0.442, 4.97, 1.92, 3)
    relief(TERRA, 2.67, 15.21, 1.058, [(-2.58, -0.04), (2.58, -0.04), (2.27, 0.31), (-2.17, 0.31)], 2.1)
    for i in range(8):
        x = 0.51 + 0.54 * i
        ring(INLAY, x, 14.24, 0.635, 0.149, 0.032, 18)
        arched(GLASS, x, 14.239, -0.86, 0.214, 0.978, 0.028)
        box("b47b6b", x - 0.265, 14.21, 0.11, 0.054, 0.122, 1.81)
    for z in (0.268, 0.32, 0.946):
        box(INLAY, 2.67, 14.206, z, 4.99, 0.11, 0.038)


def campanile(x, y):
    # Giotto's square tower, marble tracery on the two visible sides.
    box(MARBLE, x, y, 1.5, 0.899, 0.899, 4.83, 0.016)
    for z in (0.18, 1.07, 1.924, 2.77, 3.77):
        box(INLAY, x, y, z, 0.96, 0.96, 0.058)
        box(IVORY, x, y, z + 0.053, 0.991, 0.991, 0.065)
    for a in (0, -pi / 2):
        for u in (-0.371, 0.371):
            box(
                "ce9480",
                x + u * cos(a) + 0.451 * sin(a),
                y + u * sin(a) - 0.451 * cos(a),
                2.02,
                0.049,
                0.032,
                3.555,
            ).rotation_euler.z = a
        for z in (0.31, 1.212, 2.066, 2.903):
            for u in (-0.134, 0.134):
                for w, d, h, c in ((0.245, 0.452, 0.602, "bd8268"), (0.164, 0.47, 0.529, GLASS)):
                    arched(
                        c,
                        x + u * cos(a) + d * sin(a),
                        y + u * sin(a) - d * cos(a),
                        z,
                        w,
                        h + (0.159 if z > 2.8 else 0),
                        0.034,
                        steps=8,
                    ).rotation_euler.z = a
    box(STONE, x, y, 3.967, 1.11, 1.11, 0.155, 0.021)
    rod(TERRA, (x, y, 4.045), (x, y, 4.24), 0.73, 0.065, 4, False).rotation_euler.z = pi / 4
    rod("745446", (x, y, 4.176), (x, y, 4.61), 0.015)


def palazzo(x, y):
    for base, width, h in [(-2, 2.26, 3.23), (1.204, 0.65, 1.52), (2.697, 0.521, 0.768)]:
        box("b47c55", x, y, base + h / 2, width, width, h)
        top = base + h
        box("cd8a59", x, y, top, width + 0.19, width + 0.19, 0.219)
        for i in range(round(width / 0.2) + 1):
            px = x + width * (i / round(width / 0.2) - 0.5)
            box("c98550", px, y - width / 2, top + 0.143, 0.115, 0.176, 0.203)
            rod(
                "955938",
                (px, y - width / 2, top - 0.397),
                (px, y - width / 2 - 0.072, top - 0.105),
                0.04,
                0.077,
                6,
            )
    for i in range(7):
        arched(GLASS, x + (i - 3) * 0.284, y - 1.131, 0.5, 0.121, 0.316, 0.04)
    arched(GLASS, x, y - 0.266, 2.866, 0.242, 0.445, 0.051)
    rod("866044", (x, y, 3.538), (x, y, 4.016), 0.403, 0.01, 4, False).rotation_euler.z = pi / 4
    ball(GOLD, x, y, 4.036, 0.055)


def house(x, y, z, w):
    # Rows of barrel tile converge at the ridge of a hipped roof.
    ochre = choice(("edb86e", "f2c286", "d78b58", "d59b6c", "ffd6a4"))
    tile = choice(("bb5430", "d96941", "bd6043", "a84731"))
    d, h = 0.32 * w, 0.169 * w
    box(ochre, x, y, z - 1.02, w, 2 * d, 2.04, 0.016)
    base = [(x + a * w * 0.535, y + b * d * 1.106, z) for a, b in [(-1, -1), (1, -1), (1, 1), (-1, 1)]]
    ridge = [(x + a * w * 0.25, y, z + h) for a in (-1, 1)]
    mesh(tile, base + ridge, [(0, 1, 5, 4), (1, 2, 5), (2, 3, 4, 5), (3, 0, 4)], "Roof")
    for k, start in enumerate(base):
        rod(tile, start, ridge[0 if k in (0, 3) else 1], 0.023, n=7)
        rod(tile, start, base[(k + 1) % 4], 0.019, n=6)
    rod(tile, *ridge, 0.029, n=8)
    if y < 10:
        for k in range(1, 15):
            u = (k / 15 - 0.5) * w * 1.07
            t = min(1, (0.535 * w - abs(u)) / (0.285 * w))
            rod(tile, (x + u, y - d * 1.106, z), (x + u, y - d * 1.106 * (1 - t), z + h * t), 0.021, n=6)
    if uniform(0, 1) > 0.24:
        px = x + choice((-1, 1)) * w * 0.32
        box(ochre, px, y, z + 0.184, 0.136, 0.135, 0.351, 0.01)
        box(tile, px, y, z + 0.36, 0.177, 0.176, 0.054, 0.008)
        box("874928", px, y - 0.069, z + 0.295, 0.075, 0.02, 0.041)
    for k in (-1, 0, 1):
        u = x + k * w * 0.283
        glass = choice(("634939", "795336", "*fda344/0.95", "*ffcd73/0.94"))
        box(glass, u, y - d, z - 0.271, 0.128, 0.042, 0.23, 0.005)
        box(STONE, u, y - d, z - 0.394, 0.171, 0.09, 0.031)
        if y < 12:
            for sign in (-1, 1):
                box("676038", u + sign * 0.102, y - d - 0.019, z - 0.271, 0.057, 0.046, 0.22, 0.006)
            box("70432e", u, y - d - 0.023, z - 0.27, 0.01, 0.013, 0.221)
            box("70432e", u, y - d - 0.023, z - 0.27, 0.129, 0.013, 0.01)
            box("fff0cc", u, y - d - 0.035, z - 0.131, 0.184, 0.061, 0.035, 0.006)
            box("73402e", u, y - d, z - 0.791, 0.138, 0.062, 0.239, 0.008)
            box(STONE, u, y - d - 0.035, z - 0.922, 0.197, 0.109, 0.034, 0.006)
    if y < 10:
        for i in range(7):
            for sign in (-1, 1):
                box(
                    STONE,
                    x + (w / 2 - 0.035) * sign,
                    y - d,
                    z - 0.094 - i * 0.136,
                    0.095 if i % 2 else 0.138,
                    0.051,
                    0.122,
                    0.008,
                )


def hills():
    horizon(52, [(-0.12, "ffd092"), (0.144, "ffce98"), (0.25, "f4cebf"), (0.404, "aac5eb"), (0.59, "779fd9")])
    for x, y, z, size in [(-6.41, 34, 13.78, 9.5), (3.31, 32, 11.47, 4.39), (15.2, 35, 15.65, 4.82)]:
        cloud(x, y, z, size, "ffe5cf")
    for i, color in enumerate(("908d7a", "8a8b57", "868841")):
        y = 37 - i * 6
        peaks = [(j * 8, uniform(4.62, 8.71), uniform(1.24, 2.53)) for j in range(-4, 5)]
        ridge(color, y, y * (0.101 - i * 0.047), 32, peaks)
    for _ in range(50):
        x, y = uniform(-15, 15), uniform(19.9, 23.2)
        z = 2.009 + 0.39 * sin(x * 0.941)
        cypress(x, y, z - 1.34, uniform(1.34, 2.54), choice(GREEN))
        crown(x - 0.47, y, z - 0.63, 0.774, GREEN, 1)


def loggia():
    x, y = -1.36, 3.05
    profile(
        STONE,
        (x, y, 0),
        [
            (-1.8, 0.216),
            (-0.8, 0.21),
            (0.646, 0.189),
            (0.66, 0.23),
            (0.714, 0.23),
            (0.727, 0.205),
            (0.922, 0.278),
            (0.95, 0.293),
        ],
        32,
    )
    box(STONE, x, y, 0.998, 0.652, 0.629, 0.129, 0.039)
    for sign in (-1, 1):
        path = []
        for k in range(43):
            a = 2.62 * pi * k / 42
            r = 0.116 - 0.101 * k / 42
            path.append((x + sign * (0.174 + r * sin(a)), y - 0.211, 0.839 - r * cos(a)))
        tube(STONE, path, 0.03, 8)
    for a, b, d in [(1.06, 1.63, 0.47), (1.011, 1.11, 0.552), (1.18, 1.226, 0.584)]:
        arc(STONE, -0.072, y, 1.041, a, b, d, pi / 2, pi, 32, 0.02)
    box(STONE, 0, 2.62, -1.03, 5.6, 0.695, 0.155, 0.032)
    box("d19b71", 0, 2.62, -1.146, 5.58, 0.513, 0.096, 0.016)
    for i in range(-6, 7):
        profile(
            STONE,
            (i * 0.361, 2.585, -1.189),
            [
                (-0.756, 0.075),
                (-0.39, 0.14),
                (-0.336, 0.14),
                (-0.28, 0.127),
                (-0.175, 0.075),
                (-0.113, 0.072),
                (-0.099, 0.103),
                (-0.066, 0.11),
                (-0.049, 0.134),
                (0, 0.142),
            ],
            16,
        )
    planter(-1.074, 2.592, -0.953, 0.218, 0.341, "c16235")
    for i in range(21):
        angle = i * 2.4
        u, v = 0.175 * cos(angle), 0.148 * sin(angle)
        size = uniform(0.186, 0.459)
        rod(
            "859049",
            (-1.074 + u / 2, 2.59 + v / 2, -0.639),
            (-1.074 + 1.31 * u, 2.59 + 1.31 * v, size - 0.586),
            0.009,
            0.005,
            n=5,
        )
        for j in range(5):
            ax, ay = -1.074 + u * (0.55 + j / 7), 2.59 + v * (0.55 + j / 7)
            z = -0.633 + size * j / 5
            bud(choice(GREEN), (ax, ay, z), (ax + u / 5 + 0.039 * (-1) ** j, ay + v / 5, z + 0.14), 0.038)
        if i % 3 == 0:
            ball("ceb0df", ax + u / 5, ay + v / 5, z + 0.124, 0.021)


def dispatch():
    # The folded envelope, red wax impression and a feather cut for writing.
    x, y, z = 0.733, 2.598, -0.925
    angle = -0.16

    def on_paper(u, v, w):
        return x + u * cos(angle) - v * sin(angle), y + u * sin(angle) + v * cos(angle), z + w

    box("ffecbb", x, y, z - 0.013, 0.704, 0.444, 0.029, 0.012).rotation_euler.z = angle
    corners = [on_paper(i * 0.346, j * 0.216, 0.001) for i, j in [(-1, -1), (1, -1), (1, 1), (-1, 1)]]
    center = on_paper(0, -0.041, 0.011)
    mesh("ffe6b2", [corners[2], corners[3], center], [(0, 1, 2)], "Fold")
    for i, end in enumerate(corners):
        rod("cf9054", end, center, 0.0038 if i < 2 else 0.006, n=6)
    a, b, c = center
    profile("9b2215", center, [(-0.011, 0.078), (0.006, 0.08), (0.021, 0.069), (0.02, 0.053)], 24)
    ring("dc3522", a, b, c + 0.022, 0.047, 0.009, 20, 6, (pi / 2, 0, 0))
    for i in range(3):
        rod("ed6441", (a, b - 0.022, c + 0.025), (a + (i - 1) * 0.021, b + 0.025, c + 0.025), 0.004, 0.008)

    def feather(t, s=0):
        angle = pi * t
        v = 0.077 * max(0, sin(angle)) ** 0.78
        return (
            0.851 + t * 0.394 - s * v * 0.64,
            2.565 + t * 0.186 + 0.032 * abs(s) * sin(angle),
            -0.875 + t * 0.271 + sin(angle) * 0.048 + s * v * 0.85,
        )

    surface("fff1cd", 22, 8, lambda t, s: feather(t, 2 * s - 1), "Goose feather")
    tube("f1c074", [(0.788, 2.509, -0.913)] + [feather(i / 15) for i in range(16)], 0.008, 8)
    rod(GOLD, (0.776, 2.499, -0.924), feather(0), 0.005, 0.016)


def build():
    sky("fff0ec", 0.57)
    light("ffcf90", 4.176, (-8, 2.1, 5.31), 0.132, (0, 5, 0), True)
    light("fceddc", 0.87, (4, -4, 4), 0.33, (0, 6, 0), True)
    with layer("Hills of Tuscany"):
        hills()
    with layer("Santa Maria del Fiore"):
        cathedral()
        campanile(2.18, 13.1)
    with layer("Palazzo Vecchio"):
        palazzo(-4.48, 16.88)
    with layer("The city"):
        for row, (y, z, w) in enumerate(
            [
                (17.8, 1.026, 1.476),
                (12.22, 0.094, 1.622),
                (9.816, -0.275, 1.73),
                (7.37, -0.788, 1.689),
                (5.27, -1.278, 1.594),
            ]
        ):
            count = round(0.67 * y / w)
            for i in range(-count, count + 1):
                u, v = (i + 0.336 * (row % 2) - 0.132) * w, y + uniform(-0.34, 0.34)
                with layer("Townhouse") as group:
                    house(u, v, z + uniform(-0.294, 0.297), w * 0.934)
                turn(group, u, v, uniform(-0.43, 0.43))
        profile(
            "56632d",
            (-2.72, 7.565, -2.88),
            [(0, 0.23), (1, 0.388), (2.3, 0.347), (4.37, 0.125), (4.79, 0.025)],
            16,
        )
    with layer("Loggia"):
        loggia()
    with layer("A letter to the prince"):
        dispatch()
