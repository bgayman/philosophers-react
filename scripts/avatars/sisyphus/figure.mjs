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
  const cut = group(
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
  const marks = group(
    null,
    line(
      'M-12-10 C-8-15-5-11-2-17 S6-28 14-27 Q19-27 21-24 M-12-6 C-7-10-4-5 1-15 Q7-25 15-23 Q19-23 20-21',
      1.16,
    ),
    line('M-4-18 C1-21 3-31 13-28 M-9-4 C-2-5 0-6 4-13 Q10-22 18-19', 0.83, bronze),
    line('M9-9 Q10-14 6-11 Q4-8 8-6 M6-2 Q6 2 10 3 M11 1 Q11 4 14 5 M16 2 Q16 4 18 4', 1.02, bronze),
    line('M14-13.3 Q16-14.1 19.5-12.6', 1.42),
    circle([17.65, -10], 1.28, flax),
    line('M16.8-3.1 Q18-4.4 20.8-3.1', 1.08, gold),
    line('M3-4 Q3 4 12 6.5', 0.9, bronze),
  )
  return { cut, marks }
}
function frontHead() {
  return group(
    null,
    ...[-1, 1].map((s) =>
      scale(
        s,
        1,
        line('M.1-25 Q5-22 11-22 M0-22 Q4-18 12-18 M2-13 Q6-15 9-14 M1-4 L6-3', 1.2),
        circle([5, -10.4], 1.28, flax),
        line('M4 1 L3 4 M8-3 L7 0', 1, bronze),
      ),
    ),
    line('M-.5-11 L-1-7 H1', 0.96, bronze),
  )
}
function head(p) {
  const f = p.gaze
  const a = p.torso * 0.55 + p.nod
  const { cut, marks } = profile()
  const face = ease((abs(f) - 0.28) / 0.52)
  // The skull retains its volume as the profile rotates away.
  const skull = path(
    'M-12-6 C-12-11-18-9-14-16 Q-18-29-7-29 Q-4-32 1-30 Q12-31 14-25 Q17-21 14-16 Q18-11 12-7 L10 1 Q7 6 0 7 Q-10 6-12-6Z',
    ink,
  )
  return group(
    'head',
    move(
      diff(p.head, p.hip),
      turn(
        a,
        scale(
          1.105,
          1.105,
          move([8 * f, -4 * f * f], scale(1 - 0.32 * f * f, 1 - 0.3 * f * f, skull)),
          ...[1, -1].map((s) => {
            const k = ease(s * f)
            return scale(s, 1, move([1 - k, -8 * (1 - k)], scale(0.1 + 0.9 * k, 0.26 + 0.74 * k, cut)))
          }),
          move([9 * f, 0], fade(1 - face, frontHead())),
          ...[1, -1].map((s) =>
            fade(
              s * f > 0 ? face : 0,
              scale(
                s,
                1,
                move([-5 * (1 - face), -1 * (1 - face)], scale(0.77 + 0.23 * face, 0.9 + 0.1 * face, marks)),
              ),
            ),
          ),
        ),
      ),
    ),
  )
}

function torso(p) {
  const f = p.facing
  const side = (s) => {
    const k = s * f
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
          ' -62 ' +
          x[7] +
          ' -63 L' +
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
          ease((f * s - 0.25) / 0.7),
          scale(
            s,
            1,
            line(
              'M-3-52 C-6-39-1-36 4-33 M4-47 C7-40 15-38 21-40 M-7-33 Q-4-26 5-26 M-6-23 Q2-21 3-16',
              1.22,
              bronze,
            ),
            line('M3-37 Q3-30 10-30 M7-36 Q10-33 14-34 M10-27 Q7-24 8-20 M-4-48 Q-3-53-1-55', 1.06, gold),
          ),
        ),
      ),
      fade(p.front ** 4, line('M-13-45 Q-9-41-2-44 M2-44 Q10-41 13-45 M-5-36 H5 M-4-28 H4', 1.2, bronze)),
    ),
  )
}
function robe(p) {
  const flutter = sin(p.step * PI) * 4 + p.gait * 6 - 1.7 * p.load
  return group(
    'waist',
    turn(
      flutter,
      path(shape.Waist.d, wrap),
      path('M-22 9 Q-17 18-5 15 L3 21 Q-1 25-8 21 L-18 25 L-23 20Z', ink),
      line('M-20 1 Q-12 12 4 1 M-21 7 Q-15 17-3 11 L4 9 M-22 13 Q-16 22-7 17 L2 15', 1.28, bronze),
      path('M-3-6 L14-6 L16 16 Q11 23 4 25 Q-2 23-2 16Z', ink),
      line('M-3-5 Q-1 14 1 21 M1-4 Q2 14 6 22 M6-4 Q8 12 10 20 M11-5 Q14 8 14 17', 1.15, gold),
      path('M-21-6 Q-18-17-10-15 Q3-13 15-16 Q22-12 21-5 Q21-2 12-3 Q-2-5-15-2 Q-22-1-21-6Z', ink),
      line('M-17-11 C-12-17 6-9 16-13 M-20-8 C-10-5 2-12 18-9 M-20-5 C-8-1-3-9 19-5', 1.44, gold),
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
function arm(a, p) {
  const far = a.side === 'Far',
    fill = far ? shadow : ink,
    glint = far ? bronze : gold
  return group(
    a.side + '-arm',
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
  const tone = far ? '#d18c54' : gold
  const fill = far ? shadow : ink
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
  const far = l.side === 'Far',
    fill = far ? shadow : ink,
    glint = far ? bronze : gold
  return group(
    l.side + '-leg',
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
  return group(
    'sisyphus',
    move(
      p.hip,
      leg(p.legs[0], p),
      arm(p.arms[0], p),
      leg(p.legs[1], p),
      torso(p),
      robe(p),
      head(p),
      arm(p.arms[1], p),
    ),
  )
}
