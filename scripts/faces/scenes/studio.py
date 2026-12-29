"""Small Blender modelling helpers for the selfie sets. Z up, camera looking along +Y."""

import sys
from contextlib import contextmanager
from functools import lru_cache
from math import cos, pi, sin, tau
from pathlib import Path

import bmesh
import bpy
from mathutils import Matrix, Vector

work = Path(sys.argv[sys.argv.index("--") + 1]).resolve()
scene = bpy.context.scene
_layer = scene.collection


@contextmanager
def layer(name):
    """Keep the elements of the working .blend independently editable."""
    global _layer
    parent = _layer
    _layer = bpy.data.collections.new(name)
    parent.children.link(_layer)
    try:
        yield _layer
    finally:
        _layer = parent


def turn(group, x, y, radians):
    """Turn the unparented pieces of a layer around a common vertical axis."""
    pivot = Matrix.Translation((x, y, 0))
    rotation = pivot @ Matrix.Rotation(radians, 4, "Z") @ pivot.inverted()
    for ob in group.objects:
        ob.matrix_world = rotation @ ob.matrix_basis


def rgb(code):
    return tuple((v / 255) ** 2.2 for v in bytes.fromhex(code))


@lru_cache(None)
def paint(color):
    if not isinstance(color, str):
        return color
    m = bpy.data.materials.new(color)
    m.use_nodes = True
    shade = m.node_tree.nodes["Principled BSDF"]
    if color.startswith("*"):
        tint, strength = color[1:].split("/")
        shade.inputs["Base Color"].default_value = (0, 0, 0, 1)
        shade.inputs["Emission Color"].default_value = (*rgb(tint), 1)
        shade.inputs["Emission Strength"].default_value = float(strength)
        m.cycles.emission_sampling = "NONE"
    else:
        shade.inputs["Base Color"].default_value = (*rgb(color), 1)
        shade.inputs["Roughness"].default_value = 0.84
        shade.inputs["Specular IOR Level"].default_value = 0.12
    m.diffuse_color = (*rgb(color[1:].split("/")[0] if color.startswith("*") else color), 1)
    return m


def obj(data, at, name):
    ob = bpy.data.objects.new(name, data)
    _layer.objects.link(ob)
    ob.location = at
    return ob


def solid(mesh, color, at, name, smooth=False):
    mesh.materials.append(paint(color))
    if smooth:
        mesh.polygons.foreach_set("use_smooth", [True] * len(mesh.polygons))
    return obj(mesh, at, name)


def mesh(color, points, faces, name="Detail", smooth=False):
    data = bpy.data.meshes.new(name)
    data.from_pydata(points, [], faces)
    data.update()
    return solid(data, color, (0, 0, 0), name, smooth)


def shape(bm, color, at, name, smooth=False):
    data = bpy.data.meshes.new(name)
    bm.to_mesh(data)
    bm.free()
    return solid(data, color, at, name, smooth)


def box(color, x, y, z, w, d, h, bevel=0, name="Block", segments=None):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.scale(bm, vec=(w, d, h), verts=list(bm.verts))
    if bevel:
        bm.normal_update()
        bmesh.ops.bevel(
            bm,
            geom=list(bm.edges),
            offset=min(bevel, 0.45 * min(w, d, h)),
            segments=segments or (3 if bevel >= 0.055 else 2 if bevel >= 0.014 else 1),
            profile=0.5,
            affect="EDGES",
        )
    return shape(bm, color, (x, y, z), name, (segments or 0) >= 4)


def ball(color, x, y, z, a, b=None, c=None, level=2, smooth=True):
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=level, radius=1)
    bmesh.ops.scale(bm, vec=(a, b or a, c or a), verts=list(bm.verts))
    return shape(bm, color, (x, y, z), "Sphere", smooth)


def rod(color, start, end, radius, top=None, n=10, smooth=True):
    a, b = Vector(start), Vector(end)
    bm = bmesh.new()
    bmesh.ops.create_cone(
        bm,
        cap_ends=True,
        cap_tris=False,
        segments=n,
        radius1=radius,
        radius2=radius if top is None else top,
        depth=(b - a).length,
    )
    ob = shape(bm, color, (a + b) / 2, "Rod")
    if smooth:
        for p in ob.data.polygons:
            p.use_smooth = len(p.vertices) <= 4
    ob.rotation_euler = (b - a).to_track_quat("Z", "Y").to_euler()
    return ob


