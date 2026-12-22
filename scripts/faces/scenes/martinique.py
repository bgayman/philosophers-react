"""Frantz Fanon. Fort-de-France seen through the flowers of a Creole veranda."""

import itertools
from math import cos, exp, pi, sin, tau
from random import choice, uniform

from landscape import bud, cloud, crown, leaf, planter, reflections, ridge, sprig
from studio import (
    arc,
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
    spline,
    surface,
    tube,
)

LIME = "fff1cd"
GREEN = ("6c8d27", "62792c", "a2ad3e", "648638", "8c9f37")
MINT = "88b188"
PINK = ("d51a5e", "e71d64", "d41459", "be0f5c", "f1326b")
FLOOR = -1.333
WATER = -1.72
HAZE = (7, 0.012, "bde5f9")


def palm():
    controls = [
        (2.793, 5.781, -2.124, 0.193),
        (2.517, 5.768, -0.821, 0.179),
        (2.167, 5.698, 0.014, 0.167),
        (2.493, 5.664, 1.218, 0.144),
        (2.393, 5.611, 2.013, 0.124),
        (1.918, 5.494, 2.381, 0.097),
    ]
    rings = spline(controls, 7)
    trunk = []
    for a, b in itertools.pairwise(rings):
        trunk.append((*a[:3], a[3] * 0.972))
        for t, scale in [(0.74, 1.039), (0.91, 1.061)]:
            sample = [u + (v - u) * t for u, v in zip(a, b)]
            trunk.append((*sample[:3], sample[3] * scale))
    tube("b58056", trunk, n=18)
    x, y, z, _ = rings[-1]
    for i in range(11):
        angle = i * tau / 11 - 0.129
        length = uniform(1.351, 2.014)
        rise = uniform(0.31, 0.789)
        drop = uniform(0.345, 1.232)
        if i in (5, 6):
            length, rise, drop = 1.84 + i * 0.044, 0.521, uniform(0.329, 1.135)

        def stem(t, length=length, angle=angle, rise=rise, drop=drop):
            u = t * length
            return x + cos(angle) * u, y + sin(angle) * u, z + rise * sin(t * pi * 0.939) - drop * t

        tube("8b9828", [(*stem(k / 15), 0.036 - 0.034 * k / 15) for k in range(16)], n=8)
        # Individually folded leaflets follow the curved rachis.
        for k in range(15):
            t = 0.044 + 0.879 * k / 15
            a, b, c = stem(t)
            p, q, h = stem(t + 0.141)
            width = (0.136 + 0.217 * sin(pi * t)) * (1 - 0.6 * t)
            for side in [-1, 1]:
                end = (p - side * sin(angle) * width, q + side * cos(angle) * width, h - 0.832 * width)
                leaf(choice(GREEN), (a, b, c), end, 0.159 - 0.046 * t, 0.074, roll=0.27 * side, steps=5)
    for i in range(4):
        ball("8c7134", x + 0.109 * cos(i * 1.63), y + 0.109 * sin(i * 1.63), z - 0.106, 0.078, 0.079, 0.097)


def coastline():
    horizon(46, [(-0.084, "ffefd3"), (0.105, "bcdffa"), (0.296, "95c8ed"), (0.609, "5dabe4")])
    for x, y, z, w in [
        (-5.998, 27, 2.011, 3.758),
        (0.046, 29, 0.746, 2.716),
        (4.331, 25, 3.151, 3.264),
        (7.689, 24, 4.011, 3.867),
    ]:
        cloud(x, y, z, w)
    reflections(
        "Caribbean water",
        WATER,
        2.771,
        34.326,
        ("29c4b2", "1e8eba", "ffe6b3"),
        [(-0.247, 0.042, 0.145), (-0.004, 0.023, 0.124), (0.272, 0.017, 0.252), (0.419, 0.024, 0.163)],
        0.031,
    )
    ridge(
        "3f856f",
        32,
        -2.561,
        34,
        [
            (-13.066, 6.231, 3.429),
            (-4.269, 2.126, 3.692),
            (-2.186, 1.389, 2.379),
            (1.703, 3.571, 2.472),
            (7.751, 3.891, 1.316),
        ],
        166,
    )

    def coast(x, y):
        return (
            -2.184
            + 2.813 * exp(-(((x + 9.711) / 9.872) ** 2) - ((y - 21.194) / 4.819) ** 2)
            + 1.006 * exp(-(((x - 1.848) / 5.269) ** 2) - ((y - 21.913) / 3.616) ** 2)
            + 0.079 * sin(2 * x + 1.589 * y)
        )

    surface(
        "658c37",
        135,
        48,
        lambda u, v: ((x := -23.154 + u * 34.32), (y := 13.285 + v * 13.441), coast(x, y)),
        "Coastal slopes",
    )
    for j in range(4):
        for i in range(23):
            x = -10.826 + i * 0.725 + uniform(-0.264, 0.178)
            y = 14.884 + j * 1.528 + 0.11 * (x + 9.6)
            z = coast(x, y)
            if z < WATER - 0.062:
                continue
            w = uniform(0.232, 0.426)
            h = uniform(0.229, 0.416)
            color = choice(("f2b36d", "f9f0bf", "f3d89c", "ffd6ad", "ec9868", "b2cea1"))
            box(color, x, y, z + h * 0.239, w, w * 0.841, h)
            roof = choice(("d45a32", "e28741", "c7512e"))
            for side in [-1, 1]:
                box(roof, x + side * w * 0.26, y, z + h * 0.731, w * 0.617, w, 0.029).rotation_euler.y = (
                    0.355 * side
                )
                box("684735", x + 0.19 * side * w, y - w * 0.429, z + h * 0.318, w * 0.149, 0.038, h * 0.286)
            if (i + j) % 3:
                crown(x + w, y, z + 0.124, w * 0.734, GREEN, 2)
    # A white sloop in the channel.
    x, y = 3.697, 12.752
    relief(
        "fffddd", x, y, WATER, [(-0.137, 0.009), (0.123, 0.009), (0.231, 0.096), (-0.206, 0.096)], 0.156, 0.014
    )
    rod("ad7542", (x, y, WATER + 0.066), (x, y, WATER + 0.568), 0.012)
    for dx in [-0.174, 0.219]:
        relief("fff2d6", x, y, WATER + 0.123, [(dx, 0.006), (0.12 * dx, 0.004), (0.12 * dx, 0.401)], 0.014)
    ball("*328398/1", x, y - 0.092, WATER + 0.003, 0.279, 0.173, 0.003)


