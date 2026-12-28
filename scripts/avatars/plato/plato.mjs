import { node, group, move, turn, scale, path, circle, rect, fade } from '../svg.mjs'
import { story, wave } from './motion.mjs'

const skin = '#fac0ad',
  shade = '#f8a78d',
  nose = '#f58e6e',
  eye = '#5d1e0f'
const hair = '#f6f3ef',
  cool = '#dcdce6',
  linen = '#f9e9d5',
  robe = '#b51919'
const oval = (cx, cy, rx, ry, fill) => node('ellipse', { cx, cy, rx, ry, fill })
function expression(p, yaw, lift) {
  const x = -27 * yaw
  const wink = 1 - 0.97 * p.blink
  // Keep the two dot eyes together as the far side of the face recedes.
  const eyes = [-1, 1].map((s) => {
    const u = x + s * (38 - 6 * yaw)
    const arch = p.brow * (s > 0 ? -8 : 3)
    return group(
      s > 0 ? 'near-eye' : 'far-eye',
      move([u, lift], move([-5 * yaw, 7 * p.down - 5.5 * yaw], scale(1, wink, circle([0, 0], 9.8, eye)))),
      move(
        [u, arch + 0.85 * lift - 34.5 + 2 * p.blink],
        turn(
          s > 0 ? -3 - 4 * p.brow : 3 - 6 * p.brow,
          scale(s < 0 ? 1 - 0.15 * yaw : 1, 1, rect(-23, -10, 46, 20, hair, 10)),
        ),
      ),
    )
  })
  return group(
    'expression',
    eyes,
    move(
      [x - 9.5 * yaw, lift],
      path('M-15 64 Q-15 60 -10 60 H10 Q15 60 15 64 Q14 74 6 74 H-6 Q-14 74 -15 64Z', nose),
      move(
        [0, -19.6],
        scale(
          1.8,
          1.54,
          move(
            [-12.81, 0],
            oval(3.5, 29, 3.5, 5, nose),
            oval(22.1, 29, 3.5, 5, nose),
            path(
              'M12.81 38 C19 38 22.48 29.49 20.73 19 C19.16 8.5 15.68 0 12.81 0 S6.46 8.5 4.89 19 C3.14 29.49 6.62 38 12.81 38Z',
              nose,
            ),
          ),
        ),
      ),
    ),
  )
}

function beard(yaw, lift) {
  const dx = -29 * yaw
  return group(
    'beard',
    path(
      'M-94 34 Q-87 36 -83 43 Q-73 55 ' +
        (dx - 31) +
        ' ' +
        (lift + 44) +
        ' Q' +
        (dx - 31) +
        ' ' +
        (lift + 28) +
        ' ' +
        dx +
        ' ' +
        (lift + 34) +
        ' Q' +
        (dx + 31) +
        ' ' +
        (lift + 28) +
        ' ' +
        (dx + 31) +
        ' ' +
        (lift + 44) +
        ' Q57 55 81 45 Q85 38 92 38 Q93 87 75 107 Q70 114 62 112 Q60 138 ' +
        (48 + dx * 0.5) +
        ' 151 Q' +
        (33 + dx * 0.56) +
        ' 160 ' +
        (24 + dx * 0.68) +
        ' 147 Q' +
        (17 + dx * 0.68) +
        ' 178 ' +
        dx * 0.68 +
        ' 178 Q' +
        (-17 + dx * 0.68) +
        ' 178 ' +
        (-24 + dx * 0.68) +
        ' 147 Q' +
        (-31 + dx * 0.67) +
        ' 162 ' +
        (-47 + dx * 0.49) +
        ' 151 Q-64 135 -65 111 Q-74 115 -82 103 Q-97 79 -94 34Z',
      hair,
    ),
    path(
      'M76 49 Q85 38 92 38 Q93 87 75 107 Q70 114 62 112 Q60 138 ' +
        (48 + dx * 0.5) +
        ' 151 Q' +
        (33 + dx * 0.56) +
        ' 160 ' +
        (24 + dx * 0.68) +
        ' 147 Q44 148 50 102 Q68 102 76 49Z',
      cool,
    ),
  )
}
function head(p) {
  const yaw = 1 - p.viewer
  const lift = 26 * p.down - 18 * yaw + 2.9 * p.nod
  const angle = yaw * (10.8 - 18.9 * p.down) - 2.9 * p.nod - 1.2 * p.viewer
  const tilt = 2 * p.nod + 3 * p.down
  return group(
    'plato-head',
    move(
      [318 - 3 * yaw, 269 + tilt],
      turn(
        angle,
        scale(
          0.659,
          0.659,
          fade(1 - yaw, oval(-94, 2, 8, 24, shade)),
          path(
            'M-96 -73 C-96 -111 -69 -142 -29 -142 H28 C68 -142 96 -111 96 -73 V32 Q96 68 79 72 H-78 Q-96 66 -96 35Z',
            hair,
          ),
          path('M56 -136 Q96 -120 96 -73 V32 Q96 68 79 72 L70 67 L81 -49 Q88 -106 56 -136Z', cool),
          // The forehead and cheeks shift together under the scalloped hairline.
          move(
            [-9 * yaw, -7 * yaw + 7 * p.down],
            path(
              'M-84 -64 Q-76 -58 -69 -92 Q-59 -83 -48 -90 Q-38 -83 -28 -90 Q-18 -83 -8 -90 Q2 -83 12 -90 Q22 -83 32 -90 Q43 -83 56 -92 Q70 -57 83 -64 V62 H-84Z',
              skin,
            ),
          ),
          move([93 - 13 * yaw, 3 + 2 * yaw], scale(0.75 + 0.25 * yaw, 1, oval(0, 0, 11, 23, shade))),
          beard(yaw, lift),
          expression(p, yaw, lift),
        ),
      ),
    ),
  )
}

