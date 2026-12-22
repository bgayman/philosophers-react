"""Hobbes. A miniature of the walled town and marches in the Leviathan exhibit."""

import itertools
from math import atan2, cos, exp, hypot, pi, sin
from random import choice, uniform

from landscape import cloud, crown, cypress, path, pebble, ripples, tuft
from studio import (
    arc,
    arched,
    ball,
    box,
    horizon,
    layer,
    light,
    relief,
    ring,
    rod,
    sky,
    surface,
)

STONE = ("b2875e", "b98a5e", "cea379", "a77b5a", "d3a16b")
CAP = "f4d3a2"
SLATE = "4b5364"
GOLD = "f5b953"
ROOFS = ("b75239", "ba5940", "d07149", "ad4938", SLATE, "606774")
GREEN = ("819044", "7b853b", "667437", "9eaa50")
WATER = -2.42
FILL = 0.69


def river(y):
    return (
        -2.8
        + 2.8 * exp(-(((y - 4.19) / 1.18) ** 2))
        + 0.76 * exp(-(((y - 6.38) / 1.14) ** 2))
        - 0.51 * exp(-(((y - 8.18) / 0.84) ** 2))
    )


def width(y):
    return 0.65 + 0.32 * exp(-(((y - 4.4) / 1.27) ** 2)) + 0.09 * sin(5 * y)


def greensward(x, y):
    return (
        -2.19
        + 0.036 * cos(3.5 * x + y) * sin(3 * y)
        + 0.035 * sin(1.6 * x + 2 * y)
        + 0.12 * exp(-((x - 2.1) ** 2 + (y - 5) ** 2) / 0.5)
    )


def meadow(x, y):
    distance = x - river(y)
    offset = max(0, abs(distance) - width(y))
    z = greensward(x, y) - 0.312 * exp(-offset * 6.5)
    if distance < 0:
        z += 0.69 * (1 - exp(-offset * 1.3)) * (0.85 + 0.31 * cos(4 * x + 2 * y))
    return z


def hill(x, y):
    return (
        -2.1
        + 4.02 * exp(-(((x + 1.5) / 6.3) ** 2) - ((y - 16.7) / 4.3) ** 2)
        + 2.57 * exp(-(((x - 5.5) / 4.5) ** 2) - ((y - 14.1) / 3.5) ** 2)
        + 1.85 * exp(-(((x + 7) / 4.1) ** 2) - ((y - 14.3) / 2.7) ** 2)
        + 0.205 * cos(1.14 * x + 0.49 * y) * sin(1.08 * y)
        + 0.22 * sin(x * 0.95 - y * 0.83)
    )


