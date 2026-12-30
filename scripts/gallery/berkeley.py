"""Berkeley’s Tree. A fir and its observer on a little island in the clouds.

Blender +Z is up, -Y faces the viewer, 1 unit is 2 cm. Paths for the tree
use the 1254-unit square of the drawing. All of its shapes are solid. The
drawing and camera are absent from the exports.
"""

from math import cos, pi, radians, sin, tau
from random import Random

import bmesh
import bpy
import clay as c
import numpy as np
from clay import Part, S, T, V, X, Y, Z, dye, layer, pivot, spline, unit

COVER = 0
ELEVATION = 15
DISTANCE = 31.0
LEVEL = 6.0
CO, SI = cos(radians(ELEVATION)), sin(radians(ELEVATION))
CENTRE = (0, 0, LEVEL)
# Place the low cloud at the bottom of the drawing, tangent to the ground.
HORIZON = 1198 - 100 * LEVEL * CO / (1 + LEVEL * SI / DISTANCE)
VIEWS = {
    "cover": (0, ELEVATION, 12.90, CENTRE, 1, DISTANCE),
    "aside": (56, 8, 13.9, CENTRE, 1, DISTANCE),
    "other": (-54, 7, 13.9, CENTRE, 1, DISTANCE),
    "side": (90, 8, 13.9, CENTRE, 1, DISTANCE),
    "top": (-12, 80, 12.0, CENTRE, 1, DISTANCE),
    "back": (172, 9, 14.0, CENTRE, 1, DISTANCE),
    "island": (0, ELEVATION, 8.4, (0, 0, 3.16)),
    "bishop": (4, 8, 3.45, (1.78, -0.5, 4.89)),
    "crown": (0, ELEVATION, 6.6, (0, 0, 9.66)),
    "cone": (0, 9, 1.35, (0.694, -0.932, 10.282), 1, DISTANCE),
    "moss": (-4, 14, 3.92, (-0.67, -1.95, 3.535), 1, DISTANCE),
    "bank": (0, 15, 7.35, (-0.13, -0.05, 3.67), 1.86, DISTANCE),
}


def sight(u, v, y=0):
    """Intersect a ray through a pencil mark with the depth of a control point."""
    x, z = (u - 620) / 100, (HORIZON - v) / 100
    height = (z * (1 + y * CO / DISTANCE) - y * SI) / (CO + z * SI / DISTANCE)
    return np.array([x * (1 + (y * CO - height * SI) / DISTANCE), y, LEVEL + height])


def bough(name):
    """Keep the shoots and cones of a bough together in the editable project."""
    layer(name)
    return pivot(name, c.root)


def palette():
    for name, pigment, finish in [
        ("Porcelain", "FFF4DF", "silk"),
        ("Vapour", "F8EEE4", "silk"),
        ("Linen", "F6E2C9", "silk"),
        ("Soil", "A7613B", "matte"),
        ("Cut stone", "E1AF61", "matte"),
        ("Velvet", "8A912E", "matte"),
        ("Cushion", "A7A941", "matte"),
        ("Spurge", "9BA441", "matte"),
        ("Dapple", "B3B955", "matte"),
        ("Bog myrtle", "68782A", "matte"),
        ("Rust", "98512C", "clay"),
        ("Cedar", "AA6134", "clay"),
        ("Sapwood", "C58049", "clay"),
        ("Cone heart", "6C361D", "matte"),
        ("Amber scales", "AD692E", "matte"),
        ("Honey scales", "B87536", "matte"),
        ("Fir bark", "935128", "matte"),
        ("Deep pine", "113F30", "matte"),
        ("Bottle", "1D4A32", "matte"),
        ("Forest", "29583A", "silk"),
        ("Yew", "396943", "matte"),
        ("Needles", "557C4B", "silk"),
        ("Spruce", "2F7053", "silk"),
        ("Beryl", "327F69", "silk"),
        ("Fir", "52956A", "silk"),
        ("Jade", "4C947C", "silk"),
        ("Surf", "60AF99", "silk"),
        ("Frost", "85C7AB", "silk"),
        ("Orchard", "819C4D", "silk"),
        ("Quince", "9EB65A", "silk"),
        ("Juniper", "628C4E", "silk"),
        ("Parchment", "FFE5A6", "silk"),
        ("Petal", "FFF1C7", "silk"),
        ("Foxglove", "C86571", "silk"),
        ("Heather", "EC9692", "silk"),
        ("Aster", "FFB595", "silk"),
        ("Flock", "EFE2D2", "matte"),
        ("Powder", "FFEFDB", "silk"),
        ("Lace", "FFFAF0", "silk"),
        ("Cassock", "343336", "matte"),
        ("Worsted", "403F40", "silk"),
        ("Waistcoat", "5C4C45", "matte"),
        ("Scholar", "FFBA8F", "clay"),
        ("Copper", "E57C49", "matte"),
        ("Hazelnut", "4A271E", "silk"),
        ("Brows", "94877C", "clay"),
    ]:
        grain = 32 if finish == "matte" else 42
        dye(name, pigment, finish, 0 if name in {"Scholar", "Brows", "Copper", "Flock", "Powder"} else grain)


def light():
    """Diffuse daylight and a warm edge to separate the curls."""
    scene = c.scene
    scene.objects["Portrait backdrop"].data.materials[0] = c.paint("F5E0D3")
    scene.objects["Portrait backdrop"].visible_diffuse = False
    reflector = scene.objects["Reflector"]
    reflector.location = (6.6, -16.8, 9.5)
    reflector.rotation_euler = (V((0, 0, 5.15)) - reflector.location).to_track_quat("-Z", "Y").to_euler()
    bg = scene.world.node_tree.nodes["Background"]
    bg.inputs[0].default_value = (1, 0.94, 0.91, 1)
    bg.inputs[1].default_value = 0.445
    for name, power, size, color in [
        ("Softbox", 9050, 11.4, "FFF4DF"),
        ("Bounce", 3740, 14.3, "EEF1FF"),
        ("Edge", 8930, 8.6, "FFDFBB"),
        ("Reflector", 1780, 8.4, "FFE7D0"),
    ]:
        lamp = scene.objects[name].data
        lamp.energy, lamp.size, lamp.color = power, size, c.lin(color)


def texture():
    """Fine tool marks for studio close-ups. The AR exports bake the wash and moss separately."""
    for name, scale, depth, roughness, variation in [
        ("Velvet", 23, 0.128, 0.66, 0.786),
        ("Cushion", 38, 0.094, 0.79, 0.72),
        ("Spurge", 38, 0.086, 0.8, 0.52),
        ("Cut stone", 26, 0.041, 0.61, 0.36),
        ("Cedar", 12, 0.027, 0.59, 0.41),
        ("Honey scales", 30, 0.008, 0.61, 0.455),
        ("Amber scales", 30, 0.008, 0.61, 0.466),
        ("Fir bark", 31, 0.008, 0.61, 0.431),
    ]:
        mat = c.paint(name)
        tree = mat.node_tree
        noise = tree.nodes["Noise Texture"]
        noise.inputs["Scale"].default_value = scale
        noise.inputs["Roughness"].default_value = roughness
        bump = tree.nodes["Bump"]
        bump.inputs["Distance"].default_value = depth
        bump.inputs["Strength"].default_value = 0.75
        for i, stop in enumerate(tree.nodes["Color Ramp"].color_ramp.elements):
            rgb = np.array(mat.diffuse_color[:3]) * (1 + variation * (2 * i - 1))
            stop.color = (*rgb, 1)
        if name == "Cedar":
            flow = tree.nodes.new("ShaderNodeAttribute")
            flow.attribute_name = "Wood grain"
            flow.location = (-930, 260)
            tree.links.new(flow.outputs["Vector"], noise.inputs["Vector"])


def build(args):
    palette()
    island()
    trunk()
    canopy()
    fuse_trunk()
    cones()
    scholar()
    garden()
    texture()


def clouds():
    """A bank of porcelain and two loose beads from the thought bubble."""
    with Part("Cumulus") as p:
        for m, x, y, z, w, d, h in [
            ("Porcelain", -0.08, -0.76, 0.87, 0.94, 0.846, 0.87),
            ("Vapour", -0.84, -0.36, 1.05, 1.04, 0.92, 0.965),
            ("Porcelain", -1.71, -0.06, 1.26, 0.73, 0.74, 0.68),
            ("Vapour", 0.845, -0.51, 1.04, 0.665, 0.61, 0.642),
            ("Porcelain", 1.63, 0.14, 1.26, 0.687, 0.646, 0.67),
            ("Linen", -1.33, 0.70, 1.11, 0.88, 0.69, 0.63),
            ("Vapour", -0.64, 0.90, 0.90, 0.68, 0.64, 0.67),
            ("Porcelain", 0.15, 0.72, 0.65, 0.71, 0.64, 0.61),
            ("Vapour", 1.05, 0.88, 0.99, 0.81, 0.72, 0.65),
        ]:
            p.ball(m, (x - 0.11, y, z), (w, d, h), 25, 16)
    with Part("A thought") as p:
        p.ball("Vapour", sight(886, 1010, -0.35), 0.355, 28, 18)
        p.ball("Porcelain", sight(934, 952, -0.62), 0.195, 24, 16)


CX, CY = -0.17, 0.1
RX, RY = 3.19, 2.39


def bank(x, y):
    """Local height of the surface beneath the roots, stones and plants."""
    r2 = ((x - CX) / RX) ** 2 + ((y - CY) / RY) ** 2
    return (
        3.75
        + 0.27 * np.exp(-1.38 * ((x + 0.54) ** 2 + 0.67 * y**2))
        + 0.037 * np.sin(2.45 * x + 3 * y)
        + 0.035 * np.sin(3.41 * x - 2.25 * y)
        + 0.048 * np.cos(4.44 * y - 0.65 * x)
        - 0.105 * r2
        - 0.10 * r2**4
    )


def shore(angle):
    return 1 + 0.032 * np.sin(angle * 5 - 0.9) + 0.016 * np.cos(9 * angle) + 0.009 * np.sin(15 * angle)


def moss(x, y, z):
    """Ripples in the surface of a thick carpet of moss."""
    return (
        0.49 * np.sin(17 * x - 4 * y + 3 * z) * np.cos(y * 12 + x * 6)
        + 0.34 * np.sin(27 * y + z * 11) * np.sin(26 * x + 3 * z)
        + 0.24 * np.cos(38 * x + 14 * y - z) * np.cos(21 * y + 3 * z)
        + 0.18 * np.sin(43 * y + x * 71 + z * 6)
    )


def fringe(a):
    """Short lobes either side of longer, trailing clumps. The biggest pair
    hang under the front primroses. A gap on the right exposes the sandstone.
    """
    hang = 0.034 * np.cos(31 * a + 1.1) + 0.019 * np.sin(53 * a) + 0.012 * np.cos(84 * a + 0.6)
    for angle, height, breadth in [
        (-3.0, 0.17, 0.14),
        (-2.75, 0.26, 0.09),
        (-2.43, 0.08, 0.16),
        (-2.075, 0.31, 0.096),
        (-1.88, 0.115, 0.09),
        (-1.77, 0.43, 0.075),
        (-1.657, 0.315, 0.054),
        (-1.558, 0.075, 0.089),
        (-1.03, 0.32, 0.09),
        (-0.86, 0.07, 0.074),
        (-0.38, 0.26, 0.146),
        (-0.056, 0.12, 0.065),
        (0.32, 0.32, 0.094),
        (0.56, 0.22, 0.16),
        (0.68, 0.25, 0.056),
        (1.08, 0.13, 0.084),
        (1.65, 0.26, 0.15),
        (1.83, 0.225, 0.064),
        (2.1, 0.13, 0.11),
        (2.44, 0.27, 0.073),
        (2.76, 0.16, 0.135),
    ]:
        hang += height * np.exp(-((2 * np.sin((a - angle) / 2) / breadth) ** 2))
    return hang


