"""The Trolley Problem. The viaduct, railway and two moments of hesitation."""

import math
import random
from math import atan2, cos, pi, sin, sqrt
from math import radians as rad

import numpy as np
from mathutils import Matrix

import bench
import botany as plants
import clay as c
import figures
from clay import (
    Part,
    S,
    T,
    V,
    X,
    Y,
    Z,
    animate,
    between,
    block,
    dye,
    ease,
    keys,
    layer,
    mix,
    pivot,
    rounded,
)

COVER = 0
VIEWS = {"cover": (-2.44, 27.2, 16.83, (0, 0, 2.696)), "wide": (-2.44, 27.2, 16.87, (0, 0, 2.696), 1.5)}


def build(args):
    bench.long_case()
    if args.no_set:
        return
    stage()


GROUND = 1.572
TRACK = 0.398
GAUGE = 0.61
DIVERGE = -2.774
B = -1.162
RAIL = GROUND + 0.249
ROOF = 2.267
WHEEL = 0.289


def colors():
    for a in [
        ("Brick", "AF5535", "matte", 32),
        ("Terra", "C86943", "matte", 26),
        ("Kiln", "985137", "matte", 24),
        ("Clay brick", "D07A55", "matte", 27),
        ("Grit", "8A755E", "matte", 26),
        ("Granite bed", "937D6A", "matte", 34),
        ("Rail", "88888A", "metal"),
        ("Rim", "C5BBAC", "metal"),
        ("Iron", "393539", "metal"),
        ("Steel", "515158", "metal"),
        ("Ties", "79503D", "wood", 5),
        ("Tar", "553931", "wood", 4),
        ("Bolts", "544842", "metal"),
        ("Fishplate", "524539", "metal"),
        ("Ironwork", "304E46", "satin"),
        ("Enamel", "426659", "satin"),
        ("Patina", "6B8369", "metal"),
        ("Fence", "233C3B", "satin"),
        ("Cherry", "AC251C", "satin"),
        ("Signal", "DF3924", "satin"),
        ("Varnish", "751918", "satin"),
        ("Sealing wax", "95201C", "satin"),
        ("Railcar", "C52C1C", "satin"),
        ("Cab", "F9DAA0", "silk"),
        ("Buff", "EBC78A", "clay"),
        ("Roof", "494853", "satin"),
        ("Dome", "5C5960", "satin"),
        ("Smoked glass", "40383A", "glass"),
        ("Seat", "834023", "satin"),
        ("Pine", "314834", "matte", 26),
        ("Tree", "84862D", "matte", 32),
        ("Canopy", "9C9A3A", "matte", 26),
        ("Sky coat", "6488A5", "silk", 36),
        ("Kiwi coat", "838046", "silk", 32),
        ("Rose coat", "A15366", "silk", 32),
        ("Indigo coat", "566587", "silk", 28),
        ("Russet coat", "BD5531", "silk", 36),
        ("Stone coat", "B37444", "silk", 32),
        ("Maize", "D5A360", "silk", 32),
        ("Wool", "E6B980", "matte", 32),
        ("Coir", "C08A51", "clay", 38),
    ]:
        dye(*a)


def pathy(x):
    return mix(TRACK, DIVERGE, ease((x - 0.63) / 4.48))


def lawn():
    random.seed(56)
    layer("02   •   The cutting")
    # A gridded, rolled edge gives soft shadows somewhere to fall in AR.
    with Part("Grassy rise", sharp=66) as p:

        def point(u, v):
            w, d, r = 7.54, 4.528, 1.579
            du = max(0, abs(u) - (w - r))
            dv = max(0, abs(v) - (d - r))
            if du * dv > 0:
                f = 1 / max(0.01, sqrt((du / r) ** 2 + (dv / r) ** 2))
                s = max(du, dv) / r
                u -= math.copysign(du * (1 - s * f), u)
                v -= math.copysign(dv * (1 - s * f), v)
            dy = min(abs(v - TRACK), abs(v - pathy(u)))
            a = max(0, 1 - math.exp(-0.554 * (max(0.0, dy - 1) ** 2)))
            z = GROUND + (
                0.075 * sin(2.637 * u + v) + 0.03 * sin(v * 2.203) + 0.171 + 0.19 * cos(0.858 * u) * sin(0.87 * v)
            ) * a * ease((d - abs(v)) / 0.84) * ease((w - abs(u)) / 0.68)
            z += 0.02 * cos(4 * u - 1.15 * v) * a
            return u, v, z

        grid = [[point(x, y) for x in np.linspace(-7.54, 7.54, 124)] for y in np.linspace(-4.528, 4.528, 78)]
        p.grid("Lawn", grid, caps=False, wrap=False)
        edge = grid[0][:-1] + [row[-1] for row in grid[:-1]] + grid[-1][:0:-1] + [row[0] for row in grid[:0:-1]]
        # Connect the skirt to the top along the same perimeter.
        p.grid(
            "Lawn",
            [
                edge,
                [(x * 1.004, y * 1.006, z - 0.032) for x, y, z in edge],
                [(x * 1.005, y * 1.007, 1.454) for x, y, z in edge],
                [(x, y, 1.414) for x, y, z in edge],
            ],
            caps=False,
        )
    return point


def ballast():
    random.seed(35)
    layer("03   •   Track bed")
    with Part("Crushed stone ballast", mx=T((0, 0, GROUND))) as p:
        for diverging in (False, True):
            x0, x1 = (0.78, 6.954) if diverging else (-7.315, 7.295)
            bed = []
            for x in np.linspace(x0, x1, 97):
                y = pathy(x) if diverging else TRACK
                d = (pathy(x + 0.014) - pathy(x - 0.014)) / 0.028 if diverging else 0
                width = math.sqrt(1 + d * d) * 0.943
                h = 0.048 if diverging else 0.052
                bed.append(
                    [
                        (x, y + width * u + random.uniform(-0.019, 0.019), v)
                        for u, v in [
                            (-1.082, -0.03),
                            (-1.032, 0.014),
                            (-0.862, h),
                            (0, h),
                            (0.862, h),
                            (1.032, 0.014),
                            (1.082, -0.03),
                            (1, -0.063),
                            (-1, -0.063),
                        ]
                    ]
                )
            p.grid("Granite bed", bed)
            # Several visible runs of loose stones break up the shoulder.
            for k in range(2 if diverging else 3):
                for x in np.arange(x0 + 0.033, x1, 0.078):
                    y = pathy(x) if diverging else TRACK
                    d = (pathy(x + 0.014) - pathy(x - 0.014)) / 0.028 if diverging else 0
                    y += (-0.911, 0.911, 0.207)[k] * math.sqrt(1 + d * d) + random.uniform(-0.078, 0.086)
                    if abs(y - TRACK) < 0.815 and diverging:
                        continue
                    r = random.uniform(0.039, 0.087)
                    p.ball(
                        random.choice(("Sandstone", "Shale", "Pebble", "Grit", "Granite bed", "Grit")),
                        (x, y, 0.047),
                        (r * 1.18, r, r * 0.709),
                        6,
                        3,
                        Z(random.random() * pi) @ Y(random.uniform(-0.5, 0.5)),
                        0.83,
                    )


