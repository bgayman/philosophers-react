"""A waterfront street, looking across the bay in Martinique."""

from math import cos, sin, tau
from random import choice, uniform

from props import cloud, hills, water
from studio import ball, box, horizon, light, mesh, rod, sky


def palm(x, y, z, h, lean):
    top = (x + lean, y, z + h)

    def p(t):
        return (x + lean * t * t, y, z + t * h)

    for i in range(15):
        rod(
            choice(("8e6340", "95654d", "755038")),
            p(i / 15),
            p((i + 1) / 15),
            h * 0.041 - i * 0.0026,
            h * 0.038 - i * 0.0026,
            n=8,
        )

    def frond(angle):
        u, v = cos(angle), sin(angle)
        size, arch, tilt = h * uniform(0.35, 0.66), 0.32 * h, h * uniform(-0.43, -0.018)

        def point(t, w):
            return (
                top[0] + u * t * size - v * w,
                y + v * t * size + u * w,
                top[2] + tilt * t + arch * sin(t * 2.77),
            )

        points, faces = [], []
        for k in range(10):
            t = k * 0.1
            a = len(points)
            points.append(point(t, 0))
            points.append(point(t + 0.1, 0))
            for side in (-1, 1):
                for dt in (0.112, 0.041):
                    b, c, d = point(t + dt, (0.083 * h) * sin((t + dt) * 3.08) * side)
                    points.append((b, c, d - 0.056 * h))
            faces.extend([(a, a + 1, a + 2, a + 3), (a + 5, a + 4, a + 1, a)])
        mesh(choice(("24533c", "629832", "218151", "40893a")), points, faces, "Palm leaves")

    for j in range(12):
        frond(j * tau / 12)
    for u in (-0.124, 0.031, 0.114):
        ball("986339", top[0] + u, y - 0.065, top[2] - 0.098, 0.098, 0.099, 0.139)


def house(x, y, z, color):
    box(color, x, y, z + 1.62, 2.78, 1.83, 3.241)
    for i in range(13):
        box(color, x, y - 0.902, z + 0.19 + i * 0.245, 2.775, 0.086, 0.022)
    for i in (-1, 1):
        box("b95531", x, y + 0.537 * i, z + 3.39, 3.122, 1.36, 0.12).rotation_euler.x = -i * 0.34
    for a in (-0.67, 0.67):
        for j in range(2):
            b = z + 0.726 + j * 1.525
            box("f8edd3", x + a, y - 0.943, b, 0.711, 0.132, 1.215)
            box("2c4149", x + a, y - 1.017, b, 0.523, 0.042, 1.054)
            for s in (-1, 1):
                box("24777a", x + a + 0.453 * s, y - 1.068, b, 0.267, 0.114, 1.136)
                for k in range(9):
                    box("279487", x + a + 0.453 * s, y - 1.141, b - 0.481 + k * 0.12, 0.25, 0.046, 0.04)
    box("edd9b1", x, y - 1.191, z + 1.456, 2.87, 0.744, 0.103)
    for a in (-1.272, 0, 1.28):
        box("fce6c3", x + a, y - 1.481, z + 1.61, 0.09, 0.09, 3.214)
    for i in range(19):
        box("fbecd6", x - 1.29 + 0.145 * i, y - 1.524, z + 1.81, 0.047, 0.052, 0.664)
    box("f5dcb2", x, y - 1.537, z + 2.124, 2.748, 0.105, 0.094)


def boat(x, y, z, r):
    rod("754139", (x - r, y, z + 0.157), (x + r, y, z + 0.157), r * 0.16, n=7)
    rod("f2d3ac", (x, y, z + 0.17), (x, y, z + 2.68 * r), 0.041, n=6)
    for s in (-1, 1):
        mesh(
            "ffefcd" if s < 0 else "f08c5b",
            [
                (x + 0.054 * s, y, z + 0.34 * r),
                (x + r * s, y, z + 0.34 * r),
                (x + 0.038 * s, y, z + (2.585 if s < 0 else 2.223) * r),
            ],
            [(0, 1, 2) if s > 0 else (2, 1, 0)],
            "Sail",
        )


def build():
    sky("d7edff", 0.716)
    light("ffe0ac", 3.42, (4.7, 0, 6), 0.125, (0, 5, 0), True)
    horizon(40, [(-0.013, "ffebbc"), (0.19, "89dbee"), (0.53, "2e8ac9")])
    for x, z, w in [(-8, 9.58, 7), (0.3, 6.23, 6.4), (9.2, 8.09, 5.96)]:
        cloud(x, 26, z, w)
    hills(28, 2.98, 3.374, "*638e9b/1")
    hills(22, 1.46, 2.15, "*48847a/1")
    hills(19, -0.26, 1.07, "*2a6a60/1")
    water(-1.297, "209ba5", ["*44b7be/1", "*b1eff1/1", "*ffd6a4/1"])
    boat(3.54, 9.52, -1.263, 1.144)
    boat(5.7, 12.63, -1.281, 0.683)
    box("cf9560", 0, 1.715, -1.42, 16, 5.1, 0.372)
    box("dbab7b", -3.731, 6.19, -1.41, 6.3, 4, 0.35)
    house(-2.764, 7.364, -1.281, "ef9253")
    house(-5.62, 7.373, -1.268, "4bacea")
    palm(2.478, 5.239, -1.356, 2.88, -0.175)
    palm(-1.74, 4.19, -1.24, 2.63, 0.54)
    palm(-4.151, 4.37, -1.231, 3.242, 0.34)
    # The seawall and bougainvillea flowering over it.
    for i in range(12):
        box("ebb17a", i * 0.66 - 3.72, 4.14, -1.001, 0.652, 0.332, 0.5, 0.016)
    box("ffe3b2", 0, 4.14, -0.739, 8.58, 0.507, 0.102, 0.02)
    for i in range(90):
        x, y, z = uniform(-2.231, -0.826), uniform(2.75, 3.953), uniform(-1.166, -0.504)
        ball(
            choice(("44813a", "5d9542", "ed476e", "de285d", "f76968")),
            x,
            y,
            z,
            0.125,
            0.134,
            0.121,
            1,
            False,
        )