def clearing(x, y):
    """A lightly trodden patch under Berkeley's feet."""
    return np.exp(-(((x - 1.75 + 0.49 * (y + 0.37)) / 0.54) ** 2) - ((y + 0.42) / 0.89) ** 2)


def turf():
    n = 248
    a = np.arange(n) * tau / n
    u = np.cos(a) * shore(a) * RX
    v = np.sin(a) * shore(a) * RY
    hang = fringe(a)
    hem = 3.604 + 0.037 * np.sin(8 * a) + 0.021 * np.sin(19 * a) + 0.066 * np.cos(3 * a + 4.3)
    rolls = []
    # Turn the edge back beneath itself to form a cushion around the rock.
    for rad, drop, depth in [
        (0.56, -0.394, 0.00),
        (0.863, -0.346, 0.14),
        (0.935, -0.189, 0.68),
        (0.970, -0.146, 0.94),
        (0.994, -0.133, 1.0),
        (1.007, -0.113, 0.96),
        (1.016, -0.070, 0.81),
        (1.018, -0.016, 0.59),
        (1.014, 0.028, 0.36),
        (1.005, 0.067, 0.19),
        (0.986, 0.092, 0.086),
    ]:
        r = rad + depth * (0.059 * hang + 0.005 * np.sin(67 * a))
        x, y = CX + u * r, CY + v * r
        h = hem + drop - depth * hang
        rolls.append(np.stack([x, y, h], axis=1))
    for r in np.linspace(0.96, 0.012, 24):
        x, y = CX + u * r, CY + v * r
        soft = (
            0.035
            + 0.050 * np.sin(5 * x + 3 * y) * np.cos(4 * y - x)
            + 0.156 * np.exp(-((x + 0.91) ** 2 + (y + 1.17) ** 2) / 0.157)
        )
        soft += 0.107 * np.exp(-((x + 0.35) ** 2 + (y + 1.981) ** 2) / 0.082)
        h = bank(x, y) + (1 - clearing(x, y)) * soft
        h += (hem + 0.129 - h) * (r / 0.99) ** 17
        rolls.append(np.stack([x, y, h], axis=1))
    verts = np.asarray(rolls)
    xx, yy, zz = verts.reshape(-1, 3).T
    path = clearing(xx, yy)
    texture = moss(xx, yy, zz) * (1 - 0.94 * path)
    # Keep the top of each clump rounded and break up the edge in relief.
    verts[:, :, 2] += (0.036 * texture).reshape(verts.shape[:2])
    verts[3:11, :, :2] += (
        0.026 * texture.reshape(verts.shape[:2])[3:11, :, None] * np.column_stack([np.cos(a), np.sin(a)])
    )
    with Part("The clearing", sharp=102) as p:
        p.grid("Velvet", verts)
    p.obj.data["moss_columns"] = n
    p.obj.data["moss_rows"] = len(rolls)
    wash = (
        0.939
        + 0.345 * texture
        + 0.13 * np.cos(7 * xx - 9 * yy + zz)
        + 0.096 * np.sin(13 * xx + 17 * yy)
        + 0.49 * path
    )
    wash.reshape(verts.shape[:2])[:9, :] *= np.linspace(0.53, 0.945, 9)[:, None]
    c.glaze(p.obj, wash)


def velvet(width, height):
    """Fine, tufted nap for the tiny spaces between the sculpted tips."""
    rng = np.random.default_rng(1723)

    def noise(grain):
        x = np.arange(width) / grain
        y = np.arange(height)[:, None] / grain
        i, j = x.astype(int), y.astype(int)
        table = rng.standard_normal((j.max() + 2, i.max() + 2))
        top = table[j, i] + (table[j, i + 1] - table[j, i]) * (x - i)
        base = table[j + 1, i] + (table[j + 1, i + 1] - table[j + 1, i]) * (x - i)
        return top + (y - j) * (base - top)

    pile = 0.52 * noise(8.3) + 0.64 * noise(3.75) + noise(1.47)
    dy, dx = np.gradient(pile)
    return 0.267 * pile + 0.285 * (dy + 0.63 * dx) + 0.072 * noise(1.0)


def paint_detail(pieces, width, strip_height):
    """Unroll the turf into a disc. Bake its contact shadows, glaze and nap
    together below the palette so the same detail travels in GLB and USDZ.
    """
    ground = next((g for g in pieces if g["obj"].data.get("moss_columns")), None)
    if ground is None or width <= strip_height:
        return
    mesh = ground["obj"].data
    n = mesh["moss_columns"]
    rows, remainder = divmod(len(mesh.vertices), n)
    if remainder or rows != mesh.get("moss_rows") or rows < 2:
        return  # Hand-edited topology can still use the regular glaze ramp.
    height = width - strip_height
    radius = 0.48
    rings = rows - 0.74
    # Inverse of the radial unwrap below, sampled at the texel centres.
    x = ((np.arange(width) + 0.5) / width - 0.5) / radius
    y = ((np.arange(height)[:, None] + 0.5) / height - 0.5) / radius
    rho = np.hypot(x, y)
    a = np.arctan2(y, x) * n / tau
    b = np.clip((1 - rho) * rings, 0, rows - 1)
    i, j = np.floor(a).astype(int), b.astype(int).clip(max=rows - 2)

    def sample(values):
        table = np.zeros(n * rows)
        table[ground["vert"]] = values
        table = table.reshape(rows, n)
        low = table[j, i] + (table[j, i + 1] - table[j, i]) * (a - i)
        high = table[j + 1, i] + (table[j + 1, i + 1] - table[j + 1, i]) * (a - i)
        return low + (b - j) * (high - low)

    wash = 0.14 + 1.22 * sample(ground["uv"][:, 1])
    path = sample(clearing(*ground["world"][:, :2].T))
    shade = wash * (1.0 + (1 - 0.88 * path) * velvet(width, height))
    shade = np.where(rho < 1.01, np.rint(np.clip(shade, 0.08, 2.04) * 40) / 40, 0.65)
    color = c.lin(mesh.materials[0]["pigment"])
    paint = c.srgb(shade[:, :, None] * color)
    # A trace of umber in the darker hollows, warmer ochre on the footpath.
    warm = np.clip(0.25 + np.rint(10 * path) / 10 + 0.48 * (1 - shade), 0, 1)
    paint[:, :, 0] *= 1.0 + 0.112 * warm
    paint[:, :, 1] *= 1.0 - 0.061 * warm
    finish = (1, *c.KIND[mesh.materials[0]["kind"]])
    for g in pieces:
        g["uv"][:, 1] *= strip_height / width
    row, col = np.divmod(ground["vert"], n)
    r = radius * (1 - row / rings)
    ground["uv"][:, 0] = 0.5 + r * np.cos(col * tau / n)
    ground["uv"][:, 1] = (strip_height + height * (0.5 + r * np.sin(col * tau / n))) / width
    return {"paint": paint, "finish": np.broadcast_to(finish, paint.shape), "light": np.zeros_like(paint)}


def rock():
    """Sandstone cut along a few broad, irregular planes. Round the arrises."""
    rng = Random(308)
    n = 13
    angles = np.arange(n) * tau / n + 0.01
    angles += np.array([rng.uniform(-0.11, 0.11) for _ in range(n)])
    flank = np.array([rng.uniform(-0.135, 0.114) for _ in range(n)])
    offset = np.array([rng.uniform(-0.162, 0.15) for _ in range(n)])
    shelf = np.array([rng.uniform(-0.30, 0.31) for _ in range(n)])
    # Leave a slant of pale stone showing through the front bank of moss.
    flank[8:12] = [0.09, -0.12, 0.174, -0.081]
    shelf[8:12] = [0.098, -0.36, 0.041, -0.286]
    offset[8:12] = [0.025, 0.142, 0.154, -0.088]
    rings = []
    for r, z, twist, a, b in [
        (0.20, 1.03, 1.23, 0.28, 0.14),
        (0.46, 1.47, 1.0, 0.39, 0.57),
        (0.695, 2.33, 0.91, 0.74, 1.10),
        (0.886, 2.83, 0.38, 0.49, 0.74),
        (0.97, 3.28, 0, 0.14, 0.15),
        (0.90, 3.41, 0, 0.08, 0.16),
    ]:
        phi = angles + twist * offset
        radius = (r + a * flank) * shore(phi)
        x = CX + RX * np.cos(phi) * radius + 0.139 * twist
        y = CY + RY * np.sin(phi) * radius
        h = z + b * shelf + b * 0.043 * np.sin(4 * phi + z)
        rings.append(np.column_stack((x, y, h)))
    with Part("Outcrop", sharp=58) as p:
        p.grid("Cut stone", rings)
    # Cut alternate diagonals into the sloping faces before softening the edges.
    mesh = p.obj.data
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) == 4], quad_method="BEAUTY")
    bm.normal_update()
    bmesh.ops.bevel(
        bm, geom=list(bm.edges), offset=0.063, segments=3, profile=0.52, affect="EDGES", clamp_overlap=True
    )
    # Clamping a bevel at an acute corner can leave coincident vertices.
    bmesh.ops.remove_doubles(bm, verts=list(bm.verts), dist=1e-5)
    for f in bm.faces:
        f.smooth = True
    bm.normal_update()
    bm.to_mesh(mesh)
    bm.free()
    mesh.update()
    # The weighted normals preserve broad, flat fracture faces.
    obj = p.obj
    bpy.context.view_layer.objects.active = obj
    weighted = obj.modifiers.new("Planar faces", "WEIGHTED_NORMAL")
    weighted.weight = 87
    bpy.ops.object.modifier_apply(modifier=weighted.name)
    # Let the seams and the sloping lower planes catch warm shade.
    data = []
    for v in mesh.vertices:
        x, y, z = v.co
        nx, ny, nz = v.normal
        cleft = 0.22 * cos(11 * x + 3 * y - 4 * z) + 0.083 * cos(5 * x + 4 * y + 1.4 * z)
        wash = 0.98 + 0.11 * (z - 2.5) + cleft + 0.46 * nz - 0.23 * nx
        data.append(max(0.34, min(1.37, wash)))
    c.glaze(obj, data)
    with Part("Peat") as p:
        p.loft("Soil", [(3.16, 2.44, 1.76, CX, CY), (3.32, 2.76, 2.04, CX, CY), (3.45, 2.71, 1.91, CX, CY)], 32)


def cushion_tips(patch, centres, rng):
    """Tiny pointed leaves catch light at the lip of each mound.
    Root each one in the actual surface, even on a steep overhang.
    """
    wash = []
    with Part("Moss tips", sharp=150) as p:
        for site, count, size in centres:
            lean = rng.uniform(0, tau)
            for j in range(count):
                a = j * 2.39996 + lean
                step = 0.024 * (j**0.5)
                sample = site + V((cos(a), sin(a), rng.uniform(-1, 1))) * step
                found, point, normal, _ = patch.closest_point_on_mesh(sample)
                if not found:
                    continue
                tangent = normal.orthogonal().normalized()
                bend = normal.cross(tangent)
                side = tangent * cos(a) + bend * sin(a)
                across = normal.cross(side)
                height = size * rng.uniform(0.020, 0.045)
                radius = size * rng.uniform(0.009, 0.021)
                mid = point + normal * (height * 0.39) + side * (height * 0.14)
                pole = point + normal * height + side * (height * 0.56)
                base = point - normal * 0.018
                long = across * radius
                short = side * (0.63 * radius)
                pts = [base, mid + long, mid + short, mid - long, mid - short, pole]
                faces = [(0, 1, 2), (0, 2, 3), (0, 3, 4), (0, 4, 1), (5, 2, 1), (5, 3, 2), (5, 4, 3), (5, 1, 4)]
                p.add("Velvet" if rng.random() < 0.69 else "Cushion", pts, faces)
                wash.extend([0.44, 0.79, 0.91, 0.84, 0.89, rng.uniform(1.02, 1.36)])
    c.glaze(p.obj, wash)


