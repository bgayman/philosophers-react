"""Hegel. The Owl of Minerva takes in the last light on Unter den Linden."""

from math import cos, pi, sin, tau
from random import choice, uniform

from landscape import crown
from studio import (
    arched, ball, box, horizon, layer, light, profile, relief, ring, rod, sky, surface, tube, turn,
)

MIN_ZOOM = 0.43
PREVIEW_SPAN = 0.61
GROUND = -3.18
HAZE = (5, 0.018, "de949b")
FILL = 0.58
STONE = "da9b71"
SAND = "ecbb86"
TRIM = "ffd59a"
BRONZE = "3b665f"
GLASS = ("*ffab61/1.46", "*ffcf83/1.6", "594b65")
LEAVES = ("596551", "61744f", "85824c", "475c4c")


def twilight():
    sky("c3bffd", 0.68)
    light("ffbd7e", 3.65, (-10, 2, 4), 0.19, (0, 9, 0), True)
    light("ffc684", 4.0, (-3, 10, 2), 0.18, (0, 3.6, -0.6), True)
    light("ffded9", 56, (-1, 0, 1.2), 3.4, (-1.3, 3.6, -0.4))
    horizon(36, [
        (-0.27, "ffbc82"), (-0.11, "ffab8c"), (-0.015, "f398a6"), (0.12, "cb8fb8"),
        (0.24, "a27fba"), (0.39, "8066a6"), (0.57, "58548f"),
        (0.82, "3b3e75"), (1.21, "282d55"),
    ], extent=1.26)
    for x, z, w in [(-3.5, 7.01, 5.9), (6.8, 5.24, 5.45), (-8.4, 3.22, 3.6), (-4.2, 17.6, 6.4)]:
        def lobe(u, v):
            t = u * 2 - 1
            r = sin(pi * u) ** 0.8
            puff = 0.4 + 0.6 * max(max(0, 1 - ((t - p) / d) ** 2) ** 0.52 * h
                                    for p, d, h in [(-0.49, 0.31, 0.61), (-0.08, 0.43, 1), (0.4, 0.34, 0.56)])
            return (x + t * w * 0.55, 21 + w * 0.043 * r * cos(tau * v),
                    z + w * (r * (-0.05 + puff * 0.168 * (0.5 + 0.5 * sin(tau * v))) + 0.022 * t))
        surface("d791b2", 42, 10, lobe, "Cloud", flip=True).visible_shadow = False
    # The two arcs of a crescent. Rotate the open side towards the canopy.
    moon = []
    for i in range(33):
        a = -0.65 + (pi + 1.3) * i / 32
        moon.append((cos(a), -sin(a)))
    for i in range(1, 32):
        a = pi - pi * i / 32
        moon.append((cos(a) * cos(0.65), sin(0.65) - 1.21 * sin(a)))
    relief("*ffdd9b/1.45", 7.18, 25, 10.33,
           [(0.67 * x - 0.61 * y, 0.61 * x + 0.67 * y) for x, y in moon], 0.09, name="Waxing moon")
    for x, z, size in [(5.75, 11.6, 0.19), (4.55, 10.34, 0.136), (-4.5, 9.34, 0.124),
                       (-1.2, 16.7, 0.152), (4.12, 21.7, 0.174), (6.7, 19.3, 0.115), (-7.51, 24.8, 0.166)]:
        star = [(size * dx, size * dz) for dx, dz in [
            (0, 1.22), (0.22, 0.22), (1, 0), (0.22, -0.22),
            (0, -1.22), (-0.22, -0.22), (-1, 0), (-0.22, 0.22),
        ]]
        relief("*ffe1af/1.4", x, 25, z, star, 0.05, name="First stars")


