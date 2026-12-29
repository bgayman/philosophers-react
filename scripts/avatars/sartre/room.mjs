import { node, group, path, move, scale, stroke, fade, rect, circle } from '../svg.mjs'
import { doorPose } from './motion.mjs'
import { doorway, eye, reduction } from './perspective.mjs'
import { leaf, trim } from './door.mjs'

const gold = '#ffa953',
  bronze = '#bd6b38',
  cream = '#ffeca8',
  wood = '#5e2938',
  ink = '#321d32'
const oval = (cx, cy, rx, ry, fill) => node('ellipse', { cx, cy, rx, ry, fill })
const stop = (offset, color, a = 1) => node('stop', { offset, 'stop-color': color, 'stop-opacity': a })
export function definitions() {
  const { left, right, top, bottom } = doorway
  return node(
    'defs',
    {},
    group('suite', wall(), floor(), trim()),
    group('seating', chairs()),
    node('clipPath', { id: 'round' }, circle([220, 220], 220, 'white')),
    node('clipPath', { id: 'jamb' }, rect(left, top, right - left, bottom - top, 'white')),
    node(
      'linearGradient',
      { id: 'curl', x1: 0, y1: 1, x2: 0, y2: 0 },
      stop(0, '#f8e2bf', 0.78),
      stop(0.19, '#fff2d7', 0.63),
      stop(0.52, '#ffe5c6', 0.4),
      stop(0.86, '#fff6df', 0.19),
      stop(1, '#fff6df', 0),
    ),
    node(
      'radialGradient',
      { id: 'warmth' },
      stop(0, '#fff3a7', 0.98),
      stop(0.32, '#ffbc48', 0.61),
      stop(0.74, '#fd6b35', 0.22),
      stop(1, '#f96929', 0),
    ),
    node(
      'linearGradient',
      { id: 'bulb', x2: 0, y2: 1 },
      stop(0, '#fffac8'),
      stop(0.65, '#ffe794'),
      stop(1, '#ffb846'),
    ),
    node('linearGradient', { id: 'pool', x2: 0, y2: 1 }, stop(0, '#ffed9d', 0.93), stop(1, '#ff9836', 0.05)),
    // A small wallpaper repeat, kept behind the plaster mouldings.
    node(
      'pattern',
      { id: 'silk', x: 0, y: 0, width: 33, height: 50, patternUnits: 'userSpaceOnUse' },
      path('M16.5 1 Q21 18 32 25 Q21 32 16.5 49 Q12 32 1 25 Q12 18 16.5 1Z', 'none', {
        stroke: '#ff9a61',
        'stroke-width': 1.25,
      }),
      path('M16.5 16 L20 25 L16.5 34 L13 25Z', '#ff9a61'),
    ),
  )
}

function lamp() {
  return move(
    [344, 69],
    scale(
      0.915,
      0.915,
      circle([0, 0], 149, 'url(#warmth)'),
      circle([0, -1], 69, 'url(#warmth)'),
      path('M-12 8 H12 V26 Q0 42 -12 26Z', '#703034'),
      rect(-4, 14, 8, 18, bronze, 4),
      circle([0, 31], 4, gold),
      path('M-28 -18 Q0 -23 28 -18 L20 13 Q17 19 11 19 H-11 Q-18 19 -20 13Z', 'url(#bulb)'),
      path('M-29 -18 Q0 -23 29 -18 Q0 -14 -29 -18Z', cream),
      path('M-12 -19 L-7 17 H-11 L-17 -19Z M12 -19 L7 17 H11 L17 -19Z', '#ffca63'),
      rect(-22, 11, 44, 6, bronze, 3),
      rect(-22, 11, 44, 2.5, gold, 1.25),
      rect(-16, 17, 32, 5, '#713135', 2.5),
      rect(-13, 17, 26, 2.5, gold, 1.25),
    ),
  )
}
const colors = ['#963b40', '#b54f3f', '#893045']
function wall() {
  return group(
    null,
    fade(0.19, rect(-145, -99, 740, 345, 'url(#silk)')),
    rect(-145, 229, 740, 96, wood),
    rect(-145, 231, 740, 5, '#432038'),
    ...[-54, 242, 342].map((x) =>
      group(
        null,
        rect(x, 246, 89, 62, '#a55346'),
        rect(x + 2, 248, 85, 58, '#451e35'),
        rect(x + 5, 251, 80, 52, '#74303c'),
      ),
    ),
    rect(-145, 219, 740, 11, '#492336'),
    rect(-145, 217, 740, 5, '#ce794a'),
    rect(-145, 222, 740, 3, '#a44638'),
    rect(-145, 312, 740, 12, '#452034'),
    rect(-145, 311, 740, 4, '#bd5b43'),
    lamp(),
    rect(54, 87, 189, 237, '#512036'),
    oval(139, 63, 120, 75, 'url(#warmth)'),
  )
}
function floor() {
  const seam = '#8d433a'
  return group(
    null,
    rect(-140, 324, 740, 300, '#ad5644'),
    rect(-140, 324, 740, 7, '#76363a'),
    Array.from({ length: 10 }, (_, i) => {
      const x = -38 + i * 52,
        p = eye[0] + (x - eye[0]) * 1.95
      return path('M' + x + ' 331 L' + p + ' 466 h4 L' + (x + 2) + ' 331Z', seam)
    }),
    rect(-140, 346, 740, 2, seam),
    rect(-140, 376, 740, 2.5, seam),
    rect(-140, 412, 740, 3, seam),
    oval(187, 416, 173, 61, ink),
    oval(187, 412, 174, 61, '#5e2033'),
    oval(187, 412, 162, 56, '#d68747'),
    oval(187, 412, 156, 53, '#892f38'),
    oval(187, 412, 132, 46, '#5e2033'),
  )
}

