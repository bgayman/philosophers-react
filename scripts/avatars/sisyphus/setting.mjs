import { readFileSync, existsSync } from 'node:fs'
import { group, node, path, stroke, circle, move, scale, turn } from '../svg.mjs'
import { shape, slope, ground } from './geometry.mjs'
import { bronze, gold, flax } from './figure.mjs'

const local = new URL('./kiln-sky.svg', import.meta.url)
const sky = readFileSync(
  existsSync(local) ? local : new URL('../../../src/gallery/kiln-sky.svg', import.meta.url),
  'utf8',
)
  .trim()
  .replace(/^<svg[^>]*>/, '')
  .replace(/<\/svg>$/, '')
const basaltBase = '#251e29'
const rock = '#312935'
export const bounds = { x: -256, y: -320, w: 736, h: 456 }
export function heavens() {
  const k = 440 / 1200
  return group(
    'kiln',
    scale(k, k, sky),
    move(
      [161, 70],
      circle([0, 0], 33, '#ffcc80'),
      circle([0, 0], 29, '#ffdc93'),
      Array.from({ length: 20 }, (_, i) => turn(18 * i, stroke('M38 0h' + (i % 2 ? 5 : 10), '#ffbb6b', 1.8))),
    ),
  )
}

// Dark veins and a few chips of copper give the boulder a visible rotation
// even when it is only 50 pixels across. All cuts stay inside the basalt.
function basalt() {
  return group(
    null,
    path(shape.Stone.d, rock, { 'stroke-width': 1.65, stroke: bronze }),
    path('M-73-12 C-66-56-31-77 5-75 Q-12-66-20-57 L-36-53 L-42-39 L-56-31 Q-69-10-69 8 Z', '#433643'),
    path(
      'M-48 62 Q-20 80 19 74 L38 64 L53 49 L62 43 L72 23 L79 13 L74-21 L59-40 Q68-21 63 2 L52 13 L45 31 L26 42 Q20 57 2 56 L-19 61 Z',
      '#292330',
    ),
    path('M-58 37 Q-53 52-39 54 L-24 56 L-35 50 L-43 41Z M28-62 L45-51 L56-34 L49-40 L36-45 Z', '#403441'),
    stroke(
      'M-65-30 l5-7 4-1 5-7 8-7 5-1 6-6 9-2 5-5 9-2 M-56-28 l8-9 6-1 M-38-45 l5-2 5-5 M31-63 l7 6 6 1 8 7 M63-30 l6 8 M71-13 l2 7 M-63 32 l3 4 2 6 4 3 M-45 54 l9 6 9 2 M-22 68 l6 1 M25 64 l6-4 7-1 7-7 4-1 9-9 M53 39 l6-8',
      bronze,
      1.55,
    ),
    stroke(
      'M-68-21 l2-5 M-45-55 l4-2 M-21-70 l6-1 M-14-63 l3-1 M-8-69 l7-1 M8-71 h4 M-60 25 l3 3 M-50 48 l3 1 M11 68 l3-1 M62 36 l3-5 M74 14 l2-3',
      gold,
      1.43,
    ),
    stroke(
      'M-70 12 l3-7 -1-6 6-12 M-50-20 l4-4 M-10 62 l8-1 5-3 M54 23 l4-8 7-6 M22-55 l5 3 M-41 45 l6 2 M16-66 l5 2',
      '#6e4c44',
      1.8,
    ),
  )
}

function number() {
  const four = stroke('M15 0 L0 27 H24 M18 14 V40', flax, 5.7)
  return move(
    [2, 1],
    scale(
      1.1,
      1.1,
      move(
        [-45, -20],
        four,
        node('ellipse', { cx: 45, cy: 20, rx: 11, ry: 20, stroke: flax, 'stroke-width': 5.7, fill: 'none' }),
        move([66, 0], four),
      ),
    ),
  )
}

