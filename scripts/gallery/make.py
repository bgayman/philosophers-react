"""Run with Blender's --background --factory-startup -P make.py -- [options]."""

import argparse
import importlib
import sys
import time
from pathlib import Path

import bpy

sys.dont_write_bytecode = True
folder = Path(__file__).resolve().parent
sys.path.insert(0, str(folder))
sys.path.insert(1, str(folder.parent))
import bench
import clay as c

EXHIBITS = {
    "berkeleysTree": ("Berkeley’s Tree", "berkeley", 0, 0.02),
    "owlOfMinerva": ("The Owl of Minerva", "minerva", 16, 0.02),
    "blackSwan": ("The Black Swan", "lagoon", 24, 0.027),
    "trolleyProblem": ("The Trolley Problem", "railway", 14, 0.025),
    "rousseauBust": ("Jean-Jacques Rousseau", "rousseau", 0, 0.025),
}

p = argparse.ArgumentParser()
p.add_argument("scene", choices=EXHIBITS)
p.add_argument("--out", type=Path, default=folder.parent)
p.add_argument("--frame", type=int, default=None)
p.add_argument("--size", type=int, default=1000)
p.add_argument("--samples", type=int, default=12)
p.add_argument("--view", type=str, default="cover")
p.add_argument("--name", type=str, default=None)
p.add_argument("--no-render", action="store_true")
p.add_argument("--from-blend", type=Path, help="Use an edited gallery project in place of the procedural build")
p.add_argument("--no-set", action="store_true")
p.add_argument("--save", action="store_true")
p.add_argument("--export", action="store_true")
p.add_argument("--cpu", action="store_true")
p.add_argument("--draft", action="store_true")
args = p.parse_args(sys.argv[sys.argv.index("--") + 1 :])
args.out = args.out.expanduser().resolve()
for d in ["Models", "Previews", "Delivery", "QA"]:
    (args.out / d).mkdir(parents=True, exist_ok=True)
start = time.perf_counter()


def info(msg):
    print("GALLERY", round(time.perf_counter() - start, 2), msg, flush=True)


title, module, duration, scale = EXHIBITS[args.scene]
show = importlib.import_module(module)
if args.from_blend:
    if args.save:
        p.error("Omit --save when exporting a hand-edited project.")
    bpy.ops.wm.open_mainfile(filepath=str(args.from_blend.expanduser().resolve()), load_ui=False, use_scripts=False)
    root = bpy.context.scene.objects.get(title)
    if not root or root.type != "EMPTY":
        p.error(f"Expected the root object {title!r} in {args.from_blend}")
    c.scene = bpy.context.scene
    # Blender stores the nominal unit scales as float32.
    # Recover their decimal values for the same coordinates after a save and reload.
    c.scale_m = round(c.scene.unit_settings.scale_length, 8)
    c.FPS = c.scene.render.fps / c.scene.render.fps_base
    c.fc = c.scene.collection
else:
    root = c.start(title, duration, scale)
    bench.palette()
    show.build(args)
sc = c.scene
sc.frame_set(args.frame if args.frame is not None else show.COVER)
bpy.context.view_layer.update()
obs = [o for o in root.children_recursive if o.type == "MESH"]
info(
    (
        len(obs),
        "meshes",
        sum(len(o.data.vertices) for o in obs),
        "verts",
        sum(len(o.data.loop_triangles) for o in obs),
        "triangles",
    )
)
if not args.from_blend:
    bench.studio(args.scene, show.VIEWS["cover"], not args.cpu)
    if hasattr(show, "light"):
        show.light()
elif args.cpu:
    sc.cycles.device = "CPU"
sc.render.resolution_x = sc.render.resolution_y = args.size
sc.cycles.samples = args.samples
sc.cycles.adaptive_threshold = 0.012 if args.samples > 32 else 0.035
if args.save:
    beats = {
        "owlOfMinerva": [
            (0, "At dusk"), (70, "Listen"), (148, "Over the shoulder"),
            (215, "Stir"), (273, "The olive branch"), (348, "Stillness"),
        ],
        "blackSwan": [(0, "The visitor"), (120, "Count the swans"), (214, "Look up"), (394, "Check the ledger")],
        "trolleyProblem": [(0, "The choice"), (96, "The trolley slows"), (127, "Wind back"), (220, "At rest")],
    }
    for frame, label in beats.get(args.scene, []):
        sc.timeline_markers.new(label, frame=frame)
    bpy.ops.wm.save_as_mainfile(
        filepath=str(args.out / "Models" / (args.scene + ".blend")), compress=True, relative_remap=False
    )
    info("Source saved")
if not args.no_render:
    for key in args.view.split(","):
        name, _, frame = key.partition(":")
        if frame:
            sc.frame_set(int(frame))
        if name in show.VIEWS:
            view = show.VIEWS[name]
        else:
            vals = [float(x) for x in name.split("/")]
            view = (*vals[:3], tuple(vals[3:6]), *(vals[6:]))
        if not (args.from_blend and name == "cover"):
            bench.camera(*view)
        sc.render.resolution_x = args.size
        sc.render.resolution_y = round(args.size / (view[4] if len(view) > 4 else 1))
        label = (args.name or args.scene) + (
            "" if key == "cover" else "-" + key.replace("/", "_").replace(":", "-")
        )
        sc.render.filepath = str(args.out / "Previews" / (label + ".png"))
        info("Rendering " + label + " at frame " + str(sc.frame_current))
        bpy.ops.render.render(write_still=True)
if args.export:
    sc.frame_set(0)
    import delivery

    delivery.package(args, root, info, getattr(show, "paint_detail", None))
info("Complete")
