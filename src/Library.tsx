import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faBookOpen,
  faArrowLeft,
  faHeadphones,
  faLayerGroup,
  faMagnifyingGlass,
  faMicrophoneLines,
  faXmark,
} from '@fortawesome/free-solid-svg-icons';
import SegmentedControl from './SegmentedControl';
import './Library.css';
import './Hardback.css';
import LoadingBounce from './LoadingBounce';
import usePageTitle from './usePageTitle';

const API_BASE = 'https://philosophersapi.com';

export interface LibraryEditionSummary {
  slug: string;
  title: string;
  philosopher: string;
  philosophers: string[];
  year?: number | null;
  relation?: string | null;
  bookID?: number | null;
  primaryAudiobookID?: string | null;
  coverURL?: string | null;
  thumbnailURL?: string | null;
  hasEBook: boolean;
  hasAudio: boolean;
  isNarrated: boolean;
  audiobookCount: number;
  audioDuration?: string | null;
  wordCount?: number | null;
  chapterCount: number;
  subjects: string[];
  /** The work this is an edition, translation or volume of; its own when it stands alone. */
  workID?: string;
  workTitle?: string | null;
  workEditionCount?: number;
}

/** What one cover in the grid stands for: a title, or a work with several editions behind it. */
interface Card {
  item: LibraryEditionSummary;
  editions: number;
}

interface LibraryIndexResponse {
  total: number;
  readAlongCount: number;
  narratedCount: number;
  ebooksCount: number;
  audiobooksCount: number;
  items: LibraryEditionSummary[];
}

type FilterMode = 'all' | 'read-along' | 'narrated' | 'ebooks' | 'audiobooks';

const filters: { id: FilterMode; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'read-along', label: 'Read-Along' },
  // The app's own recordings, as against LibriVox's: every audiobook is narrated, so the word says nothing.
  { id: 'narrated', label: 'Originals' },
  { id: 'ebooks', label: 'Ebooks' },
  { id: 'audiobooks', label: 'Audiobooks' },
];

function formatYear(year?: number | null): string | null {
  if (year === null || year === undefined) return null;
  return year < 0 ? `${Math.abs(year)} BCE` : String(year);
}

function formatWords(count?: number | null): string | null {
  if (!count || count < 100) return null;
  if (count >= 1000) return `${Math.round(count / 1000)}k words`;
  return `${count} words`;
}

