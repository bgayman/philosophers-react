"""Circular galleries around a central observation tower."""

from math import cos, pi, sin, tau
from random import choice

from studio import box, horizon, light, mesh, profile, ring, rod, sky

IRON = "344655"
CREAM = "d2bfa6"
COPPER = "448580"


def build():
    sky("b2cbf2", 0.76)
    horizon(30, [(-0.3, "ffd196"), (0.26, "ffefc3"), (0.55, "8bc4e1")])
    light("ffce8f", 3.24, (-3, -2, 7), 0.11, (1, 4, 0), True)
    light("ffcd78", 180, (1.89, 5.57, 1.22), 0.51)

    # Each bay is a tangent to the arc. The rails and roof beams follow it.
    def point(a, r, z):
        return sin(a) * r, cos(a) * r - 2, z

    angle = tau / 32
    for i in range(-6, 7):
        a = angle * i

        def wall(c, r, z, w, d, h, a=a):
            box(c, *point(a, r, z), w, d, h).rotation_euler.z = -a

        wall(choice(("92776b", "937e74", "ab8a79")), 11.42, 0.08, 2.285, 0.34, 7.41)
        wall("473442", 11.13, 3.6, 2.24, 0.656, 0.236)
        wall(CREAM, 11.19, 3.79, 2.27, 0.94, 0.135)
        rod(CREAM, point(a + angle / 2, 11, -3.47), point(a + angle / 2, 11, 3.6), 0.11, n=8)
        rod(IRON, point(a + angle / 2, 10.63, 3.88), point(a + angle / 2, 2.06, 5.31), 0.065, n=6)
        for j in range(3):
            z = 1.02 - j * 2.2
            wall("d5b795", 11.25, z + 1.009, 1.67, 0.3, 2.091)
            wall("232f42", 11.081, z + 0.938, 1.51, 0.096, 1.894)
            if (i + j) % 5:
                wall(choice(("*fabb62/1", "*ffdb92/1", "*7194b1/1")), 11.017, z + 1.48, 1.28, 0.04, 0.729)
            for k in range(-4, 5):
                b = a + k * 0.0141
                rod(IRON, point(b, 10.921, z), point(b, 10.921, z + 1.88), 0.032, n=5)
            for level in (0.636, 1.136, 1.88):
                wall(IRON, 10.917, z + level, 1.591, 0.084, 0.069)
            wall("846254", 10.464, z - 0.079, 2.23, 1.522, 0.177)
            wall("d4b58d", 9.697, z - 0.104, 1.961, 0.153, 0.113)
            for k in range(-4, 5):
                b = a + k * angle / 9
                rod(IRON, point(b, 9.731, z), point(b, 9.731, z + 0.75), 0.022, n=5)
            for level in (0.15, 0.763):
                wall(IRON, 9.718, z + level, 1.93, 0.062, 0.076)
        rod(IRON, point(a, 9.73, -3.45), point(a, 9.73, 3.81), 0.046, n=7)
    box("bb9e86", 0, 4, -3.49, 33, 16, 0.26)
    # Copper cupola, dark louvres, gilded sills and an exterior catwalk.
    x, y = 1.825, 5.636
    profile(
        "735347",
        (x, y, 0),
        [(-3.52, 0.585), (-0.92, 0.64), (-0.671, 0.85), (-0.48, 0.922), (-0.373, 0.8)],
        n=24,
    )
    rod("203243", (x, y, -0.394), (x, y, 1.44), 0.739, n=24)
    for i in range(20):
        a, b = tau * i / 20, tau * (i + 1) / 20
        u, v = x + 0.77 * sin(a), y + 0.77 * cos(a)
        rod(CREAM, (u, v, -0.38), (u, v, 1.535), 0.031, n=6)
        if i % 2 == 0:
            mesh(
                "*ffaa4f/1.1",
                [
                    (x + 0.75 * sin(t), y + 0.75 * cos(t), z)
                    for t, z in [(a, 0.41), (a, 1.335), (b, 1.335), (b, 0.41)]
                ],
                [(0, 1, 2, 3)],
                "Observation window",
            )
        rod(
            IRON,
            (x + 0.985 * sin(a), y + 0.985 * cos(a), -0.422),
            (x + 0.985 * sin(a), y + 0.985 * cos(a), -0.044),
            0.016,
            n=5,
        )
    for z, r, t, c in [
        (-0.412, 1.039, 0.082, "81533a"),
        (0.345, 0.829, 0.098, "b2804b"),
        (1.419, 0.83, 0.119, "d99b5d"),
        (1.545, 0.972, 0.105, COPPER),
    ]:
        rod(c, (x, y, z - t / 2), (x, y, z + t / 2), r, n=32)
    ring(IRON, x, y, -0.02, 0.983, 0.027, 32, 5, (pi / 2, 0, 0))
    for i in range(9):
        ring(IRON, x, y, -0.285 + 0.206 * i, 0.756, 0.026, 28, 4, (pi / 2, 0, 0))
    profile(
        COPPER,
        (x, y, 0),
        [(1.58, 0.97), (1.72, 0.709), (1.96, 0.53), (2.12, 0.12), (2.192, 0.016)],
        n=16,
        smooth=False,
    )
    for i in range(12):
        a = tau * i / 12
        rod(
            "d1a15c",
            (x + 0.89 * cos(a), y + 0.89 * sin(a), 1.656),
            (x + 0.52 * cos(a), y + 0.52 * sin(a), 1.968),
            0.016,
            n=5,
        )
    rod("ac6f44", (x, y, 2.061), (x, y, 2.463), 0.019, n=7)
    for r in (10.76, 9.93, 8.92):
        ring(IRON, 0, -2, 3.856 + (10.76 - r) * 0.168, r, 0.062, 64, 6, (pi / 2, 0, 0))
    # Foreground gallery railing.
    for i in range(24):
        x = (i - 11.5) * 0.192
        rod(IRON, (x, 3.06, -1.8), (x, 3.06, -0.949), 0.026, n=6)
    rod("815339", (-4, 3.06, -0.93), (4, 3.06, -0.93), 0.056, n=10)
