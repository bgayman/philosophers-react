import { readFileSync, existsSync } from 'node:fs'
import { xy, group, move, turn, scale, pivot, fade, path, stroke, circle, node, rect } from './svg.mjs'
import { rad } from './motion.mjs'

const { atan2, hypot, max } = Math
const skin = '#FAC0AD',
  shade = '#F8A88D',
  accent = '#F58E6E'
const cloth = '#997662',
  patch = '#705144',
  rope = '#E2BA85'

// Reuse the actual avatar. The standalone source bundle keeps it beside the rig.
const local = new URL('./diogenes-lantern.svg', import.meta.url)
const files = existsSync(local) ? local : new URL('../../public/avatars/diogenes-lantern.svg', import.meta.url)
const lines = readFileSync(files, 'utf8').split(/\r?\n/)
function part(name) {
  const start = lines.findIndex((line) => line.includes('id="dg-' + name + '"'))
  if (start === -1) throw new Error('Missing avatar layer ' + name)
  const line = lines[start]
  if (!line.trimStart().startsWith('<g ')) return line.trim()
  const end = lines.indexOf(line.match(/^\s*/)[0] + '</g>', start)
  if (end < 0) throw new Error('Unclosed avatar group ' + name)
  return lines
    .slice(start, end + 1)
    .map((l) => l.trim())
    .join('\n')
}
const faceLayers = [
  'left-ear',
  'right-ear',
  'hair-back',
  'cheeks',
  'hair',
  'left-eye',
  'right-eye',
  'mouth',
  'beard',
  'left-brow',
  'right-brow',
  'nose',
]
const lampLayers = ['handle', 'rays', 'grip']
const art = Object.fromEntries([...faceLayers, ...lampLayers].map((x) => [x, part(x)]))
// Keep the pale hair visible on the near-white page in light mode.
for (const name of ['hair', 'hair-back', 'beard']) {
  art[name] = art[name].replace('#F8F7F7', '#DBDDE5')
}

function recognition(lift) {
  return fade(
    lift,
    move(
      [60, -50],
      scale(
        0.48 + lift * 0.52,
        0.48 + lift * 0.52,
        stroke('M-7 -4 L-1 -15 M2 2 L16 -4 M4 12 L13 13.5', '#E9A336', 4)
      )
    )
  )
}

function head(f) {
  const { yaw, pitch, blink, squint, doubt, beard, shake } = f
  const cheek = yaw * 5.3
  // The eyes travel as a pair. Limit the lead on a turn so neither dot
  // crosses the bridge of his nose before the head catches up.
  const noseLead = 4.4 * yaw + 0.34 * shake
  const shift = noseLead + Math.max(-2.28, Math.min(2.28, f.lookX * 0.86 - noseLead))
  const eyes = (side, x, id) => {
    const center = 57 + yaw * 11.6 + (x - 57) * (1 - yaw * yaw * 0.067)
    const fill = art[id + '-eye'].match(/fill="([^"]+)"/)[1]
    const arch = side > 0 ? -5 * doubt : 2.7 * doubt
    return group(
      'dg-expression-' + id,
      move(
        [center + shift, 84.5 + pitch + f.lookY * 0.8],
        node('circle', { id: 'dg-' + id + '-eye', cx: 0, cy: 0, r: 4.8 * (1 - 0.98 * blink), fill })
      ),
      move(
        [center - x, arch + 3 * squint + 0.8 * blink + pitch * 0.81],
        pivot([x, 69], -side * (squint * 10.5 + 2.5) + doubt * 10, art[id + '-brow'])
      )
    )
  }
  return group(
    'dg-face',
    move(
      f.center,
      turn(
        f.angle,
        scale(
          f.zoom,
          f.zoom,
          move(
            [-57, -84],
            art['left-ear'],
            art['right-ear'],
            art['hair-back'],
            move([cheek, 0], art.cheeks),
            move([yaw * 6.2, pitch * 0.6], pivot([57, 109], beard, art.mouth, art.beard)),
            eyes(-1, 39.4653, 'left'),
            eyes(1, 74.4554, 'right'),
            move([yaw * 15.5, pitch], pivot([57, 74], -yaw * 2.5 - shake * 1.2, art.nose)),
            move([2 * yaw, 0.35 * pitch], art.hair),
            move([57, 84], recognition(f.notice))
          )
        )
      )
    )
  )
}

