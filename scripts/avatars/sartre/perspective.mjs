import { radians } from './motion.mjs'

// Screen coordinates at the front wall. Every room uses the same camera.
export const doorway = { left: 65, right: 215, top: 96, bottom: 324 }
export const eye = [103, 184]
export const depth = 530
export const reduction = 0.51

// A leaf rotates into the room around its right jamb. x and y are drawn
// on its closed surface. Positive offset brings hardware toward the viewer.
export function project(angle) {
  const { right } = doorway
  const c = Math.cos(angle * radians),
    s = Math.sin(angle * radians)
  return (x, y, offset = 0) => {
    const u = right - x
    const z = u * s - offset * c
    const ratio = depth / (depth + z)
    return [eye[0] + ratio * (right - u * c - offset * s - eye[0]), eye[1] + ratio * (y - eye[1])]
  }
}
