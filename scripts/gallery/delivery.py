"""Share one motion hierarchy, sheet of glaze colours, and shading bake between
Scene Viewer, model-viewer, and Quick Look. No external pictures in the scene.
"""

import json
import math
import os
import re
import shutil
import struct
import subprocess
import tempfile
import zlib
from collections import defaultdict
from pathlib import Path

import bpy
import numpy as np

import clay as c

YUP = np.array([[1, 0, 0], [0, 0, 1], [0, -1, 0.0]])


def png(path, data):
    def chunk(key, blob):
        return struct.pack(">I", len(blob)) + key + blob + struct.pack(">I", zlib.crc32(key + blob))

    size = struct.pack(">2I5B", data.shape[1], data.shape[0], 8, 2, 0, 0, 0)
    buf = b"".join(b"\0" + row.tobytes() for row in data)
    path.write_bytes(
        b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", size) + chunk(b"IDAT", zlib.compress(buf, 9)) + chunk(b"IEND", b"")
    )


def paint_strip(work, materials, n, pieces, paint_detail):
    """A narrow shading ramp per glaze with one continuous ramp for the pool."""
    ramp = np.linspace(0, 1, 256)
    albedo = np.zeros((256, n, 3))
    props = np.zeros_like(albedo)
    light = np.zeros_like(albedo)
    for j, mat in enumerate(materials):
        key = mat["kind"]
        color = c.lin(mat["pigment"])
        rough, metal = c.KIND[key]
        base = color * (0.14 + 1.22 * ramp[:, None])
        if key == "water":
            base = c.lin("10404A") + ramp[:, None] * (c.lin("259EA2") - c.lin("10404A"))
            rough = 0.306
            metal = 0.152
        if key == "glow":
            light[:, j, :] = color * 0.91
        albedo[:, j, :] = base
        props[:, j, :] = 1, rough, metal
    # A scene can append painted detail below the ramps and assign its UVs.
    # Keep all three maps aligned for Quick Look and the web viewer.
    patch = paint_detail(pieces, 16 * n, len(ramp)) if paint_detail else None
    for name, table in [("paint", c.srgb(albedo)), ("finish", props), ("light", c.srgb(light))]:
        pixels = np.repeat(table, 16, axis=1)
        if patch:
            pixels = np.concatenate([pixels, patch[name]])
        png(work / (name + ".png"), np.rint(np.clip(pixels, 0, 1) * 255).astype(np.uint8))


def get_tracking(root):
    """Keep only animated transforms. Static children are joined at the nearest joint."""

    def walk(o):
        yield o
        for child in sorted(o.children, key=lambda a: a.name):
            yield from walk(child)

    members = list(walk(root))
    joints = [o for o in members if o == root or o.animation_data]

    def owner(o):
        while o is not None and o not in joints:
            o = o.parent
        return o

    buckets = defaultdict(list)
    for obj in members:
        if obj.type == "MESH":
            buckets[owner(obj)].append(obj)
    steps = range(c.scene.frame_end + 1)
    parents = [owner(ob.parent) for ob in joints]
    poses = np.empty((len(joints), len(steps), 10), dtype="f")
    for f in steps:
        c.scene.frame_set(f)
        for index, (o, dad) in enumerate(zip(joints, parents)):
            mx = dad.matrix_world.inverted_safe() @ o.matrix_world if dad else o.matrix_world
            pos, q, sz = mx.decompose()
            quat = np.array([q.x, q.z, -q.y, q.w])
            if f and np.dot(poses[index, f - 1, 3:7], quat) < 0:
                quat *= -1
            poses[index, f] = [*(YUP @ pos[:] * c.scale_m), *quat, sz.x, sz.z, sz.y]
    c.scene.frame_set(0)
    return joints, buckets, [joints.index(x) if x else -1 for x in parents], poses