function lamp(l) {
  return group(
    'dg-lantern-and-hand',
    move(
      l.ring,
      scale(
        l.scale,
        l.scale,
        pivot(
          [0, -14],
          l.swing,
          fade(l.rays, move([-4 * l.rays, 0], art.rays)),
          art.handle,
          rect(-29, 30, 58, 58, '#955127', 5),
          rect(-22, 35, 44, 47, '#FFDA73', 2),
          move(
            [0, 76],
            turn(
              l.flick - 0.35 * l.swing,
              scale(
                1 - 0.34 * l.flame,
                1 + l.flame,
                path(
                  'M-12 -12 Q-12 -17 -6 -23 L-5 -17 Q1 -24 -1 -34 Q12 -25 12 -12 A12 12 0 1 1 -12 -12Z',
                  '#F47934'
                ),
                path('M-5.5 -5.5 Q-6 -9 1 -17 Q1 -13 5 -9 A5.6 5.6 0 1 1 -5.5 -5.5Z', '#FFF6BB')
              )
            )
          ),
          path('M-10 12 H10 V19 L33 31 H-33 L-10 19Z', '#AC6029'),
          rect(-34, 29, 68, 8, '#D8892D', 4),
          rect(-34, 80, 68, 9, '#D8892D', 4)
        ),
        art.grip
      )
    )
  )
}

// Local +x is the bone axis. A soft taper leaves room for the round joint caps.
function bone(a, b, r, s, fill, curve = 0) {
  const x = b[0] - a[0],
    y = b[1] - a[1]
  const d =
    'M0 ' +
    -r +
    ' Q45 ' +
    (-(r + s) * 0.5 - curve) +
    ' 100 ' +
    -s +
    ' V' +
    s +
    ' Q45 ' +
    ((r + s) * 0.5 + curve) +
    ' 0 ' +
    r +
    ' Z'
  return group(
    null,
    circle(a, r, fill),
    move(a, turn(atan2(y, x) / rad, scale(hypot(x, y) / 100, 1, path(d, fill)))),
    circle(b, s, fill)
  )
}

function leg(l) {
  const { ankle, knee, thigh, side, tip, direction } = l
  const rear = side < 0
  const color = rear ? '#F9AB94' : skin
  const shadow = rear ? '#EE9075' : shade
  const left = 13 + 22 * max(0, -direction)
  const right = 13 + 22 * max(0, direction)
  const toes =
    'M-9.6 -7 C-10 1 ' +
    xy(-left + 9, 1, -left + 4, 3) +
    ' Q' +
    xy(-left, 4, -left, 9) +
    ' Q' +
    xy(-left, 14, -left + 6, 14) +
    ' H-6 Q0 12 6 14 H' +
    xy(right - 6) +
    ' Q' +
    xy(right, 14, right, 9) +
    ' Q' +
    xy(right, 4, right - 4, 3) +
    ' C' +
    xy(right - 9, 1, 10, 1, 9.6, -7) +
    ' Z'
  const toeMark = (side) =>
    fade(
      max(0, side * direction) * 0.88,
      move(
        [side > 0 ? right : -left, 0],
        scale(side, 1, path('M-4 3 Q-7 6 -6 10 Q-9 5 -4 3Z M-9 2 Q-12 5 -11 8 Q-14 4 -9 2Z', shadow))
      )
    )
  return group(
    rear ? 'dg-far-leg' : 'dg-near-leg',
    bone(thigh, knee, 20, 15.2, shadow, 1),
    bone(knee, ankle, 14.6, 9.9, color, 4),
    move(ankle, turn(tip, path(toes, color), toeMark(-1), toeMark(1)))
  )
}

