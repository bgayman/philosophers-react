"""A timber writing hut on the edge of a Black Forest clearing."""

from random import choice, uniform

from props import hills, pine
from studio import ball, box, horizon, light, mesh, rod, sky


def build():
    sky("c5d1e1", 0.65)
    light("ffe7ad", 3.73, (-6, 0.42, 7), 0.19, (0, 3, 0), True)
    horizon(36, [(-0.08, "ffd5a2"), (0.196, "ffefc1"), (0.6, "95bbc4")])
    hills(27, 3.53, 3.22, "*8ead9d/1")
    hills(21, 2.07, 2.31, "*5a958a/1")
    for i in range(21):
        pine(uniform(-14, 14), uniform(13.4, 16.72), -0.94, uniform(3.16, 5.18), "*487568/1")
    for i in range(18):
        pine(
            uniform(-9, 9),
            uniform(7.7, 10.9),
            -1.28,
            uniform(3.41, 6.48),
            choice(("34594a", "16514a", "3d6144")),
        )
    box("789142", 0, 7, -1.56, 32, 16, 0.475)
    # Steep gable, projecting roof, horizontal timber siding.
    x, y = 2.674, 7.63
    box("633e30", x, y, -0.034, 3.14, 2.49, 2.433)
    mesh(
        "895437", [(x - 1.6, 6.371, 1.15), (x + 1.6, 6.371, 1.15), (x, 6.371, 2.731)], [(0, 1, 2)], "Gable"
    )
    for i in range(27):
        z = -1.179 + i * 0.142
        w = min(3.272, 2 * (2.754 - z))
        box(choice(("956242", "71402d", "9e6d3f", "7e432d")), x, 6.352, z, w, 0.098, 0.134, 0.008)
    for s in (-1, 1):
        box("392f32", x + 0.94 * s, y, 1.84, 2.83, 3.39, 0.176, 0.017).rotation_euler.y = s * 0.754
        box("c2976c", x + 0.94 * s, 5.905, 1.85, 2.83, 0.126, 0.142).rotation_euler.y = s * 0.754
        box("4e3028", x + s * 1.48, 6.25, -0.085, 0.126, 0.26, 2.4)
    box("5a3433", x - 0.934, 7.64, 2.269, 0.395, 0.66, 1.45)
    box("915948", x - 0.934, 7.64, 2.991, 0.518, 0.777, 0.116)
    box("583525", x, 6.274, 1.095, 3.1, 0.216, 0.178)
    box("56301d", x - 0.73, 6.255, -0.484, 0.72, 0.17, 1.657, 0.021)
    for i in range(6):
        box("8b512e", x - 1.015 + i * 0.115, 6.15, -0.484, 0.102, 0.089, 1.52)
    ball("d79747", x - 0.478, 6.085, -0.47, 0.065)
    for a, z, r in [(x, 1.68, 0.65), (x + 0.631, 0.025, 1)]:
        box("583428", a, 6.226, z, 1.015 * r, 0.26, 1.19 * r)
        box("*ffbe5e/1.2", a, 6.075, z, 0.859 * r, 0.063, 0.983 * r)
        for s in (-1, 1):
            box("542c22", a, 6.024, z + s * 0.161 * r, 0.922 * r, 0.071, 0.055 * r)
        box("52261d", a, 6.023, z, 0.063 * r, 0.078, r)
        box("965837", a, 6, z - 0.596 * r, 1.144 * r, 0.345, 0.116)
    light("ffa74e", 26, (x - 0.75, 5.79, 0.351), 0.318)
    for x, y, h in [(-2.81, 6.72, 4.51), (-1.38, 5.7, 3.66), (-3.8, 4.2, 4.9), (4.33, 5.05, 5.56)]:
        pine(x, y, -1.34, h, choice(("244a3d", "336246", "436445")))
    # In the foreground a woodpile and a split-rail fence.
    for i in range(4):
        for j in range(6 - i):
            a, z = -1.863 + i * 0.104 + j * 0.224, -1.204 + i * 0.204
            rod("733b23", (a, 3.18, z), (a, 4.1, z), 0.125, n=9)
            rod("e2ae76", (a, 3.166, z), (a, 3.144, z), 0.094, n=9)
    for i in range(6):
        box("52372a", i * 0.909 - 3.77, 3.8, -0.781, 0.139, 0.145, 1.094, 0.013)
    for z in (-0.42, -0.816):
        box("ab7244", -1.76, 3.92, z, 5.227, 0.11, 0.143)
    for i in range(12):
        ball("c49565", 1.018 + 0.062 * i, 2.816 + i * 0.268, -1.309, 0.616, 0.234, 0.054, 2, False)
    for i in range(36):
        a, b = uniform(-3.09, 3.45), uniform(2.25, 5.86)
        if 0.221 < a / b < 0.43:
            continue
        ball(choice(("51702a", "679142", "67873d", "6f942f")), a, b, -1.39, 0.45, 0.35, 0.276, 2, False)
        rod("7f8635", (a, b, -1.14), (a, b, -0.916), 0.015, n=5)
        ball(choice(("f0be47", "f2e9d4", "b69ccd")), a, b, -0.9, 0.039, level=1)
