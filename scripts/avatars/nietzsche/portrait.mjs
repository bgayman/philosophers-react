import { node, group, rect, circle, path, move, scale, pivot } from './svg.mjs'

// Coordinates and flat colours traced from Friedrich-Nietzsche-Ill@3x.png.
// The reference is 750 px square. Its centre line is x=378, the eyes sit at y=396.
const blue = '#355476',
  skin = '#fac0ad',
  ear = '#f8a88d',
  coral = '#f58e6e'
const pupil = '#5d1e0f',
  coat = '#3a3a3c',
  shirt = '#f3f3f4',
  collar = '#e7e8e9'
const oval = (cx, cy, rx, ry, fill) => node('ellipse', { cx, cy, rx, ry, fill })
export const position = [342.5, 220]
export const size = 0.479

function jacket() {
  return group(
    'jacket',
    path('M210 881 V739 C210 668 257 604 324 591 L433 591 C500 604 546 668 546 739 V881Z', coat),
    path('M211 739 C211 675 252 615 304 598 C252 626 222 680 211 739Z', '#ac8ca4'),
    path('M339 650 H417 V881 H339Z', shirt),
    path('M321 522 H435 V603 L378 653 L321 603Z', skin),
    path('M321 522 H435 V573 Q378 580 321 573Z', ear),
    path('M308 573 L321 576 V595 Z M448 573 L435 576 V595Z', '#818285'),
    path('M304 598 L275 639 L305 648 L286 663 L339 757 V681Z', '#505063'),
    path('M452 598 L481 639 L451 648 L470 663 L417 757 V681Z', '#444352'),
    path('M305 693 L347 651 L378 653 L409 651 L444 693 L417 720 L375 678 L333 720Z', '#000'),
    path('M307 573 L378 653 L353 687 L297 624Z M449 573 L378 653 L403 687 L459 624Z', collar),
    path('M307 573 L378 653 L307 582 L297 624Z M449 573 L378 653 L449 582 L459 624Z', '#fff7f1'),
  )
}
function head() {
  return group(
    'portrait',
    path(
      'M231 214 H522 V457 Q531 463 534 471 Q527 488 501 492 H253 Q226 488 219 471 Q222 463 231 457Z',
      blue,
    ),
    oval(245, 406.5, 20, 40.5, ear),
    oval(508, 406.5, 20, 40.5, ear),
    path(
      'M249 297 Q249 240 297 213 H459 Q507 240 507 297 V456 C507 505 472 544 432 554 H324 C284 544 249 505 249 456Z',
      skin,
    ),
    path(
      'M485 239 Q507 260 507 297 V456 C507 505 472 544 432 554 C475 534 492 498 492 453 V308 Q492 268 472 242Z',
      '#f8af96',
    ),
    path('M249 304 Q249 277 255 260 Q276 274 316 277 L351 277 Q289 296 253 274Z', '#f9b395'),
    path(
      'M207 210 C235 161 278 138 318 138 C348 138 376 150 397 170 C411 165 424 162 441 162 C482 162 516 185 531 211 Q519 234 494 248 C463 264 427 264 400 254 C366 283 301 293 254 267 Q216 245 207 210Z',
      blue,
    ),
    // A narrow reflected edge and a single broad sweep pick out the original parting.
    path(
      'M207 210 C235 161 278 138 318 138 Q357 138 385 161 C353 142 321 143 296 150 Q242 162 207 210Z',
      '#9a90b6',
    ),
    path(
      'M220 214 C248 168 289 153 320 154 Q349 155 373 171 Q332 159 302 171 C268 180 247 203 220 214Z',
      '#496c91',
    ),
    path('M400 172 Q466 143 519 196 Q462 153 400 172Z', '#7792b5'),
    path(
      'M247 248 Q310 291 400 244 Q448 264 497 242 L494 248 C463 264 427 264 400 254 C366 283 301 293 254 267Z',
      '#304e70',
    ),
  )
}

function nose() {
  return group(
    'nose',
    oval(343.5, 438, 10.5, 15, coral),
    oval(412.5, 438, 10.5, 15, coral),
    path(
      'M378 351 C395 351 414 403 414 433 C414 452 397 465 378 465 C359 465 342 452 342 433 C342 403 361 351 378 351Z',
      coral,
    ),
  )
}

// The crown of each half follows the underside of the nose. Only the outer
// whiskers lift. The centre, the notch and the two nostrils never move apart.
function moustache(twitch) {
  const l = 11 * twitch,
    r = 8 * twitch
  return group(
    'moustache',
    path(
      'M378 466 Q362 466 350 452 Q344 457 337 450 C314 457 295 ' +
        (475 - l) +
        ' 291 ' +
        (504 - l) +
        ' C322 ' +
        (522 - l) +
        ' 360 ' +
        (510 - l * 0.4) +
        ' 378 478 C396 ' +
        (510 - r * 0.4) +
        ' 434 ' +
        (522 - r) +
        ' 465 ' +
        (504 - r) +
        ' C461 ' +
        (475 - r) +
        ' 442 457 419 450 Q412 457 406 452 Q394 466 378 466Z',
      blue,
    ),
  )
}

export function features(p) {
  const look = 1 - p.gaze
  return group(
    'head',
    head(),
    move([0, -18 * p.brow], pivot([321, 355.5], -4 * p.brow, rect(285, 336, 72, 39, blue, 19.5))),
    move([0, -21 * p.brow], pivot([435, 355.5], 4 * p.brow, rect(399, 336, 72, 39, blue, 19.5))),
    move([-9.2 * look, 11.5 * look], circle([321, 396], 15, pupil), circle([435, 396], 15, pupil)),
    move([-3 * look, 1.5 * look], nose(), moustache(p.twitch)),
  )
}

export function nietzsche(p) {
  const bend = 1 - p.upright
  return group(
    'nietzsche',
    move(
      position,
      scale(
        size,
        size,
        move([-378, -396], jacket(), move([0, 5 * bend], pivot([378, 531], -5.25 * bend, features(p)))),
      ),
    ),
  )
}