def landscape():
    horizon(40, [(-0.16, "ffe1b5"), (0.022, "f6e4d2"), (0.23, "c7d8e9"), (0.56, "90b5d8")])
    for x, z, w in [(-9.9, 12.65, 7.13), (10.8, 11.09, 4.8), (13.25, 13.62, 2.72), (-20, 5, 6), (23, 8, 7)]:
        cloud(x, 30, z, w)
    surface(
        "aaa969", 145, 89, lambda u, v: ((x := -18 + 36 * u), (y := 8.55 + 13 * v), hill(x, y)), "The marches"
    )
    surface(
        "b8ad61",
        95,
        20,
        lambda u, v: (
            (x := -24 + 48 * u),
            (y := 18 + 7 * v),
            -0.38 + 0.74 * sin(0.45 * x) + 0.76 * cos(0.84 * y),
        ),
        "Further fields",
    )
    path(
        "f5d499",
        [
            (1.7, 10.4, 0.41),
            (2.45, 11.6, 0.38),
            (3.85, 12.8, 0.37),
            (5.45, 13.6, 0.33),
            (6.24, 14.3, 0.29),
            (6.2, 15.3, 0.27),
            (5.21, 16.27, 0.23),
            (5.2, 17.9, 0.14),
        ],
        hill,
        lift=0.013,
    )
    for x, y, h in [
        (-7.4, 14.9, 0.77),
        (-5.31, 15.9, 0.76),
        (-4.72, 16.2, 0.59),
        (-4.45, 16.1, 0.71),
        (1.71, 16.45, 0.981),
        (4.08, 14.05, 0.89),
        (4.53, 14.5, 1.13),
        (8.4, 14.4, 1.2),
        (-9, 15, 1.2),
    ]:
        cypress(x, y, hill(x, y) - 0.058, h)
    for x, y in [(-5.5, 15.7), (3.95, 14.52), (-7.8, 13.9), (-8.92, 15.3), (8.78, 13.2)]:
        tree(x, y, hill(x, y), 0.94)
    for i, (x, y) in enumerate(
        [(-6.32, 14.91), (-5.86, 15.45), (-5.67, 16.58), (7.4, 16.4), (7.93, 16.28), (8, 15.52), (8.65, 15.87)]
    ):
        z = hill(x, y) + 1.11
        box(choice(STONE), x, y, z - 0.83, 0.48, 0.48, 1.66, 0.015)
        hip(x, y, z, 0.69, 0.24, choice(ROOFS))
        box("654c3a", x, y - 0.245, z - 0.27, 0.079, 0.014, 0.23)

    # Two independently rounded riverbanks. Subdivide most densely on the shore.
    surface("54a9c1", 45, 68, lambda u, v: (-6.22 + 8 * u, 3.2 + 7.2 * v, WATER), "Stream")
    for side in [-1, 1]:

        def bank(u, v, side=side):
            y = 3.05 + 8.4 * v
            x = river(y) + side * (width(y) + 11 * u * u)
            return x, y, meadow(x, y)

        surface("a1a557", 55, 120, bank, "Meadow", flip=side < 0)

        def bank_edge(u, v, bank=bank):
            x, y, z = bank(0.077 * u, v)
            return x, y, z + 0.006

        surface("c38f56", 5, 105, bank_edge, "River clay", flip=side < 0)
    for i in range(135):
        y = uniform(3.9, 8.7)
        x = river(y) + uniform(-0.9, 0.9) * width(y)
        ripples(
            x,
            y,
            WATER + uniform(0.004, 0.013),
            uniform(0.08, 0.51),
            uniform(0.004, 0.036),
            choice(["7abac0", "a3d5cb", "3690a4", "589ca9", "c7ddcb"]),
            i,
        )
    for y, side in [
        (4.36, 1),
        (4.55, -1),
        (4.97, 1),
        (5.54, 1),
        (5.8, 1),
        (6.25, 1),
        (6.95, -1),
        (7.15, -1),
        (7.7, 1),
    ]:
        for j in range(2):
            yy = y + uniform(-0.032, 0.032)
            r = uniform(0.041, 0.119)
            pebble(
                choice(("ac8a61", "cfa87a", "dcc396")),
                river(yy) + side * (width(yy) + 0.024),
                yy,
                WATER + 0.014,
                r,
                r * 0.91,
                r * 0.83,
            )
    path(
        "ddb477",
        [
            (1.32, 7.69, 0.17),
            (1.21, 6.85, 0.18),
            (0.9, 6.28, 0.17),
            (0.32, 5.79, 0.175),
            (0.24, 5.32, 0.175),
            (0.927, 5.041, 0.163),
            (1.348, 4.768, 0.18),
            (1.782, 4.518, 0.19),
            (2.234, 4.436, 0.207),
            (2.832, 4.228, 0.212),
            (3.653, 3.631, 0.258),
        ],
        meadow,
        lift=0.01,
    )
    for x, y in [(1.84, 5.21), (-1.73, 5.19), (1.8, 6.32), (-1.38, 6.85), (2.89, 6.88)]:
        for i in range(4):
            r = uniform(0.06, 0.18)
            a, b = x + uniform(-0.19, 0.15), y + uniform(-0.12, 0.19)
            if abs(a - river(b)) < width(b) + 0.25:
                continue
            pebble(
                choice(("d4ae7d", "cfb07b", "9a9057")),
                a,
                b,
                greensward(a, b) - 0.018,
                r * 1.27,
                r,
                r * 0.71,
                level=3,
            )
    for x, y in [
        (0.81, 4.47),
        (1.78, 4.11),
        (1.79, 4.98),
        (1.42, 5.13),
        (-0.356, 4.91),
        (-2.0, 4.65),
        (-1.47, 4.61),
        (-1.45, 6.54),
        (-1.2, 6.31),
        (2.7, 5.86),
    ]:
        if x - river(y) > width(y) + 0.19:
            tuft(x, y, greensward(x, y) - 0.01, 0.146)


