import type { Face } from './rig';

// How the camera's picture differs from a clean render. The 3D layers are
// graded with these values so they sit in the same photograph as the person.
export type Look = {
  gain: number;                     // exposure, in linear light
  tint: [number, number, number];   // white balance, in linear light
  black: number;                    // display levels the camera reaches
  white: number;
  blur: number;                     // softness, in pixels
  grain: number;                    // luma noise, as a display-space sigma
  chroma: number;                   // colour noise
  size: number;                     // 1 for per-pixel noise, 2 for blotchy noise
};

export const neutral: Look = { gain: 1, tint: [1, 1, 1], black: 0, white: 1, blur: 0, grain: 0, chroma: 0, size: 1 };

const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value));
const linear = Array.from({ length: 256 }, (_, i) => {
  const c = i / 255;
  return c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4;
});

// Exposure, white balance and levels from a small copy of the whole frame.
// Auto exposure and the gray-world guess are both fooled by a dark or a
// coloured wall, so apply them at reduced strength within narrow limits.
export function tone(pixels: ArrayLike<number>): Pick<Look, 'gain' | 'tint' | 'black' | 'white'> {
  const count = pixels.length / 4;
  const sum = [0, 0, 0];
  const lumas = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const r = pixels[i * 4], g = pixels[i * 4 + 1], b = pixels[i * 4 + 2];
    sum[0] += linear[r];
    sum[1] += linear[g];
    sum[2] += linear[b];
    lumas[i] = (.299 * r + .587 * g + .114 * b) / 255;
  }
  lumas.sort();
  const at = (fraction: number) => lumas[Math.min(count - 1, Math.floor(fraction * count))];
  const mean = (sum[0] + sum[1] + sum[2]) / 3 || 1;
  const tint = sum.map(channel => clamp(1 + .5 * (channel / mean - 1), .85, 1.15));
  // Changing the colour shouldn't also change the brightness.
  const weight = .2126 * tint[0] + .7152 * tint[1] + .0722 * tint[2];
  const middle = linear[Math.round(at(.5) * 255)];
  return {
    gain: clamp(Math.sqrt(middle / .18), .6, 1.15),
    tint: [tint[0] / weight, tint[1] / weight, tint[2] / weight],
    black: Math.min(at(.02), .06),
    white: Math.max(at(.98), .9),
  };
}

function halve(source: Float32Array, width: number, height: number) {
  const w = width >> 1, h = height >> 1;
  const result = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = 2 * y * width + 2 * x;
      result[y * w + x] = (source[i] + source[i + 1] + source[i + width] + source[i + width + 1]) / 4;
    }
  }
  return result;
}

// Immerkær's estimate: a Laplacian difference cancels smooth image content
// and leaves the noise. Texture still inflates it, so trust the flattest
// blocks, and skip clipped ones whose noise the sensor has cut off.
function noise(source: Float32Array, luma: Float32Array, width: number, height: number) {
  const block = 16;
  const found: number[] = [];
  for (let top = 0; top + block <= height; top += block) {
    for (let left = 0; left + block <= width; left += block) {
      let total = 0, level = 0;
      for (let y = top + 1; y < top + block - 1; y++) {
        for (let x = left + 1; x < left + block - 1; x++) {
          const i = y * width + x;
          level += luma[i];
          total += Math.abs(4 * source[i] - 2 * (source[i - 1] + source[i + 1] + source[i - width] + source[i + width]) +
            source[i - width - 1] + source[i - width + 1] + source[i + width - 1] + source[i + width + 1]);
        }
      }
      const samples = (block - 2) ** 2;
      level /= samples;
      if (level > .04 && level < .96) found.push(Math.sqrt(Math.PI / 2) * total / (6 * samples));
    }
  }
  found.sort((a, b) => a - b);
  return found.length ? found[Math.floor(.15 * found.length)] : 0;
}

// Blur a sharp picture again and its neighbouring pixels change a lot. A soft
// one hardly changes. Returns 0 for crisp detail and 1 for none (Crété et al.).
function softness(luma: Float32Array, width: number, height: number) {
  let worst = 0;
  for (const step of [1, width]) {
    let before = 0, kept = 0;
    const across = step === 1 ? width : height;
    const lines = step === 1 ? height : width;
    const line = step === 1 ? width : 1;
    for (let j = 0; j < lines; j++) {
      const at = (i: number) => luma[j * line + clamp(i, 0, across - 1) * step];
      const blurred = (i: number) => {
        let total = 0;
        for (let k = -4; k <= 4; k++) total += at(i + k);
        return total / 9;
      };
      let last = blurred(0);
      for (let i = 1; i < across; i++) {
        const next = blurred(i);
        const change = Math.abs(at(i) - at(i - 1));
        before += change;
        kept += Math.max(0, change - Math.abs(next - last));
        last = next;
      }
    }
    // A featureless crop says nothing about focus.
    if (before / (across * lines) < .004) continue;
    worst = Math.max(worst, 1 - kept / before);
  }
  return worst;
}