def rails():
    layer("04   •   The points")
    with Part("Ties and spikes", mx=T((0, 0, GROUND))) as p:
        random.seed(68)
        for index, x in enumerate(np.arange(-7.119, 7.121, 0.377)):
            y = pathy(x)
            gap = TRACK - y
            if gap < 1.94:
                p.box(
                    random.choice(("Ties", "Ties", "Tar")),
                    (x, TRACK - 0.5 * gap, 0.087),
                    (0.177, 1.756 + gap, 0.096),
                    0.019,
                    2,
                )
            else:
                p.box("Ties", (x, TRACK, 0.087), (0.177, 1.754, 0.096), 0.019, 2)
                if x < 6.92:
                    ang = atan2(pathy(x + 0.01) - pathy(x - 0.01), 0.02)
                    p.box("Ties", (x, y, 0.083), (0.177, 1.81, 0.096), 0.02, 2, Z(ang))
            for iy in [TRACK - GAUGE, TRACK + GAUGE] + ([y - GAUGE, y + GAUGE] if gap > 0.31 and x < 6.915 else []):
                p.box("Fishplate", (x, iy, 0.136), (0.184, 0.264, 0.026), 0.009, 1)
                for sign in (-1, 1):
                    p.rod("Bolts", (x, iy + sign * 0.091, 0.144), (x, iy + sign * 0.091, 0.174), 0.024, n=6)
    with Part("Flanged rails   /   main and turnout", mx=T((0, 0, RAIL)), sharp=37) as p:
        for side in (-1, 1):
            for diverging in (False, True):
                # Move both rails along the normal to the centre line so the gauge stays constant.
                coords = []
                xx = np.linspace(0.68, 7.08, 83) if diverging else np.linspace(-7.312, 7.317, 44)
                for x in xx:
                    y = pathy(x) if diverging else TRACK
                    a = atan2(pathy(x + 0.001) - pathy(x - 0.001), 0.002) if diverging else 0
                    inset = max(0.03, ease((x - 0.68) / 0.84)) if diverging else 1

                    def at(dx, z):
                        off = GAUGE * side + dx * inset
                        return (x - off * sin(a), y + off * cos(a), z)

                    coords.append(
                        [
                            at(dx, z)
                            for dx, z in [
                                (-0.068, -0.105),
                                (-0.068, -0.084),
                                (-0.027, -0.072),
                                (-0.027, -0.047),
                                (-0.046, -0.036),
                                (-0.046, -0.012),
                                (-0.035, 0),
                                (0.035, 0),
                                (0.046, -0.012),
                                (0.046, -0.036),
                                (0.027, -0.047),
                                (0.027, -0.072),
                                (0.068, -0.084),
                                (0.068, -0.105),
                            ]
                        ]
                    )
                p.grid("Rail", coords)
                p.grid(
                    "Rim",
                    [[tuple(np.asarray(pt) + [0, 0, 0.001]) for pt in row[6:8]] for row in coords],
                    caps=False,
                    wrap=False,
                )
        for i in (-1, 1):
            y = TRACK + i * (GAUGE - 0.121)
            p.tube(
                "Steel",
                [
                    (1.989, y - i * 0.104, -0.034),
                    (2.23, y, -0.034),
                    (3.196, y, -0.034),
                    (3.43, y - i * 0.097, -0.034),
                ],
                0.026,
                n=7,
            )
        p.rod("Steel", (1.426, TRACK - 0.841, -0.094), (1.426, 1.69, -0.094), 0.035, 8)


def run(t):
    # Slow towards the decision, hesitate, let the scene wind back.
    return between(t, 0.17, 9.13) * (1 - between(t, 10.434, 13.94))


def car_x(t):
    return -5.247 + 1.521 * run(t)


