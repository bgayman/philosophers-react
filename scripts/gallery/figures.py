"""Sculpted people. The standing figure is four units tall, facing -Y."""

import math
from math import cos, pi, sin, sqrt
from math import radians as rad

import numpy as np

import clay as c
from clay import (
    I,
    Part,
    S,
    T,
    V,
    X,
    Y,
    Z,
    animate,
    ease,
    keys,
    layer,
    mix,
    pivot,
    spline,
)


def features(
    parent, skin="Peach", hair="Dark hair", style="comb", expression="pensive", full=1, glance=0, tilt=0, seed=1
):
    cran = pivot("Look   /   " + style, parent, (0, 0, 2.804), (rad(tilt), 0, rad(glance)))
    # A compact, rounded face, with a chin and a hairline that continues around the back.
    with Part("Cheeks and ears", cran, S((full, 1, 1)), sharp=67) as p:
        p.loft(
            skin,
            [
                (-0.076, 0.057, 0.112, 0, -0.074),
                (-0.045, 0.236, 0.253, 0, -0.074),
                (0.068, 0.372, 0.372, 0, -0.049),
                (0.26, 0.448, 0.426, 0, -0.026),
                (0.533, 0.468, 0.428, 0, -0.006),
                (0.732, 0.443, 0.399, 0, 0.018),
                (0.88, 0.318, 0.319, 0, 0.03),
                (0.943, 0.114, 0.14, 0, 0.048),
                (0.947, 0.036, 0.077, 0, 0.046),
            ],
            22,
            0.886,
            3,
        )
        for i in (-1, 1):
            p.ball(skin, (i * 0.45, 0.01, 0.317), (0.108, 0.096, 0.139), 12, 8)
            p.ball(
                "Blush" if skin not in ("Umber", "Chestnut") else "Lip",
                (i * 0.499, -0.053, 0.318),
                (0.049, 0.034, 0.073),
                10,
                6,
            )
        # Gently tapered pear nose in the same register as the Descartes mask.
        p.loft(
            skin,
            [
                (0.162, 0.021, 0.024, 0, -0.463),
                (0.187, 0.073, 0.072, 0, -0.489),
                (0.241, 0.098, 0.105, 0, -0.468),
                (0.316, 0.076, 0.092, 0, -0.453),
                (0.427, 0.045, 0.053, 0, -0.415),
                (0.472, 0.013, 0.02, 0, -0.401),
            ],
            14,
            samples=2,
        )
        if style == "bowler":
            for i in (-1, 1):
                p.tube(
                    hair,
                    [
                        (i * 0.011, -0.517, 0.204, 0.021, 0.029),
                        (i * 0.097, -0.513, 0.186, 0.067, 0.077),
                        (i * 0.194, -0.461, 0.138, 0.055, 0.065),
                        (i * 0.285, -0.391, 0.113, 0.018, 0.017),
                    ],
                    n=10,
                    steps=3,
                    side=(0, 1, 0),
                )
        elif expression == "astonished":
            p.ball("Lip", (0, -0.421, 0.091), (0.062, 0.024, 0.052), 14, 8, X(0.42))
            p.ball("Dark hair", (0, -0.444, 0.094), (0.045, 0.014, 0.04), 12, 7, X(0.42))
        else:
            sign = -1 if expression == "calm" else 1
            p.tube(
                "Lip",
                [
                    (
                        i * 0.04,
                        -0.429 - 0.003 * (1 - abs(i)),
                        0.108 + sign * (1 - abs(i / 2)) * 0.025,
                        0.014 if abs(i) < 2 else 0.005,
                    )
                    for i in range(-2, 3)
                ],
                n=7,
                steps=2,
            )
    gaze = pivot("Eyes", cran, (0, 0, 0.384))
    with Part("Eyes and brows", gaze, S((full, 1, 1))) as p:
        for i in (-1, 1):
            if expression == "rest":
                p.tube(
                    "Ink",
                    [
                        (
                            i * (0.17 + j * 0.026),
                            -0.424 + j * 0.009,
                            -0.006 + 0.009 * (j / 2) ** 2,
                            0.018 if abs(j) < 2 else 0.008,
                        )
                        for j in range(-2, 3)
                    ],
                    n=7,
                    steps=2,
                )
            else:
                p.ball("Ink", (i * 0.175, -0.419, 0.006), (0.046, 0.036, 0.059), 12, 8, Z(i * 0.278))
                p.ball("Pearl", (i * 0.175 - 0.009, -0.451, 0.024), (0.011, 0.007, 0.012), 7, 5)
            h = 0.195 if expression == "astonished" else 0.134
            tilt = {"astonished": 0.047, "rest": 0.009, "pensive": 0.036, "calm": -0.014}.get(expression, 0.017)
            p.tube(
                "Navy" if style == "wig" else hair,
                [
                    (i * 0.055, -0.433, h + tilt, 0.011, 0.019),
                    (i * 0.095, -0.438, h + tilt * 0.91, 0.036, 0.044),
                    (i * 0.189, -0.42, h + 0.016, 0.047, 0.054),
                    (i * 0.282, -0.373, h - tilt, 0.034, 0.039),
                    (i * 0.31, -0.358, h - tilt - 0.014, 0.008, 0.009),
                ],
                n=9,
                side=(0, 1, 0),
                steps=2,
            )
    if expression != "rest":
        # A quick blink with an eased close and a slower open.
        t = c.seconds_total
        moments = [1.53 + 0.12 * seed, 5.17 + 0.225 * seed, 9.72 + 0.134 * seed, 15.1, 19.3, 22.7]

        def blink(s):
            u = min(abs(s - q) for q in moments if q < t - 0.2)
            return (1, 1, 0.12 + 0.88 * ease(u / 0.114))

        animate(gaze, blink, "scale", 1)
    with Part("Hair   /   " + style, cran, S((full, 1, 1)), sharp=65) as p:
        if style == "bald":
            p.ball(hair, (0, 0.22, 0.49), (0.46, 0.266, 0.34), 14, 8)
            for i in (-1, 1):
                p.ball(hair, (i * 0.408, 0.075, 0.534), (0.094, 0.18, 0.133), 10, 7)
        else:
            rows = []
            for t in (0, 0.085, 0.202, 0.354, 0.512, 0.645, 0.752, 0.843, 0.928, 0.979, 0.999):
                curve = [0.143, 0.309, 0.504, 0.656, 0.758, 0.876, 0.949, 1.001, 1.04]
                ring = []
                for a in np.arange(30) * pi * 2 / 30:
                    low = 0.47 - 0.281 * sin(a) + 0.04 * sin(3 * a + 1.3) + 0.022 * cos(5 * a)
                    z = low + (1.039 - low) * t
                    rx = np.interp(z, curve, [0.371, 0.477, 0.516, 0.528, 0.512, 0.463, 0.377, 0.246, 0.015])
                    ry = np.interp(z, curve, [0.367, 0.449, 0.469, 0.481, 0.466, 0.434, 0.344, 0.223, 0.018])
                    yy = np.interp(z, curve, [0.059, 0.057, 0.04, 0.024, 0.021, 0.025, 0.018, 0.031, 0.049])

                    def warp(x):
                        return math.copysign(abs(x) ** 0.886, x)

                    ring.append((rx * warp(cos(a)), yy + ry * warp(sin(a)), z))
                rows.append(ring)
            p.grid(hair, rows)
            for i in (-1, 1):
                p.ball(hair, (0.437 * i, 0.078, 0.508), (0.081, 0.206, 0.213), 13, 8, X(0.35))
        if style == "wig":
            for i in (-1, 1):
                for row in range(2):
                    z = 0.293 + row * 0.192
                    x = i * (0.447 + 0.01 * row)
                    p.tube(
                        "Wig",
                        [
                            (x * 0.85, 0.423, z - 0.036, 0.055),
                            (x * 0.98, 0.147, z - 0.026, 0.125),
                            (x, -0.064, z, 0.124),
                            (x, -0.163, z + 0.02, 0.096),
                            (x, -0.202, z + 0.019, 0.025),
                        ],
                        n=14,
                        steps=2,
                    )
                    p.tube(
                        "Cream",
                        [
                            (
                                x + 0.089 * cos(a) * a / (2.4 * pi),
                                -0.205 + 0.025 * a / (2.4 * pi),
                                z + 0.021 + 0.08 * sin(a) * a / (2.4 * pi),
                            )
                            for a in np.linspace(0, 2.4 * pi, 18)
                        ],
                        0.012,
                        6,
                    )
            p.ball("Wig", (0, 0.434, 0.283), (0.285, 0.182, 0.286), 14, 8)
            p.ball("Black felt", (0, 0.586, 0.113), (0.259, 0.121, 0.126), 12, 7)
            p.ball("Wig", (0, 0.633, -0.02), (0.159, 0.113, 0.139), 10, 6)
        if style in ("bun", "wavy", "comb", "crop", "long"):
            for j in range(4):
                p.tube(
                    hair,
                    [
                        (-0.13 - 0.023 * j, -0.327 + j * 0.029, 0.807 + j * 0.051, 0.044),
                        (0.022, -0.391 + j * 0.016, 0.818 + 0.041 * j, 0.098),
                        (0.249, -0.318 + j * 0.032, 0.765 + 0.041 * j, 0.094),
                        (0.431, -0.197 + j * 0.033, 0.64 + 0.044 * j, 0.068),
                        (0.481, -0.062 + j * 0.043, 0.438 + 0.085 * j, 0.033),
                    ],
                    n=9,
                    steps=3,
                )
            for j in (0, 1):
                p.tube(
                    hair,
                    [
                        (-0.133, -0.307, 0.838 + 0.035 * j, 0.048),
                        (-0.344, -0.304, 0.733 + 0.061 * j, 0.069),
                        (-0.462, -0.145, 0.478 + 0.077 * j, 0.049),
                    ],
                    n=10,
                    steps=3,
                )
            if style == "bun":
                p.ball(hair, (0, 0.442, 0.803), (0.298, 0.288, 0.312), 16, 10)
                for j in range(4):
                    p.torus(
                        hair, (0, 0.411 + 0.069 * j, 0.797), 0.286 - 0.015 * j, 0.022, 18, 6, X(pi / 2 - 0.11 * j)
                    )
                p.torus("Gilt", (0, 0.341, 0.777), 0.238, 0.022, 18, 6, X(pi / 2))
            if style == "long":
                for i in (-1, 1):
                    p.ball(hair, (i * 0.365, 0.219, 0.362), (0.164, 0.227, 0.427), 13, 7)
            if style == "wavy":
                for i in range(9):
                    p.ball(
                        hair,
                        (0.385 * cos(i * 0.698), 0.351 * sin(i * 0.698), 0.81 + 0.031 * sin(3 * i)),
                        0.153,
                        9,
                        6,
                    )
        if style == "bowler":
            with p.local(T((0, 0.018, 0.768)) @ X(0.05)):
                p.loft(
                    "Black felt",
                    [
                        (0, 0.579, 0.534),
                        (0.02, 0.623, 0.558),
                        (0.071, 0.631, 0.564),
                        (0.087, 0.571, 0.505),
                        (0.075, 0.501, 0.483),
                        (0.255, 0.452, 0.445),
                        (0.395, 0.344, 0.347),
                        (0.45, 0.188, 0.189),
                        (0.46, 0.06, 0.063),
                    ],
                    28,
                    samples=2,
                )
                p.turn("Sole", (0, 0, 0.07), [(0.496, 0), (0.498, 0.019), (0.473, 0.091), (0.469, 0.1)], 26)
        elif style == "wig":
            # A rolled fringe keeps the tricorne clear of the forehead at all tilts.
            p.tube(
                "Wig",
                [
                    (-0.448, -0.174, 0.599, 0.067, 0.093),
                    (-0.353, -0.3, 0.675, 0.088, 0.104),
                    (-0.213, -0.386, 0.738, 0.062, 0.093),
                    (0.06, -0.403, 0.763, 0.068, 0.085),
                    (0.335, -0.303, 0.706, 0.082, 0.107),
                    (0.459, -0.137, 0.59, 0.069, 0.118),
                ],
                n=12,
                steps=3,
                side=(0, 1, 0),
            )
            with p.local(T((0, 0.027, 0.834)) @ X(-0.185)):
                p.loft(
                    "Navy",
                    [
                        (-0.071, 0.401, 0.382),
                        (-0.042, 0.507, 0.481),
                        (0.02, 0.542, 0.523),
                        (0.139, 0.53, 0.524),
                        (0.253, 0.45, 0.463),
                        (0.34, 0.334, 0.351),
                        (0.391, 0.195, 0.212),
                        (0.411, 0.032, 0.038),
                    ],
                    26,
                    samples=2,
                )

                # Rolled felt cocked high on three sides and pinched into three corners.
                def point(a, t):
                    f = (1 + cos(3 * (a + pi / 2))) / 2
                    r = 0.408 + 0.291 * t + 0.124 * f * t
                    z = -0.039 + 0.073 * t + 0.319 * (1 - f) * t**2.42
                    return r * cos(a), r * sin(a), z

                tt = np.linspace(0, 2 * pi, 54, endpoint=False)
                rim = [[point(a, t) for a in tt] for t in [0, 0.42, 0.648, 0.819, 0.918, 0.998]]
                low = [[(x, y, z - 0.068) for x, y, z in ring] for ring in reversed(rim)]
                p.grid("Navy", rim + low, loop=True)
                p.tube("Gilt", [(x, y, z - 0.019) for x, y, z in rim[-1]], 0.027, 7, loop=True)
                p.tube("Burnish", [(x, y, z - 0.06) for x, y, z in rim[-1]], 0.017, 6, loop=True)
                p.ball("Gold", (0.522, -0.29, 0.115), (0.056, 0.047, 0.066), 10, 6)
    return cran