def quadriga(x, y, z):
    # The horses are only a few pixels wide in the selfie. Stagger the
    # forelegs and lift the heads to leave a clear rhythm against the sky.
    for i, dx in enumerate((-0.424, -0.144, 0.144, 0.424)):
        a, b = x + dx, y - 0.04
        ball(BRONZE, a, b, z + 0.201, 0.102, 0.234, 0.12)
        tube(BRONZE, [
            (a, b - 0.086, z + 0.21, 0.101),
            (a, b - 0.155, z + 0.311, 0.085),
            (a + dx * 0.045, b - 0.188, z + 0.382, 0.069),
            (a + dx * 0.073, b - 0.29, z + 0.347, 0.051),
        ], steps=2)
        for side in (-1, 1):
            k = a + side * 0.055
            rod(BRONZE, (k, b + 0.11, z), (k, b + 0.123, z + 0.19), 0.023, 0.038, 6)
            lift = 0.067 if (side > 0) == (i % 2 == 0) else 0
            tube(BRONZE, [(k, b - 0.145, z + 0.21, 0.037), (k, b - 0.162 - lift, z + 0.109, 0.029),
                          (k, b - 0.16, z + lift, 0.02)], n=6)
            rod(BRONZE, (a + side * 0.026, b - 0.18, z + 0.4),
                (a + side * 0.037, b - 0.185, z + 0.468), 0.019, 0.005, 6)
    # Charioteer, wings and wreath.
    profile(BRONZE, (x, y + 0.16, z), [(0, 0.125), (0.3, 0.065), (0.415, 0.089), (0.46, 0.046)])
    ball(BRONZE, x, y + 0.16, z + 0.5, 0.057, 0.055, 0.068)
    for s in (-1, 1):
        relief(BRONZE, x, y + 0.21, z, [(s * u, v) for u, v in [
            (0.03, 0.365), (0.18, 0.44), (0.231, 0.575), (0.1, 0.523), (0.03, 0.422),
        ]], 0.055, 0.01)
    rod(BRONZE, (x, y, z + 0.24), (x, y, z + 0.91), 0.016)
    box(BRONZE, x, y, z + 0.74, 0.109, 0.047, 0.032)
    ring(BRONZE, x, y, z + 0.738, 0.098, 0.025, 18, 5, (pi / 2, 0, 0))
    relief(BRONZE, x, y, z + 0.878, [
        (0, -0.05), (0.14, 0.033), (0.16, 0.104), (0.034, 0.064),
        (0, 0.079), (-0.034, 0.064), (-0.16, 0.104), (-0.14, 0.033),
    ], 0.05)


def gate(x, y):
    z = GROUND
    box(SAND, x, y, z + 0.04, 3.61, 1.27, 0.08, 0.018)
    for offset in (-1.52, -0.946, -0.37, 0.37, 0.946, 1.52):
        for d in (0.38, -0.38):
            a, b = x + offset, y + d
            profile(SAND, (a, b, z), [
                (0.076, 0.141), (0.121, 0.141), (0.15, 0.121), (0.66, 0.114),
                (1.76, 0.094), (1.79, 0.11), (1.86, 0.115), (1.906, 0.143),
            ], 16, False)
            box(TRIM, a, b, z + 1.94, 0.316, 0.302, 0.08, 0.012)
        box(STONE, x + offset, y, z + 1.014, 0.17, 0.534, 1.872, 0.014)
    for h, w, d, t, color in [
        (2.041, 3.402, 1.053, 0.132, SAND), (2.132, 3.44, 1.132, 0.05, TRIM),
        (2.25, 3.408, 1.056, 0.19, STONE), (2.366, 3.54, 1.18, 0.065, TRIM),
        (2.429, 3.618, 1.24, 0.063, SAND), (2.565, 3.309, 1.046, 0.234, SAND),
        (2.698, 3.413, 1.148, 0.056, TRIM), (2.628, 1.29, 1.192, 0.327, SAND),
        (2.813, 1.41, 1.247, 0.058, TRIM), (2.871, 1.269, 1.046, 0.069, STONE),
    ]:
        box(color, x, y, z + h, w, d, t, 0.016)
    for i in range(-8, 9):
        box(SAND, x + 0.195 * i, y - 0.546, z + 2.247, 0.077, 0.061, 0.174, 0.007)
    box(STONE, x, y - 0.595, z + 2.609, 1.095, 0.028, 0.2)
    for i in range(-5, 6):
        ball(SAND, x + 0.094 * i, y - 0.616, z + 2.608, 0.033, 0.017, 0.072, 1)
    quadriga(x, y - 0.08, z + 2.901)
    # Projecting guard and customs houses, with gables as in the Berlin
    # Museum's 1830 lithograph "Das Brandenburger Thor in Berlin".
    for side in (1, -1):
        a = x + side * 2.354
        b = y - 0.475
        box(SAND, a, y, z + 0.63, 1.31, 0.42, 1.26, 0.026)
        for i in (-1, 0, 1):
            box("695556", a + 0.374 * i, y - 0.217, z + 0.727, 0.176, 0.032, 0.46, 0.011)
        for dx in (-0.553, -0.203, 0.203, 0.553):
            rod(SAND, (a + dx, b, z), (a + dx, b, z + 1.235), 0.079, 0.064, 12)
            box(TRIM, a + dx, b, z + 1.238, 0.17, 0.17, 0.069, 0.009)
        box(STONE, a, y - 0.19, z + 1.321, 1.374, 0.836, 0.166, 0.012)
        box(TRIM, a, y - 0.19, z + 1.413, 1.451, 0.911, 0.056, 0.012)
        relief(SAND, a, y - 0.188, z + 1.435, [(-0.68, 0), (0.68, 0), (0, 0.312)], 0.8)
        ball(STONE, a, y - 0.603, z + 1.559, 0.076, 0.023, 0.076)
        for s in (-1, 1):
            roof = box("9a7260", a + s * 0.34, y - 0.19, z + 1.605, 0.787, 0.911, 0.057, 0.01)
            roof.rotation_euler.y = s * 0.418


