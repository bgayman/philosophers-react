# Face filters

Run `npm ci` and `npm start` from the website root. Open
`/face-filters` on localhost or HTTPS. Links such as
`/face-filters?mask=machiavelli`, `/face-filters?mask=rawls`,
`/face-filters?mask=rousseau` and `/face-filters?mask=hegel` select a mask.

The 3D preview needs WebGL 2. **Start camera** requests a front-facing video
stream without audio. Once permission is granted, a worker loads MediaPipe
from the site and tracks one face. It returns the visible camera frame and
its pose and expressions together. The browser renders and combines the
layers locally. Only **Share** hands a photo to the system share sheet.

**Background** is off by default. Turn it on to preview the selected
philosopher's 3D setting without requesting the camera. Dragging the mask
shifts the viewpoint. In a live session the viewpoint follows the face
position. Reduced motion keeps the setting still. The browser mirrors the
camera and mask together, keeping the room oriented as in the preview.

On `/face-filters?mask=nietzsche`, **Horse** brings the companion into the
portrait independently of Lake Sils. The switch starts off. Only enabling it
loads the model. The horse picks the roomier shoulder when tracking begins
and stays on that side through a turn. The body cutout hides its neck behind
the wearer, and [shoulder.ts](../../src/gallery/faces/shoulder.ts) finds the
top of their shoulder in the same cutout so the chin can rest on it. In a
tight close-up without a shoulder the horse stays beside the mask. Its position
and size leave the wearer’s mask fit unchanged. On the postcard, the greeting moves to the
opposite corner and the starter note mentions the horse.

While the camera runs, the mask and the 3D setting are graded to match the
video. A few times a second [look.ts](../../src/gallery/faces/look.ts) measures
the frame's exposure, white balance, softness and noise, and
[lookPass.ts](../../src/gallery/faces/lookPass.ts) applies them to the 3D layers
only. The person's own pixels and the camera-free preview are left alone.
Reduced motion keeps the grain still. To judge it by eye, add `look=off` to the
address to disable it or `look=2` to double it, then reload.

## Runtime files

The npm prestart and prebuild scripts run `prepare.js`. It copies the installed
MediaPipe runtime, licenses and models to `public/gallery/vendor/vision/` and
precompresses the large files for the production server. This directory is
generated. The build needs neither the native project nor a model download.

The checked-in `face_landmarker.task` is Google's
[Face Landmarker float16 bundle, version 1](https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task).
Its SHA-256 is `64184e229b263107bc2b804c6625db1341ff2bb731874b0bcc2fe6544e0bc9ff`.

The worker loads Google's [Selfie Segmenter float16, version 1](https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter/float16/1/selfie_segmenter.tflite)
only for live backgrounds. Its SHA-256 is
`191ac9529ae506ee0beefa6b2c945a172dab9d07d1e802a290a4e4038226658b`.
It returns an alpha mask for the same video frame as the face landmarks.
The worker discards intermediate data locally. A failed background stops
the camera so that the original room cannot appear unexpectedly.

## Editing the 3D backgrounds

Each mask has a distinct Blender set. The `background` identifier
in [masks.ts](../../src/gallery/faces/masks.ts) matches a Python module in
[scenes](scenes/) and a pair of files in `public/gallery/faces/backgrounds/`.
For example, Hobbes uses `leviathan.py`, `leviathan.glb` and `leviathan.webp`.
The ImageGen studies guided composition, palette and lighting. All the
scenery in the GLBs is geometry with baked vertex colors.

