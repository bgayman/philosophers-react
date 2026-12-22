"""Foucault. Tiered, blue-upholstered lecture theatre in Paris."""

from math import cos, pi, sin
from random import choice, uniform

from landscape import cloud
from studio import (
    ball,
    box,
    horizon,
    layer,
    light,
    ring,
    rod,
    sky,
    surface,
    tube,
)

OAK = "a6633b"
CREAM = "ffe6c2"
BLUE = ("5c7596", "6984a3", "607e9b", "7189a5")
FLOOR = -1.843
FILL = 0.41


def roofs():
    horizon(32, [(-0.1, "f7bf99"), (0.091, "fff1cd"), (0.286, "b5d4ef"), (0.5, "92b2d4")])
    cloud(-3.651, 24, 4.063, 3.96)
    cloud(1.177, 24, 5.023, 2.87)
    for i in range(5):
        x, y = -8 + i * 4.07, 17 + uniform(-1.274, 0.982)
        z = uniform(1.263, 1.607)
        box(choice(("d99f77", "ffe1a6", "f4c497")), x, y, z - 2.522, 4, 1.761, 5.044)
        box("f4dfbc", x, y, z, 4.075, 1.817, 0.123, 0.014)
        box("696574", x, y - 0.418, z + 0.401, 4.01, 0.739, 0.824).rotation_euler.x = -0.28
        box("514d5a", x, y, z + 0.811, 4.098, 1.493, 0.073)
        for k in range(4):
            a = x + (k - 1.5) * 0.908
            for j in [0, 1, 2]:
                h = 0.387 if j == 0 else 0.786
                c = z + 0.312 - j * 1.096
                box("ffe4bd", a, y - 0.894, c, 0.468, 0.151, h + 0.106)
                box("8e8891", a, y - 0.989, c, 0.358, 0.052, h)
                box("f2d7af", a, y - 1.026, c, 0.036, 0.052, h)
                box("ffefcc", a, y - 0.919, c + h * 0.5 + 0.05, 0.538, 0.327, 0.089, 0.012)
        box("5a4542", x, y - 1.166, z - 0.939, 3.992, 0.047, 0.046)
        for j in range(42):
            box("584337", x - 1.941 + j * 0.094, y - 1.166, z - 1.039, 0.018, 0.025, 0.216)
        box("e4aa7e", x - 0.951, y + 0.054, z + 1.006, 0.456, 0.448, 0.665)
        for k in range(3):
            rod(
                "c16644",
                (x - 1.119 + k * 0.165, y + 0.054, z + 1.32),
                (x - 1.119 + k * 0.165, y + 0.054, z + 1.577),
                0.061,
                n=8,
            )


