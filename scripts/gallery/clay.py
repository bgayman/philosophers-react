"""Sculpting tools for the gallery pieces. Coordinates are Z-up.
Objects remain named and editable in the studio. Only the exports are batched.
"""

import random
from contextlib import contextmanager
from functools import lru_cache
from math import cos, pi, sin
from math import radians as rad

import bmesh
import bpy
import numpy as np
from mathutils import Euler, Matrix, Vector

V = Vector
I = Matrix.Identity(4)
X = lambda a: Matrix.Rotation(a, 4, "X")
Y = lambda a: Matrix.Rotation(a, 4, "Y")
Z = lambda a: Matrix.Rotation(a, 4, "Z")
T = Matrix.Translation
S = lambda q: Matrix.Diagonal((*((q, q, q) if np.isscalar(q) else q), 1))


def pose(p=(0, 0, 0), r=(0, 0, 0), s=1):
    return T(p) @ (r if isinstance(r, Matrix) else Euler(r).to_matrix().to_4x4()) @ S(s)


def unit(v):
    return v / max(np.linalg.norm(v), 1e-12)


def mix(a, b, t):
    return a * (1 - t) + b * t


def ease(t):
    t = max(0, min(1, t))
    return t * t * (3 - 2 * t)


def between(t, a, b):
    return ease((t - a) / (b - a))


def keys(t, points):
    for (a, x), (b, y) in zip(points, points[1:]):
        if t <= b:
            return mix(np.asarray(x), np.asarray(y), between(t, a, b))
    return points[-1][1]


def spline(rows, samples=4, loop=False):
    data = np.array(rows, float)
    if samples == 1:
        return data
    pad = np.vstack(
        [data[-1:] if loop else 2 * data[0] - data[1], data, data[:2] if loop else 2 * data[-1] - data[-2]]
    )
    a, b, c, d = [pad[i : i + len(pad) - 3, None, :] for i in range(4)]
    t = np.arange(samples)[None, :, None] / samples
    out = (b + 0.5 * t * ((c - a) + t * ((2 * a - 5 * b + 4 * c - d) + t * (-a + 3 * b - 3 * c + d)))).reshape(
        -1, data.shape[1]
    )
    return out if loop else np.vstack([out, data[-1]])


def lin(code):
    v = np.array([int(code[i : i + 2], 16) / 255 for i in (0, 2, 4)])
    return np.where(v <= 0.04045, v / 12.92, ((v + 0.055) / 1.055) ** 2.4)


def srgb(x):
    return np.where(x < 0.0031308, 12.92 * x, 1.055 * np.maximum(x, 0) ** (1 / 2.4) - 0.055)


MATERIALS = {}
KIND = {
    "clay": (0.62, 0.0),
    "metal": (0.32, 0.7),
    "brass": (0.31, 0.62),
    "satin": (0.46, 0.08),
    "glass": (0.27, 0.13),
    "water": (0.21, 0.12),
    "glow": (0.30, 0.05),
    "silk": (0.55, 0.0),
    "wood": (0.48, 0.0),
    "matte": (0.81, 0.0),
}


