"""Handmade planting for the pond and the railway cutting."""

import random
from math import cos, pi, sin, sqrt

import numpy as np

from clay import S, T, X, Y, Z, joins


def sprig(p, at, h, n=6, dry=False):
    with p.local(T(at) @ Z(random.uniform(0, 2 * pi)) @ S(h)):
        for j in range(n):
            with p.local(Z(j * 2.4)):
                u = random.uniform(0.56, 1.16)
                r = 0.19 + 0.56 * j / n
                tip = (r * u, random.uniform(-0.13, 0.13), u * (1.11 - 0.48 * j / n))
                mat = random.choice(
                    ("Olive tip", "Grass", "Lawn") if dry else ("Olive", "Olive tip", "Reed", "New leaf")
                )
                p.leaf(
                    mat,
                    (0.05, 0, -0.14),
                    tip,
                    0.083 + random.random() * 0.041,
                    (-r * 0.205, 0.067, 0.114),
                    (0, 1, 0),
                    0.52,
                    6,
                    4,
                )


def posy(p, at, r, petal="Butter", center="Pollen", tilt=1, n=5):
    with p.local(T(at) @ X(tilt) @ S(r)):
        for j in range(n):
            with p.local(Z(j * 2 * pi / n)):
                p.ball(petal, (0, 0.565, 0.06), (0.343, 0.487, 0.203), 8, 5, X(0.27))
        p.ball(center, (0, 0, 0.17), (0.315, 0.315, 0.259), 9, 6)


def meadow(p, at, h, flowers=3):
    with p.local(T(at) @ S(h)):
        sprig(p, (0, 0, 0), 0.66, 6, True)
        for j in range(flowers):
            x = 0.235 * sin(2.4 * j + 0.22)
            y = 0.18 * cos(2.4 * j + 0.22)
            z = random.uniform(0.68, 0.97) + 0.085 * (j == 0)
            p.tube("Fern", [(0, 0, -0.057, 0.038), (0.54 * x, 0.4 * y, 0.54 * z, 0.026), (x, y, z, 0.022)], n=6)
            with p.local(T((x, y, z)) @ Z(x * 3)):
                posy(
                    p,
                    (0, 0, 0),
                    random.uniform(0.158, 0.204),
                    random.choice(("Butter", "Marigold")),
                    tilt=0.85 + random.random() * 0.45,
                )


def round_bush(p, at, r, plants=("Hedge", "Moss", "Olive"), count=8, squash=0.88):
    with p.local(T(at) @ S(r)):
        p.ball(plants[0], (0, 0, 0.13), (0.8, 0.7, 0.747 * squash), 12, 7)
        for j in range(count):
            a = j * 2.4
            b = random.uniform(0.2, 1.38)
            length = random.uniform(0.36, 0.56)
            d = (length, length * 0.92, squash * length)
            pos = (0.542 * cos(a) * sin(b), 0.541 * sin(a) * sin(b), (0.55 * cos(b) + 0.082) * squash)
            p.ball(random.choice(plants), pos, d, 10, 6, Z(a) @ Y(0.2))


def pebble(p, at, r, mat=None, d=1):
    mat = mat or random.choice(("Sandstone", "Pebble", "Granite", "Shale"))
    p.ball(
        mat,
        at,
        (r * d, r * random.uniform(0.74, 1.11), r * random.uniform(0.57, 0.92)),
        10,
        6,
        Z(random.uniform(0, pi)) @ X(random.uniform(-0.45, 0.45)),
        0.81,
    )


def cattail(p, x, y, z, h):
    with p.local(T((x, y, z)) @ S(h)):
        for i in range(8):
            a = 2.4 * i
            with p.local(Z(a)):
                t = random.uniform(0.44, 0.78)
                u = 0.164 + 0.056 * (i % 4)
                p.leaf(
                    random.choice(("Olive tip", "Sage", "Grass", "Reed")),
                    (0.04, 0, -0.089),
                    (u, 0, t),
                    0.042,
                    (-u * 0.31, 0, 0.098),
                    (0, 1, 0),
                    0.41,
                    7,
                    6,
                )
        for j in range(2):
            v = (-1) ** j
            at = (v * 0.1, -j * 0.061, 0.81 - 0.14 * j)
            p.tube(
                "Bough",
                [(v * 0.051, 0.031, -0.08, 0.015), (v * 0.064, 0.01, 0.39, 0.012), (*at, 0.01)],
                n=6,
                steps=2,
            )
            with p.local(T(at) @ Y(0.142 * v)):
                p.rod("Oak", (0, 0, -0.035), (0, 0, 0.283), 0.009, 7)
                p.turn(
                    "Bough",
                    (0, 0, 0),
                    [
                        (0.018, -0.006),
                        (0.044, 0.02),
                        (0.048, 0.082),
                        (0.045, 0.173),
                        (0.04, 0.212),
                        (0.027, 0.233),
                        (0.01, 0.239),
                    ],
                    10,
                )


