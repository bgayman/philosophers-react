import { shape, angle, distance, lerp, abs, clamp, sin, PI, ease, diff } from './geometry.mjs'
import { node, group, move, turn, scale, path, stroke, circle, fade } from '../svg.mjs'

// Black-figure clay, with the highlights incised in the surface of the pot.
export const ink = '#1c1822',
  shadow = '#28212d',
  bronze = '#bc7246',
  gold = '#eda963',
  flax = '#ffd694'
const hair = '#211a22',
  wrap = '#2f2128'
const line = (d, w = 1.1, c = gold) => stroke(d, c, w)

// The silhouette is the profile of the actual gallery head. A few curls,
// the brow, and the bridge of the nose are exaggerated for small screens.
function profile() {
  return group(
    null,
    path(shape.Head.d, ink),
    path(
      'M19-15 Q21-14 21-12 L24.1-6.9 Q24-5.6 20.7-5.8 L21-4 Q22.6-1.8 20.4-.7 Q21.4 2.3 19.2 5.6 Q17 9.4 14.2 7.4 L9 6 L6.8-11Z',
      ink,
    ),
    path(
      'M-13-10 C-13-16-8-14-7-18 Q-5-25 0-25 C1-32 9-29 12-30 Q26-30 22-15 C17-19 9-17 7-10 Q4-4-3-4 Q-19 2-13-10Z',
      hair,
    ),
  )
}
// Project the visible landmarks using the same yaw as the shoulders.
// There is one pair of eyes throughout, including the three-quarter views.
function head(p) {
  const f = p.facing,
    front = p.front
  const side = ease((abs(f) - 0.62) / 0.36)
  const a = (p.torso * 0.55 + p.nod) * (1 - front * 0.72)
  const skull = path(
    'M-12-6 C-12-11-17-10-15-17 Q-16-28-7-29 Q-4-31 1-30 Q12-31 14-24 Q17-20 14-16 Q17-11 12-7 L10 1 Q7 6 0 7 Q-10 6-12-6Z',
    ink,
  )
  const cut = profile()
  const jaw = path('M-10-13 Q-11-8-9-2 Q-9 3-5 4 Q-3 7 1 7 Q7 7 8 2 L10-6 L10-16Z', ink)
  return group(
    'head',
    move(
      diff(p.head, p.hip),
      turn(
        a,
        scale(
          1.105,
          1.105,
          move([6 * f, -3.5 * side], scale(1 - 0.3 * side, 1 - 0.26 * side, skull)),
          move([13.2 * f, 0], scale(1 - 0.44 * f * f, 1, jaw)),
          ...[1, -1].map((s) => {
            const k = ease(s * f)
            return scale(s, 1, move([1 - k, -8 * (1 - k)], scale(0.1 + 0.9 * k, 0.26 + 0.74 * k, cut)))
          }),
          // The tip travels across the face on the same arc as the brow.
          path(
            tween(
              'M-1-12 L1-12 L1-6 L-1-6Z',
              f > 0 ? 'M16-12 L20-12 L24-6.6 L16-6Z' : 'M-20-12 L-16-12 L-16-6 L-24-6.6Z',
              abs(f),
            ),
            ink,
          ),
          ...[1, -1].map((s) => faceSide(s, f, front)),
          group(
            'nose',
            move(
              [22 * f, 0],
              fade(
                1 - ease((abs(f) - 0.42) / 0.29),
                line(
                  tween('M-.5-11 L-1-7 H1', f > 0 ? 'M-2-11 L.9-7 H-2' : 'M2-11 L-.9-7 H2', abs(f)),
                  1.04,
                  bronze,
                ),
              ),
            ),
          ),
          move([18.75 * f, -3.05], scale(1 + 0.66 * front, 1, line('M-2.02 0 Q-.4-1.3 2.02 0', 1.08, gold))),
        ),
      ),
    ),
  )
}
function faceSide(s, f, front) {
  // Work on the screen-left half, then reflect the other half.
  const k = s * f
  const near = k > 0
  const amount = abs(k)
  const curl = tween(
    'M0-26 C-4-24-6-23-9-23 Q-11-23-12-21 M0-22 C-4-19-7-20-10-19 Q-12-18-12-17',
    near
      ? 'M13-27 C2-27 1-19-3-16 Q-8-13-12-10 M13-23 C5-23 4-14-1-10 Q-5-7-12-6'
      : 'M-13-27 C-16-27-17-27-19-26 Q-20-25-21-24 M-13-23 C-14-23-16-23-18-22 Q-19-22-20-21',
    amount,
  )
  const eyeX = 17.65 * k - 5.1 * front
  const visibility = ease((k + 0.68) / 0.23)
  const jawX = 13.2 * k
  return scale(
    s,
    1,
    scale(1 - 0.088 * ease((amount - 0.25) / 0.38) * (1 - ease((amount - 0.74) / 0.2)), 1, line(curl, 1.15)),
    fade(
      ease((k - 0.63) / 0.35),
      move(
        [-3 * (1 - k), 0],
        line('M-4-18 C1-21 3-31 13-28 M-9-4 C-2-5 0-6 4-13 Q10-22 18-19', 0.83, bronze),
      ),
    ),
    fade(
      ease((k - 0.06) / 0.43),
      move([7.5 * k - 10.6 * front, -10], line('M1.5 1 Q2.5-4-1.5-1 Q-3.5 2 .5 4', 1.04, bronze)),
    ),
    fade(
      visibility,
      move(
        [eyeX, -10 - 0.4 * front],
        scale(
          0.52 + 0.48 * visibility,
          1,
          line('M-3.65-3.3 Q-1.65-4.1 1.85-2.6', 1.42),
          circle([0, 0], 1.28, flax),
        ),
      ),
    ),
    fade(ease((k + 0.48) / 0.38), move([jawX, 0], line('M-8-2 Q-8 1-5 3 M-3 1 Q-3 3-1.8 4.5', 1.04, bronze))),
    fade(ease((k - 0.34) / 0.55), move([jawX, 0], line('M-10-4 Q-10 4-1 6.5 M2 2 Q2 4 4.2 4', 0.91, bronze))),
  )
}

