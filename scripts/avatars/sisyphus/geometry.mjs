// All distances are in millimetres in an orthographic view of the GLB.
import { readFileSync } from 'node:fs'
const { pivots, contours } = JSON.parse(readFileSync(new URL('outlines.json', import.meta.url)))
export const bind = pivots
export const { sin, cos, sqrt, hypot, PI, atan2, max, min, abs } = Math
export const rad = PI / 180
export const grade = 0.376
export const unit = hypot(1, grade)
export const clamp = (x) => min(1, max(0, x))
export const ease = (x) => {
  const u = clamp(x)
  return u * u * (3 - 2 * u)
}
export const lerp = (a, b, t) => a + (b - a) * t
export const add = (a, b) => [a[0] + b[0], a[1] + b[1]]
export const diff = (a, b) => [a[0] - b[0], a[1] - b[1]]
export const distance = (a, b) => hypot(...diff(b, a))
export const angle = (a, b) => atan2(b[1] - a[1], b[0] - a[0]) / rad
export function rot([x, y], a) {
  const u = a * rad,
    c = cos(u),
    s = sin(u)
  return [x * c - y * s, x * s + y * c]
}
export const at = (p, x, y, a = 0) => add(p, rot([x, y], a))
export const ground = (x) => -grade * x
export const incline = -Math.atan(grade) / rad
export const arc = (u) => sin(PI * clamp(u)) ** 2
export const round = (v) => +v.toFixed(2)
export const pair = (point) => point.map(round).join(' ')

// Fit a closed cubic through the silhouette. The stone uses the same
// Beziers for the drawing, the support radius and the hand contacts.
function outline(key) {
  const p = contours[key][0],
    n = p.length,
    pts = []
  let d = 'M' + pair(p[0])
  for (let i = 0; i < n; i++) {
    const A = p[i],
      B = p[(i + 1) % n],
      last = p[(i + n - 1) % n],
      next = p[(i + 2) % n]
    const h = distance(A, B) / 3
    const C = add(
      A,
      diff(B, last).map((x) => (x * h) / distance(B, last)),
    )
    const D = add(
      B,
      diff(A, next).map((x) => (x * h) / distance(A, next)),
    )
    d += 'C' + [C, D, B].map(pair).join(' ')
    for (let k = 0; k < 12; k++) {
      const u = k / 12,
        v = 1 - u
      pts.push(A.map((x, j) => v ** 3 * x + 3 * v * v * u * C[j] + 3 * v * u * u * D[j] + u ** 3 * B[j]))
    }
  }
  return { d: d + 'Z', pts }
}
export const shape = Object.fromEntries(Object.keys(contours).map((k) => [k, outline(k)]))

const down = [grade / unit, 1 / unit]
function support(a) {
  const [nx, ny] = rot(down, -a)
  let h = 0
  for (const [x, y] of shape.Stone.pts) h = max(h, x * nx + y * ny)
  return h
}
const h0 = support(0)
// Integrate the contact radius instead of spinning at a constant speed.
const step = 0.25,
  arcLengths = [0]
for (let j = 1; j <= 1440; j++)
  arcLengths.push(arcLengths[j - 1] + (support((j - 0.5) * step) * step * rad) / unit)
function rollingAngle(x) {
  if (x < 0) return rollingAngle(x + arcLengths.at(-1)) - 360
  if (x >= arcLengths.at(-1)) return rollingAngle(x - arcLengths.at(-1)) + 360
  let a = 0,
    b = arcLengths.length - 1
  while (b - a > 1) {
    const k = (a + b) >> 1
    if (arcLengths[k] < x) a = k
    else b = k
  }
  return step * (a + (x - arcLengths[a]) / (arcLengths[b] - arcLengths[a]))
}
export function stoneAt(x) {
  const spin = rollingAngle(x),
    h = support(spin)
  const cx = x - (h - h0) * down[0],
    cy = ground(cx) - h * unit + 0.4
  const surface = shape.Stone.pts.map((p) => rot(p, spin))
  const left = (y) => {
    let edge = 0
    for (let i = 0; i < surface.length; i++) {
      const a = surface[i],
        b = surface[(i + 1) % surface.length]
      if (a[1] > y !== b[1] > y) edge = min(edge, lerp(a[0], b[0], (y - a[1]) / (b[1] - a[1])))
    }
    return edge
  }
  return { center: [cx, cy], spin, left, h }
}

// The requested end points are planted. A two-link solve finds the
// elbow/knee, preserving the upper and lower lengths of the gallery rig.
export function chain(key, a, b, bend) {
  const root = bind[key + 'Upper'],
    mid = bind[key + 'Lower'],
    end = bind[key + 'End']
  const u = distance(root, mid),
    v = distance(mid, end),
    d = max(0.01, distance(a, b))
  const x = min(u, max(-u, (u * u - v * v + d * d) / (2 * d)))
  const y = sqrt(max(0, u * u - x * x)) * bend
  return { a, m: at(a, x, y, angle(a, b)), b, u, v, stretch: d / (u + v) }
}