def undergrowth():
    rng = Random(1069)
    ground = bpy.data.objects["The clearing"]
    n = ground.data["moss_columns"]
    centres = []
    for col in range(n):
        for row in (rng.randint(4, 6), rng.randint(7, 10), rng.randint(11, 15)):
            v = ground.data.vertices[row * n + col].co
            if clearing(v.x, v.y) < 0.38 and rng.random() < (0.86 if row < 11 else 0.52):
                centres.append((v, rng.randint(3, 6), rng.uniform(0.68, 1.18)))
    cushion_tips(ground, centres, rng)
    # Small, irregular colonies below the main carpet.
    stone = bpy.data.objects["Outcrop"]
    centres = []
    with Part("Cliff garden", sharp=109) as p:
        for a, h, r0 in [
            (-2.089, 1.917, 0.183),
            (0.41, 2.97, 0.165),
            (2.09, 2.87, 0.194),
        ]:
            for i in range(13):
                t = a + rng.uniform(-0.083, 0.083)
                r = rng.uniform(0.41, 1) * r0
                z = h + rng.uniform(-0.066, 0.115)
                ray = V((RX * cos(t), RY * sin(t), 0))
                found, at, normal, _ = stone.ray_cast(V((CX, CY, z)) + ray * 1.4, -ray)
                if not found:
                    continue
                p.ball("Velvet", at - normal * (r * 0.18), (r * 0.9, r, r * 0.85), n=8, k=5)
                for j in range(5):
                    q = j * tau / 5 + i
                    pos = at + normal * r * 0.89 + V((r * cos(q), -0.04, r * sin(q)))
                    centres.append((pos, 4, 0.952))
    c.glaze(p.obj, [rng.uniform(0.39, 1.26) for v in p.verts])
    cushion_tips(p.obj, centres, rng)


def island():
    layer("01   •   A thought")
    clouds()
    layer("02   •   The island")
    rock()
    turf()
    undergrowth()


def branch(p, rows, material="Cedar", n=14, steps=4):
    """Swooping limbs laid out from the viewing point."""
    path = [(*sight(u, v, y), r * 0.01) for u, v, y, r in rows]
    p.tube(material, path, n=n, steps=steps)


def wood(p, path, wood, thickness, n=20):
    """Tapered, slightly fluted wood following the curve down to the roots."""
    rows = spline(path, 5)
    centers = rows[:, :3]
    dirs = np.gradient(centers, axis=0)
    side = np.array([0.0, 1.0, 0.0])
    start = 0.169 * path[0][1]
    a = np.arange(n) * tau / n
    rings = []
    for index, (center, direction, row) in enumerate(zip(centers, dirs, rows)):
        direction = unit(direction)
        if index == 0:
            side = np.eye(3)[np.argmin(abs(direction))]
        side = unit(side - direction * np.dot(direction, side))
        along = np.cross(direction, side)
        t = index / (len(rows) - 1)
        phi = a + 0.78 * cos(3.05 * t + start) + start
        mod = 1 + 0.047 * np.cos(5 * phi + 3 * t) + 0.024 * np.cos(9 * phi)
        widths = mod * max(row[3], 0.003)
        cross = np.outer(np.cos(phi), side) + thickness * np.outer(np.sin(phi), along)
        rings.append(center + cross * widths[:, None])
    p.grid(wood, rings)


def trunk():
    layer("03   •   Cedarwood")
    with Part("Twisted trunk") as p:
        wood(
            p,
            [
                (-0.70, 0.11, 3.79, 0.936),
                (-0.73, 0.07, 4.13, 0.82),
                (-0.69, 0.02, 4.50, 0.61),
                (-0.476, -0.03, 4.94, 0.564),
                (-0.182, 0.05, 5.44, 0.525),
                (-0.02, 0.1, 5.94, 0.5),
                (-0.07, 0.13, 6.57, 0.399),
                (0.04, 0.16, 7.11, 0.34),
                (0.09, 0.13, 7.62, 0.28),
                (-0.05, 0.09, 7.79, 0.235),
                (-0.13, 0.1, 7.84, 0.158),
                (-0.13, 0.09, 7.9, 0.065),
            ],
            "Cedar",
            0.90,
            n=36,
        )
    with Part("Surface roots") as p:
        # Coordinates in plan. Height at the tips follows the curved ground.
        for x, y, mx, my, length, size, color in [
            (-2.48, -1.32, -1.49, -0.59, 0.54, 0.39, "Cedar"),
            (-1.50, -1.636, -1.315, -0.99, 0.38, 0.26, "Rust"),
            (0.545, -1.85, -0.17, -1.08, 0.43, 0.392, "Sapwood"),
            (1.42, -1.06, 0.32, -0.54, 0.57, 0.31, "Cedar"),
            (1.20, 0.40, 0.23, 0.17, 0.42, 0.30, "Rust"),
            (0.76, 1.75, 0.18, 0.99, 0.41, 0.38, "Cedar"),
            (-1.33, 2.12, -0.82, 1.21, 0.45, 0.32, "Rust"),
            (-2.50, 1.28, -1.46, 0.84, 0.42, 0.43, "Sapwood"),
            (-2.91, 0.21, -1.81, -0.12, 0.49, 0.29, "Cedar"),
        ]:
            dx, dy = x - mx, y - my
            tx, ty = x - 0.36 * dx - 0.10 * dy, y - 0.33 * dy + 0.09 * dx
            wood(
                p,
                [
                    (-0.49, 0.01, 5.06, size * 0.48),
                    (-0.53 + 0.27 * (mx + 0.52), 0.34 * my, 4.61, size),
                    (0.78 * mx - 0.14, 0.74 * my, bank(mx, my) + length * 0.62, size * 0.91),
                    (mx, my, bank(mx, my) + 0.164, size * 0.70),
                    (tx, ty, bank(tx, ty) + 0.123, size * 0.50),
                    (x, y, bank(x, y) - 0.057, size * 0.28),
                    (x + 0.06 * dx, y + 0.07 * dy, bank(x, y) - 0.203, 0.019),
                ],
                color,
                0.87,
                16,
            )
        # The two spreading toes at the front of the island.
        wood(
            p,
            [
                (-0.2, -0.95, 4.08, 0.18),
                (0.24, -1.24, 3.99, 0.15),
                (0.70, -1.38, 3.86, 0.114),
                (1.11, -1.74, 3.56, 0.013),
            ],
            "Cedar",
            0.84,
            12,
        )
        wood(
            p, [(-1.65, -0.80, 4, 0.18), (-1.78, -1.21, 3.94, 0.13), (-2.00, -1.68, 3.63, 0.013)], "Sapwood", 0.9, 12
        )
    with Part("Low crotches") as p:
        branch(
            p,
            [
                (575, 730, 0, 25),
                (562, 684, -0.05, 19),
                (533, 647, -0.055, 15.8),
                (485, 627, 0.09, 13),
                (458, 609, 0.13, 9),
                (435, 547, 0.21, 2.6),
            ],
            "Cedar",
            16,
        )
        branch(
            p,
            [
                (572, 722, 0.1, 25),
                (564, 664, 0.04, 19),
                (544, 606, -0.1, 15),
                (510, 570, -0.27, 11),
                (511, 535, -0.49, 5),
                (494, 521, -0.48, 1),
            ],
            "Rust",
            18,
        )
        branch(
            p,
            [
                (625, 683, -0.01, 20),
                (653, 615, 0.0, 19),
                (674, 570, 0.09, 14),
                (722, 539, 0.14, 10),
                (711, 477, 0.25, 2),
            ],
            "Cedar",
            18,
        )


def fuse_trunk():
    # Grow the forks and spreading roots into one continuous surface.
    bpy.ops.object.select_all(action="DESELECT")
    trunk = bpy.data.objects["Twisted trunk"]
    for name in ("Twisted trunk", "Surface roots", "Low crotches", "Branch reaching east", "Branch reaching west"):
        bpy.data.objects[name].select_set(True)
    bpy.context.view_layer.objects.active = trunk
    bpy.ops.object.join()
    trunk.data.remesh_voxel_size = 0.034
    trunk.data.use_remesh_preserve_volume = True
    bpy.ops.object.voxel_remesh()
    smooth = trunk.modifiers.new("Round the joints", "SMOOTH")
    smooth.factor, smooth.iterations = 0.75, 8
    bpy.ops.object.modifier_apply(modifier=smooth.name)
    reduction = trunk.modifiers.new("Carved contours", "DECIMATE")
    reduction.ratio = 0.179
    bpy.ops.object.modifier_apply(modifier=reduction.name)
    trunk.data.shade_smooth()
    trunk.data.materials.clear()
    trunk.data.materials.append(c.paint("Cedar"))
    grain(trunk)
    bpy.ops.object.select_all(action="DESELECT")


class Sprays(Part):
    """A group of curled, solid fir sprays with a satin edge on each leaflet."""

    def __init__(self, name, group):
        super().__init__(name, group, sharp=106)
        self.wash = []

    def build(self):
        obj = super().build()
        c.glaze(obj, self.wash)
        return obj

    def blade(self, mat, width, points, t, face, twist):
        # A slightly folded cross section, broad shoulders and a soft lip.
        cross = np.array(
            [
                (1, 0.012),
                (0.91, 0.195),
                (0.60, 0.305),
                (0.21, 0.387),
                (0, 0.485),
                (-0.21, 0.387),
                (-0.60, 0.305),
                (-0.91, 0.195),
                (-1, 0.012),
                (-0.88, -0.171),
                (-0.52, -0.255),
                (0, -0.312),
                (0.52, -0.255),
                (0.88, -0.171),
            ]
        )
        xs, ys = cross.T
        glints = np.array([1.21, 1.045, 1, 0.905, 1.10, 0.905, 1, 1.045, 1.21, 1.01, 0.915, 0.89, 0.915, 1.01])
        axes = np.gradient(points, axis=0)
        axes /= np.linalg.norm(axes, axis=1)[:, None]
        rings = []
        side = None
        distances = np.linalg.norm(np.diff(points, axis=0), axis=1)
        arc = np.append(np.cumsum(distances[::-1])[::-1], 0.0)
        for pt, direction, f, length in zip(points, axes, t, arc):
            # Blend a transported width axis with the natural outward face of the spray.
            across = np.cross(face, direction)
            if side is None:
                side = unit(across)
            else:
                if np.dot(side, across) < 0:
                    across = -across
                side = unit(side - direction * np.dot(side, direction) + 0.55 * across)
            up = np.cross(direction, side)
            roll = twist * (1.6 * f - 0.6)
            wide = side * cos(roll) + up * sin(roll)
            out = up * cos(roll) - side * sin(roll)
            taper = min(1, max(0.0004, length / (width * 1.83)))
            tip = (taper * (2 - taper)) ** 0.58
            r = width * (0.24 + 0.68 * sin(f * pi * 0.63) ** 0.78) * tip
            thick = r * (1.22 - 0.35 * f)
            camber = 0.05 * r * (1 - xs**2) * sin(pi * f)
            rings.append(pt + np.outer(xs * r, wide) + np.outer(thick * ys + camber, out))
            self.wash.extend(glints * (0.79 + 0.38 * f + 0.038 * sin(13 * f + 4 * width)))
        self.grid(mat, rings)