function torso(p) {
  const f = p.facing
  const side = (s) => {
    const k = s * f
    const y = -63 + 4.8 * p.front ** 2
    const x = [
      13,
      11,
      12 + 2 * k,
      16 + 7 * k + 3 * p.front,
      17 + 9 * k + 6 * p.front,
      15 + 11 * k + 6 * p.front,
      11 + 9 * k + 12 * p.front,
      8 + 9 * k + 13 * p.front,
      7 + 14.3 * k,
    ]
    return scale(
      s,
      1,
      path(
        'M-1 3 L' +
          x[0] +
          ' 3 Q' +
          x[1] +
          ' -13 ' +
          x[2] +
          ' -22 C' +
          x[3] +
          ' -35 ' +
          x[4] +
          ' -36 ' +
          x[5] +
          ' -47 Q' +
          x[6] +
          ' ' +
          (y + 1) +
          ' ' +
          x[7] +
          ' ' +
          y +
          ' L' +
          x[8] +
          ' -68 L' +
          (14.3 * k - 1) +
          ' -68Z',
        ink,
      ),
    )
  }
  return group(
    'body',
    turn(
      p.torso,
      side(1),
      side(-1),
      ...[1, -1].map((s) =>
        fade(
          ease((f * s - 0.38) / 0.52),
          scale(
            s,
            1,
            line('M-3-52 C-6-39-1-36 4-33 M-7-33 Q-4-26 5-26 M-6-23 Q2-21 3-16', 1.22, bronze),
            line('M3-37 Q3-30 10-30 M7-36 Q10-33 14-34 M10-27 Q7-24 8-20 M-4-48 Q-3-53-1-55', 1.06, gold),
          ),
        ),
      ),
      // Follow the sternum across the chest. Each pectoral turns out of
      // sight on the far side instead of showing two sets of rib lines.
      move(
        [17.7 * f, 0],
        ...[1, -1].map((s) =>
          scale(
            s,
            1,
            fade(
              ease((s * f + 0.89) / 0.46),
              line(
                tween('M-2-44 Q-8-41-14-45', f * s > 0 ? 'M3-40 Q-7-38-14-47' : 'M-1-44 Q-4-43-7-44', abs(f)),
                1.25,
                bronze,
              ),
            ),
          ),
        ),
      ),
      move(
        [13 * f, 0],
        fade(
          1 - ease((abs(f) - 0.28) / 0.34),
          line('M-10-53 Q-6-53-2-51 M2-51 Q6-53 10-53 M-5-36 H5 M-4-28 H4', 1.16, bronze),
        ),
      ),
    ),
  )
}
function robe(p) {
  const flutter = sin(p.step * PI) * 4 + p.gait * 6 - 1.7 * p.load
  const f = p.facing,
    spread = p.front * p.front
  // The apron is tied at the front of the pelvis. Carry it between the
  // two profiles, revealing the pleats on both sides at the middle.
  const panels = [1, -1].map((s) => {
    const visible = ease((s * f + 1) / 2)
    const width = 0.47 + 0.53 * visible + 0.2 * spread
    const height = 0.68 + 0.32 * visible + 0.12 * spread
    return {
      shape: scale(s * width, height, path(shape.Waist.d, wrap)),
      folds: fade(
        ease(visible * 2),
        scale(
          s * width,
          height,
          path('M-22 9 Q-17 18-5 15 L3 21 Q-1 25-8 21 L-18 25 L-23 20Z', ink),
          line('M-20 1 Q-12 12 4 1 M-21 7 Q-15 17-3 11 L4 9 M-22 13 Q-16 22-7 17 L2 15', 1.28, bronze),
        ),
      ),
    }
  })
  return group(
    'waist',
    turn(
      flutter,
      panels.map((p) => p.shape),
      panels.map((p) => p.folds),
      group(
        'apron',
        move(
          [6.5 * f, 0],
          turn(
            4.6 * (1 - f),
            move(
              [-6.5, 0],
              path('M-3-6 L14-6 L16 16 Q11 23 4 25 Q-2 23-2 16Z', ink),
              line('M-3-5 Q-1 14 1 21 M1-4 Q2 14 6 22 M6-4 Q8 12 10 20 M11-5 Q14 8 14 17', 1.15, gold),
            ),
          ),
        ),
      ),
      scale(
        1 + 0.105 * spread,
        1,
        path('M-21-6 Q-18-17-10-15 Q3-13 15-16 Q22-12 21-5 Q21-2 12-3 Q-2-5-15-2 Q-22-1-21-6Z', ink),
        line('M-17-11 C-12-17 6-9 16-13 M-20-8 C-10-5 2-12 18-9 M-20-5 C-8-1-3-9 19-5', 1.44, gold),
      ),
    ),
  )
}

