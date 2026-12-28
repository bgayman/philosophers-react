import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import { pose, run, seconds, summit, endPush, rejoin } from './motion.mjs'
import { shape, at, grade, ground, unit, distance } from './geometry.mjs'
import { cameraX, zoom, svg } from './scene.mjs'
import { bounds } from './setting.mjs'

const fps = 60
const frames = Array.from({ length: seconds * fps + 1 }, (_, i) => pose(i / fps))
test('the stone leaves his palms, reaches the crest and rolls back', () => {
  assert.ok(run(endPush) < run(summit))
  assert.ok(run(summit) > run(endPush) + 15)
  assert.equal(run(0), run(seconds))
  let last = frames[0]
  for (const p of frames) {
    const { stone, hip, t } = p
    if (last.t >= summit && t > last.t && t <= 10.05)
      assert.ok(stone.spin < last.stone.spin, 'reverse roll at ' + t)
    if (t > 10.75 && t < rejoin) assert.equal(stone.spin, 0)
    if (p !== frames[0]) {
      assert.ok(distance(hip, last.hip) < 3, 'hip continuity at ' + t)
      assert.ok(distance(p.head, last.head) < 4, 'head continuity at ' + t)
      const before = [...last.arms, ...last.legs]
      for (const [i, a] of [...p.arms, ...p.legs].entries()) {
        const b = before[i]
        assert.ok(distance(a.b, b.b) < 5 && distance(a.m, b.m) < 5, 'limb continuity at ' + t)
      }
    }
    last = p
  }
  assert.ok(pose(10).hip[0] > 100)
  assert.ok(pose(14).hip[0] < -140)
})
test('hands stay against the rim, feet plant, and the stone touches the grade', () => {
  for (const { t, arms, legs, stone } of frames) {
    assert.ok(
      legs.some((l) => l.lift < 1e-5),
      'grounded at ' + t,
    )
    if (t <= endPush || t >= rejoin) {
      for (const arm of arms) {
        const [x, y] = arm.b.map((v, i) => v - stone.center[i])
        const palm = arm.side === 'Near' ? -3 : 8
        const depth = [
          [3, -6],
          [4, 0],
          [2, 2],
        ].map(([u, v]) => {
          const [a, b] = at([x, y], u, v, palm)
          return a - stone.left(b)
        })
        assert.ok(Math.max(...depth) > 0.5, 'palm contact at ' + t)
      }
    }
    let contact = -Infinity
    const cx = cameraX(t)
    for (const v of shape.Stone.pts) {
      const [x, y] = at(stone.center, ...v, stone.spin)
      contact = Math.max(contact, (y - ground(x)) / unit)
      assert.ok(x > bounds.x && x < bounds.x + bounds.w && y > bounds.y && y < bounds.y + bounds.h)
      const r = Math.hypot(zoom * (x - cx), 56 + zoom * (y + grade * cx))
      assert.ok(r < 208, 'badge margin at ' + t)
    }
    assert.ok(contact > 0 && contact < 0.5, 'support at ' + t)
  }
})
test('both variants close the loop, play on their own and have a matching still', () => {
  const standalone = existsSync(new URL('kiln-sky.svg', import.meta.url))
  for (const badge of [false, true]) {
    const first = svg(badge)
    const live = svg(badge, 0, true)
    assert.equal(first, svg(badge, seconds))
    assert.doesNotMatch(first, /<animate/)
    assert.match(live, /<animateTransform /)
    assert.match(live, /repeatCount="indefinite"/)
    assert.doesNotMatch(live, /NaN|Infinity|<script|<image|<foreignObject|xlink:href="[^#]/)
    assert.equal(live.includes('marked 404'), badge)
    for (const match of live.matchAll(/<animate(?:Transform)? [^>]*keyTimes="([^"]+)" values="([^"]+)"/g)) {
      const times = match[1].split(';').map(Number),
        values = match[2].split(';')
      assert.equal(times.length, values.length)
      assert.equal(times[0], 0)
      assert.equal(times.at(-1), 1)
      assert.equal(values[0], values.at(-1))
      assert.ok(times.every((v, i) => !i || v > times[i - 1]))
    }
    if (!standalone) {
      const folder = badge ? 'not-found' : 'avatars'
      const current = (suffix) =>
        readFileSync(
          new URL('../../../public/' + folder + '/sisyphus' + suffix + '.svg', import.meta.url),
          'utf8',
        )
      assert.ok(current('') === live && current('-still') === first, 'regenerate ' + folder)
    }
  }
})