def curve(a, b, c, d, t):
    s = t[:, None]
    return (1 - s) ** 3 * a + 3 * s * (1 - s) ** 2 * b + 3 * s * s * (1 - s) * c + s**3 * d


def spray(p, mat, width, coords, depth, curl=0, twist=0, neck=0):
    """Lay the characteristic arcs of the west and east branches over the drawing."""
    a, b, d, e = np.array(coords).reshape(4, 2)
    t = 0.5 - 0.5 * np.cos(np.linspace(0, pi, 17 if width >= 27 else 14))
    uv = curve(a, b, d, e, t)
    ys = (1 - t) * neck + t * depth + 4 * t * (1 - t) * curl
    points = np.array([sight(u, v, y) for (u, v), y in zip(uv, ys)])
    p.blade(mat, 0.00948 * width, points, t, np.array([0, -1, 0.13]), twist)


def lower_left():
    group = bough("10   •   West bough")
    with Part("Branch reaching west", group) as p:
        branch(
            p,
            [
                (486, 604, 0.16, 2.0),
                (469, 612, 0.11, 6),
                (446, 609, 0.13, 9),
                (412, 569, 0.35, 7),
                (346, 559, 0.58, 1.6),
            ],
            "Cedar",
            16,
        )
        branch(p, [(465, 614, 0.14, 5), (477, 602, 0.18, 9), (474, 576, 0.24, 7), (498, 517, 0.53, 2)], "Rust")
    with Sprays("West • dusk", group) as p:
        spray(p, "Bottle", 39, (542, 456, 544, 521, 513, 597, 451, 642), 0.78, 0.211, -0.46)
        spray(p, "Forest", 38, (507, 480, 402, 516, 412, 610, 410, 669), 1.21, 0.4, 0.65)
        spray(p, "Forest", 41, (456, 507, 372, 532, 331, 650, 358, 685), 1.42, 0.387, 0.17)
        spray(p, "Juniper", 34, (425, 513, 318, 559, 271, 624, 302, 667), 0.24, 0.14, 0.2)
        spray(p, "Orchard", 33, (395, 536, 332, 571, 194, 577, 247, 701), 0.05, 0.369, -0.42)
        spray(p, "Yew", 27, (410, 523, 344, 597, 226, 536, 194, 651), 0.84, -0.046, -0.11)
        spray(p, "Deep pine", 37, (578, 433, 569, 531, 522, 567, 526, 607), 0.55, 0.105, 0.72)
    with Sprays("West • curls", group) as p:
        spray(p, "Juniper", 26, (588, 413, 466, 413, 409, 531, 326, 482), 0.56, 0.096, 0.43, -0.12)
        spray(p, "Orchard", 32, (591, 417, 490, 408, 305, 599, 284, 498), 0.29, -0.011, -0.45, -0.12)
        spray(p, "Quince", 28, (539, 450, 422, 489, 286, 639, 228, 533), -0.14, -0.13, 0.23, -0.12)
        spray(p, "Yew", 30, (549, 458, 458, 487, 278, 603, 222, 606), -0.51, -0.07, 0.05, -0.12)
        spray(p, "Fir", 36, (540, 449, 425, 460, 329, 662, 257, 647), -1.23, 0.014, -0.41, -0.12)
    with Sprays("West • turquoise", group) as p:
        spray(p, "Spruce", 31, (573, 427, 475, 445, 445, 632, 372, 673), -0.76, 0.06, 0.24)
        spray(p, "Beryl", 30, (598, 417, 445, 415, 431, 621, 330, 659), -1.46, -0.122, -0.73)
        spray(p, "Frost", 30, (594, 419, 429, 428, 392, 656, 305, 609), -2.04, -0.079, -0.35)
        spray(p, "Fir", 39, (582, 426, 488, 468, 380, 569, 423, 645), -2.53, -0.122, 0.34)
        spray(p, "Spruce", 35, (590, 422, 539, 446, 425, 529, 465, 604), -1.95, -0.187, 0.37)
        spray(p, "Bottle", 30, (586, 423, 555, 438, 485, 493, 501, 578), -1.25, -0.061, -0.65)
        spray(p, "Beryl", 24, (592, 416, 566, 457, 527, 478, 527, 548), -1.05, -0.098, -0.54)

        spray(p, "Juniper", 24, (578, 423, 462, 490, 335, 407, 328, 497), -0.66, 0.03, -0.35)
        spray(p, "Orchard", 24, (591, 429, 468, 437, 293, 584, 293, 485), -1.12, -0.12, 0.14)
        spray(p, "Frost", 24, (604, 416, 438, 433, 444, 641, 298, 618), -2.41, -0.28, 0.21)
        spray(p, "Beryl", 22, (598, 420, 432, 423, 395, 625, 424, 645), -3.06, -0.47, -0.21)
        spray(p, "Jade", 27, (605, 419, 495, 445, 403, 575, 474, 572), -2.78, -0.33, 0.31)


def canopy():
    lower_left()
    lower_right()
    central()
    upper_left()
    upper_right()
    leader()
    spreading_branches()
    front_and_back()


def whorl(group, label, origin, angle, length, fall, spread, size, colors, seed, curl=0.24, breeze=0):
    """A fan of overlapping sprays, each taking its own path down a limb."""
    rng = Random(seed)
    theta = radians(angle)
    ray = np.array([cos(theta), sin(theta), 0.0])
    across = np.array([-sin(theta), cos(theta), 0.0])
    up = np.array([0.0, 0.0, 1.0])
    pos = np.array(origin)

    def pt(u, v, z):
        return pos + ray * u + across * v + up * z

    # Several tilting spines share a core of wood. The long outer plume
    # turns up, with darker, shorter growth spilling over beneath it.
    with Part(label + " • branch", group) as p:
        p.tube(
            "Cedar",
            [
                (*pos - up * 0.135, 0.088 * size),
                (*pt(0.18 * length, breeze * 0.08, -0.225 * fall), 0.101 * size),
                (*pt(0.45 * length, breeze * 0.58, -0.46 * fall), 0.071 * size),
                (*pt(0.68 * length, breeze * 0.74, -0.62 * fall), 0.043 * size),
                (*pt(0.76 * length, breeze * 0.92, -0.735 * fall), 0.013 * size),
            ],
            n=10,
            steps=3,
        )

    # Length, spread, drop, lift at the lip and the twist of the blade.
    sections = [
        (0.82, -0.68, 1.11, -0.60, 0.51),
        (0.88, 0.44, 1.06, -0.91, -0.67),
        (0.94, 0.95, 0.89, 0.48, -0.23),
        (0.92, -0.99, 0.87, 1.20, 0.37),
        (0.96, 0.07, 0.99, -0.42, 0.59),
        (1.0, 0.53, 0.77, 1.23, 0.12),
        (1.0, -0.43, 0.81, 1.0, -0.27),
    ]
    with Sprays(label, group) as p:
        for i, mat in enumerate(colors):
            lr, wing, dz, lift, twist = sections[i]
            lon = lr * length * rng.uniform(0.94, 1.04)
            lat = wing * spread
            h = fall * dz * rng.uniform(0.84, 1.08)
            arc = (0.28 + 0.09 * i) * size
            p0 = pt(0.015, 0.037 * wing, -0.032 * i * size)
            p1 = pt(
                lon * rng.uniform(0.27, 0.51),
                0.19 * breeze - lat * 0.12,
                rng.uniform(-0.39, 0.04) * fall + arc * 0.32 - 0.12 * size,
            )
            tip = curl * lift * 0.48 + rng.uniform(-0.067, 0.067) * size
            p2 = pt(
                lon * (1.04 if lift < 0 else 0.80),
                -0.23 * wing * size + 0.86 * breeze + lat * 0.71,
                -h + (0.66 if lift < 0 else -0.22) * size - tip * 0.97,
            )
            p3 = pt(lon, breeze + lat, -h + tip)
            t = 0.5 - 0.5 * np.cos(np.linspace(0.0, pi, 14))
            pts = curve(p0, p1, p2, p3, t)
            face = unit(across * twist * 1.41 + up + ray * 0.75)
            roll = twist + rng.uniform(-0.31, 0.31)
            p.blade(mat, rng.uniform(0.242, 0.365) * size, pts, t, face, roll)


def spreading_branches():
    # From the side, the lower pairs open up around the figure. The little
    # fork at the front shades the trunk without hiding the twist in it.
    shade = ("Deep pine", "Bottle", "Yew", "Forest", "Spruce", "Fir", "Juniper")
    green = ("Bottle", "Forest", "Juniper", "Yew", "Orchard", "Quince", "Needles")
    blue = ("Deep pine", "Spruce", "Beryl", "Fir", "Jade", "Frost", "Surf")
    moss = ("Forest", "Juniper", "Yew", "Orchard", "Needles", "Quince")
    tips = ("Beryl", "Fir", "Jade", "Frost", "Surf")
    group = bough("18   •   Around the bole")
    whorl(group, "Low sweep", (0.015, 0.095, 8.19), 31, 3.41, 1.88, 0.88, 1.02, green, 113, 0.31, 0.04)
    whorl(group, "South east", (-0.03, 0.08, 8.14), 63, 3.62, 2.10, 1.12, 1.07, blue, 382, 0.39, 0.28)
    whorl(group, "The far side", (0.05, 0.06, 7.91), 99, 3.26, 1.82, 0.85, 1.03, shade, 31, 0.3, -0.32)
    whorl(group, "Across the ridge", (0.03, 0.08, 8.21), 132, 3.55, 2.14, 0.91, 1.03, blue, 482, 0.35, -0.12)
    whorl(group, "West fan", (0.05, 0.1, 8.15), 159, 3.45, 2.14, 0.74, 0.99, moss, 126, 0.26, 0.13)
    group = bough("19   •   High whorls")
    whorl(group, "High east", (0.11, 0.14, 10.18), 42, 2.72, 1.98, 0.75, 0.95, blue, 86, 0.29, -0.1)
    whorl(group, "A sweep of green", (0.115, 0.125, 10.19), 82, 2.65, 1.9, 0.81, 0.9, moss, 123, 0.23, -0.18)
    whorl(group, "Blue fir", (0.12, 0.07, 10.24), 120, 2.59, 1.93, 0.76, 0.95, blue, 981, 0.27, 0.1)
    whorl(group, "High west", (0.12, 0.05, 10.24), 151, 2.48, 1.8, 0.81, 0.94, shade, 386, 0.35, -0.09)
    whorl(group, "Rear crest", (0.132, 0.04, 11.69), 68, 1.61, 1.88, 0.65, 0.86, green, 749, 0.25, -0.09)
    whorl(group, "Crest of the fir", (0.14, 0.065, 11.81), 121, 1.25, 1.42, 0.49, 0.77, tips, 483, 0.22, -0.06)