def carriage():
    layer("10   •   The streetcar")
    vehicle = pivot("Streetcar", c.root, (car_x(0), TRACK, RAIL))
    animate(vehicle, lambda t: (car_x(t), TRACK, RAIL), "location", 2)
    # Two wheelsets. Each axle makes exactly one turn per circumference.
    for j in (-1, 1):
        ax = pivot("Roll   /   " + ("hind" if j < 0 else "leading"), vehicle, (j * 0.931, 0, WHEEL))
        animate(ax, lambda t: (0, (car_x(t) - car_x(0)) / WHEEL, 0), step=2)
        with Part("Cast wheels and counterweights", ax, sharp=50) as p:
            p.rod("Iron", (0, -0.721, 0), (0, 0.721, 0), 0.079, 14, 0.008)
            for i in (-1, 1):
                with p.local(T((0, i * GAUGE, 0)) @ X(-i * pi / 2)):
                    p.turn(
                        "Steel",
                        (0, 0, 0),
                        [
                            (0.218, -0.07),
                            (0.29, -0.07),
                            (0.297, -0.052),
                            (0.289, -0.034),
                            (0.289, 0.052),
                            (0.278, 0.065),
                            (0.23, 0.065),
                        ],
                        28,
                        loop=True,
                    )
                    p.torus("Rim", (0, 0, 0.051), 0.264, 0.012, 26, 5)
                    p.turn(
                        "Varnish",
                        (0, 0, 0),
                        [(0.071, -0.045), (0.242, -0.045), (0.242, -0.018), (0.067, -0.018)],
                        24,
                    )
                    p.torus("Cherry", (0, 0, 0.036), 0.227, 0.024, 25, 6)
                    for k in range(9):
                        with p.local(Z(k * 2 * pi / 9)):
                            p.box("Railcar", (0, 0.154, 0.024), (0.039, 0.159, 0.064), 0.009, 1)
                    p.turn(
                        "Burnish", (0, 0, 0), [(0.081, -0.071), (0.101, 0.031), (0.085, 0.092), (0.059, 0.101)], 16
                    )
                    p.rod("Gold", (0, 0, 0.091), (0, 0, 0.117), 0.056, 8, 0.012)
    with Part("Undercarriage   /   buffers and suspension", vehicle) as p:
        block(p, "Iron", (0, 0, 0.581), 4.08, 1.578, 0.167, 0.74, 0.052)
        p.box("Sole", (0, 0, 0.405), (2.67, 0.992, 0.33), 0.067, 3)
        for i in (-1, 1):
            p.box("Iron", (0, i * 0.641, 0.428), (0.983, 0.154, 0.221), 0.046)
            p.box("Steel", (0, i * 0.712, 0.448), (0.702, 0.047, 0.118), 0.022)
            for j in (-1, 1):
                p.box("Steel", (j * 1.604, i * 0.454, 0.353), (0.434, 0.278, 0.065), 0.016)
                p.rod("Iron", (j * 1.757, i * 0.454, 0.39), (j * 1.757, i * 0.458, 0.573), 0.034, 7)
                p.box("Iron", (j * 0.963, i * 0.56, 0.515), (0.77, 0.147, 0.117), 0.024)
                for k in [-1, 0, 1]:
                    p.torus("Steel", (j * 0.48, 0.651 * i, 0.296 + k * 0.051), 0.091, 0.016, 9, 5)
            p.rod("Iron", (i * 1.798, 0, 0.442), (i * 2.031, 0, 0.442), 0.079, 11)
            p.box("Sole", (i * 2.02, 0, 0.456), (0.122, 0.658, 0.178), 0.05, 3)
            p.box("Steel", (i * 2.073, 0, 0.461), (0.028, 0.448, 0.103), 0.012)
    with Part("Lacquered sides   /   hand lining", vehicle) as p:
        block(p, "Cherry", (0, 0, 0.952), 3.996, 1.492, 0.624, 0.714, 0.062)
        block(p, "Varnish", (0, 0, 0.674), 4.026, 1.507, 0.081, 0.716, 0.022)
        block(p, "Sealing wax", (0, 0, 1.239), 4.021, 1.523, 0.103, 0.72, 0.03)
        for z, r in [(0.707, 0.011), (1.217, 0.014)]:
            p.tube(
                "Gold", [(x, y, z) for x, y in rounded(4.034, 1.534, 0.715, 12)], r, n=6, side=(0, 0, 1), loop=True
            )
        for i in (-1, 1):
            with p.local(Z(pi if i < 0 else 0)):
                p.box("Railcar", (0, -0.751, 0.948), (2.507, 0.032, 0.476), 0.012)
                profile = [
                    (-1.121, -0.183),
                    (1.121, -0.183),
                    (1.145, -0.146),
                    (1.182, -0.121),
                    (1.182, 0.121),
                    (1.145, 0.146),
                    (1.121, 0.183),
                    (-1.121, 0.183),
                    (-1.145, 0.146),
                    (-1.182, 0.121),
                    (-1.182, -0.121),
                    (-1.145, -0.146),
                ]
                p.tube("Gilt", [(x, -0.773, 0.948 + z) for x, z in profile], 0.011, n=6, side=(0, 1, 0), loop=True)
                for j in (-1, 1):
                    for h in (0.792, 1.106):
                        p.ball("Gold", (j * 1.149, -0.774, h), 0.017, 7, 4)
                # End panels wrap around both corners.
                for k in (-1, 1):

                    def at(a, z):
                        return (1.284 + 0.724 * cos(a), k * (0.036 + 0.726 * sin(a)), z)

                    a = np.linspace(0.355, 1.426, 17)
                    p.tube(
                        "Gilt", [at(t, 0.759) for t in a] + [at(t, 1.161) for t in reversed(a)], 0.011, 6, loop=True
                    )
                for k in (-1, 1):
                    p.box("Varnish", (1.262, k * 0.759, 0.963), (0.072, 0.065, 0.58), 0.014)
                    p.rod("Burnish", (1.265, k * 0.766, 0.704), (1.265, k * 0.766, 1.233), 0.019, 7)
                p.rod("Bronze", (1.972, 0, 0.974), (2.051, 0, 0.974), 0.18, 20, 0.019)
                p.rod("Gold", (2.038, 0, 0.974), (2.102, 0, 0.974), 0.157, 21, 0.025)
                p.ball("Lamp" if i == 1 else "Signal", (2.099, 0, 0.974), (0.059, 0.129, 0.129), 17, 10)
                p.torus("Burnish", (2.119, 0, 0.974), 0.128, 0.012, 22, 6, Y(pi / 2))
    with Part("Cabin   /   signed woodwork and open windows", vehicle, sharp=55) as p:
        block(p, "Cab", (0, 0, 1.31), 4.019, 1.524, 0.098, 0.732, 0.026)
        block(p, "Walnut", (0, 0, 1.356), 3.834, 1.361, 0.048, 0.665, 0.014)
        block(p, "Cab", (0, 0, 2.071), 4.023, 1.54, 0.144, 0.728, 0.036)
        block(p, "Buff", (0, 0, 2.148), 4.051, 1.571, 0.075, 0.726, 0.024)
        for i in (-1, 1):
            # Smoked transoms and a curved front screen of fitted timber.
            for x in (-1.263, -0.637, 0, 0.637, 1.263):
                p.box("Cab", (x, i * 0.71, 1.71), (0.105 if abs(x) > 1 else 0.069, 0.115, 0.803), 0.021, 2)
                p.box("Buff", (x, i * 0.769, 1.715), (0.029, 0.016, 0.705), 0.006, 1)
                p.box("Cab", (x, i * 0.717, 1.996), (0.127, 0.109, 0.078), 0.028, 2)
            p.rod("Bough", (-1.296, i * 0.718, 1.838), (1.296, i * 0.718, 1.838), 0.024, 8)
            for j in range(4):
                p.box("Smoked glass", ((j - 1.5) * 0.636, 0.667 * i, 1.938), (0.578, 0.026, 0.168), 0.01, 1)
            for j in (-1, 1):
                for a in (0.379, 0.998):
                    x = 1.263 + 0.719 * cos(a)
                    y = 0.71 * sin(a)
                    p.box("Cab", (i * x, j * y, 1.684), (0.091, 0.079, 0.768), 0.021, 2, Z(a * i * j))
                p.rod("Gold", (i * 1.363, j * 0.807, 1.273), (i * 1.363, j * 0.807, 1.855), 0.017, 7)
                for h in (1.297, 1.855):
                    p.rod("Burnish", (i * 1.369, j * 0.717, h), (i * 1.369, j * 0.813, h), 0.023, 8)
            p.rod("Bronze", (i * 1.484, 0, 1.355), (i * 1.484, 0, 1.575), 0.041, 10)
            p.torus("Iron", (i * 1.484, 0, 1.589), 0.122, 0.018, 15, 5, Y(rad(i * 15)))
            p.rod("Gold", (i * 1.586, 0, 1.561), (i * 1.401, 0, 1.616), 0.012, 7)
        for j in range(4):
            x = (j - 1.5) * 0.579
            p.box("Seat", (x, 0, 1.437), (0.383, 1.083, 0.125), 0.052, 3)
            p.box("Walnut", (x - 0.154, 0, 1.538), (0.077, 1.116, 0.306), 0.036, 2, Y(-0.172))
            p.rod("Gold", (x - 0.18, -0.536, 1.71), (x - 0.18, 0.536, 1.71), 0.019, 8)
    with Part("Clerestory, bell and trolley pole", vehicle) as p:
        block(p, "Roof", (0, 0, 2.229), 4.201, 1.701, 0.153, 0.79, 0.074, 12)
        block(p, "Dome", (0, 0, 2.29), 4.033, 1.567, 0.108, 0.745, 0.054, 12)
        block(p, "Iron", (-0.048, 0, 2.441), 2.197, 0.871, 0.275, 0.124, 0.031)
        block(p, "Roof", (-0.048, 0, 2.591), 2.393, 1.016, 0.112, 0.134, 0.049)
        for i in (-1, 1):
            for j in range(4):
                p.box("Flame", (-0.048 + (j - 1.5) * 0.475, i * 0.438, 2.44), (0.383, 0.036, 0.122), 0.018)
            p.box("Flame", (-0.048 + i * 1.096, 0, 2.437), (0.031, 0.472, 0.121), 0.014)
            p.rod("Burnish", (i * 1.16, -0.752, 2.315), (i * 1.16, 0.752, 2.315), 0.015, 7)
            p.ball("Gold", (i * 1.647, -0.447, 2.348), (0.086, 0.083, 0.065), 11, 6)
        p.turn("Iron", (1.396, 0, 2.337), [(0.159, 0), (0.163, 0.083), (0.092, 0.129)], 16)
        p.turn(
            "Gold",
            (1.396, 0, 2.442),
            [
                (0.205, 0.004),
                (0.197, 0.049),
                (0.148, 0.087),
                (0.135, 0.243),
                (0.118, 0.284),
                (0.082, 0.31),
                (0.032, 0.316),
            ],
            22,
        )
        p.torus("Light gold", (1.396, 0, 2.479), 0.203, 0.021, 20)
        p.ball("Gold", (1.396, 0, 2.803), 0.056, 12, 7)
        p.rod("Bronze", (-0.808, 0.014, 2.676), (0.688, 0.014, 2.676), 0.025, 9)
        for i in [-0.808, 0.688]:
            p.ball("Gold", (i, 0.014, 2.676), 0.053, 10, 6)
        p.rod("Bronze", (-0.04, 0, 2.628), (-0.04, 0, 2.733), 0.163, 14, 0.014)
        p.rod("Burnish", (-0.04, -0.094, 2.769), (-0.04, 0.094, 2.769), 0.093, 12, 0.016)
        p.rod("Gold", (-0.021, 0, 2.765), (-1.427, 0, 3.391), 0.029, 9)
        p.rod("Burnish", (-1.436, -0.05, 3.397), (-1.436, 0.05, 3.397), 0.092, 16, 0.018)
        p.torus("Gold", (-1.436, 0, 3.397), 0.086, 0.016, 16, 6, X(pi / 2))
    return vehicle


