import { node, group, move, turn, scale, path, stroke, rect, circle, fade } from '../svg.mjs'
import { hearth, wave, cycle, pot } from './motion.mjs'

const near = '#23182e',
  dark = '#352037',
  wine = '#53263b',
  umber = '#793041'
const oval = (cx, cy, rx, ry, fill) => node('ellipse', { cx, cy, rx, ry, fill })
const stop = (offset, color, opacity = 1) =>
  node('stop', { offset, 'stop-color': color, 'stop-opacity': opacity })
export function definitions() {
  return node(
    'defs',
    {},
    node('clipPath', { id: 'cave-rim' }, circle([220, 220], 220, 'white')),
    node(
      'clipPath',
      { id: 'opening' },
      path('M274 185 Q269 157 290 125 L300 99 Q318 67 351 65 L374 76 L406 131 L396 176 L330 177Z', 'white'),
    ),
    node(
      'radialGradient',
      { id: 'sandstone', cx: '.49', cy: '.62', r: '.63' },
      stop(0, '#ffdc8c'),
      stop(0.74, '#ffbb67'),
      stop(1, '#f39b53'),
    ),
    node(
      'radialGradient',
      { id: 'glow' },
      stop(0, '#fff15d', 0.89),
      stop(0.4, '#ffac21', 0.63),
      stop(1, '#ff792e', 0),
    ),
    node(
      'linearGradient',
      { id: 'beam', x2: '0', y2: '1' },
      stop(0, '#ffe7a4', 0),
      stop(0.57, '#fff9a1', 0.24),
      stop(1, '#ffd338', 0.5),
    ),
    node(
      'linearGradient',
      { id: 'day', x2: '0', y2: '1' },
      stop(0.2, '#6fc8d3'),
      stop(0.68, '#d4efda'),
      stop(1, '#ffefb5'),
    ),
  )
}

