import { createHash } from 'crypto';
import { readFileSync } from 'fs';
import { lettering } from './lettering';
import { masks } from './masks';
import { cards } from './postcards';
import { seat, tone, wrap } from './styles';

const width = (text: string) => text.length;

test('each filter has its own postcard, lettering and stamp', () => {
  const stamps = new Set<string>();
  for (const { id } of masks) {
    expect(cards[id].headline).toBeTruthy();
    expect(lettering[id].draw).toBeInstanceOf(Function);
    const stamp = readFileSync('public/gallery/faces/stamps/' + id + '.webp');
    expect(stamp.toString('ascii', 8, 12)).toBe('WEBP');
    stamps.add(createHash('sha256').update(stamp).digest('hex'));
  }
  expect(stamps.size).toBe(masks.length);
});

test('lines fill the width and the last word is never left alone', () => {
  expect(wrap(width, 'one two three four five', 14)).toEqual(['one two three', 'four five']);
  expect(wrap(width, 'aaaa bbbb cccc dddd', 14)).toEqual(['aaaa bbbb', 'cccc dddd']);
  expect(wrap(width, 'short', 14)).toEqual(['short']);
  expect(wrap(width, 'first line\nsecond', 14)).toEqual(['first line', 'second']);
});

test('tones follow the CSS filter functions in order', () => {
  const pixels = new Uint8ClampedArray([200, 100, 50, 255]);
  tone(pixels, [['grayscale', 1]]);
  expect(Array.from(pixels)).toEqual([118, 118, 118, 255]);
  const warm = new Uint8ClampedArray([118, 118, 118, 255]);
  tone(warm, [['sepia', 1]]);
  expect(warm[0]).toBeGreaterThan(warm[1]);
  expect(warm[1]).toBeGreaterThan(warm[2]);
  const flat = new Uint8ClampedArray([255, 0, 128, 9]);
  tone(flat, [['contrast', 0], ['brightness', 2]]);
  expect(Array.from(flat)).toEqual([255, 255, 255, 9]);
});

describe('seating a photo on a postcard', () => {
  const card = [1728, 1128] as const;

  test('the photo always fills the card', () => {
    for (const [iw, ih] of [[960, 960], [1280, 720], [480, 640]]) {
      const { x, y, dw, dh } = seat(iw, ih, ...card, { left: .1, right: .9, top: .05, bottom: .95 });
      expect(x).toBeLessThanOrEqual(0);
      expect(y).toBeLessThanOrEqual(0);
      expect(x + dw).toBeGreaterThanOrEqual(1728 - .001);
      expect(y + dh).toBeGreaterThanOrEqual(1128 - .001);
    }
  });

  test('a small mask sits in the part of the card the lettering leaves clear', () => {
    const { y, dh } = seat(960, 960, ...card, { left: .4, right: .6, top: .3, bottom: .55 });
    const top = y + .3 * dh, mouth = top + .25 * .78 * dh;
    expect(top).toBeGreaterThan(0);
    expect(mouth).toBeLessThan(.6 * 1128);
    // Evenly: as much room above the head as between the mouth and the lettering.
    expect(top).toBeCloseTo(.6 * 1128 - mouth);
  });

  test('a mask too tall for that starts from the top of its head', () => {
    const { y, dh } = seat(960, 960, ...card, { left: .2, right: .8, top: .2, bottom: .93 });
    expect(y + .2 * dh).toBeCloseTo(.03 * 1128);
  });

  test('a companion lower in the picture stays in it, for at most a little of the hair', () => {
    const { y, dh } = seat(960, 960, ...card, { left: .1, right: .8, top: .2, bottom: .85, companion: 'left' });
    expect(y + .85 * dh).toBeCloseTo(.97 * 1128);
    const tall = seat(960, 960, ...card, { left: .1, right: .8, top: .02, bottom: .99, companion: 'left' });
    expect(tall.y + .02 * tall.dh).toBeCloseTo(-.2 * 1128);
  });

  test('a wide photo is slid to keep the mask in the middle, as far as the photo reaches', () => {
    const middle = seat(1280, 720, ...card, { left: .4, right: .6, top: .2, bottom: .7 });
    expect(middle.x + .5 * middle.dw).toBeCloseTo(864);
    const side = seat(1280, 720, ...card, { left: .7, right: .9, top: .2, bottom: .7 });
    expect(side.x + side.dw).toBeCloseTo(1728);
  });
});