The modules share modeling, landscape and lighting helpers. [Sculta](https://github.com/wrong-nebula/sculta)
creates the arched fireplace, amphora and bridge span. To regenerate the
sets with Blender 5.1, Node.js and `cwebp` installed, run the following
from the website root.

```sh
work=$(mktemp -d)
npm install --prefix "$work" --ignore-scripts sculta-3d@0.4.7 gltfpack@1.3.0
PATH="$work/node_modules/.bin:$PATH" scripts/faces/scenes/build.sh "$work"
```

Append one or more scene names such as `fireside leviathan` to the last
command to rebuild just those sets. Set `BLENDER` to override the executable.
Use an empty working directory for each run to preserve hand edits.
The script saves an editable `.blend` before joining meshes, baking Cycles
lighting and removing geometry outside the selfie camera's range. It also
leaves a full-size `-baked.png` preview and an uncompressed GLB in the
working directory. A normal site build uses the checked-in compressed
GLBs and WebP thumbnails and does not run Blender or Sculta.

Frame the set for an 8∶9 selfie with room for the face in the center.
Check both portrait and landscape crops with the mask turned to each
side. The sets support limited parallax. If you change the camera travel
in `src/gallery/faces/renderer.ts` or the lens in `backdrop.ts`, review the
culling bounds in `scenes/build.py` before exporting.

Berlin has extra sky and a terrace floor. This keeps the Owl of Minerva
and Brandenburg Gate in frame on a tall phone. Its `MIN_ZOOM` controls
vertical culling and the browser camera. `PREVIEW_SPAN` leaves room beside
the mask for the owl. Preserve the scene extras with gltfpack `-ke`.
The gabled guard and customs houses follow the [Berlin Museum’s 1830 print](https://www.berlin.museum/artikel/das-brandenburger-tor).
The evening view is a stylized miniature.

## Updating the mask artwork

### Blender masks

Machiavelli, Rawls, Rousseau and Hegel are modeled in [masks.py](masks.py) from
the app’s sticker designs. Rousseau also uses the proportions of his
gallery bust. The script saves editable Blender files and exports
the heads with the same materials, pivots and naming as the SceneKit masks.
Run it from the website root with Blender 5.1 and Node.js installed.

```sh
work=$(mktemp -d)
blender -b --factory-startup --python-exit-code 1 -P scripts/faces/masks.py -- "$work"
for id in machiavelli rawls rousseau hegel; do
  npm exec --yes --package=gltfpack@1.3.0 -- gltfpack \
    -i "$work/$id.glb" -o "public/gallery/faces/$id.glb" -kn -ke -cc -ce ext -vpf
done
```

To build only Hegel, append `hegel` after the output directory and pack
just that GLB. Keep the `cheekPuff` shape key on the face, Rawls’s paired
folds (`smileLine`) and Hegel’s `sideburns`. The rig moves those pieces
with the cheeks and stretches them with the jaw.
The optional `face.extras.fitScale` adjusts coverage around the wearer’s
temples in camera mode. The preview always uses the neutral proportions.

On Rousseau, keep the two forehead lines as separate parts (`wrinkletop`
and `wrinklebottom`) so they can lift with the brows. The crown and side
rolls share the `hairtop` pivot.

To rebuild these settings, pass `florence harvard saintpierre berlin` to the scene builder.

### SceneKit masks

The original 13 GLBs come from the app's SceneKit masks. To regenerate them on macOS
with the native checkout next to this repository, run these commands from
the website root.

```sh
source_dir=../Philosophers/Philosophers/Models.scnassets
work=$(mktemp -d)
swiftc -O scripts/faces/export.swift -o "$work/export"
"$work/export" "$source_dir" "$work"
for mask in "$work"/*.gltf; do
  npm exec --yes --package=gltfpack@1.3.0 -- gltfpack \
    -i "$mask" -o "public/gallery/faces/$(basename "$mask" .gltf).glb" \
    -kn -ke -cc -ce ext -vpf
done
cp "$source_dir/flame_PARTICLE.png" public/gallery/faces/smoke.png
```

Keep node names (`-kn`) and extras (`-ke`). The expression code in
`src/gallery/faces/rig.ts` uses the original pivots, eye-centered coordinates
and `face.extras.metresPerUnit` to reproduce the movement in
`Philosophers/VirtualFaceContent.swift`. Sartre's `pipeSmoke` node locates the
pipe bowl. The matching 256 × 256 transparent WebP thumbnails show the neutral
preview at its default angle. The profile mapping lives in
`src/gallery/faces/masks.ts`. A filter without a gallery portrait supplies
its name and profile handle there. Each filter also needs its own
[postcard](../../src/gallery/faces/postcards.ts), [lettering](../../src/gallery/faces/lettering.ts)
and [stamp](STAMPS.md).

### Nietzsche’s horse

Export the companion separately from the app’s `NietzchesHorse.scn`.
[horse.py](horse.py) preserves the original head and blaze, shortens the
neck for the framing of the selfie, and adds a mane and forelock. `Body` carries the neck down behind the
wearer and only shows with the camera running. Keep the part names. The
origin stays between the horse’s eyes. Its own pivot in the renderer
lets the mask respond to expressions independently.

```sh
source_dir=../Philosophers/Philosophers/Models.scnassets
work=$(mktemp -d)
swift scripts/faces/export.swift "$source_dir" "$work" --horse
blender -b --factory-startup --python-exit-code 1 -P scripts/faces/horse.py -- "$work"
npm exec --yes --package=gltfpack@1.3.0 -- gltfpack \
  -i "$work/horse.glb" -o public/gallery/faces/horse.glb -kn -cc -ce ext -vpf
```

## Checks

Run `npm test -- --watchAll=false --runInBand src/gallery/faces` to check the
assets, expressions, camera lifecycle, cropping and profile links. For a
device check, switch masks with the camera running, blink and turn your head,
rotate the phone, then take a photo. The saved photo should match the mirrored
viewfinder. Verify that capture, leaving the page and hiding the tab each
release the camera.
