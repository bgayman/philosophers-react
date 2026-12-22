"""Mill. Gaslight and a steam launch, looking up the Thames toward Westminster."""

from math import cos, pi, sin, tau
from random import choice, uniform

from landscape import cloud, reflections, ripples
from studio import (
    arc,
    arched,
    ball,
    box,
    horizon,
    layer,
    light,
    profile,
    ring,
    rod,
    sculta,
    sky,
    tube,
)

DARK = "303443"
HONEY = "c58a5b"
TRIM = "dea565"
IRON = "3f5146"
WATER = -3.041
HAZE = (8, 0.011, "976882")


def clock_tower(x, y):
    box(HONEY, x, y, 0.19, 1.44, 1.58, 6.52)
    for i in range(9):
        box("e1ae6c", x + (i - 4) * 0.173, y - 0.823, -0.135, 0.056, 0.092, 5.784)
    for z in (-2.704, -1.471, -0.246, 0.7, 1.73, 2.29, 2.75, 4.32, 4.498, 5.36, 5.89):
        s = 1.688 if z < 4.802 else 0.813
        box("cc9053", x, y, z, s, s, 0.094)
    box("72412d", x, y, 3.521, 1.602, 1.607, 1.601)
    box(DARK, x, y, 3.521, 1.511, 1.708, 1.517)
    # An illuminated dial with twelve marks and separate hands.
    rod("*ffc454/1.27", (x, y - 0.925, 3.521), (x, y - 0.88, 3.521), 0.634, n=48)
    for r, t, c in [(0.704, 0.042, "ecaa38"), (0.62, 0.015, DARK), (0.479, 0.021, DARK)]:
        ring(c, x, y - 0.948, 3.521, r, t, 44, 4)
    for i in range(12):
        a = tau * i / 12
        box(
            DARK, x + 0.549 * sin(a), y - 0.96, 3.521 + 0.549 * cos(a), 0.041, 0.057, 0.119
        ).rotation_euler.y = a
    for u, h in ((0.357, 0.248), (-0.208, 0.26)):
        rod(DARK, (x, y - 0.99, 3.521), (x + u, y - 0.99, 3.521 + h), 0.031, n=7)
    ball(DARK, x, y - 1.01, 3.521, 0.069)
    for sign in (-1, 1):
        box("e8ad61", x + 0.754 * sign, y - 0.846, 3.576, 0.105, 0.136, 1.59)
        rod(
            "dd974e",
            (x + 0.79 * sign, y - 0.785, 4.376),
            (x + 0.79 * sign, y - 0.785, 4.889),
            0.102,
            0.012,
            7,
        )
    for z, sz, t in [(4.458, 1.179, 0.537), (5.95, 0.55, 0.056)]:
        rod(DARK, (x, y, z), (x, y, z + 1.036), sz, t, 4, False).rotation_euler.z = pi / 4
    box("bb835c", x, y, 5.617, 0.695, 0.692, 0.657)
    for i in range(-2, 3):
        box(DARK, x + i * 0.135, y - 0.349, 5.642, 0.071, 0.047, 0.387)
    rod("d09952", (x, y, 6.91), (x, y, 7.41), 0.041, 0.012, n=6)
    ball("ffbf50", x, y, 7.111, 0.073)
    rod("ffd88b", (x - 0.105, y, 7.248), (x + 0.105, y, 7.248), 0.019)
    for dx in [-0.707, 0.707]:
        for z, r in [(4.838, 0.791), (5.242, 0.546), (6.132, 0.386)]:
            ball("cb8952", x + dx * r, y - r * 0.849, z, 0.042)
    for dx in [-0.768, 0.768]:
        tube(TRIM, [(x + dx, y - 0.854, -2.473), (x + dx, y - 0.854, 4.316)], 0.053, 8)
    light("ffa947", 63, (x, y - 1.237, 3.531), 1.76, (x, y, 3.519))