def house(x, y, w, h, brick):
    top = GROUND + h - 0.41
    slate = choice(("48455c", "5f4861", "824747", "974a42"))
    box(brick, x, y + 0.7, GROUND + h / 2 - 0.25, w, 1.4, h - 0.32, 0.023)
    for offset in (0.61, h - 0.438):
        box(SAND, x, y, GROUND + offset, w + 0.025, 0.115, 0.074, 0.014)
    for side in (-1, 1):
        roof = box(slate, x, y + 0.7 + side * 0.387, top + 0.226, w + 0.057, 0.937, 0.083, 0.022)
        roof.rotation_euler.x = -side * 0.562
    for dx in (-0.32, 0.32):
        box(brick, x + w * dx, y + 0.47, top + 0.466, 0.175, 0.161, 0.482, 0.017)
        box(slate, x + w * dx, y + 0.47, top + 0.714, 0.212, 0.211, 0.058, 0.01)
    box(brick, x, y + 0.704, top + 0.154, w, 0.686, 0.321)
    for dx in (-w * 0.486, w * 0.486):
        cap = relief(brick, x + dx, y + 0.7, top - 0.08, [(-0.742, 0), (0.742, 0), (0, 0.538)], 0.043)
        cap.rotation_euler.z = pi / 2
    if slate in ("48455c", "974a42"):
        for dx in (-0.347, 0.347):
            a = x + dx
            relief(SAND, a, y + 0.089, top, [(-0.107, 0), (0.107, 0), (0.107, 0.212),
                                                  (0, 0.32), (-0.107, 0.212)], 0.253)
            box("434059", a, y - 0.05, top + 0.139, 0.128, 0.046, 0.176)
    arched("a77360", x, y - 0.013, GROUND, 0.391, 0.634, 0.1)
    arched("49364a", x, y - 0.073, GROUND, 0.283, 0.565, 0.036)
    for floor in range(3):
        for col in [-1, 0, 1]:
            if col == floor == 0:
                continue
            a = x + col * w * 0.306
            b = GROUND + 0.334 + floor * (h - 1.073) / 2
            box("7c504b", a, y - 0.018, b, 0.247, 0.027, 0.391)
            box(choice(GLASS), a, y - 0.041, b, 0.18, 0.024, 0.314)
            box("714340", a, y - 0.056, b, 0.019, 0.009, 0.326)
            box("714340", a, y - 0.059, b + 0.048, 0.199, 0.013, 0.019)
            box(SAND, a, y - 0.034, b - 0.198, 0.277, 0.112, 0.048)