def tree(x, y, z, h):
    rod("784c31", (x, y, z - 0.06), (x, y, z + 0.73 * h), 0.059 * h, 0.042 * h, 9)
    crown(x, y, z + 0.69 * h, 0.358 * h, GREEN)


def riverbank():
    # Use the bank height for each stone so it sits in the sloping turf.
    for y, side, offset, r in [
        (4.155, -1, 0.514, 0.17),
        (4.36, -1, 0.265, 0.093),
        (4.74, -1, 0.174, 0.139),
        (5.113, -1, 0.235, 0.121),
        (5.97, -1, 0.148, 0.099),
        (4.231, 1, 0.145, 0.117),
        (4.721, 1, 0.085, 0.069),
        (6.263, 1, 0.235, 0.081),
    ]:
        x = river(y) + side * (width(y) + offset)
        for n in range(3):
            a = x + side * r * n * 0.832
            b = y + (0.093 if n else 0)
            size = r * (1 - 0.32 * n)
            pebble(
                choice(("ba936f", "eac693", "c7ab72")),
                a,
                b,
                meadow(a, b),
                size * 1.13,
                size,
                size * 0.802,
                level=3,
            )
        a, b = x + r * 0.718, y - r
        tuft(a, b, meadow(a, b) - 0.018, r * 0.819)

    for i in range(45):
        y = uniform(4.099, 6.768)
        side = choice((-1, 1))
        x = river(y) + side * (width(y) + uniform(0.106, 0.399))
        tuft(x, y, meadow(x, y) - 0.017, uniform(0.043, 0.093), n=3)


def hip(x, y, z, w, h, color):
    for dz, extra, c in [(0, 0.024, "61463b"), (0.031, 0.044, CAP)]:
        box(c, x, y, z + dz, w * 0.85 + extra, w * 0.85 + extra, 0.046, 0.006)
    ob = rod(color, (x, y, z + 0.058), (x, y, z + 0.04 + h), w * 0.739, 0.013, 4, False)
    ob.rotation_euler.z = pi / 4


def house(x, y, z, w, d, h):
    wall = choice(STONE)
    roof = choice(ROOFS)
    rise = w * uniform(0.36, 0.58)
    box(wall, x, y, z + h * 0.5, w, d, h, 0.012)
    relief("edd5a6", x, y, z + h, [(-w / 2, 0), (w / 2, 0), (0, rise)], d)
    box("724530", x, y, z + h, w + 0.022, d + 0.03, 0.034, 0.004)
    for side in [-1, 1]:
        a, b = side * (w * 0.5 + 0.04), -0.014
        relief(
            roof,
            x,
            y,
            z + h,
            [(-0.004 * side, rise + 0.05), (a, b + 0.047), (a, b), (0, rise)],
            d + 0.094,
            0.005,
            "Tile roof",
        )
        box("41363a", x + w * 0.237 * side, y - d * 0.5 - 0.003, z + h * 0.69, w * 0.104, 0.015, 0.104)
    box("4b3b3d", x, y - d * 0.5 - 0.008, z + h + rise * 0.3, w * 0.11, 0.024, 0.092)
    if uniform(0, 1) < 0.58:
        box("d1aa7c", x + w * 0.19, y + 0.094, z + h + rise * 0.8, 0.086, 0.098, 0.22, 0.006)


