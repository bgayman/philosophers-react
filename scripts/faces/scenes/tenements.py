"""Emma Goldman. Laundry over a Lower East Side courtyard at sunset."""

from math import cos, pi, sin, tau
from random import choice, uniform

from landscape import cloud, planter, rose, sprig
from studio import (
    arc,
    ball,
    box,
    horizon,
    layer,
    light,
    profile,
    ring,
    rod,
    sky,
    surface,
    tube,
)

IRON = "4b3834"
SILL = "e7b281"
BRICKS = ("b66243", "c5754e", "c77149", "b96844", "d27a52")
VINE = ("687639", "718036", "909331")
HAZE = (5, 0.028, "f6b080")


def tenement(x, y, angle, roof, width, floors, windows, stairs=False):
    def point(u, v, z):
        return (x + cos(angle) * u - sin(angle) * v, y + cos(angle) * v + sin(angle) * u, z)

    def block(color, u, v, z, w, d, h, bevel=0):
        box(color, *point(u, v, z), w, d, h, bevel).rotation_euler.z = angle

    def rail(a, b, r=0.021):
        rod(IRON, point(*a), point(*b), r, n=8)

    step = 1.794
    block("c5774b", 0, 1.074, roof - step * floors / 2, width, 2.146, step * floors)
    block("8b523c", 0, 0, roof, width + 0.095, 0.321, 0.105, 0.015)
    block("b07860", 0, 0.023, roof + 0.087, width + 0.098, 0.384, 0.086, 0.016)
    for i in range(round(width / 0.605)):
        block("a9674a", i * 0.605 - width * 0.5 + 0.3, -0.108, roof - 0.129, 0.127, 0.192, 0.164, 0.011)
    for j in range(floors * 13):
        height = roof - (j + 0.733) * 0.138
        for i in range(round(width / 0.286)):
            a = (i + 0.5 + (j % 2) * 0.5) * 0.286 - width / 2
            if any(abs(a - w) < 0.259 for w in windows) and 3 <= j % 13 <= 10:
                continue
            block(choice(BRICKS), a, -0.001, height, 0.281, 0.021, 0.131)
    for j in range(floors):
        z = roof - 1.423 - j * step
        for a in windows:
            block("714337", a, -0.029, z + 0.449, 0.556, 0.164, 0.957, 0.014)
            pane = choice(("*ffad52/1", "*ffbe63/1", "*f7b264/1", "*d78347/1", "*ffbd6b/1"))
            block(pane, a, -0.107, z + 0.461, 0.429, 0.041, 0.823)
            block("704439", a, -0.13, z + 0.435, 0.039, 0.053, 0.907)
            block("673c31", a, -0.142, z + 0.414, 0.471, 0.058, 0.052, 0.006)
            block(SILL, a, -0.113, z - 0.023, 0.724, 0.239, 0.113, 0.016)
            arc(
                "dca474", *point(a, -0.109, z + 0.332), 0.596, 0.732, 0.17, 1.053, 2.087, 11, 0.007
            ).rotation_euler.z = angle
            if uniform(0, 1) > 0.643:
                block("ffe2b3", a, -0.142, z + 0.731, 0.434, 0.014, 0.197)
            if j == 1 and a == windows[-1]:
                block("87462a", a, -0.186, z + 0.11, 0.46, 0.206, 0.163, 0.013)
                for i in range(5):
                    u, v, h = point(a + (i - 2) * 0.084, -0.274, z + 0.226)
                    sprig(u, v, h, 0.144, VINE, 6)
        if not stairs:
            continue
        landing = z - 0.211
        span = 2.216
        block(IRON, 0, -0.417, landing, span, 0.829, 0.073, 0.009)
        for side in [-1, 1]:
            for k in range(6):
                v = -0.158 * k
                rail((side * span / 2, v, landing), (side * span / 2, v, landing + 0.517), 0.012)
            rail((side * span / 2, 0, landing + 0.517), (side * span / 2, -0.838, landing + 0.517), 0.025)
            rail((side * span * 0.439, 0, landing - 0.476), (side * span * 0.439, -0.739, landing), 0.031)
        for k in range(16):
            a = -span / 2 + k * span / 15
            rail((a, -0.819, landing), (a, -0.819, landing + 0.536), 0.013)
        rail((-span / 2, -0.819, landing + 0.535), (span / 2, -0.819, landing + 0.535), 0.025)
        if j == floors - 1:
            continue
        d = (-1) ** j
        for end in (0, 1):
            u = 0.876 * d * (1 - 2 * end)
            h = landing - step * end
            block(IRON, u, -1.076, h, 0.29, 0.494, 0.042, 0.004)
            rail((u, -1.291, h + 0.49), (u, -0.816, h + 0.532), 0.023)
        for v in [-0.861, -1.282]:
            rail((0.876 * d, v, landing), (-0.876 * d, v, landing - step), 0.042)
            rail((0.876 * d, v, landing + 0.489), (-0.876 * d, v, landing - step + 0.489), 0.021)
        for k in range(13):
            a = 0.876 * d * (1 - k / 6)
            h = landing - step * k / 12
            block(IRON, a, -1.073, h, 0.162, 0.464, 0.037, 0.006)
            rail((a, -1.289, h), (a, -1.289, h + 0.486), 0.013)
            ball("87644b", *point(a, -1.329, h), 0.021)


