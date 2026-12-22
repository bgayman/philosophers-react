"""Props shared by several sets."""

from math import pi, sin
from random import choice, uniform

from studio import ball, box, profile, ring, rod, surface, tube

BRASS = "e2a459"
LEATHER = ["693043", "964433", "3f4b64", "244443", "75392d", "5a313b", "424263", "b87139"]


def book(x, y, z, w, d, h, color, angle=0):
    for dz in (0, h):
        box(color, x, y, z + dz, w, d, h * 0.16, 0.008).rotation_euler.z = angle
    box("ecd4a5", x, y, z + h / 2, w * 0.965, d * 0.94, h * 0.86, 0.005).rotation_euler.z = angle


def shelves(x, y, z, w, h, rows):
    step = h / rows
    box("301929", x, y + 0.12, z + h / 2, w, 0.16, h)
    for i in range(rows + 1):
        floor = z + i * step
        box("764029", x, y - 0.13, floor, w + 0.05, 0.56, 0.07, 0.013)
        if i == rows:
            break
        pos = x - w / 2 + 0.065
        while pos < x + w / 2 - 0.12:
            a, b = uniform(0.075, 0.164), (step - 0.08) * uniform(0.65, 1)
            center = pos + a / 2
            depth = uniform(0.22, 0.34)
            box(choice(LEATHER), center, y - depth / 2, floor + 0.035 + b / 2, a, depth, b, 0.012)
            if uniform(0, 1) < 0.7:
                for t in (0.16, 0.84):
                    box(BRASS, center, y - depth, floor + 0.035 + t * b, a * 0.8, 0.009, 0.015)
            pos += a + 0.007
    for side in (-1, 1):
        box("70342a", x + side * w / 2, y - 0.13, z + h / 2, 0.1, 0.58, h + 0.11, 0.01)


def candle(x, y, z, h):
    profile(
        BRASS,
        (x, y, z),
        [
            (0, 0.125),
            (0.024, 0.13),
            (0.05, 0.068),
            (0.13, 0.033),
            (0.19, 0.04),
            (0.205, 0.082),
            (0.218, 0.08),
        ],
        n=16,
    )
    rod("ffdeb1", (x, y, z + 0.21), (x, y, z + h), 0.05, n=16)
    rod("553534", (x, y, z + h), (x, y, z + h + 0.045), 0.006, n=5)
    flame(x, y, z + h + 0.022, 0.112, 0.022, 0.017)


def flame(x, y, z, h, r, lean):
    for c, size, dy in [("*ff7505/1.6", 1, 0), ("*ffcb47/1.35", 0.72, -0.49), ("*ffed93/1.2", 0.49, -0.84)]:
        t = h * size
        profile(
            c,
            (x, y + r * dy, z),
            [
                (0, 0.4 * r * size),
                (0.16 * t, r * size),
                (0.4 * t, 0.84 * r * size, -0.22 * lean, 0),
                (0.72 * t, 0.42 * r * size, 0.55 * lean, 0),
                (t, 0.004, lean, 0),
            ],
            n=8,
        )


def inkwell(x, y, z, scale=1, lean=0.5):
    s = scale
    vessel = profile(
        "273040",
        (x, y, z),
        [
            (0, 0.076),
            (0.014, 0.09),
            (0.066, 0.096),
            (0.118, 0.084),
            (0.144, 0.052),
            (0.169, 0.055),
            (0.178, 0.069),
            (0.19, 0.068),
            (0.192, 0.043),
            (0.125, 0.039),
        ],
        n=22,
    )
    vessel.scale = (s, s, s)
    rod(BRASS, (x, y, z + 0.172 * s), (x, y, z + 0.184 * s), 0.067 * s, n=20)
    rod("201728", (x, y, z + 0.169 * s), (x, y, z + 0.185 * s), 0.042 * s, n=20)

    # A single curved vane with incised barbs around the shaft.
    def plume(u, t):
        w = 0.064 * (0.99 * sin(pi * t) + 0.002) ** 0.62
        return (
            x + s * (lean * (0.114 * t + 0.442 * t * t) + w * (2 * u - 1)),
            y + s * (0.027 * t * t + w * 0.47 * abs(u - 0.5)),
            z + s * (0.197 + 0.38 * t - lean * w * (2 * u - 1)),
        )

    surface("ffe1b7", 4, 16, plume, "Quill")
    tube(
        "da945a",
        [
            (x, y, z + 0.175 * s, 0.006 * s),
            *[
                (a, b - 0.003 * s, c, (1 - 0.9 * i / 12) * 0.006 * s)
                for i, (a, b, c) in enumerate(plume(0.5, i / 12) for i in range(13))
            ],
        ],
        n=6,
    )
    for i in range(2, 12, 2):
        for side in (0, 1):
            a, b, c = plume(0.49, i / 13 - 0.052)
            d, e, f = plume(side, i / 13 + 0.04)
            rod("e6b584", (a, b - 0.003, c), (d, e - 0.005, f), 0.002 * s, 0.0008 * s, 5)


