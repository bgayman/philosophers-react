"""John Rawls. A pair of books on a bench in Harvard Yard in October."""

from math import cos, pi, sin, tau
from random import choice, uniform

from landscape import cloud, crown, flowerbed, tuft
from props import book
from studio import (
    arc,
    arched,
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
    surface,
    tube,
    turn,
)

GROUND = -1.54
HAZE = (7, 0.024, "e9c994")
FILL = 0.57
IVORY = "f9e5c7"
LIMESTONE = "d6b494"
SLATE = "515566"
IRON = "303039"
GLASS = "3d4756"
BRASS = "eda441"
GRASS = "889446"
BARK = "70432e"
AMBER = ("cd5620", "e3761f", "f3982f", "e0481a", "f8b840")
MAPLE = ("d77a24", "c65f28", "bd3e19", "ef9e30", "e8a527")
BUSH = ("646a29", "5d742a", "adb146", "839034")


def sash(x, y, z, dormer=False):
    w, h = (0.21, 0.248) if dormer else (0.324, 0.572)
    box(IVORY, x, y, z, w + 0.065, 0.084, h + 0.056, 0.008)
    box(GLASS, x, y - 0.05, z, w, 0.024, h)
    for sign in (-1, 1):
        box(IVORY, x + w * sign / 6, y - 0.066, z, 0.012, 0.014, h)
    panes = 3 if dormer else 4
    for i in range(1, panes):
        box(IVORY, x, y - 0.066, z - h / 2 + i * h / panes, w, 0.016, 0.024 if i == 2 else 0.012)
    for sign in (-1, 1):
        box(IVORY, x, y - 0.029, z + sign * (h / 2 + 0.043), w + 0.138, 0.123, 0.064, 0.007)


def portico(x, y):
    for step in range(5):
        box(LIMESTONE, x, y - 0.531 + step * 0.102, GROUND + 0.03 + step * 0.046, 1.188, 0.211, 0.073, 0.012)
    for sign in (-1, 1):
        dx = x + sign * 0.514
        box(IVORY, dx, y - 0.26, GROUND + 0.159, 0.168, 0.69, 0.324, 0.021)
        profile(
            IVORY,
            (dx, y - 0.144, -1.214),
            [
                (0, 0.105),
                (0.076, 0.105),
                (0.093, 0.082),
                (0.146, 0.081),
                (0.169, 0.068),
                (0.972, 0.054),
                (0.989, 0.078),
                (1.029, 0.076),
                (1.064, 0.102),
                (1.101, 0.106),
            ],
            12,
        )
        box(IVORY, x + sign * 0.162, y - 0.045, -0.94, 0.308, 0.099, 0.764, 0.009)
        for z in (-1.098, -0.755):
            box(LIMESTONE, x + sign * 0.17, y - 0.099, z, 0.205, 0.018, 0.269, 0.009)
            box(IVORY, x + sign * 0.17, y - 0.113, z, 0.171, 0.018, 0.231, 0.009)
        ball(BRASS, x + sign * 0.049, y - 0.134, -0.941, 0.038)
    arched(GLASS, x, y - 0.03, -0.551, 0.632, 0.316, 0.052)
    for r in (0.101, 0.341):
        arc(IVORY, x, y - 0.08, -0.551, r - 0.021, r + 0.011, 0.054, n=20)
    for i in range(7):
        a = i * pi / 6
        rod(
            IVORY,
            (x + 0.1 * cos(a), y - 0.082, -0.55 + 0.1 * sin(a)),
            (x + 0.324 * cos(a), y - 0.082, -0.55 + 0.324 * sin(a)),
            0.01,
            n=6,
        )
    box(IVORY, x, y - 0.145, -0.119, 1.262, 0.395, 0.118, 0.012)
    relief(LIMESTONE, x, y - 0.136, -0.074, [(-0.649, 0), (0.649, 0), (0, 0.362)], 0.346, 0.009)
    for sign in (-1, 1):
        box(IVORY, x + sign * 0.317, y - 0.148, 0.112, 0.794, 0.441, 0.077, 0.012).rotation_euler.y = (
            0.49 * sign
        )


