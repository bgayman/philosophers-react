import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { join, resolve } from 'node:path'
import { svg } from './scene.mjs'

const standalone = existsSync(new URL('kiln-sky.svg', import.meta.url))
const base = new URL(standalone ? './output/' : '../../../public/', import.meta.url)
const destination = process.argv[2] ? resolve(process.argv[2]) : fileURLToPath(base)
for (const badge of [false, true]) {
  const folder = join(destination, badge ? 'not-found' : 'avatars')
  mkdirSync(folder, { recursive: true })
  for (const live of [false, true]) {
    const target = join(folder, live ? 'sisyphus.svg' : 'sisyphus-still.svg')
    const bytes = svg(badge, 0, live)
    writeFileSync(target, bytes)
    console.log(target, Buffer.byteLength(bytes), 'bytes')
  }
}
