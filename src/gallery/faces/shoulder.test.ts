import { ledge } from './shoulder';

// A silhouette given as the height of the person in each column, counted up from the bottom.
function cutout(heights: number[], rows: number) {
  const pixels = new Uint8ClampedArray(heights.length * rows * 4);
  heights.forEach((tall, x) => {
    for (let y = rows - tall; y < rows; y++) pixels[(y * heights.length + x) * 4 + 3] = 255;
  });
  return pixels;
}

test('the chin rests on the average height of the shoulder under it', () => {
  expect(ledge(cutout([2, 3, 4, 3], 10), 4, 10)).toBeCloseTo(.7);
});

test('a raised hand or head above a gap is not mistaken for the shoulder', () => {
  const pixels = cutout([3, 3], 10);
  pixels[3] = pixels[7] = 255;
  expect(ledge(pixels, 2, 10)).toBeCloseTo(.7);
});

test('there is no shoulder to rest on where the wearer doesn’t reach the bottom of the picture', () => {
  expect(ledge(cutout([0, 0, 0, 4], 10), 4, 10)).toBeUndefined();
});