def ring(color, x, y, z, r, tube, n=32, steps=6, rotation=(0, 0, 0)):
    points, faces = [], []
    for i in range(n):
        a = tau * i / n
        for j in range(steps):
            b = tau * j / steps
            points.append(((r + tube * cos(b)) * cos(a), tube * sin(b), (r + tube * cos(b)) * sin(a)))
            k, m = i * steps, (i + 1) % n * steps
            q = (j + 1) % steps
            faces.append((k + j, k + q, m + q, m + j))
    ob = mesh(color, points, faces, "Ring", True)
    ob.location = (x, y, z)
    ob.rotation_euler = rotation
    return ob


def sculta(part, color, at, scale=1):
    bpy.ops.import_scene.gltf(filepath=str(work / (part + ".glb")))
    (ob,) = [o for o in bpy.context.selected_objects if o.type == "MESH"]
    ob.rotation_mode = "XYZ"
    ob.location = at
    for group in list(ob.users_collection):
        group.objects.unlink(ob)
    _layer.objects.link(ob)
    ob.scale = (scale,) * 3
    ob.data.materials.clear()
    ob.data.materials.append(paint(color))
    return ob


def sky(color, strength):
    world = bpy.data.worlds.new("Ambient")
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes["Background"]
    bg.inputs["Color"].default_value = (*rgb(color), 1)
    bg.inputs["Strength"].default_value = strength


def light(color, power, at, size, target=None, sun=False):
    data = bpy.data.lights.new("Light", "SUN" if sun else "AREA" if target else "POINT")
    data.color, data.energy = rgb(color), power
    ob = obj(data, at, "Light")
    if target:
        if sun:
            data.angle = size
        else:
            data.shape, data.size = "DISK", size
        ob.rotation_euler = (Vector(target) - Vector(at)).to_track_quat("-Z", "Y").to_euler()
    else:
        data.shadow_soft_size = size


def profile(color, at, rings, n=12, smooth=True):
    """Circular sections, each (height, radius) or (height, radius, offset x, offset y)."""
    points = []
    for z, r, *offset in rings:
        x, y = offset or (0, 0)
        points.extend((x + r * cos(tau * i / n), y + r * sin(tau * i / n), z) for i in range(n))
    faces = [tuple(reversed(range(n))), tuple(range(len(points) - n, len(points)))]
    for k in range(0, len(points) - n, n):
        for i in range(n):
            j = (i + 1) % n
            faces.append((k + i, k + j, k + j + n, k + i + n))
    ob = mesh(color, points, faces, "Lathe", smooth)
    ob.location = at
    return ob


def horizon(y, stops, extent=0.7):
    """Emissive sky, with the stops placed at fractions of the view height."""
    m = bpy.data.materials.new("Sky")
    m.use_nodes = True
    nodes, links = m.node_tree.nodes, m.node_tree.links
    coords = nodes.new("ShaderNodeNewGeometry")
    scale = nodes.new("ShaderNodeMapRange")
    scale.inputs["From Min"].default_value = -extent * y
    scale.inputs["From Max"].default_value = extent * y
    separate = nodes.new("ShaderNodeSeparateXYZ")
    ramp = nodes.new("ShaderNodeValToRGB")
    m.diffuse_color = (*rgb(stops[-1][1]), 1)
    m["heights"] = [z * y for z, code in stops]
    m["colors"] = [rgb(code) for z, code in stops]
    stops = [(0.5 + z / (2 * extent), code) for z, code in stops]
    ramp.color_ramp.elements.remove(ramp.color_ramp.elements[1])
    for i, (at, code) in enumerate(stops):
        p = ramp.color_ramp.elements.new(at) if i else ramp.color_ramp.elements[0]
        p.position = at
        p.color = (*rgb(code), 1)
    emission = nodes.new("ShaderNodeEmission")
    links.new(coords.outputs["Position"], separate.inputs[0])
    links.new(separate.outputs["Z"], scale.inputs[0])
    links.new(scale.outputs[0], ramp.inputs[0])
    links.new(ramp.outputs["Color"], emission.inputs[0])
    links.new(emission.outputs[0], nodes["Material Output"].inputs["Surface"])
    m.cycles.emission_sampling = "NONE"
    heights = [-extent * y] + [(s - 0.5) * 2 * extent * y for s, c in stops] + [extent * y]
    points = [(x, y, z) for z in heights for x in (-1.4 * y, 1.4 * y)]
    quads = [(k, k + 1, k + 3, k + 2) for k in range(0, len(points) - 2, 2)]
    ob = mesh(m, points, quads, "Horizon")
    ob.visible_shadow = False
    return ob


def surface(color, nu, nv, point, name="Surface", smooth=True, flip=False):
    """A parametric patch. point(u, v) returns XYZ for u,v in [0,1]."""
    pts = [point(i / nu, j / nv) for j in range(nv + 1) for i in range(nu + 1)]
    faces = []
    for j in range(nv):
        for i in range(nu):
            a = j * (nu + 1) + i
            f = (a, a + 1, a + nu + 2, a + nu + 1)
            faces.append(f[::-1] if flip else f)
    return mesh(color, pts, faces, name, smooth)