def square():
    box("836a75", 0, 14.2, GROUND - 0.06, 35, 23, 0.106)
    # Mottled pavers, gently staggered across the plaza.
    for j in range(21):
        y = 7.15 + j * 0.342
        for i in range(-9, 10):
            x = (i + 0.5 * (j % 2)) * 0.604
            if abs(x) <= 0.62 * y and (x * x + (y - 4) ** 2) > 18:
                color = choice(("846c81", "886f7d", "896a75", "947983", "87718a"))
                box(color, x, y, GROUND - 0.018, 0.598, 0.335, 0.034, 0.013)
    for x, y, r in [(-4.78, 9.1, 2.0), (6.19, 10.39, 1.82)]:
        profile(STONE, (x, y, GROUND), [(0, r), (0.087, r), (0.135, r - 0.04)], 40)
        profile("829350", (x, y, GROUND), [(0.12, r - 0.14), (0.16, r - 0.19)], 40)
    with layer("Balconies along the boulevard") as group:
        widths = [1.93, 1.68, 1.73, 1.71, 1.95]
        b = 2.79
        for i, width in enumerate(widths):
            a = b - width / 2
            house(a, 14.28, width, [2.12, 2.45, 1.974, 2.24, 2.325][i],
                  choice(("b77767", "c89675", "c8765b", "e3a264", "dcab89")))
            b -= width
            if i % 3 != 1:
                h = uniform(0.84, 1.26)
                rod("63392d", (b, 13.16, GROUND), (b, 13.16, GROUND + h), 0.079, 0.041)
                crown(b, 13.16, GROUND + h, 0.427 * h, LEAVES)
    turn(group, 2.79, 14.28, -0.659)
    for i in range(27):
        a = -15 + i * 1.16
        crown(a, 24.7, GROUND + uniform(0.03, 0.446), uniform(0.614, 1.014), LEAVES)
    for x, y, r in [(-4.41, 9.46, 0.51), (-3.63, 9.82, 0.393), (5.483, 10.53, 0.739)]:
        rod("644038", (x, y, GROUND + 0.1), (x, y, GROUND + 1.87 * r), 0.087, 0.05)
        crown(x, y, GROUND + 1.863 * r, r, LEAVES)
    for x in (-4.55, -4.12, 5.11, 5.48):
        crown(x, 8.95, GROUND + 0.182, 0.364, LEAVES)


def balcony(x, y, z):
    # A narrow portrait shows the terrace floor and the base of the railing.
    box(STONE, 0, y, z - 1.255, 5.85, 0.413, 0.17, 0.038)
    box("b07861", 0, y, z - 1.402, 5.85, 0.385, 0.221, 0.026)
    box(SAND, 0, y, z - 1.519, 5.85, 0.486, 0.081, 0.021)
    box("9f735f", 0, 2.66, z - 1.641, 5.91, 2.726, 0.199)
    for i in range(7):
        for j in range(4):
            box(("a16d62", "95635b", "9d6961")[(i * 2 + j) % 3],
                (i - 3) * 0.813, 1.52 + j * 0.546, z - 1.566, 0.807, 0.54, 0.073, 0.015)
    # The capstone is a perch, raised a little above the turned balusters.
    box(STONE, 0, y, z - 0.408, 5.4, 0.28, 0.132, 0.042)
    box(STONE, 0, y, z - 0.473, 5.4, 0.235, 0.112, 0.021)
    for i in range(-4, 9):
        a = x + i * 0.417
        if abs(a - x) < 0.3 or abs(a) > 2.37:
            continue
        box(SAND, a, y, z - 0.534, 0.214, 0.214, 0.076, 0.021)
        profile(STONE, (a, y, z), [
            (-1.23, 0.122), (-1.09, 0.12), (-0.98, 0.07), (-0.893, 0.062), (-0.848, 0.099),
            (-0.822, 0.134), (-0.776, 0.138), (-0.739, 0.134), (-0.641, 0.073), (-0.599, 0.069),
            (-0.584, 0.074), (-0.569, 0.094), (-0.526, 0.094),
        ], 16)
    for a in (x, x + 9 * 0.417):
        box(STONE, a, y, z - 0.838, 0.535, 0.501, 1.21, 0.039)
        box("b3745c", a, y - 0.247, z - 0.694, 0.369, 0.04, 0.545, 0.018)
        box(STONE, a, y - 0.258, z - 0.694, 0.319, 0.044, 0.491, 0.021)
        box(STONE, a, y, z - 0.26, 0.588, 0.559, 0.123, 0.036)
        box(SAND, a, y, z - 0.17, 0.674, 0.624, 0.134, 0.036)
        box(SAND, a, y, z - 0.099, 0.551, 0.516, 0.197, 0.09, segments=5)
    for i in range(19):
        a = -2.64 + 0.309 * i
        crown(a, y + 0.611, z - 0.886 - 0.116 * cos(a), uniform(0.31, 0.497), LEAVES)