def lower_right():
    group = bough("11   •   East bough")
    with Part("Branch reaching east", group) as p:
        branch(
            p,
            [
                (588, 699, 0.09, 4),
                (608, 712, 0.1, 11),
                (618, 664, 0.11, 20),
                (662, 625, 0.03, 16),
                (715, 601, 0.07, 15),
                (770, 593, 0.13, 11),
                (820, 565, 0.22, 7),
                (874, 562, 0.39, 1.5),
            ],
            "Cedar",
            17,
        )
        branch(p, [(665, 629, 0.09, 6), (713, 601, 0.07, 12), (741, 559, 0.37, 7), (760, 515, 0.46, 2)], "Rust")
        branch(p, [(800, 575, 0.18, 6), (852, 580, 0.32, 6), (886, 607, 0.56, 1)], "Sapwood")
    with Sprays("East • understorey", group) as p:
        spray(p, "Deep pine", 29, (663, 441, 698, 501, 746, 584, 731, 630), 1.0, 0.179, 0)
        spray(p, "Bottle", 34, (753, 490, 747, 548, 738, 603, 810, 631), 1.2, 0.14, 0.38)
        spray(p, "Forest", 34, (780, 490, 839, 553, 872, 584, 875, 636), 1.13, -0.098, 0.47)
        spray(p, "Forest", 36, (796, 501, 891, 540, 935, 620, 922, 667), 1.14, 0.254, 0.15)
        spray(p, "Needles", 36, (808, 501, 941, 536, 940, 593, 956, 646), 0.02, 0.311, -0.5)
        spray(p, "Juniper", 29, (822, 517, 913, 564, 991, 547, 990, 643), 0.22, 0.279, -0.16)
        spray(p, "Forest", 21, (872, 535, 893, 563, 1022, 551, 1017, 636), 0.55, 0.282, 0.13)
    with Sprays("East • low sprays", group) as p:
        spray(p, "Yew", 33, (626, 435, 668, 484, 666, 571, 672, 615), 0.86, 0.238, 0.34)
        spray(p, "Juniper", 33, (641, 409, 721, 423, 735, 545, 707, 577), 0.25, 0.066, -0.65)
        spray(p, "Yew", 27, (704, 442, 748, 458, 816, 567, 775, 584), -1.2, -0.122, -0.4)
        spray(p, "Spruce", 39, (715, 433, 755, 482, 841, 616, 850, 605), -1.48, -0.043, 0.22)
        spray(p, "Fir", 38, (730, 453, 803, 434, 883, 623, 930, 647), -1.28, 0.082, 0.61)
        spray(p, "Needles", 35, (689, 450, 819, 484, 945, 634, 970, 604), -0.94, -0.186, 0.49)
    with Sprays("East • sunlit tips", group) as p:
        spray(p, "Juniper", 33, (647, 410, 754, 388, 866, 562, 933, 514), 0.56, 0.216, 0.39)
        spray(p, "Orchard", 33, (681, 422, 762, 403, 902, 619, 956, 550), -0.05, -0.053, 0)
        spray(p, "Quince", 30, (676, 418, 768, 423, 938, 658, 1012, 531), -0.39, -0.137, -0.38)
        spray(p, "Orchard", 36, (685, 411, 803, 444, 867, 608, 923, 588), -1.51, -0.311, 0.19)
        spray(p, "Needles", 35, (678, 423, 799, 475, 759, 558, 834, 610), -1.94, -0.245, -0.15)
        spray(p, "Orchard", 39, (668, 413, 721, 449, 789, 563, 721, 573), -2.5, -0.317, -0.42)

        spray(p, "Orchard", 21, (665, 413, 788, 397, 929, 618, 971, 520), -1.11, -0.15, 0.14)
        spray(p, "Juniper", 26, (683, 426, 756, 454, 853, 640, 931, 581), -1.85, -0.18, 0.39)
        spray(p, "Needles", 25, (663, 414, 733, 412, 802, 552, 784, 595), -2.34, -0.18, 0.45)
        spray(p, "Yew", 24, (651, 412, 704, 448, 800, 615, 747, 571), -2.47, -0.38, 0.05)


def central():
    group = bough("12   •   The crossing")
    with Part("Second leader", group) as p:
        branch(
            p,
            [
                (620, 529, 0.17, 2),
                (626, 510, 0, 17),
                (635, 445, -0.12, 26),
                (609, 391, -0.08, 20),
                (594, 309, 0.09, 15),
                (637, 211, 0.21, 12),
                (652, 172, 0.29, 2),
            ],
            "Rust",
            20,
        )
        branch(
            p,
            [
                (625, 463, -0.02, 13),
                (599, 403, -0.03, 15),
                (565, 382, -0.01, 12),
                (529, 371, 0.15, 10),
                (550, 318, 0.49, 1.5),
            ],
            "Cedar",
        )
        branch(p, [(620, 419, -0.09, 14), (607, 349, 0, 14), (698, 327, 0.29, 9), (705, 284, 0.37, 3)], "Cedar")
    group = bough("17   •   Heart of the fir")
    with Sprays("The front curl", group) as p:
        spray(p, "Forest", 26, (627, 345, 647, 385, 692, 465, 644, 562), -1.82, -0.007, 0, -0.12)
        spray(p, "Juniper", 24, (603, 359, 623, 387, 648, 506, 580, 545), -2.17, -0.022, 0.65, -0.12)
        spray(p, "Yew", 32, (625, 361, 640, 459, 678, 468, 710, 535), -2.41, 0.132, -0.52, -0.12)
        spray(p, "Orchard", 29, (623, 330, 686, 396, 660, 518, 595, 541), -2.83, -0.191, 0.56, -0.12)
        spray(p, "Orchard", 34, (627, 349, 644, 427, 580, 543, 506, 502), -3.60, -0.172, 0.16, -0.12)
        spray(p, "Needles", 26, (637, 336, 604, 453, 544, 509, 543, 519), -2.86, -0.092, 0.35, -0.08)
        spray(p, "Juniper", 29, (640, 341, 693, 460, 638, 542, 591, 553), -3.11, -0.131, 0.48, -0.1)
        spray(p, "Quince", 26, (639, 337, 651, 452, 515, 556, 499, 486), -3.26, 0.015, 0.43, -0.1)


def upper_left():
    group = bough("13   •   Upper west")
    with Part("High fork", group) as p:
        branch(
            p,
            [(611, 413, 0.06, 2), (604, 384, 0.06, 10), (555, 375, 0, 12), (524, 341, 0.07, 8), (408, 309, 0.38, 2)],
            "Cedar",
        )
        branch(p, [(518, 347, 0.12, 7), (463, 349, -0.16, 8), (424, 364, -0.31, 4)], "Rust")
    with Sprays("Shade beneath the left fork", group) as p:
        spray(p, "Deep pine", 32, (519, 266, 555, 302, 463, 391, 457, 425), 0.12, 0.29, -0.68)
        spray(p, "Bottle", 29, (502, 265, 450, 306, 453, 392, 435, 405), 0.42, 0.259, -0.73)
        spray(p, "Spruce", 31, (485, 282, 442, 333, 359, 371, 367, 451), 0.7, -0.152, -0.16)
        spray(p, "Juniper", 32, (468, 287, 419, 360, 351, 313, 323, 450), 0.05, -0.19, 0.32)
        spray(p, "Yew", 20, (507, 268, 444, 365, 297, 294, 289, 423), 0.76, -0.279, -0.25)
        spray(p, "Bottle", 32, (646, 211, 539, 225, 474, 323, 478, 401), 0.48, 0.234, -0.34)
        spray(p, "Forest", 34, (620, 225, 596, 276, 574, 384, 514, 398), 0.19, -0.123, 0.43)
    with Sprays("West • the falling wave", group) as p:
        spray(p, "Yew", 23, (636, 226, 552, 212, 432, 222, 419, 250), 0.78, 0.366, 0.24)
        spray(p, "Juniper", 30, (627, 213, 524, 211, 416, 285, 402, 258), 0.21, 0.194, 0.16)
        spray(p, "Fir", 30, (636, 217, 520, 193, 405, 319, 392, 278), -0.22, 0.144, -0.06)
        spray(p, "Spruce", 28, (596, 215, 479, 235, 359, 408, 316, 349), -0.72, 0.03, 0.5)
        spray(p, "Frost", 29, (625, 213, 497, 189, 351, 424, 324, 298), -1.23, -0.106, 0.3)
        spray(p, "Surf", 35, (626, 212, 533, 214, 434, 405, 354, 371), -1.57, -0.096, -0.44)
        spray(p, "Jade", 35, (613, 218, 567, 263, 478, 344, 443, 398), -1.96, -0.091, -0.27)
        spray(p, "Beryl", 27, (628, 219, 533, 233, 547, 352, 463, 371), -1.51, -0.188, 0.22)

        spray(p, "Jade", 28, (639, 218, 519, 234, 413, 441, 351, 372), -1.98, -0.12, 0.44)
        spray(p, "Beryl", 23, (635, 213, 540, 233, 508, 406, 450, 386), -2.16, -0.19, -0.27)
        spray(p, "Needles", 23, (633, 216, 511, 235, 408, 305, 399, 235), -0.38, -0.13, 0.43)


def upper_right():
    group = bough("14   •   Upper east")
    with Part("Opposite fork", group) as p:
        branch(
            p,
            [(629, 348, 0, 7), (669, 328, 0.06, 9), (714, 338, 0.07, 12), (779, 404, -0.04, 8), (871, 438, 0.02, 1)],
            "Rust",
        )
    with Sprays("Behind the needles", group) as p:
        spray(p, "Bottle", 29, (643, 221, 612, 261, 649, 377, 713, 456), 0.52, 0.112, -0.46)
        spray(p, "Deep pine", 31, (658, 224, 651, 335, 748, 421, 821, 492), 0.38, 0.122, -0.33)
        spray(p, "Forest", 34, (734, 333, 792, 424, 906, 416, 903, 511), 0.75, 0.2, -0.61)
        spray(p, "Yew", 33, (756, 332, 839, 445, 931, 393, 939, 510), 0.21, 0.092, -0.58)
        spray(p, "Juniper", 24, (770, 320, 803, 458, 951, 339, 976, 469), 0.99, 0.121, 0.43)
        spray(p, "Orchard", 26, (638, 211, 743, 234, 805, 427, 852, 317), 0.55, 0.203, 0.5)
        spray(p, "Needles", 30, (649, 221, 710, 255, 848, 401, 875, 374), 0.1, 0.094, -0.43)
        spray(p, "Spruce", 31, (640, 209, 735, 262, 842, 443, 884, 397), -0.18, 0.063, 0.5)
    with Sprays("East • the crest", group) as p:
        spray(p, "Fir", 29, (641, 200, 686, 297, 721, 422, 796, 463), -0.67, 0.164, 0.4)
        spray(p, "Surf", 34, (640, 210, 744, 243, 875, 520, 919, 380), -1.34, -0.213, 0.43)
        spray(p, "Jade", 32, (642, 217, 700, 289, 770, 431, 864, 445), -1.27, -0.172, 0.02)
        spray(p, "Beryl", 32, (643, 207, 679, 310, 731, 437, 801, 462), -1.11, 0.02, 0.56)
        spray(p, "Jade", 35, (642, 200, 669, 307, 834, 402, 722, 447), -2.07, -0.136, -0.44)
        spray(p, "Spruce", 28, (643, 241, 692, 335, 787, 388, 707, 426), -1.63, -0.044, -0.47)
        spray(p, "Beryl", 25, (647, 222, 686, 331, 709, 365, 674, 397), -1.39, -0.239, 0.21)

        spray(p, "Surf", 29, (629, 213, 692, 304, 753, 497, 833, 437), -1.89, -0.31, 0.12)
        spray(p, "Jade", 19, (644, 213, 727, 334, 878, 494, 911, 370), -1.65, -0.08, -0.05)
        spray(p, "Orchard", 23, (638, 206, 700, 232, 832, 386, 854, 314), -0.86, 0.15, -0.19)
        spray(p, "Juniper", 24, (674, 253, 746, 354, 872, 349, 863, 361), -0.67, -0.031, -0.2)