def suit(
    parent,
    coat="Teal",
    lapel="Petrol",
    trousers="Tweed",
    shoe="Sole",
    skin="Peach",
    width=1,
    period=False,
    vest="Silk",
    bow=False,
):
    with Part("Shoes and stockings" if period else "Boots and trousers", parent) as p:
        for i in (-1, 1):
            with p.local(T((i * 0.245 * width, -0.05 if i < 0 else 0.016, 0)) @ Z(rad(6) * i)):
                leg = 0.18 * sqrt(width)
                if period:
                    p.loft(
                        "Silk",
                        [
                            (0.115, 0.099, 0.117),
                            (0.355, 0.10, 0.111),
                            (0.622, 0.127, 0.136),
                            (0.882, 0.146, 0.149),
                            (1.04, 0.116, 0.13),
                        ],
                        14,
                        samples=2,
                    )
                    p.loft(
                        "Biscuit",
                        [
                            (0.785, 0.141, 0.143),
                            (0.806, 0.164, 0.167),
                            (0.899, 0.153, 0.158),
                            (0.954, 0.184, 0.194),
                            (1.448, 0.215, 0.248),
                            (1.56, 0.19, 0.211),
                        ],
                        14,
                        samples=2,
                    )
                    p.ball("Gold", (i * 0.157, 0, 0.852), 0.031, 9, 6)
                else:
                    p.loft(
                        trousers,
                        [
                            (0.205, leg * 0.884, 0.153),
                            (0.241, leg, 0.171),
                            (0.279, leg * 1.027, 0.177),
                            (0.31, leg, 0.183),
                            (0.858, leg * 1.019, 0.201),
                            (1.32, leg * 1.21, 0.243),
                            (1.55, leg, 0.26),
                        ],
                        14,
                        0.78,
                    )
                p.loft(
                    "Sole",
                    [
                        (0.009, 0.147, 0.267, 0, -0.113),
                        (0.023, 0.169, 0.296, 0, -0.113),
                        (0.064, 0.168, 0.294, 0, -0.113),
                        (0.077, 0.156, 0.278, 0, -0.11),
                    ],
                    16,
                    0.757,
                )
                p.loft(
                    shoe,
                    [
                        (0.057, 0.158, 0.29, 0, -0.11),
                        (0.119, 0.17, 0.284, 0, -0.103),
                        (0.171, 0.145, 0.237, 0, -0.081),
                        (0.226, 0.129, 0.167, 0, -0.024),
                        (0.271, 0.107, 0.127),
                    ],
                    16,
                    0.785,
                    2,
                )
                if period:
                    with p.local(T((0, -0.232, 0.206)) @ X(0.429)):
                        p.box("Gilt", (0, 0, 0), (0.178, 0.123, 0.028), 0.013, 2)
                        p.box("Shoe", (0, 0, 0.013), (0.118, 0.068, 0.022), 0.009, 2)
    with Part("Tailoring   /   " + coat, parent, S((width, 1, 1)), sharp=55) as p:
        p.rod(skin, (0, 0, 2.582), (0, 0, 2.92), 0.204, 14)
        # A shaped waistcoat and continuous cutaway frock, split from the throat to hem.
        girth = 1 + 0.63 * (width - 1)
        p.loft(
            vest,
            [
                (1.292, 0.359, 0.245 * girth),
                (1.337, 0.407, 0.298 * girth),
                (1.842, 0.463, 0.362 * girth),
                (2.268, 0.423, 0.321 * girth),
                (2.527, 0.367, 0.258 * girth),
                (2.692, 0.208, 0.198),
            ],
            18,
            0.84,
            2,
        )
        sections = (
            [
                (1.02, 0.563, 0.457, 0.903),
                (1.048, 0.592, 0.481, 0.87),
                (1.201, 0.563, 0.457, 0.76),
                (1.591, 0.524, 0.43, 0.519),
            ]
            if period
            else [(1.219, 0.489, 0.378, 0.226), (1.246, 0.527, 0.415, 0.223), (1.444, 0.536, 0.407, 0.14)]
        )
        sections += [
            (1.80, 0.517, 0.411, 0.084),
            (2.059, 0.473, 0.378, 0.058),
            (2.292, 0.47, 0.364, 0.144),
            (2.443, 0.508, 0.358, 0.327),
            (2.551, 0.44, 0.303, 0.557),
            (2.638, 0.282, 0.242, 0.701),
            (2.695, 0.232, 0.204, 0.47),
        ]

        def panel(z, rx, ry, delta, err=0):
            return [
                ((rx - err) * sin(a), -(ry - err) * cos(a) * girth, z)
                for a in np.linspace(delta, 2 * pi - delta, 28)
            ]

        rows = spline(sections, 2)
        p.grid(coat, [panel(*row) + panel(*row, 0.051)[::-1] for row in rows])
        for i in (-1, 1):
            lap = [
                (0.208, -0.135 * girth, 2.683, 0.093, 0.051),
                (0.318, -0.251 * girth, 2.575, 0.117, 0.052),
                (0.264, -0.307 * girth, 2.505, 0.104, 0.043),
                (0.283, -0.337 * girth, 2.468, 0.126, 0.032),
                (0.166, -0.383 * girth, 2.318, 0.085, 0.03),
                (0.027, -0.4 * girth, 2.112, 0.025, 0.026),
            ]
            with p.local(S((i, 1, 1))):
                p.tube(lapel, lap, n=10, side=(1, 0, 0), power=0.61)
                p.tube(
                    lapel,
                    [
                        (0.29, -0.355 * girth, 1.741, 0.023),
                        (0.367, -0.301 * girth, 1.718, 0.043),
                        (0.473, -0.192 * girth, 1.708, 0.029),
                    ],
                    n=7,
                )
                if period:
                    p.tube(
                        "Gilt",
                        [
                            (rr[1] * sin(rr[3]), -rr[2] * cos(rr[3]) * girth - 0.012, rr[0])
                            for rr in rows
                            if rr[0] < 2.45
                        ],
                        0.011,
                        n=6,
                    )
        for h in [1.568, 1.772, 1.967] if period else [1.538, 1.803, 2.064]:
            p.ball("Gold", (0.012, -(0.411 - (h - 1.8) ** 2 * 0.26) * girth, h), (0.057, 0.041, 0.059), 10, 6)
        for i in (-1, 1):
            with p.local(S((i, 1, 1))):
                p.tube(
                    "Silk",
                    [
                        (0.05, -0.251, 2.591, 0.038, 0.033),
                        (0.203, -0.21, 2.691, 0.068, 0.051),
                        (0.222, -0.047, 2.763, 0.051, 0.056),
                        (0.029, 0.188, 2.757, 0.081, 0.064),
                    ],
                    n=8,
                    steps=2,
                )
        if period:
            for i in [-1, 0, 1]:
                p.tube(
                    "Silk",
                    [
                        (0, -0.268, 2.674, 0.045, 0.071),
                        (i * 0.068, -0.357, 2.56, 0.078, 0.082),
                        (i * 0.106, -0.389, 2.446 + 0.051 * abs(i), 0.066, 0.049),
                        (i * 0.096, -0.41, 2.339 + 0.082 * abs(i), 0.037, 0.034),
                    ],
                    n=10,
                    side=(1, 0, 0),
                    steps=2,
                )
            p.ball("Pearl", (0, -0.302, 2.662), (0.165, 0.104, 0.119), 16, 9)
        elif bow:
            for i in (-1, 1):
                p.ball("Claret", (i * 0.094, -0.308, 2.557), (0.117, 0.055, 0.084), 10, 7, Y(0.2 * i))
            p.ball("Plum", (0, -0.348, 2.551), 0.064, 10, 6)
        else:
            p.tube(
                "Scarf",
                [
                    (0, -0.267, 2.647, 0.044),
                    (0, -0.294, 2.58, 0.076),
                    (0, -0.319, 2.463, 0.04),
                    (0, -0.34, 2.264, 0.073),
                ],
                n=9,
            )


