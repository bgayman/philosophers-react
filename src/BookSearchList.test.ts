import { audiobookResult, bookSearchPath, ebookResult } from './BookSearchList';

const usernames = new Map([['Plato', 'plato'], ['Socrates', 'socrates']]);

describe('book search results', () => {
  it('turns an ebook hit into a row with its year', () => {
    const row = ebookResult({ id: 1497, title: 'The Republic', philosophers: ['Plato'], thumbnailURL: 't.jpg', coverURL: 'c.jpg', year: -375 });
    expect(row).toEqual({ id: '1497', title: 'The Republic', philosophers: ['Plato'], cover: 't.jpg', detail: '375 BCE' });
  });

  it('turns an audiobook hit into a row with its running time and a cover fallback', () => {
    const row = audiobookResult({ id: '2707', title: 'Republic', philosophers: ['Plato'], totalTime: '13:13:44' });
    expect(row.detail).toBe('13:13:44');
    expect(row.cover).toBe('https://philosophersapi.com/Images/LibriVox/2707.jpg');
  });

  it('links under the first philosopher it knows a username for', () => {
    const row = ebookResult({ id: 1, title: 'x', philosophers: ['Nobody', 'Socrates'] });
    expect(bookSearchPath('ebooks', row, usernames)).toBe('/profile/socrates/ebooks/1');
    expect(bookSearchPath('audiobooks', row, usernames)).toBe('/profile/socrates/audiobooks/1');
  });

  it('opens an ebook on its own without a username, but gives an audiobook no link', () => {
    const row = ebookResult({ id: 7, title: 'x', philosophers: ['Nobody'] });
    expect(bookSearchPath('ebooks', row, usernames)).toBe('/read/7');
    expect(bookSearchPath('audiobooks', row, usernames)).toBeNull();
  });
});