def stage():
    c.phase = 123
    colors()
    surface = lawn()
    ballast()
    rails()
    arch()
    carriage()
    six()
    bystander()
    on_bridge()
    landings()
    planting(surface)


BRIDGE_Y = 0.132
SKEW = 0.341
TOP = 3.647
SPAN = 0.754


def deck(t):
    return TOP - (TOP - 1.162) * ease((abs(t) - 0.52) / 2.72)


def bridge_lamp(p, at, s=1):
    with p.local(T(at) @ S(s)):
        p.turn("Fence", (0, 0, 0), [(0.117, 0), (0.127, 0.041), (0.091, 0.069), (0.082, 0.162), (0.145, 0.211)], 14)
        p.turn("Burnish", (0, 0, 0), [(0.097, 0.139), (0.113, 0.181), (0.154, 0.234), (0.15, 0.254)], 14)
        p.ball("Lamp", (0, 0, 0.389), (0.194, 0.194, 0.206), 20, 12)
        p.torus("Gold", (0, 0, 0.404), 0.206, 0.023, 18, 6)
        for j in range(5):
            with p.local(Z(2 * pi * j / 5)):
                p.tube(
                    "Burnish",
                    [(0.124, 0, 0.223), (0.185, 0, 0.293), (0.209, 0, 0.411), (0.194, 0, 0.48), (0.15, 0, 0.541)],
                    0.013,
                    6,
                    steps=2,
                )
        p.turn(
            "Gold",
            (0, 0, 0),
            [(0.201, 0.496), (0.207, 0.522), (0.159, 0.564), (0.094, 0.593), (0.037, 0.6), (0.039, 0.665)],
            16,
        )
        p.ball("Gold", (0, 0, 0.675), 0.047, 10, 6)


def arch():
    layer("06   •   Arch and brickwork")
    # A slight skew lets both the approach and the people at the parapet be seen.
    frame = T((B, BRIDGE_Y, GROUND)) @ Matrix(((1, -SKEW, 0, 0), (0, 1, 0, 0), (0, 0, 1, 0), (0, 0, 0, 1)))
    random.seed(248)
    with Part("Flemish bond   /   piers and coping", mx=frame) as p:
        for v in (-1, 1):
            for i in (-1, 1):
                for y, w, ht in [(1.935, 0.471, deck(1.935) - 0.43), (2.783, 0.422, deck(2.78) - 0.273)]:
                    with p.local(T((i * SPAN, v * y, 0))):
                        p.box("Sandstone", (0, 0, 0.12), (w + 0.174, w + 0.131, 0.34), 0.043, 2)
                        p.box("Sandstone", (0, 0, ht - 0.122), (w + 0.162, w + 0.132, 0.269), 0.025, 2)
                        z0 = 0.267
                        length = ht - 0.481
                        p.box("Mortar", (0, 0, z0 + 0.49 * length), (w - 0.043, w - 0.044, length), 0.01, 1)
                        count = max(3, round(length / 0.177))
                        pitch = length / count
                        for k in range(count):
                            for direction in (-1, 1):
                                with p.local(Z(k * pi / 2)):
                                    p.box(
                                        random.choice(("Terra", "Kiln", "Brick", "Clay brick", "Brick")),
                                        (direction * w / 4, 0, z0 + pitch * (k + 0.5)),
                                        (w / 2 - 0.012, w - 0.007, pitch - 0.008),
                                        0.014,
                                        1,
                                    )
    rail_top = 1.051

    def metal(p, i, thickness, height, offset, mat, half=2.807, extra=0):
        # The load-bearing girders and the rail capping follow the same sweep.
        contour = rounded(thickness, height, 0.019 if height > 0.054 else 0.011, 2)
        rows = []
        for t in np.linspace(-half, half, 53):
            slope = (deck(t + 0.012) - deck(t - 0.012)) / 0.024
            norm = sqrt(1 + slope * slope)
            rows.append(
                [
                    (i * (SPAN + extra) + du, t - dz * slope / norm, deck(t) + offset + dz / norm)
                    for du, dz in contour
                ]
            )
        p.grid(mat, rows)

    with Part("Cast iron bowstrings", mx=frame, sharp=54) as p:
        for i in (-1, 1):
            metal(p, i, 0.139, 0.332, -0.185, "Ironwork")
            metal(p, i, 0.204, 0.079, -0.361, "Fence")
            metal(p, i, 0.196, 0.078, -0.026, "Enamel")
            metal(p, i, 0.031, 0.03, -0.322, "Patina", extra=0.103)
            for j in np.linspace(-2.664, 2.664, 19):
                p.ball("Burnish", (i * (SPAN + 0.074), j, deck(j) - 0.184), (0.026, 0.036, 0.036), 8, 5)
        for j in [-2.76, -1.935, -1.126, 0, 1.126, 1.935, 2.76]:
            p.box("Fence", (0, j, deck(j) - 0.21), (SPAN * 2, 0.124, 0.173), 0.017, 2)
            for i in (-1, 1):
                p.box("Ironwork", (i * 0.68, j, deck(j) - 0.277), (0.207, 0.139, 0.223), 0.013, 1)
    with Part("Cambered wooden steps", mx=frame) as p:
        p.box("Oak", (0, 0, TOP - 0.082), (1.432, 1.168, 0.127), 0.026)
        for j in range(-2, 3):
            p.box(
                ("Honey", "Oak", "Oak", "Bough", "Oak")[j + 2],
                (0, j * 0.231, TOP - 0.014),
                (1.431, 0.227, 0.059),
                0.016,
                2,
            )
        for v in (-1, 1):
            n = 10
            step = (2.798 - 0.58) / n
            for j in range(n):
                a = 0.581 + j * step
                b = a + step
                z = deck(a)
                dz = max(0.065, z - deck(b) + 0.052)
                p.box("Bough", (0, v * (a + b) * 0.5, z - 0.5 * dz - 0.024), (1.413, step + 0.008, dz), 0.01, 1)
                p.box(
                    ("Oak", "Honey", "Oak")[j % 3],
                    (0, v * (a + b) * 0.5, z - 0.009),
                    (1.453, step + 0.021, 0.071),
                    0.019,
                    2,
                )

    layer("07   •   The parapet")
    with Part("Open lattice and brass finials", mx=frame) as p:
        for i in (-1, 1):
            metal(p, i, 0.119, 0.092, rail_top, "Enamel")
            metal(p, i, 0.136, 0.026, rail_top + 0.051, "Patina")
            metal(p, i, 0.102, 0.074, 0.169, "Ironwork")
            posts = [-2.77, -1.566, 0, 1.566, 2.77]
            for y in posts:
                z = deck(y)
                p.box("Fence", (i * SPAN, y, z + 0.478), (0.132, 0.137, 1.196), 0.02, 2)
                p.box("Enamel", (i * SPAN, y, z + 0.128), (0.18, 0.18, 0.234), 0.02, 2)
                p.box("Ironwork", (i * SPAN, y, z + 1.052), (0.21, 0.203, 0.126), 0.019, 2)
                p.box("Patina", (i * SPAN, y, z + 1.123), (0.164, 0.165, 0.036), 0.012, 2)
                if abs(y) != 2.77:
                    p.ball("Gold", (i * SPAN, y, z + 1.205), 0.082, 12, 7)
            for a, b in zip(posts, posts[1:]):
                for j in range(2):
                    lo, hi = a + (b - a) * 0.5 * j, a + (b - a) * 0.5 * (j + 1)
                    mid = (lo + hi) / 2
                    if j:
                        p.box("Enamel", (i * SPAN, lo, deck(lo) + 0.572), (0.06, 0.051, 0.9), 0.014)
                    for v in (-1, 1):
                        p.tube(
                            "Enamel",
                            [
                                (i * (SPAN + v * 0.024), t, deck(t) + 0.607 + 0.382 * v * u)
                                for t, u in zip(np.linspace(lo, hi, 5), np.linspace(-1, 1, 5))
                            ],
                            0.035,
                            7,
                        )
                    p.ball("Burnish", (i * (SPAN + 0.044), mid, deck(mid) + 0.615), (0.031, 0.058, 0.063), 9, 6)
    with Part("Bridge lanterns") as p:
        for i in (-1, 1):
            for y in (-2.77, 2.77):
                bridge_lamp(p, (B + i * SPAN - SKEW * y, BRIDGE_Y + y, GROUND + deck(y) + 1.127), 1.05)