def lamp(x, y):
    # Cast-iron standard with a ribbed glass globe and two scroll brackets.
    profile(
        IRON,
        (x, y, -1.332),
        [
            (0, 0.238),
            (0.056, 0.245),
            (0.099, 0.215),
            (0.116, 0.161),
            (0.591, 0.104),
            (0.657, 0.107),
            (0.693, 0.149),
            (0.736, 0.158),
            (0.786, 0.122),
            (0.861, 0.069),
            (0.886, 0.108),
            (0.918, 0.109),
            (0.954, 0.081),
            (1.658, 0.034),
            (1.698, 0.052),
            (1.747, 0.036),
            (1.785, 0.065),
            (1.826, 0.041),
            (1.932, 0.044),
            (2.014, 0.078),
            (2.063, 0.088),
        ],
        n=28,
    )
    for side in [-1, 1]:
        pts = [
            (x, y, 0.531),
            (x + 0.092 * side, y, 0.607),
            (x + 0.086 * side, y, 0.698),
            (x + 0.032 * side, y, 0.685),
            (x + 0.041 * side, y, 0.641),
        ]
        tube(IRON, pts, 0.019, steps=6)
        rod(IRON, (x, y, 0.507), (x + 0.181 * side, y, 0.507), 0.016)
        ball("95663e", x + 0.178 * side, y, 0.507, 0.027)
    z = 1.028
    ball("*ffbd63/1.72", x, y, z, 0.234, 0.231, 0.248, 4)
    ball("*ffe49e/2.1", x, y - 0.191, z - 0.048, 0.116, 0.059, 0.082, 3)
    for i in range(6):
        a = tau * i / 6
        pts = []
        for j in range(21):
            t = pi * j / 20
            r = 0.249 * sin(t)
            pts.append((x + cos(a) * r, y + sin(a) * r, z + 0.283 * cos(t)))
        tube(IRON, pts, 0.017, n=7)
    for dz, r, c in [(0, 0.259, IRON), (0.033, 0.25, "96613a"), (0.269, 0.069, IRON), (-0.238, 0.09, IRON)]:
        ring(c, x, y, z + dz, r, 0.022, 40, 8, (pi / 2, 0, 0))
    profile(
        IRON,
        (x, y, z + 0.219),
        [(0, 0.114), (0.054, 0.087), (0.122, 0.053), (0.132, 0.068), (0.161, 0.041), (0.184, 0.019)],
        24,
    )
    ball("b67530", x, y, z + 0.421, 0.044)
    light("ffb750", 21, (x + 0.209, y - 0.201, 1.037), 0.266)
    light("ffb550", 31, (x - 0.273, y - 0.233, 1.426), 0.561, (x, y, 0.449))
    for i in range(12):
        a = x + 0.114 - (i % 4) * 0.586
        b = y - 0.549 + i // 4 * 0.559
        box("905f4d", a, b, -1.996, 0.589, 0.557, 1.124, 0.021)
        box("b77c5c", a, b, -1.416, 0.616, 0.558, 0.178, 0.036)


