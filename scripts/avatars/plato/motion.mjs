// Seconds. All of the shorter movements divide one full loop.
export const duration = 12
export const cycle = (t, seconds) => (t % seconds) / seconds
export const wave = (t, seconds, phase = 0) => Math.sin(2 * Math.PI * (cycle(t, seconds) + phase))
export const lerp = (a, b, k) => a + (b - a) * k
export function ease(k) {
  const u = Math.max(0, Math.min(k, 1))
  return u * u * (3 - 2 * u)
}

function cue(t, ...points) {
  for (let i = 2; i < points.length; i += 2) {
    if (t < points[i])
      return lerp(points[i - 1], points[i + 1], ease((t - points[i - 2]) / (points[i] - points[i - 2])))
  }
  return points.at(-1)
}

// One patch of firelight, a small terracotta pot, and a wall beyond it.
// The pot is a little over a third of the distance to the wall. As the
// light moves, the projected silhouette drifts the other way.
export const pot = { x: 117, y: 271, size: 0.35 }
export function hearth(t) {
  const sway = wave(t, 3) + 0.48 * wave(t, 1, 0.13) + 0.28 * wave(t, 0.6, 0.4)
  const rise = wave(t, 2, 0.15) + 0.37 * wave(t, 1, 0.48) + 0.25 * wave(t, 0.5, 0.1)
  return { x: 91 + 1.25 * sway, y: 338 - 1.2 * rise, light: 0.5 + 0.22 * rise + 0.085 * sway }
}
export function projection(t) {
  const fire = hearth(t)
  const cast = (c, s) => s + (c - s) / pot.size
  return { x: cast(pot.x, fire.x), y: cast(pot.y, fire.y) }
}
export function story(s) {
  const t = s % duration
  // Start with the punch line so that even a short visit sees the page.
  const jar = cue(t, 4.65, 0, 5.52, 1, 7.03, 1, 7.97, 0)
  const page = 1 - jar
  const viewer = cue(t, 1.25, 0, 2.25, 1, 3.61, 1, 4.65, 0, 8.65, 0, 9.54, 1, 10.45, 1, 11.53, 0)
  const down = cue(t, 3.68, 0, 4.71, 1, 5.45, 1, 6.38, 0)
  const reach = cue(
    t,
    0,
    1,
    1.86,
    0.96,
    3.25,
    0.22,
    4.22,
    0,
    5.96,
    0,
    6.88,
    0.64,
    7.75,
    1.09,
    8.32,
    1,
    9.25,
    0.91,
    10.82,
    0.91,
    12,
    1,
  )
  const point = cue(t, 2.08, 1, 3.12, 0.04, 4.11, 0, 6.18, 0, 7.22, 1)
  const brow = cue(
    t,
    1.5,
    0,
    2.31,
    1,
    3.75,
    0.32,
    4.44,
    0.08,
    5.8,
    0.08,
    6.4,
    0.69,
    7.5,
    0,
    9.04,
    0,
    9.56,
    0.6,
    10.92,
    0,
  )
  const nod = cue(t, 2.04, 0, 2.46, 1, 2.95, 0, 6.38, 0, 6.84, 0.72, 7.48, 0)
  let blink = 0
  for (const at of [1.8, 4.27, 6.04, 9.13]) {
    if (t >= at - 0.094 && t <= at + 0.15) blink = 1 - ease((t - at) / (t < at ? -0.094 : 0.15))
  }
  return { t, page, viewer, down, reach, point, brow, nod, blink, breath: wave(t, 4, 0.9) }
}