function seat(x, y, size, side, colors) {
  const [dark, velvet, light, shine] = colors
  return move(
    [x, y],
    scale(
      size * side,
      size,
      oval(0, 111, 77, 11, '#512239'),
      path('M-54 87 L-51 111 H-44 L-40 90 M31 91 L34 117 H42 L45 88 M54 80 L55 105 H61 L64 74Z', ink),
      path('M-57 72 L-56 22 Q-58 0 -39 -2 L11 -7 Q33 -10 35 10 L39 45 L62 60 V84 L53 92 L-40 100Z', dark),
      path('M-55 54 V17 Q-54 4 -40 3 L9 -2 Q26 -5 28 11 L31 56Z', velvet),
      path('M-55 44 V16 Q-53 3 -41 2 L9 -3 Q19 -3 24 2 L-36 8 Q-46 9 -47 18 V45Z', light),
      path('M19 61 V41 Q20 29 31 34 L56 41 Q66 43 65 56 V90 L44 94 L35 76Z', velvet),
      path('M21 38 Q24 30 33 34 L57 42 Q65 46 65 54 L54 55Z', light),
      path('M-53 70 L47 62 L56 81 L52 102 L-36 105 L-58 90Z', dark),
      path('M-52 66 L-40 57 L21 54 L51 63 L49 84 L-32 89Z', light),
      path('M-39 88 L-33 68 L47 64 L51 82 L-28 89Z', velvet),
      path(
        'M-66 81 L-67 48 Q-66 34 -55 37 L-29 47 Q-20 50 -20 65 V101 Q-21 110 -35 104 L-58 94 Q-66 91 -66 81Z',
        velvet,
      ),
      path(
        'M-65 46 Q-65 34 -52 38 L-28 48 Q-19 51 -20 65 V97 Q-21 105 -28 105 L-29 67 Q-28 59 -36 56Z',
        light,
      ),
      stroke('M-57 41 L-35 50', shine, 2.5),
      path('M-21 95 L44 89 V98 L-21 105Z', velvet),
    ),
  )
}

const coral = ['#803043', '#cb4841', '#f6744e', '#ffad6b']
const teal = ['#184051', '#247679', '#48ac99', '#99d8b5']
const blue = ['#253058', '#405387', '#6785ba', '#9eacdb']
function chairs() {
  return group(null, seat(11, 231, 0.76, 1, blue), seat(441, 248, 1, -1, teal), seat(63, 299, 1.04, 1, coral))
}
function spill(t, level) {
  const a = doorPose(t, level).angle / 85
  return fade(
    0.82 * a,
    path('M65 324 H' + (65 + 110 * a) + ' L' + (47 + 202 * a) + ' 456 H12Z', 'url(#pool)'),
  )
}

// Each room has the same vanishing point. Only the static scenery is
// reused. The two moving doors have their own hinges and timing.
const use = (id) => node('use', { 'xlink:href': '#' + id })
export function room(t, level = 0, live = false) {
  const angle = doorPose(t, level).angle
  const more = level < 2 && (live || angle > 0)
  const nested = more
    ? node(
        'g',
        { 'clip-path': 'url(#jamb)' },
        fade(
          Math.min(1, angle / 2),
          rect(62, 94, 160, 232, '#602533'),
          move(
            eye.map((x) => x * (1 - reduction)),
            scale(reduction, reduction, room(t, level + 1, live)),
          ),
          path('M65 96 H215 V106 H70 V324 H65Z', '#542335', { opacity: 0.44 }),
        ),
      )
    : group(null)
  return group(
    'room-' + level,
    rect(-145, -135, 740, 470, colors[level]),
    use('suite'),
    nested,
    leaf(t, level),
    spill(t, level),
    use('seating'),
  )
}
