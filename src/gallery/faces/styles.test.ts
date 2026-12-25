import { tone, wrap } from './styles';

const width = (text: string) => text.length;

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
