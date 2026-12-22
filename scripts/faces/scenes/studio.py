"""Small Blender modelling helpers for the selfie sets. Z up, camera looking along +Y."""

import sys
from functools import lru_cache
from math import cos, sin, tau
from pathlib import Path

import bmesh
import bpy
from mathutils import Vector

work = Path(sys.argv[sys.argv.index("--") + 1]).resolve()
scene = bpy.context.scene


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
    scene.collection.objects.link(ob)
    ob.location = at
    return ob


def solid(mesh, color, at, name, smooth=False):
    mesh.materials.append(paint(color))
    if smooth:
        for p in mesh.polygons:
            p.use_smooth = True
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


def box(color, x, y, z, w, d, h, bevel=0, name="Block"):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.scale(bm, vec=(w, d, h), verts=list(bm.verts))
    if bevel:
        bmesh.ops.bevel(
            bm, geom=list(bm.edges), offset=min(bevel, 0.45 * min(w, d, h)), segments=1, affect="EDGES"
        )
    return shape(bm, color, (x, y, z), name)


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
    ob.location = at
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


def horizon(y, stops):
    """Emissive sky, with the stops placed at fractions of the view height."""
    m = bpy.data.materials.new("Sky")
    m.use_nodes = True
    nodes, links = m.node_tree.nodes, m.node_tree.links
    coords = nodes.new("ShaderNodeNewGeometry")
    scale = nodes.new("ShaderNodeMapRange")
    scale.inputs["From Min"].default_value = -0.7 * y
    scale.inputs["From Max"].default_value = 0.7 * y
    separate = nodes.new("ShaderNodeSeparateXYZ")
    ramp = nodes.new("ShaderNodeValToRGB")
    m.diffuse_color = (*rgb(stops[-1][1]), 1)
    m["heights"] = [z * y for z, code in stops]
    m["colors"] = [rgb(code) for z, code in stops]
    stops = [(0.5 + z / 1.4, code) for z, code in stops]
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
    heights = [-0.7 * y] + [(s - 0.5) * 1.4 * y for s, c in stops] + [0.7 * y]
    points = [(x, y, z) for z in heights for x in (-1.4 * y, 1.4 * y)]
    quads = [(k, k + 1, k + 3, k + 2) for k in range(0, len(points) - 2, 2)]
    ob = mesh(m, points, quads, "Horizon")
    ob.visible_shadow = False
    return ob
