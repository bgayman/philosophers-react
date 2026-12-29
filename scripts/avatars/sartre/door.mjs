import { node, group, path, move, turn, scale, stroke, fade, rect, circle } from '../svg.mjs'
import { doorPose, radians } from './motion.mjs'
import { doorway, project } from './perspective.mjs'

const brass = '#f7b45e',
  gold = '#ffda88',
  cream = '#fff4ca'
const ink = '#142139',
  edge = '#365367',
  line = '#59788b'
const pair = (p) => p.map((v) => +v.toFixed(3)).join(' ')
const quad = (a, b, c, d) => 'M' + [a, b, c, d].map(pair).join(' L') + 'Z'

// The panels and the door leaf have true perspective. Use a local tangent
// plane for small fittings and each rounded digit so strokes stay smooth.
function onFace(map, x, y, z, ...items) {
  const [a, b] = map(x, y, z),
    [c, d] = map(x + 1, y, z)
  const up = map(x, y + 1, z)[1] - b
  const tilt = Math.atan2(d - b, c - a) / radians
  return move([a, b], node('g', { transform: 'skewY(' + tilt + ')' }, scale(c - a, up, ...items)))
}

function digits(map) {
  const four = 'M4 -21 L-12 7 H12 M7 -7 V21'
  const zero = 'M0 -21 C-15 -21 -15 21 0 21 C15 21 15 -21 0 -21Z'
  return group(
    null,
    ...[four, zero, four].map((d, i) =>
      onFace(
        map,
        140 + (i - 1) * 36,
        157,
        0.25,
        move([1, 3], stroke(d, '#101d32', 8.1)),
        stroke(d, gold, 7.2),
      ),
    ),
  )
}
function handle(map, angle) {
  return group(
    null,
    onFace(
      map,
      86,
      223,
      1,
      rect(-9, -11.5, 18, 38, '#132032', 9),
      rect(-8, -12.5, 16, 36, '#c88240', 8),
      rect(-6, -11, 12, 33, brass, 6),
      circle([0, 11.5], 3, ink),
      path('M0 12 L-2.4 19 H2.4Z', ink),
    ),
    onFace(map, 86, 223, 5, circle([0, 1.1], 8, '#8b472d'), circle([0, 0], 7.5, brass)),
    onFace(
      map,
      86,
      223,
      9,
      turn(
        angle,
        rect(-3, -3, 37, 9, '#87482f', 4.5),
        rect(-3, -4.5, 37, 8.5, gold, 4.25),
        stroke('M5 -2 H29', cream, 2.4),
      ),
      circle([0, 0], 6, gold),
      circle([-1.5, -2], 2.5, cream),
    ),
  )
}

export function leaf(t, level) {
  const { angle, handle: lever } = doorPose(t, level)
  const map = project(angle)
  const { left: l, top: top, right: r, bottom: b } = doorway
  const panel = (x, y, w, h, fill) =>
    path(quad(map(x, y), map(x + w, y), map(x + w, y + h), map(x, y + h)), fill)
  const inset = (y, h) => {
    const a = 79,
      b = 201,
      k = 5
    return group(
      null,
      panel(a, y, b - a, h, line),
      path(quad(map(a, y), map(b, y), map(b - k, y + k), map(a + k, y + k)), ink),
      path(quad(map(a, y), map(a + k, y + k), map(a + k, y + h - k), map(a, y + h)), ink),
      panel(a + k, y + k, b - a - 2 * k, h - 2 * k, '#1e374e'),
    )
  }
  return group(
    'door-' + level,
    panel(l, top, r - l, b - top, '#2d5169'),
    panel(l, top, 4, b - top, edge),
    inset(110, 94),
    inset(244, 65),
    digits(map),
    fade(0.32 * (angle / 85), panel(l, top, r - l, b - top, '#1a1022')),
    handle(map, lever),
  )
}

function legend() {
  // Reuse the condensed, hand-lettered NO EXIT sign from the first drawing.
  const type = [
    'M0 14V0L9 14V0',
    'M4.5 0C-1.5 0 -1.5 14 4.5 14S10.5 0 4.5 0Z',
    'M8 0H0V14H8M0 7H7',
    'M0 0L9 14M9 0L0 14',
    'M0 0V14',
    'M0 0H10M5 0V14',
  ]
  const xs = [0, 15, 39, 53, 68, 74]
  return move(
    [140, 65],
    rect(-59, -16, 120, 38, '#471f2d', 6),
    rect(-60, -19, 120, 38, '#a44530', 6),
    rect(-58, -17, 116, 34, '#ffb465', 4.5),
    rect(-55, -14.5, 110, 29, '#cc3330', 3),
    move(
      [-44, -7.3],
      scale(
        1.05,
        1.05,
        type.map((d, i) => move([xs[i], 0], stroke(d, '#fff5cf', 3))),
      ),
    ),
  )
}
export function trim() {
  return group(
    null,
    rect(43, 88, 194, 237, '#5c2732'),
    rect(48, 85, 184, 240, '#d58651'),
    rect(53, 87, 174, 234, '#ffe0a2'),
    rect(57, 93, 166, 232, '#bf7145'),
    rect(60, 91, 160, 236, '#542c35'),
    rect(44, 87, 192, 7, '#ffa55e', 1),
    rect(41, 81, 198, 8, '#ffda92', 2),
    rect(52, 94, 175, 3, '#995035'),
    rect(44, 304, 17, 22, '#f3b773', 1.2),
    rect(219, 304, 17, 22, '#f3b773', 1.2),
    rect(61, 323, 158, 4, '#fccc86'),
    legend(),
  )
}
