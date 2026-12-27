import { chapterCharOffset } from './BookReader';

const book = [
  { title: 'INTRODUCTION', charOffset: 100 },
  { title: 'Book I.', charOffset: 900 },
  { title: 'Introduction', charOffset: 1500 },
  { title: 'Book II', charOffset: 2400 },
];

test('a chapter is found by its title, whatever its case and punctuation', () => {
  expect(chapterCharOffset(book, ['Introduction', 'BOOK I', 'Introduction', 'Book II.'], { title: 'Book II.', index: 3 })).toBe(2400);
});

test('a title that repeats opens at the same occurrence of it', () => {
  const titles = ['Introduction', 'Book I', 'Introduction', 'Book II'];
  expect(chapterCharOffset(book, titles, { title: 'Introduction', index: 0 })).toBe(100);
  expect(chapterCharOffset(book, titles, { title: 'Introduction', index: 2 })).toBe(1500);
});

test('a title the book words differently falls back to its place, when the lists are as long as each other', () => {
  expect(chapterCharOffset(book, ['a', 'b', 'c', 'd'], { title: 'c', index: 2 })).toBe(1500);
  expect(chapterCharOffset(book, ['a', 'b', 'c'], { title: 'zzz', index: 2 })).toBeNull();
});

test('a title page with the same words as a chapter is passed over', () => {
  const phaedo = [{ title: 'PHAEDO', charOffset: 0 }, { title: 'INTRODUCTION.', charOffset: 300 }, { title: 'PHAEDO', charOffset: 9000 }];
  expect(chapterCharOffset(phaedo, ['By Plato', 'INTRODUCTION', 'PHAEDO'], { title: 'PHAEDO', index: 2 })).toBe(9000);
});