def hall():
    y = 11.472
    for x in [-2.18, 0.42, 3.02]:
        for a in [-0.677, 0.677, 0]:
            box(CREAM, x + a, y, 1.657, 0.119 if a else 0.067, 0.292, 3.13, 0.012)
        for z in [0.1, 0.86, 1.595, 2.398, 3.116]:
            box("ffe3b3", x, y, z, 1.418, 0.186, 0.062, 0.009)
        box("e1b784", x, 11.219, 3.115, 1.401, 0.149, 0.145, 0.017)
        rod(OAK, (x - 0.786, 11.064, 3.193), (x + 0.786, 11.064, 3.193), 0.053)
        for k in [-1, 1]:
            ball("84412a", x + k * 0.772, 11.064, 3.193, 0.081)
    for x in [-3.479, -0.88, 1.72, 4.321]:
        box("f1cda5", x, y, 1.718, 1.208, 0.54, 3.796, 0.022)
        box("f7dcba", x, 11.11, 3.646, 0.465, 0.481, 0.869, 0.026)
        for a in [-0.126, 0.126]:
            tube(
                CREAM,
                [
                    (x + a, 10.945, 3.233, 0.073),
                    (x + a, 10.859, 3.472, 0.087),
                    (x + a, 10.762, 3.742, 0.115),
                    (x + a, 10.547, 3.88, 0.13),
                ],
                n=9,
                steps=4,
            )
    box("f1ceaa", 0.391, y, 4.407, 10.122, 0.54, 2.431)
    box("ac6c46", 0.346, 11.439, -0.98, 11.479, 0.541, 2.039)
    for i in range(17):
        x = -3.802 + i * 0.551
        box("ac6941", x, 11.148, -0.412, 0.489, 0.063, 0.756, 0.016)
        box("b9794f", x, 11.109, -0.412, 0.439, 0.035, 0.704, 0.019)
    box("ce9461", 0.447, 11.06, 0.029, 10.227, 0.319, 0.114, 0.021)
    box("fae0b9", 0.39, 5.769, 4.757, 11.091, 13.246, 0.225)
    for v in [7.159, 9.711, 10.959]:
        for dz, w, d in [(0, 0.294, 0.982), (-0.524, 0.359, 0.084)]:
            box(CREAM, 0.457, v, 4.286 + dz, 10.083, w, d, 0.029)
    # High blackboard on the left, woodwork below.
    for side in [-1, 1]:
        a = 0.44 + side * 4.348
        box("f6d7b1", a, 6.32, 2.063, 0.309, 10.883, 6.09)
        for z, w, h in [(3.68, 0.287, 0.069), (3.783, 0.381, 0.145), (3.91, 0.465, 0.093)]:
            box(CREAM, a - side * 0.118, 6.32, z, w, 10.883, h, 0.016)
        box("a96847", a - 0.141 * side, 6.29, -0.942, 0.265, 10.869, 1.939)
        box("c18557", a - 0.202 * side, 6.29, 0.048, 0.333, 10.87, 0.089, 0.012)
        for j in range(13):
            box("8c4d31", a - 0.286 * side, 2.77 + j * 0.641, -0.694, 0.035, 0.061, 1.42, 0.007)
    box("362f30", -3.488, 5.971, 0.52, 0.241, 4.206, 3.866, 0.037)
    for z in [-1.487, -0.853, 2.53]:
        box("a66239", -3.345, 5.919, z, 0.344, 4.38, 0.152, 0.025)
    for v in (4.091, 8.108):
        box("934d2e", -3.374, v, 0.514, 0.317, 0.189, 4.113, 0.021)
    rod("f8dfbd", (-3.127, 7.301, -0.756), (-3.127, 7.694, -0.756), 0.039)
    for k in (5.021, 8.708):
        box("a86b47", -3.491, k, 1.53, 0.424, 0.484, 0.527, 0.066)
        rod("71513f", (-3.182, k - 0.074, 1.533), (-3.376, k - 0.074, 1.533), 0.136, n=14)
    for j in range(62):
        box(
            choice(("bc8055", "bc8158", "bf875e")), 0, 1.9 + 0.16 * j, FLOOR - 0.046, 10.194, 0.16, 0.091, 0.003
        )


def seat(angle, radius, z):
    """Each chair follows the local tangent of a circular row."""
    u, v = cos(angle), sin(angle)
    x, y = -2.073 + radius * u, 3.614 + radius * v

    def panel(color, offset, distance, h, w, d, height, bevel=0):
        ob = box(
            color,
            x + u * distance + v * offset,
            y + v * distance - u * offset,
            z + h,
            w,
            d,
            height,
            bevel,
            segments=2,
        )
        ob.rotation_euler.z = angle - pi / 2
        return ob

    upholstery = choice(BLUE)
    panel("865237", 0, 0.16, 0.401, 0.382, 0.057, 0.42, 0.024).rotation_euler.x = -0.107
    panel(upholstery, 0, 0.081, 0.477, 0.41, 0.155, 0.334, 0.075).rotation_euler.x = -0.127
    panel("955632", 0, -0.021, 0.237, 0.388, 0.376, 0.087, 0.021)
    panel(upholstery, 0, -0.049, 0.309, 0.381, 0.345, 0.105, 0.039)
    panel("8e4e2d", 0.207, 0.026, 0.207, 0.046, 0.214, 0.407, 0.012)
    panel("bd7643", 0.207, -0.057, 0.42, 0.073, 0.361, 0.059, 0.021)
    panel("8f502e", 0.207, 0.027, 0.029, 0.083, 0.29, 0.056, 0.009)


