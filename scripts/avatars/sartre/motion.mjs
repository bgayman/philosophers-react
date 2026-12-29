// The first latch catches twice. The same action happens one room deeper.
export const duration = 10
export const radians = Math.PI / 180
export const lerp = (a, b, u) => a + (b - a) * u
export const cycle = (t) => ((t % duration) + duration) % duration
export const wave = (t, n, phase = 0) => Math.sin(2 * Math.PI * ((n * cycle(t)) / duration + phase))
function ease(t) {
  return t * t * (3 - 2 * t)
}
function cue(t, ...points) {
  if (t <= points[0]) return points[1]
  for (let i = 2; i < points.length; i += 2) {
    if (t < points[i])
      return lerp(points[i - 1], points[i + 1], ease((t - points[i - 2]) / (points[i] - points[i - 2])))
  }
  return points.at(-1)
}

export function doorPose(time, level = 0) {
  if (level > 1) return { angle: 0, handle: 0 }
  const t = cycle(time)
  const start = level === 0 ? 0.76 : 3.06
  const latch = cue(t - start, 0, 0, 0.21, 26, 0.4, -5, 0.52, 1, 0.63, 0, 0.88, 37, 1.04, 37, 1.3, -4, 1.5, 0)
  const end = level === 0 ? 8.93 : 7.65
  const click = cue(t - end, -0.15, 0, 0.03, 8, 0.18, -3, 0.35, 0)
  const angle = cue(t, start + 0.94, 0, start + 2.31, 85, start + 2.76, 83, end - 1.35, 83, end, 0)
  return { angle, handle: latch + click }
}

export function pose(time) {
  const t = cycle(time)
  const look = cue(t, 0.88, 0, 1.09, 1, 5.33, 1, 5.63, 0, 7.53, 0, 7.93, 0.85, 8.76, 0.85, 9.18, 0)
  const yaw = cue(
    t,
    1.03,
    0,
    1.87,
    0.78,
    3.09,
    0.87,
    4.13,
    1,
    5.31,
    1,
    6.15,
    0,
    7.65,
    0,
    8.29,
    0.46,
    8.79,
    0.46,
    9.5,
    0,
  )
  const tilt = cue(
    t,
    0.9,
    0,
    1.42,
    -1.7,
    2.58,
    3.5,
    3.1,
    2.9,
    4.5,
    5.4,
    5.45,
    5.4,
    6.32,
    -2.2,
    7.39,
    -2.2,
    8.33,
    0.56,
    8.84,
    0.56,
    9.08,
    -1.3,
    9.71,
    0,
  )
  const brow = cue(
    t,
    0.81,
    0,
    1.31,
    0.53,
    2.4,
    0.19,
    3.83,
    0.25,
    4.56,
    0.72,
    5.1,
    0.64,
    6.02,
    1,
    6.93,
    1,
    7.65,
    0.1,
    8.82,
    0.12,
    9.13,
    0.52,
    9.63,
    0,
  )
  const nod = cue(
    t,
    0.96,
    0,
    1.25,
    -2,
    1.83,
    0,
    3.7,
    0,
    4.52,
    -3.4,
    5.24,
    -3.4,
    5.8,
    1,
    6.36,
    0,
    8.8,
    0,
    9.17,
    2,
    9.68,
    0,
  )
  const pipe = cue(
    t,
    0.8,
    0,
    1.28,
    4,
    2.29,
    -1,
    3.45,
    -1,
    4.79,
    -6,
    5.25,
    -6,
    5.95,
    -14,
    6.93,
    -13,
    7.99,
    -1,
    8.82,
    0,
    9.18,
    -3,
    9.74,
    0,
  )
  let blink = 0
  for (const beat of [1.48, 3.38, 5.55, 8.98]) {
    if (t >= beat - 0.088 && t < beat + 0.145) blink = 1 - ease((t - beat) / (t < beat ? -0.088 : 0.145))
  }
  return { t, look, yaw, tilt, brow, nod, pipe, blink, breath: wave(t, 2, -0.04) }
}