function tunic() {
  return group(
    'tunic',
    move(
      [7, 4],
      path('M203 467 L214 390 Q223 345 264 334 L335 330 Q379 340 394 401 L406 467Z', linen),
      path('M261 302 L333 302 L333 367 Q330 385 314 385 H273 Q261 385 261 373Z', shade),
      path('M329 330 Q340 321 349 331 Q399 353 415 435 L419 474 H189 Q294 407 329 330Z', robe),
      path('M329 330 Q340 321 349 331 L356 340 Q316 413 239 444 H213 Q294 407 329 330Z', '#d73628'),
    ),
  )
}
const upperLength = 85,
  forearmLength = 78
// Solve a bent arm between shoulder and wrist. Keep both bone lengths fixed.
// The sleeve and forearm rotate about the same elbow throughout the gesture.
export function joints(p) {
  const shoulder = [265, 370]
  const wrist = [216 - p.reach * 13, 349 - 27 * p.reach + 1.3 * wave(p.t, 4)]
  const [x, y] = wrist.map((n, i) => n - shoulder[i])
  const upper = upperLength,
    lower = forearmLength,
    r = Math.hypot(x, y)
  const offset = (r * r + upper * upper - lower * lower) / (2 * r)
  const h = Math.sqrt(upper * upper - offset * offset)
  const elbow = [shoulder[0] + (x * offset + y * h) / r, shoulder[1] + (y * offset - x * h) / r]
  return { shoulder, wrist, elbow }
}
function rightHand(p) {
  const k = p.point
  // As the hand comes up, the first finger uncurls. The thumb stays
  // folded over the remaining knuckles.
  const index = path(
    'M-4 -29 L' +
      (-5 + 7 * k) +
      ' ' +
      (-41 - 26 * k) +
      ' Q' +
      (-6 + 8 * k) +
      ' ' +
      (-52 - 24 * k) +
      ' ' +
      (4 + 3 * k) +
      ' ' +
      (-52 - 24 * k) +
      ' Q' +
      (11 + k) +
      ' ' +
      (-52 - 24 * k) +
      ' ' +
      (12 + k) +
      ' ' +
      (-44 - 26 * k) +
      ' L14 -24Z',
    skin,
  )
  return group(
    'hand',
    turn(
      -12 * p.reach + 9 * (1 - p.reach),
      path(
        'M-12 3 Q-13 -6 -18 -12 Q-24 -21 -21 -29 Q-16 -39 -7 -42 L11 -39 Q24 -34 21 -20 Q18 -10 14 -6 Q11 -2 11 3Z',
        skin,
      ),
      index,
      path(
        'M-16 -14 Q-21 -22 -20 -26 Q-23 -33 -17 -35 Q-16 -41 -10 -42 Q-7 -48 1 -45 L10 -29 L9 -20 Q-2 -8 -16 -14Z',
        shade,
      ),
      path('M-10 -39 Q-11 -48 -4 -48 C1 -49 3 -45 4 -41 L5 -33 Q5 -28 -1 -28 Q-6 -27 -7 -32Z', skin),
      path('M-18 -32 Q-19 -40 -13 -41 Q-9 -42 -8 -37 L-4 -28 Q-2 -23 -7 -21 Q-12 -19 -14 -24Z', skin),
      path('M-22 -24 Q-24 -29 -19 -32 Q-16 -34 -14 -28 L-10 -22 Q-7 -17 -12 -15 Q-17 -13 -20 -19Z', skin),
      path('M18 -18 Q11 -25 1 -25 C-7 -24 -9 -34 -3 -36 Q4 -39 17 -33 Q25 -28 18 -18Z', shade),
      path('M16 -11 Q14 -25 2 -27 C-7 -27 -7 -37 0 -38 Q10 -38 18 -34 Q27 -25 16 -11Z', skin),
    ),
  )
}
function arm(p) {
  const { shoulder, wrist, elbow } = joints(p)
  const angle = (a, b) => (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI
  return group(
    'arm',
    move(
      shoulder,
      turn(
        angle(shoulder, elbow),
        path('M-2 -18 L' + upperLength + ' -16 A16 16 0 0 1 ' + upperLength + ' 16 L-2 18Z', shade),
        path('M-7 -32 Q20 -34 52 -24 Q46 -1 53 24 Q34 34 9 32 C-15 28 -28 -20 -7 -32Z', linen),
        path('M17 -16 Q29 -25 51 -24 L50 -16 Q41 -19 17 -16Z', '#eddad7'),
      ),
    ),
    move(
      elbow,
      turn(
        angle(elbow, wrist),
        path(
          'M0 -16 C20 -20 48 -15 ' +
            forearmLength +
            ' -11 L' +
            forearmLength +
            ' 11 Q47 16 0 16 A16 16 0 0 1 0 -16Z',
          skin,
        ),
        circle([forearmLength, 0], 11.35, skin),
      ),
    ),
    move(wrist, rightHand(p)),
  )
}

export function philosopher(t) {
  const p = story(t)
  return group('plato', move([0, p.breath * 1.37], tunic(), arm(p), head(p)))
}
