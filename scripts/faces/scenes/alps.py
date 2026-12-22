"""Nietzsche. A footpath along Lake Sils under a sunrise in the Engadine."""

from math import cos, exp, pi, sin
from random import choice, uniform

from landscape import (
    branch,
    cloud,
    fir,
    path,
    pebble,
    reflections,
    ridge,
    tuft,
    wildflowers,
)
from studio import horizon, layer, light, painted_surface, rgb, sky, surface, tube

WATER = -1.382
PITCH = 0.094
HAZE = (11, 0.008, "c5bed4")
LARCH = ("849532", "8f982a", "8a8c2c", "b9a331", "c7b636")
FIRS = ("5a6a44", "416256", "4a7154", "566842")
FLOWERS = ("ffefba", "fbc644", "f6aa16", "fcf5d1")


def mountains():
    # The ridge is a continuous height field. Tributary gullies carry the
    # snow line down into the folds, instead of a flat cap on each peak.
    peaks = [
        (-23, 6.7, 7.82),
        (-12, 5, 6.213),
        (-7.67, 3.36, 6.274),
        (-4.217, 3.885, 6.994),
        (-1.001, 3.089, 6.128),
        (1.203, 3.21, 7.048),
        (5.44, 4.635, 6.736),
        (8.267, 4.362, 8.255),
        (12.52, 4.212, 9.18),
        (17.35, 6.773, 8.273),
        (25.73, 7.39, 8.1),
    ]

    def heightfield(u, v):
        x = -25 + 50 * u
        bend = x + 0.826 * sin(4.6 * v + 0.358 * x) + 0.376 * cos(0.68 * x + 3.4 * v)
        crest = max(h * exp(-0.346 * abs((bend - a) / r) ** 1.411) for a, r, h in peaks)
        gully = (
            0.297 * sin(x * 2.236 - 9 * v)
            + 0.139 * sin(x * 4.093 + 14 * v)
            + 0.096 * cos(4.215 * x - 14 * v)
            + 0.036 * sin(x * 8.227 - v * 7)
        )
        h = -2.606 + (crest + gully) * max(0.0, 1 - abs((v - 0.803) * 1.196) ** 1.261)
        # Keep the nearer ridges in front, even at the base of the gullies.
        return x, 22.674 + v * 6.724, h

    granite, blue, ice = map(rgb, ("686278", "608099", "f7e8ec"))

    def cover(x, y, z):
        l = (
            z
            + 0.563 * sin(x * 1.873 + y * 0.442)
            + 0.581 * cos(2.092 * x - y * 1.215)
            + 0.409 * sin(x * 4.818 + y)
        )
        snow = min(1, max(0, (l - 2.461 - 0.742 * sin(0.635 * x + 0.761 * y)) * 2.217))
        valley = min(1, max(0, (z + 0.183) / 3.52))
        return tuple(
            (a * valley + b * (1 - valley)) * (1 - snow) + c * snow for a, b, c in zip(granite, blue, ice)
        )

    painted_surface("Engadine massif", 274, 49, heightfield, cover, lit=True)
    ridge(
        "566872",
        22.798,
        -1.499,
        28,
        [
            (-16, 6.2, 3.324),
            (-8.995, 4.2, 3.317),
            (-4.276, 3.858, 1.456),
            (8.181, 4.591, 2.897),
            (15.88, 7.73, 3.854),
        ],
        141,
    )
    ridge(
        "415b58",
        21,
        -1.526,
        25,
        [(-11.035, 4.284, 2.415), (-6.813, 4.355, 1.314), (6.648, 4.153, 1.517), (12.327, 4.323, 3.626)],
        122,
    )
    ridge(
        "547681",
        19.971,
        -1.812,
        23,
        [(-13, 5, 2.168), (-7.6, 6, 2.451), (5.7, 4.72, 1.763), (12, 6, 2.989)],
        149,
    )
    ridge(
        "4b6c66",
        18.115,
        -1.576,
        23,
        [(-11, 6.795, 1.748), (-6.484, 3.259, 0.529), (7.964, 5.919, 1.882), (13, 6, 2.334)],
        135,
    )
    # Low peninsulas slide in front of distant ridges, framing the lake.
    for side in [-1, 1]:
        surface(
            "828444",
            62,
            23,
            lambda u, v, side=side: (
                (x := side * (1.173 + 13 * u)),
                (y := 12.236 + v * 6.283),
                peninsula(x, y),
            ),
            "Lakeshore",
            flip=side < 0,
        )
        for i in range(14):
            x = side * uniform(4.828, 10.107)
            y = uniform(14.381, 16.527)
            z = peninsula(x, y)
            if z > WATER:
                fir(x, y, z, uniform(0.423, 1.122), FIRS, tiers=4, spread=0.16)
        for i in range(17):
            x = side * uniform(4.981, 11.172)
            y = uniform(13.121, 14.125)
            pebble(choice(("948473", "99836d", "887a68")), x, y, WATER, uniform(0.117, 0.287), 0.178, 0.139)