def hall(x, y, brick, dormers=True):
    width = 6.231
    box(brick, x, y + 0.874, -0.35, width, 1.748, 2.38, 0.019)
    box(LIMESTONE, x, y + 0.84, -1.462, width + 0.065, 1.782, 0.153)
    for sign in (-1, 1):
        for i in range(17):
            box(
                "dcb190",
                x + sign * (width / 2 - 0.068),
                y,
                -1.339 + i * 0.131,
                0.213 if i % 2 else 0.144,
                0.116,
                0.117,
                0.008,
            )
    for k in range(-3, 4):
        u = x + k * 0.836
        sash(u, y, 0.297)
        if k:
            sash(u, y, -0.802)
        if dormers:
            relief(
                IVORY,
                u,
                y + 0.343,
                1.012,
                [(-0.19, 0), (0.19, 0), (0.19, 0.335), (0, 0.478), (-0.19, 0.335)],
                0.493,
                0.008,
            )
            sash(u, y + 0.091, 1.191, True)
            for sign in (-1, 1):
                box(SLATE, u + sign * 0.095, y + 0.35, 1.432, 0.303, 0.637, 0.064, 0.009).rotation_euler.y = (
                    sign * 0.601
                )
    for height, depth, color in [(0.743, 0.11, LIMESTONE), (0.844, 0.188, IVORY)]:
        box(color, x, y + 0.824, height, width + depth, 1.848 + depth, 0.078, 0.009)
    for k in range(-23, 24):
        box(IVORY, x + k * 0.134, y - 0.079, 0.761, 0.066, 0.141, 0.122, 0.006)
    for sign in (-1, 1):
        box(SLATE, x, y + 0.858 + 0.504 * sign, 1.148, width + 0.18, 1.192, 0.083, 0.017).rotation_euler.x = (
            -sign * 0.51
        )
    for k in (-2.69, -0.192, 2.392):
        box(brick, x + k, y + 0.853, 1.546, 0.245, 0.348, 0.814, 0.023)
        box(LIMESTONE, x + k, y + 0.853, 1.956, 0.322, 0.419, 0.067, 0.013)
    portico(x, y)


def belfry(x, y):
    box(IVORY, x, y, 1.473, 0.89, 0.88, 0.481, 0.024)
    for z in (1.664, 1.951, 2.728):
        box(IVORY, x, y, z, 1.007, 1.01, 0.088, 0.016)
    for u in range(-5, 6):
        rod(IVORY, (x + u * 0.086, y - 0.442, 1.699), (x + u * 0.086, y - 0.442, 1.926), 0.022, n=7)
    for a in [i * pi / 2 for i in range(4)]:
        u, v = cos(a), sin(a)
        dx, dy = x + u * 0.368, y + v * 0.368
        arc(IVORY, dx, dy, 2.366, 0.283, 0.398, 0.141, bevel=0.012).rotation_euler.z = a + pi / 2
        profile(
            IVORY,
            (dx - v * 0.368, dy + u * 0.368, 1.86),
            [(0, 0.09), (0.165, 0.096), (0.204, 0.071), (0.522, 0.068), (0.561, 0.106)],
            16,
        )
    profile(
        "d48f31",
        (x, y, 2.047),
        [
            (0, 0.197),
            (0.034, 0.209),
            (0.083, 0.164),
            (0.204, 0.126),
            (0.287, 0.128),
            (0.322, 0.1),
            (0.341, 0.036),
            (0.69, 0.037),
        ],
        24,
    )
    ball(BRASS, x, y, 2.024, 0.048)
    profile(
        SLATE,
        (x, y, 2.742),
        [(0, 0.486), (0.059, 0.467), (0.213, 0.424), (0.341, 0.314), (0.427, 0.165), (0.47, 0.078)],
        24,
    )
    rod(BRASS, (x, y, 3.164), (x, y, 3.961), 0.021)
    for z, r in [(3.21, 0.097), (3.482, 0.089), (3.921, 0.038)]:
        ball(BRASS, x, y, z, r)
    rod(BRASS, (x - 0.306, y, 3.735), (x + 0.343, y, 3.735), 0.018)
    relief(BRASS, x, y, 3.735, [(0.204, -0.076), (0.364, 0), (0.204, 0.076)], 0.052)
    relief(
        BRASS,
        x,
        y,
        3.735,
        [(-0.37, -0.064), (-0.164, -0.064), (-0.164, 0.064), (-0.37, 0.064), (-0.299, 0)],
        0.045,
    )