def church():
    x, y = 3.343, 9.19
    face = y - 0.405
    box("ae8059", x, y, -0.897, 0.81, 0.81, 2.69, 0.022)
    for z in [-0.318, -0.116, 0.483, 0.553]:
        box(CAP, x, y, z, 0.946, 0.946, 0.071, 0.009)
    for side in [-1, 1]:
        a = x + 0.329 * side
        box("f7ddac", a, face, 0.094, 0.057, 0.05, 0.769, 0.006)
        for k in [-1, 1]:
            arched("342c2c", x + 0.137 * k, face - 0.006, -0.039, 0.193, 0.436, 0.037, 0.005)
            arched("41444d", x + 0.137 * k, face - 0.027, -0.024, 0.14, 0.383, 0.017)
    # Clock, gold gnomon, open belfry and two-stage slate steeple.
    rod("323443", (x, face - 0.118, -0.322), (x, face, -0.322), 0.175, n=32)
    ring("ac8757", x, face - 0.117, -0.322, 0.173, 0.009, 32)
    for dx, dz in [(0, 0.107), (0.082, -0.031)]:
        rod(GOLD, (x, face - 0.138, -0.322), (x + dx, face - 0.14, -0.322 + dz), 0.011, n=8)
    ball(GOLD, x, face - 0.143, -0.322, 0.018)
    rod(SLATE, (x, y, 0.58), (x, y, 0.88), 0.696, 0.535, 4, False).rotation_euler.z = pi / 4
    rod("3e485c", (x, y, 0.88), (x, y, 2.093), 0.436, 0.008, 8, False)
    ball(GOLD, x, y, 2.096, 0.059)
    rod(GOLD, (x, y, 2.101), (x, y, 2.38), 0.018)
    rod(GOLD, (x - 0.082, y, 2.256), (x + 0.082, y, 2.256), 0.016)
    # Gabled nave with rose window.
    ny = 8.54
    box("b28a63", x, ny, -1.745, 1.032, 0.706, 1.154, 0.014)
    relief("f1dbb3", x, ny, -1.17, [(-0.557, 0), (0.557, 0), (0, 0.706)], 0.746)
    for k in [-1, 1]:
        relief(
            SLATE, x, ny, -1.17, [(0, 0.71), (0.585 * k, -0.032), (0.616 * k, 0.021), (0, 0.816)], 0.83, 0.006
        )
        box(CAP, x + k * 0.451, 8.15, -1.63, 0.088, 0.104, 0.96, 0.009)
    box(CAP, x, 8.15, -1.194, 1.108, 0.1, 0.061, 0.007)
    arched("eac28e", x, 8.154, -2.21, 0.623, 0.786, 0.14, 0.01)
    arched("42363a", x, 8.068, -2.21, 0.451, 0.679, 0.044, 0.012)
    rod("3a4351", (x, 8.106, -0.964), (x, 8.187, -0.964), 0.128, n=28)
    ring(CAP, x, 8.092, -0.964, 0.132, 0.014, 24)
    for angle in (pi / 2, pi / 6, -pi / 6):
        dx, dz = 0.125 * cos(angle), 0.125 * sin(angle)
        rod(CAP, (x - dx, 8.088, -0.964 - dz), (x + dx, 8.088, -0.964 + dz), 0.007, n=6)


def battlements():
    wall = [(-2.76, 10.28), (-1.88, 7.95), (-0.91, 7.23), (1.32, 7.49), (2.31, 7.55), (4.9, 7.9), (6.83, 9.32)]
    for (x, y), (a, b) in itertools.pairwise(wall):
        angle = atan2(b - y, a - x)
        w = hypot(b - y, a - x)
        box("a17654", (a + x) / 2, (b + y) / 2, -1.955, w, 0.207, 0.731, 0.011).rotation_euler.z = angle
        box("deb287", (a + x) / 2, (b + y) / 2, -1.573, w, 0.227, 0.06, 0.008).rotation_euler.z = angle
        n = round(w / 0.216)
        for i in range(n):
            t = (i + 0.5) / n
            box(
                "edc696", x + (a - x) * t, y + (b - y) * t, -1.495, 0.13, 0.17, 0.116, 0.01
            ).rotation_euler.z = angle
    for i, (x, y) in enumerate(wall):
        size = 0.64 if i == 3 else 0.42 if i == 2 else 0.342
        top = -1.298 if i != 3 else -1.185
        box("ba8e66", x, y, (top - 2.29) / 2, size, size, top + 2.29, 0.012)
        box("eec993", x, y, top, size + 0.088, size + 0.088, 0.071, 0.011)
        if i in (2, 5):
            for j in [-1, 0, 1]:
                for k in [-1, 0, 1]:
                    if j or k:
                        box(CAP, x + j * 0.174, y + k * 0.174, top + 0.107, 0.132, 0.131, 0.125, 0.011)
        else:
            hip(x, y, top + 0.013, size + 0.082, size * 0.596, SLATE)
            ball(GOLD, x, y, top + size * 0.596 + 0.078, 0.036)
        if i == 3:
            arched("55473b", x, y - 0.33, -2.23, 0.294, 0.693, 0.063, 0.01)
            for k in [-1, 1]:
                box("eac396", x + 0.299 * k, y - 0.318, -1.68, 0.079, 0.102, 0.971, 0.009)
                box("494143", x + 0.145 * k, y - 0.325, -1.359, 0.055, 0.046, 0.175, 0.006)
        else:
            box("534642", x, y - size * 0.5, top - 0.188, 0.054, 0.035, 0.132, 0.004)


