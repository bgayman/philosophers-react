# Face filters

Run `npm ci` and `npm start` from the website root. Open
`/gallery/face-filters` on localhost or HTTPS. A link such as
`/gallery/face-filters?mask=sartre` selects a particular mask.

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

The ten sets in [scenes](scenes/) are modeled and lit in Blender. Each
scene module creates a set using the shared geometry and lighting helpers.
[Sculta](https://github.com/wrong-nebula/sculta) supplies four solids for
the fireplace, amphora, hill house facade and bridge. To regenerate them
with Blender 5.1, Node.js and the WebP command-line tools installed, run
the following from the website root.

```sh
work=$(mktemp -d)
npm install --prefix "$work" --ignore-scripts sculta-3d@0.4.7 gltfpack@1.3.0
PATH="$work/node_modules/.bin:$PATH" scripts/faces/scenes/build.sh "$work"
```

Append a scene name such as `fireside` to the last command to rebuild
only that scene. Set `BLENDER` to override the Blender executable.
Use an empty working directory for each run to preserve hand edits.
The script saves editable `.blend` files before joining meshes, baking
Cycles lighting into vertex colors, and removing geometry outside the
selfie camera's range. Keep the small camera travel in
`src/gallery/faces/renderer.ts` within the bounds in `scenes/build.py`.
This is a front-facing set with parallax, designed for a selfie.

The site serves compressed GLBs and WebP thumbnails from
`public/gallery/faces/backgrounds/`. The mapping and human-readable names
are in `src/gallery/faces/masks.ts`. A normal site build uses the checked-in
files and does not run Blender or Sculta.

## Updating the mask artwork

The 13 GLBs come from the app's SceneKit masks. To regenerate them on macOS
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
`src/gallery/faces/masks.ts`.

Run `npm test -- --watchAll=false --runInBand src/gallery/faces` to check the
assets, expressions, camera lifecycle, cropping and profile links. For a
device check, switch masks with the camera running, blink and turn your head,
rotate the phone, then take a photo. The saved photo should match the mirrored
viewfinder. Verify that capture, leaving the page and hiding the tab each
release the camera.