def tracks(motion):
    """Retain the two endpoints and the fewest intervening samples needed to
    keep the movement smooth, using the identical tolerances in both files."""
    for name, a, b, eps in [("translation", 0, 3, 0.000008), ("rotation", 3, 7, 0.00009), ("scale", 7, 10, 0.0002)]:
        v = motion[:, a:b]
        keep = set()

        def split(i, j):
            if j - i < 2:
                return
            t = np.arange(1, j - i)[:, None] / (j - i)
            err = np.max(np.abs(v[i + 1 : j] - (v[i] + t * (v[j] - v[i]))), axis=1)
            k = int(np.argmax(err))
            if err[k] > eps:
                mid = i + k + 1
                keep.add(mid)
                split(i, mid)
                split(mid, j)

        if np.max(abs(v - v[0])) > eps:
            keep = {0, len(v) - 1}
            split(0, len(v) - 1)
        yield name, v, sorted(keep)


def field(data, prop, width, dtype=np.float32):
    x = np.empty((len(data), width), dtype)
    data.foreach_get(prop, x.ravel())
    return x


def gather(o, ref, lookup):
    mesh = o.data
    mesh.calc_loop_triangles()
    xf = np.asarray(ref.matrix_world.inverted_safe() @ o.matrix_world)
    xyz = field(mesh.vertices, "co", 3)
    local = xyz @ xf[:3, :3].T + xf[:3, 3]
    wm = np.array(o.matrix_world)
    world = xyz @ wm[:3, :3].T + wm[:3, 3]
    pts = (local @ YUP.T * c.scale_m).astype(np.float32)
    vm = field(mesh.loops, "vertex_index", 1, np.int32).ravel()
    normals = field(mesh.corner_normals, "vector", 3)
    normals = normals @ np.linalg.inv(xf[:3, :3]) @ YUP.T
    normals /= np.maximum(1e-11, np.linalg.norm(normals, axis=1)[:, None])
    index = field(mesh.loop_triangles, "loops", 3, np.int32)
    mats = field(mesh.polygons, "material_index", 1, np.int32).ravel()
    mt = np.array([lookup[m.name] for m in mesh.materials])[mats]
    sizes = field(mesh.polygons, "loop_total", 1, np.int32).ravel()
    mat = np.repeat(mt, sizes)
    # Split only at a sharp edge or a change of material.
    k = np.column_stack([vm, mat, np.rint(normals * 8192)]).astype(np.int32)
    _, ix, r = np.unique(k.view("V20").reshape(-1), return_index=True, return_inverse=True)
    pos = pts[vm[ix]]
    tri = r.ravel()[index]
    good = (
        np.linalg.norm(np.cross(pos[tri[:, 1]] - pos[tri[:, 0]], pos[tri[:, 2]] - pos[tri[:, 0]]), axis=1) > 1e-15
    )
    tri = tri[good]
    i = vm[ix]
    nn = normals[ix] @ YUP @ np.linalg.inv(np.asarray(ref.matrix_world)[:3, :3])
    nn /= np.maximum(1e-10, np.linalg.norm(nn, axis=1)[:, None])
    return dict(
        pos=pos,
        normal=normals[ix].astype("f"),
        tri=tri.astype("i"),
        world=world[i],
        world_n=nn,
        material=mat[ix],
        obj=o,
        vert=i,
    )


