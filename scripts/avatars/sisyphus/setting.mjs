import { readFileSync, existsSync } from 'node:fs'
import { group, node, path, stroke, circle, move, scale, turn, fade } from '../svg.mjs'
import { shape, grade, unit, incline, sin, cos } from './geometry.mjs'
import { bronze, gold, flax } from './figure.mjs'

const local = new URL('./kiln-sky.svg', import.meta.url)
const sky = readFileSync(
  existsSync(local) ? local : new URL('../../../src/gallery/kiln-sky.svg', import.meta.url),
  'utf8',
)
  .trim()
  .replace(/^<svg[^>]*>/, '')
  .replace(/<\/svg>$/, '')
const basaltBase = '#251e29'
const rock = '#312935'
export const bounds = { x: -256, y: -320, w: 736, h: 456 }
export function heavens() {
  const k = 440 / 1200
  return group(
    'kiln',
    scale(k, k, sky),
    move(
      [161, 70],
      circle([0, 0], 33, '#ffcc80'),
      circle([0, 0], 29, '#ffdc93'),
      Array.from({ length: 20 }, (_, i) => turn(18 * i, stroke('M38 0h' + (i % 2 ? 5 : 10), '#ffbb6b', 1.8))),
    ),
  )
}

// Dark veins and a few chips of copper give the boulder a visible rotation
// even when it is only 50 pixels across. All cuts stay inside the basalt.
function basalt() {
  return group(
    null,
    path(shape.Stone.d, rock, { 'stroke-width': 1.65, stroke: bronze }),
    path('M-73-12 C-66-56-31-77 5-75 Q-12-66-20-57 L-36-53 L-42-39 L-56-31 Q-69-10-69 8 Z', '#433643'),
    path(
      'M-48 62 Q-20 80 19 74 L38 64 L53 49 L62 43 L72 23 L79 13 L74-21 L59-40 Q68-21 63 2 L52 13 L45 31 L26 42 Q20 57 2 56 L-19 61 Z',
      '#292330',
    ),
    path('M-58 37 Q-53 52-39 54 L-24 56 L-35 50 L-43 41Z M28-62 L45-51 L56-34 L49-40 L36-45 Z', '#403441'),
    stroke(
      'M-65-30 l5-7 4-1 5-7 8-7 5-1 6-6 9-2 5-5 9-2 M-56-28 l8-9 6-1 M-38-45 l5-2 5-5 M31-63 l7 6 6 1 8 7 M63-30 l6 8 M71-13 l2 7 M-63 32 l3 4 2 6 4 3 M-45 54 l9 6 9 2 M-22 68 l6 1 M25 64 l6-4 7-1 7-7 4-1 9-9 M53 39 l6-8',
      bronze,
      1.55,
    ),
    stroke(
      'M-70-17 l2-5 M-45-55 l4-2 M-21-70 l6-1 M-14-63 l3-1 M-8-69 l7-1 M8-71 h4 M-60 25 l3 3 M-50 48 l3 1 M11 68 l3-1 M62 36 l3-5 M74 14 l2-3',
      gold,
      1.43,
    ),
    stroke(
      'M-70 12 l3-7 -1-6 6-12 M-50-20 l4-4 M-10 62 l8-1 5-3 M54 23 l4-8 7-6 M22-55 l5 3 M-41 45 l6 2 M16-66 l5 2',
      '#6e4c44',
      1.8,
    ),
  )
}

function number() {
  const four = stroke('M15 0 L0 27 H24 M18 14 V40', flax, 5.7)
  return move(
    [2, 1],
    scale(
      1.1,
      1.1,
      move(
        [-45, -20],
        four,
        node('ellipse', { cx: 45, cy: 20, rx: 11, ry: 20, stroke: flax, 'stroke-width': 5.7, fill: 'none' }),
        move([66, 0], four),
      ),
    ),
  )
}

export function boulder(p, badge) {
  return group(
    'boulder',
    move(
      p.stone.center,
      turn(
        p.stone.spin,
        basalt(),
        badge
          ? number()
          : group(
              null,
              path(
                'M-38 41 L-25 39 L-5 45 L26 33 L32 23 L46 16 L55 0 L46 9 L27 12 L17 27 L-16 36 Z',
                '#2c2531',
              ),
              stroke('M-41-42 l4 9 10 5 6 11 8 4 M-29-28 l-1 10 -5 5 M26 47 l7-12 9-3 2-6', '#69504a', 1.6),
              stroke('M-39-37 l4 4 7 3 M-20-21 l2 5 M35 39 l5-4', bronze, 1.21),
            ),
      ),
    ),
  )
}

// The light upper shelf spans both sets of footprints. It is drawn in the
// same coordinate space as the walking cycle, so its marks pass underfoot.
function chips(badge) {
  const shapes = [
    'M0 0 l10-2 4 1 8-2 M11 4 l8-1',
    'M0 0 l6-1 3 1 11-2 M24-2 h4',
    'M0 0 l6 1 8-2 M11 4 h8 l7-2',
    'M0 0 l12-1 6 2 11-2 M24 4 l6-1',
  ]
  return Array.from({ length: badge ? 20 : 15 }, (_, i) =>
    move(
      [-207 + i * 42 + 7 * sin(i * 4.4), 14 + 4 * cos(8 * i)],
      stroke(shapes[i % 4], i % 3 === 0 ? gold : bronze, 1.45),
      fade(0.62, move([i % 2 ? 20 : -8, 10 + 8 * sin(i * 2)], stroke(shapes[(i + 1) % 4], bronze, 1.1))),
    ),
  )
}
export function hill(badge) {
  const form = badge
    ? 'M-500 188 L680-255.68 V650 H-500Z'
    : 'M-237 89 Q-237 86-223 83.848 L402-151.152 Q414-156 433-151 L449-147 Q456-145 456-136 V91 Q456 112 435 112 H-219 Q-237 112-237 96Z'
  return group(
    'mountain',
    path(form, basaltBase, { stroke: bronze, 'stroke-width': 1.5 }),
    turn(
      incline,
      path(
        badge ? 'M-460 11V-6H620V11Z' : 'M-253 3 Q-248-5-225-6 L413-6 Q438-6 446 4 L433 10 L-237 10Z',
        '#47313a',
      ),
      stroke(badge ? 'M-470-6H620' : 'M-253 3 Q-248-5-225-6 L413-6 Q438-6 446 4', bronze, 1.55),
      stroke(badge ? 'M-470 10H620' : 'M-237 10 H433', gold, 1.65),
      chips(badge),
    ),
  )
}

export function contact(p) {
  const [x] = p.stone.center
  const under = x + (p.stone.h * grade) / unit
  return turn(incline, node('ellipse', { cx: under * unit, cy: -1.5, rx: 36, ry: 3.1, fill: '#1d1520' }))
}
