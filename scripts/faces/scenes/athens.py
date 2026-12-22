"""Socrates. The Acropolis above a sunlit sea of terracotta roofs."""

from math import cos, pi, sin, tau
from random import choice, uniform

import bpy
from mathutils import Matrix

from landscape import bud, cloud, crown, cypress, pebble, ridge
from studio import (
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
    sculta,
    sky,
    tube,
)

MARBLE = "ffebcd"
STONE = ("e1b689", "cda884", "f5cea6", "d5b192", "c6a384")
TILES = ("c95c35", "b95a3b", "d56e41", "cd734b", "c9633a")
HAZE = (8, 0.0073, "ede6d9")


def column(x, y):
    base = -1.467
    box(MARBLE, x, y, base + 0.05, 0.834, 0.854, 0.1, 0.022)
    profile(
        "f1d4ad",
        (x, y, base + 0.092),
        [
            (0, 0.389),
            (0.039, 0.401),
            (0.096, 0.38),
            (0.132, 0.319),
            (0.147, 0.354),
            (0.183, 0.359),
            (0.21, 0.333),
            (0.23, 0.311),
        ],
        n=48,
    )
    # Concave flutes and narrow joints between the drums.
    for section in range(3):
        points, faces = [], []
        n = 144
        for t in (0, 0.014, 0.986, 1):
            z = (section + t) / 3
            for i in range(n):
                angle = tau * i / n
                r = (0.31 - 0.044 * z) * (0.974 + 0.026 * cos(angle * 24))
                if t in (0, 1):
                    r *= 0.98
                points.append((x + r * cos(angle), y + r * sin(angle), -1.15 + 2.137 * z))
        for j in range(3):
            for i in range(n):
                a, b = n * j + i, n * j + (i + 1) % n
                faces.append((a, b, b + n, a + n))
        mesh(MARBLE, points, faces, "Fluted drum", True)
    profile(
        "f5dfb9",
        (x, y, 0.97),
        [
            (0, 0.269),
            (0.027, 0.281),
            (0.057, 0.284),
            (0.086, 0.264),
            (0.245, 0.307),
            (0.267, 0.33),
            (0.288, 0.349),
            (0.334, 0.344),
        ],
        n=44,
    )
    for j in range(18):
        a = tau * j / 18
        bud(
            "f7e2c3",
            (x + 0.277 * cos(a), y + 0.277 * sin(a), 1.059),
            (x + 0.324 * cos(a), y + 0.324 * sin(a), 1.216),
            0.066,
        )
    box("e7c19a", x, y, 1.365, 0.954, 0.771, 0.207, 0.051)
    for j in range(-5, 6):
        ball(MARBLE, x + 0.072 * j, y - 0.387, 1.356, 0.035, 0.059, 0.076)
    # Spiral volutes on the Ionic capital.
    for side in [-1, 1]:
        a = x + side * 0.352
        rod("f1d5ae", (a, y - 0.43, 1.365), (a, y + 0.401, 1.365), 0.202, n=40)
        points = []
        for k in range(64):
            t = k / 63
            r = 0.013 + 0.181 * t
            angle = 1.589 + tau * 2.078 * (1 - t)
            points.append((a + side * r * cos(angle), y - 0.435, 1.365 + r * sin(angle)))
        tube("ffedce", points, 0.023, n=10)
        ball("fcdfb2", a, y - 0.462, 1.365, 0.031)
    box("f6d9b1", x, y, 1.589, 1.09, 0.889, 0.091, 0.019)
    for i in range(-7, 8):
        box(MARBLE, x + i * 0.067, y - 0.44, 1.627, 0.062, 0.058, 0.061, 0.013)


def vessel(x, y, z):
    sculta("amphora", "c36a36", (x, y, z))
    for s in (-1, 1):
        tube(
            "be592a",
            [
                (x + 0.113 * s, y, z + 0.67),
                (x + 0.21 * s, y, z + 0.661),
                (x + 0.243 * s, y, z + 0.574),
                (x + 0.212 * s, y, z + 0.461),
            ],
            0.023,
            10,
            5,
        )
    for h, r in [
        (0.064, 0.108),
        (0.209, 0.197),
        (0.242, 0.211),
        (0.401, 0.239),
        (0.474, 0.233),
        (0.545, 0.196),
        (0.72, 0.119),
    ]:
        ring("703523", x, y, z + h, r, 0.007, 42, 5, (pi / 2, 0, 0))
    for k in range(16):
        pts = []
        for a, b in [(0, 0), (0, 1), (0.8, 1), (0.8, 0.36), (0.39, 0.36), (0.39, 0.65)]:
            t = tau * (k + a) / 16
            r = 0.241 - 0.004 * b
            pts.append((x + cos(t) * r, y + sin(t) * r, z + 0.407 + b * 0.061))
        tube("783922", pts, 0.0065, 5)