def washing(x, y, z, s):
    def cord(a):
        return z + s * 0.092 * ((a - x) / s) ** 2

    tube("8b5c41", [(x + i * 0.25 * s, y, cord(x + i * 0.25 * s)) for i in range(-11, 12)], 0.009 * s)

    def sheet(a, w, h, color, shirt=False):
        def cloth(u, v):
            dx = (u - 0.5) * w
            dy = 0.048 * s * sin(18 * u + v * 0.92) + s * 0.026 * cos(28 * u - 1.68 * v)
            dz = cord(a + dx) - h * v - sin(pi * u) * (0.072 * s + 0.084 * v * s) - dy * 0.47 * v
            return a + dx * (1 + 0.106 * v) - 0.105 * v * s, y + dy + 0.124 * v * v * s, dz

        surface(color, 32, 15, cloth, "Linen", flip=True)
        tube("f4d7b1", [cloth(i / 31, 1) for i in range(32)], 0.007 * s, n=5)
        if shirt:
            for i in range(8):
                u = (i + 0.5) / 8

                def stripe(t, v, u=u):
                    xx, yy, zz = cloth(u + t * 0.035, v)
                    return xx, yy - 0.004 * s, zz

                surface("b58366", 1, 15, stripe, "Stripe", flip=True)
            for k in [-1, 1]:
                tube(
                    "bd9b7e",
                    [
                        (a + k * 0.162 * s, y, cord(a) - 0.08 * s, 0.103 * s),
                        (a + k * 0.216 * s, y, cord(a) - 0.219 * s, 0.11 * s),
                        (a + k * 0.277 * s, y - 0.051 * s, cord(a) - 0.44 * s, 0.096 * s),
                    ],
                    n=14,
                    steps=5,
                )
                rod(
                    "f2d1a9",
                    (a, y - 0.071 * s, cord(a) - 0.173 * s),
                    (a + k * 0.147 * s, y - 0.071 * s, cord(a) - 0.056 * s),
                    0.023 * s,
                    n=9,
                )
        for k in [-1, 1]:
            dx = a + k * w * 0.446
            box(
                "b5713e", dx, y - 0.037 * s, cord(dx), 0.033 * s, 0.067 * s, 0.149 * s, 0.006
            ).rotation_euler.y = 0.149 * k

    sheet(x - 0.817 * s, 0.449 * s, 0.598 * s, "c7bcb1", True)
    sheet(x + 0.054 * s, 0.851 * s, 0.788 * s, "fff1d9")
    sheet(x + 0.824 * s, 0.57 * s, 0.471 * s, "fee6bd")


def tank(x, y, z):
    for k in (-1, 1):
        for j in (-1, 1):
            rod(IRON, (x + k * 0.389, y + j * 0.323, z), (x + k * 0.283, y + j * 0.283, z + 0.829), 0.048)
            rod(IRON, (x - k * 0.39, y + j * 0.321, z), (x + k * 0.293, y + j * 0.321, z + 0.792), 0.027)
    rod(IRON, (x, y, z + 0.762), (x, y, z + 0.871), 0.609, n=24)
    rod("96512f", (x, y, z + 0.825), (x, y, z + 1.716), 0.527, n=32)
    for i in range(29):
        a = tau * i / 29
        box(
            choice(("a45e38", "be7843", "ae6539")),
            x + 0.521 * cos(a),
            y + 0.521 * sin(a),
            z + 1.276,
            0.026,
            0.109,
            0.873,
            0.006,
        ).rotation_euler.z = a
    for j in range(4):
        ring(IRON, x, y, z + 0.883 + 0.266 * j, 0.537, 0.022, 40, 6, (pi / 2, 0, 0))
    rod("63443c", (x, y, z + 1.73), (x, y, z + 2.038), 0.598, 0.029, 28)
    ball("b07a4a", x, y, z + 2.051, 0.059)


