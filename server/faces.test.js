'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { gzipSync } = require('node:zlib');

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'face-assets-'));
process.env.STATIC_ROOT = root;
const { server } = require('./server');
let base;

before(async () => {
  fs.mkdirSync(path.join(root, 'gallery/faces'), { recursive: true });
  fs.writeFileSync(path.join(root, 'gallery/faces/tracker.js'), '// worker');
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  base = 'http://127.0.0.1:' + server.address().port;
});

after(async () => {
  await new Promise(resolve => server.close(resolve));
  fs.rmSync(root, { recursive: true });
});

test('the face worker can fetch from its own origin and missing models return 404', async () => {
  const worker = await fetch(base + '/gallery/faces/tracker.js', { method: 'HEAD' });
  assert.equal(worker.status, 200);
  assert.equal(worker.headers.get('content-security-policy'), "connect-src 'self'");
  assert.equal((await fetch(base + '/missing.task')).status, 404);
  assert.equal((await fetch(base + '/missing.tflite')).status, 404);
});

for (const [ext, type] of [['task', 'application/octet-stream'], ['tflite', 'application/octet-stream'], ['wasm', 'application/wasm']]) {
  test('serves the precompressed .' + ext + ' file and the original to identity clients', async () => {
    const file = 'vision.' + ext;
    const content = 'sample'.repeat(80);
    const compressed = gzipSync(content, { level: 0 }); // Distinct length from on-demand gzip.
    fs.writeFileSync(path.join(root, file), content);
    fs.writeFileSync(path.join(root, file + '.gz'), compressed);
    const url = base + '/' + file;
    const response = await fetch(url, { headers: { 'accept-encoding': 'gzip' } });
    assert.equal(response.headers.get('content-type'), type);
    assert.equal(response.headers.get('content-encoding'), 'gzip');
    assert.equal(response.headers.get('content-length'), String(compressed.length));
    assert.equal(await response.text(), content);
    const raw = await fetch(url, { headers: { 'accept-encoding': 'identity' } });
    assert.equal(raw.headers.get('content-encoding'), null);
    assert.equal(await raw.text(), content);
  });
}

test('the old face filters address redirects to the new one and keeps the chosen mask', async () => {
  const moved = await fetch(base + '/gallery/face-filters?mask=nietzsche', { redirect: 'manual' });
  assert.equal(moved.status, 301);
  assert.equal(moved.headers.get('location'), '/face-filters?mask=nietzsche');
  assert.equal((await fetch(base + '/gallery/face-filters/', { redirect: 'manual' })).headers.get('location'), '/face-filters');
});
