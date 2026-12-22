"""A stoa on the near hillside, looking across the city towards the Acropolis."""

from math import cos, sin, tau
from random import choice, uniform

from props import cloud, hills
from studio import ball, box, horizon, light, mesh, profile, ring, rod, sculta, sky

MARBLE = "f8e8c8"


def column(x, y):
    box(MARBLE, x, y, -1.34, 0.88, 0.88, 0.15, 0.02)
    profile(
        "e6c18c",
        (x, y, -1.265),
        [
            (0, 0.356),
            (0.055, 0.376),
            (0.09, 0.31),
            (0.126, 0.29),
            (0.151, 0.33),
            (0.211, 0.34),
            (0.22, 0.276),
        ],
        n=32,
    )
    points, faces = [], []
    for z, r in ((-1.045, 0.28), (1.01, 0.235)):
        for i in range(64):
            angle = tau * i / 64
            f = r * (1 if i % 4 == 0 else 0.936 if i % 2 else 0.92)
            points.append((x + cos(angle) * f, y + sin(angle) * f, z))
    for i in range(64):
        j = (i + 1) % 64
        faces.append((i, j, 64 + j, 64 + i))
    mesh(MARBLE, points, faces, "Fluted marble")
    profile(
        MARBLE,
        (x, y, 0.965),
        [(0, 0.24), (0.035, 0.263), (0.056, 0.238), (0.158, 0.32), (0.19, 0.346)],
        n=32,
    )
    box("e3bd86", x, y, 1.215, 0.86, 0.75, 0.14, 0.022)
    for side in (-1, 1):
        a = x + 0.338 * side
        rod(MARBLE, (a, y - 0.39, 1.15), (a, y + 0.39, 1.15), 0.142, n=24)
        ring("cd9f65", a, y - 0.4, 1.15, 0.098, 0.016, n=24)
        ring("ecd2a6", a, y - 0.407, 1.15, 0.06, 0.025, n=18)
    box(MARBLE, x, y, 1.33, 1.02, 0.88, 0.12, 0.02)


def temple(x, y, z):
    for i in range(3):
        box("fae4c0", x, y, z + 0.08 * i, 5.52 - 0.21 * i, 3.5 - 0.21 * i, 0.099)
    box("bc8c61", x, y + 0.48, z + 1.15, 3.77, 1.05, 1.89)
    for j in range(8):
        a = x + (j - 3.5) * 0.61
        rod(MARBLE, (a, y - 1.21, z + 0.201), (a, y - 1.21, z + 1.97), 0.179, 0.124, n=10)
        box("fff4d8", a, y - 1.21, z + 1.96, 0.395, 0.38, 0.14)
        for b in (-0.81, -0.17, 0.48, 1.1):
            if j in (0, 7):
                rod("ffe4b5", (a, y + b, z + 0.19), (a, y + b, z + 2), 0.167, 0.134, n=8)
    box("f7c788", x, y, z + 2.17, 4.94, 3.2, 0.32)
    box("f6ebcc", x, y, z + 2.365, 5.19, 3.34, 0.115)
    for i in range(15):
        box("e6bc88", x + (i - 7) * 0.317, y - 1.65, z + 2.16, 0.119, 0.107, 0.26)
    mesh(
        "e0b181",
        [(x - 2.5, y - 1.58, z + 2.39), (x + 2.5, y - 1.58, z + 2.39), (x, y - 1.58, z + 3.07)],
        [(0, 1, 2)],
        "Pediment",
    )
    for side in (-1, 1):
        box("ffe7c1", x + side * 1.29, y, z + 2.754, 2.76, 3.35, 0.14).rotation_euler.y = side * 0.253