def waterflower(p, x, y, z, s):
    with p.local(T((x, y, z)) @ S(s)):
        for j in range(3):
            n = 10 - j * 2
            for i in range(n):
                with p.local(Z(i * 2 * pi / n + 0.45 * j)):
                    h = 0.455 + j * 0.224 + random.uniform(-0.076, 0.077)
                    d = 0.99 - 0.295 * j
                    path = [
                        (0, 0.065, 0.02, 0.046, 0.051),
                        (0, 0.41 * d, h * 0.27, 0.226 - 0.03 * j, 0.103),
                        (0, 0.719 * d, h * 0.59, 0.246 - 0.03 * j, 0.083),
                        (0, 0.902 * d, h * 0.87, 0.146 - 0.02 * j, 0.057),
                        (0, d, h, 0.013, 0.021),
                    ]
                    p.tube(("Coral", "Lotus", "Milk")[j], path, n=8, side=(1, 0, 0), steps=2)
        for j in range(12):
            a = 2.4 * j
            d = 0.263 * sqrt(j / 12)
            p.ball("Butter", (cos(a) * d, sin(a) * d, 0.562), (0.064, 0.064, 0.206), 8, 5, Z(a) @ Y(0.19))


def lily(p, x, y, z, r, a=0):
    with p.local(T((x, y, z)) @ Z(a) @ S(r)):
        n = 29
        ang = np.linspace(0.19, 2 * pi - 0.19, n)
        path = [[0, 0, 0.037]]
        for t in ang:
            path.append(
                [cos(t) * (1 + 0.028 * sin(3 * t)), 0.93 * sin(t), 0.044 * sin(2 * t) + 0.036 * cos(3 * t) + 0.057]
            )
        border = [(0.032 * x, 0.032 * y, 0.043) for x, y, v in path] + []
        pts = [(x, y, h - 0.085) for x, y, h in path] + [tuple(pt) for pt in path] + border
        k = n + 1
        faces = joins(k, 3, False, False) + [tuple(reversed(range(k))), tuple(range(2 * k, 3 * k))]
        p.add(random.choice(("Pad", "Jade")), pts, faces)
        for t in ang[4:-2:5]:
            p.tube(
                "Olive tip",
                [
                    (0, 0, 0.054, 0.012),
                    (0.62 * cos(t), 0.62 * 0.93 * sin(t), 0.063 + 0.03 * sin(t * 2) + 0.021 * cos(3 * t), 0.009),
                    (0.956 * cos(t), 0.934 * 0.93 * sin(t), 0.058 + 0.045 * sin(2 * t) + 0.038 * cos(3 * t), 0.003),
                ],
                n=5,
            )


def rose_bush(p, x, y, z, r, count=4, petals=("Marigold", "Butter")):
    with p.local(T((x, y, z)) @ S(r)):
        p.ball("Fern", (0, 0, 0.24), (0.81, 0.653, 0.675), 12, 7)
        for i in range(42):
            with p.local(Z(i * 2.399)):
                t = i / 42
                u = sqrt(1 - t * t)
                p.leaf(
                    random.choice(("Fern", "Reed", "Hedge", "Sage")),
                    (0.42 * u, 0, 0.22 + 0.46 * t),
                    (1.05 * u + 0.08, 0.022, 0.246 + 0.829 * t),
                    0.147,
                    (0.02, 0.041, 0.198),
                    (0, 1, 0),
                    0.51,
                    6,
                    5,
                )
        for j in range(count):
            a = pi * (0.05 + 0.81 * (j + 0.46) / count)
            h = 0.51 + 0.25 * (j % 2)
            x = 0.99 * cos(a)
            y = -0.95 * sin(a) * (1 - 0.53 * h)
            with p.local(T((x, y, h)) @ Z(0.76 * (pi / 2 - a)) @ X(0.69 + 0.4 * (1 - j % 2)) @ S(0.27)):
                if petals[0] == "Rose":
                    posy(p, (0, 0, 0), 1.0, random.choice(petals), tilt=0, n=6)
                else:
                    # Three overlapping whorls spiral up from the calyx.
                    for k in range(10):
                        with p.local(Z(k * 2.401)):
                            r = 1 - k * 0.079
                            p.ball(
                                petals[k % 2],
                                (0, 0.618 * r, 0.14 + 0.05 * k),
                                (0.52 * r, 0.312 * r, 0.335 * r),
                                10,
                                6,
                                X(-0.42),
                            )
                    p.ball("Butter", (0, 0, 0.62), (0.235, 0.235, 0.206), 9, 5)
