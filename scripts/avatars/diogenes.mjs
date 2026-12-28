// Run with Node, no packages or browser required.
import { writeFileSync, existsSync, realpathSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { pose, duration } from './motion.mjs'
import { figure } from './figure.mjs'
import { animate } from './animate.mjs'
import { node, xml } from './svg.mjs'

export const poster = 2.46

export function document(tree, animated = false) {
  const title = animated ? 'Diogenes in search of an honest man' : 'Diogenes with his lantern'
  const description = animated
    ? 'Diogenes shades his eyes, searches both ways and raises his lantern to examine the viewer. He shakes his head and walks on barefoot in a torn, patched cloak.'
    : 'Diogenes stands barefoot in a ragged, patched cloak, holding a brass lantern high and shielding his eyes with one hand.'
  return (
    xml(
      node(
        'svg',
        {
          xmlns: 'http://www.w3.org/2000/svg',
          width: 960,
          height: 960,
          viewBox: '0 20 480 480',
          role: 'img',
          'aria-labelledby': 'dg-title dg-description',
        },
        '<title id="dg-title">' + title + '</title>',
        '<desc id="dg-description">' + description + '</desc>',
        tree
      )
    ) + '\n'
  )
}

export function draw(t) {
  return figure(pose(t + poster))
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const out = existsSync(new URL('./diogenes-lantern.svg', import.meta.url))
    ? new URL('./', import.meta.url)
    : new URL('../../public/avatars/', import.meta.url)
  for (const [file, svg] of [
    ['diogenes-full.svg', document(draw(0))],
    ['diogenes-search.svg', document(animate(draw, duration, 0), true)],
  ]) {
    const target = new URL(file, out)
    writeFileSync(target, svg)
    console.log(fileURLToPath(target), svg.length, 'bytes')
  }
}
