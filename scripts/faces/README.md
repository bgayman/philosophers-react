# Face filters

Run `npm ci` and `npm start` from the website root. Open
`/gallery/face-filters` on localhost or HTTPS. A link such as
`/gallery/face-filters?mask=sartre` selects a particular mask.

The 3D preview needs WebGL 2. **Start camera** requests a front-facing video
stream without audio. Once permission is granted, a worker loads MediaPipe
from the site and tracks one face. It returns the visible camera frame and
its pose and expressions together. The browser renders and combines both
layers locally. Only **Share** hands a photo to the system share sheet.

## Runtime files

The npm prestart and prebuild scripts run `prepare.js`. It copies the installed
MediaPipe runtime, licenses and model to `public/gallery/vendor/vision/` and
precompresses the large files for the production server. This directory is
generated. The build needs neither the native project nor a model download.

The checked-in `face_landmarker.task` is Google's
[Face Landmarker float16 bundle, version 1](https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task).
Its SHA-256 is `64184e229b263107bc2b804c6625db1341ff2bb731874b0bcc2fe6544e0bc9ff`.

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
