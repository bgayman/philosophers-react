import {
  bind,
  max,
  min,
  PI,
  sin,
  cos,
  ground,
  slope,
  rad,
  lerp,
  ease,
  clamp,
  arc,
  add,
  at,
  angle,
  distance,
  chain,
  stoneAt,
} from './geometry.mjs'

export const seconds = 16
export const endPush = 7.72
export const summit = 8.16
const crest = 339,
  acceleration = 124
export const rejoin = 15.82
const start = 0.5,
  stride = 1.55,
  finish = start + 4 * stride,
  climb = 300
const sidestep = 8
// The same pivot drives both steps, pelvis, chest and skull. Near and Far
// name the original rig joints, not the side visible after a half-turn.
export const turns = [
  [8.08, 8.68, 9.28],
  [14.02, 14.64, 15.26],
]
function pivot(t, [a, mid, b]) {
  const u = clamp(t < mid ? (0.5 * (t - a)) / (mid - a) : 0.5 + (0.5 * (t - mid)) / (b - mid))
  // Accelerate and ease out over the first and last fifths of the turn.
  return u < 0.2 ? (u * u) / 0.32 : u > 0.8 ? 1 - (1 - u) ** 2 / 0.32 : (u - 0.1) / 0.8
}
function orientation(t) {
  const turn = pivot(t, turns[0]) - pivot(t, turns[1])
  return { turn, facing: cos(PI * turn), front: sin(PI * turn) }
}
const returnAt = 9.68,
  pace = 0.71,
  home = returnAt + 6 * pace
const wave = (x) => sin(x * 2 * PI)

function cubic(t, t0, t1, a, b, va = 0, vb = 0) {
  const u = clamp((t - t0) / (t1 - t0))
  return lerp(a, b, ease(u)) + (t1 - t0) * u * (u - 1) * ((u - 1) * va + u * vb)
}
function channel(t, list) {
  for (let i = 2; i < list.length; i += 2)
    if (t < list[i]) return cubic(t, list[i - 2], list[i], list[i - 1], list[i + 1])
  return list.at(-1)
}
const rollX = (t) => crest - acceleration * (t - summit) ** 2
const rollV = (t) => -2 * acceleration * (t - summit)
export function run(t) {
  const s = 4 * clamp((t - start) / (4 * stride))
  const advance = (climb / 4) * (s - 0.133 * wave(s))
  if (t < start) return cubic(t, 0, start, 0, -1.9)
  if (t < finish) return advance - 1.9 * (1 - ease(s))
  if (t < 7.29) return cubic(t, finish, 7.29, climb, 296)
  if (t < endPush) return cubic(t, 7.29, endPush, 296, rollX(endPush), 0, rollV(endPush))
  if (t < 9.62) return rollX(t)
  if (t < 10.05) return cubic(t, 9.62, 10.05, rollX(9.62), -8, rollV(9.62), 0)
  return channel(t, [10.05, -8, 10.36, 1.2, 10.69, 0, seconds, 0])
}

// Each step stores the next footprint on the hillside. The other foot stays put.
// He steps toward the viewer to let the boulder roll down the far lane.
function footprints(side) {
  const first = bind[side + 'LegEnd'][0] - bind.Stone[0],
    near = side === 'Near'
  const poses = [[0, 0, first, 0, 0]]
  for (let n = near ? 0 : 1; n < 4; n += 2) {
    const s = start + stride * n
    poses.push([s - 0.05, s + stride * 0.93, n === 3 ? first + climb : -159.1 + (n + 1) * 75 + 42, 0, 23])
  }
  const [begin, face, exit] = turns[0]
  poses.push(near ? [face, exit, 114, sidestep, 8] : [begin, face, 164, sidestep, 10])
  for (let n = near ? 1 : 0; n < 6; n += 2) {
    const s = returnAt + n * pace
    poses.push([s, s + 0.95 * pace, 114 - (n + 1) * 50, sidestep, 14])
  }
  const [enter, center, finish] = turns[1]
  poses.push(near ? [center, finish, first, 0, 8] : [enter, center, first, 0, 10])
  return poses
}
const steps = { Near: footprints('Near'), Far: footprints('Far') }
// Lower his weight ahead of the deeper downhill steps. The left and
// right strides have slightly different reaches in this projected rig.
const landings = Array.from({ length: 6 }, (_, i) => {
  const x = 114 - (i + 1) * 50
  const drop = ground(x) - ground(x + 30)
  return max(0, drop - (i % 2 ? 10.3 : 6.1))
})
function lowerForLanding(phase) {
  return landings.reduce((v, h, i) => v + h * arc((phase - i - 0.36) / 1.14), 0)
}

