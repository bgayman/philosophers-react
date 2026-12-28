"""Orthographic outlines from the gallery's rigged sisyphus.glb. Units are mm."""

import json
import struct
import sys
from pathlib import Path

import numpy as np
import shapely as sh

ROOT = Path(__file__).resolve().parent
source = (
    Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "../../../public/gallery/models/sisyphus.glb"
)
buffer = source.read_bytes()
assert buffer[:4] == b"glTF"
size = struct.unpack_from("<I", buffer, 12)[0]
g = json.loads(buffer[20 : 20 + size])
base = 28 + size


def read(idx):
    a = g["accessors"][idx]
    view = g["bufferViews"][a["bufferView"]]
    offset = base + view.get("byteOffset", 0) + a.get("byteOffset", 0)
    dtype = np.dtype({5121: "u1", 5123: "<u2", 5125: "<u4", 5126: "<f4"}[a["componentType"]])
    n = {"SCALAR": 1, "VEC3": 3, "VEC4": 4, "MAT4": 16}[a["type"]]
    step = view.get("byteStride", dtype.itemsize * n)
    return np.ndarray((a["count"], n), dtype, buffer, offset, strides=(step, dtype.itemsize))


skin = g["skins"][0]
joints = [g["nodes"][i]["name"] for i in skin["joints"]]
pivots = -read(skin["inverseBindMatrices"])[:, 12:15].astype("f8")
hip = pivots[joints.index("Torso")]


def convert(p):
    return (p - hip) * [1000, -1000, 1000]


anchors = dict(zip(joints, convert(pivots)))
parts = {}
for node in g["nodes"]:
    if "mesh" not in node or node["name"] == "Setting":
        continue
    for primitive in g["meshes"][node["mesh"]]["primitives"]:
        name = g["materials"][primitive["material"]]["name"]
        attr = primitive["attributes"]
        vertices = read(attr["POSITION"]).astype("f8")
        if "skin" not in node:
            parent = "Stone" if name.startswith("Weight") else "Head"
            vertices = vertices * node["scale"] + node["translation"] + pivots[joints.index(parent)]
        faces = read(primitive["indices"]).reshape(-1, 3)
        weights = np.zeros((len(vertices), len(joints)))
        if "WEIGHTS_0" in attr:
            np.add.at(
                weights,
                (np.arange(len(vertices))[:, None], read(attr["JOINTS_0"])),
                read(attr["WEIGHTS_0"]) / 255,
            )
        parts[name] = (convert(vertices), faces, weights)


def silhouette(name, joint=None):
    points, faces, weights = parts[name]
    if joint is not None:
        ids = [joints.index(k) for k in joint]
        values = weights[:, ids].sum(1)
        faces = faces[values[faces].max(1) > 0.43]
    p = points[faces, :2]
    # The artist exported closed meshes. Both edges of every projected
    # triangle participate in the silhouette, independent of visibility.
    tris = sh.polygons(p)
    return sh.union_all(tris[sh.area(tris) > 0.0001], grid_size=0.012)


def outline(geo, center, tol):
    merged = geo.buffer(0.11, quad_segs=3).buffer(-0.11, quad_segs=3)
    result = []
    for contour in sorted(sh.get_parts(merged), key=lambda p: -p.area):
        if contour.area < 1.2:
            continue
        p = np.asarray(contour.simplify(tol).exterior.coords)[:-1] - anchors[center][:2]
        if len(p) > 3:
            result.append(p.round(2).tolist())
    return result


groups = {}
for name in joints:
    if name in ("Stone", "Head", "Waist"):
        continue
    ids = [name] if name != "Torso" else ["Torso", "Waist", "Head"]
    geo = silhouette("ClimbClay", ids)
    groups[name] = outline(geo, name, 0.39 if name.endswith("End") else 0.53)


def joined(keys):
    return sh.union_all([silhouette(key) for key in keys])


groups["Head"] = outline(
    joined(
        [
            "SisyphusClay",
            "SisyphusEar",
            "SisyphusNose",
            "SisyphusCurls",
            "SisyphusInk",
            "SisyphusBrow",
        ]
    ),
    "Head",
    0.29,
)
groups["Curls"] = outline(silhouette("SisyphusCurls"), "Head", 0.36)
groups["Waist"] = outline(joined(["RobesLac", "RobesMantle", "RobesHem"]), "Waist", 0.44)
groups["Drape"] = outline(silhouette("RobesLac"), "Waist", 0.51)
groups["Stone"] = outline(silhouette("WeightBasalt"), "Stone", 0.82)
data = {"pivots": {k: p[:2].round(3).tolist() for k, p in anchors.items()}, "contours": groups}
(ROOT / "outlines.json").write_text(json.dumps(data, separators=(",", ":")) + "\n")
print(data["pivots"])
for name, paths in groups.items():
    p = np.asarray(paths[0])
    print(name, [len(x) for x in paths], p.min(0), p.max(0))
