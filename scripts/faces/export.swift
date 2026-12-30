// Export the iOS face masks, preserving the pivot of each piece for the expression rig.
// Run on macOS with the SceneKit asset directory and an empty output directory as arguments.
// Pack each resulting glTF with gltfpack -kn -ke -cc -ce ext -vpf (see README).
import AppKit
import SceneKit

let horseOnly = CommandLine.arguments.count == 4 && CommandLine.arguments[3] == "--horse"
guard CommandLine.arguments.count == 3 || horseOnly else {
    print("Usage: swift export.swift <Models.scnassets> <output directory> [--horse]")
    exit(1)
}
let source = URL(fileURLWithPath: CommandLine.arguments[1])
let output = URL(fileURLWithPath: CommandLine.arguments[2])
let masks = [
    "nietzsche": "Nietsche", "socrates": "Socrates2", "descartes": "Descarte",
    "sartre": "Sartre", "goldman": "Goldman", "fanon": "Fanon", "bentham": "Bentham",
    "plato": "plato", "foucault": "foucault", "debeauvoir": "deBeauvoir",
    "hobbes": "hobbes", "mill": "mill", "heidegger": "heidegger"
]

typealias JSON = [String: Any]
typealias Point = SIMD3<Float>
func xyz(_ p: Point) -> [Float] { [p.x, p.y, p.z] }

func partName(_ node: SCNNode) -> String {
    let name = node.name!.lowercased().filter { $0.isLetter || $0.isNumber }
    // The source names the parts from the viewer's perspective. Use the wearer's here.
    for (side, other) in [("left", "Right"), ("right", "Left")] {
        for key in ["eye", "eyebrow", "nostrel", "chops", "chop", "mustache"] {
            if name == side + key || name == key + side {
                return (["chops": "chop", "nostrel": "nostril"][key] ?? key) + other
            }
        }
    }
    return ["head": "face", "soulpatch": "beard"][name] ?? name
}

// Bake the orientation and scale of each scene into its vertices. This also converts
// Nietzsche's Z-up model to Y-up, and gives every part the same units (metres).
func exportMask(_ scene: SCNScene, horse: Bool) throws -> Data {
    let root = scene.rootNode.childNode(withName: horse ? "Horse" : "Mask", recursively: true)!
    // The companion has a baked-in pose and nested parts. Center it on the
    // eyes as well, so we can turn it towards the wearer in the viewfinder.
    if horse { root.simdOrientation = simd_quatf(angle: 0, axis: Point(0, 1, 0)) }
    let children = horse ? root.childNodes(passingTest: { _, _ in true }) : root.childNodes
    let parts = children.filter { $0.geometry != nil && !$0.isHidden }
    let eyes = parts.filter { ["eyeLeft", "eyeRight"].contains(partName($0)) }
    precondition(eyes.count == 2)
    let origin = (eyes[0].simdWorldPosition + eyes[1].simdWorldPosition) / 2

    var views = [JSON](), accessors = [JSON](), materials = [JSON](), meshes = [JSON](), nodes = [JSON]()
    var bytes = Data()
    func accessor(_ data: Data, _ info: JSON) -> Int {
        while bytes.count % 4 != 0 { bytes.append(0) }
        accessors.append(info.merging(["bufferView": views.count]) { a, _ in a })
        views.append(["buffer": 0, "byteOffset": bytes.count, "byteLength": data.count])
        bytes.append(data)
        return accessors.count - 1
    }

    for node in parts {
        let geometry = node.geometry!
        let world = node.simdWorldTransform
        let transform = simd_float3x3(xyzColumns(world))
        let normal = transform.inverse.transpose
        func vectors(_ kind: SCNGeometrySource.Semantic) -> Int {
            let source = geometry.sources(for: kind)[0]
            precondition(source.usesFloatComponents && source.bytesPerComponent == 4 && source.componentsPerVector == 3)
            var values = [Float]()
            var low = Point(repeating: .infinity), high = -low
            source.data.withUnsafeBytes { raw in
                for i in 0..<source.vectorCount {
                    let offset = source.dataOffset + i * source.dataStride
                    func read(_ index: Int) -> Float { raw.loadUnaligned(fromByteOffset: offset + index * 4, as: Float.self) }
                    let value = Point(read(0), read(1), read(2))
                    let point = kind == .vertex ? transform * value : simd_normalize(normal * value)
                    values.append(contentsOf: xyz(point))
                    low = simd_min(low, point)
                    high = simd_max(high, point)
                }
            }
            return accessor(values.withUnsafeBytes { Data($0) }, ["componentType": 5126, "count": source.vectorCount,
                "type": "VEC3", "min": xyz(low), "max": xyz(high)])
        }
        let attributes = ["POSITION": vectors(.vertex), "NORMAL": vectors(.normal)]
        var primitives = [JSON]()
        for (i, element) in geometry.elements.enumerated() {
            precondition(element.primitiveType == .triangles)
            let indices = accessor(element.data, ["componentType": [1: 5121, 2: 5123, 4: 5125][element.bytesPerIndex]!,
                "count": element.primitiveCount * 3, "type": "SCALAR"])
            let material = geometry.materials.isEmpty ? nil : geometry.materials[i % geometry.materials.count]
            let color = (material?.diffuse.contents as? NSColor)?.usingColorSpace(.sRGB) ?? NSColor(srgbRed: 1, green: 1, blue: 1, alpha: 1)
            primitives.append(["attributes": attributes, "indices": indices, "material": materials.count])
            materials.append(["pbrMetallicRoughness": [
                "baseColorFactor": [color.redComponent, color.greenComponent, color.blueComponent, 1].map { $0 <= 0.04045 ? $0 / 12.92 : pow(($0 + 0.055) / 1.055, 2.4) },
                "metallicFactor": 0, "roughnessFactor": 0.64
            ] as JSON])
        }
        var part: JSON = ["name": partName(node), "mesh": meshes.count, "translation": xyz(node.simdWorldPosition - origin)]
        if !horse && partName(node) == "face" {
            // The app specifies brow, beard and nostril movement in the original scene units.
            part["extras"] = ["metresPerUnit": root.simdScale.y]
        }
        nodes.append(part)
        meshes.append(["primitives": primitives])
    }
    if let emitter = root.childNode(withName: "particles", recursively: true) {
        nodes.append(["name": "pipeSmoke", "translation": xyz(emitter.simdWorldPosition - origin)])
    }
    return try JSONSerialization.data(withJSONObject: [
        "asset": ["version": "2.0"], "scene": 0, "scenes": [["nodes": Array(nodes.indices)]],
        "nodes": nodes, "meshes": meshes, "materials": materials, "accessors": accessors, "bufferViews": views,
        "buffers": [["byteLength": bytes.count, "uri": "data:application/octet-stream;base64," + bytes.base64EncodedString()] as JSON]
    ] as JSON, options: [.sortedKeys, .withoutEscapingSlashes])
}

func xyzColumns(_ m: simd_float4x4) -> [Point] {
    [m.columns.0, m.columns.1, m.columns.2].map { Point($0.x, $0.y, $0.z) }
}

for (id, file) in horseOnly ? ["horse": "NietzchesHorse"] : masks {
    let scene = try SCNScene(url: source.appendingPathComponent(file + ".scn"))
    try exportMask(scene, horse: horseOnly).write(to: output.appendingPathComponent(id + ".gltf"))
}