def tint(g, lookup, ncols, ao):
    w = g["world"]
    n = g["world_n"]
    mat = g["material"]
    ramp = 1.01 + 0.11 * n[:, 2] - 0.106 * n[:, 0] - 0.026 * n[:, 1]
    if ao is not None:
        # Moving lids sit behind the face when open. Their parked shadows
        # cannot describe the visible surface during a blink.
        if g["obj"].get("skip_occlusion"):
            ramp = np.ones_like(ao)
            ao = np.full_like(ao, 0.94)
        ramp *= 0.182 + 0.815 * ao**1.127
    else:
        ramp *= 0.868 + 0.154 * n[:, 2]
    if "Glaze" in g["obj"].data.color_attributes:
        strength = field(g["obj"].data.color_attributes["Glaze"].data, "color", 4)
        ramp *= strength[g["vert"], 0]
    v = np.clip((ramp - 0.14) / 1.22, 0.01, 0.99)
    x, y, z = w.T
    surface = np.sin(4 * x + 2.6 * y + np.cos(12.8 * z)) * np.sin(11.5 * z + 3.27 * x) + 0.42 * np.sin(
        19 * x + 27 * y + 11 * z
    )
    grain = 0.06 * np.cos(17.5 * z + 1.85 * np.cos(x * 1.53 + y)) + 0.021 * np.cos(27.32 * z + 0.77 * x)

    def is_paint(*colors):
        return np.isin(mat, [lookup[m] for m in colors if m in lookup])

    porous = is_paint(
        "Lawn",
        "Olive",
        "Hedge",
        "Granite",
        "Reed",
        "Granite bed",
        "Sage",
        "Shale",
        "Sandstone",
        "Grass",
        "Fern",
        "Pine",
        "Tree",
        "Moss",
    )
    wooden = is_paint("Case", "Foot", "Bead", "Ties", "Bough", "Bark", "Oak", "Honey", "Walnut")
    v = np.where(porous, v * (1 + surface * 0.092), v)
    v = np.clip(np.where(wooden, v * (1 + grain), v), 0.002, 0.99)
    if "Pool" in g["obj"].data.color_attributes:
        col = field(g["obj"].data.color_attributes["Pool"].data, "color", 4)[g["vert"]]
        v = np.clip((col[:, 1] - c.lin("10404A")[1]) / (c.lin("249A9D")[1] - c.lin("10404A")[1]), 0, 1)
        if ao is not None:
            v = np.clip(v * (0.27 + 0.78 * ao**2) - 0.17 * (1 - ao), 0, 0.999)
        v *= 1 - 0.56 * np.exp(-(((x - 4.14) / 1.82) ** 4) - ((y + 1.21) / 1.23) ** 4)
        v *= 1 - 0.32 * np.exp(-(((x + 3.45) / 1.95) ** 2) - ((y - 3.89) / 0.92) ** 2)
    g["uv"] = np.column_stack([(mat + 0.5) / ncols, (0.5 + v * 255) / 256]).astype("f")


def combine(groups):
    if not groups:
        return None
    k = 0
    tri = []
    for g in groups:
        tri.append(g["tri"] + k)
        k += len(g["pos"])
    m = {k: np.concatenate([g[k] for g in groups], axis=0) for k in ("pos", "normal", "uv")}
    m["tri"] = np.vstack(tri).astype("i")
    return m


def waterline(joint):
    """A soft contact shadow follows the hull as it drifts. It is tangent to the
    water, so it also disappears naturally when viewing the piece from below."""
    n = 36
    pts = []
    tri = []
    color = []
    uv = []
    near = 0.016 / joint.scale.x
    for i, (r, alpha) in enumerate(
        [(0.073, 0.93), (0.44, 0.84), (0.61, 0.60), (0.72, 0.35), (0.823, 0.127), (1.0, 0)]
    ):
        for j in range(n):
            t = math.tau * j / n
            pts.append(
                (
                    (1.773 * math.cos(t) * r - 0.025) * c.scale_m,
                    near * c.scale_m,
                    -0.879 * math.sin(t) * r * c.scale_m,
                )
            )
            color.append((1, 1, 1, alpha))
            uv.append((alpha, 0.5))
            if i:
                a = (i - 1) * n + j
                b = (i - 1) * n + (j + 1) % n
                tri.extend([(a, a + n, b + n), (a, b + n, b)])
    return dict(
        pos=np.array(pts, "f"),
        normal=np.tile(np.array([0, 1, 0], "f"), (len(pts), 1)),
        tri=np.array(tri, "i"),
        uv=np.array(uv, "f"),
        color=np.array(color, "f"),
    )