def six():
    layer("20   •   Five on the main line")
    clothes = [
        ("Sky coat", "Blue", "Hazel", "Peach", "comb", "Tweed"),
        ("Kiwi coat", "Olive", "Ebony", "Golden", "crop", "Shoe"),
        ("Rose coat", "Claret", "Dark hair", "Chestnut", "bun", "Sole"),
        ("Indigo coat", "Navy", "Ash", "Golden", "bald", "Flannel"),
        ("Russet coat", "Varnish", "Curls", "Skin", "wavy", "Tweed"),
        ("Russet coat", "Scarf", "Ebony", "Peach", "comb", "Tweed"),
    ]
    for k, (coat, trim, hair, skin, style, pants) in enumerate(clothes):
        if k == 5:
            layer("21   •   One on the siding")
        x = (3.395 + 0.824 * k) if k < 5 else 5.484
        y = TRACK if k < 5 else DIVERGE
        size = (0.553, 0.543, 0.55, 0.579, 0.54, 0.591)[k]
        base = (x, y - size * 1.868, RAIL + 0.331 * size)
        parent = pivot("Main line 0" + str(k + 1) if k < 5 else "On the siding", c.root, base, X(-pi / 2), size)
        with Part("Coat   /   " + coat, parent, sharp=55) as p:
            for sign in (-1, 1):
                with p.local(T((0.224 * sign, 0, 0)) @ Z(0.064 * sign)):
                    p.loft(
                        pants,
                        [
                            (0.18, 0.173, 0.166),
                            (0.236, 0.19, 0.21),
                            (0.69, 0.186, 0.227, 0, -0.052),
                            (1.004, 0.213, 0.257, 0, -0.041),
                            (1.446, 0.243, 0.28),
                        ],
                        11,
                        0.797,
                        2,
                    )
                    p.loft(
                        "Shoe",
                        [
                            (0.012, 0.173, 0.315, 0, -0.132),
                            (0.103, 0.19, 0.314, 0, -0.12),
                            (0.184, 0.174, 0.272, 0, -0.087),
                            (0.251, 0.166, 0.207, 0, -0.027),
                            (0.286, 0.157, 0.177),
                        ],
                        12,
                        0.761,
                        2,
                    )
                    p.loft(
                        "Sole",
                        [
                            (0, 0.171, 0.309, 0, -0.128),
                            (0.04, 0.187, 0.331, 0, -0.129),
                            (0.067, 0.172, 0.328, 0, -0.125),
                        ],
                        13,
                        0.772,
                    )
                    p.torus(trim, (0, 0, 0.326), (0.18, 0.204), 0.028, 12, 5)
            p.loft(
                coat,
                [
                    (1.092, 0.438, 0.319),
                    (1.121, 0.521, 0.384),
                    (1.221, 0.542, 0.404),
                    (1.739, 0.497, 0.391),
                    (2.186, 0.478, 0.378),
                    (2.382, 0.491, 0.372),
                    (2.555, 0.391, 0.273),
                    (2.665, 0.217, 0.224),
                ],
                16,
                0.86,
                2,
            )
            p.torus(trim, (0, 0, 1.199), (0.526, 0.399), 0.034, 18, 6)
            p.rod(skin, (0, 0, 2.543), (0, 0, 2.896), 0.182, 12)
            for i in (-1, 1):
                with p.local(S((i, 1, 1))):
                    p.tube(
                        coat,
                        [
                            (0.354, 0, 2.526, 0.095),
                            (0.464, 0, 2.335, 0.173),
                            (0.541, 0.026, 2.066, 0.15),
                            (0.559, -0.015, 1.756, 0.159),
                            (0.574, -0.044, 1.396, 0.133),
                        ],
                        n=10,
                        steps=2,
                    )
                    p.rod(trim, (0.574, -0.041, 1.49), (0.573, -0.037, 1.378), 0.145, 10, 0.02)
                    p.ball(skin, (0.57, -0.07, 1.26), (0.11, 0.139, 0.166), 10, 6)
                    p.ball(skin, (0.58, -0.195, 1.339), (0.066, 0.058, 0.081), 8, 5)
                    p.tube(
                        "Silk",
                        [
                            (0.21, -0.098, 2.659, 0.046),
                            (0.206, -0.219, 2.614, 0.081),
                            (0.063, -0.316, 2.478, 0.029),
                        ],
                        n=8,
                    )
            for h in (1.413, 1.637, 2.166, 2.366):
                p.ball("Burnish", (0, -0.381, h), 0.039, 8, 5)
        figures.features(
            parent,
            skin,
            hair,
            style,
            ("pensive", "calm", "pensive", "rest", "calm", "pensive")[k],
            glance=(-7, 8, -5, 10, 5, -8)[k],
            tilt=(23, 20, 24, 15, 25, 27)[k],
            seed=k,
        )
        with Part("Twisted cord", parent, sharp=66) as p:
            for j, z in enumerate((0.536, 1.764, 2.012)):
                a, b = (0.427, 0.224) if not j else (0.717, 0.414)
                with p.local(T((0, -0.032 if not j else 0, z)) @ Y(0.056 if j == 1 else -0.06)):
                    p.torus("Rope" if j != 1 else "Coir", (0, 0, 0), (a, b), 0.063, 28, 6)
                    for v in (-1, 1):
                        # Strand relief across the lit face, with the knots behind.
                        curve = []
                        for t in np.linspace(pi, 2 * pi, 53):
                            r = 0.043 * sin(18 * t + v * pi / 2)
                            curve.append(((a + r) * cos(t), (b + r) * sin(t), 0.042 * cos(18 * t + v * pi / 2)))
                        p.tube("Twine" if v == 1 else "Rope", curve, 0.029, 5)
            p.ball("Rope", (0, 0.396, 1.907), 0.124, 8, 5)


