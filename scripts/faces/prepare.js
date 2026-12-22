// Keep the worker, its matching WebAssembly runtime, and the models on our own origin.
// Only the video tracker loads these files. Other pages and mask previews never need them.
const fs = require('node:fs');
const path = require('node:path');
const { gzipSync } = require('node:zlib');
const source = path.dirname(require.resolve('@mediapipe/tasks-vision'));
const dest = path.resolve(__dirname, '../../public/gallery/vendor/vision');
fs.mkdirSync(dest, { recursive: true });

for (const file of ['vision_bundle.js', 'wasm/vision_wasm_internal.js', 'wasm/vision_wasm_internal.wasm', 'LICENSE', 'NOTICE']) {
  const name = path.basename(file) + (file.includes('.') ? '' : '.txt');
  fs.copyFileSync(path.join(source, file), path.join(dest, name));
}
const models = ['face_landmarker.task', 'selfie_segmenter.tflite'];
for (const name of models) fs.copyFileSync(path.join(__dirname, name), path.join(dest, name));

// Compress the large binaries at build time so the first camera request doesn't
// block the site's single Node process.
for (const name of ['vision_wasm_internal.wasm', ...models]) {
  const file = path.join(dest, name);
  fs.writeFileSync(file + '.gz', gzipSync(fs.readFileSync(file)));
}