def arm(p, mat, a, b, d, button=True, period=False, wide=1):
    b, d = V(b), V(d)
    e = (d - b).normalized()
    v = (b - V(a)).normalized()
    half = b - v * 0.136
    p.ball(mat, b, 0.17 * wide, 12, 8)
    p.tube(
        mat,
        [
            (*a, 0.134 * wide),
            (*mix(V(a), b, 0.245), 0.189 * wide),
            (*half, 0.171 * wide),
            (*b, 0.17 * wide),
            (*(b + e * 0.139), 0.165 * wide),
            (*(d - e * 0.1), 0.159 * wide),
            (*d, 0.132 * wide),
        ],
        n=12,
        steps=2,
    )
    cuff(p, mat, d, e, button, period, wide)


def cuff(p, mat, d, e, button=True, period=False, wide=1):
    e = V(e)
    d = V(d)
    p.rod(mat, d - e * 0.113, d + e * 0.014, 0.169 * wide, 13, 0.022)
    p.rod("Silk", d, d + e * (0.09 if period else 0.057), 0.131 * wide, 12, 0.018)
    if button:
        u = 1 if d.x > 0 else -1
        p.ball("Gold", d - e * 0.051 + V((u * 0.16 * wide, 0, 0)), 0.048, 10, 6)