def bystander():
    layer("14   •   The switch")
    sx, sy = 2.215, 1.497
    foot = GROUND + 0.032
    # The switch is linked to the throw rod beside the blades.
    with Part("Switch gear   /   quadrant and counterweight", mx=T((sx, sy, foot))) as p:
        p.box("Iron", (0, 0, 0.067), (0.755, 0.553, 0.131), 0.038)
        p.box("Sealing wax", (0, 0, 0.143), (0.712, 0.507, 0.093), 0.034)
        p.rod("Steel", (-0.812, 0.084, 0.122), (-0.079, 0.084, 0.122), 0.049, 9)
        p.box("Burnish", (-0.775, 0.082, 0.121), (0.121, 0.163, 0.134), 0.023)
        p.rod("Iron", (-0.789, 0.109, 0.104), (-0.789, 0.094, -0.034), 0.044, 8)
        for i in (-1, 1):
            for j in (-1, 1):
                p.rod("Gold", (i * 0.287, j * 0.174, 0.181), (i * 0.287, j * 0.174, 0.239), 0.037, 6)
            p.relief(
                "Cherry",
                [(-0.236, 0.18), (0.238, 0.18), (0.134, 0.532), (0.09, 0.578), (-0.091, 0.578), (-0.144, 0.533)],
                0.089,
                0.019,
                T((0, i * 0.133, 0)),
            )
        angle = np.linspace(-0.08, pi + 0.08, 22)
        p.relief(
            "Cab",
            [(0.363 * cos(a), 0.466 + 0.375 * sin(a)) for a in angle]
            + [(0.253 * cos(a), 0.466 + 0.265 * sin(a)) for a in angle[::-1]],
            0.117,
            0.019,
            T((0, 0.128, 0)),
        )
        for a in angle[2:-2:2]:
            p.rod(
                "Burnish",
                (0.297 * cos(a), 0.062, 0.466 + 0.304 * sin(a)),
                (0.348 * cos(a), 0.062, 0.466 + 0.352 * sin(a)),
                0.009,
                6,
            )
        p.rod("Burnish", (0, -0.26, 0.481), (0, 0.201, 0.481), 0.09, 14, 0.012)
        p.rod("Gold", (0, -0.283, 0.481), (0, -0.257, 0.481), 0.055, 8)
        with p.local(T((0, 0, 0.469)) @ Y(0.172)):
            p.rod("Cab", (0, 0, -0.07), (0, 0, 0.896), 0.068, 12, 0.016, 0.053)
            p.rod("Cherry", (0, 0, 0.631), (0, 0, 1.074), 0.067, 12, 0.008, 0.064)
            for z in [0.201, 0.625, 0.992]:
                p.torus("Gold", (0, 0, z), 0.071, 0.012, 12, 5)
            p.ball("Signal", (0, 0, 1.08), 0.152, 20, 12)
    aim = V((sx + sin(0.172) * 1.08, sy, foot + 0.469 + 1.08 * cos(0.172)))
    man = pivot("A choice at the points", c.root, (1.341, 1.925, GROUND + 0.041), Z(rad(12)), 0.561)
    figures.suit(man, "Teal", "Petrol", skin="Skin", shoe="Shoe")
    face = figures.features(man, "Skin", "Dark hair", "comb", "pensive", seed=1)
    looks = [
        (0, (11, 0, -55)),
        (2.48, (15, -3, -61)),
        (3.51, (12, 0, 43)),
        (4.06, (14, 0, 52)),
        (4.88, (19, 3, 24)),
        (5.84, (14, 3, 28)),
        (7.19, (11, -2, 51)),
        (9.73, (13, 2, 45)),
        (10.44, (8, 1, 39)),
        (12.41, (10, 0, -58)),
        (14, (11, 0, -55)),
    ]
    animate(face, lambda t: np.radians(keys(t, looks)), step=2)
    with Part("At his side", man) as p:
        figures.arm(p, "Teal", (-0.393, 0, 2.394), (-0.605, -0.003, 1.871), (-0.597, -0.237, 1.391))
        figures.hand(p, (-0.573, -0.278, 1.268), X(1.234), "Skin", -1)
    shoulder = V((0.451, 0.011, 2.377))
    target = man.matrix_basis.inverted_safe() @ aim - shoulder
    length = target.length - 0.501
    arm = pivot("A hand reaches out", man, shoulder)
    with Part("Outstretched hand", arm) as p:
        p.ball("Teal", (0, 0, 0), 0.184, 13, 8)
        p.tube(
            "Teal",
            [
                (0, 0, 0.016, 0.172),
                (0.052, 0.033, -0.272, 0.184),
                (0.089, 0.088, -length * 0.552, 0.164),
                (0.043, 0.055, -length * 0.781, 0.168),
                (0, 0, -length + 0.16, 0.155),
            ],
            n=13,
            steps=3,
        )
        figures.cuff(p, "Teal", (0, 0, -length + 0.153), (0, 0, -1))
        figures.hand(p, (0, 0, -length), X(pi / 2) @ Y(0.486), "Skin", 1, True)
    angle = atan2(target.y, target.x)
    phi = math.acos(-target.z / target.length)

    def reach(t):
        u = between(t, 1.85, 5.84) * (1 - between(t, 10.336, 12.88))
        return (0, -0.146 - u * (phi - 0.146) + 0.022 * sin(4 * pi * t) * u, mix(-0.301, angle, u))

    animate(arm, reach, step=2)