export function boulder(p, badge) {
  return group(
    'boulder',
    move(
      p.stone.center,
      turn(
        p.stone.spin,
        basalt(),
        badge
          ? number()
          : group(
              null,
              path(
                'M-38 41 L-25 39 L-5 45 L26 33 L32 23 L46 16 L55 0 L46 9 L27 12 L17 27 L-16 36 Z',
                '#2c2531',
              ),
              stroke('M-41-42 l4 9 10 5 6 11 8 4 M-29-28 l-1 10 -5 5 M26 47 l7-12 9-3 2-6', '#69504a', 1.6),
              stroke('M-39-37 l4 4 7 3 M-20-21 l2 5 M35 39 l5-4', bronze, 1.21),
            ),
      ),
    ),
  )
}

// Large broken shelves define the mountain. The open silhouette tapers
// into scattered rocks. In the round crop the same ridge fills the frame.
const trail =
  'M-239 94 Q-230 82-222 81 L-211 75 Q-200 64-180 62 L-171 61 Q-151 53-140 50 L-126 46 Q-118 38-105 37 L-92 28 Q-77 24-69 19 L-56 13 C-35 6-25 3-6 2 L10-1 Q24-1 32-5 L48-8 Q63-10 81-23 L96-28 L103-34 Q122-42 126-48 L144-57 Q154-64 169-65 L179-69 L207-75 Q217-80 234-82 L247-90 Q260-92 274-103 L283-106 Q294-116 312-122 C329-135 340-132 350-139 L367-143 Q378-148 387-142 L403-136 L412-125 Q424-122 429-107'
const breakaway =
  'C437-97 422-87 426-78 L419-58 Q411-49 418-37 L432-28 L437-8 Q452-1 451 13 L447 24 L460 37 Q463 48 448 52 L440 65 Q421 67 407 79 L389 83 Q365 87 344 81 L323 78 L299 90 C282 101 268 90 247 98 L226 100 L207 108 L171 104 L149 101 Q110 100 92 111 L58 115 L21 110 L-7 115 L-35 111 Q-51 117-68 114 L-96 123 L-134 121 L-149 116 L-171 121 L-204 119 Q-213 113-231 114 L-243 109 Q-248 100-239 94Z'
const horizon = 'Q448-96 452-78 L471-65 L493-61 L566-45 V490 H-460 V191 Q-311 134-239 94Z'
const shelf =
  'C425-118 408-118 400-121 L382-119 Q360-124 345-116 L324-108 L315-106 Q302-92 279-85 L267-74 Q247-71 237-60 L208-55 Q202-51 180-49 L167-44 Q151-45 133-30 L117-21 L108-20 L98-13 Q81-9 68 3 L52 7 Q37 21 16 22 L-7 22 L-24 29 Q-37 29-46 36 L-62 37 Q-72 46-92 51 L-110 63 L-128 69 Q-143 78-161 77 L-180 85 Q-200 85-216 97 L-232 98Z'
const edge = '#b57750',
  light = '#ecaa63',
  bed = '#362632',
  cut = '#49323a',
  deep = '#1f1a26'