def dye(name, code, kind="clay", grain=0):
    mat = bpy.data.materials.get(name)
    if mat and name in MATERIALS:
        return name
    if mat is None:
        mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    sh = nt.nodes.get("Principled BSDF")
    rgba = (*lin(code), 1)
    sh.inputs["Base Color"].default_value = mat.diffuse_color = rgba
    rough, metal = KIND[kind]
    sh.inputs["Roughness"].default_value = mat.roughness = rough
    sh.inputs["Metallic"].default_value = mat.metallic = metal
    if kind == "glow":
        sh.inputs["Emission Color"].default_value = rgba
        sh.inputs["Emission Strength"].default_value = 2.8
    if kind == "water" and "Coat Weight" in sh.inputs:
        sh.inputs["Coat Weight"].default_value = 0.25
        sh.inputs["Coat Roughness"].default_value = 0.155
    if grain or kind == "wood":
        noise = nt.nodes.new("ShaderNodeTexNoise")
        noise.inputs["Scale"].default_value = grain or 7
        noise.inputs["Detail"].default_value = 3
        noise.inputs["Roughness"].default_value = 0.65
        coord = nt.nodes.new("ShaderNodeTexCoord")
        noise.location = (-680, 40)
        coord.location = (-1170, 40)
        src = coord.outputs["Object"]
        if kind == "wood":
            sc = nt.nodes.new("ShaderNodeVectorMath")
            sc.operation = "MULTIPLY"
            sc.location = (-895, 40)
            sc.inputs[1].default_value = (0.22, 1.2, 3.7)
            nt.links.new(src, sc.inputs[0])
            src = sc.outputs[0]
        nt.links.new(src, noise.inputs["Vector"])
        ramp = nt.nodes.new("ShaderNodeValToRGB")
        ramp.location = (-420, 280)
        depth = 0.30 if kind == "wood" else (0.24 if kind == "matte" else 0.092)
        for k, stop in enumerate(ramp.color_ramp.elements):
            stop.position = 0.24 + 0.52 * k
            stop.color = (*np.minimum(1.1, np.array(rgba[:3]) * (1 + depth * (2 * k - 1))), 1)
        nt.links.new(noise.outputs["Fac"], ramp.inputs[0])
        nt.links.new(ramp.outputs[0], sh.inputs["Base Color"])
        bump = nt.nodes.new("ShaderNodeBump")
        bump.inputs["Strength"].default_value = 0.25 if kind in ("wood", "matte") else 0.115
        bump.inputs["Distance"].default_value = 0.013 if kind in ("wood", "matte") else 0.005
        bump.location = (-395, -160)
        nt.links.new(noise.outputs[0], bump.inputs["Height"])
        nt.links.new(bump.outputs[0], sh.inputs["Normal"])
    mat["pigment"] = code
    mat["kind"] = kind
    MATERIALS[name] = mat
    return name


def paint(name):
    if name not in MATERIALS:
        dye(name, name)
    return MATERIALS[name]


FPS = 24
phase = 0


def start(name, seconds, unit_scale):
    global scene, root, fc, seconds_total, scale_m, root_layer, phase
    phase = 0
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.preferences.filepaths.save_version = 0
    bpy.context.preferences.edit.keyframe_new_interpolation_type = "LINEAR"
    random.seed(23)
    MATERIALS.clear()
    scene = bpy.context.scene
    scene.name = name
    seconds_total = seconds
    scale_m = unit_scale
    scene.unit_settings.system = "METRIC"
    scene.unit_settings.scale_length = unit_scale
    scene.unit_settings.length_unit = "CENTIMETERS"
    scene.render.fps = FPS
    scene.frame_start = 0
    scene.frame_end = seconds * FPS
    scene.frame_set(0)
    root_layer = layer("00   •   " + name)
    root = pivot(name, None)
    root.empty_display_size = 0.2
    return root


def layer(name):
    global fc
    fc = bpy.data.collections.get(name)
    if fc is None:
        fc = bpy.data.collections.new(name)
        scene.collection.children.link(fc)
    return fc


def pivot(name, parent, at=(0, 0, 0), r=(0, 0, 0), s=1):
    ob = bpy.data.objects.new(name, None)
    ob.empty_display_type = "PLAIN_AXES"
    ob.empty_display_size = 0.085
    fc.objects.link(ob)
    ob.parent = parent
    ob.matrix_basis = pose(at, r, s)
    return ob


def animate(ob, fn, key="rotation_euler", step=3):
    for f in range(0, scene.frame_end + 1, step):
        setattr(ob, key, fn(((f + phase) % scene.frame_end) / FPS))
        ob.keyframe_insert(key, frame=f)
    setattr(ob, key, fn(phase / FPS))
    return ob


