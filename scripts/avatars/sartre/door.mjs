import { group, path, move, turn, scale, stroke, rect, circle } from '../svg.mjs'
import { handleAngle } from './motion.mjs'

const brass = '#f7b45e',
  gold = '#ffda88',
  cream = '#fff4ca'
const ink = '#142139'

function digits() {
  const four = 'M4 -21 L-12 7 H12 M7 -7 V21'
  const zero = 'M0 -21 C-15 -21 -15 21 0 21 C15 21 15 -21 0 -21Z'
  return group(
    null,
    ...[four, zero, four].map((d, i) =>
      move([104 + i * 36, 157], move([1, 3], stroke(d, '#101d32', 8.1)), stroke(d, gold, 7.2)),
    ),
  )
}

function panel(y, height) {
  return move(
    [79, y],
    rect(0, 0, 122, height, '#59788b'),
    path('M0 0 H122 L117 5 H5 V' + (height - 5) + ' L0 ' + height + 'Z', ink),
    rect(5, 5, 112, height - 10, '#1e374e'),
  )
}

export function door(t) {
  return group(
    'door',
    rect(65, 96, 150, 228, '#2d5169'),
    rect(65, 96, 4, 228, '#365367'),
    panel(110, 94),
    panel(244, 65),
    digits(),
    move(
      [86, 223],
      rect(-9, -11.5, 18, 38, '#132032', 9),
      rect(-8, -12.5, 16, 36, '#c88240', 8),
      rect(-6, -11, 12, 33, brass, 6),
      circle([0, 11.5], 3, ink),
      path('M0 12 L-2.4 19 H2.4Z', ink),
      circle([0, 1.1], 8, '#8b472d'),
      circle([0, 0], 7.5, brass),
      group(
        'handle',
        turn(
          handleAngle(t),
          rect(-3, -3, 37, 9, '#87482f', 4.5),
          rect(-3, -4.5, 37, 8.5, gold, 4.25),
          stroke('M5 -2 H29', cream, 2.4),
        ),
      ),
      circle([0, 0], 6, gold),
      circle([-1.5, -2], 2.5, cream),
    ),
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