def temple(x, y, z, s=1):
    for i in range(3):
        box("fae4c0", x, y, z + s * 0.071 * i, (5.57 - 0.209 * i) * s, (3.54 - 0.21 * i) * s, 0.093 * s, 0.01)
    box("9f745b", x, y + 0.077, z + 1.022 * s, 3.793 * s, 1.68 * s, 1.711 * s)
    for i in range(12):
        a = x + (i - 5.5) * s * 0.421
        for b in [-1.302, -0.884, -0.44, 0, 0.44, 0.884, 1.302] if i in (0, 11) else [-1.302]:
            c = y + b * s
            rod(MARBLE, (a, c, z + 0.199 * s), (a, c, z + 1.763 * s), s * 0.142, s * 0.115, n=12)
            box("ffe3ba", a, c, z + 1.742 * s, 0.347 * s, 0.346 * s, 0.132 * s, 0.012)
    box("e7b784", x, y, z + 1.907 * s, 5.052 * s, 3.116 * s, 0.25 * s)
    box("ffecce", x, y, z + 2.089 * s, 5.213 * s, 3.367 * s, 0.129 * s)
    for i in range(23):
        box("ffe2b9", x + (i - 11) * s * 0.215, y - 1.582 * s, z + 1.929 * s, 0.126 * s, 0.109 * s, 0.244 * s)
    relief("efb47c", x, y, z + s * 2.107, [(-2.59 * s, 0), (2.59 * s, 0), (0, 0.087 * s)], s * 3.201)
    # Pitched end seen in perspective from the stoa.
    for k in [-1, 1]:
        box("dd814b", x, y + k * 0.824 * s, z + 2.32 * s, 5.296 * s, 1.758 * s, 0.103 * s).rotation_euler.x = (
            -k * 0.27
        )
        box(
            "ffe0af", x - 2.62 * s, y + k * 0.824 * s, z + 2.32 * s, 0.122 * s, 1.802 * s, 0.127 * s
        ).rotation_euler.x = -k * 0.27
    cap = relief("edc49c", x, y, z + 2.136 * s, [(-1.615 * s, 0), (1.615 * s, 0), (0, 0.423 * s)], 5.138 * s)
    cap.rotation_euler.z = pi / 2
    for i in range(18):
        rod(
            "e99a59",
            (x + (i - 8.5) * 0.287 * s, y, z + 2.573 * s),
            (x + (i - 8.5) * 0.287 * s, y - 1.714 * s, z + 2.127 * s),
            0.034 * s,
            n=6,
        )
    for k in [-1, 1]:
        ball("ffdf96", x + k * 2.561 * s, y, z + 2.649 * s, 0.086 * s)


def acropolis():
    box("cda07a", 8.716, 25.218, -3.918, 11.225, 5.538, 2.94, 0.049)
    for i in range(11):
        box("d5b08a", 3.676 + i * 0.965, 22.477, -3.576, 0.922, 0.218, 2.35, 0.033)
    for i in range(26):
        x = uniform(0.28, 14.994)
        z = -5.869 + min(2.368, x * 0.449) + uniform(-0.656, 0.063)
        pebble(
            choice(STONE),
            x,
            uniform(21.281, 22.408),
            z,
            uniform(0.87, 1.636),
            1.395,
            uniform(0.86, 1.231),
            0.269,
            3,
        )
    box("f7ca94", 8.716, 25.218, -2.466, 11.301, 5.611, 0.226, 0.013)
    temple(8.752, 24.691, -2.329, 0.881)
    temple(4.822, 24.411, -2.388, 0.504)
    for i in range(11):
        box("e1c098", 2.963, 20.876 + i * 0.169, -3.792 + i * 0.121, 1.294, 0.199, 0.151)
    for k in [-1, 1]:
        box("ddb68c", 2.964 + k * 0.735, 21.7, -3.069, 0.203, 1.975, 1.428)
        box("efd2a5", 2.964 + k * 0.731, 22.529, -2.219, 0.216, 0.226, 0.317)


