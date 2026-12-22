"""Organic forms for the outdoor sets, all built in 3D."""

from math import cos, exp, pi, sin, tau
from random import choice, uniform

from mathutils import Vector

from studio import ball, mesh, painted_surface, profile, rgb, rod, spline, surface, tube


def pebble(color, x, y, z, a, b=None, c=None, rough=0.09, level=2):
    """Rounded, slightly irregular stone or crown. Displace before rotating."""
    ob = ball(color, x, y, z, a, b, c, level)
    phase = uniform(-pi, pi)
    for point in ob.data.vertices:
        u, v, w = point.co.x / a, point.co.y / (b or a), point.co.z / (c or a)
        point.co *= 1 + rough * (0.56 * sin(3 * u + phase) * cos(4 * w) + 0.44 * sin(5 * v + 2 * w - phase))
    ob.rotation_euler.z = phase
    return ob


def cloud(x, y, z, w, color="fff3ea"):
    # A continuous envelope over soft lobes, with a nearly level base.
    def section(u, v):
        t = 2 * u - 1
        edge = max(0.002, (1 - t * t) ** 0.5)
        base = -0.061 * edge
        wave = max(
            h * max(0, 1 - ((t - p) / r) ** 2) ** 0.52
            for h, p, r in [
                (0.094, -0.804, 0.206),
                (0.166, -0.491, 0.307),
                (0.286, -0.059, 0.365),
                (0.158, 0.376, 0.311),
                (0.093, 0.697, 0.306),
            ]
        )
        top = (0.032 + wave) * min(1, edge * 1.95)
        angle = tau * v
        return (
            x + t * w * 0.5,
            y + w * edge * 0.107 * cos(angle),
            z + w * (base + (top - base) * (0.5 + 0.5 * sin(angle))),
        )

    ob = surface(color, 48, 16, section, "Cloud", flip=True)
    ob.visible_shadow = False


def tuft(x, y, z, size, colors=("71833e", "a9b54e", "637c3d"), n=5):
    for i in range(n):
        angle = tau * i / n
        h = uniform(0.75, 1.25) * size
        axis = Vector((cos(angle) * 0.53, sin(angle) * 0.53, uniform(0.55, 1.25))).normalized()
        ob = ball(choice(colors), *(Vector((x, y, z)) + axis * h * 0.43), 0.14 * h, 0.18 * h, 0.56 * h, 2)
        ob.rotation_euler = axis.to_track_quat("Z", "Y").to_euler()


def leaf(color, start, end, width, bend=0, roll=0, steps=6):
    """Folded lanceolate leaf. The midrib catches the light."""
    a, b = Vector(start), Vector(end)
    axis = (b - a).normalized()
    side = axis.cross(Vector((0, -1, 0.25)))
    if side.length < 0.01:
        side = axis.orthogonal()
    side.normalize()
    side = cos(roll) * side + sin(roll) * axis.cross(side)
    normal = side.cross(axis).normalized()

    def point(u, v):
        s = max(0.008, sin(pi * v) ** 0.78)
        return (
            a.lerp(b, v)
            + side * ((u - 0.5) * width * s)
            + normal * (bend * 4 * v * (1 - v) + (0.5 - abs(u - 0.5)) * 0.245 * width * s)
        )

    obj = surface(color, 2, steps, point, "Leaf")
    # Paper-thin leaves have two shaded sides.
    data = obj.data
    pts = [tuple(v.co - normal * 0.001) for v in data.vertices]
    faces = [tuple(reversed(p.vertices[:])) for p in data.polygons]
    mesh(color, pts, faces, "Leaf underside", True)
    return obj


def crown(x, y, z, r, palette, level=2):
    for i in range(6):
        a = i * tau / 5
        u, v, w = (0.48 * cos(a), 0.40 * sin(a), uniform(-0.25, 0.22)) if i < 5 else (0, 0, 0.44)
        s = r * uniform(0.53, 0.72)
        pebble(choice(palette), x + r * u, y + r * v, z + r * w, s, s, s * 1.08, 0.11, level)


def cypress(x, y, z, h, color="47583d"):
    rod("694530", (x, y, z - 0.02), (x, y, z + h * 0.55), 0.035 * h, 0.024 * h, 7)
    profile(
        color,
        (x, y, z),
        [
            (h * t, h * r, h * u, 0)
            for t, r, u in [
                (0.13, 0.013, 0),
                (0.16, 0.091, 0.008),
                (0.22, 0.14, 0),
                (0.36, 0.157, 0),
                (0.57, 0.13, 0.009),
                (0.78, 0.083, 0.021),
                (0.95, 0.042, 0.034),
                (1, 0.01, 0.039),
            ]
        ],
        n=12,
    )