// One silhouette and one patch. The uneven edge follows the advancing knee.
function hem(p) {
  const kick = (p.legs[1].lift - p.legs[0].lift) / 25
  return group(
    'dg-ragged-wrap',
    move(
      p.hip,
      turn(
        0.2 * p.lean + 4 * kick,
        scale(
          1 + 0.045 * p.walk,
          1 + 0.04 * p.swing,
          path(
            'M-46 -34 Q-48 3 -63 45 L-47 52 L-37 40 L-39 58 L-12 68 L-3 52 L-2 70 L26 78 L32 64 L36 76 L60 68 Q49 25 45 -35Z',
            cloth
          ),
          move([23, 27], turn(-12, path('M-13 -14 L13 -12 L12 14 L-14 12Z', patch)))
        )
      )
    )
  )
}

function belt(p) {
  return group(
    'dg-cord',
    stroke('M-46 -32 Q-8 -19 46 -27', rope, 6.5),
    move(
      [-30, -27],
      turn(
        p.swing * 14 + p.sway * 6,
        stroke('M-1 0 Q-2 12 -13 22 M0 0 Q7 10 2 31', rope, 5.6),
        circle([0, 0], 7, rope)
      )
    )
  )
}

function torso(p) {
  return group(
    'dg-shoulders',
    move(
      p.hip,
      turn(
        p.lean,
        rect(-19, -165, 38, 62, shade, 16),
        path(
          'M-57 -92 Q-60 -116 -39 -121 Q-18 -125 -17 -132 L17 -132 Q20 -125 38 -122 Q61 -116 55 -85 L42 -32 Q-1 -25 -44 -31Z',
          skin
        ),
        path('M-51 -94 Q-44 -73 -45 -48 Q-50 -71 -51 -94Z', shade),
        path('M-19 -132 Q-6 -121 22 -130 L15 -100 Q-16 -107 -19 -132Z', shade),
        circle([-21, -77], 4, accent),
        path('M-46 -40 Q4 -64 17 -126 Q52 -134 60 -105 L55 -105 Q52 -58 46 -23 L-45 -18Z', cloth),
        belt(p)
      )
    )
  )
}

function scanningArm(v) {
  return group(
    'dg-searching-arm',
    bone(v.elbow, v.wrist, 13, 9, skin, 2.3),
    move(
      v.wrist,
      turn(
        v.angle,
        scale(
          0.7 + v.shade * 0.3,
          1,
          path('M-5 7 Q-9 9 -14 10 L-24 12 Q-31 14 -31 10 Q-31 10 -26 6Z', shade),
          path(
            'M5 -7 Q-5 -13 -18 -12 L-46 -10 Q-51 -9 -51 -4 Q-50 0 -43 0 Q-46 4 -40 6 L-31 7 Q-28 10 -18 9 L5 8Z',
            skin
          ),
          path('M-43 0 Q-28 -3 -20 -1 Q-25 1 -43 0Z M-34 6 Q-23 4 -18 5 Q-25 7 -34 6Z', shade)
        )
      )
    )
  )
}

export function figure(p) {
  const { lamp: l, visor: v } = p
  return group(
    'dg-search',
    '<style>@media (prefers-color-scheme:dark){#dg-hair,#dg-hair-back,#dg-beard{fill:#F8F7F7}}</style>',
    p.legs.map(leg),
    group(
      'dg-lamp-arm',
      bone(l.shoulder, l.elbow, 15.5, 13.3, shade, 1),
      bone(l.elbow, l.wrist, 13.5, 9.3, skin, 2.5)
    ),
    bone(v.shoulder, v.elbow, 15.6, 13, shade, 1.2),
    hem(p),
    torso(p),
    head(p.face),
    lamp(l),
    scanningArm(v)
  )
}