def leader():
    group = bough("15   •   The crown")
    with Part("Leading shoot", group) as p:
        branch(
            p,
            [(590, 299, 0, 2), (602, 270, 0.04, 12), (665, 216, 0.2, 11), (647, 169, 0.35, 9), (642, 89, 0.23, 3.5)],
            "Cedar",
        )
        branch(p, [(660, 230, 0.13, 8), (695, 207, 0.19, 7), (746, 223, 0.17, 2)], "Rust")
    with Part("Bud", group) as p:
        p.ball("Jade", sight(637, 44, 0), (0.089, 0.098, 0.102), 16, 9)
    with Sprays("Chandelle • the shelter", group) as p:
        spray(p, "Forest", 25, (634, 65, 614, 141, 568, 173, 589, 221), 0.7, 0.197, 0)
        spray(p, "Bottle", 32, (643, 54, 660, 151, 594, 149, 603, 220), 0.47, 0.187, 0)
        spray(p, "Spruce", 24, (632, 76, 616, 101, 561, 178, 559, 230), 0.07, 0.138, 0)
        spray(p, "Forest", 27, (643, 87, 580, 133, 537, 155, 520, 225), 0.76, -0.087, 0.27)
        spray(p, "Juniper", 21, (628, 82, 571, 161, 482, 153, 458, 231), 0.16, 0.156, -0.7)
        spray(p, "Orchard", 25, (633, 62, 587, 158, 429, 177, 458, 236), 0.29, 0.335, 0)
        spray(p, "Yew", 28, (643, 69, 631, 156, 675, 171, 684, 226), 0.55, 0.177, 0.42)
        spray(p, "Forest", 27, (652, 124, 665, 196, 775, 230, 771, 283), 0.31, 0.33, 0.54)
        spray(p, "Juniper", 27, (649, 130, 693, 203, 831, 204, 807, 294), 0.06, 0.147, 0)
        spray(p, "Orchard", 24, (637, 116, 655, 211, 760, 248, 774, 173), -0.17, 0.264, 0.38)
        spray(p, "Quince", 26, (632, 50, 607, 132, 510, 199, 503, 127), -0.54, 0.053, 0.33)
    with Sprays("Chandelle • young growth", group) as p:
        spray(p, "Fir", 17, (640, 37, 628, 89, 552, 128, 536, 111), -0.21, -0.136, -0.33)
        spray(p, "Fir", 17, (637, 37, 646, 79, 676, 129, 701, 111), 0.24, -0.057, 0.29)
        spray(p, "Frost", 24, (632, 38, 646, 87, 711, 193, 743, 142), -0.77, 0.055, -0.12)
        spray(p, "Jade", 29, (640, 38, 612, 135, 653, 166, 698, 193), -0.91, -0.12, -0.34)
        spray(p, "Beryl", 26, (633, 36, 623, 98, 604, 149, 611, 181), -0.81, -0.037, 0.38)
        spray(p, "Frost", 21, (638, 33, 615, 69, 617, 142, 565, 146), -0.97, -0.207, -0.43)
        spray(p, "Surf", 25, (636, 36, 630, 85, 607, 183, 650, 193), -1.18, -0.147, 0.16)

        spray(p, "Beryl", 16, (638, 40, 630, 78, 551, 140, 536, 104), -0.59, 0.11, 0.13)
        spray(p, "Surf", 17, (638, 39, 635, 96, 644, 168, 679, 189), -1.32, -0.05, 0.06)
        spray(p, "Bottle", 23, (623, 115, 610, 140, 600, 184, 591, 229), -0.81, 0.06, 0.56)
        spray(p, "Yew", 24, (616, 100, 590, 175, 521, 158, 512, 219), -0.64, 0.16, 0.37)
        spray(p, "Orchard", 19, (653, 89, 665, 155, 754, 211, 776, 169), -0.53, 0.04, -0.4)
    group = bough("16   •   Green tassels")
    with Sprays("New shoots", group) as p:
        spray(p, "Juniper", 23, (656, 196, 578, 258, 594, 285, 553, 332), -1.23, 0.151, 0, -0.12)
        spray(p, "Yew", 31, (634, 214, 577, 254, 621, 308, 611, 345), -1.17, -0.022, 0.33, -0.12)
        spray(p, "Needles", 29, (650, 189, 665, 229, 557, 298, 632, 333), -0.98, 0.104, -0.47, -0.12)
        spray(p, "Orchard", 33, (647, 203, 588, 241, 495, 278, 556, 350), -2.01, -0.018, 0.27, -0.12)
        spray(p, "Orchard", 35, (648, 201, 589, 250, 614, 352, 684, 316), -2.34, -0.123, -0.39, -0.12)

        spray(p, "Needles", 22, (640, 197, 584, 232, 584, 304, 614, 341), -2.48, 0.13, 0.24, -0.10)
        spray(p, "Quince", 24, (641, 210, 594, 265, 657, 371, 683, 302), -2.58, 0.05, -0.26, -0.11)


def scholar():
    """A small onlooker from the sticker, hands folded behind his coat."""
    layer("20   •   The bishop")
    x, y = 1.83, -0.095
    floor = float(bank(x, y))
    body = pivot("George Berkeley", c.root, (x, y, floor - 0.047), Z(-0.385) @ S(1.021))
    with Part("Knee breeches", body) as p:
        for s in (-1, 1):
            with p.local(T((s * 0.136, -0.012 if s < 0 else 0.043, 0)) @ Z(s * 0.11)):
                p.loft(
                    "Lace",
                    [(0.08, 0.059, 0.056), (0.19, 0.051, 0.054), (0.28, 0.067, 0.066), (0.49, 0.064, 0.072)],
                    n=12,
                    samples=2,
                )
                p.loft(
                    "Cassock",
                    [
                        (0.334, 0.094, 0.097),
                        (0.35, 0.108, 0.109),
                        (0.415, 0.118, 0.120),
                        (0.6, 0.122, 0.137),
                        (0.672, 0.109, 0.109),
                    ],
                    n=16,
                    samples=2,
                )
                p.torus("Worsted", (0, 0, 0.351), 0.108, 0.011, 14, 5)
                p.ball("Gold", (s * 0.076, -0.067, 0.38), 0.017, 8, 5)
                p.ball("Sole", (0, -0.047, 0.048), (0.10, 0.162, 0.042), 14, 7, power=0.68)
                p.ball("Ink", (0, -0.048, 0.094), (0.094, 0.151, 0.068), 16, 9, X(0.21), power=0.79)
                p.ball("Ink", (0, -0.012, 0.136), (0.086, 0.094, 0.060), 12)
                p.box("Gilt", (0, -0.142, 0.146), (0.102, 0.018, 0.068), 0.008, 2, X(-0.6))
                p.box("Shoe", (0, -0.151, 0.152), (0.065, 0.009, 0.038), 0.004, 2, X(-0.6))
    with Part("Frock coat", body) as p:
        p.loft(
            "Waistcoat",
            [
                (0.549, 0.157, 0.149),
                (0.591, 0.22, 0.168),
                (0.9, 0.184, 0.155),
                (1.123, 0.206, 0.148),
                (1.245, 0.113, 0.102),
            ],
            n=18,
            samples=2,
        )
        # The cutaway coat wraps around the waistcoat. The hem falls away
        # towards the back and the lapels show a line of the shirt.
        rings = []
        for z, a, rx, ry in [
            (0.465, 0.58, 0.335, 0.234),
            (0.478, 0.58, 0.347, 0.249),
            (0.512, 0.55, 0.350, 0.245),
            (0.681, 0.46, 0.305, 0.211),
            (0.829, 0.35, 0.262, 0.191),
            (0.981, 0.24, 0.27, 0.19),
            (1.079, 0.21, 0.288, 0.183),
            (1.143, 0.23, 0.255, 0.168),
            (1.192, 0.14, 0.198, 0.14),
            (1.213, 0.09, 0.145, 0.12),
        ]:
            ring = []
            for r, angles in [(1, np.linspace(a, tau - a, 25)), (0.75, np.linspace(tau - a, a, 25))]:
                for t in angles:
                    drop = min(0, (z - 0.81) * 0.23) * (1 - cos(t))
                    ring.append((rx * sin(t) * r, -ry * cos(t) * r, z + drop))
            rings.append(ring)
        p.grid("Cassock", rings)
        for i in range(3):
            p.ball("Gilt", (0, -0.167 + 0.006 * i, 0.63 + 0.13 * i), (0.026, 0.016, 0.026), 10, 6)
        for s in (-1, 1):
            p.tube(
                "Cassock",
                [
                    (s * 0.17, -0.016, 1.165, 0.07),
                    (s * 0.24, 0.0, 1.046, 0.106),
                    (s * 0.303, 0.083, 0.882, 0.091),
                    (s * 0.28, 0.155, 0.793, 0.084),
                    (s * 0.17, 0.235, 0.747, 0.071),
                    (s * 0.067, 0.25, 0.740, 0.056),
                ],
                n=14,
                steps=3,
            )
            p.rod("Worsted", (s * 0.148, 0.24, 0.75), (s * 0.086, 0.264, 0.747), 0.081, 14, b=0.013)
            p.ball("Lace", (s * 0.077, 0.262, 0.747), (0.026, 0.066, 0.063), 12)
            p.ball("Scholar", (s * 0.022, 0.276, 0.745 + 0.026 * s), (0.078, 0.055, 0.053), 14)
        p.rod("Scholar", (0, 0, 1.182), (0, 0, 1.462), 0.125, n=18)
        p.loft(
            "Lace",
            [(1.155, 0.15, 0.142), (1.19, 0.189, 0.185), (1.309, 0.154, 0.151), (1.313, 0.14, 0.137)],
            n=22,
            samples=2,
        )
        for s in (-1, 1):
            p.relief(
                "Lace",
                [(s * 0.012, 1.261), (s * 0.108, 1.254), (s * 0.144, 0.975), (s * 0.014, 0.962)],
                0.037,
                0.011,
                T((0, -0.206, 1.1)) @ X(-0.151) @ T((0, 0, -1.1)),
            )
    head = pivot("Looking up", body, (0, -0.005, 1.627), Z(-0.22) @ X(-0.503) @ Y(0.09))
    likeness(head)
    wig(head)


def likeness(head):
    with Part("Portrait", head) as p:
        p.loft(
            "Scholar",
            [
                (-0.426, 0.059, 0.069, 0, -0.064),
                (-0.412, 0.156, 0.155, 0, -0.054),
                (-0.352, 0.252, 0.260, 0, -0.023),
                (-0.233, 0.314, 0.310),
                (-0.057, 0.334, 0.329),
                (0.108, 0.329, 0.333),
                (0.262, 0.314, 0.298),
                (0.363, 0.253, 0.246),
                (0.414, 0.115, 0.108),
            ],
            n=26,
            power=0.842,
            samples=3,
        )
        for s in (-1, 1):
            p.ball("Hazelnut", (0.131 * s, -0.309, -0.009), (0.044, 0.025, 0.048), 16, 10, Z(s * 0.28))
            p.tube(
                "Brows",
                [
                    (0.054 * s, -0.33, 0.116, 0.005),
                    (0.075 * s, -0.331, 0.12, 0.031),
                    (0.167 * s, -0.302, 0.124, 0.034),
                    (0.208 * s, -0.279, 0.119, 0.027),
                    (0.218 * s, -0.27, 0.106, 0.005),
                ],
                n=10,
                steps=3,
            )
            p.ball("Peach", (s * 0.325, -0.032, -0.104), (0.066, 0.044, 0.093), 14, 9)
        p.loft(
            "Copper",
            [
                (-0.146, 0.019, 0.02, 0, -0.377),
                (-0.131, 0.056, 0.059, 0, -0.378),
                (-0.085, 0.068, 0.074, 0, -0.376),
                (-0.015, 0.058, 0.057, 0, -0.359),
                (0.058, 0.036, 0.038, 0, -0.343),
                (0.093, 0.01, 0.012, 0, -0.329),
            ],
            n=16,
            samples=2,
        )
        p.ball("Blush", (0, -0.308, -0.221), (0.068, 0.014, 0.016), 12, 7)