def bridge():
    x, y, z = -2.961, 8.27, -2.72
    for i in range(13):
        a = 0.14 + (pi - 0.28) * i / 13
        b = a + (pi - 0.28) / 13
        arc(choice(STONE), x, y, z, 0.765, 0.973, 0.728, a, b, 3, 0.007)
        arc(choice(("d6a87f", "edc797")), x, y - 0.371, z, 0.766, 0.905, 0.084, a, b - 0.003, 2, 0.005)
    for side in [-1, 1]:
        for i in range(13):
            a = 0.493 + (pi - 0.986) * i / 13
            b = a + (pi - 0.986) / 13
            arc(choice(STONE), x, y + 0.306 * side, z - 0.47, 1.35, 1.545, 0.122, a, b, 2, 0.008)
        arc(CAP, x, y + 0.306 * side, z - 0.47, 1.532, 1.566, 0.157, 0.48, pi - 0.48, 24, 0.008)
        box("be8a5c", x + side * 0.93, y, -2.131, 0.309, 0.69, 0.692, 0.016)
    arc("d4af7e", x, y, z - 0.47, 1.278, 1.431, 0.666, 0.49, pi - 0.49, 30)
    arc("ae805d", x, y, z, 0.89, 1.012, 0.73, 0.19, pi - 0.19, 32)


def build():
    sky("f3f2ff", 0.63)
    light("ffdfac", 4.22, (-8, 6.7, 4.6), 0.17, (1, 4, 0), True)
    light("f5f3ff", 0.47, (4, -5, 5), 0.51, (0, 4, 0), True)
    with layer("Marches and river"):
        landscape()
        bridge()
    with layer("Streets"):
        for row in range(4):
            y = 8.04 + row * 0.852
            x = -1.95 - row * 0.105
            while x < 6.2:
                w = uniform(0.409, 0.614)
                if not (2.73 < x < 4.38 and row < 3):
                    house(x, y + uniform(-0.08, 0.083), -2.211, w, 0.655, uniform(0.92, 1.26) + row * 0.088)
                x += w + uniform(0.055, 0.115)
    with layer("Clock tower and nave"):
        church()
    with layer("Gatehouse and walls"):
        battlements()
        for x, y, h in [(-0.686, 6.81, 0.59), (-0.43, 6.82, 0.372), (-0.213, 6.99, 0.497), (-1.4, 6.58, 0.307)]:
            cypress(x, y, greensward(x, y) - 0.014, h)
        for x, y, h in [
            (2.69, 7.01, 0.46),
            (2.863, 7.114, 0.58),
            (3.15, 6.94, 0.533),
            (3.49, 7.08, 0.42),
            (4, 7.43, 0.37),
        ]:
            tree(x, y, greensward(x, y), h)
        for x, y, h in [(-3.92, 10.62, 0.82), (-3.5, 10.57, 0.687), (-4.63, 10.68, 0.874)]:
            cypress(x, y, hill(x, y) - 0.099, h)
        tree(-4.38, 10.48, hill(-4.38, 10.48) - 0.09, 0.856)
    with layer("Grass and river stones"):
        riverbank()