def tiers():
    for j in range(8):
        z = FLOOR + j * 0.154
        radius = 3.553 + j * 0.487 + (0.48 if j >= 3 else 0)

        def pad(u, v, radius=radius, j=j, z=z):
            angle = -0.034 + 1.633 * v
            r = radius - 0.262 + u * (1.028 if j == 2 else 0.52)
            return -2.073 + r * cos(angle), 3.614 + r * sin(angle), z

        if j:
            surface("a46344", 4, 48, pad, "Tier")

            def riser(u, v, pad=pad):
                x, y, h = pad(0, v)
                return x, y, h - 0.195 + u * 0.195

            surface("8c5034", 2, 48, riser, "Riser")
            box("a96942", -2.979, 3.614 + radius, z - 0.115, 2.01, 0.512, 0.23, 0.016)
            box("c5895a", -2.979, 3.366 + radius, z - 0.027, 2.01, 0.051, 0.047, 0.009)
        for i in range(24):
            angle = pi / 2 - i * 0.429 / radius
            if angle < 0.028 or radius * cos(angle) > 6.79:
                break
            seat(angle, radius, z)


def lectern():
    box("a9653c", 0, 2.179, -0.951, 3.92, 0.547, 0.123, 0.019)
    box("774228", 0, 2.023, -1.334, 3.852, 0.162, 0.807, 0.023)
    for i in range(6):
        box("ffecbd", 0.733, 2.167, -0.882 + i * 0.007, 0.511, 0.327, 0.008, 0.003).rotation_euler.z = uniform(
            -0.077, 0.047
        )
    # Portable cassette recorder, tape window, spools, speaker grille and keys.
    x, y, z = -0.788, 2.135, -0.889
    box("53423a", x, y, z + 0.032, 0.321, 0.363, 0.064, 0.012)
    box("9b8a72", x, y, z + 0.063, 0.313, 0.352, 0.013, 0.005)
    box("302624", x, y - 0.036, z + 0.076, 0.275, 0.124, 0.017, 0.005)
    for i in range(12):
        box("4a3830", x, y + 0.05 + 0.0091 * i, z + 0.071, 0.242, 0.004, 0.004)
    for side in [-1, 1]:
        a = x + side * 0.061
        for k, c in enumerate(["c9b89e", "534137", "d4c19d"]):
            rod(c, (a, y - 0.038, z + 0.08), (a, y - 0.038, z + 0.087 + k * 0.001), 0.029 - 0.011 * k, n=17)
    for i in range(6):
        box(
            "b44b35" if i == 5 else "dfc5a3",
            x + (i - 2.5) * 0.047,
            y - 0.142,
            z + 0.077,
            0.043,
            0.061,
            0.026,
            0.004,
        )
    # Gooseneck and microphone grille.
    rod("473632", (-0.439, 2.132, z), (-0.439, 2.132, z + 0.047), 0.102, n=32)
    tube(
        "493833",
        [
            (-0.439, 2.132, z + 0.022),
            (-0.439, 2.166, -0.663),
            (-0.459, 2.167, -0.596),
            (-0.508, 2.152, -0.547),
            (-0.592, 2.147, -0.503),
        ],
        0.02,
        n=12,
        steps=5,
    )
    rod("4b3a33", (-0.532, 2.152, -0.526), (-0.641, 2.138, -0.49), 0.033, 0.062, n=18)
    ball("483731", -0.652, 2.135, -0.482, 0.062, level=3)
    for i in range(7):
        ring("8c775e", -0.67 + 0.009 * i, 2.135, -0.482 - 0.003 * i, 0.058, 0.0018, 20, 4, (0, 0.33, 1.57))


def build():
    sky("ffecda", 0.838)
    light("ffe7bb", 3.821, (4, 14, 6.53), 0.102, (-2, 6, 0), True)
    light("fff1db", 379, (0, 4, 3.93), 5.52, (0, 7, -0.451))
    light("ffcca2", 58, (-1.193, 1.146, 1.994), 2.94, (-0.168, 2.44, -0.815))
    light("ffe2a4", 109, (0.412, 11.968, 2.388), 1.786, (1, 4, -1.843))
    light("ffd5a4", 547, (1.122, 12.145, 3.228), 4.236, (0.063, 17, 0.457))
    with layer("Paris beyond the windows"):
        roofs()
    with layer("Tall windows and blackboard"):
        hall()
    with layer("Raked seating"):
        tiers()
    with layer("Lecture notes and tape recorder"):
        lectern()
