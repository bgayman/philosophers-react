import { pebble } from './pebble.mjs'
import { node, group, xml, circle } from './svg.mjs'
import { animate } from './animate.mjs'
import { duration, stillTime, beat } from './timing.mjs'
import { mountains, air } from './alpine.mjs'
import { stoneLight, crag } from './rock.mjs'
import { gaze, openings } from './eyes.mjs'
import { nietzsche } from './portrait.mjs'

const defs = node(
  'defs',
  {},
  ...air(),
  stoneLight(),
  node('clipPath', { id: 'round' }, circle([220, 220], 220, 'white')),
  openings,
)
function acting(time) {
  const p = beat(time)
  return group('acting', gaze(p), pebble(p), nietzsche(p))
}
export function svg(time = stillTime, live = false) {
  return (
    xml(
      node(
        'svg',
        {
          xmlns: 'http://www.w3.org/2000/svg',
          viewBox: '0 0 440 440',
          width: 440,
          height: 440,
          role: 'img',
          'aria-labelledby': 'title desc',
        },
        '<title id="title">Nietzsche and the abyss</title>',
        '<desc id="desc">Friedrich Nietzsche stands on a mountain ledge at dawn. A dark chasm between two carved fours forms the zero in 404. ' +
          (live
            ? 'A pebble falls. Two eyes open in the darkness and look up at Nietzsche, then turn to you. He follows their gaze.'
            : 'The abyss and Nietzsche both look directly at you.') +
          '</desc>',
        defs,
        node(
          'g',
          { 'clip-path': 'url(#round)' },
          mountains(),
          crag(),
          live ? animate(acting, duration, 0, 30) : acting(time),
        ),
      ),
    ) + '\n'
  )
}