def hand(p, at, rot=I, skin="Peach", side=1, grip=False):
    # Fingers point along -Y. Thumb faces inward. One articulated silhouette per palm.
    with p.local(T(at) @ rot @ S((side, 1, 1))):
        p.ball(skin, (0, -0.011, 0), (0.123, 0.126, 0.095), 12, 8)
        for j in range(4):
            x = (j - 1.5) * 0.052
            length = (0.139, 0.171, 0.155, 0.126)[j]
            p.tube(
                skin,
                [
                    (x, -0.059, 0.002, 0.044),
                    (x, -0.117, 0.004, 0.04),
                    (x, -length, -0.054 if grip else -0.015, 0.034),
                    (x, -length + 0.012, -0.108 if grip else -0.034, 0.023),
                ],
                n=7,
                steps=2,
            )
        p.ball(skin, (-0.099, -0.101, 0.04), (0.058, 0.1, 0.052), 10, 6, Z(-0.362))


def ledger(book):
    # Open along Y, front edge lifted so the writing is visible to the reader.
    with Part("Field journal   /   observations", book) as p:
        p.rod("Walnut", (0, -0.342, 0), (0, 0.342, 0), 0.062, 12, 0.015)
        for i in (-1, 1):
            with p.local(S((i, 1, 1)) @ Y(-0.279)):
                p.box("Walnut", (0.271, 0, -0.047), (0.562, 0.699, 0.056), 0.02)
                p.box("Cream", (0.279, 0, 0), (0.508, 0.661, 0.093), 0.032)
                p.box("Silk", (0.279, 0, 0.043), (0.51, 0.658, 0.021), 0.009)
                for j in range(4):
                    p.rod(
                        "Biscuit", (0.104, -0.221 + j * 0.125, 0.054), (0.46, -0.221 + j * 0.125, 0.054), 0.0036, 5
                    )
                if i < 0:
                    for j in range(3):
                        x = 0.18 + j * 0.087
                        p.rod("Ink", (x, -0.185, 0.062), (x - 0.031, -0.039, 0.062), 0.011, 7)
                    # Ink study of the three birds, cut in relief on the page.
                    p.ball("Blue", (0.286, 0.158, 0.056), (0.116, 0.046, 0.007), 13, 7)
                    p.tube(
                        "Blue",
                        [
                            (0.202, 0.159, 0.059),
                            (0.184, 0.201, 0.059),
                            (0.207, 0.253, 0.059),
                            (0.177, 0.279, 0.059),
                            (0.121, 0.256, 0.059),
                        ],
                        0.011,
                        7,
                        steps=2,
                    )
                else:
                    for j in (-1, 1):
                        p.tube(
                            "Gilt",
                            [
                                (0.263, -0.06, -0.079),
                                (0.262 + j * 0.07, 0.071, -0.079),
                                (0.258 + j * 0.104, 0.106, -0.079),
                            ],
                            0.012,
                            6,
                        )
                    p.ball("Gilt", (0.262, 0.114, -0.079), (0.026, 0.044, 0.014), 8, 5)
                    for j in range(4):
                        p.ball(
                            "Gilt",
                            (0.26 + 0.085 * cos(j * pi / 2), 0.074 * sin(j * pi / 2), -0.081),
                            (0.04, 0.022, 0.011),
                            9,
                            6,
                            Z(j * pi / 2),
                        )
            p.torus("Gilt", (0, i * 0.262, 0), 0.061, 0.009, 12, 5, X(pi / 2))
        p.tube(
            "Scarf",
            [
                (0.106, 0, 0.049, 0.036, 0.005),
                (0.112, -0.32, 0.091, 0.032, 0.005),
                (0.115, -0.362, 0.063, 0.033, 0.004),
                (0.119, -0.395, -0.115, 0.034, 0.007),
            ],
            n=7,
            side=(1, 0, 0),
            steps=2,
        )