def relief(color, x, y, z, outline, depth, bevel=0, name="Carving"):
    """Extrude a counterclockwise silhouette in the XZ plane."""
    bm = bmesh.new()
    if sum(outline[i - 1][0] * p[1] - p[0] * outline[i - 1][1] for i, p in enumerate(outline)) < 0:
        outline = outline[::-1]
    rings = [[bm.verts.new((a, side * depth / 2, b)) for a, b in outline] for side in (-1, 1)]
    front, back = rings
    bm.faces.new(front)
    bm.faces.new(back[::-1])
    for i in range(len(front)):
        bm.faces.new([front[i - 1], back[i - 1], back[i], front[i]])
    bm.normal_update()
    if bevel:
        bmesh.ops.bevel(
            bm, geom=list(bm.edges), offset=bevel, segments=2, clamp_overlap=True, profile=0.5, affect="EDGES"
        )
    return shape(bm, color, (x, y, z), name)


def arched(color, x, y, z, w, h, d, bevel=0, steps=16):
    """Arch with its sill at z."""
    r = w / 2
    arc = [(r * cos(i * pi / steps), h - r + r * sin(i * pi / steps)) for i in range(steps + 1)]
    return relief(color, x, y, z, [(-r, 0), (r, 0)] + arc, d, bevel, "Arch")


def arc(color, x, y, z, inner, outer, depth, start=0, stop=pi, n=24, bevel=0):
    """Arch trim or individual voussoirs, angles measured from +X toward +Z."""
    angles = [start + (stop - start) * i / n for i in range(n + 1)]
    outline = [
        (r * cos(t), r * sin(t)) for r, steps in ((outer, angles), (inner, reversed(angles))) for t in steps
    ]
    return relief(color, x, y, z, outline, depth, bevel, "Arch trim")


def spline(controls, steps=5):
    """Catmull-Rom interpolation of points with any number of components."""
    p = [controls[0], *controls, controls[-1]]
    result = []
    for i in range(len(controls) - 1):
        for k in range(steps):
            t = k / steps
            result.append(
                tuple(
                    b + 0.5 * t * (c - a + t * ((2 * a - 5 * b + 4 * c - d) + t * (3 * (b - c) + d - a)))
                    for a, b, c, d in zip(*p[i : i + 4])
                )
            )
    return [*result, controls[-1]]


def tube(color, path, radius=None, n=8, steps=1, name="Stem"):
    """Sweep a circle along XYZ points. For taper, include a radius per point."""
    points, faces = [], []
    coords = spline(path, steps) if steps > 1 else path
    centers = [Vector(p[:3]) for p in coords]
    u = None
    for i, center in enumerate(centers):
        tangent = (centers[min(i + 1, len(centers) - 1)] - centers[max(0, i - 1)]).normalized()
        u = tangent.orthogonal().normalized() if u is None else (u - u.dot(tangent) * tangent).normalized()
        v = tangent.cross(u)
        r = coords[i][3] if radius is None else radius
        for j in range(n):
            angle = tau * j / n
            points.append(center + max(0.0001, r) * (u * cos(angle) + v * sin(angle)))
            if i:
                a, b = (i - 1) * n + j, (i - 1) * n + (j + 1) % n
                faces.append((a, b, b + n, a + n))
    faces.extend([tuple(reversed(range(n))), tuple(range(len(points) - n, len(points)))])
    return mesh(color, points, faces, name, True)


def painted_surface(name, nu, nv, point, color_at, lit=False):
    """Linear RGB values at the vertices of a surface, e.g. light on water."""
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nodes, links = mat.node_tree.nodes, mat.node_tree.links
    pigment = nodes.new("ShaderNodeVertexColor")
    pigment.layer_name = "Pigment"
    if lit:
        shader = nodes["Principled BSDF"]
        shader.inputs["Roughness"].default_value = 0.87
        links.new(pigment.outputs["Color"], shader.inputs["Base Color"])
    else:
        shader = nodes.new("ShaderNodeEmission")
        links.new(pigment.outputs["Color"], shader.inputs["Color"])
        links.new(shader.outputs[0], nodes["Material Output"].inputs["Surface"])
        mat.cycles.emission_sampling = "NONE"
    mat.diffuse_color = (*color_at(*point(0.46, 0.51)), 1)
    ob = surface(mat, nu, nv, point, name)
    attr = ob.data.color_attributes.new(name="Pigment", type="FLOAT_COLOR", domain="POINT")
    attr.data.foreach_set("color", [c for v in ob.data.vertices for c in (*color_at(*v.co), 1.0)])
    return ob