def bench(x, y):
    paint = "3b5648"
    for side in (-1, 1):
        u = x + side * 0.694
        for v in (-0.162, 0.162):
            rod(paint, (u, y + v, GROUND), (u, y + v * 0.77, -1.177), 0.035, 0.045)
        tube(
            paint,
            [
                (u, y - 0.194, -1.201),
                (u, y - 0.22, -1.025),
                (u, y - 0.153, -0.964),
                (u, y + 0.134, -0.964),
                (u, y + 0.215, -0.898),
                (u, y + 0.266, -0.661),
            ],
            0.036,
            10,
            5,
        )
        rod(paint, (u, y + 0.17, -1.185), (u, y + 0.242, -0.778), 0.036)
        box(paint, u, y, -1.182, 0.099, 0.49, 0.062, 0.019)
    for k in range(5):
        box("536344", x, y + (k - 2) * 0.098, -1.117, 1.451, 0.089, 0.062, 0.014)
    for k in range(3):
        box(
            "586941", x, y + 0.134 + k * 0.039, -0.982 + 0.132 * k, 1.364, 0.062, 0.116, 0.019
        ).rotation_euler.x = -0.252
        for side in (-1, 1):
            ball(BRASS, x + 0.601 * side, y + 0.105 + k * 0.039, -0.98 + 0.132 * k, 0.012)
    book(x + 0.329, y - 0.078, -1.079, 0.374, 0.277, 0.062, "9e3940", -0.082)
    book(x + 0.32, y - 0.068, -1.006, 0.316, 0.232, 0.069, "263459", 0.167)


def lantern(x, y):
    profile(
        IRON,
        (x, y, GROUND),
        [
            (0, 0.143),
            (0.065, 0.14),
            (0.108, 0.122),
            (0.12, 0.131),
            (0.143, 0.132),
            (0.163, 0.101),
            (0.464, 0.086),
            (0.503, 0.11),
            (0.549, 0.116),
            (0.586, 0.078),
            (0.633, 0.08),
            (0.663, 0.049),
            (1.654, 0.046),
            (1.679, 0.082),
            (1.712, 0.077),
            (1.718, 0.053),
            (1.809, 0.064),
            (1.844, 0.092),
            (1.884, 0.068),
            (1.95, 0.131),
            (1.983, 0.131),
        ],
        16,
    )
    base = GROUND + 1.976
    for z, r in [(base, 0.129), (base + 0.368, 0.219)]:
        ring(IRON, x, y, z, r, 0.022, 6, 8, (pi / 2, 0, 0))
    profile("*ffcf72/1.42", (x, y, base), [(0, 0.126), (0.366, 0.216)], 6, False)
    # Amber glass against the cast-iron edges, a bright core behind each pane.
    for edge, color, h in [
        (0.024, "*ee9e3c/1.10", 0.064),
        (0.072, "*ffbb65/1.20", 0.028),
        (0.318, "*ffbe68/1.26", 0.034),
        (0.353, "*ed993b/1.13", 0.033),
    ]:
        r = 0.131 + edge * 0.246
        profile(color, (x, y, base + edge), [(-h / 2, r - h * 0.123), (h / 2, r + h * 0.123)], 6, False)
    for i in range(6):
        u, v = cos(i * pi / 3), sin(i * pi / 3)
        rod(IRON, (x + u * 0.13, y + v * 0.13, base), (x + u * 0.22, y + v * 0.22, base + 0.371), 0.015, n=8)
    profile(
        IRON,
        (x, y, base),
        [(0.368, 0.244), (0.391, 0.237), (0.495, 0.085), (0.506, 0.079), (0.544, 0.073), (0.569, 0.029)],
        6,
        False,
    )
    ball(BRASS, x, y, base + 0.594, 0.059)
    light("ffbe61", 4.13, (x, y - 0.286, base + 0.308), 0.35)


