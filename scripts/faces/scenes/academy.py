"""Plato. The Academy grove with a curved stone bench and bronze solids."""

from itertools import product
from math import cos, sin, sqrt
from random import choice, uniform

import bmesh
from mathutils import Vector

from landscape import bud, cloud, crown, cypress, pebble, tuft
from studio import (
    ball,
    box,
    horizon,
    layer,
    light,
    mesh,
    profile,
    ring,
    rod,
    sculta,
    shape,
    sky,
    surface,
    tube,
)

OLIVE = ("8c924f", "a3a86f", "767d46", "939b6f", "a3a467")
SAGE = ("91a061", "747775", "858459", "a3a46b")
WOOD = "745744"
MARBLE = "ffe9c8"
BRONZE = "bc7e3d"
BASE = -1.584
HAZE = (5.8, 0.046, "ffeab4")


def twig(x, y, z, a, s):
    end = (x + s * cos(a), y - 0.23 * s, z + s * sin(a))
    rod("99754a", (x, y, z), end, 0.018, 0.007, 7)
    for i in range(9):
        t = uniform(0.14, 1.04)
        start = (x + s * t * cos(a), y - 0.23 * s * t, z + s * t * sin(a))
        length = uniform(0.129, 0.289)
        angle = a + (-1) ** i * uniform(0.34, 1.535)
        bud(
            choice(OLIVE),
            start,
            (start[0] + cos(angle) * length, start[1] + uniform(-0.08, 0.046), start[2] + sin(angle) * length),
            length * uniform(0.252, 0.389),
        )
    if uniform(0, 1) > 0.46:
        for i in (-1, 1):
            ball(
                choice(("998536", "626832", "b39334")),
                end[0] + 0.039 * i,
                end[1] - 0.013,
                end[2] - 0.046,
                0.033,
                0.034,
                0.051,
            ).rotation_euler.y = 0.489 * i


def olive_tree():
    trunk = [
        (-1.583, 3.659, -1.66, 0.312),
        (-1.676, 3.662, -1.27, 0.246),
        (-1.845, 3.793, -0.793, 0.223),
        (-1.536, 3.921, -0.293, 0.236),
        (-1.839, 3.981, 0.146, 0.239),
        (-1.796, 4.064, 0.52, 0.231),
        (-1.362, 4.112, 0.913, 0.196),
        (-1.251, 4.188, 1.456, 0.163),
        (-0.853, 4.243, 1.828, 0.136),
        (-0.578, 4.23, 2.167, 0.097),
        (-0.503, 4.269, 2.884, 0.063),
    ]
    tube(WOOD, trunk, n=19, steps=5)
    # Twisting bands of lighter wood following the bends of the main trunk.
    for k in range(6):
        path = []
        for i, (x, y, z, r) in enumerate(trunk):
            a = 1.047 * k + 1.1 * i + 0.47 * sin(i * 2)
            path.append(
                (x + r * 0.849 * cos(a), y + r * 0.846 * sin(a), z, r * (0.327 + 0.094 * cos(3 * i + k)))
            )
        tube(choice(("87664d", "89694e", "8f7355", "755639")), path, n=10, steps=5)
    for i in range(6):
        a = i * 1.047
        tube(
            WOOD,
            [
                (-1.692, 3.662, -1.132, 0.114),
                (-1.633 + 0.28 * cos(a), 3.69 + 0.31 * sin(a), -1.443, 0.116),
                (-1.601 + 0.617 * cos(a), 3.703 + 0.611 * sin(a), -1.572, 0.067),
                (-1.597 + 0.862 * cos(a), 3.701 + 0.864 * sin(a), -1.624, 0.028),
            ],
            steps=5,
        )
    branches = [
        [
            (-1.523, 4.108, 0.788, 0.162),
            (-1.096, 4.063, 1.129, 0.11),
            (-0.685, 4.013, 1.354, 0.068),
            (-0.286, 3.914, 1.192, 0.048),
            (0.044, 3.811, 1.143, 0.029),
            (0.403, 3.773, 1.214, 0.009),
        ],
        [
            (-1.246, 4.163, 1.506, 0.128),
            (-0.689, 4.123, 1.733, 0.102),
            (-0.191, 4.033, 1.939, 0.079),
            (0.306, 4.044, 1.882, 0.048),
            (0.861, 4.161, 2.109, 0.024),
            (1.192, 4.185, 2.32, 0.009),
        ],
        [
            (-0.248, 4.067, 1.934, 0.071),
            (0.244, 3.922, 1.966, 0.048),
            (0.628, 3.786, 1.724, 0.026),
            (1.006, 3.789, 1.685, 0.006),
        ],
        [
            (-1.37, 4.119, 0.955, 0.135),
            (-1.087, 4.24, 1.132, 0.061),
            (-0.838, 4.337, 0.919, 0.03),
            (-0.582, 4.387, 1.139, 0.008),
        ],
        [
            (-1.338, 4.138, 1.336, 0.132),
            (-1.63, 3.976, 1.673, 0.109),
            (-1.672, 3.725, 2.255, 0.056),
            (-1.43, 3.512, 2.61, 0.031),
        ],
    ]
    for branch in branches:
        tube(WOOD, branch, n=13, steps=5)
        for x, y, z, r in branch[1:]:
            for i in range(5):
                twig(x, y, z, uniform(-2.33, 2.75), uniform(0.155, 0.381))
    for x, y in [
        (-1.461, 3.124),
        (-1.158, 3.402),
        (-1.195, 3.841),
        (-1.75, 3.286),
        (-1.916, 4.059),
        (1.762, 3.884),
        (1.262, 2.592),
        (1.381, 2.941),
        (1.483, 3.22),
    ]:
        tuft(x, y, BASE, 0.467, SAGE, 11)
        pebble(choice(("bfa480", "917758", "dfc4a4")), x + 0.084, y - 0.147, BASE, 0.204, 0.149, 0.162, level=3)