def roof(x, y, z, w, d, depth):
    color = choice(TILES)
    wall = choice(("f2cfa3", "f4d6b0", "fae5c3", "fff1cf"))
    box(wall, x, y, z - 0.86, w, d, 1.723, 0.016)
    front = y - d / 2
    for side in [-1, 1]:
        box("79422a", x + w * 0.212 * side, front, z - 0.311, w * 0.098, 0.056, 0.21)
    slope = 0.394
    if depth:
        gable = relief(wall, x, y, z, [(-d / 2, 0), (d / 2, 0), (0, d * 0.207)], w)
        gable.rotation_euler.z = pi / 2
        for k in [-1, 1]:
            box(
                color, x, y + k * d * 0.263, z + d * 0.097, w + 0.097, d * 0.58, 0.059, 0.009
            ).rotation_euler.x = -slope * k
        for i in range(round(w / 0.087) + 1):
            a = x - w / 2 + i * 0.087
            rod(color, (a, y, z + d * 0.221), (a, front - 0.063, z + 0.008), 0.034, n=6)
    else:
        relief(wall, x, y, z, [(-w / 2, 0), (w / 2, 0), (0, 0.209 * w)], d)
        for k in [-1, 1]:
            box(
                color, x + k * w * 0.264, y, z + w * 0.098, w * 0.584, d + 0.127, 0.067, 0.011
            ).rotation_euler.y = k * slope


def build():
    sky("e2eaff", 0.536)
    light("ffe1ac", 3.943, (8, 5, 6), 0.119, (0, 4, 0), True)
    light("ffe2c9", 1.051, (-4, 0, 3), 0.363, (0.2, 4.92, -0.527), True)
    horizon(45, [(-0.28, "ffe6c8"), (-0.087, "bbd9f8"), (0.211, "85b9ef"), (0.583, "4c91de")])
    with layer("Attica"):
        cloud(-5.717, 28, 12.561, 5.63)
        cloud(10.759, 28, 10.447, 3.265)
        ridge(
            "*89abd1/1",
            39,
            -7.218,
            43,
            [(-15, 5, 2.393), (-6, 5.6, 2.387), (1.322, 3.435, 2.876), (8.43, 5.536, 3.07), (16, 7, 1.983)],
        )
        ridge(
            "*6f92b4/1", 34, -6.83, 36, [(-11, 6, 1.878), (-4, 3, 1.572), (1.916, 4.1, 2.232), (11, 6, 2.134)]
        )
    with layer("Acropolis"):
        acropolis()
    with layer("Streets below the Agora"):
        box("95744f", 0, 14, -6.268, 44, 21, 1.336)
        for j in range(8):
            y = 6.99 + j * 1.949
            x = -y * 0.876
            while x < y * 0.866:
                w = uniform(0.794, 1.321)
                z = -2.687 - 0.035 * y + uniform(-0.497, 0.39)
                if j > 4:
                    z -= 0.65
                roof(x, y + uniform(-0.333, 0.333), z, w, uniform(0.677, 1.252), uniform(0, 1) > 0.504)
                x += w + uniform(0.161, 0.561)
        for i in range(102):
            y = uniform(6.093, 21)
            x = uniform(-0.71, 0.71) * y
            z = -2.806 - y * 0.043 + uniform(-0.115, 0.179)
            if i % 3:
                rod("785136", (x, y, -5.894), (x, y, z), 0.061, n=7)
                crown(x, y, z, uniform(0.234, 0.391), ("848040", "708139", "7c7e36"))
            else:
                cypress(x, y, z - 0.72, uniform(0.964, 1.663), "525a35")
    with layer("Ionic stoa"):
        for i in range(13):
            for j in range(4):
                box(
                    choice(("f3ddc4", "ead0ac", "faddb9")),
                    i * 0.613 - 3.681,
                    2.072 + j * 0.458,
                    -1.514,
                    0.612,
                    0.458,
                    0.098,
                    0.006,
                )
        with layer("Volutes and fluting") as carved:
            column(-1.641, 3.548)
        bpy.context.view_layer.update()
        shrink = Matrix.Translation((0, 0, -0.145)) @ Matrix.Diagonal((1, 1, 0.901, 1))
        for ob in carved.objects:
            transform = ob.matrix_world
            ob.data.transform(transform.inverted() @ shrink @ transform)
        vessel(-0.984, 3.146, -1.466)
        for z in [-0.661, 0.375]:
            rod("795033", (-1.766, 3.518, z - 0.314), (-1.245, 3.618, z), 0.022)
            for i in range(8):
                a = i * 2.41
                bud(
                    choice(("68783d", "898b43", "818333")),
                    (-1.342, 3.57, z),
                    (-1.329 + 0.249 * cos(a), 3.632, z + 0.231 * sin(a)),
                    0.074,
                )
            for i in range(3):
                ball(
                    choice(("60652b", "bc9726", "624238")),
                    -1.344 + i * 0.061,
                    3.541,
                    z - 0.024 * i,
                    0.046,
                    0.052,
                    0.063,
                )
