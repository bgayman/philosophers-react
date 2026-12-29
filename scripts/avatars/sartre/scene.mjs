import { node, xml, move, scale } from '../svg.mjs'
import { animate } from '../animate.mjs'
import { room, definitions } from './room.mjs'
import { smoke } from './smoke.mjs'
import { portrait } from './portrait.mjs'
import { duration } from './motion.mjs'

function drawing(t, live) {
  return node(
    'g',
    { 'clip-path': 'url(#round)' },
    move([7, 12], scale(0.947, 0.947, room(t, 0, live))),
    portrait(t),
    smoke(t),
  )
}
export function svg(t = 0, live = false) {
  return (
    xml(
      node(
        'svg',
        {
          xmlns: 'http://www.w3.org/2000/svg',
          'xmlns:xlink': 'http://www.w3.org/1999/xlink',
          viewBox: '0 0 440 440',
          width: 440,
          height: 440,
          role: 'img',
          'aria-labelledby': 'title desc',
        },
        '<title id="title">Sartre and the room with no exit</title>',
        '<desc id="desc">Jean-Paul Sartre smokes a pipe beside a door numbered 404 under a No Exit sign.' +
          (live ? ' He watches it open onto another room with the very same door.' : '') +
          '</desc>',
        definitions(),
        live ? animate((time) => drawing(time, true), duration, 0, 24) : drawing(t, false),
      ),
    ) + '\n'
  )
}
