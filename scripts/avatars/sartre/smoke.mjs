import { group, path } from '../svg.mjs'
import { rig } from './portrait.mjs'
import { lerp, wave } from './motion.mjs'

// Trace a ribbon back to where the bowl was when each curl was released.
// When the pipe is lowered, the smoke above it keeps drifting upwards.
export function plume(t, u) {
  const age = u * 1.48
  const [x, y] = rig(t - age).bowl
  const swirl = wave(t - age, 5, 0.11 - 0.47 * u) + 0.19 * wave(t - age, 2, 0.16 - 0.67 * u)
  const width = 1.4 + u * (7.9 + 4.1 * wave(t - age, 4, 0.3 - u))
  // The smoke rises from the bowl before curling left, clear of the bright door trim.
  const drift = (1 - (1 - u) ** 4) ** 2
  return { x: lerp(x, 178 + 17 * swirl, drift), y: y - u * 102, r: width }
}
export function smoke(t) {
  const q = [0, 0.14, 0.325, 0.675, 0.84, 1].map((u) => plume(t, u))
  const print = (x, y) => x.toFixed(1) + ' ' + y.toFixed(1)
  const side = (i, dir) => print(q[i].x + dir * q[i].r, q[i].y)
  // Bisect the two inner controls for a continuous tangent at the join.
  const join = (dir) => print((q[2].x + q[3].x + dir * (q[2].r + q[3].r)) / 2, (q[2].y + q[3].y) / 2)
  return group(
    'smoke',
    path(
      'M' +
        side(0, -1) +
        ' C' +
        side(1, -1) +
        ' ' +
        side(2, -1) +
        ' ' +
        join(-1) +
        ' S' +
        side(4, -1) +
        ' ' +
        side(5, -1) +
        ' L' +
        side(5, 1) +
        ' C' +
        side(4, 1) +
        ' ' +
        side(3, 1) +
        ' ' +
        join(1) +
        ' S' +
        side(1, 1) +
        ' ' +
        side(0, 1) +
        'Z',
      'url(#curl)',
    ),
  )
}