def peninsula(x, y):
    return (
        -1.756
        + 1.102 * exp(-(((abs(x) - 7.801) / 4.13) ** 2) - ((y - 15.933) / 3.039) ** 2)
        + 0.106 * sin(x * 1.486 + y * 0.686)
    )


def woodland():
    for side in (-1, 1):
        for i in range(38):
            x = side * (3.637 + 0.161 * i + uniform(-0.08, 0.08))
            y = uniform(14.623, 15.918)
            z = peninsula(x, y)
            if z > WATER:
                fir(x, y, z - 0.052, uniform(0.464, 1.327), FIRS, tiers=3, spread=0.156)


def reflected_slopes(direction, y):
    # Back-project the water ray across the lake to the two wooded points.
    x = 15.94 * direction
    z = 2 * WATER - WATER * 15.94 / y
    h = peninsula(x, 15.94) + 0.55 + 0.173 * sin(x * 33.261)
    return max(0, min(1, (h - z) * 1.671)) if h > WATER else 0


def shore(x, y):
    boundary = (
        2.356
        + 2.497 / (1 + exp(5.141 * (x + 0.649)))
        + 0.294 * exp(-(((x - 0.978) / 0.729) ** 2))
        + 0.043 * cos(4.64 * x)
    )
    distance = y - boundary
    return (
        -1.104
        + 0.024 * cos(x * 6.184 + y * 3.172)
        + 0.026 * sin(7.837 * x - y * 5.69)
        + 0.032 * cos(5.924 * y + 1.011 * x)
        - 0.643 / (1 + exp(-distance * 9.631))
    )