def bake(groups, info):
    """Hemispherical occlusion is sampled on a temporary mesh. Moving vehicles
    and birds are baked separately to avoid leaving a ghost shadow at frame 0."""
    sc = c.scene
    sc.render.engine = "CYCLES"
    sc.cycles.device = "CPU"
    sc.cycles.samples = int(os.getenv("RAYS", 72))
    sc.world.light_settings.distance = 0.915
    hide = {o: o.hide_render for o in sc.objects}
    for o in sc.objects:
        o.hide_render = True

    def allocation(g):
        a = g["obj"]
        while a:
            if a.name.startswith(("Gliding", "Streetcar")) or a.get("separate_bake"):
                return "mobile"
            a = a.parent
        return "fixed"

    for section in ["fixed", "mobile"]:
        batch = [p for p in groups if allocation(p) == section]
        if not batch:
            continue
        xyz = np.vstack([p["world"] for p in batch])
        abc = np.vstack([p["world_n"] for p in batch])
        faces = []
        first = 0
        for g in batch:
            faces.append(first + g["tri"])
            first += len(g["pos"])
        tri = np.vstack(faces)
        me = bpy.data.meshes.new(section)
        me.from_pydata(xyz.tolist(), [], tri.tolist())
        me.shade_smooth()
        me.update()
        me.normals_split_custom_set_from_vertices(abc.tolist())
        ao = me.color_attributes.new("Occlusion", "FLOAT_COLOR", "POINT")
        me.color_attributes.active_color = ao
        me.color_attributes.render_color_index = 0
        ob = bpy.data.objects.new(section, me)
        sc.collection.objects.link(ob)
        bpy.ops.object.select_all(action="DESELECT")
        ob.select_set(True)
        bpy.context.view_layer.objects.active = ob
        bpy.context.view_layer.update()
        info("Baking " + section)
        bpy.ops.object.bake(type="AO", target="VERTEX_COLORS", use_clear=True)
        lighting = field(ao.data, "color", 4)[:, 0]
        # Limit bake speckle without softening edges across separate pieces.
        a = tri.ravel()
        b = tri[:, [1, 2, 0]].ravel()
        weights = 1 / (0.067 + np.linalg.norm(xyz[a] - xyz[b], axis=1))
        sum_w = np.bincount(a, weights=weights, minlength=len(xyz))
        for _ in range(2):
            blur = np.bincount(a, weights=weights * lighting[b], minlength=len(xyz)) / np.maximum(1e-6, sum_w)
            lighting = 0.61 * lighting + 0.39 * blur
        start = 0
        for g in batch:
            n = len(g["pos"])
            g["occlusion"] = np.clip(lighting[start : start + n], 0, 1)
            start += n
        bpy.data.objects.remove(ob, do_unlink=True)
        bpy.data.meshes.remove(me)
    for o, v in hide.items():
        o.hide_render = v


def batches(mesh):
    """Index contiguous runs of faces locally. Reserve 65535 for primitive restart.
    No position or normal quantization, and no decoder extensions on mobile.
    """
    if len(mesh["pos"]) <= 65535:
        yield slice(None), mesh["tri"].ravel()
        return

    def partition(tri):
        vertices, index = np.unique(tri.ravel(), return_inverse=True)
        if len(vertices) <= 65535:
            yield vertices, index.ravel()
        else:
            mid = len(tri) // 2
            yield from partition(tri[:mid])
            yield from partition(tri[mid:])

    yield from partition(mesh["tri"])


