"""Props shared by several sets."""

from random import choice, uniform

from studio import ball, box, profile, rod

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


def pine(x, y, z, h, color, snow=False):
    rod("503d41", (x, y, z), (x, y, z + 0.7 * h), h * 0.028, h * 0.014, 7)
    for i in range(4):
        top = h * (0.64 + 0.12 * i)
        r = h * (0.205 - 0.034 * i)
        rod(color, (x, y, z + top - h * 0.37), (x, y, z + top), r, 0.002, 8, False)
        if snow:
            rod("e5edff", (x, y, z + top - h * 0.29), (x, y, z + top + 0.02 * h), r * 0.9, 0.003, 8, False)


def cloud(x, y, z, w):
    for i in range(7):
        a = x + (i / 6 - 0.5) * w
        r = w * uniform(0.14, 0.22) * (1.38 - abs(i - 3) * 0.225)
        ball("*fff4df/1", a, y, z + r * 0.37, r, r, r * uniform(0.46, 0.84), 2)


def hills(y, z, amplitude, color, count=14, center=0):
    for i in range(count):
        a = y * (2.4 * i / (count - 1) - 1.2) + center
        ball(
            color,
            a,
            y,
            z - amplitude,
            uniform(0.13, 0.27) * y,
            y * 0.09,
            amplitude * uniform(0.89, 1.43),
            2,
            False,
        )


def water(z, color, glints):
    box(color, 0, 14, z - 0.12, 46, 27, 0.24)
    for i in range(82):
        x, y = uniform(-9, 9), uniform(2.8, 18.5)
        box(choice(glints), x, y, z + 0.01, uniform(0.113, 1.2), 0.062, 0.007)