const seam = (d, w = 1.45, c = edge) => stroke(d, c, w)
function outcrop(x, y, k, flip = 1) {
  return move(
    [x, y],
    scale(
      k * flip,
      k,
      path('M-13 2 L-11-4 Q-7-9 1-9 L10-7 L14-2 L9 2 Q-2 5-13 2Z', bed),
      path('M-12 0 L-10-5 Q-7-9 0-9 L7-8 L2-3Z', '#604039'),
      seam('M-11-4 L-6-8 L1-9 L6-8', 1.4),
      seam('M-7-2 L-3-4', 1.25, light),
    ),
  )
}
function grass(x, y, k, mirror = 1) {
  return move(
    [x, y],
    scale(
      k * mirror,
      k,
      path(
        'M-2 1 Q-4-8-13-11 Q-6-12-2-7 Q-5-17-11-21 Q-3-20 1-8 Q0-17 7-24 Q3-13 4-8 Q8-15 16-15 Q9-12 6-1Z',
        bed,
      ),
      seam('M-6-15 Q0-9 1-2 M4-4 L8-10', 1.04, edge),
    ),
  )
}
function behind() {
  return group(
    'far-bank',
    grass(-161, 61, 0.73),
    outcrop(-172, 63, 0.79),
    outcrop(-151, 58, 0.43, -1),
    outcrop(-79, 25, 0.62, -1),
    grass(62, -9, 0.58, -1),
    outcrop(53, -9, 0.78),
    outcrop(68, -12, 0.4),
    outcrop(132, -45, 0.5),
    grass(206, -70, 0.76),
    outcrop(194, -71, 1, -1),
    outcrop(214, -74, 0.48),
    outcrop(294, -111, 0.55, -1),
    grass(400, -132, 0.71, -1),
    outcrop(384, -137, 0.9),
    outcrop(403, -129, 0.65),
  )
}
function strata() {
  return group(
    'faults',
    path(
      'M-238 102 L-210 92 L-178 82 L-146 71 L-107 56 L-69 36 L-49 32 L-75 52 L-82 67 L-118 78 L-137 85 L-163 88 L-184 98 L-210 101Z',
      bed,
    ),
    path(
      'M-200 109 L-177 96 L-141 92 L-106 81 L-81 68 L-70 52 L-50 40 L-29 25 L15 13 L51 4 L37 23 L-1 41 L-24 45 L-40 61 L-68 72 L-88 90 L-134 96 L-158 103Z',
      '#322431',
    ),
    path(
      'M-127 110 L-90 96 L-57 89 L-24 67 L2 63 L21 45 L59 38 L95 17 L129 9 L99 36 L55 50 L33 57 L8 74 L-28 79 L-50 92 L-91 98Z',
      deep,
    ),
    path(
      'M-24 44 L10 20 L36 11 L77-11 L135-37 L181-56 L195-49 L159-34 L137-12 L109-6 L82 19 L53 22 L23 31Z',
      bed,
    ),
    path(
      'M108 15 L132-4 L168-17 L182-30 L224-48 L239-69 L276-83 L270-62 L246-41 L223-36 L180-9 L141 0Z',
      '#322430',
    ),
    path('M130 52 L201 12 L210 0 L251-10 L284-40 L310-49 L291-33 L280-14 L231 3 L220 19 L190 26Z', deep),
    path(
      'M247-43 L274-73 L318-115 L362-132 L408-127 L420-106 L392-101 L372-88 L349-89 L333-77 L327-60 L300-54 L271-47Z',
      bed,
    ),
    path('M421-84 L415-100 L393-90 L374-68 L344-60 L334-44 L360-54 L384-53 L403-74 L420-77Z', '#362632'),
    path('M294 32 L323 17 L343-7 L373-17 L404-50 L418-54 L407-38 L391-16 L358-6 L344 16Z', deep),
    path(
      'M-87 56 L-65 39 L-37 33 L-58 45Z M16 25 L58 6 L74 4 L58 15Z M128-19 L159-41 L181-45 L152-32Z M267-63 L282-89 L318-100 L303-81Z M344-94 L363-119 L391-123 L375-109Z',
      cut,
    ),
    seam(
      'M-223 99 L-208 95 L-202 91 M-177 83 L-168 80 L-157 80 L-143 74 M-117 68 L-104 62 L-99 56 L-78 49 M-76 55 L-63 47 L-56 44 M-35 33 L-23 30 L-12 25 L4 24 M24 24 L38 21 L57 9 M66 7 Q81-7 100-11 L108-18 M124-21 L137-29 L146-30 L157-39 M173-45 L195-49 L205-53 L223-55 M232-58 L246-64 L255-72 L263-73 M286-86 L300-92 L318-107 L335-111 M361-117 L370-120 L381-118 M395-116 L408-117 L425-108',
      1.7,
    ),
    seam(
      'M-198 94 L-190 91 M-159 84 L-146 79 M-115 61 L-109 59 M-72 47 L-65 42 L-54 40 M-16 29 L-8 27 M6 21 L17 21 M36 27 L46 20 M86-10 L94-13 M101-7 L115-14 M160-45 L168-45 M190-44 L200-48 M220-56 L225-57 M266-76 L276-84 L285-86 M318-102 L333-108 M353-118 L359-119 M412-109 L417-107',
      1.45,
      light,
    ),
    seam(
      'M-157 100 L-143 94 L-134 95 L-115 89 M-37 54 L-22 44 L-2 41 M16 39 L27 34 M106 0 L128-9 L136-8 L150-18 M219-25 L230-32 L245-37 M285-57 L301-63 L308-73 M339-83 L352-92 L364-91 M385-82 L401-95 L414-97 M410-87 L416-82',
      1.36,
      '#75473c',
    ),
    seam(
      'M-109 85 L-99 80 M-59 73 L-52 70 M19 37 L26 35 M84 21 L92 15 L103 14 M169-23 L182-31 L201-36 M232-14 L242-17 M317-39 L334-48 L339-57 L350-59 M366-71 L376-73',
      1.06,
      '#5d403c',
    ),
  )
}
function scree() {
  return group(
    'scree',
    path(
      'M448 12 L423 24 L412 30 L398 41 L368 49 L355 58 L320 62 L345 66 L381 57 L409 54 L421 45 L448 39Z',
      bed,
    ),
    path('M398-68 L385-54 L383-33 L366-27 L358-12 L388-21 L402-38 L404-50 L416-66 L415-74Z', '#29202c'),
    path(
      'M342 34 L305 51 L292 44 L269 56 L239 56 L231 68 L209 85 L244 79 L265 66 L292 65 L320 59Z',
      '#332530',
    ),
    path('M186 59 L165 73 L138 71 L127 79 L99 85 L120 87 L172 81 L199 71 L213 67Z', deep),
    seam(
      'M375-51 L396-63 L402-82 M385-30 L394-42 L395-49 L404-57 M412 37 L420 31 L440 26 M288 58 L303 54 L313 49',
      1.35,
      '#7d4b40',
    ),
    seam(
      'M-216 111 L-203 111 M-174 106 L-162 104 M31 100 L50 98 M119 88 L142 84 M177 84 L188 79 M267 69 L276 67 M367 60 L379 56 L396 54 M423-6 L433 6',
      1.16,
      '#5a3940',
    ),
    // Smaller pieces break up the outline of the large stone faces.
    outcrop(-201, 118, 0.68, -1),
    outcrop(-184, 122, 0.33),
    outcrop(-103, 121, 0.52),
    outcrop(3, 112, 1.07, -1),
    outcrop(31, 116, 0.39),
    outcrop(196, 108, 0.41, -1),
    outcrop(209, 109, 0.66),
    outcrop(225, 104, 0.49),
    path('M337 78 L353 60 L372 57 Q387 60 394 73 L386 84 L353 86Z', '#352631'),
    path('M337 78 L353 60 L372 57 L365 69 L350 78Z', '#57383b'),
    seam('M337 78 L353 60 L372 57 L380 61 M360 74 L370 70', 1.46),
    outcrop(342, 85, 0.79, -1),
    outcrop(398, 81, 0.75),
    outcrop(419, 76, 1.22),
    outcrop(450, 82, 0.44),
  )
}
export function hill(badge) {
  return group(
    'mountain',
    behind(),
    path(trail + (badge ? horizon : breakaway), basaltBase, {
      stroke: '#965d44',
      'stroke-width': 1.45,
      'stroke-linejoin': 'round',
    }),
    strata(),
    badge ? group(null) : scree(),
    path(trail + shelf, '#47323a'),
    seam(trail, 1.55, edge),
    seam(
      'M-215 85 Q-190 72-174 71 M-143 63 L-130 60 M-61 25 L-47 21 M-20 13 L-3 10 M33 8 L46 3 L53 3 M75-8 L86-14 M132-40 L144-45 M175-56 L193-62 M255-88 L265-91 M331-122 L344-126 M382-131 L391-130',
      1.4,
      '#6b463f',
    ),
  )
}
export function contact(p) {
  const x = p.stone.patch
  return move(
    [x, ground(x)],
    turn(slope(x, 18), node('ellipse', { cx: 0, cy: 0.55, rx: 32, ry: 3.8, fill: '#1b1521' })),
  )
}