def write_glb(target, work, parts, finish):
    binary = bytearray()
    access = []
    views = []
    nodes = []
    geometry = []
    images = []
    animation = {"name": c.scene.name, "samplers": [], "channels": []}

    def view(raw, prop=None):
        block = {"byteLength": len(raw), "byteOffset": len(binary), "buffer": 0}
        if prop:
            block["target"] = prop
        views.append(block)
        binary.extend(raw)
        binary.extend(b"\0" * (-len(binary) % 4))
        return len(views) - 1

    def accessor(arr, kind=5126, span=False, prop=None, normalized=False):
        shape = arr.shape
        if normalized:
            arr = np.rint(np.clip(arr, 0, 1) * 65535)
        raw = arr.astype({5126: "<f4", 5123: "<u2"}[kind])
        size = shape[1] if arr.ndim > 1 else 1
        a = dict(
            bufferView=view(raw.tobytes(), prop),
            componentType=kind,
            count=shape[0],
            type="SCALAR" if size == 1 else "VEC" + str(size),
        )
        if normalized:
            a["normalized"] = True
        if span:
            a["min"] = raw.reshape(-1, size).min(0).tolist()
            a["max"] = raw.reshape(-1, size).max(0).tolist()
        access.append(a)
        return len(access) - 1

    for tex in ["paint", "finish", "light"]:
        images.append(dict(name=tex, mimeType="image/png", bufferView=view((work / (tex + ".png")).read_bytes())))
    materials = [
        dict(
            name=finish,
            pbrMetallicRoughness=dict(baseColorTexture={"index": 0}, metallicRoughnessTexture={"index": 1}),
            emissiveFactor=[1.0, 1.0, 1.0],
            emissiveTexture={"index": 2},
        )
    ]
    if any(len(p[3]) > 1 for p in parts):
        materials.append(
            dict(
                name="Waterline",
                pbrMetallicRoughness=dict(
                    baseColorFactor=[0.009, 0.043, 0.05, 1], metallicFactor=0, roughnessFactor=0.63
                ),
                alphaMode="BLEND",
            )
        )
    for j, (ob, parent, motion, meshes) in enumerate(parts):
        item = dict(name=ob.name)
        nodes.append(item)
        if parent >= 0:
            nodes[parent].setdefault("children", []).append(j)
        if meshes:
            primitives = []
            for k, mesh in enumerate(meshes):
                for points, ix in batches(mesh):
                    attrib = {
                        "POSITION": accessor(mesh["pos"][points], span=True, prop=34962),
                        "NORMAL": accessor(mesh["normal"][points], prop=34962),
                    }
                    if k:
                        attrib["COLOR_0"] = accessor(mesh["color"][points], kind=5123, prop=34962, normalized=True)
                    else:
                        attrib["TEXCOORD_0"] = accessor(mesh["uv"][points], kind=5123, prop=34962, normalized=True)
                    primitives.append(
                        dict(material=k, attributes=attrib, indices=accessor(ix, kind=5123, prop=34963))
                    )
            item["mesh"] = len(geometry)
            geometry.append(dict(name=ob.name, primitives=primitives))
        for path, data, ii in tracks(motion):
            item[path] = data[0].tolist()
            if not ii:
                continue
            k = len(animation["samplers"])
            animation["samplers"].append(
                dict(input=accessor(np.asarray(ii) / c.FPS, span=True), output=accessor(data[ii]))
            )
            animation["channels"].append(dict(sampler=k, target=dict(node=j, path=path)))
    gltf = dict(
        asset={"version": "2.0", "generator": "Philosophers • Blender " + bpy.app.version_string},
        scene=0,
        scenes=[{"name": c.scene.name, "nodes": [0]}],
        nodes=nodes,
        meshes=geometry,
        animations=[animation],
        materials=materials,
        images=images,
        textures=[dict(sampler=0, source=j) for j in range(3)],
        samplers=[dict(magFilter=9729, minFilter=9729, wrapS=33071, wrapT=33071)],
        buffers=[{"byteLength": len(binary)}],
        bufferViews=views,
        accessors=access,
    )
    if not animation["channels"]:
        del gltf["animations"]
    buf = json.dumps(gltf, ensure_ascii=False, separators=(",", ":")).encode()
    buf += b" " * (-len(buf) % 4)
    target.write_bytes(
        struct.pack("<4s4I", b"glTF", 2, 28 + len(buf) + len(binary), len(buf), 0x4E4F534A)
        + buf
        + struct.pack("<2I", len(binary), 0x004E4942)
        + binary
    )