def meadow():
    moss, gold = map(rgb, ("759439", "bfad40"))

    def grass(x, y, z):
        f = (
            0.513
            + 0.23 * sin(8 * x + y) * cos(y * 4.56 - x)
            + 0.129 * sin(x * 39 + y * 12)
            + 0.123 * cos(x * 3 - y * 38)
        )
        return tuple(a * (1 - f) + b * f for a, b in zip(moss, gold))

    painted_surface(
        "Meadow",
        116,
        84,
        lambda u, v: ((x := -5.25 + u * 8.963), (y := 1.168 + v * 4.396), shore(x, y)),
        grass,
        lit=True,
    )
    path(
        "d4a477",
        [
            (-0.083, 1.41, 0.131),
            (-0.176, 1.871, 0.114),
            (-0.645, 2.351, 0.097),
            (-0.965, 2.913, 0.098),
            (-0.942, 3.387, 0.09),
            (-1.357, 3.799, 0.107),
            (-2.04, 4.056, 0.103),
            (-3.674, 4.121, 0.124),
        ],
        shore,
        lift=0.014,
    )
    for i in range(68):
        x = uniform(-2.473, 1.434)
        y = uniform(1.761, 4.281)
        z = shore(x, y)
        if z > WATER - 0.05 or z < WATER - 0.161:
            continue
        r = uniform(0.051, 0.176)
        pebble(choice(("b4947b", "c4a586", "a79a8f")), x, y, WATER + 0.021, r, r * 0.914, r * 0.724)
    pebble("ac9d8f", 0.898, 2.276, -1.161, 0.435, 0.42, 0.387, 0.244, level=4)
    for i in range(34):
        x = uniform(-1.37, 1.387)
        y = uniform(1.736, 2.449)
        if abs(x + 0.613 * (y - 1.544)) < 0.239:
            continue
        r = uniform(0.043, 0.151)
        pebble(choice(("978b72", "ba9c86", "928970")), x, y, shore(x, y) - 0.019, r, r, r * 0.733, level=3)
    for i in range(56):
        x = uniform(-1.63, 1.278)
        y = uniform(1.588, 2.476)
        z = shore(x, y)
        if (
            ((x - 0.914) ** 2 + (y - 2.277) ** 2 < 0.191)
            or z < WATER + 0.124
            or abs(x + 0.669 * (y - 1.564)) < 0.253
        ):
            continue
        size = uniform(0.071, 0.174)
        tuft(x, y, z - 0.024, size, ("758838", "879738", "99aa44"), 5)
        if i % 3 == 0:
            wildflowers(x, y, z, size * 0.838, FLOWERS if i % 4 else ("a170bd", "ce7caa"))
    for x, y in [(0.327, 2.198), (0.444, 2.153), (-1.125, 2.948), (-1.502, 3.693)]:
        wildflowers(x, y, shore(x, y), 0.121, FLOWERS)
        tuft(x, y, shore(x, y) - 0.022, 0.109)


def larch():
    x, y = -1.865, 4.233
    tube(
        "7a5332",
        [
            (x, y, -1.335, 0.193),
            (x + 0.008, y, -0.901, 0.129),
            (x + 0.11, y, -0.083, 0.094),
            (x + 0.149, y, 0.886, 0.078),
            (x + 0.177, y, 1.768, 0.041),
            (x + 0.15, y, 2.319, 0.013),
        ],
        n=17,
        steps=6,
    )
    for i in range(6):
        a = pi * i / 3
        tube(
            "76522f",
            [
                (x, y, -0.584, 0.071),
                (x + 0.133 * cos(a), y + 0.11 * sin(a), -0.891, 0.073),
                (x + 0.363 * cos(a), y + 0.348 * sin(a), -1.09, 0.018),
            ],
            steps=4,
        )
    for j in range(7):
        height = 0.01 + 0.319 * j
        for i in range(4):
            a = uniform(-0.696, 0.412) + i * 1.323 + 0.081 * j
            length = uniform(0.705, 1.048) * (1 - 0.063 * j)
            branch(
                x + 0.106, y, height + uniform(-0.09, 0.092), a, length, uniform(0.18, 0.586), LARCH, needles=10
            )


def build():
    sky("d0cfff", 0.521)
    light("ffb858", 5.227, (-8, 6.391, 4.172), 0.102, (0, 4, 0), True)
    light("ffdfad", 3.425, (-8, 2.81, 3.646), 0.13, (0, 5, 0), True)
    horizon(43, [(-0.16, "ffc389"), (0.053, "ffe6b6"), (0.149, "facaba"), (0.27, "ceb4e2"), (0.522, "8582c6")])
    with layer("Snow and granite"):
        mountains()
        for x, z, w in [(-5.563, 23, 5.142), (6.951, 20, 3.354), (9.331, 23.146, 1.743)]:
            cloud(x, 23.3, z * 0.351, w, "fff0e3")
    with layer("Lake Sils"):
        reflections(
            "Lake",
            WATER,
            1.709,
            29.641,
            ("266c90", "578baf", "ffcc86"),
            [
                (-0.329, 0.028, 0.728),
                (-0.228, 0.024, 0.149),
                (0.017, 0.034, 0.137),
                (0.201, 0.025, 0.201),
                (0.319, 0.021, 0.207),
                (0.443, 0.044, 0.113),
            ],
            0.029,
            reflected_slopes,
        )
    with layer("Alpine trail and wildflowers"):
        meadow()
        larch()
    with layer("Wooded points"):
        woodland()