def minerva(x, y, z):
    # A small, rounder carving of the gallery owl. Keep the gold eye rings,
    # three forehead marks and overlapping flight feathers legible at 120 px.
    cream, buff, sepia = "ffe3b8", "cb9270", "6e493e"
    ink, ochre = "402933", "f6a93d"

    def oval(color, dx, dy, dz, w, d, h, tilt=0, detail=2):
        ob = ball(color, x + dx, y + dy, z + dz, w, d, h, detail)
        ob.rotation_euler.y = tilt

    def feather(color, a, b, width):
        # Taper each small plume to a curved point.
        p, q = a, b
        path = []
        for t, r in [(0, 0.15), (0.23, 0.77), (0.46, 1), (0.68, 0.84), (1, 0.05)]:
            path.append((x + p[0] + (q[0] - p[0]) * t, y + p[1] + (q[1] - p[1]) * t - 0.009 * sin(pi * t),
                         z + p[2] + (q[2] - p[2]) * t, width * r))
        tube(color, path, n=8, name="Plume")

    for i in range(3):
        oval("845240", -0.137 - i * 0.036, 0.076, 0.174, 0.055, 0.051, 0.181, 0.38)
    # Toes wrapping forward on the stone.
    for s in (-1, 1):
        oval(ochre, s * 0.078, 0, 0.092, 0.032, 0.037, 0.085)
        oval(buff, s * 0.083, 0.012, 0.143, 0.071, 0.088, 0.106, s * 0.09)
        for i in (-1, 0, 1):
            a = x + s * 0.078 + i * 0.037
            tube(ochre, [(x + s * 0.078, y - 0.011, z + 0.045, 0.028),
                         (a, y - 0.061, z + 0.03, 0.022),
                         (a + i * 0.009, y - 0.109, z + 0.016, 0.014)], steps=3)
            oval(ink, a - x + i * 0.01, -0.115, 0.015, 0.012, 0.015, 0.014)
    oval(buff, 0, 0.014, 0.333, 0.213, 0.18, 0.254, detail=3)
    oval("efd1a1", 0.018, -0.039, 0.339, 0.164, 0.156, 0.224, detail=3)
    for s in (-1, 1):
        oval("8d5d4c", s * 0.169, 0.009, 0.343, 0.094, 0.155, 0.211, -s * 0.127, 3)
        for i in range(3):
            a, b = s * (0.129 + i * 0.037), -0.122 + i * 0.025
            feather("704539", (a, b, 0.386), (a + s * 0.041, b + 0.054, 0.132 + i * 0.019), 0.038)
            feather(("aa6b52", "c08765", "a0644b")[i], (a - s * 0.022, b, 0.485),
                    (a + s * 0.022, b - 0.023, 0.262 + i * 0.029), 0.042)
            feather("ce986c", (a - s * 0.024, b, 0.487), (a + s * 0.014, b - 0.048, 0.389), 0.033)
        for i in range(2):
            feather("996046", (0.086 * s, -0.172, 0.386 - i * 0.065),
                    (0.023 * s, -0.193 + i * 0.009, 0.332 - i * 0.065), 0.014)
    feather("996046", (0, -0.181, 0.438), (0, -0.198, 0.356), 0.015)
    for i in (-1, 0, 1):
        feather(cream, (i * 0.052, -0.141, 0.545), (i * 0.055, -0.189, 0.423 + abs(i) * 0.023), 0.04)
    oval(buff, 0, 0, 0.603, 0.225, 0.182, 0.192, detail=3)
    for s in (-1, 1):
        oval("a16d54", s * 0.162, 0.019, 0.593, 0.067, 0.134, 0.134, -s * 0.21)
        oval(cream, s * 0.087, -0.136, 0.591, 0.109, 0.073, 0.112, s * 0.28, 3)
        oval(ink, s * 0.087, -0.191, 0.605, 0.055, 0.027, 0.055, detail=3)
        oval(ochre, s * 0.087, -0.205, 0.605, 0.046, 0.021, 0.046, detail=3)
        oval("211b23", s * 0.084, -0.221, 0.608, 0.026, 0.012, 0.027, detail=3)
        oval("*fff4c4/1.2", s * 0.084 - 0.009, -0.232, 0.618, 0.006, 0.003, 0.006)
        tube(sepia, [(x + s * a, y + b, z + c, r) for a, b, c, r in [
            (0, -0.203, 0.604, 0.005), (0.062, -0.207, 0.66, 0.022),
            (0.131, -0.167, 0.694, 0.03), (0.203, -0.11, 0.714, 0.021),
            (0.256, -0.078, 0.703, 0.002),
        ]], steps=3, name="Brow")
        feather(sepia, (0.076 * s, -0.109, 0.754), (0.019 * s, -0.183, 0.677), 0.016)
    feather(sepia, (0, -0.07, 0.784), (0, -0.156, 0.723), 0.018)
    tube(ink, [(x, y - 0.192, z + 0.571, 0.016), (x, y - 0.21, z + 0.539, 0.026),
               (x, y - 0.218, z + 0.489, 0.001)], steps=3, name="Beak")