def wig(head):
    with Part("Powdered curls", head) as p:
        p.ball("Flock", (0, 0.206, 0.068), (0.395, 0.311, 0.435), 26, 16, power=0.81)
        p.ball("Powder", (0, 0.011, 0.338), (0.369, 0.36, 0.205), 22)
        for s in (-1, 1):
            p.ball("Flock", (s * 0.36, 0.022, -0.042), (0.112, 0.205, 0.36), 18)
            # Pair the narrow curls at the part, then follow the hairline
            # down each temple. The side rolls cover the ears.
            for i, (x, y, z, r) in enumerate(
                [
                    (0.053, -0.231, 0.393, 0.113),
                    (0.151, -0.212, 0.382, 0.119),
                    (0.25, -0.191, 0.343, 0.123),
                    (0.317, -0.157, 0.275, 0.125),
                    (0.367, -0.122, 0.165, 0.126),
                    (0.374, -0.11, 0.039, 0.12),
                    (0.393, -0.105, -0.086, 0.108),
                    (0.39, -0.082, -0.211, 0.104),
                    (0.35, -0.061, -0.329, 0.105),
                    (0.30, -0.035, -0.402, 0.086),
                ]
            ):
                p.ball(
                    "Powder",
                    (s * x, y, z),
                    (r * 0.84, r * 1.59, r),
                    12,
                    8,
                    Z(0.28 * s) @ X(0.32 if i < 4 else -0.26) @ Y(s * 0.34),
                )
            for j in range(5):
                p.ball(
                    "Flock",
                    (s * (0.357 - 0.008 * j), 0.159, 0.192 - 0.145 * j),
                    (0.133, 0.153, 0.115),
                    11,
                    7,
                    X(-0.27),
                )
        for j in range(7):
            a = (j - 3) * 0.377
            p.ball(
                "Powder",
                (0.37 * sin(a), 0.163 + 0.256 * cos(a), -0.18),
                (0.099, 0.114, 0.295),
                11,
                7,
                Z(-a) @ X(-0.056),
            )


def cone(p, seed):
    """Small woody scales spring from the axis and curl away at the lip."""
    rng = Random(seed)
    p.rod("Rust", (0, 0, 0.211), (0, 0, 0.377), 0.020, end=0.021)
    p.loft(
        "Cone heart",
        [
            (-0.283, 0.017, 0.021),
            (-0.203, 0.087, 0.087),
            (-0.044, 0.137, 0.137),
            (0.092, 0.14, 0.14),
            (0.192, 0.092, 0.092),
            (0.25, 0.021, 0.021),
        ],
        13,
    )
    wash = [0.69] * len(p.verts)
    # Lower edge, radius, height, scale count and offset from the previous row.
    rows = [
        (-0.291, 0.077, 0.145, 4, 0.55),
        (-0.226, 0.132, 0.166, 5, 0.10),
        (-0.148, 0.177, 0.18, 5, 0.54),
        (-0.057, 0.205, 0.189, 6, 0.945),
        (0.039, 0.216, 0.17, 6, 0.427),
        (0.127, 0.188, 0.146, 5, 0.066),
    ]
    # A thin, broad fan with a rounded outer face and a darker return.
    profile = [
        (0.0, 0.27, 0.891, 0.051, 0.59),
        (0.074, 0.72, 0.935, 0.081, 1.525),
        (0.19, 0.958, 0.905, 0.122, 1.07),
        (0.517, 1.0, 0.731, 0.152, 0.57),
        (0.81, 0.701, 0.52, 0.142, 0.58),
        (1.0, 0.24, 0.139, 0.090, 0.53),
    ]
    x, y = c.circle(10, 0.716).T
    phase = rng.uniform(-0.42, 0.42)
    for j, (z, r, h, n, start) in enumerate(rows):
        for i in range(n):
            phi = phase + tau * (start + i + rng.uniform(-0.037, 0.037)) / n
            half = pi * 1.134 / n
            tone = rng.uniform(0.94, 1.04)
            radius = r * rng.uniform(0.970, 1.031)
            height = z + rng.uniform(-0.007, 0.007)
            rings = []
            for t, w, d, thick, light in profile:
                a = phi + half * w * x + 0.072 * t
                rho = radius * d - h * thick * y
                zz = height + h * (t + 0.184 * w * x**2 + 0.044 * w * x + 0.022 * y)
                rings.append(np.column_stack((rho * np.sin(a), -rho * np.cos(a), zz)))
                wash.extend(light * tone * (1.0 - 0.112 * y))
            mat = "Fir bark" if j < 2 else ("Honey scales" if (i + 3 * j) % 4 == 1 or j == 5 else "Amber scales")
            p.grid(mat, rings)
    return wash


def fruit(group, socket, base, lift=0.235):
    """Fit the stalk into a curving twig, back to the parent branch."""
    tip = socket @ V((0, 0, 0.355))
    mid = (tip + base) * 0.5 + V((0.017, 0, lift))
    with Part("Cone stem", group) as p:
        p.tube("Rust", [(*base, 0.057), (*mid, 0.025), (*tip, 0.021)], n=9, steps=4)
    with Part("Fir cone", group, socket, sharp=115) as p:
        wash = cone(p, int(group.name[:2]))
    c.glaze(p.obj, wash)


def cones():
    for idx, u, v, y, size, tilt, seam in [
        (13, 405, 431, -1.511, 1.13, 0.133, (458, 348, -0.14)),
        (14, 856, 471, -0.984, 0.99, -0.19, (779, 404, -0.04)),
        (15, 695, 233, -0.922, 0.94, -0.19, (666, 212, 0.18)),
        (11, 854, 616, -1.101, 0.76, -0.22, (810, 573, 0.19)),
    ]:
        group = next(ob for ob in c.root.children if ob.name.startswith(str(idx)))
        layer(group.name)
        socket = T(sight(u, v, y)) @ Y(tilt) @ X(-0.07) @ S(size)
        fruit(group, socket, V(sight(*seam)))

    # A pair under the branches at the back.
    for idx, at, base, tilt, size, lift in [
        (18, (-1.51, 2.29, 5.92), (-1.47, 1.73, 7.04), -0.17, 0.96, 0.235),
        (19, (1.893, 2.153, 8.414), (1.45, 1.19, 8.98), 0.19, 0.84, -0.123),
    ]:
        group = next(ob for ob in c.root.children if ob.name.startswith(str(idx)))
        layer(group.name)
        fruit(group, T(at) @ Y(tilt) @ X(-0.12) @ S(size), V(base), lift)


def rosette(p, rng, x, y, size, n=8):
    z = bank(x, y)
    for j in range(n):
        a = j * 2.39996 + x
        r = size * rng.uniform(0.72, 1.12)
        length = r * (1.121 - 0.39 * j / n)
        height = r * (0.075 + 0.49 * j / n - 0.205 * max(0, -sin(a)) - 0.102 * max(0, cos(a)))
        m = rng.choice(["Bog myrtle", "Spurge", "Olive", "Dapple"])
        p.leaf(
            m,
            (x, y, z - 0.047),
            (x + length * cos(a), y + length * sin(a), z + height),
            0.302 * r,
            bow=(0, 0, 0.272 * r),
            width=(-sin(a), cos(a), 0),
            depth=0.521,
            n=8 if n > 8 else 7,
            segments=6 if n > 8 else 5,
            tip=0.174,
        )


def flower(p, x, y, h, scale, tilt, pink=False):
    z = bank(x, y)
    center = (x, y, z + h)
    p.rod("Woodland", (x, y + 0.115, z - 0.106), center, scale * 0.13, n=7)
    with p.local(T(center) @ Z(tilt) @ X(0.94) @ Z(x + y) @ S(scale)):
        for j in range(5):
            a = j * tau / 5
            with p.local(Z(a)):
                petal = ("Heather" if j % 3 else "Aster") if pink else ("Petal" if j % 2 else "Parchment")
                p.ball(petal, (0, 0.60, 0.05), (0.374, 0.535, 0.221), 10, 6, X(0.19), power=0.88)
        p.ball("Marigold", (0, 0, 0.14), (0.315, 0.315, 0.262), 10, 7)


def heather(p, x, y, h, dx, dy, rng):
    b = V((x, y, float(bank(x, y))))
    p.rod("Woodland", b - V((0, 0, 0.05)), b + V((dx, dy, h)), 0.019, 7, end=0.009)
    for j in range(9):
        f = j / 8
        a = j * 2.39996
        r = 0.055 * (1 - f * 0.48)
        at = b + V((dx, dy, h)) * (0.38 + 0.62 * f) + V((r * cos(a), r * sin(a), 0))
        p.ball(rng.choice(["Heather", "Foxglove", "Aster"]), at, (r, r, r * 1.6), 7, 4, Z(a) @ Y(0.55))


def garden():
    layer("21   •   Small things")
    rng = Random(823)
    with Part("Pebbles") as p:
        for x, y, r, m in [
            (-1.80, -1.52, 0.345, "Sandstone"),
            (-1.24, -1.81, 0.231, "Pebble"),
            (2.38, -0.59, 0.208, "Granite"),
            (-2.60, -0.38, 0.178, "Shale"),
            (0.51, 1.73, 0.22, "Shale"),
            (1.64, 1.12, 0.37, "Granite"),
            (-1.96, 1.01, 0.26, "Pebble"),
            (0.85, -1.60, 0.084, "Granite"),
            (2.43, -0.35, 0.10, "Shale"),
        ]:
            p.ball(m, (x, y, bank(x, y) + 0.049), (r, r * 0.94, r * 0.63), 14, 9, Z(r * 8) @ Y(0.21))
    with Part("Primroses") as p:
        for x, y, size, h, tone, a in [
            (-0.49, -1.667, 0.56, 0.427, False, 0.03),
            (-2.48, -0.57, 0.55, 0.43, False, -0.46),
            (2.50, 0.11, 0.47, 0.34, True, 0.34),
            (0.61, 0.73, 0.579, 0.576, False, 0.5),
            (-1.69, 1.40, 0.42, 0.394, True, 2.83),
            (1.12, 1.61, 0.35, 0.35, False, 3.35),
        ]:
            rosette(p, rng, x, y, size * 1.026, n=14)
            for dx, dy, dz in [(-0.39, -0.05, 0.077), (0.089, -0.591, 0.028), (0.586, -0.30, 0.046)]:
                flower(
                    p,
                    x + size * dx,
                    y + size * dy,
                    h + dz,
                    size * rng.uniform(0.251, 0.323) * (1.14 if dx < 0 else 1),
                    a + rng.uniform(-0.59, 0.59),
                    tone,
                )
    with Part("Heather") as p:
        for x, y, angle, size in [
            (-1.92, -0.32, -0.24, 1.09),
            (-2.26, 0.61, 0.27, 0.79),
            (0.37, 1.35, 0.42, 0.667),
            (2.26, 0.49, 0.10, 0.37),
        ]:
            rosette(p, rng, x, y, size * 0.51)
            for j in range(4):
                heather(
                    p,
                    x + 0.09 * j,
                    y + 0.04 * j,
                    rng.uniform(0.54, 0.98) * size,
                    size * (angle + 0.16 * (j - 1.5)),
                    rng.uniform(-0.12, 0.26),
                    rng,
                )
    with Part("Ground cover") as p:
        for x, y, size in [
            (-2.83, 0.47, 0.32),
            (-2.17, 0.08, 0.38),
            (0.88, 0.43, 0.32),
            (-1.27, -0.66, 0.26),
            (1.33, 0.82, 0.31),
            (2.79, -0.05, 0.19),
            (-0.82, -1.33, 0.25),
            (-0.396, -1.954, 0.336),
            (0.69, 0.55, 0.541),
            (-2.635, -0.304, 0.483),
            (-0.46, 1.75, 0.35),
            (0.35, 1.83, 0.22),
        ]:
            rosette(p, rng, x, y, size, n=8)


