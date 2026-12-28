import { node, xml, move } from '../svg.mjs'
import { animate } from '../animate.mjs'
import { philosopher } from './plato.mjs'
import { duration } from './motion.mjs'
import { definitions, cave, steps, beam, firelight, bowl, flame, embers } from './cavern.mjs'
import { cast, silhouette, urn } from './shadow.mjs'

export function scene(t = 0, live = false) {
  function layer(draw, len = duration, fps = 30) {
    return live ? animate(draw, len, 0, fps) : draw(t)
  }
  return node(
    'svg',
    {
      xmlns: 'http://www.w3.org/2000/svg',
      width: 440,
      height: 440,
      viewBox: '0 0 440 440',
      role: 'img',
      'aria-labelledby': 'title desc',
    },
    '<title id="title">Plato and the shadow of a page</title>',
    '<desc id="desc">Plato points to a shadow marked 404 on the wall of a cave. ' +
      (live
        ? 'The shadow takes the shape of the amphora by the fire, then turns back into a page.'
        : 'An amphora stands between the fire and the wall.') +
      ' Beyond the cave, an olive tree stands in the sun.</desc>',
    definitions(),
    node(
      'g',
      { 'clip-path': 'url(#cave-rim)' },
      cave(),
      layer(beam, 6, 18),
      layer((time) => cast(time, silhouette(time))),
      steps(),
      layer(firelight, 6, 15),
      urn(),
      layer(flame, 1.5, 16),
      move([0, 15], bowl()),
      layer(embers, 3, 24),
      layer(philosopher),
    ),
  )
}
export const svg = (t = 0, live = false) => xml(scene(t, live)) + '\n'
