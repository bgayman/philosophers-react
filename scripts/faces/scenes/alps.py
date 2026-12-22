"""Larch trees and snow peaks above Lake Sils."""

from math import cos, sin, tau
from random import choice, uniform

from props import cloud, hills, pine, water
from studio import ball, box, horizon, light, mesh, rod, sky


def mountain(x, y, z, r, h):
    # Offset the summit and fracture the snow line to follow the ridges.
    points = []
    n = 13
    slopes = [uniform(0.72, 1.15) for _ in range(n)]
    for t in (0, 0.4, 0.735, 0.94):
        for j in range(n):
            a = tau * j / n
            f = t if not t else t + uniform(-0.125, 0.125) * (1 if t < 0.9 else 0.48)
            size = slopes[j] * r * (1.09 - f)
            points.append((x + cos(a) * size + f * r * 0.13, y + sin(a) * size * 0.71, z + h * f))
    points.append((x + 0.177 * r, y, z + h))
    for k in range(4):
        faces = []
        for i in range(n):
            a, b = k * n + i, k * n + (i + 1) % n
            if k == 3:
                faces.append((a, b, 4 * n))
            else:
                faces += [(a, b, a + n), (b, b + n, a + n)]
        mat = ("5d7b92", "7e91ac", "d2d9ec", "fce9cf")[k]
        mesh(mat, points, faces, "Ridge")


def build():
    sky("bbd8fa", 0.68)
    light("ffd29d", 3.12, (-7, 3, 5), 0.074, (0, 5, 0), True)
    horizon(48, [(-0.1, "ffbc88"), (0.15, "ffe6a6"), (0.3, "ffc49e"), (0.522, "779fd2")])
    hills(40, 8.49, 5.23, "*b9979a/1")
    for x, y, h in [
        (-17, 32, 11.36),
        (-9.9, 29, 12.24),
        (-4.55, 26, 8.2),
        (2.41, 32, 9.75),
        (8.79, 29, 11.23),
        (13.59, 30, 10),
        (18.71, 30, 10.55),
    ]:
        mountain(x, y, -0.41, 6.39, h)
    for x, z, w in [(-4, 7.64, 4.2), (4.8, 9.67, 4.4), (16, 7.12, 5)]:
        cloud(x, 23, z, w)
    hills(22, 1.99, 3.67, "*688299/1")
    hills(18, 0.99, 2.09, "*386775/1")
    for i in range(26):
        x = uniform(-14, 15)
        pine(x, 14.45, -1.35, uniform(1.33, 2.34), "2d565d")
    water(-1.22, "42a4b5", ["*a1e7f4/.91", "*faf1cf/.93", "*438c9c/1"])
    box("43746d", 0, 15.23, -1.18, 32, 2.71, 0.37)
    # Reflections at the far shore.
    for i in range(32):
        x = uniform(-11, 13)
        box("*356878/1", x, uniform(10.4, 15.5), -1.201, uniform(0.8, 1.66), uniform(0.081, 0.301), 0.016)
    for i in range(13):
        x, y = uniform(-5, 0.12), uniform(2.03, 2.96)
        ball(choice(("616079", "716b75", "85868d")), x, y, -1.25, 0.75, 0.62, uniform(0.32, 0.53), 2, False)
    for x, y, h, c in [
        (-3.23, 6.18, 3.14, "ca7027"),
        (-2.39, 5.12, 3.24, "e19422"),
        (-1.63, 4.46, 2.09, "416850"),
        (-4.21, 6.55, 3.37, "486852"),
        (2.79, 5.55, 2.67, "3c5a54"),
        (3.34, 5.72, 3.61, "285549"),
    ]:
        ball("535768", x, y, -1.312, 0.81, 0.66, 0.214, 2, False)
        pine(x, y, -1.29, h, c)
    # A timber jetty leading to the water.
    for i in range(11):
        box(choice(("976342", "ae7451", "774732")), 1.05, 2.2 + i * 0.254, -1.04, 1.27, 0.244, 0.113, 0.013)
    for a in (0.462, 1.631):
        for b in (2.7, 4.83):
            rod("875039", (a, b, -1.34), (a, b, -0.461), 0.081, n=8)
            rod("dfb685", (a, b, -0.579), (a, b, -0.498), 0.087, n=8)
