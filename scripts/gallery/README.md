# Blender gallery models

The gallery models below are built from editable geometry in Blender. The concept studies guide the sculptures, colors and lighting. Every visible object is three-dimensional, including the lettering, the ledger marks and the rails.

| Scene | Loop at 24 fps | Approximate width × depth × height |
| --- | --- | --- |
| `blackSwan` | 24 seconds | 33.0 × 32.6 × 20.3 cm |
| `trolleyProblem` | 14 seconds | 38.5 × 23.5 × 18.6 cm |
| `rousseauBust` | Static | 18.4 × 14.5 × 29.2 cm |
| `owlOfMinerva` | 16 seconds | 19.1 × 17.7 × 24.0 cm |
| `berkeleysTree` | Static | 17.3 × 14.7 × 24.1 cm |

## Build

Run these commands from the directory containing `build.zsh` on a Mac with Blender 5, Python 3, `usdzip`, `usdchecker` and `cwebp`. Set `BLENDER` to override the application path. Use a new output directory to protect hand edits.

```sh
work="$(mktemp -d)"
./build.zsh blackSwan "$work"
./build.zsh trolleyProblem "$work"
./build.zsh rousseauBust "$work"
RAYS=224 ./build.zsh owlOfMinerva "$work"
CPU=1 RAYS=256 SAMPLES=112 ./build.zsh berkeleysTree "$work"
open "$work"
```

Each build writes a Blender project to `Models`, a Cycles render to `Previews`, and GLB, USDZ and WebP files to `Delivery`. Logs and Apple validation results go to `QA`. The default cover is 2160 pixels square. For a fast draft use `SIZE=740 SAMPLES=6 RAYS=8 ./build.zsh blackSwan "$work"`. Set `CPU=1` to render on the CPU. If Blender aborts or segfaults during a GPU render, the script keeps the first attempt’s log and retries once on the CPU.

To install an existing build in a local website checkout, run the following. Providing the checkout as the last argument to `build.zsh` does this automatically.

```sh
python3 install.py blackSwan "$work" /path/to/philosophers-react
python3 install.py trolleyProblem "$work" /path/to/philosophers-react
python3 install.py rousseauBust "$work" /path/to/philosophers-react
python3 install.py owlOfMinerva "$work" /path/to/philosophers-react
python3 install.py berkeleysTree "$work" /path/to/philosophers-react
```

The installer validates the AR file, copies the three delivery assets and updates the exhibit’s version in `src/gallery/catalog.json`. The version is the first 12 hex digits of the SHA-256 digest of GLB, USDZ and WebP bytes concatenated in that order. If you change the dimensions, update the physical height and camera targets in the catalog as well. Targets use centimeters with Y pointing up.

## Work in Blender

Open the project in Blender. The photography collection holds the camera and lighting. The top-level empty under collection 00 is the root of the sculpture. Keep geometry parented beneath it. In the animated scenes, press Space to play and use the timeline markers to find the main poses.

Rousseau shares the neutral face and wig in [the face filter generator](../faces/masks.py). Keep the two script directories alongside each other. Changes to the shared shapes affect both models on their next build. The bust alone uses a rounded nape, a carved neckcloth, a coat and a turned base. It has one frame at zero, with no facial rig or animation tracks. To check the portrait from multiple angles, run `make.py` with `--view cover,front,profile,reverse,face,detail`.

The owl’s feet stay fixed to the capital. The `Breath` pivot moves the torso, wings and head together. `Lookout` turns the head above the shoulders. The four eyelids rotate around the centers of the eyes. Keep the `Glaze` point color attribute on each iris, the `separate_bake` property on the head and `skip_occlusion` on the moving lids. These prevent shadows from the resting pose appearing during a turn or a blink. Use `--view cover,front,wing,back,side,face,perch,top` for stills. Append a frame number to a view to study a pose, as in `--view face:36,wing:148,cover:282`.

Berkeley’s fir stands on a mossy island above a thought cloud. The trunk, roots and major forks share a single surface. Only the two small bubbles beside the cloud float free. The front camera looks down 15° from 62 cm away, aimed 12 cm above the floor. Use `--view cover,side,other,top,back,island,bishop,aside,crown` to inspect the silhouette, branches and figure. Use `--view moss,bank,cone` for close views of the ground, the entire grassy bank and the top pinecone.

In `berkeley.py`, `sight` places the control points of the drawing in space. `whorl` grows the branches around the back of the tree. `cone` shapes six overlapping rows of woody scales around each seed cone. `fringe` sets how far the moss hangs over the rim at each angle around the island. Angles are in radians. `cushion_tips` roots the small leaves directly in the sculpted surface.

Keep the `Glaze` color attribute on the trunk and foliage. `paint_detail` packs the fine moss texture below the palette shared by both mobile files. The clearing uses rings of vertices, with `moss_columns` points per ring and `moss_rows` rings. Preserve their order when sculpting in Blender. If you remesh the clearing, delete its `moss_columns` mesh property to use the standard color ramp. If you move a bough, check that it still meets the wood or an adjoining spray from all sides.

To check the tree after an edit, run the following command from this directory. It tests physical contact between closed meshes in the Blender project. It reports any parts that lose their connection to the trunk, except for the two loose thought bubbles. It also checks that the scales on each cone form a group attached to a stalk and that the moss tips meet the surface.

```sh
"${BLENDER:-/Applications/Blender.app/Contents/MacOS/Blender}" -b --factory-startup --disable-autoexec \
  "$work/Models/berkeleysTree.blend" --python-exit-code 1 -P check_berkeley.py
```

The gallery pairs [George Berkeley’s trees in an empty park, *Principles of Human Knowledge*, Part I, §§22–23](https://www.gutenberg.org/files/4723/4723-h/4723-h.htm#knowledge:~:text=trees%2C%20for%20instance%2C%20in%20a%20park) with the later question about the sound of a falling tree. [The June 1883 issue of *The Chautauquan*](https://www.gutenberg.org/cache/epub/49705/pg49705-images.html#Page_544:~:text=If%20a%20tree%20were%20to%20fall%20on%20an%20island) places the tree on an uninhabited island.

To export a saved edit, supply the project path. The original Blender file stays untouched.

```sh
PROJECT="$work/Models/blackSwan.blend" ./build.zsh blackSwan "$work/revision"
```

The exporter reads mesh data and samples object transforms at each frame. Apply geometry modifiers before exporting. Retain the named pivots, the frame range starting at zero and the material custom properties `pigment` (six hex digits) and `kind` (a finish in `clay.KIND`). Edit the Blender material color and its pigment together. The pool also uses a point color attribute named `Pool`. The web and AR exports omit the studio floor and lights.

## Source map

- `lagoon.py` builds the pond, willow, landing and four birds. The drinking swan sends out two rings at each dip.
- `railway.py` lays the track, builds the tram and bridge, and synchronizes wheel rotation and the gestures. The carriage winds back before it reaches the switch.
- `rousseau.py` fits the shared head to the original bust height, builds the clothes and pedestal, and applies the marble finish.
- `minerva.py` sculpts the owl, the Ionic capital and the olive branch, and animates the bird.
- `berkeley.py` builds the fir, the island, the cloud and the figure of Berkeley.
- `figures.py`, `botany.py`, `clay.py` and `bench.py` provide the people, planting, modeling tools, cases and studio.
- `make.py` assembles a scene, saves it and renders camera views. `delivery.py` bakes lighting, groups rigid parts, and writes the same motion hierarchy to glTF and USD. Only the web model uses 16-bit local mesh indices and normalized 16-bit texture coordinates.
