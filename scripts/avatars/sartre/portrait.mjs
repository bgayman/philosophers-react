import { art } from './cutouts.mjs'
import { node, group, path, stroke, rect, circle, move, pivot, turn, scale, fade } from '../svg.mjs'
import { pose, wave, radians } from './motion.mjs'

const size = 0.805
const center = [319, 249],
  eyes = [240, 253],
  axis = [240, 312],
  bite = [226, 326],
  rim = [151.77, 320.16]
const pipeScale = 1.28
const rotate = (pt, origin, angle, k = 1) => {
  const [x, y] = pt.map((n, i) => (n - origin[i]) * k),
    a = angle * radians
  return [origin[0] + x * Math.cos(a) - y * Math.sin(a), origin[1] + x * Math.sin(a) + y * Math.cos(a)]
}
const add = (a, b) => [a[0] + b[0], a[1] + b[1]]

export function rig(t) {
  const p = pose(t)
  const place = add(center, [0, p.breath * 1.38])
  const shift = [-6 * p.yaw, p.nod]
  const lips = [-17 * p.yaw, 1.2 * p.brow]
  const world = (point) => point.map((x, i) => place[i] + size * (x - eyes[i]))
  const mouthToWorld = (point) => world(add(rotate(add(point, lips), axis, p.tilt), shift))
  const bowl = mouthToWorld(rotate(rim, bite, p.pipe, pipeScale))
  return { ...p, place, shift, lips, bowl }
}
function suit() {
  return group(
    'jacket',
    art.coat,
    art.shirt,
    art.neck,
    path('M185 390 L199 382 L238 484 L180 420 L196 417 L174 408Z', '#5b5461'),
    path('M303 392 L283 381 L251 484 L309 419 L293 415 L315 406Z', '#544e5f'),
    art.tie,
    art.collarL,
    art.collarR,
    path('M137 448 Q147 410 183 391 Q157 409 137 448Z', '#b97961'),
  )
}
function pipe(p) {
  return group(
    'pipe',
    move(
      bite,
      turn(
        p.pipe,
        scale(
          pipeScale,
          pipeScale,
          move(
            bite.map((x) => -x),
            art.stem,
            art.bowl,
            pivot(
              [154, 336],
              -8,
              path(
                'M138 326 Q138 319 147 319 H161 Q170 319 170 326 Q169 334 154 334 Q139 334 138 326Z',
                '#88472b',
              ),
              node('ellipse', { cx: 154, cy: 322, rx: 16, ry: 5.3, fill: '#b05c31' }),
              node('ellipse', { cx: 154, cy: 322, rx: 12.5, ry: 3.7, fill: '#31192a' }),
              fade(
                0.55 + 0.22 * wave(p.t, 4) + 0.13 * wave(p.t, 7),
                stroke('M146 323 Q153 320 159 322', '#ff773b', 2.6),
              ),
              stroke('M142 337 Q149 341 166 337', '#c9793c', 2.7),
              stroke('M142 330 L142 331', '#ffb451', 2),
            ),
          ),
        ),
      ),
    ),
  )
}

function spectacles(p) {
  const [x, y] = [-17 * p.yaw, -1.2 * p.yaw]
  const k = 1 - 0.055 * p.yaw
  const look = -4.95 * p.look
  return group(
    'spectacles',
    stroke(
      'M' +
        (240 + x - 54 * k) +
        ' ' +
        (247 + y) +
        ' L158 234 M' +
        (240 + x + 54 * k) +
        ' ' +
        (247 + y) +
        ' L' +
        (322 - 5 * p.yaw) +
        ' 234',
      '#344f78',
      4.5,
    ),
    move(
      [240 + x, 253 + y],
      scale(
        k,
        1,
        move(
          [-240, -253],
          move(
            [look, 253 + 0.85 * p.look],
            scale(1, 0.925 * (1 - 0.96 * p.blink), move([0, -253], art.eyesL, art.eyesR)),
          ),
          art.glasses,
          ...[203, 277].map((cx) => move([cx, 253], stroke('M6.2 -11 Q10 -9 11.7 -5.5', '#ffefda', 2.5))),
        ),
      ),
    ),
  )
}
function face(p) {
  const { yaw, tilt, brow } = p
  return group(
    'head',
    move(
      p.shift,
      pivot(
        axis,
        tilt,
        move([4 * yaw, 0], art.earL),
        art.hair,
        path(
          'M161 147 C157 119 193 102 224 102 Q254 103 274 120 Q247 109 222 112 Q184 111 161 147Z',
          '#6c4830',
        ),
        move(
          [-4 * yaw, 0],
          art.face,
          path(
            'M304 159 Q320 178 320 209 V276 Q320 348 259 355 Q306 339 307 275 V204 Q307 174 286 142 Q298 148 304 159Z',
            '#f8af95',
          ),
        ),
        move([-5 * yaw, 0], art.earR),
        move(
          [-14 * yaw, 1.7 * p.blink],
          move([0, -4 * brow], pivot([203, 220], 6 * brow, art.browsL)),
          move([0, -12 * brow], pivot([276, 220], -8 * brow, art.browsR)),
        ),
        move([-23 * yaw, 0], art.nose),
        spectacles(p),
        move(p.lips, art.lips, pipe(p)),
      ),
    ),
  )
}
export function portrait(t) {
  const p = rig(t)
  return group(
    'sartre',
    move(
      p.place,
      scale(
        size,
        size,
        move(
          eyes.map((x) => -x),
          move([-4, -2], suit()),
          face(p),
        ),
      ),
    ),
  )
}
