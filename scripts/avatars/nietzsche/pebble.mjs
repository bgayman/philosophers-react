import { node, group, move, scale, turn, fade, path } from './svg.mjs'
import { cue } from './timing.mjs'

// Sloping stone, two short bounces, then a clean drop over the lip.
// Hiding the reset behind the portrait keeps the seam completely still.
export function drop(time) {
  const t = time > 3.45 ? 0 : time
  const u = (lo, hi) => Math.max(0, Math.min(1, (t - lo) / (hi - lo)))
  const roll = u(0.13, 0.87) ** 2,
    first = u(0.87, 1.22),
    second = u(1.22, 1.455)
  const fall = Math.max(0, Math.min(1.02, t - 1.455))
  const x = 276 - 60 * roll - 29 * first - 15 * second - 54 * fall + 12 * fall * fall
  const floor = 150 + 12 * roll + 8 * first + 10 * second
  const y = floor - 6 - 29 * first * (1 - first) - 12 * second * (1 - second) + 52 * fall + 148 * fall * fall
  return {
    x,
    y,
    floor,
    angle: -25 - (240 * roll + 104 * first + 49 * second + 172 * fall) * cue(t, 2.4, 1, 3.41, 0),
    size: cue(t, 1.455, 1, 1.96, 0.66, 2.32, 0.04),
    light: cue(t, 1.66, 1, 2.18, 0.38, 2.32, 0),
    visible: cue(t, 0, 0, 0.12, 1, 2.12, 1, 2.32, 0),
    shade: cue(t, 0, 0, 0.14, 0.39, 1.4, 0.39, 1.49, 0),
  }
}

export function pebble(p) {
  const d = drop(p.t)
  return group(
    'pebble',
    fade(d.shade, node('ellipse', { cx: d.x + 1.5, cy: d.floor, rx: 8.5, ry: 2.5, fill: '#201935' })),
    fade(
      d.visible,
      move(
        [d.x, d.y],
        turn(
          d.angle,
          scale(
            d.size,
            d.size,
            path('M-7 -1 L-4 -6 L2 -7 L7 -2 L6 4 L1 6 L-5 4Z', '#301f48'),
            fade(
              d.light,
              path('M-7 -1 L-4 -6 L2 -7 L7 -2 L6 3 L1 5 L-5 3Z', '#8e89bb'),
              path('M-7 -1 L-4 -6 L2 -7 L4 -2 L0 1Z', '#ffddc4'),
              path('M4 -2 L7 -2 L6 3 L1 5 L0 1Z', '#565381'),
            ),
          ),
        ),
      ),
    ),
  )
}
