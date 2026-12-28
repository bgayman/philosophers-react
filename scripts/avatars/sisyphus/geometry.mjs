// All distances are in millimetres in an orthographic view of the GLB.
import { readFileSync } from 'node:fs'
const { pivots, contours } = JSON.parse(readFileSync(new URL('outlines.json', import.meta.url)))
export const bind = pivots
export const { sin, cos, sqrt, hypot, PI, atan2, max, min, abs } = Math
export const rad = PI / 180
// Average slope for the camera. Foot and stone contacts use the local profile.
export const grade = 0.376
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
// Horizontal position, height in screen coordinates, and local uphill grade.
// The path opens into a saddle, steepens, then rounds over at the summit.
const ridge = [
  [-254, 96, 0.46],
  [-199, 72, 0.245],
  [-138, 57, 0.345],
  [-55, 19, 0.365],
  [16, 6, 0.145],
  [69, -9, 0.445],
  [151, -53, 0.455],
  [215, -71, 0.225],
  [278, -97, 0.595],
  [329, -124, 0.4],
  [369, -135, 0.112],
  [393, -134, -0.25],
  [437, -99, -0.82],
]
export function ground(x) {
  let j = 1
  while (j < ridge.length - 1 && x > ridge[j][0]) j++
  const [a, lo, u] = ridge[j - 1],
    [b, hi, v] = ridge[j]
  const r = (x - a) / (b - a)
  if (r < 0) return lo - (x - a) * u
  if (r > 1) return hi - (x - b) * v
  return lerp(lo, hi, r * r * (3 - 2 * r)) - (b - a) * r * (r - 1) * ((r - 1) * u + r * v)
}
export function slope(x, span = 2) {
  return Math.atan2(ground(x + span) - ground(x - span), 2 * span) / rad
}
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

// At a given horizontal position, lower the rotated outline until its
// first point touches the walking surface. The lowest clearance wins.
function resting(x, deg) {
  const c = cos(deg * rad),
    s = sin(deg * rad)
  let y = Infinity,
    radius = 0
  for (const p of shape.Stone.pts) {
    const v = p[0] * s + p[1] * c
    if (v < 40) continue
    const h = ground(x + p[0] * c - p[1] * s) - v
    if (h < y) {
      y = h
      radius = v
    }
  }
  return { y, radius }
}
// A planted point on the rim has zero tangential velocity. If its vertical
// offset from the centre is r, the rolling centre advances dx = r dθ.
// Tabulate the midpoint integral in both directions from the opening pose.
const step = 0.25
function rollTable(sign, travel) {
  const table = [0]
  const dx = sign * step
  for (let i = 0; i < travel / step; i++) {
    const x = i * dx,
      a = table[i]
    const mid = a + (0.5 * dx) / (rad * resting(x, a).radius)
    table.push(a + dx / (rad * resting(x + dx * 0.5, mid).radius))
  }
  return table
}
const uphill = rollTable(1, 360),
  downhill = rollTable(-1, 20)
function rollingAngle(x) {
  const table = x < 0 ? downhill : uphill
  const phase = abs(x) / step
  const i = Math.floor(phase)
  if (i + 1 >= table.length) throw new Error('Position outside the ridge: ' + x)
  return lerp(table[i], table[i + 1], phase - i)
}
export function stoneAt(x) {
  const spin = rollingAngle(x)
  const bottom = resting(x, spin)
  const cy = bottom.y + 0.32
  const surface = shape.Stone.pts.map((p) => rot(p, spin))
  // Average the points nearest contact for a soft, stable shadow, even
  // when two adjacent facets trade places as the lowest point.
  let weighted = 0,
    total = 0
  for (const [u, v] of surface) {
    if (v < 40) continue
    const w = max(0, 1 - (ground(x + u) - v - bottom.y) / 5) ** 2
    weighted += w * (x + u)
    total += w
  }
  const patch = weighted / total
  const left = (y) => {
    let edge = 0
    for (let i = 0; i < surface.length; i++) {
      const a = surface[i],
        b = surface[(i + 1) % surface.length]
      if (a[1] > y !== b[1] > y) edge = min(edge, lerp(a[0], b[0], (y - a[1]) / (b[1] - a[1])))
    }
    return edge
  }
  return { center: [x, cy], spin, left, patch }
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
