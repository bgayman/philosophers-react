/**
 * Direct TypeScript port of iOS `BookShelf<Book>` (`EBooksViewController.swift`).
 * Groups a philosopher's ebooks or audiobooks into:
 *   1. Works
 *   2. Collections
 *   3. About <Philosopher>
 * sorted chronologically by publication year (negative for BCE), placing multivolume series
 * at their first volume's position and sorting volumes in order.
 */

export type BookRelation = 'work' | 'collection' | 'about';

export interface Shelvable {
  relation?: string | null;
  year?: number | null;
  series?: string | null;
  volume?: number | null;
}

export type ShelfItem<T extends Shelvable> =
  | { type: 'book'; book: T }
  | { type: 'series'; title: string; volumes: T[] };

export interface ShelfSection<T extends Shelvable> {
  title: string | null;
  items: ShelfItem<T>[];
}

export function normalizeBookRelation(relation?: string | null): BookRelation {
  if (relation === 'collection' || relation === 'about') return relation;
  return 'work';
}

export function formatPublicationYear(year?: number | null): string | null {
  if (typeof year !== 'number' || !Number.isFinite(year)) return null;
  if (year < 0) return `${Math.abs(year)} BCE`;
  return String(year);
}

function buildItemsForShelf<T extends Shelvable>(books: T[]): ShelfItem<T>[] {
  type Entry = {
    item: ShelfItem<T>;
    year: number;
    order: number;
  };

  const entries: Entry[] = [];
  const seriesIndex = new Map<string, number>();
  const volumesBySeries = new Map<string, { book: T; order: number }[]>();

  for (let order = 0; order < books.length; order++) {
    const book = books[order];
    const year = typeof book.year === 'number' ? book.year : Number.MAX_SAFE_INTEGER;
    const series = book.series?.trim() || null;

    if (series) {
      const list = volumesBySeries.get(series) ?? [];
      list.push({ book, order });
      volumesBySeries.set(series, list);

      const existingIdx = seriesIndex.get(series);
      if (existingIdx !== undefined) {
        entries[existingIdx].year = Math.min(entries[existingIdx].year, year);
      } else {
        seriesIndex.set(series, entries.length);
        entries.push({
          item: { type: 'series', title: series, volumes: [] },
          year,
          order,
        });
      }
    } else {
      entries.push({
        item: { type: 'book', book },
        year,
        order,
      });
    }
  }

  entries.sort((a, b) => (a.year !== b.year ? a.year - b.year : a.order - b.order));

  return entries.map((entry) => {
    if (entry.item.type !== 'series') return entry.item;
    const rawVolumes = volumesBySeries.get(entry.item.title) ?? [];
    const sortedVolumes = rawVolumes
      .slice()
      .sort((a, b) => {
        const va = typeof a.book.volume === 'number' ? a.book.volume : Number.MAX_SAFE_INTEGER;
        const vb = typeof b.book.volume === 'number' ? b.book.volume : Number.MAX_SAFE_INTEGER;
        return va !== vb ? va - vb : a.order - b.order;
      })
      .map((v) => v.book);

    // A set with only one volume available is just that book.
    if (sortedVolumes.length === 1) {
      return { type: 'book', book: sortedVolumes[0] };
    }
    return { type: 'series', title: entry.item.title, volumes: sortedVolumes };
  });
}

export function buildBookShelfSections<T extends Shelvable>(
  books: T[],
  philosopherName: string,
  options?: { groupingSeries?: boolean }
): ShelfSection<T>[] {
  const groupingSeries = options?.groupingSeries ?? true;
  const kinds: [BookRelation, string][] = [
    ['work', 'Works'],
    ['collection', 'Collections'],
    ['about', `About ${philosopherName}`],
  ];

  const sections: ShelfSection<T>[] = [];
  for (const [relation, title] of kinds) {
    const shelf = books.filter((b) => normalizeBookRelation(b.relation) === relation);
    if (shelf.length === 0) continue;

    let items = buildItemsForShelf(shelf);
    if (!groupingSeries) {
      items = items.flatMap((item): ShelfItem<T>[] =>
        item.type === 'book'
          ? [item]
          : item.volumes.map((book) => ({ type: 'book', book }))
      );
    }
    sections.push({ title, items });
  }

  // A list of only the philosopher's works needs no heading.
  if (sections.length === 1 && sections[0].title === 'Works') {
    return [{ title: null, items: sections[0].items }];
  }
  return sections;
}
