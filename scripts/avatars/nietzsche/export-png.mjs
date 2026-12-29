// Rasterise the same motion-free SVG that is used by <picture>. Chrome uses
// a disposable profile, and never needs a website, a web server or a font.
import { execFileSync, spawnSync } from 'node:child_process'
import { existsSync, mkdtempSync, copyFileSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
export function renderPNG(dir) {
  const browser = [
    process.env.CHROME_PATH,
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
  ].find((p) => p && existsSync(p))
  if (!browser) throw new Error('Set CHROME_PATH to a Chrome executable, or build with --no-png.')
  const tmp = mkdtempSync(join(tmpdir(), 'nietzsche-export-'))
  try {
    const page = join(tmp, 'index.html')
    const png = join(tmp, 'still.png')
    const source = readFileSync(join(dir, 'nietzsche-still.svg')).toString('base64')
    // Rasterise on a 4× surface before reducing to the two-pixel-per-point PNG.
    // This script lives only in a temporary export page, never in a delivered SVG.
    writeFileSync(
      page,
      `<!doctype html><meta charset="utf-8">
      <style>*{margin:0}canvas{display:block}</style>
      <canvas width="880" height="880"></canvas>
      <script>
        const image = new Image()
        image.onload = () => {
          const large = document.createElement('canvas')
          large.width = large.height = 3520
          large.getContext('2d').drawImage(image,0,0,3520,3520)
          const ctx = document.querySelector('canvas').getContext('2d')
          // Uniform 4 x 4 coverage. Weight RGB by visible area at the outer rim.
          const src=large.getContext('2d').getImageData(0,0,3520,3520).data
          const small=ctx.createImageData(880,880), dest=small.data
          for(let y=0;y<880;y++)for(let x=0;x<880;x++){
            let r=0,g=0,b=0,a=0
            for(let v=0;v<4;v++)for(let u=0;u<4;u++){
              const q=((4*y+v)*3520+4*x+u)*4,w=src[q+3]
              r+=w*src[q]
              g+=w*src[q+1]
              b+=w*src[q+2]
              a+=w
            }
            if(!a)continue
            const i=(y*880+x)*4
            dest[i]=r/a
            dest[i+1]=g/a
            dest[i+2]=b/a
            dest[i+3]=a/16
          }
          ctx.putImageData(small,0,0)
        }
        image.src='data:image/svg+xml;base64,${source}'
      </script>`,
    )
    execFileSync(
      browser,
      [
        '--headless',
        '--no-first-run',
        '--no-default-browser-check',
        '--disable-background-networking',
        '--user-data-dir=' + join(tmp, 'profile'),
        '--default-background-color=00000000',
        '--hide-scrollbars',
        '--disable-accelerated-2d-canvas',
        '--virtual-time-budget=1500',
        '--force-device-scale-factor=1',
        '--window-size=880,880',
        '--run-all-compositor-stages-before-draw',
        '--screenshot=' + png,
        pathToFileURL(page).href,
      ],
      { timeout: 45000, stdio: 'pipe' },
    )
    const data = readFileSync(png)
    if (
      data.length < 30000 ||
      data.readUInt32BE(16) !== 880 ||
      data.readUInt32BE(20) !== 880 ||
      data[25] !== 6
    )
      throw new Error('Expected a transparent 880 × 880 PNG.')
    // Optional lossless compression. Xcode ships pngcrush on macOS.
    const xcode = '/Applications/Xcode.app/Contents/Developer/usr/bin/pngcrush'
    const tool = existsSync(xcode) ? xcode : 'pngcrush'
    const small = join(tmp, 'compressed.png')
    const result = spawnSync(tool, ['-q', png, small], { timeout: 15000 })
    const useSmall = result.status === 0 && existsSync(small) && readFileSync(small).length < data.length
    copyFileSync(useSmall ? small : png, join(dir, 'Nietzsche 404.png'))
  } finally {
    rmSync(tmp, { force: true, recursive: true, maxRetries: 5 })
  }
}
