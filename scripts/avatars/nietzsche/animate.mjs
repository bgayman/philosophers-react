import { node, num } from './svg.mjs'

// Convert poses into a single script-free SVG, playable even in <img>.
// Tuple components (e.g. x and y) share one keyframe timeline.
const numbers = /-?(?:\d*\.)?\d+(?:e[-+]?\d+)?/gi
const round = (v, digits) => String(+v.toFixed(digits))

// Remove a sample only when interpolation stays within the given error
// bound for every component. Preserve the exact end of the loop.
function simplify(samples, tolerance) {
  const result = [0]
  function split(i, j) {
    let worst = tolerance,
      pick = -1
    const a = samples[i],
      b = samples[j]
    for (let k = i + 1; k < j; k++) {
      const u = (k - i) / (j - i)
      for (let n = 0; n < a.length; n++) {
        const error = Math.abs(samples[k][n] - a[n] - (b[n] - a[n]) * u)
        if (error > worst) {
          pick = k
          worst = error
        }
      }
    }
    if (pick >= 0) {
      split(i, pick)
      result.push(pick)
      split(pick, j)
    }
  }
  split(0, samples.length - 1)
  result.push(samples.length - 1)
  return result
}

function track(name, values, seconds) {
  const kind = name === 'transform' ? values[0].split('(')[0] : ''
  const precise = kind === 'scale' || name === 'opacity'
  const tolerance = precise ? 0.002 : kind === 'rotate' ? 0.089 : 0.102
  const pattern = values[0].replace(numbers, '#')
  const samples = values.map((v) => {
    if (v.replace(numbers, '#') !== pattern) throw new Error('Changing SVG commands: ' + v)
    return v.match(numbers).map(Number)
  })

  // Keep rotation continuous when an angle crosses the ±180° boundary.
  if (kind === 'rotate') {
    for (let i = 1; i < samples.length; i++) {
      samples[i][0] -= 360 * Math.round((samples[i][0] - samples[i - 1][0]) / 360)
    }
  }
  const last = samples.length - 1
  const keep = simplify(samples, tolerance)
  if (keep.length === 2 && values[0] === values[last]) return null
  const packed = keep.map((i) => {
    const data = samples[i].map((v) => round(v, precise ? 4 : 2))
    if (kind) return data.join(' ')
    let n = 0
    return pattern.replace(/#/g, () => data[n++])
  })
  return node(kind ? 'animateTransform' : 'animate', {
    attributeName: name,
    ...(kind ? { type: kind } : {}),
    dur: seconds + 's',
    repeatCount: 'indefinite',
    keyTimes: keep.map((i) => round(i / last, 6)).join(';'),
    values: packed.join(';'),
  })
}

function merge(tree, frames, seconds) {
  if (typeof tree === 'string') {
    if (frames.some((x) => x !== tree)) throw new Error('Only attributes can animate')
    return tree
  }
  if (frames.some((x) => x.tag !== tree.tag || x.children.length !== tree.children.length)) {
    throw new Error('The scene tree must stay stable between frames')
  }
  const tracks = []
  for (const name of Object.keys(tree.attrs)) {
    const data = frames.map((f) => num(f.attrs[name]))
    if (data.every((d) => d === data[0])) continue
    const animation = track(name, data, seconds)
    if (animation) tracks.push(animation)
  }
  const children = tree.children.map((child, i) =>
    merge(
      child,
      frames.map((f) => f.children[i]),
      seconds,
    ),
  )
  return node(tree.tag, tree.attrs, ...tracks, ...children)
}

export function animate(draw, seconds, poster, rate = 30) {
  const count = Math.round(seconds * rate)
  const frames = Array.from({ length: count + 1 }, (_, i) => draw((i * seconds) / count))
  return merge(draw(poster), frames, seconds)
}