def bougainvillea(x, y, z, s, count):
    for i in range(count):
        a, b, c = x + uniform(-s, s), y + uniform(-0.533 * s, 0.589 * s), z + uniform(-0.932 * s, 0.834 * s)
        rod("734533", (x, y, z), (a, b, c), 0.013 * s + 0.006, 0.005, n=6)
        sprig(a, b, c, s * 0.694, GREEN, 5)
        for k in range(3):
            t = i + k * tau / 3
            ob = ball(
                choice(PINK),
                a + s * 0.171 * cos(t),
                b - 0.198 * s,
                c + s * 0.179 * sin(t),
                s * 0.193,
                s * 0.164,
                s * 0.261,
                level=2,
            )
            ob.rotation_euler.y = pi / 2 - t
        ball("ffdba6", a, b - 0.316 * s, c, s * 0.061)


def shutters():
    x, y = -1.511, 3.526
    angle = 1.007

    def at(u, d, h):
        return x + u * cos(angle) - d * sin(angle), y + u * sin(angle) + d * cos(angle), h

    def block(color, u, d, h, w, depth, height, bevel=0):
        ob = box(color, *at(u, d, h), w, depth, height, bevel)
        ob.rotation_euler.z = angle
        return ob

    block("e7a254", -0.552, 0.295, 0.305, 2.908, 0.589, 3.306)
    block("8e593c", -0.042, -0.038, 0.126, 0.921, 0.153, 1.628, 0.027)
    arc("ffe4bc", *at(-0.041, -0.061, 0.637), 0.369, 0.462, 0.241, n=24, bevel=0.016).rotation_euler.z = angle
    block(LIME, -0.033, -0.112, -0.694, 1.221, 0.439, 0.087, 0.012)
    for center in [-0.378, 0.278]:
        block(MINT, center, -0.163, 0.071, 0.465, 0.072, 1.561, 0.028)
        for du in [-0.216, 0.216]:
            block("9abb8e", center + du, -0.209, 0.081, 0.056, 0.076, 1.522, 0.01)
        for i in range(16):
            block(MINT, center, -0.216, 0.738 - i * 0.087, 0.391, 0.066, 0.078, 0.008).rotation_euler.x = -0.448
        block("9bbb92", center, -0.244, 0.047, 0.457, 0.071, 0.081, 0.008)
        for i in [-1, 1]:
            block("a37034", center + 0.221, -0.249, 0.056 + i * 0.441, 0.039, 0.084, 0.134, 0.008)
        ball("e7a746", *at(center - 0.145, -0.295, -0.043), 0.032)
    block("fff1c7", 0.849, -0.044, -0.118, 0.192, 0.221, 2.911, 0.022)
    block(LIME, 0.872, -0.311, 1.191, 0.207, 1.064, 0.126, 0.023)
    tube(
        "ffe6b7",
        [
            at(0.852, -0.139, 0.662),
            at(0.856, -0.227, 0.928),
            at(0.862, -0.454, 1.091),
            at(0.869, -0.737, 1.151),
        ],
        0.057,
        n=12,
        steps=4,
    )
    block("d96036", -0.527, -0.012, 1.446, 3.014, 1.509, 0.126).rotation_euler.x = 0.33
    for i in range(23):
        u = 0.94 - i * 0.136
        a = at(u, -0.753, 1.235)
        b = at(u, 0.561, 1.692)
        rod(choice(("c25329", "cb6233", "d67847")), a, b, 0.082, n=10)
    for i in range(6):
        a, b, c = at(-1.046 + i * 0.37, -0.414, 1.795 + 0.142 * sin(i))
        bougainvillea(a, b, c, 0.378, 11)
    for i in range(3):
        a, b, c = at(1.144 + i * 0.13, -0.432, 1.113 + i * 0.376)
        bougainvillea(a, b, c, 0.269, 10)


