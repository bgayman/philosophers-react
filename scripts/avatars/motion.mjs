// Diogenes, in search of an honest man. Time in seconds, angles in degrees.
// Coordinates use the same unit as the head in diogenes-lantern.svg.
export const duration = 12
const { sin, cos, max, min, hypot, sqrt, PI } = Math
export const rad = PI / 180
const tau = 2 * PI
const clamp = (x) => max(0, min(1, x))
const smooth = (x) => x * x * (3 - 2 * x)
const ease = (x) => smooth(clamp(x))
const lerp = (x, y, t) => x + (y - x) * t

// Flattened time/value pairs. Change just one gesture without moving other beats.
function interpolate(t, keys) {
  if (t < keys[0]) return keys[1]
  for (let i = 2; i < keys.length; i += 2) {
    if (t <= keys[i]) {
      return lerp(keys[i - 1], keys[i + 1], ease((t - keys[i - 2]) / (keys[i] - keys[i - 2])))
    }
  }
  return keys.at(-1)
}
function offset(p, x, y, angle = 0) {
  const a = angle * rad
  return [p[0] + x * cos(a) - y * sin(a), p[1] + x * sin(a) + y * cos(a)]
}
function blend(p, q, a) {
  return [lerp(p[0], q[0], a), lerp(p[1], q[1], a)]
}

// Bend in screen space. The bend factor projects out-of-plane motion into 2D.
function joint(a, b, length, bend) {
  const x = b[0] - a[0],
    y = b[1] - a[1]
  const d = hypot(x, y)
  const h = (sqrt(max(0, length * length - (d * d) / 4)) * bend) / max(1, d)
  return offset(blend(a, b, 0.5), -h * y, h * x)
}

const stride = 0.72
const travel = 400
const origin = 301
// Accelerate into a six-step walk and coast to rest before the search.
function distance(s) {
  const h = 0.65
  const u = s < h ? (s * s) / (2 * h) : s > 6 - h ? 6 - h - (6 - s) ** 2 / (2 * h) : s - h / 2
  return (travel * u) / (6 - h)
}

// Planted feet keep a fixed world position while the camera follows.
function step(s, side) {
  let anchor = side * 34
  let lift = 0,
    tip = 0
  let direction = side
  for (let k = side > 0 ? 0 : 1; k < 6; k += 2) {
    const u = clamp((s - k - 0.045) / 0.91)
    const plant = k >= 4 ? side * 34 - travel : side * 7 - distance(k + 1.5)
    anchor = lerp(anchor, plant, smooth(u))
    direction = lerp(direction, k >= 4 ? side : -1, smooth(u))
    lift += 25 * sin(PI * u) ** 2
    tip += -17 * sin(tau * u) * sin(PI * u)
  }
  const ground = 469 + side * 3
  const ankle = [origin + anchor + distance(s), ground - 14 - lift]
  return { side, ankle, direction, lift, tip }
}

function blink(t) {
  let closed = 0
  for (const at of [0.36, 1.79, 3.69, 5.21, 6.31, 7.65, 8.92, 10.97]) {
    const delta = t - at
    closed += ease(1 - Math.abs(delta) / (delta < 0 ? 0.075 : 0.109))
  }
  return closed
}