// Softness and grain from an unscaled crop around the face, where focus and
// motion blur are the same as on the mask that covers it.
export function texture(pixels: ArrayLike<number>, width: number, height: number): Pick<Look, 'blur' | 'grain' | 'chroma' | 'size'> {
  const luma = new Float32Array(width * height);
  const red = new Float32Array(width * height);
  const blue = new Float32Array(width * height);
  for (let i = 0; i < luma.length; i++) {
    const r = pixels[i * 4] / 255, g = pixels[i * 4 + 1] / 255, b = pixels[i * 4 + 2] / 255;
    luma[i] = .299 * r + .587 * g + .114 * b;
    red[i] = r - luma[i];
    blue[i] = b - luma[i];
  }
  const w = width >> 1, h = height >> 1;
  const coarseLuma = halve(luma, width, height);
  const fine = noise(luma, luma, width, height);
  const coarse = noise(coarseLuma, coarseLuma, w, h);
  // Averaging 2 × 2 pixels halves independent noise. A phone's noise reduction
  // leaves larger blotches, which survive it and which the fine estimate misses.
  const spread = fine > .002 ? coarse / fine : .5;
  const colour = (noise(halve(red, width, height), coarseLuma, w, h) + noise(halve(blue, width, height), coarseLuma, w, h)) / 2;
  const soft = softness(luma, width, height);
  return {
    blur: soft ? clamp(.4 + 4 * (soft - .3), .4, 2) : .6,
    grain: clamp(Math.max(fine, 1.5 * coarse) - .002, 0, .05),
    chroma: clamp(colour - .0015, 0, .03),
    size: clamp(1 + 2 * (spread - .5), 1, 2),
  };
}

type Reading = Partial<Look> | null;

// Canvas readback is slow, so keep both samples tiny and CPU-backed.
function sampler() {
  const crop = 128;
  let whole: CanvasRenderingContext2D | null | undefined;
  let detail: CanvasRenderingContext2D | null | undefined;
  const context = (size: number) => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    return canvas.getContext('2d', { willReadFrequently: true });
  };
  return (frame: ImageBitmap, face: Face | null): Reading => {
    try {
      whole ??= context(32);
      detail ??= context(crop);
      if (!whole || !detail) return null;
      whole.drawImage(frame, 0, 0, 32, 32);
      const reading = tone(whole.getImageData(0, 0, 32, 32).data);
      if (frame.width < crop || frame.height < crop) return reading;
      // Landmarks are fractions of the unmirrored frame, measured from its top left.
      const eyes: { x: number; y: number }[] = face?.eyes.length ? face.eyes : [{ x: .5, y: .5 }];
      const x = eyes.reduce((sum, p) => sum + p.x, 0) / eyes.length * frame.width;
      const y = eyes.reduce((sum, p) => sum + p.y, 0) / eyes.length * frame.height;
      const left = Math.round(clamp(x - crop / 2, 0, frame.width - crop));
      const top = Math.round(clamp(y - crop / 2, 0, frame.height - crop));
      detail.drawImage(frame, left, top, crop, crop, 0, 0, crop, crop);
      return { ...reading, ...texture(detail.getImageData(0, 0, crop, crop).data, crop, crop) };
    } catch {
      return null;
    }
  };
}

// Measure a few times a second and ease towards each reading, so the grade
// follows a change of light without flickering from frame to frame.
export function createLook(strength = 1, read: (frame: ImageBitmap, face: Face | null) => Reading = sampler()) {
  let current: Look | undefined;
  let measured = -Infinity;
  let output = neutral;

  function update(frame: ImageBitmap, face: Face | null, now = performance.now()) {
    const elapsed = now - measured;
    if (elapsed < 250) return output;
    const reading = read(frame, face);
    if (!reading) return output;
    measured = now;
    const target = { ...(current ?? neutral), ...reading };
    // Start from the first reading. Also start again after a long pause.
    const ease = current && elapsed < 2000 ? 1 - Math.exp(-elapsed / 1000) : 1;
    const from = current ?? target;
    const mix = (a: number, b: number) => a + (b - a) * ease;
    current = {
      gain: mix(from.gain, target.gain),
      tint: [mix(from.tint[0], target.tint[0]), mix(from.tint[1], target.tint[1]), mix(from.tint[2], target.tint[2])],
      black: mix(from.black, target.black),
      white: mix(from.white, target.white),
      blur: mix(from.blur, target.blur),
      grain: mix(from.grain, target.grain),
      chroma: mix(from.chroma, target.chroma),
      size: mix(from.size, target.size),
    };
    const scaled = (value: number, rest: number) => rest + (value - rest) * strength;
    output = {
      gain: Math.max(0, scaled(current.gain, 1)),
      tint: [scaled(current.tint[0], 1), scaled(current.tint[1], 1), scaled(current.tint[2], 1)],
      black: clamp(scaled(current.black, 0), 0, .3),
      white: clamp(scaled(current.white, 1), .7, 1),
      blur: current.blur * strength,
      grain: current.grain * strength,
      chroma: current.chroma * strength,
      size: current.size,
    };
    return output;
  }

  return {
    update,
    reset() {
      current = undefined;
      measured = -Infinity;
      output = neutral;
    },
  };
}
