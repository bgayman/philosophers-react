import { circle, move, path, node, fade } from './svg.mjs'

// The irises stay circular as the lids move over them. The mask is slightly
// wider than the eyes, so its antialiased rim can never reveal a sliver of white.
export const dark = '#0e0a1c'
const centres = [104, 160]
const level = 248
export const openings = node(
  'clipPath',
  { id: 'openings' },
  centres.map((x) => circle([x, level], 27.6, 'white')),
)

function eye(cx, p) {
  const dx = 10.5 * (1 - p.toUs),
    dy = -8.4 * (1 - p.toUs)
  const u = p.open
  const top = 5 - 13 * u,
    bottom = 2 + 26 * u
  return move(
    [cx, level],
    circle([0, 0], 25, '#fff4e1'),
    circle([dx, 6.15 + dy], 12, dark),
    path('M-28 -31 H28 V' + top + ' Q0 ' + (top + 4 - 6 * u) + ' -28 ' + top + 'Z', dark),
    path('M-28 ' + bottom + ' Q0 ' + (bottom + 4) + ' 28 ' + bottom + ' V32 H-28Z', dark),
  )
}
export function gaze(p) {
  return node(
    'g',
    { id: 'abyss-eyes', 'clip-path': 'url(#openings)' },
    fade(
      Math.min(1, p.open * 24),
      centres.map((x) => eye(x, p)),
    ),
  )
}