def balcony():
    # The camera sits just behind a bowed cast-iron railing.
    def curve(t):
        return (-0.849 + 2.343 * t, 1.815 + 1.422 * t + 0.195 * sin(t * pi), -0.972 + 0.041 * t)

    tube(IRON, [curve(i / 24) for i in range(25)], 0.035, 12)
    for i in range(15):
        x, y, z = curve(i / 14)
        profile(
            IRON,
            (x, y, z - 0.795),
            [
                (0, 0.041),
                (0.34, 0.025),
                (0.411, 0.031),
                (0.431, 0.042),
                (0.456, 0.045),
                (0.491, 0.029),
                (0.687, 0.024),
                (0.709, 0.046),
                (0.755, 0.041),
                (0.792, 0.033),
            ],
            n=11,
        )
    a, b, z = 0.977, 2.347, -1.148
    box("ae6942", a, b, z, 0.521, 0.489, 0.069, 0.021)
    for i in [-1, 1]:
        for j in [-1, 1]:
            rod(
                "80432e",
                (a + i * 0.209, b + j * 0.21, z - 0.674),
                (a + i * 0.17, b + j * 0.181, z - 0.032),
                0.032,
                0.038,
            )
    c = planter(a, b, z + 0.039, 0.191, 0.231, "b7562f")
    for i in range(7):
        x = a + 0.119 * cos(i * 2.4)
        y = b + 0.079 * sin(i * 2.4)
        sprig(x, y, c + 0.036, 0.127, VINE, 6)
        h = uniform(0.162, 0.347)
        tube("52652a", [(a, b, c), (0.5 * (x + a), 0.5 * (y + b), c + 0.158), (x, y, c + h)], 0.008, steps=4)
        rose(x, y, c + h, 0.065, ("c2271f", "d93121", "d84129"))
    # Very near window reveal and cream lace.
    box("a14b30", 1.59, 2.709, 0.327, 0.554, 0.684, 3.946)
    for i in range(26):
        for k in range(3):
            box(choice(BRICKS), 1.25, 2.498 + k * 0.212, -1.479 + 0.119 * i, 0.061, 0.208, 0.116, 0.009)
    # The sash comes into view on the right when the phone rotates.
    x = 1.337
    box("79452e", x, 2.359, 0.274, 0.499, 0.193, 1.313, 0.018)
    box("*ffbc6e/1", x, 2.219, 0.237, 0.341, 0.104, 1.123)
    for side in (-1, 1):
        box("844b31", x + side * 0.193, 2.201, 0.237, 0.057, 0.164, 1.194, 0.009)
        box("985e3a", x, 2.192, 0.237 + side * 0.586, 0.45, 0.166, 0.058, 0.009)
    box("693a2c", x, 2.157, 0.237, 0.021, 0.033, 1.153, 0.004)
    for z in (-0.058, 0.237, 0.532):
        box("623321", x, 2.149, z, 0.355, 0.046, 0.041 if z == 0.237 else 0.021, 0.004)
    box(SILL, x, 2.17, -0.387, 0.558, 0.326, 0.074, 0.014)
    box(SILL, 1.277, 2.762, -0.437, 0.387, 0.516, 0.118, 0.017)
    for i in range(6):
        a = 1.108 + i * 0.031
        box("ffe6c5", a, 2.651, -0.074, 0.028, 0.025, 0.385, 0.006)
        ball("ffe7c8", a, 2.648, -0.269, 0.018)


def build():
    sky("ffe7dc", 0.477)
    light("ffc691", 4.296, (4.6, 5.491, 6.422), 0.13, (-1.713, 4.916, -0.527), True)
    light("ffd9ac", 91, (0.127, 3.876, 1.918), 3.866, (0.743, 2.592, -0.738))
    light("ffe0b5", 218, (0.677, 5.969, 2.383), 4.169, (-1.519, 6.783, 0.247))
    light("ffb559", 18, (1.095, 2.364, 0.11), 0.406)
    horizon(24, [(-0.227, "fca969"), (0.177, "ffc08c"), (0.417, "ffd6b5"), (0.601, "c0bad3")])
    with layer("Rooftops"):
        cloud(0.437, 17, 4.288, 2.717, "*ffddbb/1")
        cloud(-1.648, 17, 5.061, 3.046, "*ffe3c3/1")
        for a in [-1.756, 0.884, 1.977, 4.174]:
            z = uniform(1.833, 2.457)
            box("b66741", a, 10.926, z - 0.533, 0.688, 0.771, 1.071, 0.017)
            box("d08c5f", a, 10.926, z, 0.757, 0.842, 0.106, 0.011)
            for i in range(3):
                rod("ad5b37", (a + (i - 1) * 0.186, 10.733, z), (a + (i - 1) * 0.186, 10.733, z + 0.257), 0.073)
        tank(2.897, 9.817, 1.917)
        light("ffce8e", 16, (2.809, 8.793, 3.013), 1.028, (2.84, 9.816, 3.375))
    with layer("Courtyard masonry and escapes"):
        tenement(-0.105, 10.463, -0.025, 1.388, 6.361, 5, [-2.455, -1.182, 0.854, 2.428])
        tenement(2.569, 8.333, -1.193, 1.869, 4.916, 4, [-1.533, 0.047, 1.612], True)
        tenement(-2.313, 4.782, 1.271, 2.481, 5.235, 4, [-1.661, 0, 1.679], True)
    with layer("Clotheslines"):
        washing(0.119, 4.99, 2.569, 0.96)
        washing(2.419, 7.05, -1.072, 0.427)
    with layer("Geraniums and balcony"):
        balcony()