function foot(side, t, turn, front) {
  const frames = steps[side]
  let [, , x, lane] = frames[0]
  // A slight toe-out in front view. The supporting foot pivots on its heel.
  const dir = cos(PI * turn + (side === 'Near' ? 1 : -1) * 0.2 * front)
  let lift = 0,
    tip = 0
  for (const [a, b, end, y, h] of frames.slice(1)) {
    if (t < a) break
    const phase = clamp((t - a) / (b - a))
    const u = ease(phase)
    x = lerp(x, end, u)
    lane = lerp(lane, y, u)
    lift = h * arc(phase)
    tip = 11 * wave(phase) * sin(PI * phase)
  }
  // Pitch the sole against its own patch, with the toe uphill on the climb.
  const pitch = slope(x + dir * 6 + 2, 10) + dir * tip
  const c = cos(pitch * rad),
    s = sin(pitch * rad)
  const pads = [-3 * dir, 6 * dir, 16 * dir]
  const bottom = min(...pads.map((u) => ground(x + u * c - 6.8 * s) - u * s - 6.8 * c))
  const ankle = [x, bottom + lane - lift + 0.15]
  return { ankle, dir, pitch, lift, lane }
}
const sides = ['Far', 'Near']
const lengthOf = (k) =>
  distance(bind[k + 'Upper'], bind[k + 'Lower']) + distance(bind[k + 'Lower'], bind[k + 'End'])
const smoothMin = (a, b, h = 0.8) => min(a, b) - h * Math.log1p(Math.exp(-Math.abs(a - b) / h))

