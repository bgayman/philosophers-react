import { copyFileSync, writeFileSync, mkdirSync, statSync } from 'node:fs'
import { resolve, join } from 'node:path'
import { svg } from './scene.mjs'
import { renderPNG } from './export-png.mjs'

const args = process.argv.slice(2)
const out = resolve(args.find((arg) => !arg.startsWith('--')) || 'out')
const files = ['nietzsche.svg', 'nietzsche-still.svg']
mkdirSync(out, { recursive: true })
writeFileSync(join(out, 'nietzsche.svg'), svg(undefined, true))
writeFileSync(join(out, 'nietzsche-still.svg'), svg())
if (!args.includes('--svg-only')) {
  copyFileSync(new URL('./preview.html', import.meta.url), join(out, 'Nietzsche 404.html'))
  files.push('Nietzsche 404.html')
  if (!args.includes('--no-png')) {
    renderPNG(out)
    files.push('Nietzsche 404.png')
  }
}
for (const name of files) console.log(name, statSync(join(out, name)).size, 'bytes')