// Above the wall, a glimpse of the sun and the olive from the gallery model.
function daylight() {
  return node(
    'g',
    { 'clip-path': 'url(#opening)' },
    rect(244, 50, 185, 174, 'url(#day)'),
    move(
      [321, 113],
      scale(
        0.76,
        0.76,
        Array.from({ length: 16 }, (_, i) => turn(22.5 * i, stroke('M0 -20 V-24', '#fff1b9', 1.7))),
        circle([0, 0], 16.7, '#ffe988'),
        circle([0, 0], 14.6, '#fff6bd'),
      ),
    ),
    path('M279 152 Q297 142 311 145 L335 149 C350 148 363 133 392 138 L430 153 V203 H267Z', '#7bb9b4'),
    path('M259 156 Q283 146 311 153 Q337 161 381 154 L409 144 V220 H252Z', '#407f83'),
    path('M276 178 Q315 158 352 157 Q392 155 419 147 L417 208 L280 212Z', '#9ab65f'),
    path('M276 184 Q309 161 364 163 Q406 166 437 138 V238 H249Z', '#415f59'),
    move(
      [100, 36.5],
      scale(
        0.73,
        0.77,
        path(
          'M346 167 Q362 154 359 141 L344 130 L346 128 L358 134 L357 123 L360 123 L363 135 Q374 128 377 117 L380 117 Q380 131 365 141 Q366 154 364 161 L370 165Z',
          '#4d4740',
        ),
        path(
          'M333 123 Q330 116 340 113 Q339 104 350 105 Q358 95 367 102 Q382 94 386 112 Q396 114 390 124 Q383 132 370 126 Q365 131 358 127 Q351 132 346 128 Q336 130 333 123Z',
          '#337769',
        ),
        path(
          'M333 123 Q329 115 340 111 Q339 103 349 104 Q358 94 367 100 Q379 95 385 108 Q376 107 374 112 Q369 110 366 115 Q359 112 355 118 Q348 116 344 123 Q337 119 333 123Z',
          '#7eaa54',
        ),
        path(
          'M340 111 Q338 102 349 103 Q358 94 367 100 Q378 95 383 104 Q374 101 370 107 Q362 103 358 110 Q351 108 346 113Z',
          '#c2ce62',
        ),
      ),
    ),
  )
}
export function cave() {
  return group(
    'cave',
    rect(0, 0, 440, 440, near),
    path(
      'M-30 101 Q41 22 114 26 Q156 -3 219 7 L307 16 Q369 48 394 84 L431 145 L450 247 L409 348 L114 381 L-20 274Z',
      dark,
    ),
    move([3, -10], daylight()),
    // A cool reflected edge separates the far side of the entrance.
    path(
      'M275 157 Q284 128 293 120 L301 93 Q316 57 351 55 L363 58 Q335 61 322 72 Q311 81 306 102 L297 125 Q282 141 275 157Z',
      '#486269',
    ),
    path('M383 69 L409 91 L440 210 L409 204 L400 164 L388 145 L391 126 L384 103 L370 94 L364 71Z', '#2d3346'),
    path('M382 96 L392 118 L389 142 L402 157 L428 195 L396 183 L391 159 L382 141 L387 122Z', '#445460'),
    path(
      'M277 183 L278 158 L305 151 L330 153 L347 159 L369 161 L390 147 L412 146 L425 171 L462 177 L455 341 L244 369Z',
      near,
    ),
    path('M346 169 L376 165 L391 148 L413 143 L425 151 L419 161 L392 180 L393 207 L372 213Z', dark),
    path('M384 168 L398 149 L413 145 L403 156 L394 166Z', '#574052'),
    path('M411 211 L436 186 L448 186 L450 266 L402 313 L361 336 L383 294 L382 245Z', dark),
    path('M378 278 L399 244 L426 220 L440 216 L431 223 L407 249 L395 273 L375 296Z', '#512a3d'),
    // Curved beds of rock wrapping around the firelit wall.
    path(
      'M-34 121 Q23 53 86 53 L122 28 Q153 25 164 11 L231 10 L250 30 Q278 36 301 80 L290 114 L280 138 Q264 165 277 191 L263 233 L233 278 L218 331 L-1 364Z',
      wine,
    ),
    path(
      'M-14 129 L36 83 L63 79 L96 49 Q133 36 165 38 Q191 16 233 32 L251 41 Q283 48 289 90 Q262 124 267 155 Q248 171 263 217 L246 259 Q235 272 225 307 L94 322 L-22 296Z',
      umber,
    ),
    path(
      'M-17 160 Q27 99 61 98 L94 68 Q112 54 154 49 L176 39 Q210 34 247 55 Q267 63 275 92 L261 119 Q255 140 258 154 L245 186 Q253 209 248 231 L232 253 L222 294 L117 321 L-21 275Z',
      '#af4539',
    ),
    path(
      'M15 171 Q27 123 68 113 L99 80 Q137 57 166 57 Q183 44 218 54 L249 74 Q269 86 253 124 Q248 138 252 156 Q239 172 240 187 Q249 215 214 245 L198 264 L134 312 L-18 272Z',
      '#dd673d',
    ),
    path(
      'M27 166 L63 136 Q73 100 112 85 Q145 63 173 66 Q201 52 227 70 Q246 78 247 103 L240 149 Q243 172 229 181 L233 208 Q221 221 179 238 L141 260 L46 305 L15 259Z',
      '#f28a45',
    ),
    path(
      'M36 199 Q62 175 76 134 Q91 104 114 99 Q126 78 160 78 Q201 61 222 81 Q240 99 232 127 Q224 157 227 181 L220 218 Q205 236 165 246 L138 289 L62 294 L20 253Z',
      'url(#sandstone)',
    ),
    // The cave roof overhangs both worlds.
    path(
      'M-24 -8 H470 L452 162 L412 116 L393 119 L379 93 Q364 76 347 68 L320 64 L296 73 L278 62 Q266 63 254 49 Q236 28 214 32 L188 26 L160 39 Q145 46 121 40 L104 46 L76 72 L74 86 L58 87 L41 117 L0 127Z',
      dark,
    ),
    path(
      'M-8 7 L433 -20 L457 119 L407 93 L373 69 L341 56 L316 55 L296 61 L272 50 L248 28 L221 22 L183 15 L148 25 L126 24 L88 49 L65 66 L58 79 L21 110 L-17 92Z',
      near,
    ),
    path('M72 82 L82 63 L111 40 L128 35 L152 34 L173 29 L157 39 L120 43 L107 48Z', '#683040'),
    path('M205 32 Q222 24 241 34 L254 48 L234 38Z', '#813640'),
    path('M-9 140 L35 112 L48 115 L73 94 L64 131 L53 146 L50 167 L27 196 L30 221 L7 274 L-33 274Z', wine),
    path('M49 119 L51 140 L35 157 L29 185 L-10 206 L-14 185 L22 154Z', '#613042'),
    path('M96 69 L110 57 L138 49 L123 57Z', '#d5583d'),
    path('M270 93 L261 78 L241 61 L257 68Z', '#94383a'),
    path('M50 178 L71 144 L67 159 L55 177Z', '#ffab53'),
    path('M57 192 L74 170 L78 155 L83 141 L82 169Z', '#ffb45a'),
    path('M32 213 L45 209 L39 216 L25 220Z', '#ff9550'),
    path('M-18 144 L22 116 L56 102 L40 136 L35 149 L16 171 L19 193 L8 210 L12 237 L-9 268Z', dark),
  )
}
// Two levels keep the small, solid pot and the fire distinct.
export function steps() {
  return group(
    'steps',
    path(
      'M-5 247 L23 230 L46 246 L56 263 L86 275 L149 289 L180 304 L216 312 L270 297 L276 451 L-16 453Z',
      wine,
    ),
    path('M-12 258 L31 244 L47 282 L88 295 L109 318 L189 340 L245 312 L225 456 L-22 455Z', dark),
    path('M28 302 L78 283 L127 288 L157 293 L171 301 L169 311 L154 318 L151 336 L72 349Z', '#9b3a34'),
    path('M44 295 L80 284 L121 286 L151 290 L169 300 L149 305 L123 304 L95 308 L68 304Z', '#ff9e4b'),
    path('M92 308 L123 304 L149 305 L169 300 L165 307 L135 313 L118 312 L103 315Z', '#f36b37'),
    path('M151 315 L172 310 L164 326 L145 343 L116 338 L143 327Z', '#5b2939'),
    oval(pot.x + 8, 297, 22, 3.3, '#ad4430'),
    path('M-10 343 L39 318 L76 326 L110 332 L136 329 L168 342 L190 342 L230 349 L229 453 L-18 453Z', dark),
    path(
      'M-20 364 L34 344 L74 337 L111 336 L147 343 L161 356 L195 366 L201 383 L243 395 L245 460 L-10 459Z',
      near,
    ),
    path('M32 355 L66 342 L110 340 L146 348 L161 361 L186 374 L117 393 L91 382Z', '#7b3035'),
    path('M39 344 L74 334 L91 333 L122 338 L146 348 L166 357 L147 364 L113 364 L92 371 L50 367Z', '#ca5030'),
    path('M98 377 L139 372 L157 365 L143 375 L130 380Z', '#58243a'),
    path('M132 388 L154 376 L166 374 L178 381 L194 392 L165 396Z', '#4a2438'),
    path('M132 388 L154 376 L166 374 L153 383Z', '#904038'),
    path('M44 288 L31 273 L22 275 L17 290 L4 295 L32 315 L58 313 L68 302Z', wine),
    path('M1 268 L26 285 L31 299 L52 307 L56 324 L19 343 L-13 306Z', dark),
    path('M52 285 Q54 279 67 276 L76 284 L81 291 L60 295 L47 294Z', '#ac4231'),
    path('M52 284 L63 276 L67 276 L72 281 L61 282 L54 289Z', '#ff9a4a'),
  )
}
export function beam(t) {
  const { light, x, y } = hearth(t)
  return group(
    'light',
    fade(0.57 + 0.32 * light, move([x, y], path('M-11 1 L-44 -168 Q2 -294 160 -245 L7 0Z', 'url(#beam)'))),
  )
}
export function firelight(t) {
  const { light, x, y } = hearth(t)
  return group(
    'illumination',
    move(
      [x, y],
      scale(
        0.94 + 0.09 * light,
        0.95 + 0.08 * light,
        fade(0.63 + 0.32 * light, oval(0, -27, 102, 98, 'url(#glow)')),
        fade(0.72, oval(0, 16, 51, 8, '#ffb13f')),
      ),
    ),
  )
}

