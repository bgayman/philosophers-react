import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { svg } from './scene.mjs'
import { beat, duration, stillTime } from './timing.mjs'
import { drop } from './pebble.mjs'
import { gaze } from './eyes.mjs'
import { xml } from './svg.mjs'

const live = svg(undefined, true)
const still = svg()
const preview = readFileSync(new URL('./preview.html', import.meta.url), 'utf8')

test('both drawings are accessible, circular, standalone SVGs', () => {
  for (const file of [live, still]) {
    assert.ok(Buffer.byteLength(file) < 200000)
    assert.match(
      file,
      /<svg [^>]*viewBox="0 0 440 440" width="440" height="440" role="img" aria-labelledby="title desc">/,
    )
    assert.match(file, /<title id="title">[^<]+<\/title>/)
    assert.match(file, /<desc id="desc">[^<]+<\/desc>/)
    assert.match(file, /<clipPath id="round">\s*<circle cx="220" cy="220" r="220"/)
    assert.match(file, /<\/defs>\s*<g clip-path="url\(#round\)">/)
    assert.doesNotMatch(
      file,
      /<(?:script|text|image|style|font|foreignObject|use)\b|href=|font-|\bon\w+=|url\((?!#)|NaN|Infinity|undefined/i,
    )
    const ids = [...file.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1])
    assert.equal(ids.length, new Set(ids).size)
    for (const [, id] of file.matchAll(/url\(#([^)]+)\)/g)) assert.ok(ids.includes(id), id)
  }
})

test('the SMIL tracks run together and every attribute meets itself at the join', () => {
  assert.equal(duration, 12)
  assert.equal(svg(0), svg(duration))
  const tracks = [...live.matchAll(/<animate(?:Transform)?\b[^>]+\/>/g)]
  assert.ok(tracks.length > 0)
  for (const [tag] of tracks) {
    const attrs = Object.fromEntries([...tag.matchAll(/(\w+)="([^"]+)"/g)].map((m) => m.slice(1)))
    assert.ok(attrs.attributeName)
    assert.equal(attrs.dur, '12s')
    assert.equal(attrs.repeatCount, 'indefinite')
    const times = attrs.keyTimes.split(';').map(Number)
    const frames = attrs.values.split(';')
    assert.equal(times.length, frames.length)
    assert.equal(times[0], 0)
    assert.equal(times.at(-1), 1)
    assert.ok(times.every((t, i) => i === 0 || t > times[i - 1]))
    assert.equal(frames[0], frames.at(-1))
  }
})

test('the pebble crosses the lip and vanishes before the eyes open', () => {
  const lip = drop(1.45),
    fall = drop(2)
  assert.equal(drop(0).visible, 0)
  assert.equal(lip.visible, 1)
  assert.ok(fall.x < lip.x && fall.y > lip.y && fall.size < lip.size)
  assert.ok(fall.x > 80 && fall.x < 186 && fall.y > 205 && fall.y < 300)
  assert.equal(drop(2.5).visible, 0)
  assert.equal(beat(3).open, 0)
})

test('the abyss looks up, Nietzsche reacts and turns to us a beat later', () => {
  assert.equal(beat(1).gaze, 0)
  assert.ok(beat(4).open > 0 && beat(4).open < 1)
  assert.equal(beat(4.5).open, 1)
  assert.equal(beat(4.5).toUs, 0)
  assert.ok(beat(5.5).brow > 0 && beat(5.5).twitch > 0)
  assert.equal(beat(6.9).toUs, 1)
  assert.equal(beat(6.9).gaze, 0)
  assert.equal(beat(7.5).gaze, 1)
  const lids = Array.from({ length: 151 }, (_, i) => beat(8.5 + i / 100).open === 0)
  assert.equal(lids.filter((shut, i) => shut && !lids[i - 1]).length, 1)
  assert.equal(beat(9).open, 0)
  assert.equal(beat(10).open, 1)
  assert.equal(beat(11.5).open, 0)
  assert.equal(beat(11.5).gaze, 0)
  for (const t of [1, 9, 11.5]) assert.match(xml(gaze(beat(t))), /<g opacity="0">/)
})

test('the reduced-motion still keeps both sets of eyes looking at the viewer', () => {
  assert.equal(stillTime, 8)
  assert.equal(still, svg(8))
  assert.doesNotMatch(still, /<(?:animate\w*|set|discard)\b/)
  const p = beat(stillTime)
  assert.deepEqual([p.open, p.toUs, p.gaze, p.upright], [1, 1, 1, 1])
  const eyes = xml(gaze(p))
  assert.match(eyes, /<g opacity="1">/)
  assert.equal((eyes.match(/<circle cx="0" cy="6.15" r="12"/g) || []).length, 2)
  assert.equal((eyes.match(/fill="#fff4e1"/g) || []).length, 2)
  assert.match(preview, /<source media="\(prefers-reduced-motion: reduce\)" srcset="nietzsche-still.svg"/)
  assert.match(preview, /<img src="nietzsche.svg"/)
  for (const words of ['You gazed into the 404.', 'It gazed back.', 'Back away slowly']) {
    assert.ok(preview.includes(words))
    assert.ok(!live.includes(words) && !still.includes(words))
  }
})