def maple_leaf(x, y, z, size, angle, on_ground=False):
    # Give each maple leaf a raised edge so that both sides catch light.
    half = [
        (0, 1),
        (0.171, 0.56),
        (0.379, 0.649),
        (0.273, 0.187),
        (0.713, 0.451),
        (0.662, 0.173),
        (0.978, 0.126),
        (0.537, -0.32),
        (0.627, -0.521),
        (0.099, -0.461),
        (0, -0.91),
    ]
    outline = half + [(-u, v) for u, v in half[-2:0:-1]]
    leaf = relief(choice(AMBER), x, y, z, [(size * u, size * v) for u, v in outline], size * 0.075)
    leaf.rotation_euler = (
        (pi / 2, 0, angle) if on_ground else (uniform(-0.19, 0.22), angle, uniform(-0.57, 0.56))
    )


def maple():
    tube(
        BARK,
        [
            (2.591, 4.961, -1.54, 0.468),
            (2.528, 4.961, -0.866, 0.31),
            (2.502, 4.93, 0.347, 0.262),
            (2.388, 4.883, 1.607, 0.229),
            (2.126, 4.76, 2.348, 0.214),
            (2.051, 4.631, 3.056, 0.147),
        ],
        n=18,
        steps=5,
    )
    for path in [
        [
            (2.443, 4.97, 1.121, 0.204),
            (2.037, 4.96, 1.673, 0.152),
            (1.39, 4.97, 1.949, 0.094),
            (0.71, 4.972, 1.876, 0.034),
        ],
        [
            (2.421, 4.859, 1.672, 0.171),
            (1.482, 4.538, 2.241, 0.136),
            (0.644, 4.27, 2.286, 0.075),
            (-0.432, 4.154, 2.569, 0.024),
        ],
        [(2.391, 4.882, 1.389, 0.132), (2.561, 4.825, 2.161, 0.071), (3.273, 4.861, 2.347, 0.023)],
        [
            (1.472, 4.529, 2.218, 0.102),
            (0.736, 4.32, 2.081, 0.084),
            (0.158, 4.193, 2.168, 0.043),
            (-0.631, 4.308, 2.124, 0.01),
        ],
    ]:
        tube(BARK, path, n=10, steps=5)
    for x, y, z in [
        (-0.331, 4.35, 2.283),
        (0.21, 4.26, 2.162),
        (0.65, 4.336, 2.345),
        (0.894, 4.9, 1.884),
        (1.437, 4.99, 1.984),
        (2.715, 4.717, 1.941),
        (1.628, 4.615, 2.515),
        (2.15, 4.617, 2.599),
    ]:
        crown(x, y + 0.379, z + 0.123, 0.478, MAPLE)
        for k in range(32):
            t, r = uniform(0, tau), uniform(0.03, 0.52)
            maple_leaf(
                x + r * cos(t),
                y + uniform(-0.132, 0.259),
                z + 0.827 * r * sin(t),
                uniform(0.113, 0.239),
                pi - cos(t) * 1.31,
            )


