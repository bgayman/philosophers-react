import { card, wrap } from './pictureInPicture';

const measure = (text: string) => text.length;

const book = {
  id: '2707',
  title: 'Republic',
  sections: [
    { id: 'a', title: 'Introduction pt 1', sectionNumber: '1' },
    { id: 'b', title: '  ', sectionNumber: '2' },
  ],
  gutenbergTexts: [],
  philosopherName: 'Plato',
  philosopherUsername: 'plato',
};

describe('the floating window card', () => {
  it('names the section, its place in the book and how far through it is', () => {
    expect(card(book, 0, 30, 120)).toEqual({
      section: 'Introduction pt 1',
      book: 'Republic',
      author: 'Plato',
      part: 'Part 1 of 2',
      progress: 0.25,
    });
  });

  it('falls back to the part number for an untitled section, and to no progress before the length is known', () => {
    const shown = card(book, 1, 30, 0);
    expect(shown.section).toBe('Part 2 of 2');
    expect(shown.progress).toBe(0);
  });

  it('wraps titles to the lines allowed and cuts the rest with an ellipsis', () => {
    expect(wrap(measure, 'one two three', 7, 3)).toEqual(['one two', 'three']);
    expect(wrap(measure, 'one two three four five', 7, 2)).toEqual(['one two', 'three…']);
    expect(wrap(measure, 'incomprehensibility', 7, 2)).toEqual(['incomp…']);
  });
});