def scholar(at):
    layer("14   •   The naturalist")
    body = pivot("The naturalist", c.root, at, Z(rad(-30)), 0.963)
    suit(body, "Navy", "Blue", skin="Golden", period=True, shoe="Sole", vest="Biscuit")
    face = features(body, "Golden", "Wig", "wig", "astonished")
    looks = [
        (0, (-6, -7, -6)),
        (2, (8, -5, -22)),
        (4, (25, 0, -3)),
        (5.4, (36, 0, 12)),
        (8, (35, 0, 9)),
        (8.93, (-3, -5, -12)),
        (10.21, (11, -4, -27)),
        (13.43, (14, 0, -23)),
        (16.84, (32, 0, 12)),
        (18.43, (37, 0, 8)),
        (19.36, (-1, 3, -14)),
        (21.61, (8, 2, -26)),
        (24, (-6, -7, -6)),
    ]
    animate(face, lambda t: np.radians(keys(t, looks)))
    # Book hand and first sleeve stay fixed. The other forearm articulates at the elbow.
    with Part("Sleeves and supporting hand", body) as p:
        arm(p, "Navy", (0.389, 0, 2.409), (0.659, -0.13, 1.88), (0.578, -0.641, 1.816), period=True)
        hand(p, (0.488, -0.805, 1.827), Z(-0.27) @ Y(-0.68), "Golden", 1, True)
        p.ball("Golden", (0.528, -0.834, 1.924), (0.064, 0.072, 0.109), 12, 7, Y(0.48))
        p.tube(
            "Navy",
            [
                (-0.37, 0, 2.39, 0.127),
                (-0.503, 0.019, 2.365, 0.19),
                (-0.634, -0.018, 2.187, 0.18),
                (-0.701, -0.067, 1.952, 0.158),
                (-0.691, -0.131, 1.842, 0.155),
                (-0.696, -0.151, 1.733, 0.057),
            ],
            n=13,
            steps=3,
        )
    ledger(pivot("Open ledger", body, (0.118, -0.824, 1.901), X(-0.701) @ Z(0.092), 1.04))
    elbow = V((-0.691, -0.131, 1.842))
    writer = pivot("Mid-stroke", body, elbow)
    with Part("Cuff, fingers and quill", writer, T(-elbow)) as p:
        d = V((-0.477, -0.586, 2.066))
        e = (d - elbow).normalized()
        p.tube(
            "Navy",
            [(*(elbow - 0.079 * e), 0.12), (*elbow, 0.169), (*mix(elbow, d, 0.3), 0.18), (*d, 0.157)],
            n=14,
            steps=2,
        )
        cuff(p, "Navy", d, e, period=True)
        hand(p, (-0.361, -0.717, 2.20), Z(0.532) @ X(-0.322) @ Y(-0.32), "Golden", -1, True)
        with p.local(T((-0.129, -0.833, 2.025)) @ Y(rad(-47)) @ X(0.022) @ Z(0.981)):
            p.rod("Gold", (0, 0, 0.004), (0, 0, 0.727), 0.021, 8, 0.003, 0.015)
            p.rod("Ink", (0, 0, -0.056), (0, 0, 0.026), 0.005, 8, 0, 0.023)
            p.tube("Silk", [(0, 0, 0.5, 0.005), (0.019, 0, 0.889, 0.017), (0.094, 0, 1.33, 0.003)], n=7, steps=4)
            for j in range(2):
                with p.local(S((1 if j else -1, 1, 1))):
                    outline = [
                        (0, 0.58),
                        (0.107, 0.754),
                        (0.047, 0.727),
                        (0.131, 0.824),
                        (0.158, 0.934),
                        (0.067, 0.888),
                        (0.148, 0.989),
                        (0.145, 1.063),
                        (0.081, 1.029),
                        (0.135, 1.121),
                        (0.125, 1.234),
                        (0.093, 1.323),
                        (0.048, 1.006),
                        (0.013, 0.758),
                    ]
                    if not j:
                        outline = [(x - 0.19 * (z - 0.54), z) for x, z in outline]
                    p.relief("Pearl", outline, 0.028, 0.008)

    def pen(t):
        m = keys(
            t,
            [
                (0, 1),
                (3.7, 0.93),
                (5, 0),
                (8.0, 0),
                (8.83, 1),
                (14.88, 0.93),
                (16.33, 0),
                (18.44, 0),
                (19.54, 1),
                (24, 1),
            ],
        )
        return (
            rad(-12 * m + 1.52 * (1 - m) * cos(2 * pi * t * 2)),
            rad(-6 * m),
            rad(-26 * m + 1.93 * sin(2 * pi * t) * (1 - m)),
        )

    animate(writer, pen, step=2)
    return body