def write_usdz(target, work, parts):
    from pxr import Gf, Sdf, Usd, UsdGeom, UsdShade, Vt

    path = work / (target.stem + ".usdc")
    typ = Sdf.ValueTypeNames
    st = Usd.Stage.CreateNew(str(path))
    if c.scene.frame_end > 0:
        st.SetStartTimeCode(0)
        st.SetEndTimeCode(c.scene.frame_end)
        st.SetTimeCodesPerSecond(c.FPS)
        st.SetFramesPerSecond(c.FPS)
    UsdGeom.SetStageUpAxis(st, UsdGeom.Tokens.y)
    UsdGeom.SetStageMetersPerUnit(st, 1.0)
    root = "/" + target.stem
    asset = UsdGeom.Xform.Define(st, root)
    st.SetDefaultPrim(asset.GetPrim())

    def glaze(name, shadow=False):
        folder = root + "/" + name
        mat = UsdShade.Material.Define(st, folder)
        sh = UsdShade.Shader.Define(st, folder + "/Surface")
        sh.CreateIdAttr("UsdPreviewSurface")
        mat.CreateSurfaceOutput().ConnectToSource(sh.CreateOutput("surface", typ.Token))
        coord = UsdShade.Shader.Define(st, folder + "/Coords")
        coord.CreateIdAttr("UsdPrimvarReader_float2")
        coord.CreateInput("varname", typ.String).Set("st")

        def texture(label, space):
            tx = UsdShade.Shader.Define(st, folder + "/" + label)
            tx.CreateIdAttr("UsdUVTexture")
            tx.CreateInput("file", typ.Asset).Set(Sdf.AssetPath(label + ".png"))
            tx.CreateInput("sourceColorSpace", typ.Token).Set(space)
            tx.CreateInput("st", typ.Float2).ConnectToSource(coord.CreateOutput("result", typ.Float2))
            for attr in ("wrapS", "wrapT"):
                tx.CreateInput(attr, typ.Token).Set("clamp")
            return tx

        if shadow:
            png(work / "falloff.png", np.broadcast_to(np.arange(256, dtype=np.uint8)[None, :, None], (16, 256, 3)))
            sh.CreateInput("diffuseColor", typ.Color3f).Set(Gf.Vec3f(0.009, 0.043, 0.05))
            sh.CreateInput("opacity", typ.Float).ConnectToSource(
                texture("falloff", "raw").CreateOutput("r", typ.Float)
            )
        else:
            for slot, file in [("diffuseColor", "paint"), ("emissiveColor", "light")]:
                sh.CreateInput(slot, typ.Color3f).ConnectToSource(
                    texture(file, "sRGB").CreateOutput("rgb", typ.Float3)
                )
            pbr = texture("finish", "raw")
            sh.CreateInput("roughness", typ.Float).ConnectToSource(pbr.CreateOutput("g", typ.Float))
            sh.CreateInput("metallic", typ.Float).ConnectToSource(pbr.CreateOutput("b", typ.Float))
        return mat

    materials = [glaze("Finish")]
    if any(len(p[3]) > 1 for p in parts):
        materials.append(glaze("Wake", True))
    paths = []
    for j, (ob, parent, motion, meshes) in enumerate(parts):
        if parent < 0:
            x = asset
            paths.append(root)
        else:
            clean = re.sub("[^a-zA-Z0-9_]+", "_", ob.name)
            name = paths[parent] + f"/Part_{j:02}_" + clean
            paths.append(name)
            x = UsdGeom.Xform.Define(st, name)
        for op, data, ii in tracks(motion):
            if (
                not ii
                and np.max(
                    abs(data[0] - {"translation": [0, 0, 0], "rotation": [0, 0, 0, 1], "scale": [1, 1, 1]}[op])
                )
                < 1e-7
            ):
                continue
            attr = {"translation": x.AddTranslateOp, "rotation": x.AddOrientOp, "scale": x.AddScaleOp}[op]()

            def value(v):
                q = v.astype(float).tolist()
                if op == "translation":
                    return Gf.Vec3d(*q)
                if op == "scale":
                    return Gf.Vec3f(*q)
                return Gf.Quatf(q[3], *q[:3])

            attr.Set(value(data[0]))
            for f in ii:
                attr.Set(value(data[f]), float(f))
        for k, mesh in enumerate(meshes):
            sub = UsdGeom.Mesh.Define(st, paths[-1] + ("/Waterline" if k else "/Enamel"))
            sub.CreateSubdivisionSchemeAttr("none")
            sub.CreateOrientationAttr(UsdGeom.Tokens.rightHanded)
            sub.GetPointsAttr().Set(Vt.Vec3fArray.FromNumpy(np.ascontiguousarray(mesh["pos"])))
            sub.CreateFaceVertexCountsAttr(Vt.IntArray.FromNumpy(np.full(len(mesh["tri"]), 3, dtype=np.int32)))
            sub.CreateFaceVertexIndicesAttr(Vt.IntArray.FromNumpy(mesh["tri"].ravel()))
            sub.CreateNormalsAttr(Vt.Vec3fArray.FromNumpy(np.ascontiguousarray(mesh["normal"])))
            sub.SetNormalsInterpolation(UsdGeom.Tokens.vertex)
            sub.CreateExtentAttr([tuple(float(x) for x in q) for q in (mesh["pos"].min(0), mesh["pos"].max(0))])
            uv = mesh["uv"].copy()
            uv[:, 1] = 1 - uv[:, 1]
            UsdGeom.PrimvarsAPI(sub).CreatePrimvar("st", typ.TexCoord2fArray, UsdGeom.Tokens.vertex).Set(
                Vt.Vec2fArray.FromNumpy(uv)
            )
            UsdShade.MaterialBindingAPI.Apply(sub.GetPrim()).Bind(materials[k])
    st.GetRootLayer().Save()
    subprocess.run(
        ["usdzip", target.name, path.name, *sorted(p.name for p in work.glob("*.png"))], cwd=str(work), check=True
    )
    shutil.copy2(work / target.name, target)