export function pose(time) {
  const t = ((time % duration) + duration) % duration
  const key = (...keys) => interpolate(t, keys)
  const wave = (n, phase = 0) => sin((tau * n * t) / duration + phase)
  const s = 6 * clamp(((t >= 6 ? t - duration : t) / stride + 3) / 6)
  const walk = ease(s / 0.78) * ease((6 - s) / 0.87)
  const swing = sin(PI * s) * walk
  const sway = cos(PI * s) * walk
  const bob = cos(tau * s) * walk
  const breath = wave(4, 0.4)

  // Look ahead on the walk, stoop to peer, sweep the square, catch the
  // viewer's eye, look twice, shake the head, continue the walk.
  const lean =
    key(
      0, -4,  1.34, -4,  1.9, -1,  2.62, -10,  3.26, -11,  3.65, -8,
      4.48, 9,  4.98, 10,  5.38, 4,  5.78, 6,  6.16, -1,  6.47, -2,
      6.99, -5,  7.44, -5.5,  7.85, -2,  8.72, 0,  9.3, 3,  10.4, -4,
      12, -4
    ) +
    swing * 1.3
  const crouch = key(
    0, 0,  1.6, 0,  1.95, 3,  2.25, -3,  3.22, 10,  3.8, 3,
    4.4, -3,  4.94, 1,  5.39, -5,  5.78, -2,  6.17, -4,  6.4, 0,
    6.94, 10,  7.42, 11,  7.98, -2,  8.63, 0,  9.08, 4,  9.51, 0,
    9.87, 6,  10.39, 0,  12, 0
  )
  const shift = key(
    0, 0,  1.7, 0,  2.42, -5,  3.25, -6,  4.48, 6,  5, 7,
    6.3, 0,  7.34, -3,  8.14, 0,  9.39, 3,  9.92, -7,  10.57, 0,
    12, 0
  )
  const hip = [origin + shift - 3 * sway, 315 + 3.9 * bob + crouch + 1.1 * breath]

  const shade = key(0, 0, 1.37, 0, 2.15, 1, 5, 1, 5.83, 0, 12, 0)
  const inspect = key(0, 0, 5.78, 0, 6.12, 0.18, 6.34, 0.13, 6.88, 1, 7.5, 1, 8.14, 0, 12, 0)
  const doubt = key(
    0, 0,  5, 0,  5.36, 1,  5.75, 0.15,  6.15, 1,  6.38, 0.1,
    6.91, 0.9,  7.44, 1,  7.85, 0.16,  8.02, 0,  12, 0
  )
  const shake = key(0, 0, 7.88, 0, 8.08, -1, 8.32, 0.94, 8.56, -0.76, 8.79, 0.44, 9.06, 0, 12, 0)
  const yaw =
    key(
      0, -0.61,  0.98, -0.66,  1.31, -0.94,  1.75, -0.66,  2.58, -0.94,  3.2, -1,
      3.56, -0.92,  4.23, 0.89,  4.83, 1,  5.02, 0.92,  5.36, 0.12,  5.69, 0.63,
      5.83, 0.59,  6.11, 0,  7.85, 0,  8.91, 0,  9.54, -0.78,  10.48, -0.63,
      12, -0.61
    ) +
    0.56 * shake
  const gaze = key(
    0, -0.62,  0.85, -0.62,  1, -1,  2.44, -1,  2.58, -0.99,  3.32, -1,
    3.55, 0.95,  4.77, 1,  5, 0,  5.42, 0,  5.56, 0.87,  5.74, 0.84,
    5.9, 0,  8.9, 0,  9.1, -1,  10.21, -0.62,  12, -0.62
  )
  const pitch = key(
    0, 0,  0.81, -2,  1.45, 3,  2.29, -2.6,  3.19, 4,  3.64, 1,
    4.16, -3,  4.98, 1,  5.34, -3,  5.7, -1,  6.2, 0,  6.39, 2,
    6.83, 0,  7.58, 0,  7.8, 3,  8, -1,  8.92, 4,  9.48, -2,
    10.38, 0,  12, 0
  )
  const tilt =
    key(
      0, 0,  0.8, 1,  1.44, -7,  1.93, 0,  2.45, 3.5,  3.34, -4,
      3.72, -2,  4.33, -4,  4.99, 4,  5.37, -10,  5.74, 5,  6.16, -3,
      6.37, 1,  6.92, 12,  7.51, 13,  7.98, -3,  8.76, -2,  9.32, -6,
      9.93, 2,  10.75, 0,  12, 0
    ) +
    2 * shake +
    1.3 * sway
  const face = {
    center: offset(hip, yaw * 5 + shake * 3, -192 + pitch * 0.74 + bob * 1.15 + breath + 7 * inspect, lean),
    angle: lean + tilt,
    zoom: 1.02 + 0.095 * inspect,
    yaw,
    pitch,
    doubt,
    shake,
    notice: key(0, 0, 5.84, 0, 6.06, 1, 6.23, 0.97, 6.4, 0, 12, 0),
    squint: key(
      0, 0,  2, 0,  2.6, 0.58,  3.41, 0.72,  3.74, 0.1,  4.34, 0.5,
      4.98, 0.38,  5.26, 0,  6.5, 0,  6.92, 0.8,  7.47, 0.94,  7.92, 0,
      8.52, 0.2,  9.05, 0,  12, 0
    ),
    blink: blink(t),
    beard: -3.3 * sway - 2.5 * shake + breath * 0.8 - tilt * 0.21,
  }

  // Separate controls for the wrist and the weight suspended from the ring.
  const lampShoulder = offset(hip, -42, -107, lean)
  const raise = key(
    0, 0,  1.28, 0,  1.65, -0.08,  2.29, 0.97,  2.63, 0.93,  3.29, 0.74,
    3.62, 0.73,  4.52, 0.33,  4.96, 0.28,  5.35, 0.6,  5.74, 0.38,  6.15, 0.76,
    6.36, 0.72,  6.91, 1,  7.54, 1,  8.08, 0.64,  8.89, 0.42,  9.66, -0.12,
    10.47, 0,  12, 0
  )
  const reach = key(
    0, 0,  1.37, 0,  2.45, 1,  3.25, 1,  4.51, 0.18,  5.75, 0.18,
    6.42, 0.32,  7.28, 0.12,  8.84, 0.3,  9.57, 0,  12, 0
  )
  const scale = 0.91 + inspect * 0.28
  const ring = offset(
    lampShoulder,
    -88 - 34 * reach + 27 * sway + 14 * inspect,
    16 - 108 * raise + 18 * walk + 11 * swing - 4 * bob + 1.6 * breath
  )
  const lampWrist = offset(ring, 20 * scale, -14 * scale)
  const lamp = {
    shoulder: lampShoulder,
    elbow: joint(lampShoulder, lampWrist, 79, -0.97),
    wrist: lampWrist,
    ring,
    scale,
    swing:
      -12 * swing +
      5 * sway +
      1.1 * wave(7) +
      key(
        0, 0,  1.32, 0,  1.91, -14,  2.42, 6,  2.98, -3,  3.44, 1.6,
        4.09, 12,  4.63, -5,  5.12, 2,  5.51, -6,  5.85, 5,  6.3, -4,
        6.69, 6,  7.14, -2,  7.52, 1,  8.18, -6,  8.82, 4,  9.68, -8,
        10.47, 0,  12, 0
      ),
    flame: wave(31) * 0.06 + wave(49) * 0.056,
    flick: wave(23) * 3.5 + wave(37) * 2,
    rays: 0.7 + 0.24 * wave(7) + 0.05 * wave(19),
  }

  // Aim both pupils at the moving flame in head space. Their shorter
  // rightward sweep leads the head before the double take.
  const pivot = offset(ring, 0, -14 * scale)
  const [fx, fy] = offset(pivot, 0, 72 * scale, lamp.swing)
  const dx = fx - face.center[0],
    dy = fy - face.center[1]
  const angle = Math.atan2(dy, dx) - face.angle * rad
  const focus = max(0, -gaze)
  face.lookX = 8.3 * cos(angle) * focus + 7.2 * max(0, gaze)
  face.lookY = 7.6 * sin(angle) * focus + 0.9 * max(0, gaze)

  const shoulder = offset(hip, 42, -106, lean)
  const resting = key(0, 0, 4.87, 0, 5.81, 1, 8.68, 1, 9.47, 0, 12, 0)
  const low = blend(
    offset(shoulder, 30 - 28 * sway, 132 - 6 * walk + 4 * swing),
    offset(hip, 54, -21, lean),
    resting
  )
  const high = offset(face.center, (46 + yaw * 10) * face.zoom, -35 * face.zoom, face.angle)
  const arc = sin(PI * shade)
  // The palm passes in front of the chest as the elbow moves out to the
  // side. A midpoint for the elbow prevents the IK solution flipping here.
  const wrist = offset(blend(low, high, shade), arc * (8 + 7 * resting), -arc * 6)
  const elbowLow = joint(shoulder, low, 78, -1)
  const elbowHigh = joint(shoulder, high, 78, 1)
  const elbowMid = offset(shoulder, 74, 25)
  const elbow = blend(blend(elbowLow, elbowMid, ease(shade * 2.2)), elbowHigh, ease((shade - 0.4) / 0.6))
  const visor = {
    shoulder,
    wrist,
    elbow,
    angle: lerp(-95 + sway * 10 + resting * 53, face.angle + yaw * 1.7, shade) + (61 - 29 * resting) * arc,
    shade,
  }
  const legs = [-1, 1].map((side) => {
    const leg = step(s, side)
    const thigh = offset(hip, side * 23, 3)
    const knee = joint(thigh, leg.ankle, 78, lerp(-side * 0.17, 0.82, walk))
    return { ...leg, thigh, knee }
  })
  return { face, hip, legs, lamp, visor, lean, sway, swing, walk, breath }
}
