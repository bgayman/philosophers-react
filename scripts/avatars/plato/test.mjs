import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { duration, hearth, projection, pot, story } from './motion.mjs'
import { joints } from './plato.mjs'
import { svg } from './scene.mjs'

const samples = Array.from({ length: duration * 60 + 1 }, (_, i) => i / 60)
const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])

test('the fire, amphora and moving shadow stay aligned', () => {
  for (const t of samples) {
    const fire = hearth(t),
      shadow = projection(t)
    for (const axis of ['x', 'y']) {
      const projected = fire[axis] + pot.size * (shadow[axis] - fire[axis])
      assert.ok(Math.abs(projected - pot[axis]) < 1e-6, 'projection at ' + t)
    }
    assert.ok(shadow.y + 84 < pot.y - 73 * pot.size, 'two distinct silhouettes at ' + t)
  }
})

test('Plato points at a page, lowers his hand, then points again', () => {
  const poses = samples.map(story)
  assert.equal(poses[0].page, 1)
  assert.equal(poses[0].point, 1)
  assert.ok(poses.some((p) => p.page === 0 && p.reach === 0))
  assert.ok(poses.filter((p) => p.page === 1).length > poses.length * 0.7)
  assert.deepEqual(poses[0], poses.at(-1))
  let prev
  for (const p of poses) {
    const { shoulder, elbow, wrist } = joints(p)
    assert.ok(Math.abs(distance(shoulder, elbow) - 85) < 1e-6)
    assert.ok(Math.abs(distance(elbow, wrist) - 78) < 1e-6)
    if (prev) {
      assert.ok(distance(elbow, prev.elbow) < 2, 'elbow at ' + p.t)
      assert.ok(distance(wrist, prev.wrist) < 2, 'wrist at ' + p.t)
    }
    prev = { elbow, wrist }
  }
})

test('all animation tracks meet at the seam and use only embedded artwork', () => {
  const live = svg(0, true)
  assert.doesNotMatch(live, /NaN|Infinity|undefined|<script|<foreignObject|<image|href=/)
  assert.match(live, /<animateTransform /)
  assert.match(live, /id="number"/)
  const tracks = [
    ...live.matchAll(
      /<animate(?:Transform)? [^>]*dur="([\d.]+)s" repeatCount="indefinite" keyTimes="([^"]+)" values="([^"]+)"/g,
    ),
  ]
  assert.ok(tracks.length > 0)
  assert.equal(tracks.length, live.match(/<animate/g).length)
  for (const [, period, keys, series] of tracks) {
    const times = keys.split(';').map(Number),
      values = series.split(';')
    assert.equal(duration % Number(period), 0)
    assert.equal(times.length, values.length)
    assert.equal(times[0], 0)
    assert.equal(times.at(-1), 1)
    assert.ok(times.every((v, i) => !i || v > times[i - 1]))
    assert.equal(values[0], values.at(-1))
  }
})

test('the still shows the opening pose and both public assets are current', () => {
  const first = svg()
  assert.doesNotMatch(first, /<animate/)
  assert.equal(first, svg(duration))
  assert.notEqual(first, svg(duration / 2))
  for (const live of [false, true]) {
    const name = live ? 'plato.svg' : 'plato-still.svg'
    const saved = readFileSync(new URL('../../../public/not-found/' + name, import.meta.url), 'utf8')
    assert.ok(saved === svg(0, live), 'regenerate ' + name)
  }
})
