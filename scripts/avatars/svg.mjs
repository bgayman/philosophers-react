// Small SVG vocabulary shared by the still and the animation.
// The scene tree stays stable between frames. Only attributes change.
export const num = (v) => (typeof v === 'number' ? String(+v.toFixed(4)) : v)
export const xy = (...v) => v.map(num).join(' ')
export const node = (tag, attrs, ...children) => ({ tag, attrs, children: children.flat() })
export const group = (id, ...children) => node('g', id ? { id } : {}, ...children)
const transform = (name, v, children) => node('g', { transform: name + '(' + xy(...v) + ')' }, ...children)
export const move = (p, ...children) => transform('translate', p, children)
export const turn = (a, ...children) => transform('rotate', [a], children)
export const scale = (x, y, ...children) => transform('scale', [x, y], children)
export const pivot = (p, a, ...children) => transform('rotate', [a, ...p], children)
export const fade = (opacity, ...children) => node('g', { opacity }, ...children)
export const path = (d, fill, attrs = {}) => node('path', { d, fill, ...attrs })
export const stroke = (d, color, width, attrs) =>
  path(d, 'none', {
    stroke: color,
    'stroke-width': width,
    'stroke-linecap': 'round',
    'stroke-linejoin': 'round',
    ...attrs,
  })
export const circle = ([cx, cy], r, fill) => node('circle', { cx, cy, r, fill })
export const rect = (x, y, width, height, fill, rx = 0) => node('rect', { x, y, width, height, rx, fill })

export function xml(tree, indent = '') {
  if (typeof tree === 'string') return indent + tree
  const { tag, attrs, children } = tree
  let start = indent + '<' + tag
  for (const [name, value] of Object.entries(attrs)) {
    start += ' ' + name + '="' + num(value) + '"'
  }
  if (!children.length) return start + '/>'
  return start + '>\n' + children.map((x) => xml(x, indent + '  ')).join('\n') + '\n' + indent + '</' + tag + '>'
}
