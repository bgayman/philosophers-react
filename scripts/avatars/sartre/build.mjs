import { writeFileSync, mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { resolve, join } from 'node:path'
import { svg } from './scene.mjs'

const dir = process.argv[2]
  ? resolve(process.argv[2])
  : fileURLToPath(new URL('../../../public/not-found/', import.meta.url))
mkdirSync(dir, { recursive: true })
for (const live of [false, true]) {
  const file = join(dir, live ? 'sartre.svg' : 'sartre-still.svg')
  const bytes = svg(0, live)
  writeFileSync(file, bytes)
  console.log(file, Buffer.byteLength(bytes), 'bytes')
}