def folio(x, y, z, w, d, binding="612b1f"):
    """Open book. The parchment curves up to the sewing at the spine."""
    for side in [-1, 1]:
        cover = box(binding, x + w * 0.247 * side, y, z + 0.023 * w, w * 0.498, d * 1.036, 0.046 * w, 0.013)
        cover.rotation_euler.y = -side * 0.04

        def page(t, v, side=side):
            u = t if side > 0 else 1 - t
            return (
                x + side * w * 0.5 * u,
                y + (v - 0.5) * d,
                z + w * (0.089 + 0.014 * u + 0.058 * sin(pi * (u**0.58) * 0.96)),
            )

        surface("ffe2aa", 22, 8, page, "Parchment")
        for i in range(5):
            for sy in [-1, 1]:
                pts = []
                for j in range(16):
                    t = j / 15
                    a, b, c = page(t, 1 if sy > 0 else 0)
                    pts.append(
                        (a + (2 * t - 1) * 0.004 * i, b - sy * 0.003 * (i % 2), c - i * w * 0.014 - 0.004)
                    )
                tube("fcd89a" if i % 2 == 0 else "d2a06d", pts, w * 0.009, 6)
        a, b, c = page(1 if side > 0 else 0, 0.5)
        box("e1b276", a, y, c - 0.039 * w, 0.018 * w, d, 0.073 * w, 0.005)
        for i in range(13):
            pts = []
            for j in range(11):
                u = 0.157 + j * (0.055 if i % 6 == 0 else 0.07)
                a, b, c = page(u if side > 0 else 1 - u, 0.131 + i * 0.06)
                pts.append((a, b, c + 0.0008))
            tube("c28757", pts, w * 0.0014, 4)


def turned_leg(x, y, z, h, r, color="864629"):
    ob = profile(
        color,
        (x, y, z),
        [
            (a * h, b * r)
            for a, b in [
                (0, 0.75),
                (0.039, 0.89),
                (0.075, 0.89),
                (0.132, 0.583),
                (0.24, 0.62),
                (0.36, 0.96),
                (0.44, 1),
                (0.5, 0.94),
                (0.63, 0.521),
                (0.702, 0.61),
                (0.728, 0.84),
                (0.79, 0.86),
                (0.817, 0.6),
                (0.89, 0.58),
                (0.953, 1),
                (1, 1),
            ]
        ],
        16,
    )
    return ob


def coffee(x, y, z, s):
    """Demitasse, handle, dark roast and a turned saucer."""
    for shape in [
        [(0, 0.127), (0.013, 0.156), (0.027, 0.169), (0.044, 0.166), (0.043, 0.144), (0.021, 0.098)],
        [
            (0.016, 0.059),
            (0.033, 0.068),
            (0.063, 0.084),
            (0.119, 0.096),
            (0.16, 0.099),
            (0.168, 0.097),
            (0.167, 0.087),
            (0.137, 0.082),
            (0.058, 0.052),
        ],
    ]:
        profile("ffe1b7", (x, y, z), [(a * s, r * s) for a, r in shape], 32)
    rod("4c271b", (x, y, z + 0.131 * s), (x, y, z + 0.147 * s), 0.086 * s, n=28)
    ring("f8d9b2", x + 0.105 * s, y, z + 0.11 * s, 0.044 * s, 0.011 * s, 24)
    ring("ad7841", x, y, z + 0.147 * s, 0.081 * s, 0.003 * s, 30, 5, (pi / 2, 0, 0))
    rod(
        BRASS,
        (x - 0.009 * s, y - 0.112 * s, z + 0.032 * s),
        (x + 0.174 * s, y - 0.073 * s, z + 0.061 * s),
        0.005 * s,
    )
    ball(BRASS, x - 0.01 * s, y - 0.116 * s, z + 0.038 * s, 0.034 * s, 0.017 * s, 0.006 * s)