def paving():
    surface(GRASS, 86, 89, lambda u, v: (u * 25 - 12.5, v * 19 + 0.23, GROUND), "Lawn")
    # Half bricks close the ends of alternating courses along the lawn.
    for x, y, a, courses, z in [(1.67, 5.32, -1.038, 50, 0.008), (-0.63, 4.834, 0.52, 65, 0.017)]:
        box("88422e", x, y, GROUND + z - 0.004, 1.092, courses * 0.087, 0.007).rotation_euler.z = a
        for k in range(courses):
            v = (k - (courses - 1) / 2) * 0.087
            for j in range(7 + k % 2):
                edge = k % 2 and j in (0, 7)
                u = (j - 3 - (k % 2) / 2) * 0.156
                if edge:
                    u += 0.039 if j == 0 else -0.039
                px, py = x + u * cos(a) - v * sin(a), y + u * sin(a) + v * cos(a)
                color = choice(("bd6953", "c46e53", "b96953", "c87251", "d17d61"))
                box(color, px, py, GROUND + z, 0.075 if edge else 0.153, 0.084, 0.007).rotation_euler.z = a
    box("c07c55", 0, 6.166, GROUND + 0.002, 17, 0.684, 0.006)
    for _ in range(67):
        x, y = uniform(-2.389, 2.583), uniform(2.819, 6.184)
        maple_leaf(x, y, GROUND + 0.023, uniform(0.034, 0.09), uniform(0, tau), True)


def garden():
    for x, y, height in [
        (2.12, 8.36, 2.031),
        (1.316, 9.327, 3.108),
        (3.385, 8.973, 3.938),
        (-4.862, 5.841, 2.771),
        (-2.99, 5.789, 1.139),
        (6.739, 9.033, 3.736),
    ]:
        high = GROUND + height
        rod(BARK, (x, y, GROUND), (x, y, high), 0.125, 0.081, 10)
        for i in range(8):
            dx, dy, dz = uniform(-0.823, 0.791), uniform(-0.49, 0.636), uniform(-0.337, 0.284)
            rod(BARK, (x, y, high - 0.948), (x + dx, y + dy, high + dz), 0.071, 0.031, 7)
            crown(x + dx, y + dy, high + dz, uniform(0.428, 0.679), MAPLE, 3)
    for k in range(19):
        x = -4.941 + 0.409 * k
        if abs(x + 1.763) > 0.812:
            crown(x, 6.819, -1.383, uniform(0.259, 0.393), BUSH, 3)
    for i in range(24):
        x, y = uniform(-2.419, 2.491), uniform(3.631, 6.138)
        if abs(x + 0.63 + 0.572 * (y - 4.834)) > 0.77 and abs(y - 4.33 - 0.591 * x) > 0.729:
            tuft(x, y, GROUND, 0.103, BUSH, 6)


def build():
    sky("f1eeff", 0.59)
    light("ffdfa4", 4.597, (-7.5, 0.86, 5.576), 0.097, (0, 6, 0), True)
    light("ffe3b0", 1.542, (2, 8, 4.1), 0.118, (0, 4.5, 0), True)
    horizon(28, [(-0.23, "ffce92"), (0.033, "ffdbaf"), (0.196, "cce3ff"), (0.331, "b4d7fd"), (0.57, "74a5de")])
    cloud(-3.021, 19, 4.768, 3.409)
    cloud(2.171, 17, 3.157, 1.846)
    with layer("Georgian hall") as group:
        hall(-1.763, 7.206, "c35b3f")
        belfry(-2.483, 8.091)
    turn(group, -1.763, 7.206, 0.139)
    with layer("Dormitory") as group:
        hall(5.656, 11.643, "a3402c", False)
    turn(group, 5.656, 11.643, -0.628)
    with layer("Paths across the Yard"):
        paving()
        garden()
    with layer("Bench and books") as group:
        bench(-1.361, 3.166)
    turn(group, -1.361, 3.166, 0.193)
    with layer("Autumn canopy"):
        maple()
    with layer("Gaslight"):
        lantern(1.606, 4.214)
    with layer("Chrysanthemums by the steps"):
        for x in (-2.742, -0.86, 0.987):
            flowerbed(x, 6.539, -1.366, 0.323, ("ffd16a", "e4782d", "f89750"), BUSH, 12)