def solids():
    # Regular dodecahedron from the twenty vertices of the three golden rectangles and cube.
    g = (1 + sqrt(5)) / 2
    bm = bmesh.new()
    for a, b in product((-1, 1), repeat=2):
        for p in [(a, b, 1), (a, b, -1), (0, a / g, b * g), (b * g, 0, a / g), (a / g, b * g, 0)]:
            bm.verts.new(tuple(t * 0.078 for t in p))
    bmesh.ops.convex_hull(bm, input=list(bm.verts))
    bmesh.ops.dissolve_limit(bm, angle_limit=0.01, edges=list(bm.edges), verts=list(bm.verts))
    # Rest a pentagonal face on the bench. All three solids sit within
    # the narrow arc of the seat, even as the view moves to either side.
    seat = -1.042
    bm.normal_update()
    bottom = min(bm.faces, key=lambda face: face.normal.z)
    turn = bottom.normal.rotation_difference(Vector((0, 0, -1)))
    for vertex in bm.verts:
        vertex.co = turn @ vertex.co
    bmesh.ops.bevel(bm, geom=list(bm.edges), offset=0.007, segments=2, profile=0.5, affect="EDGES")
    z = seat - min(v.co.z for v in bm.verts)
    shape(bm, BRONZE, (0.772, 2.8, z), "Dodecahedron").rotation_euler.z = -0.483
    box("d39745", 1.018, 2.829, seat + 0.064, 0.128, 0.128, 0.128, 0.008, "Cube").rotation_euler.z = 0.47
    tetra = rod("bb833f", (0.822, 2.566, seat), (0.822, 2.566, seat + 0.084 * sqrt(2)), 0.084, 0, 3, False)
    tetra.name = "Tetrahedron"
    tetra.rotation_euler.z = -0.221
    # A rolled manuscript with a curled lip.
    a, b, z = 0.547, 2.479, -0.983
    rod("eed9ac", (a - 0.164, b + 0.028, z), (a + 0.164, b - 0.028, z), 0.058, n=24)
    ring("9c5e30", a, b, z, 0.061, 0.009, 24, 6, (0, 0, 1.401))
    ring("a88864", a + 0.165, b - 0.028, z, 0.036, 0.005, 21, 5, (0, 0, 1.401))
    ring("96724c", a + 0.166, b - 0.028, z, 0.018, 0.005, 21, 5, (0, 0, 1.401))


def bench():
    radius = 1.376

    def position(a, r):
        return (-0.054 + r * cos(a), 3.812 + r * sin(a))

    for a in [-1.372, -0.381, 0.669]:
        x, y = position(a, radius)
        for h, w, d, z in [(0.378, 0.432, 0.227, -1.336), (0.079, 0.488, 0.29, -1.535)]:
            box("edd1a7", x, y, z, w, d, h, 0.019).rotation_euler.z = a
    # Rounded rectangular cross section swept along the arc of the seat.
    prof = [
        (-0.237, -1.042),
        (-0.263, -1.056),
        (-0.268, -1.081),
        (-0.268, -1.147),
        (-0.249, -1.176),
        (0.247, -1.176),
        (0.267, -1.147),
        (0.267, -1.076),
        (0.26, -1.053),
        (0.238, -1.042),
    ]
    # Interior strips pick up the dappled light and shade underneath the scroll.
    prof.extend((0.238 - i * 0.0396, -1.042) for i in range(1, 12))
    n = len(prof)
    points, faces = [], []
    for i in range(55):
        angle = -1.667 + i * 0.047
        for j, (r, z) in enumerate(prof):
            points.append((*position(angle, radius + r), z))
            if i:
                a, b = (i - 1) * n + j, (i - 1) * n + (j + 1) % n
                faces.append((a, a + n, b + n, b))
    faces.append(tuple(reversed(range(n))))
    faces.append(tuple(range(54 * n, 55 * n)))
    mesh(MARBLE, points, faces, "Marble bench", True)
    solids()