@lru_cache(1024)
def brick(dim, bevel, n):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.scale(bm, vec=dim, verts=list(bm.verts))
    if bevel > 0:
        bm.normal_update()
        bmesh.ops.bevel(
            bm, geom=list(bm.edges), offset=min(min(dim) * 0.49, bevel), segments=n, profile=0.5, affect="EDGES"
        )
    bm.verts.index_update()
    result = ([v.co[:] for v in bm.verts], [[v.index for v in p.verts] for p in bm.faces])
    bm.free()
    return result


@lru_cache(512)
def joins(n, k, loop=False, caps=True, wrap=True):
    f = [
        (i * n + j, i * n + (j + 1) % n, (i + 1) % k * n + (j + 1) % n, (i + 1) % k * n + j)
        for i in range(k if loop else k - 1)
        for j in range(n if wrap else n - 1)
    ]
    if caps and not loop:
        f.extend([tuple(reversed(range(n))), tuple(range((k - 1) * n, k * n))])
    return f


@lru_cache(128)
def circle(n, power=1):
    a = np.arange(n) * 2 * pi / n
    co = np.stack([np.cos(a), np.sin(a)], axis=1)
    return np.sign(co) * np.abs(co) ** power


@lru_cache(256)
def sphere(n, k, power=1):
    arc = np.linspace(-pi / 2, pi / 2, k + 1)[1:-1]
    ring = circle(n, power)
    xy = ring[None, :, :] * (np.cos(arc) ** power)[:, None, None]
    zz = np.repeat((np.sign(arc) * np.abs(np.sin(arc)) ** power)[:, None, None], n, axis=1)
    verts = np.vstack([np.concatenate([xy, zz], axis=2).reshape(-1, 3), [0, 0, -1], [0, 0, 1]])
    j = (k - 1) * n
    faces = (
        joins(n, k - 1, False, False)
        + [(j, (i + 1) % n, i) for i in range(n)]
        + [(j + 1, j - n + i, j - n + (i + 1) % n) for i in range(n)]
    )
    return verts, faces


