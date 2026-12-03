import { buildBookShelfSections, formatPublicationYear, Shelvable } from './bookShelf';

interface TestBook extends Shelvable {
  id: number;
  title: string;
}

describe('buildBookShelfSections (iOS BookShelf port)', () => {
  test('omits Works header when philosopher only has works', () => {
    const books: TestBook[] = [
      { id: 2, title: 'Laws', relation: 'work', year: -348 },
      { id: 1, title: 'Republic', relation: null, year: -375 },
    ];
    const sections = buildBookShelfSections(books, 'Plato');
    expect(sections).toHaveLength(1);
    expect(sections[0].title).toBeNull();
    expect(sections[0].items.map((i) => (i.type === 'book' ? i.book.title : i.title))).toEqual([
      'Republic',
      'Laws',
    ]);
  });

  test('groups Works, Collections, and About sections in iOS order with series collapsed for ebooks', () => {
    const books: TestBook[] = [
      { id: 10, title: 'Life of Plato', relation: 'about', year: 1920 },
      { id: 3, title: 'Dialogues Vol 2', relation: 'collection', year: 1871, series: 'The Dialogues of Plato', volume: 2 },
      { id: 2, title: 'Dialogues Vol 1', relation: 'collection', year: 1871, series: 'The Dialogues of Plato', volume: 1 },
      { id: 1, title: 'Apology', relation: 'work', year: -399 },
      { id: 4, title: 'Solo Series Book', relation: 'work', year: -380, series: 'Only One', volume: 1 },
    ];

    const sections = buildBookShelfSections(books, 'Plato', { groupingSeries: true });
    expect(sections.map((s) => s.title)).toEqual(['Works', 'Collections', 'About Plato']);

    // Works sorted chronologically; single-volume series collapses to a single book
    expect(sections[0].items).toHaveLength(2);
    expect(sections[0].items[0]).toEqual({ type: 'book', book: books[3] });
    expect(sections[0].items[1]).toEqual({ type: 'book', book: books[4] });

    // Collections groups multivolume series sorted by volume number
    expect(sections[1].items).toHaveLength(1);
    const seriesItem = sections[1].items[0];
    expect(seriesItem.type).toBe('series');
    if (seriesItem.type === 'series') {
      expect(seriesItem.title).toBe('The Dialogues of Plato');
      expect(seriesItem.volumes.map((v) => v.volume)).toEqual([1, 2]);
    }

    // About section
    expect(sections[2].items).toEqual([{ type: 'book', book: books[0] }]);
  });

  test('flattens series volumes in order when groupingSeries is false (audiobooks mode)', () => {
    const books: TestBook[] = [
      { id: 2, title: 'Republic Part 2', relation: 'work', year: -375, series: 'The Republic', volume: 2 },
      { id: 3, title: 'About Plato', relation: 'about', year: 1900 },
      { id: 1, title: 'Republic Part 1', relation: 'work', year: -375, series: 'The Republic', volume: 1 },
    ];

    const sections = buildBookShelfSections(books, 'Plato', { groupingSeries: false });
    expect(sections.map((s) => s.title)).toEqual(['Works', 'About Plato']);
    expect(sections[0].items.map((i) => (i.type === 'book' ? i.book.title : i.title))).toEqual([
      'Republic Part 1',
      'Republic Part 2',
    ]);
  });

  test('formats BCE and CE publication years', () => {
    expect(formatPublicationYear(-399)).toBe('399 BCE');
    expect(formatPublicationYear(1781)).toBe('1781');
    expect(formatPublicationYear(null)).toBeNull();
  });
});
