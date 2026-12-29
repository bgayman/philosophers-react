import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { duration, handleAngle } from './motion.mjs'
import { room } from './room.mjs'
import { animate } from '../animate.mjs'
import { xml } from '../svg.mjs'
import { rig } from './portrait.mjs'
import { plume } from './smoke.mjs'
import { svg } from './scene.mjs'

const times = Array.from({ length: duration * 60 + 1 }, (_, i) => i / 60)
const distance = ([x, y], [a, b]) => Math.hypot(x - a, y - b)

test('the handle rattles and settles while the door and the rest of the room stay still', () => {
  const background = xml(animate(room, duration, 0, 24))
  assert.equal(background.match(/<animate/g)?.length, 1)
  assert.match(
    background,
    /id="handle">\s*<g transform="rotate\(0\)">\s*<animateTransform [^>]*type="rotate"/,
  )
  const angles = times.map(handleAngle)
  assert.equal(angles[0], 0)
  assert.equal(angles.at(-1), 0)
  assert.ok(angles.every((a) => a >= -6 && a <= 40))
  // Both taps need a clear swing and a rebound, even at phone size.
  assert.ok(handleAngle(0.9) > 30 && handleAngle(1.1) < 0 && handleAngle(1.3) > 30)
  assert.ok(handleAngle(3.9) > handleAngle(1.3))
  assert.ok(handleAngle(7.6) > 20 && handleAngle(7.6) < handleAngle(0.9))
  assert.equal(handleAngle(6.5), 0)
})

test('the pipe moves continuously and the smoke follows its rim', () => {
  let last = rig(0)
  for (const t of times) {
    const p = rig(t)
    const { x, y } = plume(t, 0)
    assert.ok(distance([x, y], p.bowl) < 0.0001, 'smoke at ' + t)
    assert.ok(distance(last.bowl, p.bowl) < 1.5, 'bowl at ' + t)
    assert.ok(p.bowl[0] > 165 && p.bowl[1] > 266, 'pipe clear of the handle and numbers')
    last = p
  }
  assert.equal(rig(5).look, 1)
  assert.equal(rig(6.5).look, 0)
  assert.ok(rig(6.5).bowl[1] > rig(5).bowl[1] + 15)
})

test('the rising smoke drifts over the blue panel, clear of the lever and bright trim', () => {
  for (const t of times) {
    for (const u of [0.5, 0.675, 0.84, 1]) {
      const { x, r } = plume(t, u)
      assert.ok(x - r > 130 && x + r < 210, 'smoke at ' + t)
    }
  }
})

test('the drawing is self-contained and every motion meets at the loop boundary', () => {
  const live = svg(0, true)
  assert.doesNotMatch(live, /NaN|Infinity|undefined|<script|<image|<foreignObject|href="[^#]/)
  const ids = [...live.matchAll(/ id="([^"]+)"/g)].map((m) => m[1])
  assert.equal(ids.length, new Set(ids).size)
  for (const [, ref] of live.matchAll(/(?:url\(#|href="#)([\w-]+)/g)) assert.ok(ids.includes(ref), ref)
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
    assert.equal(Number(period), duration)
    assert.equal(times.length, values.length)
    assert.equal(times[0], 0)
    assert.equal(times.at(-1), 1)
    assert.ok(times.every((v, i) => !i || v > times[i - 1]))
    assert.equal(values[0], values.at(-1))
  }
})
test('the still matches the first frame and both published SVGs are current', () => {
  const first = svg()
  assert.equal(first, svg(duration))
  assert.doesNotMatch(first, /<animate/)
  assert.match(first, /id="door"/)
  for (const live of [false, true]) {
    const file = live ? 'sartre.svg' : 'sartre-still.svg'
    const bytes = readFileSync(new URL('../../../public/not-found/' + file, import.meta.url), 'utf8')
    assert.ok(svg(0, live) === bytes, 'regenerate ' + file)
  }
})