export function bowl() {
  return group(
    'brazier',
    oval(99, 357, 43, 5, '#a33522'),
    path('M73 355 L80 342 H104 L111 355 L115 357 Q90 361 69 357Z', near),
    path('M55 332 H128 Q126 353 91 353 Q62 353 55 332Z', '#532133'),
    path('M61 333 H91 Q88 346 106 349 Q70 354 61 333Z', '#853335'),
    stroke('M67 342 Q91 347 118 342 M75 354 H94', '#eb7334', 2.6),
    rect(53, 330, 78, 8, near, 4),
    rect(53, 329, 78, 5, '#f19136', 2.5),
    rect(57, 329, 48, 3.5, '#ffe781', 1.75),
  )
}
function lick(t, phase, x, width, height, fill, lean) {
  // A curl travels upwards, so the tip follows the base of the flame.
  const turn = 2 * Math.PI * (cycle(t, 1.5) + phase)
  const drift = (s) => Math.sin(turn * 2 - s) + 0.37 * Math.sin(3 * turn - s) + 0.23 * Math.sin(turn - s)
  const [a, b, c] = [0, 1.5, 3.1].map((s) => +(drift(s) * 0.21 * width).toFixed(1))
  const h = Math.round(height * (1 + 0.13 * Math.sin(turn) + 0.095 * Math.cos(3 * turn)))
  return move(
    [x, 0],
    path(
      [
        'M',
        -width * 0.8,
        0,
        'C',
        -width * 1.27,
        -h * 0.26,
        -width * 0.7 + a,
        -h * 0.47,
        lean * 0.57 + b - width * 0.39,
        -h * 0.57,
        'Q',
        lean + b + width * 0.19,
        -h * 0.77,
        lean + c,
        -h,
        'C',
        lean + c + width * 0.95,
        -h * 0.78,
        width * 0.2 + b,
        -h * 0.64,
        width * 0.76 + a,
        -h * 0.38,
        'Q',
        width * 1.15,
        -h * 0.16,
        width * 0.86,
        0,
        'Z',
      ].join(' '),
      fill,
    ),
  )
}
export function flame(t) {
  return group(
    'flames',
    move(
      [91, 345],
      lick(t, 0.2, 12, 17, 32, '#f44b21', 9),
      lick(t, 0.43, -13, 16, 43, '#f44b21', -15),
      lick(t, 0.76, -3, 21, 59, '#ff7625', -9),
      lick(t, 0, -7, 14, 47, '#ffc337', -3),
      lick(t, 0.17, 9, 12, 28, '#ffb52c', 2),
      lick(t, 0.53, 0, 13, 28, '#fff197', 2),
    ),
  )
}
export function embers(t) {
  return group(
    'embers',
    Array.from({ length: 8 }, (_, i) => {
      const u = cycle(t + ((i * 7) % 8) * 0.375, 3)
      const alpha = Math.max(0, Math.min(1, u * 12, (0.85 - u) * 4))
      const x = 72 + ((i * 11) % 33) + 13 * Math.sin(7 * u + i * 2) * u - 23 * u
      return fade(
        alpha,
        move(
          [x, 333 - u * (92 + i * 11)],
          turn(
            30 * Math.sin(u * 9 + i),
            oval(0, 0, 1 + (i % 3) * 0.21, 1.9 + (i % 3) * 0.56, i % 2 ? '#ffe57e' : '#ffb637'),
          ),
        ),
      )
    }),
  )
}