export function pose(time) {
  const t = time === seconds ? 0 : time
  const key = (...v) => channel(t, v)
  const segment = (a, b) => ease((t - a) / (b - a))
  const step = 4 * clamp((t - start) / (stride * 4))
  const cycle = 6 * clamp((t - returnAt) / (pace * 6))
  const ramp = (u) => u * u * (2 - u)
  const down = cycle < 0.5 ? 0.5 * ramp(cycle * 2) : cycle > 5.5 ? 6 - 0.5 * ramp((6 - cycle) * 2) : cycle
  const load = arc(step % 1),
    gait = sin(PI * down)
  const { turn, facing, front } = orientation(t)
  const relax = segment(endPush, 8.93) - segment(14.81, rejoin)
  const distanceUp = run(t)
  const stone = stoneAt(distanceUp)
  const feet = sides.map((side) => foot(side, t, turn, front))
  let x = distanceUp - bind.Stone[0] + 1.6 - 9 * load + wave(step)
  if (t >= finish) x = key(finish, 142.5, 7.29, 137.2, 7.78, 146.6, 8.65, 138, returnAt, 140)
  if (t >= returnAt) x = 140 - 50 * (down - 0.018 * wave(down))
  if (t >= home) x = key(home, -160, 14.4, -165, 15.05, -164, 15.74, -155.9, 16, -157.5)
  const lane = sidestep * (segment(turns[0][0], turns[0][2]) - segment(turns[1][0], turns[1][2]))
  const height =
    key(
      0,
      86.95,
      0.49,
      81,
      1.1,
      86.95,
      finish,
      86.95,
      7.29,
      78,
      7.82,
      89,
      8.6,
      91,
      9.15,
      92,
      home,
      92,
      14.7,
      91,
      15.38,
      84,
      16,
      86.95,
    ) +
    5.2 * load +
    3.7 * gait * gait -
    lowerForLanding(down)
  const roots = sides.map((s, i) => bind[s + 'LegUpper'][0] * facing + (i ? -1 : 1) * 8.8 * front)
  let above = height - lane
  feet.forEach(({ ankle: [fx, fy] }, i) => {
    const dx = fx - x - roots[i]
    const reach = lengthOf(sides[i] + 'Leg') - 0.48
    above = smoothMin(above, ground(x) - fy + Math.sqrt(max(0, reach * reach - dx * dx)))
  })
  const hip = [x, ground(x) - above]
  const legs = sides.map((s, i) => {
    const thigh = add(hip, [roots[i], 0])
    const bend = -feet[i].dir
    return { ...feet[i], ...chain(s + 'Leg', thigh, feet[i].ankle, bend), side: s }
  })

  const lean =
    key(
      0,
      1.3,
      0.54,
      11,
      1.26,
      3,
      finish,
      3,
      7.29,
      14,
      7.77,
      18,
      8.19,
      -2,
      8.86,
      2,
      9.48,
      9,
      10.02,
      12,
      11,
      6,
      home,
      6,
      14.56,
      -2,
      15.13,
      -9,
      15.83,
      2,
      16,
      1.3,
    ) +
    load * 6.5
  const shoulders = (a) =>
    sides.map((s, i) => {
      const [u, v] = bind[s + 'ArmUpper']
      const shoulderY = lerp(v - (i ? 0 : 1.5) * (1 - relax), -51.6, front * front)
      return at(
        hip,
        facing * (u + (i ? 8.8 : -0.1) * (1 - relax)) + (i ? -1 : 1) * 18.2 * front,
        shoulderY,
        a,
      )
    })
  // The far hand catches the rim. The near one sits on the visible face
  // of the stone, projected a little to the right of that silhouette.
  const palms = sides.map((s, i) => {
    const level = max(-10, min(10, -0.56 * (stone.center[1] - hip[1] + 57)))
    const py = level + (i ? 6.2 : -7.1) + 0.5 * wave(step + 0.4 * i)
    const edge = stone.left(py - 4)
    const tangent = Math.atan2(stone.left(py - 15) - stone.left(py + 3), 18) / rad
    return { wrist: add(stone.center, [edge + (i ? 12.2 : 1.05), py]), slant: 7 + 0.84 * tangent }
  })
  // Meet the rim with both palms, leaning out when the rock presents
  // a shallower facet. Keep a small bend in the arms under load.
  let torso = lean
  if (t <= endPush || t >= rejoin) {
    for (let n = 0; n < 7; n++) {
      const short = max(
        ...shoulders(torso).map((a, i) => distance(a, palms[i].wrist) - lengthOf(sides[i] + 'Arm') + 0.8),
      )
      if (n === 0) torso -= smoothMin(0, -short, 1)
      else torso += max(0, short * 0.85)
    }
  }
  const contact = relax > 0 && relax < 1 ? pose(t < 10 ? endPush : rejoin) : null
  if (contact) torso += (contact.torso - contact.lean) * (1 - relax)
  const head = at(hip, 14.3 * facing, -63.1 - 2.75 * front * front, torso)
  const nod =
    key(
      0,
      0,
      0.56,
      6,
      1.5,
      0,
      6.68,
      -6,
      7.26,
      10,
      7.86,
      -13,
      8.5,
      -1,
      9.3,
      -10,
      10.18,
      -23,
      11.25,
      -18,
      home,
      -16,
      14.38,
      2,
      15.28,
      -8,
      16,
      0,
    ) +
    load * 6 +
    2.1 * gait
  const arms = shoulders(torso).map((a, i) => {
    const side = sides[i]
    const k = side + 'Arm'
    const bent = chain(k, a, palms[i].wrist, 1)
    const stepSwing = sin(PI * (down + 0.43)) * max(0, min(1, down, 6 - down))
    const upAngle = 90 + facing * (12 + (i ? 1 : -1) * 20 * stepSwing) + (i ? 1 : -1) * 9 * front
    const lowAngle = upAngle - facing * (15 + 3 * stepSwing) - (i ? 1 : -1) * 5 * front
    const up = at(a, bent.u, 0, upAngle),
      end = at(up, bent.v, 0, lowAngle)
    const rest = 86 + facing * (i ? -8 : 8) - 6 * stepSwing
    if (relax >= 1) return { a, m: up, b: end, u: bent.u, v: bent.v, side, relax, wrist: rest }
    if (relax <= 0) return { ...bent, side, relax, wrist: palms[i].slant - angle(bent.m, bent.b) }
    // Follow the weight for the first instant of release, then let
    // the arms settle at the sides before the walk down.
    const hand = contact.arms[i]
    // The nearer wrist lowers a beat first, leaving the left hand clear.
    const release = relax + (i ? 0.078 : -0.078) * arc(relax)
    const ang = lerp(angle(hand.a, hand.m), upAngle, release)
    const fore = lerp(angle(hand.m, hand.b), lowAngle, release)
    const m = at(a, bent.u, 0, ang)
    const wrist = lerp(hand.wrist, rest, ease(Math.sqrt(release)))
    return { a, m, b: at(m, bent.v, 0, fore), u: bent.u, v: bent.v, side, relax: release, wrist }
  })
  return {
    t,
    stone,
    hip,
    head,
    lean,
    torso,
    nod,
    arms,
    legs,
    front,
    facing,
    load,
    gait,
    relax,
    turn,
    lane,
    distanceUp,
    down,
    step,
  }
}