def grain(obj):
    """A wind in the grain at the bend of the trunk, fanning out into the roots."""
    mesh = obj.data
    coords = np.array([vert.co[:] for vert in mesh.vertices])
    x, y, z = coords.T
    dx = x + 0.385 - 0.347 * np.tanh(2.2 * (z - 4.97)) - 0.086 * np.cos(3 * z + 0.47)
    dy = y - 0.046 - 0.055 * np.cos(3.3 * z - 0.49)
    a = np.arctan2(dx, -dy)
    r = np.hypot(dx, dy)
    twist = np.sin(2.25 * z - 0.45 + 2.5 * np.minimum(r, 1.2)) + 0.38 * np.cos(4.0 * z + a)
    line = 14 * a + twist + 0.74 * np.cos(4.6 * z - 3 * a) + 0.37 * np.abs(x - z)
    # A continuous cylindrical texture follows the bend and turns out along the roots.
    phase = a + twist / 14 + 0.021 * np.cos(4.6 * z - 3 * a)
    mapping = np.column_stack((np.cos(phase), np.sin(phase), 0.091 * (z - r)))
    attr = mesh.attributes.new("Wood grain", "FLOAT_VECTOR", "POINT")
    attr.data.foreach_set("vector", mapping.astype("f").ravel())
    # A narrow grain line with a broader lighter band alongside.
    valley = (0.5 + 0.5 * np.cos(line)) ** 4
    height = (0.018 * np.sin(7 * a + twist) - 0.026 * valley) * np.clip(r * 1.9, 0, 1)
    normals = np.array([vert.normal[:] for vert in mesh.vertices])
    mesh.vertices.foreach_set("co", (coords + normals * height[:, None]).astype("f").ravel())
    mesh.update()
    wash = (
        1.02
        + 0.127 * np.sin(line + 1.75)
        + 0.078 * np.sin(6 * a + 0.8 * twist)
        - 0.57 * valley
        - 0.103 * np.cos(25 * a + 3 * twist)
        + 0.075 * np.sin(32 * a + 6 * twist)
        + 0.04 * np.cos(27 * x - 37 * y + z)
    )
    c.glaze(obj, wash)


def front_and_back():
    group = bough("22   •   Twisting tips")
    with Sprays("West • front skirt", group) as p:
        spray(p, "Forest", 33, (583, 433, 476, 411, 467, 511, 479, 593), -2.04, 0.24, 0.25)
        spray(p, "Fir", 27, (609, 419, 470, 414, 416, 602, 467, 582), -2.93, -0.26, 0.63)
        spray(p, "Spruce", 22, (596, 422, 486, 442, 503, 539, 514, 572), -2.18, 0.16, -0.25)
        spray(p, "Jade", 26, (583, 429, 419, 439, 429, 621, 389, 628), -2.92, -0.45, 0.18)
        spray(p, "Surf", 31, (592, 425, 437, 440, 346, 633, 416, 645), -3.28, -0.55, 0.27)
        spray(p, "Frost", 24, (588, 421, 442, 445, 382, 650, 296, 622), -2.85, -0.45, -0.17)
        spray(p, "Spruce", 29, (590, 415, 413, 414, 415, 634, 324, 663), -1.99, -0.18, -0.46)
        spray(p, "Deep pine", 26, (585, 424, 466, 386, 458, 634, 435, 648), -2.05, -0.06, 0.44)
    with Sprays("East • over Berkeley", group) as p:
        spray(p, "Orchard", 29, (671, 405, 766, 479, 789, 599, 716, 563), -3.04, -0.29, -0.19)
        spray(p, "Juniper", 22, (649, 411, 727, 441, 752, 618, 686, 570), -2.89, -0.25, 0.36)
        spray(p, "Forest", 26, (663, 422, 737, 430, 721, 590, 698, 580), -2.11, -0.25, 0.36)
        spray(p, "Juniper", 23, (696, 436, 787, 438, 859, 629, 914, 588), -2.07, -0.26, 0.31)
        spray(p, "Forest", 24, (698, 457, 795, 473, 825, 591, 828, 612), -1.78, -0.12, 0.15)
        spray(p, "Yew", 28, (666, 455, 739, 469, 774, 558, 768, 620), -1.25, -0.08, 0.35)
    with Sprays("Under the crown", group) as p:
        spray(p, "Deep pine", 21, (628, 99, 665, 191, 520, 196, 545, 248), -0.92, 0.16, -0.54)
        spray(p, "Forest", 18, (630, 97, 656, 174, 535, 172, 562, 227), -1.23, 0.14, -0.13)
        spray(p, "Jade", 22, (639, 52, 594, 89, 595, 170, 516, 172), -0.886, 0.038, 0.19)
        spray(p, "Beryl", 19, (641, 43, 607, 57, 604, 120, 533, 109), -0.739, 0.06, -0.24)
        spray(p, "Frost", 14, (634, 43, 674, 75, 656, 139, 704, 104), -0.48, -0.07, -0.07)
        spray(p, "Yew", 18, (638, 71, 659, 146, 757, 207, 765, 177), -0.49, -0.01, 0.14)
        spray(p, "Orchard", 20, (655, 120, 691, 203, 817, 184, 803, 257), -0.56, 0.06, 0.04)
    with Sprays("To the ridge", group) as p:
        with p.local(Z(pi)):
            spray(p, "Surf", 29, (611, 46, 583, 149, 559, 160, 498, 138), -1.07, -0.05, 0.24)
            spray(p, "Jade", 24, (608, 49, 573, 131, 633, 169, 645, 193), -1.59, -0.16, -0.28)
            spray(p, "Orchard", 35, (591, 202, 697, 257, 716, 389, 849, 330), -1.87, -0.44, -0.41)
            spray(p, "Juniper", 28, (604, 194, 614, 266, 505, 367, 401, 330), -2.26, -0.24, 0.44)
            spray(p, "Beryl", 31, (598, 204, 665, 247, 538, 360, 582, 396), -2.91, -0.28, 0.06)
            spray(p, "Jade", 28, (613, 201, 692, 249, 571, 406, 648, 381), -2.95, -0.36, 0.19)
            spray(p, "Spruce", 32, (616, 202, 725, 226, 601, 392, 706, 426), -2.44, -0.43, 0.39)
            spray(p, "Needles", 34, (622, 397, 501, 396, 467, 552, 275, 527), -1.88, -0.25, 0.12)
            spray(p, "Fir", 32, (612, 405, 699, 426, 793, 646, 895, 571), -2.09, -0.15, 0.35)
            spray(p, "Jade", 33, (610, 392, 696, 417, 774, 611, 843, 595), -2.61, -0.23, 0.12)
            spray(p, "Orchard", 36, (575, 379, 659, 421, 510, 561, 512, 526), -3.36, -0.33, 0.04)

    with Sprays("Turning towards the light", group) as p:
        with p.local(Z(pi * 0.5)):
            spray(p, "Forest", 32, (613, 443, 495, 459, 362, 575, 305, 580), -1.36, -0.11, 0.33)
            spray(p, "Juniper", 33, (623, 424, 554, 461, 342, 613, 291, 543), -1.65, -0.36, -0.43)
            spray(p, "Needles", 24, (618, 429, 498, 452, 394, 594, 319, 543), -2.03, -0.47, -0.31)
            spray(p, "Fir", 30, (615, 412, 491, 411, 484, 594, 399, 593), -2.51, -0.31, 0.24)
            spray(p, "Yew", 31, (638, 411, 501, 457, 467, 592, 511, 619), -2.59, -0.26, 0.22)
            spray(p, "Spruce", 34, (611, 398, 661, 459, 695, 560, 713, 582), -2.46, -0.1, -0.22)
            spray(p, "Jade", 29, (629, 407, 767, 455, 838, 634, 887, 579), -1.96, 0.18, 0.42)
            spray(p, "Beryl", 34, (621, 402, 732, 373, 811, 548, 933, 504), -1.91, -0.23, 0.22)
            spray(p, "Jade", 25, (636, 196, 561, 202, 511, 422, 418, 388), -1.72, -0.16, 0.26)
            spray(p, "Spruce", 28, (653, 197, 555, 278, 475, 375, 465, 431), -1.88, -0.23, -0.41)
            spray(p, "Beryl", 25, (621, 205, 583, 284, 487, 393, 512, 458), -1.99, -0.31, 0.33)
            spray(p, "Fir", 23, (635, 211, 732, 293, 746, 376, 819, 355), -1.71, -0.06, 0.39)
            spray(p, "Jade", 24, (630, 52, 628, 132, 523, 167, 504, 151), -0.82, -0.28, -0.37)
            spray(p, "Spruce", 22, (632, 58, 604, 139, 559, 142, 558, 206), -1.15, -0.08, 0.35)
    with Sprays("The shaded side", group) as p:
        with p.local(Z(-pi * 0.5)):
            spray(p, "Yew", 32, (608, 419, 719, 456, 883, 636, 945, 575), -1.54, -0.35, -0.13)
            spray(p, "Beryl", 29, (611, 422, 758, 406, 837, 632, 881, 615), -1.69, -0.29, 0.18)
            spray(p, "Jade", 35, (614, 400, 719, 353, 800, 581, 930, 535), -1.86, -0.32, 0.28)
            spray(p, "Frost", 26, (614, 433, 724, 418, 816, 533, 849, 594), -2.05, -0.18, -0.34)
            spray(p, "Beryl", 31, (617, 400, 719, 438, 811, 570, 769, 611), -2.21, -0.38, -0.48)
            spray(p, "Orchard", 27, (609, 423, 547, 453, 363, 673, 314, 594), -2.02, -0.5, 0.48)
            spray(p, "Yew", 24, (611, 428, 461, 433, 439, 591, 382, 604), -2.09, -0.23, 0.37)
            spray(p, "Fir", 29, (620, 201, 686, 249, 734, 459, 835, 416), -1.66, -0.24, 0.31)
            spray(p, "Spruce", 33, (623, 198, 716, 257, 683, 441, 738, 457), -2.11, -0.12, -0.29)
            spray(p, "Juniper", 24, (612, 206, 520, 296, 500, 389, 395, 356), -1.53, -0.38, 0.57)
            spray(p, "Spruce", 22, (619, 55, 661, 126, 707, 201, 742, 177), -0.73, -0.29, 0.4)
            spray(p, "Fir", 22, (617, 66, 583, 149, 499, 161, 482, 126), -0.71, -0.17, -0.3)