def path(color, controls, ground, steps=8, lift=0.008):
    """Drape a footpath over a hill. Controls are (x, y, half-width)."""
    coords = spline(controls, steps)

    def point(u, v):
        i = round(v * (len(coords) - 1))
        x, y, width = coords[i]
        a, b = coords[max(i - 1, 0)], coords[min(i + 1, len(coords) - 1)]
        dx, dy = b[0] - a[0], b[1] - a[1]
        scale = width * (2 * u - 1) / max(0.001, (dx * dx + dy * dy) ** 0.5)
        x, y = x + dy * scale, y - dx * scale
        return x, y, ground(x, y) + lift

    return surface(color, 5, len(coords) - 1, point, "Footpath")


def ridge(color, y, z, width, peaks, detail=72):
    """Model a receding ridgeline with a rounded crest and sloping foothills."""

    def terrain(u, v):
        x = width * (2 * u - 1)
        h = sum(height * exp(-(((x - center) / r) ** 2)) for center, r, height in peaks)
        return (x, y + (v - 0.8) * y * 0.28, z + h - y * (v - 0.8) ** 2 * 0.48 + 0.08 * sin(x * 1.7 + v * 4))

    return surface(color, detail, 10, terrain, "Ridge")


def ripples(x, y, z, w, d, color, seed=0):
    """Small tapered lens resting in the water, with a gently warped edge."""

    def point(u, v):
        return x + (u - 0.5) * w, y + ((v - 0.5) * sin(pi * u) ** 0.6 + 0.24 * sin(tau * u + seed)) * d, z

    surface(color, 6, 1, point, "Reflection")


def bud(color, start, end, width, thickness=0.57, n=9):
    """Rounded clay leaf or petal with two pointed ends."""
    a, b = Vector(start), Vector(end)
    h = (b - a).length
    ob = profile(
        color,
        a,
        [
            (0, 0.001),
            (0.13 * h, 0.27 * width),
            (0.36 * h, 0.461 * width),
            (0.57 * h, 0.5 * width),
            (0.74 * h, 0.424 * width),
            (0.89 * h, 0.286 * width),
            (h, 0.002),
        ],
        n,
    )
    ob.scale.y = thickness
    ob.rotation_euler = (b - a).to_track_quat("Z", "Y").to_euler()
    return ob


def sprig(x, y, z, size, palette, n=9):
    for i in range(n):
        a = i * tau / n
        d = size * uniform(0.79, 1.17)
        start = (x + 0.024 * d * cos(a), y, z + 0.024 * d * sin(a))
        tip = (x + d * cos(a), y + d * uniform(-0.59, 0.27), z + d * sin(a))
        bud(choice(palette), start, tip, d * uniform(0.388, 0.65))