class Part:
    """Accumulate small handmade parts into a single editable, multi-material mesh."""

    def __init__(self, name, parent=None, mx=I, sharp=49):
        self.name = name
        self.parent = parent if parent is not None else root
        self.transform = mx
        self.verts = []
        self.faces = []
        self.mt = []
        self.mats = {}
        self.sharp = sharp

    def __enter__(self):
        return self

    def __exit__(self, exc, *_):
        if not exc:
            self.obj = self.build()

    @contextmanager
    def local(self, mx):
        initial = self.transform
        self.transform = initial @ mx
        try:
            yield self
        finally:
            self.transform = initial

    def add(self, mat, pts, faces, mx=None):
        tr = self.transform if mx is None else self.transform @ mx
        a = np.asarray(tr)
        v = np.asarray(pts) @ a[:3, :3].T + a[:3, 3]
        start = len(self.verts)
        self.verts.extend(v.tolist())
        self.faces.extend([tuple(start + i for i in f) for f in faces])
        self.mt.extend([self.mats.setdefault(mat, len(self.mats))] * len(faces))

    def box(self, mat, at, dim, b=0, n=None, rot=I):
        pts, faces = brick(tuple(dim), b, n or (3 if b >= 0.04 else 2))
        self.add(mat, pts, faces, T(at) @ rot)

    def ball(self, mat, at, d, n=12, k=None, rot=I, power=1):
        pts, faces = sphere(n, k or max(4, round(n * 0.62)), power)
        self.add(mat, pts * (np.ones(3) * d), faces, T(at) @ rot)

    def grid(self, mat, pts, loop=False, caps=True, wrap=True, mx=None):
        a = np.asarray(pts)
        k, n, _ = a.shape
        self.add(mat, a.reshape(-1, 3), joins(n, k, loop, caps, wrap), mx)

    def loft(self, mat, rows, n=16, power=1, samples=1, mx=None, loop=False, caps=True):
        """Closed horizontal sections (height, x radius, y radius, x, y)."""
        rows = spline([(*r, *([0] * (5 - len(r)))) for r in rows], samples, loop)
        ring = circle(n, power)
        xy = ring[None, :, :] * np.maximum(0.00003, rows[:, None, 1:3]) + rows[:, None, 3:5]
        zz = np.broadcast_to(rows[:, None, 0, None], xy.shape[:2] + (1,))
        self.grid(mat, np.concatenate([xy, zz], axis=2), loop, caps, mx=mx)

    def turn(self, mat, at, profile, n=20, rot=I, loop=False):
        self.loft(mat, [(h, r, r) for r, h in profile], n, mx=T(at) @ rot, loop=loop)

    def tube(self, mat, path, r=None, n=9, steps=1, side=None, loop=False, power=1, caps=True):
        # Width and thickness follow a transported frame, including on vertical stems.
        rows = spline(path, steps, loop)
        center = rows[:, :3]
        if loop:
            dirs = np.roll(center, -1, 0) - np.roll(center, 1, 0)
        else:
            dirs = np.gradient(center, axis=0)
        dirs /= np.maximum(np.linalg.norm(dirs, axis=1)[:, None], 1e-10)
        if side is None:
            side = np.eye(3)[np.argmin(abs(dirs[0]))]
            w = []
            for d in dirs:
                side = unit(side - d * np.dot(d, side))
                w.append(side)
            w = np.array(w)
        else:
            w = np.broadcast_to(np.array(side, float), dirs.shape).copy()
            w -= dirs * np.sum(w * dirs, axis=1)[:, None]
            w /= np.maximum(np.linalg.norm(w, axis=1)[:, None], 1e-10)
        up = np.cross(dirs, w)
        if r is not None:
            w *= r
            up *= r
        else:
            w *= np.maximum(rows[:, 3:4], 0.00002)
            up *= np.maximum(rows[:, 4:5] if rows.shape[1] > 4 else rows[:, 3:4], 0.00002)
        ring = circle(n, power)
        self.grid(
            mat,
            center[:, None, :] + w[:, None, :] * ring[None, :, 0:1] + up[:, None, :] * ring[None, :, 1:2],
            loop,
            caps,
        )

    def rod(self, mat, p, q, r, n=10, b=0, end=None):
        end = r if end is None else end
        if not b:
            self.tube(mat, [(*p, r), (*q, end)], n=n)
            return
        d = V(q) - V(p)
        L = d.length
        b = min(b, 0.87 * r, 0.87 * end, 0.42 * L)
        self.turn(
            mat,
            p,
            [
                (r - b, 0),
                (r - 0.27 * b, 0.27 * b),
                (r, b),
                (end, L - b),
                (end - 0.27 * b, L - 0.27 * b),
                (end - b, L),
            ],
            n,
            d.to_track_quat("Z", "Y").to_matrix().to_4x4(),
        )

    def torus(self, mat, at, r, b, n=24, k=7, rot=I):
        rx, ry = np.ones(2) * r
        co = circle(n)
        xy = (np.array([rx, ry]) + circle(k)[None, :, 0:1] * b) * co[:, None, :]
        zz = np.broadcast_to(circle(k)[None, :, 1:2] * b, (n, k, 1))
        self.grid(mat, np.concatenate([xy, zz], axis=2), True, mx=T(at) @ rot)

    def leaf(self, mat, a, b, w, bow=(0, 0, 0), width=(1, 0, 0), depth=0.38, n=7, segments=5, tip=0.02):
        start, delta = V(a), V(b) - V(a)
        path = []
        for i in range(segments + 1):
            u = i / segments
            c = start + delta * u + V(bow) * (4 * u * (1 - u))
            ww = w * max(0.11 if not i else tip, (max(0, sin(pi * u)) ** 0.69) * (1.19 - 0.42 * u))
            path.append((*c, ww, depth * ww))
        self.tube(mat, path, n=n, side=width)

    def relief(self, mat, pts, d, b=0, mx=None, n=2):
        """A bevelled relief from a silhouette in the XZ plane."""
        npts = len(pts)
        pts3 = [(x, y, z) for y in (-d / 2, d / 2) for x, z in pts]
        faces = joins(npts, 2)
        if b:
            bm = bmesh.new()
            vv = [bm.verts.new(v) for v in pts3]
            for f in faces:
                bm.faces.new([vv[i] for i in f])
            bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
            bm.normal_update()
            bmesh.ops.bevel(
                bm,
                geom=bm.edges[:],
                offset=min(b, d * 0.48),
                segments=n,
                profile=0.5,
                affect="EDGES",
                clamp_overlap=True,
            )
            bm.verts.index_update()
            pts3 = [v.co[:] for v in bm.verts]
            faces = [[v.index for v in f.verts] for f in bm.faces]
            bm.free()
        self.add(mat, pts3, faces, mx)

    def build(self):
        if not self.verts:
            return None
        data = bpy.data.meshes.new(self.name)
        data.from_pydata(self.verts, [], self.faces)
        for mat in self.mats:
            data.materials.append(paint(mat))
        data.polygons.foreach_set("material_index", np.asarray(self.mt, dtype=np.int32))
        bm = bmesh.new()
        bm.from_mesh(data)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
        bm.normal_update()
        if self.sharp:
            for f in bm.faces:
                f.smooth = True
            k = cos(rad(self.sharp))
            for e in bm.edges:
                if e.is_manifold:
                    e.smooth = e.link_faces[0].normal.dot(e.link_faces[1].normal) >= k
        bm.to_mesh(data)
        bm.free()
        data.update()
        if hasattr(data, "use_auto_smooth"):
            data.use_auto_smooth = True
        obj = bpy.data.objects.new(self.name, data)
        fc.objects.link(obj)
        obj.parent = self.parent
        return obj