// Clean arcs follow the muscle groups between the measured joints.
// The two capsule ends overlap so a deep bend cannot open a seam.
function jointed({ a, m, b }, hip, upper, lower, tip) {
  const first = angle(a, m),
    second = angle(m, b)
  const u = distance(a, m),
    v = distance(m, b)
  return move(
    diff(a, hip),
    turn(
      first,
      scale(u / upper[0], 1, upper.slice(1)),
      move([u, 0], turn(second - first, scale(v / lower[0], 1, lower.slice(1)), move([v, 0], tip(second)))),
    ),
  )
}
// Change the shading on each physical limb as it passes the camera.
function limb(id, pose, side, art) {
  const amount = ease(0.5 + (side === 'Near' ? 1 : -1) * 0.92 * pose.facing)
  const mix = (a, b) =>
    'rgb(' +
    [1, 3, 5]
      .map((i) => Math.round(lerp(parseInt(a.slice(i, i + 2), 16), parseInt(b.slice(i, i + 2), 16), amount)))
      .join(',') +
    ')'
  return node('g', { id, fill: mix(shadow, ink), color: mix(bronze, gold) }, art)
}
function arm(a, p) {
  const fill = 'inherit',
    glint = 'currentColor'
  return limb(
    a.side + '-arm',
    p,
    a.side,
    jointed(
      a,
      p.hip,
      [
        36,
        path('M-8 1 C-9-7-2-11 7-9 C20-8 23-4 35-5 Q42-3 40 2 Q39 5 34 5 C27 5 20 10 13 8 Q-6 10-8 1Z', fill),
        line('M-5-3 Q-1-12 12-7 Q18-5 24-5 M7 5 Q20 11 31 3', 1.25, glint),
      ],
      [
        35,
        path('M-4 1 Q-6-4 1-5 C12-9 21-5 34-3 Q39-1 35 3 C24 3 13 8 4 5 Q-2 5-4 1Z', fill),
        line('M3-3 Q11-6 23-3 M-1 2 Q5 5 15 3 L27 1', 1.01, glint),
      ],
      () => hand(a),
    ),
  )
}
// The palm faces the rock during the push. The thumb is on the inside
// of each grip. Bend the fingers together as the wrist comes away.
function hand(a) {
  const far = a.side === 'Far'
  const tone = 'currentColor'
  const fill = 'inherit'
  const rest = ease(a.relax / 0.61)
  const thumb =
    'M-3.8-1.4 C-4.7-3.1-7-4.85-7.2-7.9 Q-7.4-9.4-6.2-9.2 C-5.2-9-5.1-7.1-3.3-6.9 L-3.8-13.8 Q-3.9-15.8-2.8-15.9 Q-1.7-15.9-1.4-14.2 L-.55-10.2 L-.42-16.4 Q-.33-17.8.75-17.7 Q1.75-17.6 1.74-16.1 L1.78-10.3 L2.64-15.1 Q3-16.5 4-16.2 Q4.95-15.9 4.67-14.2 L3.95-9.45 L5.47-12.6 Q6.05-13.9 7-13.4 Q7.85-12.9 7.25-11.45 L4.8-5.8 Q4.3-3.8 4-2.5 Q3.6-.25 3.2.46 L2.87.93'
  const loose =
    'M-3.46-.65 C-3.6-3-5.1-6.3-4.25-8.3 Q-3.8-9.7-2.6-10.2 C-1.7-11-1-10-1.5-8.7 L-1.6-10.7 Q-1.05-13.1.2-13.2 Q1.15-13.5 1.62-12.8 L1.78-12.5 L2.2-13.6 Q2.75-14.2 3.5-13.7 Q4.36-13.4 4.36-12.8 L4.36-12.26 L4.9-12.46 Q5.64-12.45 5.86-11.5 Q6.2-10.8 5.91-10.25 L5.88-10.15 L6.05-10.1 Q6.84-10.05 6.78-8.9 Q6.91-8.2 6.33-7.1 L4.18-3.65 Q3.9-3.15 3.82-2.74 Q3.4-1.43 3.4-.7 L3.31 0'
  return turn(
    a.wrist,
    circle([0, 0], 3.02, fill),
    scale(
      (far ? -1 : 1) * (far ? 0.69 + 0.08 * rest : 0.88 - 0.046 * rest),
      far ? 0.92 : 0.97,
      path(tween(thumb, loose, rest), fill, {
        stroke: tone,
        'stroke-width': 0.84,
        'stroke-linecap': 'round',
        'stroke-linejoin': 'round',
      }),
      line(
        tween(
          'M-3.28-6.9 Q-1.75-5.8-1.5-3.5 M-.55-10.2 L-.17-8.3 M1.78-10.3 L1.7-7.7 M3.95-9.45 L3.58-7.97',
          'M-1.5-8.7 Q-1.9-7.45-1.74-6.3 M1.78-12.5 L1.12-10.67 M4.36-12.26 L3.5-10.14 M5.88-10.15 L5.08-8.4',
          rest,
        ),
        0.78,
        tone,
      ),
    ),
  )
}
function tween(d, e, u) {
  const numbers = /-?(?:\d*\.)?\d+/g
  const to = e.match(numbers)
  let j = 0
  return d
    .replace(numbers, (x) => ' ' + Number(lerp(Number(x), Number(to[j++]), u).toFixed(2)) + ' ')
    .replace(/ +/g, ' ')
}

