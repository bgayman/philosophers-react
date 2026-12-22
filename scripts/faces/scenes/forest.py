"""Heidegger. A writing hut at the edge of a Black Forest clearing."""

from math import cos, exp, sin, tau
from random import choice, uniform

from landscape import cloud, crown, fir, path, pebble, ridge, tuft, wildflowers
from studio import (
    ball,
    box,
    horizon,
    layer,
    light,
    painted_surface,
    rgb,
    rod,
    sky,
    tube,
)

FIRS = ("404e32", "3e5139", "424e2c", "53603b")
UNDERGROWTH = ("4e662c", "648334", "868133", "797a28")
ROOF = ("76502d", "795238", "94623b", "ac7240", "715336", "5c4a35", "a37948")
BASE = -1.593
HAZE = (9, 0.036, "d9c8ca")


def ground(x, y):
    slope = 0.163 * exp(-(((x - 2.51) / 1.938) ** 2))
    turf = 0.032 * cos(x * 4.268 + y * 2) * sin(y * 3.774) + 0.048 * cos(3.85 * y - 1.158 * x)
    # Level the last few metres of the trail at the foot of the stairs.
    approach = exp(-((x + 2.49) ** 2 + (y - 6.4) ** 2) / 3.4)
    return BASE + slope + turf * (1 - 0.85 * approach) + 0.015 * approach


def hut():
    x, y = -2.981, 7.427
    box("65442c", x, y + 0.867, -0.543, 2.322, 1.942, 1.43)
    for i in range(15):
        box(
            choice(("814936", "6d3c22", "733c25", "844c2c")),
            x,
            y - 0.158,
            -1.284 + 0.099 * i,
            2.352,
            0.095,
            0.096,
            0.009,
        )
    for side in [-1, 1]:
        box("532e1a", x + side * 1.093, y - 0.298, -0.628, 0.112, 0.184, 1.354, 0.011)
    # Individually overlapping courses of rounded split shingles.
    for s in [-1, 1]:
        box("583a28", x, y + 0.941 * s + 0.949, 0.326, 2.734, 1.944, 0.093, 0.022).rotation_euler.x = -s * 0.662
    for j in range(8):
        for i in range(14):
            a = x + (i - 6.5 + 0.47 * (j % 2)) * 0.197
            b = y - 0.633 + j * 0.198
            z = -0.066 + j * 0.154 + uniform(-0.017, 0.017)
            tile = box(choice(ROOF), a, b, z, 0.193, 0.354, 0.075, 0.018)
            tile.rotation_euler = (0.638, uniform(-0.029, 0.029), uniform(-0.068, 0.068))
    rod("976c46", (x - 1.459, y + 0.946, 1.119), (x + 1.467, y + 0.946, 1.119), 0.083, n=12)
    box("473627", x, y - 0.243, -0.069, 2.539, 0.252, 0.134, 0.013)
    # Light in a four-pane window, and a single red door.
    a = x - 0.311
    box("4a2f1b", a, y - 0.281, -0.438, 0.522, 0.142, 0.593, 0.023)
    box("*ffc86c/1.48", a, y - 0.369, -0.439, 0.418, 0.048, 0.455, 0.009)
    box("7e4326", a, y - 0.407, -0.443, 0.036, 0.037, 0.514, 0.01)
    box("714534", a, y - 0.412, -0.447, 0.486, 0.037, 0.034, 0.006)
    box("b3794a", a, y - 0.347, -0.744, 0.577, 0.207, 0.042, 0.008)
    light("ffaa4c", 6, (a, y - 0.501, -0.46), 0.226)
    b = x + 0.417
    box("462a21", b, y - 0.267, -0.781, 0.633, 0.168, 1.134, 0.014)
    for i in range(6):
        box(
            choice(("9c3725", "ad442b", "b4432a")),
            b + (i - 2.5) * 0.087,
            y - 0.356,
            -0.739,
            0.086,
            0.114,
            0.916,
            0.005,
        )
    for z in [-0.426, -1.076]:
        box("553324", b, y - 0.415, z, 0.532, 0.057, 0.071, 0.009)
        for dx in [-0.2, 0.198]:
            ball("825837", b + dx, y - 0.461, z, 0.014)
    ball("cf8b39", b - 0.172, y - 0.47, -0.721, 0.046)
    # A porch raised on posts and its short stair.
    for side in [-1, 1]:
        rod("634127", (x + side * 0.791, y - 0.441, -1.84), (x + side * 0.791, y - 0.441, -1.329), 0.082, n=9)
    box("93643f", x, y - 0.395, -1.319, 2.444, 0.627, 0.096, 0.014)
    for i in range(3):
        box("925e38", b + 0.077, y - 0.698 - i * 0.162, -1.341 - 0.091 * i, 0.756, 0.189, 0.083, 0.011)
    for dx in [-0.334, 0.335]:
        box("63402a", b + 0.076 + dx, y - 0.924, -1.474, 0.086, 0.564, 0.125, 0.012).rotation_euler.x = 0.49
    # Split logs stacked under the sill.
    for j in range(4):
        for i in range(9 - j):
            a = x - 0.826 + i * 0.114 + j * 0.058
            z = -1.214 + j * 0.101
            r = uniform(0.052, 0.063)
            end = y - 0.684 + uniform(-0.02, 0.02)
            rod("614228", (a, end, z), (a, y - 0.275, z), r, n=10)
            rod(choice(("eac58e", "d19f6a", "e2b781")), (a, end - 0.004, z), (a, end, z), r * 0.823, n=10)
    # Brass lantern on the porch corner and a chopping block.
    a = x + 1.104
    box("604030", a, y - 0.588, -0.664, 0.069, 0.089, 1.237, 0.011)
    rod("5b361e", (a, y - 0.722, -0.121), (a, y - 0.562, -0.121), 0.02)
    rod("*ffda86/1.58", (a, y - 0.712, -0.414), (a, y - 0.712, -0.255), 0.061, 0.071, n=8)
    rod("462b22", (a, y - 0.712, -0.262), (a, y - 0.712, -0.187), 0.099, 0.021, n=8)
    light("ffb643", 6, (a + 0.037, y - 0.807, -0.348), 0.143)
    rod("8a542b", (x + 1.396, y - 0.319, -1.803), (x + 1.396, y - 0.319, -1.258), 0.168, 0.138, n=15)
    rod("e6bd77", (x + 1.396, y - 0.319, -1.269), (x + 1.396, y - 0.319, -1.25), 0.125, n=15)


