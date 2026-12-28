import { group, move, turn, scale, path, stroke, rect, fade } from '../svg.mjs'
import { ease, pot, projection, story, lerp, wave, hearth } from './motion.mjs'

// Corresponding landmarks, from the lip down to the foot. The handles
// fold behind the wider paper shape as the square corners open up.
const amphora = [
  [-23, -73],
  [23, -73],
  [28, -73, 27, -67],
  [26, -61, 21, -61],
  [20, -52, 21, -45],
  [24, -36, 35, -29],
  [47, -19, 46, 0],
  [46, 26, 17, 52],
  [10, 59, 19, 61],
  [25, 63, 25, 69],
  [25, 73, 20, 73],
  [-20, 73],
  [-25, 73, -25, 69],
  [-25, 63, -19, 61],
  [-10, 59, -17, 52],
  [-46, 26, -46, 0],
  [-47, -19, -35, -29],
  [-24, -36, -21, -45],
  [-20, -52, -21, -61],
  [-26, -61, -27, -67],
  [-28, -73, -23, -73],
]
const paper = [
  [-54, -75],
  [24, -75],
  [27, -75, 30, -72],
  [42, -60, 57, -45],
  [60, -42, 60, -38],
  [60, -32, 60, -20],
  [60, -10, 60, 0],
  [60, 26, 60, 50],
  [60, 57, 60, 61],
  [60, 64, 60, 68],
  [60, 75, 53, 75],
  [-53, 75],
  [-60, 75, -60, 68],
  [-60, 64, -60, 61],
  [-60, 57, -60, 50],
  [-60, 26, -60, 0],
  [-60, -21, -60, -34],
  [-60, -39, -60, -45],
  [-60, -50, -60, -58],
  [-60, -63, -60, -69],
  [-60, -75, -54, -75],
]
export function outline(u) {
  return (
    amphora
      .map(
        (row, i) =>
          (i === 0 ? 'M' : row.length === 2 ? 'L' : 'Q') +
          row.map((v, j) => +lerp(v, paper[i][j], u).toFixed(2)).join(' '),
      )
      .join(' ') + ' Z'
  )
}
function handles(fill) {
  return [1, -1].map((d) =>
    scale(d, 1, stroke('M14 -41 C34 -67 61 -55 60 -33 C59 -11 44 -11 36 12', fill, 9)),
  )
}
export function urn() {
  const clay = '#ad3d28',
    ink = '#452235',
    gold = '#ffb25a'
  return group(
    'amphora',
    move(
      [pot.x, pot.y],
      scale(
        pot.size,
        pot.size,
        handles(ink),
        path(outline(0), clay, { stroke: ink, 'stroke-width': 4 }),
        path(
          'M-12 -72 H22 L24 -64 L18 -62 L18 -45 Q22 -36 33 -29 Q48 -16 43 9 Q36 32 12 54 L12 61 L21 65 L23 71 H-7 Q12 36 10 4 Q12 -19 -2 -34 Q6 -52 -12 -72Z',
          '#7b2830',
        ),
        path(
          'M-21 -64 H20 V-53 H-21Z M-26 -37 H26 L33 -30 H-33Z M-40 -22 Q0 -19 40 -22 Q47 -14 46 -1 Q5 4 -46 -1 Q-47 -13 -40 -22Z M-44 11 Q0 16 44 11 L40 21 Q0 25 -40 21Z M-11 56 H11 L13 60 Q25 62 24 71 H-24 Q-25 62 -13 60Z',
          ink,
        ),
        stroke('M-36 -10 Q-5 -6 32 -10', gold, 3.8),
        stroke('M-23 -70 H22 M-24 -42 Q-36 -57 -49 -45 Q-62 -36 -50 -21 M-21 68 H13', gold, 5),
        path(
          'M-23 -52 L-16 -52 Q-14 -40 -20 -38 L-28 -38Z M-43 -26 Q-39 -34 -26 -34 L-35 -26Z M-44 3 Q-27 6 -13 5 L-14 11 Q-38 10 -44 8Z M-35 25 L-28 26 L-13 47Z',
          gold,
        ),
      ),
    ),
  )
}
function numerals() {
  const ink = '#ffcc74'
  const four = () => stroke('M3 -19 L-11 7 H11 M6 -6 V19', ink, 6.8)
  return group(
    'number',
    move([-33, 0], four()),
    stroke('M0 -19 C-14 -19 -14 19 0 19 C14 19 14 -19 0 -19 Z', ink, 6.8),
    move([33, 0], four()),
  )
}
export function silhouette(t) {
  const { page } = story(t)
  const color = '#402035'
  const text = ease((page - 0.36) / 0.6)
  return group(
    'shadow',
    turn(
      -6.5 * page,
      scale(1 - 0.58 * ease(page * 2), 1, handles(color)),
      path(outline(page), color, {
        stroke: '#772537',
        'stroke-opacity': 0.2,
        'stroke-width': 4.5,
        'stroke-linejoin': 'round',
        'paint-order': 'stroke',
      }),
      fade(
        ease((page - 0.57) / 0.39),
        move(
          [26, -74],
          scale(page, page, path('M0 0 Q2 0 4 2 L31 29 Q33 31 33 33 L7 33 Q0 33 0 26Z', '#a75441')),
        ),
      ),
      fade(
        text,
        move(
          [0, 2 - 10 * text],
          scale(
            0.92 + 0.08 * text,
            0.72 + 0.28 * text,
            numerals(),
            rect(-40, 36, 80, 6, '#c37248', 3),
            rect(-40, 50, 55, 6, '#c37248', 3),
          ),
        ),
      ),
    ),
  )
}
export function cast(t, art) {
  const { x, y } = projection(t)
  const light = hearth(t).light
  return move([x, y], turn(0.66 * wave(t, 3, 0.3) + 0.33 * wave(t, 2, 0.1), fade(0.948 + 0.052 * light, art)))
}