def turrets(x, y, z):
    box("b8774c", x, y, z - 1.723, 1.019, 0.746, 3.468, 0.018)
    box("db9159", x, y, z, 0.997, 0.812, 0.097, 0.006)
    box(DARK, x, y, z + 0.159, 0.892, 0.707, 0.262, 0.02)
    for dx in (-0.397, 0.397):
        a = x + dx
        profile(
            "ce8b58",
            (a, y - 0.344, WATER),
            [
                (0, 0.169),
                (0.228, 0.194),
                (0.251, 0.146),
                (0.386, 0.151),
                (0.447, 0.113),
                (z - WATER, 0.113),
                (z - WATER + 0.189, 0.159),
                (z - WATER + 0.272, 0.123),
                (z - WATER + 0.491, 0.107),
                (z - WATER + 0.714, 0.017),
            ],
            10,
        )
        for dz in [-2.292, -1.511, -0.673, 0.093, 0.462]:
            rod(TRIM, (a, y - 0.344, z + dz), (a, y - 0.344, z + 0.055 + dz), 0.138, n=12)
        ball("ecb35e", a, y - 0.344, z + 0.691, 0.037)
    for i in range(4):
        a = x - 0.107 + 0.201 * (i % 2)
        h = z - 0.596 - 1.127 * (i // 2)
        arched("*ffac43/1.21", a, y - 0.409, h, 0.143, 0.399, 0.044)
        box("edac64", a, y - 0.447, h + 0.218, 0.174, 0.057, 0.029)


def palace():
    y = 17.869
    box("ae6e51", -1.327, y + 0.59, -1.654, 24.753, 1.162, 2.738)
    box("694643", -1.327, y, -2.913, 25.011, 0.784, 0.295, 0.021)
    box("a16d54", -1.327, y + 0.031, -2.734, 24.861, 0.71, 0.111, 0.011)
    box("38344c", -1.327, y + 0.537, -0.148, 24.714, 1.127, 0.638, 0.075)
    for k in range(48):
        x = -13.484 + 0.51 * k
        box(HONEY, x, y - 0.081, -1.494, 0.079, 0.258, 2.534, 0.01)
        box("d9985c", x, y - 0.091, -0.176, 0.133, 0.276, 0.383, 0.008)
        rod(TRIM, (x, y - 0.091, -0.011), (x, y - 0.091, 0.225), 0.069, 0.012, 6)
        for j in range(3):
            z = -2.492 + j * 0.703
            pane = choice(("*ff9e35/1.4", "*ffcc69/1.3", "654c53", "534350", "403c51", "74554b"))
            box("84553e", x + 0.251, y - 0.028, z + 0.207, 0.31, 0.136, 0.576, 0.009)
            for side in [-1, 1]:
                a = x + 0.251 + side * 0.069
                box(pane, a, y - 0.102, z + 0.234, 0.099, 0.031, 0.451)
            box("c68652", x + 0.251, y - 0.118, z + 0.282, 0.263, 0.033, 0.027)
    for h in [-2.59, -1.908, -1.215, -0.528, -0.298]:
        box("dca365", -1.29, y - 0.043, h, 24.63, 0.277, 0.067, 0.005)
    for i, x in enumerate([-10.564, -7.364, -3.744, -0.211, 2.467, 4.681, 8.822]):
        turrets(x, y - 0.148, 0.611 if i % 2 == 0 else 0.854)
        if i % 2 == 1:
            z = uniform(1.417, 1.93)
            rod(DARK, (x, y + 0.261, 0.854), (x, y + 0.261, z), 0.447, 0.114, 4, False).rotation_euler.z = (
                pi / 4
            )
            rod(HONEY, (x, y + 0.26, z), (x, y + 0.26, z + 0.403), 0.094, 0.012, 6)
    # An octagonal lantern behind the roofs.
    a, b = -5.434, 19.384
    profile(
        "99634b",
        (a, b, -0.343),
        [
            (0, 0.463),
            (1.667, 0.463),
            (1.799, 0.572),
            (1.921, 0.451),
            (2.362, 0.397),
            (2.57, 0.294),
            (3.53, 0.028),
        ],
        8,
        False,
    )
    for i in range(8):
        x, y = a + 0.416 * cos(tau * i / 8), b + 0.416 * sin(tau * i / 8)
        rod("e7ac68", (x, y, -0.047), (x, y, 1.964), 0.054, 0.026, n=8)
        rod("c28655", (x, y, 1.965), (x, y, 2.383), 0.057, 0.002, n=6)


def bridge():
    # The Sculta arches recede toward Parliament, away from the near lamp.
    theta = -1.635
    x, y = 5.932, 8.778

    def loc(u, v, z):
        return (x + u * cos(theta) - v * sin(theta), y + u * sin(theta) + v * cos(theta), z)

    def block(c, u, v, z, w, d, h):
        box(c, *loc(u, v, z), w, d, h, 0.009).rotation_euler.z = theta

    sculta("viaduct", "568279", (x, y, WATER + 0.733)).rotation_euler.z = theta
    block(IRON, 0, 0, WATER + 1.559, 16, 1.928, 0.099)
    block("ba8753", 0, -0.957, WATER + 1.769, 16, 0.038, 0.057)
    for i in range(-2, 3):
        arc("967758", *loc(i * 3.12, -0.908, WATER - 0.094), 1.381, 1.452, 0.041, n=26).rotation_euler.z = theta
    for j in range(120):
        block("50665e", (j - 59.5) * 0.132, -0.957, WATER + 1.657, 0.046, 0.043, 0.184)
    for j in range(-3, 3):
        u = (j + 0.5) * 3.12
        a, b, _ = loc(u, -0.911, WATER)
        profile(
            "dfb282",
            (a, b, WATER),
            [
                (0, 0.357),
                (0.199, 0.313),
                (0.235, 0.287),
                (0.289, 0.193),
                (1.372, 0.153),
                (1.493, 0.218),
                (1.621, 0.193),
                (1.732, 0.114),
            ],
            16,
        )
        profile(IRON, (a, b, WATER + 1.698), [(0, 0.091), (0.518, 0.051), (0.628, 0.077)], 12)
        ball("*ffb944/1.7", a, b, WATER + 2.45, 0.084, 0.082, 0.137)
        rod(IRON, (a, b, WATER + 2.565), (a, b, WATER + 2.672), 0.115, 0.019, n=8)


def launch(x, y):
    # Steam pinnace, brass rail, rounded pilot house and a red-banded funnel.
    hull = profile(
        "2a3d3c",
        (x, y, WATER),
        [(0, 0.488), (0.026, 0.654), (0.106, 0.739), (0.181, 0.774), (0.225, 0.759)],
        42,
    )
    hull.scale.y = 0.346
    rod("995540", (x, y, WATER + 0.209), (x, y, WATER + 0.244), 0.763, n=44).scale.y = 0.35
    for z in [0.185, 0.251]:
        ring("d29a56", x, y, WATER + z, 0.747, 0.013, 48, 6, (pi / 2, 0, 0)).scale.z = 0.342
    box("975024", x - 0.131, y, WATER + 0.382, 0.567, 0.411, 0.293, 0.043)
    for i in range(4):
        arched("*ffab36/1.8", x - 0.317 + i * 0.131, y - 0.213, WATER + 0.281, 0.09, 0.162, 0.032, 0.004)
    box("744334", x - 0.141, y, WATER + 0.519, 0.649, 0.456, 0.055, 0.018)
    box("d79938", x - 0.141, y, WATER + 0.554, 0.604, 0.423, 0.028, 0.01)
    rod("30303b", (x + 0.181, y, WATER + 0.236), (x + 0.181, y, WATER + 0.779), 0.068, 0.059, n=18)
    for z, c in [(0.621, "ae3924"), (0.731, "392b38")]:
        rod(c, (x + 0.181, y, WATER + z), (x + 0.181, y, WATER + z + 0.057), 0.073, n=16)
    for i, (a, h, r) in enumerate(
        [
            (0.183, 0.844, 0.073),
            (0.214, 0.966, 0.092),
            (0.306, 1.043, 0.106),
            (0.408, 1.124, 0.127),
            (0.559, 1.193, 0.14),
            (0.717, 1.194, 0.101),
            (0.89, 1.234, 0.061),
        ]
    ):
        ball("ffebc8", x + a, y + 0.029 * sin(i), WATER + h, r, r, r * 0.958, 3)
    light("ffad39", 6, (x - 0.106, y - 0.35, WATER + 0.394), 0.233)
    for i in range(18):
        ripples(
            x + choice([-1, 1]) * uniform(0.337, 0.878),
            y + uniform(-0.247, 0.266),
            WATER + 0.014,
            uniform(0.091, 0.332),
            0.047,
            "*f6b77b/.79",
            i,
        )


def build():
    sky("ecc6d2", 0.514)
    light("ffb767", 4.496, (-7.183, 0.41, 4.873), 0.151, (0, 4, 0), True)
    light("e2d9ff", 1.235, (2, -1, 4), 0.319, (0, 4, 0), True)
    horizon(
        39, [(-0.241, "ec6c55"), (0.011, "ff9872"), (0.134, "da8c90"), (0.289, "b77c9b"), (0.548, "8e7fb8")]
    )
    with layer("Evening on the Thames"):
        cloud(-4.831, 24, 5.748, 6.289, "f8ad8c")
        cloud(-1.431, 25, 5.822, 3.179, "edafa1")
        reflections(
            "Thames",
            WATER,
            4.618,
            23.541,
            ("514165", "726877", "ff9335"),
            [
                (a, 0.011, v)
                for a, v in [
                    (-0.452, 0.421),
                    (-0.32, 1.013),
                    (-0.288, 0.61),
                    (-0.201, 0.32),
                    (-0.12, 0.493),
                    (-0.069, 0.358),
                    (0.041, 0.749),
                    (0.144, 1.102),
                    (0.184, 1.189),
                    (0.246, 1.072),
                    (0.321, 0.615),
                    (0.393, 1.806),
                    (0.451, 0.611),
                ]
            ],
            0.019,
        )
        launch(1.328, 7.417)
    with layer("Palace of Westminster"):
        palace()
        clock_tower(6.664, 17.161)
    with layer("Westminster Bridge"):
        bridge()
    with layer("Gas lamp on the embankment"):
        lamp(-1.407, 3.613)