def package(args, root, info, paint_detail=None):
    folder = args.out / "Delivery"
    name = args.scene
    with tempfile.TemporaryDirectory() as tmp:
        work = Path(tmp)
        joints, buckets, parents, poses = get_tracking(root)
        materials = sorted(
            {m for items in buckets.values() for ob in items for m in ob.data.materials}, key=lambda m: m.name
        )
        lookup = {m.name: i for i, m in enumerate(materials)}
        ncols = 1 << (len(materials) - 1).bit_length()
        info((len(materials), "pigments", len(joints), "moving groups"))
        pieces = [[gather(o, j, lookup) for o in buckets[j]] for j in joints]
        others = [p for group in pieces for p in group]
        info(("Surface samples", sum(len(g["pos"]) for g in others)))
        if not args.draft:
            bake(others, info)
        for g in others:
            tint(g, lookup, ncols, g.get("occlusion"))
        paint_strip(work, materials, ncols, others, paint_detail)
        parts = []
        for obj, dad, move, group in zip(joints, parents, poses, pieces):
            meshes = [combine(group)] if group else []
            if obj.name.startswith("Gliding"):
                meshes.append(waterline(obj))
            parts.append((obj, dad, move, meshes))
        coords = np.vstack([g["world"] for g in others]) * c.scale_m
        info(("Dimensions in cm", np.round((coords.max(0) - coords.min(0)) * 100, 3)))
        finish = materials[0].name if len(materials) == 1 else "Painted clay and brass"
        write_glb(folder / (name + ".glb"), work, parts, finish)
        info("GLB packed")
        write_usdz(folder / (name + ".usdz"), work, parts)
        info("USDZ packed")