const Library: React.FC = () => {
  usePageTitle('Free Classic Philosophy Library & Synced Audiobooks');

  const [data, setData] = useState<LibraryIndexResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<FilterMode>('all');
  const [visibleCount, setVisibleCount] = useState(48);
  // The API's answer to the search in the box: slugs, best first, by what the titles are about. Null until it
  // arrives, or when it has none to give, and the words in the box are then matched here as they always were.
  const [found, setFound] = useState<{ query: string; slugs: string[] } | null>(null);
  const needle = query.trim().toLowerCase();
  // `?work=` opens one work's editions: where a card that stands for several of them leads.
  const [params, setParams] = useSearchParams();
  const work = params.get('work');

  useEffect(() => {
    if (needle.length < 3) return;
    const stop = new AbortController();
    const wait = setTimeout(() => {
      fetch(`${API_BASE}/api/library/search?limit=200&q=${encodeURIComponent(needle)}`,
        { headers: { accept: 'application/json' }, signal: stop.signal })
        .then(res => res.ok ? res.json() : null)
        .then((payload: { semantic?: boolean; items?: { slug: string }[] } | null) => {
          if (payload?.semantic && payload.items) setFound({ query: needle, slugs: payload.items.map(i => i.slug) });
        })
        .catch(() => undefined);
    }, 300);
    return () => { clearTimeout(wait); stop.abort(); };
  }, [needle]);

  useEffect(() => {
    let cancelled = false;
    fetch(`${API_BASE}/api/library?limit=1000`, { headers: { accept: 'application/json' } })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((payload: LibraryIndexResponse) => {
        if (!cancelled) {
          setData(payload);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to load library');
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const filtered = useMemo(() => {
    if (!data) return [];
    const inSegment = (item: LibraryEditionSummary) => {
      if (filter === 'read-along' && !(item.hasEBook && item.hasAudio)) return false;
      if (filter === 'narrated' && !item.isNarrated) return false;
      if (filter === 'ebooks' && !item.hasEBook) return false;
      if (filter === 'audiobooks' && !item.hasAudio) return false;
      return true;
    };
    if (work) return data.items.filter(item => item.workID === work && inSegment(item));
    // A search by meaning comes back in order of relevance, and keeps it.
    if (needle && found?.query === needle) {
      const bySlug = new Map(data.items.map(item => [item.slug, item]));
      return found.slugs.map(slug => bySlug.get(slug))
        .filter((item): item is LibraryEditionSummary => !!item && inSegment(item));
    }
    const kept = data.items.filter((item) => {
      if (!inSegment(item)) return false;
      if (!needle) return true;
      return (
        item.title.toLowerCase().includes(needle) ||
        item.philosopher.toLowerCase().includes(needle) ||
        item.subjects.some((s) => s.toLowerCase().includes(needle))
      );
    });
    // The library opens with its narrated editions, and they belong to every segment: left first, every segment
    // would open on the same covers. So Ebooks leads with the books that have no recording, and there and under
    // Read-Along the narrated editions, which have a segment, go last. Audiobooks shows the recordings' own
    // covers, so it reads differently as it is.
    if (needle || filter === 'all' || filter === 'narrated' || filter === 'audiobooks') return kept;
    const rank = (item: LibraryEditionSummary) =>
      item.isNarrated ? 2 :
      filter === 'ebooks' && item.hasAudio ? 1 : 0;
    return kept.map((item, index) => ({ item, index }))
      .sort((a, b) => rank(a.item) - rank(b.item) || a.index - b.index).map(({ item }) => item);
  }, [data, filter, needle, found, work]);

  // Nineteen volumes of Montaigne are one work, and one cover: the first of them the list comes to, which is
  // the best match in a search. Inside a work every edition has its own.
  const cards = useMemo(() => {
    if (work) return filtered.map((item): Card => ({ item, editions: 1 }));
    const byWork = new Map<string, Card>();
    for (const item of filtered) {
      const card = byWork.get(item.workID ?? item.slug);
      if (card) card.editions += 1; else byWork.set(item.workID ?? item.slug, { item, editions: 1 });
    }
    return Array.from(byWork.values());
  }, [filtered, work]);
  const opened = work ? data?.items.find(item => item.workID === work) : undefined;

  // What the list holds now, so a change of segment or search shows even before the covers load.
  const summary = !data ? '' : work ? `${cards.length} ${cards.length === 1 ? 'edition' : 'editions'}` :
    filter === 'all' && !needle ? `${data.ebooksCount} ebooks · ${data.audiobooksCount} audiobooks` :
    `${cards.length} ${cards.length === 1 ? 'title' : 'titles'}`;

  useEffect(() => {
    setVisibleCount(48);
  }, [filter, query, work]);

  return (
    <main className="library">
      <header className="library-bar">
        <div className="library-title">
          <h1>Library</h1>
          {data && <span aria-live="polite">{summary}</span>}
        </div>
        <label className="library-search">
          <FontAwesomeIcon icon={faMagnifyingGlass} />
          <input type="search" value={query}
            onChange={(e) => { setQuery(e.target.value); if (work) setParams({}); }}
            placeholder="Title, philosopher or topic" aria-label="Search library" />
          {query && <button type="button" onClick={() => setQuery('')} aria-label="Clear search">
            <FontAwesomeIcon icon={faXmark} />
          </button>}
        </label>
        <SegmentedControl segments={filters.map(f => f.label)} defaultSelected={filters[0].label}
          onSelect={label => setFilter(filters.find(f => f.label === label)?.id ?? 'all')} />
      </header>

      <div className="library-content">
        {loading && <LoadingBounce />}
        {error && <div className="library-error" role="alert">Could not load library: {error}</div>}

        {!loading && !error && (
          <>
            {work && <div className="library-work">
              <Link to="/library" aria-label="All titles"><FontAwesomeIcon icon={faArrowLeft} /></Link>
              <strong>{opened?.workTitle ?? 'Editions'}</strong>
              {opened && <span>{opened.philosopher}</span>}
            </div>}
            <div className="library-grid">
              {cards.slice(0, visibleCount).map(({ item, editions }) => {
                const several = editions > 1 && !!item.workID;
                const yearLabel = formatYear(item.year);
                const wordLabel = formatWords(item.wordCount);
                // A title is one entry for its book and its recordings, and its cover is the book's when it has
                // one. Among the audiobooks it is the recording that is on offer, so it wears the recording's.
                const asAudio = !item.hasEBook || (filter === 'audiobooks' && !!item.primaryAudiobookID);
                const cover = filter === 'audiobooks' && item.primaryAudiobookID ?
                  `${API_BASE}/Images/LibriVox/${item.primaryAudiobookID}.jpg` : item.thumbnailURL || item.coverURL;
                // A badge says only what the cover and the segment don't already: the microphone marks one of the
                // app's own recordings, the headphones a book that can also be listened to.
                const badge =
                  item.isNarrated ? (filter === 'narrated' ? null : 'Original recording') :
                  !asAudio && item.hasAudio && (filter === 'all' || filter === 'ebooks') ? 'Read-Along' : null;
                return (
                  <Link key={item.slug} className="library-card"
                    to={several ? `/library?work=${encodeURIComponent(item.workID ?? '')}` : `/library/${item.slug}`}>
                    <span className={'library-cover' + (asAudio ? ' is-square' : ' hardback')}>
                      {cover ?
                        <img src={cover} alt={`Cover of ${item.title}`} loading="lazy" /> :
                        <FontAwesomeIcon icon={faBookOpen} />}
                      {badge && <em role="img" aria-label={badge} title={badge}>
                        <FontAwesomeIcon icon={item.isNarrated ? faMicrophoneLines : faHeadphones} />
                      </em>}
                    </span>
                    <strong>{several ? item.workTitle ?? item.title : item.title}</strong>
                    <small>{item.philosopher}{yearLabel ? ` · ${yearLabel}` : ''}</small>
                    {several ? <small className="library-meta">
                      <FontAwesomeIcon icon={faLayerGroup} /> {editions} editions
                    </small> : <small className="library-meta">
                      {item.audioDuration && <><FontAwesomeIcon icon={faHeadphones} /> {item.audioDuration}</>}
                      {item.audioDuration && wordLabel ? ' · ' : ''}
                      {wordLabel}
                      {!item.audioDuration && !wordLabel && (item.hasEBook ? 'Ebook' : 'Audiobook')}
                    </small>}
                  </Link>
                );
              })}
            </div>

            {cards.length === 0 && (
              <div className="library-empty">
                {query ? <>No books or audiobooks match “{query}”.</> : 'Nothing here yet.'}
              </div>
            )}

            {visibleCount < cards.length && (
              <div className="library-more">
                <button type="button" onClick={() => setVisibleCount((n) => n + 48)}>
                  Show more ({cards.length - visibleCount} remaining)
                </button>
              </div>
            )}

            <p className="library-notice">
              Hosted texts and recordings are in the public domain in the United States. Readers outside the United States should check their local copyright laws before reading or downloading.
            </p>
          </>
        )}
      </div>
    </main>
  );
};

export default Library;