def colonnade():
    box("958364", 3.881, 6.611, -0.062, 0.185, 9.125, 3.935)
    box("b08d61", 2.9, 6.611, 1.46, 2.742, 8.041, 0.305)
    box("d3b389", 0.094, 10.19, -0.611, 17.611, 0.311, 2.084, 0.021)
    box("f6d9ad", 0.123, 9.965, 0.449, 17.695, 0.517, 0.164, 0.023)
    for i in range(12):
        box(choice(("fde4c1", "f5ddb7", "efd4aa")), 2.918, 2.9 + i * 0.645, -1.483, 2.31, 0.638, 0.185, 0.011)
    for i in range(6):
        y = 4.169 + i * 1.104
        x = 1.999 - 0.197 * i
        # The stoa draws back toward the grove.
        box("e7cda4", x, y, -1.486, 1.035, 1.129, 0.188, 0.017)
        box("f3dfbd", x, y, -1.312, 0.572, 0.563, 0.171, 0.02)
        rod("f5dcb8", (x, y, -1.229), (x, y, 1.042), 0.207, 0.165, n=32)
        profile(
            "f7dfbb",
            (x, y, 1.029),
            [(0, 0.176), (0.04, 0.19), (0.062, 0.17), (0.123, 0.217), (0.166, 0.265), (0.207, 0.269)],
            32,
        )
        box("fee4bc", x, y, 1.267, 0.621, 0.582, 0.118, 0.018)
    for z, w, h, c in [
        (1.399, 0.728, 0.142, "fbddad"),
        (1.574, 0.621, 0.293, "e4c596"),
        (1.774, 0.757, 0.127, "fee2b6"),
    ]:
        box(c, 1.557, 6.668, z, w, 8.479, h, 0.018).rotation_euler.z = 0.177
    for i in range(44):
        box(
            "efce9f", 1.994 - 0.0338 * i, 2.628 + i * 0.188, 1.593, 0.121, 0.093, 0.255, 0.007
        ).rotation_euler.z = 0.177
    for x, y in [(2.466, 6.466), (2.331, 8.787)]:
        sculta("amphora", "c79864", (x, y, -1.39), 1.13)


def build():
    sky("f3eeff", 0.428)
    light("ffe3b4", 3.802, (-3.9, -1, 5.81), 0.039, (0, 5, 0), True)
    light("f8efdf", 2.73, (4, 7, 4.339), 0.106, (0.1, 4, 0), True)
    horizon(36, [(-0.055, "ffe1ae"), (0.136, "ffe7c6"), (0.331, "b9d7eb"), (0.584, "6ba4e6")])
    with layer("Beyond the garden wall"):
        cloud(11.01, 24, 10.784, 3.814)
        cloud(6.921, 24, 8.729, 3.277)
        for i in range(9):
            x, y = -7 + i * 1.032, uniform(11.726, 13.166)
            rod("82603e", (x, y, -1.9), (x, y, 0.409), 0.147, 0.114)
            for side in [-1, 1]:
                z = uniform(0.751, 1.777)
                rod("9c7054", (x, y, -0.092), (x + side * 0.519, y, z), 0.109, 0.063)
                crown(x + side * 0.477, y, z, 0.843, OLIVE, 3)
        for a in [0.413, 0.803, 2.286, 2.749]:
            cypress(a, 11.234, -1.414, 4.151, "71783e")
    with layer("Doric colonnade"):
        colonnade()
        surface(
            "ccaa8e", 188, 158, lambda u, v: (u * 11.792 - 6.622, v * 10.625 + 0.092, BASE), "Sunlit paving"
        )
        for i in range(64):
            a = -2.956 + uniform(-1.17, 1.095)
            z = 0.498 - uniform(0, 0.919) * (1 - abs(a + 2.956) * 0.62)
            bud(choice(OLIVE), (a, 9.788, z), (a + 0.09, 9.667, z - 0.281), 0.201)
        for x, y in [(-3.41, 8.489), (0.449, 8.991), (0.826, 8.975), (0.61, 9.226), (1.739, 4.163)]:
            tuft(x, y, BASE, 0.575, OLIVE, 12)
    with layer("Olive grove"):
        olive_tree()
        for i in range(219):
            # Canopy above and behind the lens throws dappled shadows.
            a, b = uniform(-5.321, 0.389), uniform(-2.358, 3.321)
            ball(choice(OLIVE), a, b, 1.992 + uniform(-0.124, 0.231), 0.164, 0.096, 0.051)
    with layer("Stone bench and geometry"):
        bench()
