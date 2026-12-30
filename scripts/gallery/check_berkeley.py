"""Check the saved sculpture in Blender before publishing a new tree."""

from collections import defaultdict

import bmesh
import bpy
import numpy as np
from mathutils.bvhtree import BVHTree


def shells(obj):
    """Each object can contain many disconnected solids, such as sprays or petals."""
    mesh = obj.data
    parent = np.arange(len(mesh.vertices))

    def find(i):
        while parent[i] != i:
            parent[i] = parent[parent[i]]
            i = parent[i]
        return i

    for edge in mesh.edges:
        a, b = edge.vertices[:]
        parent[find(a)] = find(b)
    groups = defaultdict(list)
    for tri in mesh.loop_triangles:
        groups[find(tri.vertices[0])].append(tri.vertices[:])

    transform = np.asarray(obj.matrix_world)
    for index, triangles in enumerate(groups.values()):
        ids, offsets = np.unique(np.array(triangles), return_inverse=True)
        vertices = np.array([mesh.vertices[i].co[:] for i in ids])
        points = vertices @ transform[:3, :3].T + transform[:3, 3]
        yield f"{obj.name}#{index}", points, offsets.reshape(-1, 3)


def connected_component(seed, graph):
    seen = {seed}
    pending = [seed]
    while pending:
        new = graph[pending.pop()] - seen
        pending.extend(new)
        seen.update(new)
    return seen


def check_details(names, graph):
    """A cone rests on its stalk even when the nearby foliage is moved.
    A moss tip must grow out of the carpet or a colony on the cliff.
    """
    cones = defaultdict(set)
    tips = 0
    for i, name in enumerate(names):
        if name.startswith("Fir cone"):
            cones[name.split("#")[0]].add(i)
        elif name.startswith("Moss tips"):
            assert any(names[j].startswith(("The clearing#", "Cliff garden#")) for j in graph[i]), name
            tips += 1

    for cone, parts in cones.items():
        local = {i: graph[i] & parts for i in parts}
        assert connected_component(min(parts), local) == parts, f"Detached scale in {cone}"
        assert any(names[j].startswith("Cone stem") for i in parts for j in graph[i]), f"Missing stalk on {cone}"
    print(f"{len(cones)} connected cones and {tips} rooted moss tips")


def inspect(scene):
    """Find contacts between shells in 3D, regardless of the camera position."""
    objects = [obj for obj in scene.objects["Berkeley’s Tree"].children_recursive if obj.type == "MESH"]
    names, surfaces, bounds = [], [], []
    bubbles = set()
    mesh = bmesh.new()
    try:
        for obj in objects:
            mesh.clear()
            mesh.from_mesh(obj.data)
            assert all(edge.is_manifold and edge.is_contiguous for edge in mesh.edges), obj.name
            assert all(face.calc_area() > 1e-11 for face in mesh.faces), obj.name
            for name, points, faces in shells(obj):
                assert np.isfinite(points).all(), name
                a, b, c = (points[faces[:, i]] - points.mean(axis=0) for i in range(3))
                assert abs(np.sum(a * np.cross(b, c)) / 6) > 1e-11, name
                if obj.name == "A thought":
                    bubbles.add(len(names))
                names.append(name)
                surfaces.append(BVHTree.FromPolygons(points.tolist(), faces.tolist(), all_triangles=True))
                bounds.append((points.min(axis=0), points.max(axis=0)))
    finally:
        mesh.free()

    # Only test triangle contacts for pairs whose bounding boxes overlap.
    graph = defaultdict(set)
    boxes = np.asarray(bounds)
    for i, surface in enumerate(surfaces):
        near = ((boxes[i, 0] <= boxes[:i, 1]) & (boxes[i, 1] >= boxes[:i, 0])).all(axis=1)
        for j in np.flatnonzero(near):
            if surface.overlap(surfaces[j]):
                graph[i].add(j)
                graph[j].add(i)

    assert len(bubbles) == 2 and all(not graph[i] for i in bubbles), "Expected two free thought bubbles"
    body = set(range(len(names))) - bubbles
    trunk = names.index("Twisted trunk#0")
    detached = body - connected_component(trunk, graph)
    if detached:
        labels = sorted({names[i].split("#")[0] for i in detached})
        raise ValueError(f"{len(detached)} detached pieces in {', '.join(labels)}")

    check_details(names, graph)
    minimum = boxes[:, 0].min(axis=0)
    size = (boxes[:, 1].max(axis=0) - minimum) * scene.unit_settings.scale_length * 100
    assert abs(minimum[2]) < 1e-6, "The cloud must rest on the ground"
    print(f"{len(objects)} closed meshes, {len(body)} connected shells and two free thought bubbles")
    print("Width, depth, height (cm)", np.round(size, 4))
    return len(names), size


if __name__ == "__main__":
    inspect(bpy.context.scene)