def rounded(w, d, r, n=8):
    r = min(r, w * 0.4999, d * 0.4999)
    return [
        (i * (w * 0.5 - r) + r * cos(a), j * (d * 0.5 - r) + r * sin(a))
        for k, (i, j) in enumerate(((1, 1), (-1, 1), (-1, -1), (1, -1)))
        for a in np.linspace(k * pi / 2, (k + 1) * pi / 2, n + 1)
    ]


def block(p, m, pos, w, d, h, r, b=0.04, n=8):
    x, y, z = pos
    b = min(b, r * 0.95, h * 0.49)
    rows = (
        [(b, 0), (0.3 * b, 0.3 * b), (0, b), (0, h - b), (0.3 * b, h - 0.3 * b), (b, h)] if b else [(0, 0), (0, h)]
    )
    p.grid(
        m,
        [
            [(x + xx, y + yy, z + zz - h / 2) for xx, yy in rounded(w - 2 * v, d - 2 * v, r - v, n)]
            for v, zz in rows
        ],
    )


def glaze(obj, strength):
    """Per-vertex translucent wash. One pigment value feeds the Blender
    material and the mobile lighting ramp in both delivery formats."""
    mesh = obj.data
    strength = np.asarray(strength, dtype=np.float32)
    data = np.column_stack((strength, strength, strength, np.ones_like(strength)))
    mesh.color_attributes.new("Glaze", "FLOAT_COLOR", "POINT").data.foreach_set("color", data.ravel())
    for mat in mesh.materials:
        nt = mat.node_tree
        if nt.nodes.get("Underglaze"):
            continue
        attr = nt.nodes.new("ShaderNodeVertexColor")
        attr.name = "Underglaze"
        attr.layer_name = "Glaze"
        attr.location = (-462, 513)
        color = nt.nodes["Principled BSDF"].inputs["Base Color"]
        mult = nt.nodes.new("ShaderNodeMixRGB")
        mult.blend_type = "MULTIPLY"
        mult.location = (-212, 383)
        if color.links:
            nt.links.new(color.links[0].from_socket, mult.inputs[1])
        else:
            mult.inputs[1].default_value = color.default_value
        nt.links.new(attr.outputs["Alpha"], mult.inputs[0])
        nt.links.new(attr.outputs["Color"], mult.inputs[2])
        nt.links.new(mult.outputs[0], color)