function foot(l, fill, v) {
  const dir = l.dir
  const shoe = path(
    'M-3.4-4 L3.2-4 Q5.2.2 10 1.1 Q13 1.7 16 1.6 Q20 1.6 20 4.1 Q19 6.9 14 6.8 L-2 6.9 Q-7 6.9-5 1Z',
    fill,
  )
  return turn(
    l.pitch - v,
    path('M-4-3 Q0-6 4-3 L5 2 Q6 7 1 7 L-3 7 Q-7 7-5 2Z', fill),
    ...[1, -1].map((s) =>
      scale(
        s * (0.24 + 0.76 * clamp(s * dir)),
        1,
        shoe,
        line('M-2-1 Q-3 2-2 3 M3-1 Q6 2 12 3', 1.02, bronze),
      ),
    ),
  )
}
function leg(l, p) {
  const fill = 'inherit',
    glint = 'currentColor'
  return limb(
    l.side + '-leg',
    p,
    l.side,
    jointed(
      l,
      p.hip,
      [
        50,
        path('M-9-2 Q-7-12 5-12 C29-14 36-6 49-6 Q58-5 56 3 Q54 7 48 6 C37 6 13 15 2 11 Q-9 9-9-2Z', fill),
        line('M14-8 Q21-12 37-5 L44-4 M21 7 C32 6 34-1 45 1', 1.3, glint),
      ],
      [
        48,
        path('M-4-3 Q-1-8 7-5 C19-6 29-2 48-3 L49 3 Q34 4 25 7 C14 10 11 5 2 6 Q-6 6-4-3Z', fill),
        line('M0-3 Q4-5 6-2 M11 4 C20 10 28 2 40 2 M9-2 Q17-3 27 0', 1.08, glint),
      ],
      (v) => foot(l, fill, v),
    ),
  )
}
export function figure(p) {
  // Keep each limb on its own anatomical side. In the original uphill
  // profile the right arm is in front. Downhill the left arm takes its place.
  // WebKit can leave a frozen copy when a <use> refers to a group
  // containing other <use> elements. Outline each layer directly.
  const copy = (id) => node('use', { 'xlink:href': '#' + id })
  const layer = (id, k) => fade(k, copy(id))
  const outline = node(
    'g',
    { stroke: '#e3a367', 'stroke-width': 2.4, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' },
    ['Far-leg', 'Near-leg', 'Far-arm', 'Near-arm', 'body', 'waist', 'head'].map(copy),
  )
  return group(
    'sisyphus',
    move(
      p.hip,
      outline,
      leg(p.legs[0], p),
      leg(p.legs[1], p),
      layer('Far-leg', ease(0.5 - 2 * p.facing)),
      arm(p.arms[0], p),
      arm(p.arms[1], p),
      torso(p),
      robe(p),
      head(p),
      layer('Near-arm', ease((0.43 + p.facing) / 0.2)),
      layer('Far-arm', ease((0.43 - p.facing) / 0.2)),
    ),
  )
}
