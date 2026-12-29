// All cues run on the same 12-second clock. Each segment eases to a stop.
export const duration = 12
export const stillTime = 8
export const loop = (time) => ((time % duration) + duration) % duration
export const smooth = (u) => u * u * (3 - 2 * u)
export function cue(t, ...keys) {
  if (t <= keys[0]) return keys[1]
  for (let i = 2; i < keys.length; i += 2) {
    if (t < keys[i]) {
      const u = smooth((t - keys[i - 2]) / (keys[i] - keys[i - 2]))
      return keys[i - 1] + (keys[i + 1] - keys[i - 1]) * u
    }
  }
  return keys.at(-1)
}
export function beat(time) {
  const t = loop(time)
  return {
    t,
    // The darkness looks up at him. The pause before he follows its gaze matters.
    open: cue(t, 3, 0, 4.43, 1, 8.78, 1, 8.96, 0, 9.06, 0, 9.33, 1, 10.05, 1, 11.29, 0),
    toUs: cue(t, 6.08, 0, 6.81, 1, 11.34, 1, 11.86, 0),
    gaze: cue(t, 6.99, 0, 7.43, 1, 10.49, 1, 10.96, 0),
    upright: cue(t, 7.13, 0, 7.93, 1, 10.62, 1, 11.66, 0),
    brow: cue(t, 4.52, 0, 4.92, 1, 5.36, 0.73, 6.74, 0.73, 7.55, 0.44, 10.23, 0.44, 11.13, 0),
    twitch: cue(t, 5.2, 0, 5.47, 1, 5.51, 1, 5.72, -0.22, 5.89, 0.07, 6.04, 0),
  }
}