def rose(x, y, z, size, colors):
    """Overlapping whorls, modeled center first."""
    for i in range(9):
        t = i * 2.4
        r = size * (0.126 + 0.076 * i)
        ob = ball(
            colors[i // 3],
            x + cos(t) * r,
            y + size * (i / 18 - 0.531),
            z + sin(t) * r,
            size * (0.356 + i * 0.039),
            size * 0.336,
            size * (0.18 + i * 0.012),
            2,
        )
        ob.rotation_euler.y = pi / 2 - t
    ball(colors[0], x, y - 0.78 * size, z, 0.195 * size)


def planter(x, y, z, r, h, color="c5784c"):
    profile(
        color,
        (x, y, z),
        [
            (0, r * 0.635),
            (0.039 * h, r * 0.693),
            (0.76 * h, r * 0.875),
            (0.81 * h, r * 0.892),
            (0.813 * h, r * 0.962),
            (0.85 * h, r),
            (0.966 * h, r),
            (0.994 * h, 0.96 * r),
            (h, 0.811 * r),
            (0.913 * h, 0.79 * r),
            (0.815 * h, 0.773 * r),
        ],
        24,
    )
    rod("58392b", (x, y, z + h * 0.866), (x, y, z + h * 0.912), r * 0.789, n=24)
    return z + h * 0.91


def flowerbed(x, y, z, r, flowers, foliage=("466327", "768431", "5e812d"), count=9):
    crown(x, y, z + 0.19 * r, r * 0.77, foliage)
    for i in range(count):
        angle = uniform(0.25, pi - 0.25)
        d = uniform(0.33, 0.84) * r
        a = x + cos(angle) * d
        b = y - r * 0.65 + uniform(-0.1, 0.12) * r
        c = z + 0.19 * r + sin(angle) * d
        ball(choice(flowers), a, b, c, r * uniform(0.085, 0.155), level=2)
        ball("e49037", a, b - 0.078 * r, c, r * 0.057, level=1)


def reflections(name, z, near, far, palette, streaks, distortion=0.012, shadow=None):
    """Simulate broken reflections of lights on a rippled surface.

    The grid gets denser toward the camera. Streaks are centered on light
    sources using their horizontal position divided by their depth.
    """
    base, sky, highlight = map(rgb, palette)

    def point(u, v):
        y = 1 / ((1 - v) / near + v / far)
        # More detail in the central portion of the frame.
        d = 2 * u - 1
        return (d * 0.595 + 0.62 * d**9) * y, y, z

    def light_on_surface(x, y, z):
        t = x / y
        v = 1 - near / y
        offset = distortion * (
            0.61 * sin(193 * v + 12 * t)
            + 0.422 * sin(393 * v + 16 * t)
            + 0.49 * sin(241 * v - 29 * t)
            + 0.26 * sin(757 * v)
        )
        blink = (0.51 + 0.27 * sin(432 * v + 36 * t) + 0.218 * sin(272 * v - 26 * t)) ** 2
        hot = 0
        for center, spread, amount in streaks:
            dist = (t + offset - center) / spread
            hot += amount * (0.11 * exp(-dist * dist * 0.061) + blink * exp(-dist * dist))
        mist = 0.152 + 0.724 * v + 0.064 * sin(288 * v + 29 * t) + 0.04 * sin(159 * v - 32 * t)
        if shadow:
            mist *= 1 - 0.74 * shadow(t + offset, y)
        return tuple(a * (1 - mist) + b * mist + g * hot for a, b, g in zip(base, sky, highlight))

    return painted_surface(name, 184, 144, point, light_on_surface)


def wildflowers(x, y, z, size, colors, count=4):
    """Small groups of daisies or alpine violets."""
    for i in range(count):
        a = x + size * uniform(-0.738, 0.738)
        b = y + size * uniform(-0.524, 0.524)
        d = size * uniform(0.646, 1.481)
        rod("6d893a", (x, y, z - 0.023), (a, b, z + d), size * 0.035, size * 0.014, n=5)
        c = choice(colors)
        for j in range(5):
            angle = tau * j / 5 + i * 0.392
            r = 0.113 * size
            ob = ball(
                c,
                a + r * cos(angle),
                b + 0.024 * size,
                z + d + r * sin(angle),
                r * 0.77,
                r * 0.603,
                r * 1.25,
                2,
            )
            ob.rotation_euler.y = pi / 2 - angle
        ball("f2a333", a, b - 0.033 * size, z + d, 0.088 * size)


def fir(x, y, z, h, palette, tiers=6, spread=0.193):
    """Sculpt each whorl into a scalloped, drooping skirt of branches."""
    rod("674d38", (x, y, z - 0.024), (x, y, z + 0.865 * h), 0.032 * h, 0.016 * h, 9)
    for i in range(tiers):
        t = i / (tiers - 1)
        zb = z + h * (0.224 + 0.617 * t)
        r = h * spread * (1 - 0.74 * t)
        rise = h * (0.318 - t * 0.168)
        base = uniform(-pi, pi)
        pts, faces = [], []
        n = 27 if tiers > 4 else 15
        for j, (width, height) in enumerate(
            [(0.162, 0.058), (0.771, -0.004), (1, 0.073), (0.76, 0.258), (0.351, 0.691), (0.04, 1)]
        ):
            for k in range(n):
                a = k * tau / n
                finger = 0.5 + 0.5 * cos(a * (n // 3) + base)
                length = r * width * (1 + finger * 0.192 + 0.092 * sin(4 * a + base))
                dz = rise * (height - 0.198 * finger * width - 0.083 * width * sin(3 * a + base))
                pts.append((x + length * cos(a), y + length * sin(a), zb + dz))
                if j:
                    a, b = (j - 1) * n + k, (j - 1) * n + (k + 1) % n
                    faces.append((a, b, b + n, a + n))
        faces.append(tuple(range(5 * n, 6 * n)))
        mesh(choice(palette), pts, faces, "Fir boughs", True)


def branch(x, y, z, angle, length, drop, colors, needles=9):
    """One bent bough and the smaller sprays hanging from it."""

    def stem(t, r):
        u = length * t
        return (
            x + u * cos(angle),
            y + u * sin(angle),
            z + length * (0.193 * t * t - drop * t + 0.041 * sin(6 * t)),
            r * length,
        )

    tube("664826", [stem(0, 0.039), stem(0.312, 0.031), stem(0.755, 0.016), stem(1, 0.004)], steps=3, n=7)
    for j in range(needles):
        t = 0.123 + 0.83 * j / (needles - 1)
        for side in [-1, 1]:
            a, b, c, _r = stem(t, 0.008)
            d = angle + side * (0.617 + 0.234 * sin(24 * t))
            s = length * (0.213 - t * 0.104) * uniform(0.65, 1.183)
            tube(
                choice(colors),
                [
                    (a, b, c, s * 0.193),
                    (a + s * cos(d) * 0.571, b + s * sin(d) * 0.571, c - s * 0.316, s * 0.216),
                    (a + s * cos(d), b + s * sin(d), c - s * 0.675, s * 0.033),
                ],
                n=7,
                steps=2,
            )