def build():
    sky("c6e1ff", 0.67)
    light("ffe2b2", 3.0, (5, 0, 7), 0.13, (0, 3, 0), True)
    horizon(40, [(-0.14, "ffd7b0"), (0.015, "ffe0ad"), (0.22, "70c9ed"), (0.6, "387bc0")])
    hills(33, 2.4, 2.2, "*acbbca/1")
    hills(26, 0.73, 2.56, "*8aa6ac/1")
    for x, z, w in [(-1.5, 6, 6), (-10.8, 10.5, 4.7), (7, 10.7, 6), (17, 7.4, 5)]:
        cloud(x, 28, z, w)
    box("70a288", 0, 15, -1.09, 54, 19.8, 0.42)
    ball("b5917a", 5.45, 17.95, -1.28, 6.9, 4.22, 3.38, 2, False)
    for i in range(30):
        x = uniform(0.25, 12.5)
        d = abs(x - 5.22)
        ball(
            choice(("cb936f", "deac78", "dbc39e", "c99a71")),
            x,
            uniform(15.4, 17.42),
            0.04 - 0.39 * d,
            uniform(1.2, 2.4),
            2.15,
            uniform(1.9, 2.44),
            2,
            False,
        )
    box("d4a27d", 5.47, 17.95, 0.54, 6.12, 4.14, 3.08)
    box("eac088", 5.47, 17.95, 2.05, 6.26, 4.27, 0.18)
    temple(5.68, 18.16, 2.15)
    for i in range(39):
        a, y = uniform(-6, 12.5), uniform(10.1, 12.4)
        h = uniform(0.44, 1.33)
        box(choice(("f2c181", "ffe0a1", "ffe8c5")), a, y, h / 2 - 0.84, 0.83, 0.7, h)
        box("c46541", a, y, h - 0.79, 0.92, 0.84, 0.12)
        box("99533b", a - 0.13, y - 0.355, h - 1.21, 0.132, 0.025, 0.24)
    for i in range(15):
        x, y, h = uniform(-5.1, 6.7), uniform(6.1, 8.8), uniform(1.09, 2.74)
        if x / y > 0.202 and x / y < 0.45:
            h *= 0.61
        rod("674537", (x, y, -1.32), (x, y, -0.11), 0.079)
        ball(
            choice(("295e52", "457052", "497b52")), x, y, -1.24 + 0.63 * h, 0.237, 0.234, h * 0.58, 2, False
        )
    for x in (-2.32, 3.61):
        ball("34614b", x, 8.55, 0.01, 0.27, 0.29, 1.33, 2, False)
    box("e1a979", 0, 2, -1.57, 12, 6, 0.25)
    box("c2926d", 0, 5.045, -1.14, 13, 0.32, 0.63)
    for i in range(-8, 9):
        box("f7c890", 0.72 * i, 4.875, -1.14, 0.69, 0.082, 0.64, 0.012)
    for i in range(7):
        for j in range(3):
            box(
                choice(("ffe6c0", "ebccab", "fde1be")),
                i * 1.47 - 4.41,
                1.7 + j * 1.39,
                -1.46,
                1.458,
                1.38,
                0.086,
            )
    box("ffe0a5", 0, 4.96, -0.79, 13, 0.38, 0.19, 0.015)
    for x in [-4.22, -1.34, 2.36, 4.42]:
        column(x, 3.49)
    box("f1c794", 0, 3.49, 1.54, 13, 1.1, 0.31, 0.019)
    box("fff4d6", 0, 3.48, 1.77, 13, 1.28, 0.19, 0.023)
    for i in range(43):
        box("f3d6a9", (i - 21) * 0.245, 3, 1.475, 0.125, 0.227, 0.16, 0.009)
    sculta("amphora", "b95425", (-1.03, 2.78, -1.409))
    for s in (-1, 1):
        ring("803b22", -1.03 + s * 0.175, 2.78, -0.85, 0.09, 0.024, n=16)
    for z, r in [(-1.15, 0.221), (-0.966, 0.24), (-0.91, 0.224)]:
        rod("492831", (-1.03, 2.78, z), (-1.03, 2.78, z + 0.031), r, n=28)
