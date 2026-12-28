// A slow search in place. Time is in seconds, angles in degrees.
export const duration = 12
const { sin, cos, max, hypot, sqrt, PI } = Math
export const rad = PI / 180

// Smoothly ease between time/value pairs, including a pause when values repeat.
function interpolate(t, keys) {
  if (t < keys[0]) return keys[1]
  for (let i = 2; i < keys.length; i += 2) {
    if (t <= keys[i]) {
      const u = (t - keys[i - 2]) / (keys[i] - keys[i - 2])
      return keys[i - 1] + (keys[i + 1] - keys[i - 1]) * u * u * (3 - 2 * u)
    }
  }
  return keys.at(-1)
}

function offset(p, x, y, angle = 0) {
  const a = angle * rad
  return [p[0] + x * cos(a) - y * sin(a), p[1] + x * sin(a) + y * cos(a)]
}

// Bend in screen space. The bend factor projects out-of-plane motion into 2D.
function joint(a, b, length, bend) {
  const x = b[0] - a[0]
  const y = b[1] - a[1]
  const d = hypot(x, y)
  const h = (sqrt(max(0, length * length - (d * d) / 4)) * bend) / max(1, d)
  return offset(a, x / 2 - h * y, y / 2 + h * x)
}

function blink(t) {
  for (const at of [1.45, 5.94, 9.62]) {
    const delta = t - at
    const u = 1 - Math.abs(delta) / (delta < 0 ? 0.075 : 0.11)
    if (u > 0) return u * u * (3 - 2 * u)
  }
  return 0
}

export function pose(time) {
  const t = ((time % duration) + duration) % duration
  const key = (...keys) => interpolate(t, keys)
  const wave = (n) => sin((2 * PI * n * t) / duration)
  const breath = wave(3) + 0.16 * wave(6)

  // Look beyond the lantern, pause on the other side, then briefly meet
  // the viewer's gaze. The eyes move first, then the head and shoulders.
  const gaze = key(
    0, -1,  0.88, -1,  1.42, -0.35,  2.32, -0.35,  3.03, 0.84,
    5.5, 0.84,  6.06, 0,  9.04, 0,  9.82, -0.89,  11.4, -1,  12, -1
  )
  const yaw = key(
    0, -0.92,  1.04, -0.92,  2.13, -0.42,  2.45, -0.42,  4.1, 0.62,
    5.65, 0.62,  6.92, 0,  9.27, 0,  11.28, -0.92,  12, -0.92
  )
  const pitch = key(0, -2,  1.14, 0.4,  3.9, -1.8,  5.6, -0.8,  7.5, 0.7,  9.8, 0,  12, -2)
  const lean = key(0, -8.85,  1.45, -8.85,  4.46, -1,  5.55, -1,  7.6, -3,  9.4, -3,  11.72, -8.85,  12, -8.85)
  const hip = [296 + (lean + 8.85) * 0.66, 312.85 + 0.55 * breath]
  const attention = key(0, 0,  6.2, 0,  7.58, 1,  8.36, 1,  9.45, 0,  12, 0)
  const face = {
    center: offset(hip, yaw * 5, -192.65 + pitch * 0.74 + 0.75 * breath + 1.2 * attention, lean),
    angle: -0.55 + 5.2 * yaw + 3.6 * attention,
    yaw,
    pitch,
    doubt: 0.43 * attention,
    squint: key(0, 0.5,  2.1, 0.14,  4.6, 0.42,  6.8, 0.04,  8.4, 0.19,  11.8, 0.5,  12, 0.5),
    blink: blink(t),
    beard: 1.3 * yaw + 0.3 * breath,
  }

  // The lantern follows the wrist with a small settling swing. Keep the
  // light at arm's length even as he raises it for a closer look.
  const lampShoulder = offset(hip, -42, -107, lean)
  const scale = 0.91
  const lower = key(0, 0,  1.2, 0,  4.68, 1,  5.8, 1,  7.6, -0.1,  8.52, -0.1,  10, 0.35,  11.92, 0,  12, 0)
  const ring = offset(lampShoulder, -122 - 5 * lower, -87.7 + 24 * lower + 1.1 * breath)
  const lampWrist = offset(ring, 20 * scale, -14 * scale)
  const lamp = {
    shoulder: lampShoulder,
    elbow: joint(lampShoulder, lampWrist, 79, -0.97),
    wrist: lampWrist,
    ring,
    scale,
    swing: key(
      0, 0,  1.3, 0,  2.28, 1.85,  4.1, -1.75,  5.23, 0.33,  6.45, -1.38,
      7.29, 1.3,  8.3, -0.3,  9.62, 0.85,  10.65, -1.3,  11.52, 0.37,  12, 0
    ) + 0.28 * wave(4),
    flame: wave(21) * 0.032 + wave(31) * 0.024,
    flick: wave(15) * 1.6 + wave(23),
    rays: 0.77 + 0.09 * wave(5) + 0.04 * wave(13),
  }

  // Locate the flame in head space so the two dots look at the same point.
  const pivot = offset(ring, 0, -14 * scale)
  const [fx, fy] = offset(pivot, 0, 72 * scale, lamp.swing)
  const angle = Math.atan2(fy - face.center[1], fx - face.center[0]) - face.angle * rad
  const focus = max(0, -gaze)
  face.lookX = 8.3 * cos(angle) * focus + 7.2 * max(0, gaze)
  face.lookY = 7.6 * sin(angle) * focus + 0.9 * max(0, gaze)

  // Keep his hand at his brow and let the elbow follow the head.
  const shoulder = offset(hip, 42, -106, lean)
  const wrist = offset(face.center, 47 + 10 * yaw, -35.7, face.angle)
  const visor = { shoulder, wrist, elbow: joint(shoulder, wrist, 78, 1), angle: face.angle + yaw * 1.7 }

  // Only the weight shifts. Both feet stay in place through the loop.
  const legs = [-1, 1].map((side) => {
    const ankle = [301 + side * 34, 455 + side * 3]
    const thigh = offset(hip, side * 23, 3)
    return { side, ankle, thigh, knee: joint(thigh, ankle, 78, -side * 0.17) }
  })
  return { face, hip, legs, lamp, visor, lean }
}
