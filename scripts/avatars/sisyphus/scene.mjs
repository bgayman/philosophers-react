import { node, xml, move, scale, circle, group } from '../svg.mjs'
import { pose, seconds } from './motion.mjs'
import { figure } from './figure.mjs'
import { bounds, heavens, hill, boulder, contact } from './setting.mjs'
import { ease, lerp, grade, clamp } from './geometry.mjs'
import { animate } from '../animate.mjs'

// Smooth camera dolly on the circular crop, with one continuous velocity
// across each pair of keys. Leave the full transparent artwork stationary.
const dolly = [
  [0, -50, 0],
  [0.43, -50, 0],
  [1.14, -32, 48],
  [6.23, 211, 47],
  [6.97, 233, 13],
  [7.6, 242, 21],
  [8.29, 252, 0],
  [9.05, 200, -139],
  [9.9, 73, -75],
  [10.4, 52, -33],
  [12.7, -32, -38],
  [14.16, -82, 0],
  [16, -50, 0],
]
export const zoom = 1.042
export function cameraX(t) {
  const j = dolly.findIndex((k) => k[0] >= t)
  if (j < 1) return dolly[0][1]
  const [a, x, m] = dolly[j - 1],
    [b, y, n] = dolly[j]
  const u = clamp((t - a) / (b - a))
  return lerp(x, y, ease(u)) + (b - a) * u * (u - 1) * ((u - 1) * m + u * n)
}
function art(p, badge) {
  return group(
    'slope',
    hill(badge),
    contact(p),
    boulder(p, badge),
    node('use', {
      'xlink:href': '#sisyphus',
      stroke: '#e3a367',
      'stroke-width': 2.4,
      'stroke-linejoin': 'round',
      'stroke-linecap': 'round',
    }),
    figure(p),
  )
}
export function drawing(t, badge) {
  const p = pose(t),
    world = art(p, badge)
  if (!badge) return world
  const cx = cameraX(p.t)
  const k = zoom
  return group(
    null,
    node('defs', {}, node('clipPath', { id: 'rim' }, circle([220, 220], 220, 'white'))),
    node(
      'g',
      { 'clip-path': 'url(#rim)' },
      heavens(),
      move([220 - cx * k, 276 + grade * cx * k], scale(k, k, world)),
    ),
  )
}
export function svg(badge, time = 0, live = false) {
  const b = badge ? { x: 0, y: 0, w: 440, h: 440 } : bounds
  return (
    xml(
      node(
        'svg',
        {
          xmlns: 'http://www.w3.org/2000/svg',
          'xmlns:xlink': 'http://www.w3.org/1999/xlink',
          width: b.w,
          height: b.h,
          viewBox: [b.x, b.y, b.w, b.h].join(' '),
          role: 'img',
          'aria-labelledby': 'title desc',
        },
        '<title id="title">The Myth of Sisyphus</title>',
        '<desc id="desc">Sisyphus pushes a boulder' +
          (badge ? ' marked 404' : '') +
          ' up the hill.' +
          (live ? ' It rolls back down. He follows it and begins again.' : '') +
          '</desc>',
        live ? animate((t) => drawing(t, badge), seconds, time, 30) : drawing(time, badge),
      ),
    ) + '\n'
  )
}