def on_bridge():
    layer("15   •   At the rail")

    def standing(label, u, t, angle, size):
        return pivot(label, c.root, (B + u - SKEW * t, BRIDGE_Y + t, GROUND + TOP + 0.018), Z(rad(angle)), size)

    man = standing("The stranger", -0.287, 0.194, -71, 0.54)
    figures.suit(man, "Ochre", "Mustard", skin="Peach", width=1.401, bow=True)
    face = figures.features(man, "Peach", "Ash", "bowler", "calm", full=1.103, seed=4)
    animate(face, lambda t: (rad(14 + 4 * sin(t * pi / 3.5)), 0, rad(19 + 10 * cos(t * pi / 7))), step=4)
    with Part("Hands on the rail", man) as p:
        for i in (-1, 1):
            figures.arm(
                p,
                "Ochre",
                (i * 0.523, -0.047, 2.374),
                (i * 0.639, -0.462, 2.12),
                (i * 0.566, -0.737, 2.205),
                wide=1.121,
            )
            figures.hand(p, (i * 0.538, -0.867, 2.145), X(0.415), "Peach", i, True)
    woman = standing("The other bystander", 0.431, -0.116, -68, 0.485)
    figures.suit(woman, "Claret", "Plum", skin="Golden", trousers="Flannel")
    worry = figures.features(woman, "Golden", "Hazel", "bun", "pensive", seed=5)
    looks = [
        (0, (9, 2, 24)),
        (2.937, (14, -2, 13)),
        (5.651, (4, -2, 3)),
        (7.1, (5, 2, 7)),
        (9.271, (8, 1, 11)),
        (10.51, (6, 3, 10)),
        (12, (14, 1, 25)),
        (14, (9, 2, 24)),
    ]
    animate(worry, lambda t: np.radians(keys(t, looks)), step=3)
    for i in [-1, 1]:
        elbow = pivot("Hesitation", woman, (i * 0.446, 0, 2.366))
        with Part("Open hand", elbow) as p:
            p.tube(
                "Claret",
                [
                    (0, 0, 0.108, 0.079),
                    (0.016 * i, 0, 0.003, 0.165),
                    (0.121 * i, -0.017, -0.368, 0.17),
                    (0.152 * i, -0.168, -0.726, 0.162),
                    (0.123 * i, -0.186, -0.821, 0.139),
                ],
                n=12,
                steps=3,
            )
            figures.cuff(p, "Plum", (i * 0.132, -0.182, -0.813), (0, -0.133, -0.991))
            figures.hand(p, (i * 0.124, -0.212, -0.962), X(1.536) @ Y(i * 0.278), "Golden", i)

        def gesture(t, side=i):
            f = between(t, 2.89 + i * 0.176, 5.396 + i * 0.143) * (1 - between(t, 10.491, 12.751))
            return (
                -0.137 - f * (1.36 + 0.093 * side + 0.012 * sin(3.59 * t)),
                side * (-0.023 - 0.071 * f),
                0.043 * f,
            )

        animate(elbow, gesture, step=2)


def landings():
    layer("08   •   The approaches")
    height = deck(2.78)
    for v in (-1, 1):
        frame = T((B - SKEW * v * 2.78, BRIDGE_Y + v * 2.78, GROUND)) @ S((1, v, 1))
        if v > 0:
            frame = frame @ S((-1, 1, 1))
        with Part("Landing   /   brick and limestone", mx=frame) as p:
            p.box("Sandstone", (0, 0.647, height - 0.115), (1.916, 1.479, 0.251), 0.037)
            for j in (-1, 1):
                with p.local(T((j * SPAN, 1.124, 0))):
                    p.box("Sandstone", (0, 0, 0.091), (0.516, 0.494, 0.311), 0.037)
                    p.box("Mortar", (0, 0, height / 2), (0.376, 0.376, height - 0.241), 0.02)
                    n = 5
                    pitch = (height - 0.439) / n
                    for k in range(n):
                        with p.local(Z(k * pi / 2)):
                            for i in (-1, 1):
                                p.box(
                                    random.choice(("Brick", "Terra", "Clay brick")),
                                    (i * 0.102, 0, 0.234 + pitch * (k + 0.5)),
                                    (0.198, 0.413, pitch - 0.012),
                                    0.019,
                                    1,
                                )
            p.box("Kiln", (0, 0.478, height - 0.186), (1.31, 0.904, 0.128), 0.012)
            # Arch cut through the two forward piers.
            p.relief(
                "Sandstone",
                [(0.485 * cos(a), 0.717 + 0.392 * sin(a)) for a in np.linspace(0, pi, 18)]
                + [(0.7 * cos(a), 0.717 + 0.568 * sin(a)) for a in np.linspace(pi, 0, 18)],
                0.188,
                0.012,
                T((0, 1.155, 0)),
            )
            p.box("Sandstone", (0, 1.264, 1.128), (0.124, 0.09, 0.236), 0.024)
            for j in range(6):
                z = (height - 0.077) * (1 - (j + 0.036) / 6)
                p.box("Mortar", (-1.023 - j * 0.232, 0.591, 0.5 * z), (0.244, 1.101, z), 0.012, 1)
                for k in range(6 - j):
                    pitch = z / (6 - j)
                    p.box(
                        "Brick" if (k + j) % 2 else "Terra",
                        (-1.023 - j * 0.232, 0.591, (k + 0.5) * pitch),
                        (0.222, 1.166, pitch - 0.012),
                        0.014,
                        1,
                    )
                p.box("Sandstone", (-1.023 - j * 0.232, 0.591, z), (0.266, 1.248, 0.103), 0.015, 2)
            p.box("Sandstone", (-2.411, 0.591, 0.071), (0.334, 1.405, 0.236), 0.034)
        with Part("Balustrade and return stair", mx=frame) as p:

            def post(x, y, z, h, large=False):
                p.box("Ironwork", (x, y, z + h * 0.47), (0.121, 0.126, h), 0.015, 2)
                p.box("Patina", (x, y, z + h), (0.156, 0.165, 0.069), 0.016, 2)
                p.ball("Gold", (x, y, z + h + 0.103), 0.092 if large else 0.068, 11, 7)

            for j in (-1, 1):
                post(j * SPAN, 1.156, height, 0.97, True)
            for x1, y1, x2, y2 in [(-SPAN, 1.156, SPAN, 1.156), (SPAN, 0, SPAN, 1.156)]:
                for z, r in [(0.161, 0.036), (0.933, 0.06)]:
                    p.rod("Enamel", (x1, y1, height + z), (x2, y2, height + z), r, 8)
                for j in range(2):
                    for sign in (-1, 1):
                        a = 0.5 * j
                        b = 0.5 * (j + 1)
                        p.rod(
                            "Ironwork",
                            (mix(x1, x2, a), mix(y1, y2, a), height + 0.552 + sign * 0.376),
                            (mix(x1, x2, b), mix(y1, y2, b), height + 0.552 - sign * 0.376),
                            0.036,
                            7,
                        )
                    p.ball("Gold", (mix(x1, x2, a + 0.25), mix(y1, y2, a + 0.25), height + 0.552), 0.046, 9, 6)
            for y in (0, 1.156):
                post(-2.41, y, 0.149, 0.91)
                for k in range(1, 6):
                    t = k / 6
                    z = mix(height, 0.149, t)
                    x = mix(-SPAN, -2.41, t)
                    p.rod("Ironwork", (x, y, z - 0.084), (x, y, z + 0.939), 0.033, 7)
                p.rod("Enamel", (-SPAN, y, height + 0.96), (-2.41, y, 1.049), 0.058, 9)
                p.rod("Patina", (-SPAN, y, height + 1.001), (-2.41, y, 1.099), 0.029, 8)


