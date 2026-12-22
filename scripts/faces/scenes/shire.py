"""Cottage cut into a rolling meadow, framed by a spreading oak."""

from math import cos, pi, sin, sqrt
from random import choice, uniform

from props import cloud, hills
from studio import ball, box, horizon, light, ring, rod, sculta, sky


def oak(x, y, z, h):
    trunk = "644239"
    rod(trunk, (x, y, z), (x + 0.06, y, z + h * 0.62), h * 0.076, h * 0.042, 9, False)
    for i in range(9):
        a = i * 2.4
        tip = x + cos(a) * h * 0.29, y + sin(a) * h * 0.23, z + uniform(0.7, 0.97) * h
        elbow = x + 0.08 + h * cos(a) * 0.15, y + sin(a) * h * 0.11, z + h * 0.59
        rod(trunk, (x + 0.04, y, z + h * 0.41), elbow, 0.032 * h, 0.021 * h, 7)
        rod(trunk, elbow, tip, 0.022 * h, 0.01 * h, 7)
        for j in range(3):
            r = h * uniform(0.131, 0.213)
            ball(
                choice(("578737", "8aa441", "377442", "87aa32")),
                tip[0] + uniform(-r, r),
                tip[1],
                tip[2] - 0.19 * j,
                r * 1.33,
                r,
                r * 0.83,
                2,
                False,
            )


def garden(x, y, z):
    for i in range(30):
        a, b, h = x + uniform(-0.67, 0.64), y + uniform(-0.24, 0.25), uniform(0.13, 0.52)
        rod("698737", (a, b, z), (a, b, z + h), 0.017, 0.009, 5)
        ball(
            choice(("568c29", "83a639", "487243")), a - 0.015, b, z + h * 0.47, 0.059, 0.034, 0.138, 1
        ).rotation_euler.y = uniform(-1, 1)
        ball(
            choice(("f3b229", "f5804e", "fff6ce", "db3541", "fbe17d")), a, b, z + h, 0.057, 0.043, 0.059, 2
        )
        ball("fc9c1a", a, b - 0.04, z + h, 0.024, level=1)


def build():
    sky("d5e9ff", 0.65)
    light("ffdf9c", 3.8, (-4, 0.6, 7), 0.19, (0, 4, 0), True)
    horizon(36, [(-0.08, "ffebac"), (0.12, "aae0f5"), (0.48, "418bd0")])
    for x, z, w in [(-14, 7, 6.5), (-0.8, 9, 7), (7, 5.8, 2.7), (12, 11, 6)]:
        cloud(x, 29, z, w)
    hills(28, 2.12, 3.9, "*7ca597/1")
    hills(18, 0.69, 2.48, "78a34a")
    box("80a044", 0, 8, -1.45, 28, 17, 0.35)
    box("8aad3b", 0, 2, -1.32, 16, 5, 0.115)
    for i in range(13):
        x = uniform(-8, 9)
        ball(
            choice(("779e36", "81b147", "819a3d")),
            x,
            11.3,
            -1.55,
            uniform(2.1, 4),
            4,
            uniform(0.87, 2.37),
            2,
        )
    oak(-2.24, 4.74, -1.35, 3.83)
    oak(-5.18, 7.4, -1.27, 3.14)
    house = 2.04
    sculta("roundhouse", "ffddaa", (house, 5.37, 0.035))
    # A cap of turf, eaves and a chimney built out of mismatched brick.
    ball("649332", house, 7.68, -0.82, 4.47, 2.035, 2.94, 3)
    for i in range(24):
        a = i * 0.31 - 1.62
        h = 1.37 - abs(a - house) ** 2 * 0.018
        ball(
            choice(("608628", "749334", "73952c", "85a140")),
            a,
            5.41,
            h,
            0.57,
            0.65,
            uniform(0.24, 0.42),
            2,
            False,
        )
    for a in (-1.29, 5.31):
        ball("60882e", a, 6.81, -1.07, 1.53, 1.46, 2.93, 2)
    box("683d28", house, 5.15, 1.16, 6.28, 0.36, 0.19, 0.024)
    for i in range(6):
        box("a25d40", 1.93, 6.31, 2.04 + 0.123 * i, 0.49, 0.54, 0.114, 0.009)
    box("815043", 1.93, 6.31, 2.75, 0.63, 0.68, 0.143, 0.02)
    for x in (1.81, 2.045):
        rod("9e5836", (x, 6.31, 2.82), (x, 6.31, 3.04), 0.094, 0.113, 10)
    # Fit planks to the opening. The brass doorknob sits at its center.
    for i in range(-6, 7):
        t = i * 0.152
        box(
            choice(("347044", "34754c", "38633e")),
            house + t,
            5.344,
            -0.12,
            0.146,
            0.1,
            2 * sqrt(1.025 - t * t),
            0.008,
        )
    for r, t, c in [(0.99, 0.103, "583424"), (0.91, 0.037, "cf984f"), (0.855, 0.018, "254434")]:
        ring(c, house, 5.21, -0.12, r, t, 56, 8)
    for i in range(26):
        a = (i + 0.5) * pi / 13
        ball("ce8b35", house + cos(a) * 0.795, 5.27, -0.12 + sin(a) * 0.795, 0.025, level=1)
    ring("c69254", house, 5.28, -0.12, 0.111, 0.022, 24)
    ball("fcc24c", house, 5.18, -0.12, 0.112, 0.14, 0.112)
    for x in (house - 1.97, house + 1.97):
        ring("764126", x, 5.215, 0.075, 0.512, 0.105)
        rod("*ffba56/1.3", (x, 5.32, 0.075), (x, 5.42, 0.075), 0.51, n=36)
        box("583829", x, 5.22, 0.075, 0.88, 0.09, 0.062)
        box("583829", x, 5.22, 0.075, 0.062, 0.09, 0.88)
    for a in (house - 1.23, house + 1.23):
        box("644634", a, 5.06, 0.43, 0.22, 0.22, 0.345, 0.034)
        box("*ffc366/1.3", a, 4.985, 0.43, 0.185, 0.11, 0.236)
        rod("7a4532", (a, 5.05, 0.598), (a, 5.05, 0.745), 0.202, 0.036, 4, False)
    for i in range(11):
        y = 4.81 - i * 0.356
        box(
            choice(("c49c6c", "e0b081", "b59a74")), house - i * 0.062, y, -1.245, 1.51, 0.35, 0.103, 0.036
        ).rotation_euler.z = uniform(-0.065, 0.065)
    # Oak gate, two rails, and beds of flowers along the path.
    for j in range(8):
        x = -3.62 + 0.579 * j
        box("bd9054", x, 3.49, -0.877, 0.127, 0.117, uniform(0.83, 1.01), 0.024).rotation_euler.y = uniform(
            -0.08, 0.08
        )
    for z in (-0.69, -0.978):
        box("bb804b", -1.62, 3.59, z, 4.23, 0.108, 0.108, 0.016)
    for a, b in [(-1.14, 2.93), (0.36, 3.03), (2.21, 3.08), (-0.62, 4.5)]:
        garden(a, b, -1.245)