def spruce(x, y, h):
    z = ground(x, y) - 0.025
    rod("5f4026", (x, y, z - 0.16), (x, y, z + h * 0.969), 0.129, 0.044, n=12)
    for i in range(5):
        t = tau * i / 5
        tube(
            "654327",
            [
                (x, y, z + 0.648, 0.081),
                (x + 0.117 * cos(t), y + 0.119 * sin(t), z + 0.063, 0.054),
                (x + 0.36 * cos(t), y + 0.358 * sin(t), z - 0.034, 0.011),
            ],
            steps=4,
        )
    # Separate flared, downward-sweeping sprays on every whorl.
    for j in range(10):
        t = j / 10
        c = z + h * (0.422 + 0.56 * t)
        for i in range(9):
            angle = tau * i / 9 + 1.723 * j + uniform(-0.148, 0.148)
            length = h * (0.169 - 0.14 * t) * uniform(0.824, 1.117)
            droop = length * (0.693 + 0.919 * t)
            thickness = h * (0.028 - 0.016 * t)
            tube(
                choice(FIRS),
                [
                    (x + cos(angle) * length * f, y + sin(angle) * length * f, c - droop * b, thickness * r)
                    for f, b, r in [
                        (0, 0, 0.63),
                        (0.186, 0.266, 1),
                        (0.47, 0.732, 0.931),
                        (0.855, 0.99, 0.562),
                        (1, 0.953, 0.107),
                    ]
                ],
                n=8,
                steps=2,
            )
    for i in range(7):
        a = i * tau / 7
        tube(
            choice(FIRS),
            [
                (x, y, z + 0.994 * h, 0.015 * h),
                (x + 0.016 * h * cos(a), y + 0.016 * h * sin(a), z + 0.958 * h, 0.015 * h),
                (x + 0.039 * h * cos(a), y + 0.039 * h * sin(a), z + 0.929 * h, 0.005 * h),
            ],
            steps=4,
        )
    tube(
        "4a5535",
        [
            (x, y, z + 0.921 * h, 0.016 * h),
            (x - 0.021, y, z + 1.011 * h, 0.007 * h),
            (x, y, z + 1.025 * h, 0.002 * h),
        ],
        steps=3,
    )


def woodland():
    for y, z, colors, peaks in [
        (
            36,
            -2.071,
            "*a49ba0/1",
            [(-17, 7, 2.875), (-3.325, 6.367, 2.087), (6.05, 5.904, 1.562), (12.52, 6.377, 1.852)],
        ),
        (
            29,
            -2.719,
            "*858890/1",
            [(-9.17, 7.858, 2.414), (-0.821, 5.775, 1.134), (6.43, 5.938, 1.725), (12.825, 3.783, 1.996)],
        ),
        (21, -2.516, "466460", [(-8.12, 4.826, 2.203), (-2.445, 3.167, 0.724), (7.738, 6.719, 2.174)]),
    ]:
        ridge(colors, y, z, y * 1.22, peaks, 144)
    for i in range(61):
        x = uniform(-10.978, 9.876)
        y = uniform(10.028, 15.567)
        h = uniform(0.672, 1.517) + 0.271 * abs(x)
        if i % 3 == 0:
            fir(x, y, -1.876, h, FIRS, 4)
        else:
            palette = UNDERGROWTH if i % 5 else ("97642d", "bd5828", "ad7432")
            crown(x, y, h * 0.474 - 1.947, h * 0.396, palette, 3 if abs(x) < 6 else 2)
    for x, y, c in [
        (-1.749, 8.859, -0.34),
        (-3.671, 9.12, 1.115),
        (-4.479, 9.153, 1.78),
        (2.599, 9.69, 0.053),
        (4.719, 9.611, 0.982),
    ]:
        rod("52372b", (x, y, -1.9), (x, y, c), 0.139, 0.103)
        colors = UNDERGROWTH if c < 1 else ("c0662f", "ba5523", "c07a47", "ad512b")
        for k in range(7):
            crown(
                x + uniform(-0.443, 0.41), y + uniform(-0.413, 0.435), c + uniform(-0.218, 0.613), 0.412, colors
            )
    for j in range(18):
        x = choice([-1, 1]) * uniform(1.586, 3.866)
        crown(x, uniform(7.998, 9.944), uniform(-1.514, -0.942), uniform(0.274, 0.494), UNDERGROWTH, 3)
    for x, y, h in [(2.311, 6.889, 4.185), (2.815, 6.274, 4.215), (3.618, 7.23, 4.788), (3.197, 8.513, 4.889)]:
        spruce(x, y, h)