def planting(surface):
    layer("09   •   Trees and wildflowers")
    random.seed(52)

    def tree(name, x, y, size):
        with Part(name, mx=T(surface(x, y)) @ S(size), sharp=64) as p:
            p.tube(
                "Bark",
                [
                    (0, 0, -0.086, 0.272),
                    (0.017, 0.03, 0.221, 0.167),
                    (-0.038, 0, 0.741, 0.128),
                    (0.084, 0, 1.332, 0.094),
                    (0.036, 0.023, 2.109, 0.036),
                ],
                n=12,
                steps=3,
            )
            for j in range(5):
                with p.local(Z(j * 2.399)):
                    p.tube(
                        "Bark",
                        [(0.118, 0, 0.325, 0.056), (0.211, 0, 0.118, 0.083), (0.422, 0.048, -0.061, 0.014)],
                        n=8,
                        steps=3,
                    )
                    p.tube(
                        "Bough",
                        [
                            (0, 0, 0.667 + 0.07 * (j % 3), 0.117),
                            (0.284, 0, 1.047 + 0.046 * j, 0.103),
                            (0.517, 0, 1.476, 0.073),
                            (0.548, 0, 1.905, 0.021),
                        ],
                        n=10,
                        steps=3,
                    )
            p.ball("Olive", (-0.087, 0, 1.822), (0.811, 0.794, 0.691), 16, 9)
            for j in range(14):
                a = j * 2.4
                d = 0.688 - 0.039 * max(0, j - 6)
                h = 1.528 + j * 0.066
                r = random.uniform(0.397, 0.571)
                p.ball(
                    random.choice(("Tree", "Hedge", "Olive", "Canopy")),
                    (d * cos(a), d * sin(a), h),
                    (r * 1.119, r, r * 1.099),
                    13,
                    9,
                    X(a),
                    0.954,
                )
            p.ball("Tree", (0.061, 0.078, 2.427), (0.539, 0.534, 0.541), 14, 9)

    tree("Elm   /   on the hill", 4.622, 3.268, 1.216)
    tree("Ash   /   by the line", -6.688, 2.689, 0.676)
    with Part("Thorn and privet") as p:
        for x, y, r in [
            (-5.629, 3.11, 0.574),
            (-6.781, 2.201, 0.478),
            (-4.204, 3.736, 0.47),
            (-3.352, 3.63, 0.426),
            (0.901, 3.993, 0.434),
            (2.919, 3.704, 0.422),
            (3.353, 3.676, 0.34),
            (5.497, 3.108, 0.53),
            (6.326, 2.787, 0.562),
            (-4.283, -3.268, 0.559),
            (-4.882, -3.356, 0.419),
            (-0.234, -4.098, 0.321),
            (0.656, -3.611, 0.257),
            (1.092, -3.77, 0.292),
            (1.567, -3.875, 0.378),
        ]:
            plants.round_bush(p, surface(x, y), r, ("Hedge", "Olive", "Moss"), 6, 0.955)
    with Part("Small flowers and blades of grass") as p:
        for x, y, h, n in [
            (-6.416, -2.487, 0.721, 3),
            (-5.782, -2.652, 0.552, 2),
            (-3.77, -3.536, 0.524, 3),
            (-2.675, -1.328, 0.326, 2),
            (1.175, -3.794, 0.615, 3),
            (2.449, -3.503, 0.48, 2),
            (2.786, -4.11, 0.297, 1),
            (6.954, -1.151, 0.446, 2),
            (6.439, 2.186, 0.63, 3),
            (5.397, 2.519, 0.37, 2),
            (2.867, 2.703, 0.493, 2),
            (-0.034, 2.611, 0.623, 2),
            (-5.816, 2.283, 0.585, 2),
            (-6.991, 1.742, 0.395, 2),
        ]:
            plants.meadow(p, surface(x, y), h, n)
        for x, y, h in [
            (-6.216, -2.521, 0.46),
            (-5.317, -3.089, 0.326),
            (-3.14, -2.76, 0.368),
            (-2.595, -1.777, 0.447),
            (-2.988, -1.362, 0.306),
            (-1.118, -4.221, 0.283),
            (0.34, -3.987, 0.26),
            (1.111, -2.655, 0.434),
            (1.841, -3.08, 0.395),
            (2.777, -3.71, 0.353),
            (3.181, -3.917, 0.274),
            (6.912, -1.089, 0.452),
            (4.719, -1.154, 0.284),
            (5.968, -1.126, 0.298),
            (-6.711, 1.855, 0.333),
            (-5.17, 2.744, 0.377),
            (-3.583, 1.88, 0.425),
            (0.414, 2.339, 0.564),
            (2.934, 1.831, 0.376),
            (5.84, 2.224, 0.463),
            (6.74, 2.036, 0.412),
            (3.788, 3.228, 0.449),
        ]:
            plants.sprig(p, surface(x, y), h, 6, True)
        for x, y, h in [
            (-6.7, -2.27, 0.337),
            (-4.56, -2.072, 0.275),
            (-4.33, -2.143, 0.266),
            (-3.731, -2.65, 0.368),
            (-2.639, -2.217, 0.423),
            (-0.312, -4.223, 0.229),
            (0.933, -3.686, 0.381),
            (1.943, -3.974, 0.249),
            (2.395, -3.971, 0.273),
            (6.587, -1.019, 0.292),
            (3.808, 2.27, 0.294),
            (-4.322, 2.665, 0.451),
        ]:
            plants.sprig(p, surface(x, y), h, 5)
        for x, y, r in [
            (-5.583, -2.655, 0.14),
            (-5.364, -2.493, 0.094),
            (-2.824, -1.522, 0.146),
            (-3.29, -2.365, 0.074),
            (-3.583, -3.449, 0.116),
            (0.767, -3.98, 0.125),
            (1.889, -2.387, 0.121),
            (2.213, -3.155, 0.123),
            (6.462, -1.144, 0.092),
            (4.478, -1.178, 0.095),
            (3.681, 2.716, 0.18),
            (2.583, 2.113, 0.145),
            (5.149, 2.201, 0.177),
            (5.969, 2.382, 0.166),
            (6.938, 1.824, 0.115),
            (-6.217, 2.127, 0.11),
            (-5.338, 2.443, 0.148),
            (-0.171, 2.004, 0.121),
        ]:
            plants.pebble(p, surface(x, y), r, "Granite", 1.29)
