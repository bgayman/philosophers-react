from math import cos, pi, sin
from random import choice, uniform

from props import BRASS, book, candle, flame, pine, shelves
from studio import ball, box, horizon, light, mesh, profile, ring, rod, sculta, sky


def build():
    sky("b3b6ff", 0.17)
    light("ff8428", 200, (1.59, 4.09, -0.62), 0.36)
    light("ffb653", 46, (-1.04, 2.18, 0.32), 0.23)
    light("ffbf99", 110, (0.1, 0.9, 2.0), 3, (1, 4, 0))
    light("789fff", 82, (-1.9, 4, 0.9), 1.35, (-0.9, 2.1, -0.4))
    box("875239", 0, 3, -1.34, 12, 8, 0.12)
    box("844137", 2.71, 5.18, 0.9, 7.6, 0.22, 6)
    box("844137", -5.73, 5.18, 0.9, 2.75, 0.22, 6)
    x = 1.55
    sculta("hearth", "d4946c", (x, 4.42, -0.135))
    box("523041", x, 4.86, -0.16, 2.6, 0.16, 2.2)
    for i in range(10):
        for j in range(5):
            box(
                choice(("874436", "642f39", "733139")),
                x + (j - 2) * 0.46 + i % 2 * 0.22,
                4.75,
                i * 0.21 - 1.08,
                0.447,
                0.1,
                0.20,
                0.01,
            )
    box("6c3430", x, 4.47, 2, 2.48, 0.4, 2.8)
    for z, w, d, h, c in [
        (-1.19, 3, 1.48, 0.21, "d08b60"),
        (0.94, 2.89, 0.57, 0.13, "ab765e"),
        (1.07, 3.13, 0.9, 0.18, "c28859"),
    ]:
        box(c, x, 4.33, z, w, d, h, 0.025)
    for a in (-1.31, 1.31):
        rod("c88b68", (x + a, 4.135, -1.08), (x + a, 4.135, 0.84), 0.085)
        for z in (-0.99, 0.806):
            box("dd9b6e", x + a, 4.13, z, 0.22, 0.23, 0.12, 0.016)
    for i in range(15):
        a, b = pi * i / 15 + 0.007, pi * (i + 1) / 15 - 0.007
        points = [
            (x + cos(t) * r, y, -0.485 + sin(t) * r)
            for y in (4.105, 4.25)
            for t, r in [(a, 1), (a, 1.22), (b, 1.22), (b, 1)]
        ]
        mesh(
            choice(("bc7c54", "d59970", "eaad78")),
            points,
            [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)],
        )
    for side in (-1, 1):
        for i in range(3):
            box("ce885c", x + 1.11 * side, 4.19, -0.59 - 0.21 * i, 0.22, 0.16, 0.2, 0.012)
    # Frame the fire with an iron basket and a pair of turned andirons.
    for i in range(7):
        a = x + (i - 3) * 0.125
        flame(a, 4.27, -0.94, uniform(0.36, 0.79), uniform(0.094, 0.16), uniform(-0.17, 0.14))
    flame(x - 0.14, 4.33, -0.8, 1.025, 0.14, 0.135)
    for i in range(25):
        a = x + uniform(-0.42, 0.37)
        if i < 7:
            flame(a, 4.03, -0.91, uniform(0.14, 0.42), 0.066, -0.054)
        else:
            ball("*ff9f2e/1.4", a, 4.23, uniform(-0.63, 0.38), 0.009, 0.008, 0.02, 1)
    for i in range(3):
        rod("491f25", (x - 0.64, 4.09 + i * 0.042, -0.99), (x + 0.56, 4.22 - i * 0.038, -0.9), 0.09, n=9)
    for i in range(4):
        rod("332335", (x - 0.64, 3.94, -1.03 + 0.057 * i), (x + 0.64, 3.94, -1.03 + 0.057 * i), 0.016, n=6)
    for a in (-0.575, 0.575):
        rod("34212a", (x + a, 3.94, -1.08), (x + a, 3.94, -0.67), 0.046)
        ball("e09d55", x + a, 3.94, -0.64, 0.075)
    for t in (0.32, 1.11):
        candle(x - 1.53 + t, 4.11, 1.16, 0.32 + t * 0.17)
    light("ff9b37", 24, (x - 0.83, 3.96, 1.64), 0.26)
    # A brass armillary sphere above the fire.
    gx, gz = x + 0.13, 1.68
    for u, v in [(0, 0), (0.75, 1.26), (-0.95, 0.1), (0, 0.94)]:
        ring(BRASS, gx, 4.27, gz, 0.325, 0.019, 32, 5, (u, 0, v))
    ball("df9535", gx, 4.27, gz, 0.105)
    rod(BRASS, (gx - 0.22, 4.27, gz - 0.44), (gx + 0.22, 4.27, gz + 0.44), 0.018)
    profile("72352b", (gx, 4.27, 1.16), [(0, 0.265), (0.05, 0.25), (0.1, 0.105), (0.25, 0.058)])

    shelves(-0.48, 4.9, -1.26, 1.15, 3.9, 6)
    # A deep window reveal and leaded panes framing a winter evening.
    for wx in (-4.39, -1.065):
        box("61372c", wx, 4.97, 0.93, 0.17, 0.44, 4.56, 0.023)
    for wz in (-0.49, 2.28):
        box("8e4825", -2.73, 4.93, wz, 3.39, 0.45, 0.16, 0.024)
    box("73352c", -2.73, 5.08, -0.92, 3.42, 0.2, 0.75)
    for wx in (-3.55, -2.74, -1.92):
        box("39243a", wx, 5.06, 0.92, 0.057, 0.083, 2.68)
    for wz in (0.2, 0.84, 1.51):
        box("39243a", -2.72, 5.055, wz, 3.3, 0.083, 0.054)
    horizon(16, [(-0.2, "b985b9"), (0.04, "789fe2"), (0.27, "314d93"), (0.52, "131c5d")])
    ball("*ffefbb/1.1", -4.53, 15, 3.48, 0.66, 0.13, 0.66, 3)
    for i in range(64):
        ball("*e4eeff/1.2", uniform(-8, -3.3), 14.7, uniform(0.54, 6.5), uniform(0.009, 0.025), level=1)
    for i in range(12):
        pine(-8 + i * 0.51, uniform(8, 11), -2.4, uniform(2.3, 3.9), "20315a", True)
    # A lectern with manuscripts, candle, quill and ink, near the camera.
    box("86402c", -1.64, 2.28, -0.57, 2.29, 1.07, 0.115, 0.024)
    box("5f3028", -1.64, 2.32, -0.73, 2.14, 0.88, 0.19, 0.017)
    for i, c in enumerate(("422c38", "734336", "24433a")):
        book(-1.34, 2.37, -0.51 + 0.087 * i, 0.65, 0.39, 0.087, c, uniform(-0.2, 0.2))
    candle(-1.063, 2.36, -0.25, 0.52)
    for i in range(6):
        box("edd4ab", -0.955, 2.01, -0.503 + 0.005 * i, 0.54, 0.29, 0.005).rotation_euler.z = uniform(
            -0.17, 0.17
        )
    for i in range(5):
        box("744e43", -0.929, 1.93 + 0.034 * i, -0.474, 0.32, 0.008, 0.002)
    profile(
        "19233a",
        (-0.756, 2.43, -0.51),
        [(0, 0.08), (0.04, 0.102), (0.125, 0.086), (0.15, 0.05), (0.186, 0.06)],
    )
    rod(BRASS, (-0.756, 2.43, -0.334), (-0.756, 2.43, -0.306), 0.06)
    rod("bb8352", (-0.755, 2.43, -0.32), (-0.965, 2.44, 0.093), 0.009)
    for i in range(13):
        z = -0.18 + i * 0.0215
        width = 0.064 * sin((i + 1) * pi / 15)
        for side in (-1, 1):
            a = -0.83 - i * 0.011
            rod("e8d2b5", (a, 2.439, z), (a + width * side - 0.038, 2.438, z + 0.09), 0.013, 0.003, 5)
