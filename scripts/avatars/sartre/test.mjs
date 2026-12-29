import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { doorPose, duration } from './motion.mjs'
import { doorway, eye, project, reduction } from './perspective.mjs'
import { rig } from './portrait.mjs'
import { plume } from './smoke.mjs'
import { svg } from './scene.mjs'

const times = Array.from({ length: duration * 60 + 1 }, (_, i) => i / 60)
const distance = ([x, y], [a, b]) => Math.hypot(x - a, y - b)

test('the right jamb stays fixed and the doors open one at a time', () => {
  const { left, right, top, bottom } = doorway
  const nextRight = eye[0] + (right - eye[0]) * reduction
  for (const level of [0, 1]) {
    const states = times.map((t) => doorPose(t, level))
    const opening = states.findIndex((s) => s.angle > 0)
    assert.ok(opening > 0 && states.slice(0, opening).some((s) => s.handle > 20))
    assert.deepEqual(states[0], states.at(-1))
    let revealed = false
    for (const { angle } of states) {
      const map = project(angle)
      for (const y of [top, bottom]) {
        assert.deepEqual(map(right, y), [right, y])
        const [x, v] = map(left, y)
        assert.ok(x >= left && x < right && v >= top && v <= bottom)
        if (x > nextRight) revealed = true
      }
    }
    assert.ok(revealed, 'show the next door')
  }
  for (const t of times) {
    if (doorPose(t, 1).angle > 0) assert.ok(doorPose(t, 0).angle > 80)
    assert.equal(doorPose(t, 2).angle, 0)
  }
})
test('the pipe moves continuously and the smoke follows its rim', () => {
  let last = rig(0)
  for (const t of times) {
    const p = rig(t)
    const { x, y } = plume(t, 0)
    assert.ok(distance([x, y], p.bowl) < 0.0001, 'smoke at ' + t)
    assert.ok(distance(last.bowl, p.bowl) < 1.5, 'bowl at ' + t)
    assert.ok(p.bowl[0] > doorway.left + 100 && p.bowl[1] > doorway.top + 170)
    last = p
  }
  assert.equal(rig(5).look, 1)
  assert.equal(rig(6.5).look, 0)
  assert.ok(rig(6.5).bowl[1] > rig(5).bowl[1] + 15)
})

test('the drawing is self-contained and every motion meets at the loop boundary', () => {
  const live = svg(0, true)
  assert.doesNotMatch(live, /NaN|Infinity|undefined|<script|<image|<foreignObject|href="[^#]/)
  assert.match(live, /id="door-2"/)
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
test('the still omits the hidden rooms and both published SVGs are current', () => {
  const first = svg()
  assert.equal(first, svg(duration))
  assert.doesNotMatch(first, /<animate|id="room-[12]"/)
  assert.match(first, /id="door-0"/)
  for (const live of [false, true]) {
    const file = live ? 'sartre.svg' : 'sartre-still.svg'
    const bytes = readFileSync(new URL('../../../public/not-found/' + file, import.meta.url), 'utf8')
    assert.ok(svg(0, live) === bytes, 'regenerate ' + file)
  }
})
