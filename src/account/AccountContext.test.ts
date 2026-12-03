import { LocalLibraryState, mergeLibraryWithServerSnapshot } from './AccountContext';
import { LibrarySnapshot } from './passkeyApi';

function makeEmptyLocal(): LocalLibraryState {
  return {
    readingProgress: {},
    listeningProgress: {},
    quoteReplies: [],
    highlights: [],
    favoriteQuotes: {},
    favoritePhilosophers: {},
    pendingRemovedQuoteIds: [],
    pendingRemovedPhilosopherIds: [],
    readerSettingsUpdatedAt: 0,
  };
}

describe('mergeLibraryWithServerSnapshot', () => {
  test('uses latest updatedAt for reading and listening progress conflicts', () => {
    const local = makeEmptyLocal();
    local.readingProgress[1497] = {
      bookId: 1497,
      charOffset: 1200,
      totalChars: 50000,
      title: 'The Republic',
      updatedAt: 2000,
    };
    local.listeningProgress['100'] = {
      audiobookId: '100',
      sectionIndex: 1,
      secondsIn: 45,
      totalSecondsElapsed: 400,
      totalDuration: 3600,
      title: 'Meditations',
      updatedAt: 1000,
    };

    const server: LibrarySnapshot = {
      readingProgress: [
        {
          bookId: 1497,
          charOffset: 4000,
          totalChars: 50000,
          title: 'The Republic',
          updatedAt: 1500, // older than local -> local jump-back wins!
        },
      ],
      listeningProgress: [
        {
          audiobookId: '100',
          sectionIndex: 2,
          secondsIn: 120,
          totalSecondsElapsed: 900,
          totalDuration: 3600,
          title: 'Meditations',
          updatedAt: 2500, // newer than local -> server wins!
        },
      ],
      quoteReplies: [],
      highlights: [],
      favoriteQuotes: [],
      favoritePhilosophers: [],
    };

    const { merged } = mergeLibraryWithServerSnapshot(local, server);
    expect(merged.readingProgress[1497].charOffset).toBe(1200);
    expect(merged.listeningProgress['100'].sectionIndex).toBe(2);
    expect(merged.listeningProgress['100'].secondsIn).toBe(120);
  });

  test('unions replies & highlights by UUID and preserves soft-delete tombstones', () => {
    const local = makeEmptyLocal();
    local.quoteReplies = [
      {
        id: 'r1',
        quoteId: 'q1',
        quoteText: 'Know thyself',
        philosopherName: 'Socrates',
        philosopherUsername: 'socrates',
        body: 'Updated locally',
        createdAt: 100,
        updatedAt: 300,
        deletedAt: null,
      },
    ];
    local.highlights = [
      {
        id: 'h1',
        bookId: 1497,
        location: 50,
        length: 20,
        text: 'Justice is harmony',
        note: 'Key theme',
        createdAt: 100,
        updatedAt: 100,
        deletedAt: null,
      },
    ];

    const server: LibrarySnapshot = {
      readingProgress: [],
      listeningProgress: [],
      quoteReplies: [
        {
          id: 'r1',
          quoteId: 'q1',
          quoteText: 'Know thyself',
          philosopherName: 'Socrates',
          philosopherUsername: 'socrates',
          body: 'Older server text',
          createdAt: 100,
          updatedAt: 200,
          deletedAt: null,
        },
        {
          id: 'r2',
          quoteId: 'q2',
          quoteText: 'Cogito ergo sum',
          philosopherName: 'Descartes',
          philosopherUsername: 'descartes',
          body: 'From another device',
          createdAt: 400,
          updatedAt: 400,
          deletedAt: null,
        },
      ],
      highlights: [
        {
          id: 'h1',
          bookId: 1497,
          location: 50,
          length: 20,
          text: 'Justice is harmony',
          note: 'Key theme',
          createdAt: 100,
          updatedAt: 500,
          deletedAt: 500, // deleted on another device
        },
      ],
      favoriteQuotes: [],
      favoritePhilosophers: [],
    };

    const { merged } = mergeLibraryWithServerSnapshot(local, server);
    expect(merged.quoteReplies).toHaveLength(2);
    expect(merged.quoteReplies.find((r) => r.id === 'r1')?.body).toBe('Updated locally');
    expect(merged.quoteReplies.find((r) => r.id === 'r2')?.body).toBe('From another device');
    expect(merged.highlights.find((h) => h.id === 'h1')?.deletedAt).toBe(500);
  });
});