def veranda():
    for i in range(-8, 9):
        for j in range(5):
            box(
                choice(("ce7550", "c36c49", "e08b5d", "d67751")),
                i * 0.462,
                1.388 + j * 0.462,
                FLOOR - 0.066,
                0.458,
                0.459,
                0.132,
                0.009,
            )
    box("dbac7b", 0, 3.413, FLOOR + 0.044, 7.624, 0.249, 0.118, 0.017)
    box(LIME, 0, 3.413, -0.775, 7.624, 0.226, 0.084, 0.016)
    for i in range(-11, 12):
        x = i * 0.278
        box("f5d6a4", x, 3.411, -1.194, 0.146, 0.151, 0.052, 0.011)
        profile(
            "f9e0b4",
            (x, 3.411, -1.174),
            [
                (0, 0.058),
                (0.027, 0.064),
                (0.052, 0.046),
                (0.088, 0.046),
                (0.138, 0.084),
                (0.204, 0.084),
                (0.301, 0.042),
                (0.335, 0.049),
                (0.345, 0.068),
                (0.371, 0.067),
            ],
            18,
        )
    a, b = -0.946, 2.839
    profile(
        "ba5c36",
        (a, b, FLOOR),
        [
            (0, 0.12),
            (0.059, 0.157),
            (0.146, 0.176),
            (0.242, 0.151),
            (0.302, 0.112),
            (0.313, 0.149),
            (0.344, 0.144),
            (0.342, 0.118),
        ],
        28,
    )
    bougainvillea(a, b, FLOOR + 0.446, 0.164, 14)
    sprig(a, b - 0.063, FLOOR + 0.338, 0.191, GREEN)
    # Woven basket, a folded yellow-and-cream parasol and heliconias.
    x, y = 0.864, 2.713
    planter(x, y, FLOOR, 0.21, 0.271, "a45a22")
    for j in range(10):
        ring("d5964b", x, y, FLOOR + 0.043 + j * 0.024, 0.159 + 0.005 * j, 0.012, 30, 6, (pi / 2, 0, 0))
    for i in range(24):
        p = []
        for k in range(8):
            t = tau * i / 24 + 0.093 * k
            r = 0.163 + 0.006 * k
            p.append((x + r * cos(t), y + r * sin(t), FLOOR + 0.047 + 0.029 * k))
        tube("dca059", p, 0.007, n=5)
    arc("d89950", x, y - 0.064, FLOOR + 0.273, 0.119, 0.14, 0.022, bevel=0.004)
    rod("925637", (0.931, 2.694, -1.132), (1.577, 2.712, 0.969), 0.028, n=12)
    for j in range(6):

        def stripe(u, v, j=j):
            t = (j + v) / 6
            return 0.964 + 0.68 * t + u * 0.507, 2.663 - 0.091 * sin(u * pi), -0.787 + 1.91 * t + u * 0.379

        surface("fff2db" if j % 2 == 0 else "efaa33", 8, 5, stripe, "Parasol")
    for i in range(11):
        a, b, c = 1.183 + uniform(-0.056, 0.106), uniform(2.528, 2.973), FLOOR + uniform(0.04, 0.316)
        h = uniform(0.217, 0.394)
        dx = uniform(-0.359, 0.168)
        tube(
            choice(GREEN),
            [
                (a, b, c, 0.043),
                (a + dx * 0.43, b - 0.061, c + 0.75 * h, 0.065),
                (a + dx, b - 0.093, c + h, 0.009),
            ],
            n=9,
            steps=5,
        )
        # Upright red heliconia bracts.
    for a, b, c in [(1.093, 2.371, -1.273), (1.185, 2.574, -0.984)]:
        rod("6e8223", (a, b - 0.042, FLOOR), (a, b - 0.048, c + 0.231), 0.013, 0.008)
        for side in (-1, 1):
            bud("527b27", (a, b - 0.04, c - 0.115), (a + 0.189 * side, b - 0.015, c + 0.101), 0.091)
        for j in range(5):
            bud(
                "ee4026",
                (a, b - 0.04, c + 0.042 * j),
                (a + (-1) ** j * 0.078, b - 0.098, c + 0.042 * j + 0.093),
                0.052,
            )


def build():
    sky("deedff", 0.627)
    light("ffe6b9", 4.789, (6, 8, 7.142), 0.124, (0, 4, 0), True)
    light("ffedcd", 1.649, (1.64, 0.041, 3.421), 0.263, (0.095, 4, 0), True)
    light("ffcc9a", 43, (-0.415, 2.134, 1.419), 1.396, (-1.159, 3.312, 1.261))
    with layer("Fort-de-France, bay and sloop"):
        coastline()
    with layer("Palm"):
        palm()
    with layer("Shutters and flowers"):
        shutters()
    with layer("Balustrade and tiled terrace"):
        veranda()