def clearing():
    gold, green = rgb("b7a447"), rgb("667633")

    def grass(x, y, z):
        t = (
            0.581
            + 0.18 * sin(2 * x - y)
            + 0.101 * cos(4.941 * y + 1.323 * x)
            + 0.08 * cos(38 * x + 7.176 * y) * sin(65 * y + x)
        )
        return tuple(t * a + (1 - t) * b for a, b in zip(green, gold))

    painted_surface(
        "Clearing",
        139,
        135,
        lambda u, v: ((x := -8 + 16 * u), (y := 2.26 + v * 11.982), ground(x, y)),
        grass,
        lit=True,
    )
    path(
        "af8056",
        [
            (-0.043, 2.176, 0.321),
            (-0.278, 2.97, 0.247),
            (-0.819, 3.765, 0.175),
            (-0.923, 4.203, 0.157),
            (-1.113, 4.632, 0.169),
            (-1.542, 5.108, 0.185),
            (-1.744, 5.489, 0.196),
            (-2.015, 5.914, 0.193),
            (-2.423, 6.311, 0.228),
            (-2.489, 6.68, 0.249),
        ],
        ground,
        lift=0.02,
        steps=12,
    )
    for i in range(27):
        x = uniform(-4.335, 3.792)
        y = uniform(3.023, 6.989)
        if abs(x / y) < 0.38:
            continue
        z = ground(x, y)
        r = uniform(0.129, 0.343)
        pebble(choice(("93765e", "837259", "998462")), x, y, z - 0.069, r, r * 0.942, r * 0.612, 0.169, 3)
        crown(x + uniform(-0.073, 0.086), y + 0.037, z + 0.017, r * 0.738, UNDERGROWTH)
    for i in range(87):
        a = choice([-1, 1])
        x = uniform(0.724, 2.061) * a
        y = uniform(2.749, 4.084)
        if abs(x / y) < 0.325 and a < 0:
            continue
        z = ground(x, y)
        if i % 2:
            tuft(x, y, z - 0.017, uniform(0.096, 0.238), UNDERGROWTH)
        else:
            wildflowers(x, y, z, 0.093, choice([("ffbb42", "e79227"), ("fbd9d3", "dd8071", "fff4e6")]), 3)
    for i in range(16):
        side = choice([-1, 1])
        x = side * uniform(1.003, 1.678)
        y = uniform(2.747, 3.568)
        r = uniform(0.094, 0.267)
        z = ground(x, y) - 0.012
        pebble(choice(("837159", "7c685c", "656445")), x, y, z, r * 1.19, r, r * 0.677, 0.193, 3)
        tuft(x + 0.093, y - 0.114, z, 0.195, UNDERGROWTH)
    for i in range(58):
        a = uniform(-2.327, 2.684)
        b = uniform(3.221, 6.557)
        z = ground(a, b)
        if i % 3:
            pebble(choice(("d28742", "c78325", "af6231")), a, b, z + 0.011, 0.049, 0.024, 0.009, level=1)
        else:
            tuft(a, b, z - 0.01, 0.071, UNDERGROWTH, 3)


def build():
    sky("ffeed7", 0.459)
    light("ffdc88", 5.184, (3.572, 9.846, 3.103), 0.052, (-1.783, 4.11, -1.683), True)
    light("ffe5c1", 1.623, (-1.428, -2.957, 3.949), 0.233, (-0.246, 6, -0.533), True)
    light("ffbf6b", 89, (-1.041, 5.231, 1.251), 1.384, (-3.298, 7.116, 0.062))
    horizon(
        41, [(-0.213, "f4b578"), (0.016, "ffe0a6"), (0.127, "f3d7c3"), (0.254, "c5d3eb"), (0.551, "8db1dd")]
    )
    with layer("Hazy forest valley"):
        for x, z, w in [
            (-10.141, 3.881, 2.318),
            (9.441, 5.197, 3.713),
            (5.011, 2.851, 2.047),
            (2.257, 2.167, 1.819),
        ]:
            cloud(x, 29.31, z, w, "ffdfb9")
        woodland()
    with layer("The writing hut"):
        hut()
    with layer("Meadow path"):
        clearing()
