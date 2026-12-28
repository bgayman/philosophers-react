import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import { pose, run, seconds, summit, endPush, rejoin, turns } from './motion.mjs'
import { shape, at, grade, ground, slope, angle, distance, stoneAt, rad, rot, diff } from './geometry.mjs'
import { cameraX, zoom, svg, drawing } from './scene.mjs'
import { bounds } from './setting.mjs'
import { figure } from './figure.mjs'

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
test('palms and fingers press the stone, feet plant, and the stone follows the ridge', () => {
  for (const { t, arms, legs, stone } of frames) {
    assert.ok(
      legs.some((l) => l.lift < 1e-5),
      'grounded at ' + t,
    )
    for (const leg of legs) {
      if (leg.lift > 1e-5) continue
      for (const u of [-3, 6, 16]) {
        const [x, y] = at(leg.b, u * leg.dir, 6.8, leg.pitch)
        assert.ok(Math.abs(y - ground(x) - leg.lane) < 0.45, 'planted sole at ' + t)
      }
    }
    if (t <= endPush || t >= rejoin) {
      const [left, right] = arms
      assert.ok(left.b[1] < right.b[1] && distance(left.b, right.b) > 15, 'two distinct grips at ' + t)
      for (const arm of arms) {
        const offset = arm.b.map((v, i) => v - stone.center[i])
        const direction = angle(arm.m, arm.b) + arm.wrist
        for (const h of [5, 15]) {
          const [x, y] = at(offset, 0, -h, direction)
          const depth = x - stone.left(y)
          assert.ok(
            arm.side === 'Far' ? depth > 0.25 && depth < 6 : depth > 9 && depth < 18,
            arm.side + ' palm or fingertips out of contact at ' + t,
          )
        }
      }
    }
    let contact = -Infinity
    const cx = cameraX(t)
    for (const v of shape.Stone.pts) {
      const [x, y] = at(stone.center, ...v, stone.spin)
      contact = Math.max(contact, y - ground(x))
      assert.ok(x > bounds.x && x < bounds.x + bounds.w && y > bounds.y && y < bounds.y + bounds.h)
      const r = Math.hypot(zoom * (x - cx), 56 + zoom * (y + grade * cx))
      assert.ok(r < 208, 'badge margin at ' + t)
    }
    assert.ok(contact > 0 && contact < 0.5, 'support at ' + t)
  }
})
test('the stone rolls in both directions along the changing grade', () => {
  assert.ok(slope(116) < -26 && slope(4) > -10 && slope(390) > 0)
  // Measure within one integration interval. A facet change can put a
  // different point in contact just to the left and right of a boundary.
  const step = 0.25
  for (let x = -8; x < 339; x += step) {
    const current = stoneAt(x + step / 2)
    const speed = ((stoneAt(x + step).spin - stoneAt(x).spin) * rad) / step
    let clearance = Infinity,
      radius = 0
    for (const v of shape.Stone.pts) {
      const [u, y] = at(current.center, ...v, current.spin)
      const gap = ground(u) - y
      if (gap < clearance) {
        clearance = gap
        radius = y - current.center[1]
      }
    }
    assert.ok(Math.abs(speed * radius - 1) < 0.003, 'rolling speed at ' + x)
  }
})
// A nested <use> can leave a stationary silhouette behind the animated
// figure in WebKit. Exercise the whole scene, including the outer stroke.
test('the outline and foreground limbs reference individual layers directly', () => {
  const nodes = [drawing(turns[0][1], false)]
  for (const node of nodes) nodes.push(...node.children)
  const byId = new Map(nodes.filter((n) => n.attrs.id).map((n) => [n.attrs.id, n]))
  const containsUse = (n) => n.tag === 'use' || n.children.some(containsUse)
  for (const use of nodes.filter((n) => n.tag === 'use')) {
    const id = use.attrs['xlink:href'].slice(1)
    assert.ok(byId.has(id), 'missing layer ' + id)
    assert.ok(!containsUse(byId.get(id)), 'nested reference in ' + id)
  }
})

test('each turn takes the face, chest and drape through the same forward pose', () => {
  function translationX(tree, id) {
    const pending = [tree]
    while (pending.length) {
      const node = pending.pop()
      if (node.attrs.id === id) {
        const transform = node.children[0].attrs.transform
        return Number(transform.match(/^translate\(([^ ]+)/)[1])
      }
      pending.push(...node.children)
    }
    assert.fail('Missing ' + id)
  }

  for (const [index, [a, mid, b]] of turns.entries()) {
    const start = index === 0 ? 1 : -1
    let previous = start
    for (let frame = 0; frame <= 100; frame++) {
      const t = frame === 50 ? mid : a + ((b - a) * frame) / 100
      const p = pose(t)
      const body = figure(p)
      // Remove body lean, then compare signed projections at the pelvis,
      // neck and nose. A separate head timeline would fail this check.
      const neck = rot(diff(p.head, p.hip), -p.torso)[0] / 14.3
      const apron = translationX(body, 'apron') / 6.5
      const nose = translationX(body, 'nose') / 22
      assert.ok(Math.abs(nose - neck) < 0.00002 && Math.abs(apron - neck) < 0.00002, 'alignment at ' + t)
      assert.ok((previous - nose) * start >= -0.00001, 'direction at ' + t)
      assert.ok(
        p.legs.every((l) => Math.abs(l.dir - neck) < 0.21),
        'heel pivot at ' + t,
      )
      if (frame === 50) {
        assert.ok(Math.abs(nose) < 0.00001)
        assert.ok(p.arms[0].a[0] > p.head[0] && p.arms[1].a[0] < p.head[0])
        assert.ok(p.legs.every((l) => l.lift < 0.001))
      }
      if (frame === 0) assert.equal(nose, start)
      if (frame === 100) assert.equal(nose, -start)
      previous = nose
    }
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
