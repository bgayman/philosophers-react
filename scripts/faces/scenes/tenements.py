"""Laundry day, looking across a Lower East Side courtyard."""

from math import cos, pi, sin
from random import choice, uniform

from studio import box, horizon, light, mesh, ring, rod, sky

IRON = "32333e"
SILL = "e3bf95"


def tenement(x, y, angle, roof, brick):
    def point(u, v, z):
        return (x + cos(angle) * u - sin(angle) * v, y + cos(angle) * v + sin(angle) * u, z)

    def block(color, u, v, z, w, d, h):
        box(color, *point(u, v, z), w, d, h).rotation_euler.z = angle

    def rail(a, b, r=0.021):
        rod(IRON, point(*a), point(*b), r, n=6)

    block(brick, 0, 1.14, roof - 4.24, 4.32, 2.28, 8.48)
    block("7a4031", 0, 0, roof, 4.68, 0.352, 0.19)
    block(SILL, 0, 0, roof + 0.113, 4.82, 0.457, 0.078)
    block("783e31", 0, 0.33, roof + 0.31, 4.31, 0.27, 0.411)
    for i in range(18):
        block("ae7053", i * 0.238 - 2, -0.125, roof - 0.15, 0.13, 0.207, 0.205)
    # Pick out just a few courses of masonry.
    for j in range(53):
        for i in range(4):
            a = (int(uniform(0, 16)) + 0.5 * (j % 2)) * 0.264 - 2.035
            block(
                choice(("b46742", "b25332", "d47853", "93422f")),
                a,
                -0.004,
                roof - 0.124 * j - 0.34,
                0.25,
                0.012,
                0.1,
            )
    for sign in (-1, 1):
        rail((sign * 2.05, -0.07, roof - 7), (sign * 2.05, -0.07, roof - 0.15), 0.054)
    for j in range(4):
        z = roof - 1.963 - j * 2.011
        for a in (-1.37, 0, 1.37):
            block("693330", a, -0.041, z + 0.719, 1, 0.089, 1.53)
            block("ebce99", a, -0.081, z + 0.71, 0.908, 0.079, 1.454)
            for k in (0, 1):
                pane = choice(("*dda765/.84", "*ffda8b/1", "*263045/1", "*4f5c6e/1", "*33506b/1"))
                block(pane, a, -0.126, z + 0.386 + 0.662 * k, 0.763, 0.022, 0.61)
            block("a9866b", a, -0.151, z + 0.701, 0.028, 0.024, 1.32)
            block(SILL, a, -0.088, z + 1.516, 1.097, 0.226, 0.119)
            block(SILL, a, -0.093, z - 0.022, 1.024, 0.321, 0.103)
            if uniform(0, 1) < 0.73:
                block("dfad80", a, -0.156, z + 1.232, 0.777, 0.026, 0.278)
        # Cast-iron platforms, bars and zig-zag stairs.
        z -= 0.173
        block(IRON, 0, -0.486, z, 3.48, 1.01, 0.079)
        for h in (0.168, 0.741):
            rail((-1.74, -0.98, z + h), (1.74, -0.98, z + h), 0.03)
            for end in (-1.74, 1.74):
                rail((end, -0.98, z + h), (end, 0, z + h), 0.032)
        for k in range(20):
            a = k * 3.48 / 19 - 1.74
            rail((a, -0.98, z), (a, -0.98, z + 0.74), 0.013)
        if j == 3:
            break
        side = (-1) ** j
        for h in (0, 0.591):
            rail((1.205 * side, -1.402, z + h), (-1.205 * side, -1.402, z - 2.011 + h), 0.025)
        for i in range(12):
            a = 1.205 * side * (1 - 2 * i / 12)
            step = z - 2.011 * i / 12
            block(IRON, a, -1.183, step, 0.229, 0.443, 0.037)
            if i % 2 == 0:
                rail((a, -1.4, step), (a, -1.4, step + 0.589), 0.016)


def washing(y, height, scale):
    def cord(a):
        return height + 0.175 * a * a

    for i in range(24):
        a, b = (i - 12) * 0.307, (i - 11) * 0.307
        rod("5c483c", (a, y, cord(a)), (b, y, cord(b)), 0.009, n=5)
    for i in range(9):
        x = (i - 4) * 0.479
        h = uniform(0.32, 0.63) * scale
        w = uniform(0.26, 0.39) * scale
        points, faces = [], []
        for k in range(8):
            a = x + (k / 7 - 0.5) * w
            for t in (0, 0.34, 1):
                points.append((a + 0.133 * t, y + sin(k * 1.67) * 0.031 - t * t * 0.15, cord(a) - h * t))
        for k in range(7):
            for j in (0, 1):
                n = k * 3 + j
                faces.append((n, n + 1, n + 4, n + 3))
        mesh(choice(("e0e7ed", "718ea2", "ffdfb7", "faf4e3", "c65444", "e8dfa4")), points, faces, "Laundry")
        for a in (x - 0.36 * w, x + 0.36 * w):
            box("bf8d55", a, y - 0.025, cord(a), 0.026, 0.038, 0.083)


def build():
    sky("bbd4ff", 0.66)
    light("ffd399", 4.39, (-4.1, 0.7, 7), 0.135, (0, 5, 0), True)
    horizon(40, [(-0.08, "ffd9ab"), (0.115, "ffd3ab"), (0.32, "9cd6ee"), (0.58, "5897cc")])
    tenement(-2.98, 6.71, 0.54, 2.634, "ae5233")
    tenement(3.12, 6.05, -0.48, 1.77, "a44c34")
    for i in range(9):
        x, y = (i - 4) * 2.65, uniform(12, 18)
        z = uniform(0.5, 2.21)
        box(choice(("975447", "d59d75", "b5654a")), x, y, z - 4.2, 2.91, 2, 8.37)
        box("70443f", x, y, z, 3, 2.37, 0.23)
        for j in range(15):
            box(
                choice(("*ffcd88/.8", "*454159/1")),
                x + (j % 3 - 1) * 0.887,
                y - 1.017,
                z - 0.87 - j // 3 * 1.48,
                0.464,
                0.12,
                0.87,
            )
        for dx in (0.45, 1.065):
            box("824333", x + dx, y, z + 0.371, 0.32, 0.346, 0.975)
    # A wooden rooftop water tank with a conical roof and iron bands.
    a = 2.998
    for k in (-0.55, 0.55):
        rod(IRON, (a + k, 8.85, 1.1), (a + k, 8.85, 2.545), 0.053)
        rod(IRON, (a - k, 8.85, 1.1), (a + k, 8.85, 2.515), 0.039)
    rod("996342", (a, 8.85, 2.401), (a, 8.85, 3.525), 0.668, n=21, smooth=False)
    for j in range(4):
        ring(IRON, a, 8.85, 2.44 + 0.331 * j, 0.663, 0.023, 22, 4, (pi / 2, 0, 0))
    rod(IRON, (a, 8.85, 3.526), (a, 8.85, 3.935), 0.79, 0.041, 22, False)
    washing(5.86, 1.617, 1)
    washing(4.01, -1.311, 0.743)
