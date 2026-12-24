import { createLook, neutral, texture, tone } from './look';

// A repeatable picture: Gaussian noise and optional stripes, as 8-bit RGBA.
function picture(size: number, value: (x: number, y: number) => number, sigma = 0, blotch = 1) {
  let state = 12345;
  const random = () => (state = (state * 1664525 + 1013904223) >>> 0) / 2 ** 32;
  const normal = () => Math.sqrt(-2 * Math.log(random() + 1e-9)) * Math.cos(2 * Math.PI * random());
  const cells = Array.from({ length: size * size }, normal);
  const pixels = new Uint8ClampedArray(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const grain = cells[Math.floor(y / blotch) * size + Math.floor(x / blotch)];
      pixels.fill(255 * (value(x, y) + sigma * grain), (y * size + x) * 4, (y * size + x) * 4 + 3);
      pixels[(y * size + x) * 4 + 3] = 255;
    }
  }
  return pixels;
}

const flat = () => .5;
const stripes = (x: number) => Math.floor(x / 8) % 2 ? .7 : .3;
const ramp = (x: number) => .5 + .2 * Math.sin(x / 10);

test('grain follows the noise in flat areas and ignores a clean or textured picture', () => {
  expect(texture(picture(128, flat, .03), 128, 128).grain).toBeGreaterThan(.022);
  expect(texture(picture(128, flat, .03), 128, 128).grain).toBeLessThan(.034);
  expect(texture(picture(128, flat, .01), 128, 128).grain).toBeLessThan(.012);
  expect(texture(picture(128, flat), 128, 128).grain).toBe(0);
  expect(texture(picture(128, stripes), 128, 128).grain).toBe(0);
  // Gray noise has no colour in it.
  expect(texture(picture(128, flat, .03), 128, 128).chroma).toBe(0);
});

test('blotchy noise from a phone camera asks for larger grain than per-pixel noise', () => {
  expect(texture(picture(128, flat, .03), 128, 128).size).toBeLessThan(1.2);
  const blotchy = texture(picture(128, flat, .03, 2), 128, 128);
  expect(blotchy.size).toBeGreaterThan(1.6);
  expect(blotchy.grain).toBeGreaterThan(.02);
});

test('a soft picture gets more blur than a sharp one, within limits', () => {
  const sharp = texture(picture(128, stripes), 128, 128).blur;
  const soft = texture(picture(128, ramp), 128, 128).blur;
  expect(sharp).toBeGreaterThanOrEqual(.4);
  expect(soft).toBeGreaterThan(sharp + .5);
  expect(soft).toBeLessThanOrEqual(2);
  // Nothing to judge focus by.
  expect(texture(picture(128, flat), 128, 128).blur).toBeCloseTo(.6);
});

test('exposure and white balance stay close to neutral in dim or coloured light', () => {
  const gray = tone(picture(32, () => .46));
  expect(gray.gain).toBeCloseTo(1, 1);
  expect(gray.tint[0]).toBeCloseTo(1);
  expect(gray.black).toBeLessThanOrEqual(.06);
  expect(gray.white).toBeGreaterThanOrEqual(.9);
  expect(tone(picture(32, () => .05)).gain).toBeCloseTo(.6);
  expect(tone(picture(32, () => .95)).gain).toBeCloseTo(1.15);

  const warm = picture(32, flat);
  for (let i = 0; i < warm.length; i += 4) {
    warm[i] = 200;
    warm[i + 2] = 60;
  }
  const { tint } = tone(warm);
  expect(tint[0]).toBeGreaterThan(tint[1]);
  expect(tint[1]).toBeGreaterThan(tint[2]);
  expect(tint[0] / tint[2]).toBeLessThan(1.15 / .85 + .001);
  expect(.2126 * tint[0] + .7152 * tint[1] + .0722 * tint[2]).toBeCloseTo(1);
});

test('readings are throttled and eased, and a new session starts from its first reading', () => {
  const frame = {} as ImageBitmap;
  const read = jest.fn().mockReturnValue({ grain: .04, blur: 1, gain: .8 });
  const look = createLook(1, read);
  expect(look.update(frame, null, 1000)).toMatchObject({ grain: .04, blur: 1, gain: .8, white: 1 });
  read.mockReturnValue({ grain: 0, blur: 1, gain: .8 });
  expect(look.update(frame, null, 1100).grain).toBe(.04);
  expect(read).toHaveBeenCalledTimes(1);
  const eased = look.update(frame, null, 1300).grain;
  expect(eased).toBeGreaterThan(.02);
  expect(eased).toBeLessThan(.04);
  // A failed reading keeps the last grade.
  read.mockReturnValue(null);
  expect(look.update(frame, null, 1600).grain).toBe(eased);
  look.reset();
  expect(look.update(frame, null, 1700)).toBe(neutral);
  read.mockReturnValue({ grain: .01 });
  expect(look.update(frame, null, 1800).grain).toBe(.01);
});

test('the tuning strength scales every correction away from neutral', () => {
  const read = () => ({ grain: .02, blur: 1, gain: .8, black: .04, white: .95 });
  const doubled = createLook(2, read).update({} as ImageBitmap, null, 0);
  expect(doubled.grain).toBeCloseTo(.04);
  expect(doubled.blur).toBeCloseTo(2);
  expect(doubled.gain).toBeCloseTo(.6);
  expect(doubled.black).toBeCloseTo(.08);
  expect(doubled.white).toBeCloseTo(.9);
});