def linden():
    # Lay the canopy out in the 896 x 1008 camera gate. All leaves have
    # thickness and a central fold, so they also catch light in parallax.
    scale = 3.44 / 907.2

    def at(x, z, depth=0):
        return ((x - 448) * scale, 3.44 + depth * scale, (504 - z) * scale)

    def twig(path):
        tube("644031", [(*at(x, z), r * scale) for x, z, r in path], steps=4, name="Linden")

    twig([(-162, 282, 28), (-63, 188, 21), (58, 89, 15), (163, 61, 11),
          (219, 62, 9), (324, 13, 7), (436, -48, 3)])
    twig([(-88, 225, 17), (-5, 188, 9), (39, 140, 5), (106, 181, 1)])
    twig([(87, 82, 10), (175, -12, 7), (229, -53, 2)])
    twig([(282, 36, 6), (346, 26, 3), (394, 64, 1)])
    twig([(333, 5, 7), (401, -25, 4.6), (494, -80, 3), (543, -107, 1)])

    def leaf(ax, az, length, tilt, offset, color):
        def point(w, h, depth):
            return at(ax + length * (w * cos(tilt) + h * sin(tilt)),
                      az + length * (h * cos(tilt) - w * sin(tilt)), offset + length * depth)

        tube("6d6b3b", [at(ax, az), point(0.04, 0.1, 0), point(0, 0.22, 0)], 0.007, n=6, steps=3)
        def blade(u, v):
            a = tau * u
            radius = (max(0, sin(v * pi)) ** 0.58) * (1 - v) ** 0.6
            # Twin lobes at the stem and a long, tapered drip tip.
            w = 0.553 * radius * cos(a)
            h = 0.195 + 0.806 * v - 1.22 * abs(w) * (1 - v)**3
            d = 0.123 * radius * sin(a) + 0.31 * abs(w) - 0.068 * v**3
            return point(w, h, d)

        surface(color, 16, 11, blade, "Linden leaf", flip=True)
        tube("748054", [point(0, h, d) for h, d in [(0.19, -0.025), (0.32, -0.066),
             (0.51, -0.093), (0.71, -0.081), (0.94, -0.063)]], 0.003, n=5, steps=3)

    for i, (x, z, length, angle, depth) in enumerate([
        (-65, 221, 117, 0.59, -16), (-1, 181, 94, 0.21, 30), (43, 144, 118, 0.68, -23),
        (61, 149, 94, 1.07, 19), (8, 114, 103, -1.56, -21), (29, 114, 105, -2.96, 2),
        (121, 54, 102, 0.42, -8), (96, 77, 87, -0.3, 24), (159, 58, 86, 0.7, 23),
        (106, 66, 122, -2.84, -45), (154, 23, 97, -2, -29), (219, 61, 91, 0.96, 26),
        (270, 39, 99, 0.64, -9), (271, 46, 67, -0.01, 19), (265, 48, 101, -2.23, -42),
        (326, 19, 87, -2.08, -20), (346, 23, 79, 0.26, -47), (357, 26, 95, 1.11, -27),
        (380, -13, 72, 1.63, -15), (-69, 68, 94, 0.22, -15),
        (335, -8, 77, -1.75, -43), (449, -53, 104, -2.39, -18), (520, -97, 96, 1.86, -15),
        (472, -62, 78, 1.09, 11), (163, 8, 91, 2.62, 13), (49, 34, 97, 3.08, 2),
    ]):
        leaf(x, z, length, angle, depth, ("354e46", "3d5851", "516351", "314941")[i % 4])
    for x, z in [(42, 157), (223, 61), (350, 29), (499, -82)]:
        for i in (-1, 0, 1):
            end = at(x + i * 13, z + 48 - 14 * abs(i), -56 + 10 * i)
            tube("908047", [at(x, z), at(x + i * 7, z + 14, -33), end], 0.006, n=5, steps=3)
            ball("eda647", *end, 0.035, 0.032, 0.039)


def build():
    with layer("Last light"):
        twilight()
    with layer("Linden canopy"):
        linden()
    with layer("Unter den Linden"):
        square()
    with layer("Brandenburg Gate") as group:
        gate(4.17, 12.87)
    turn(group, 4.17, 12.87, -0.585)
    with layer("Sandstone terrace"):
        balcony(-1.371, 3.68, -0.96)
    with layer("Owl of Minerva") as group:
        minerva(-1.371, 3.68, -0.956)
    turn(group, -1.371, 3.68, 0.486)
