import React from 'react';
import { gql, useQuery } from '@apollo/client';
import { NavLink } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faBook, faHeadphones } from '@fortawesome/free-solid-svg-icons';
import LoadingBounce from './LoadingBounce';
import colors from './color';
import theme from './theme';
import './Hardback.css';
import { formatPublicationYear } from './bookShelf';

const API_BASE = 'https://philosophersapi.com';
const RESULT_LIMIT = 40;

export type BookSearchKind = 'ebooks' | 'audiobooks';

/** One row of the list, whichever kind of book it came from. */
export interface BookSearchResult {
  id: string;
  title: string;
  philosophers: string[];
  cover: string | null;
  detail: string | null;
}

interface EBookHit {
  id: number;
  title: string;
  philosophers?: string[];
  thumbnailURL?: string | null;
  coverURL?: string | null;
  year?: number | null;
}

interface AudiobookHit {
  id: string;
  title: string;
  philosophers?: string[];
  coverArtURL?: string | null;
  totalTime?: string | null;
  year?: number | null;
}

export function ebookResult(hit: EBookHit): BookSearchResult {
  return {
    id: String(hit.id),
    title: hit.title,
    philosophers: hit.philosophers ?? [],
    cover: hit.thumbnailURL || hit.coverURL || null,
    detail: formatPublicationYear(hit.year),
  };
}

export function audiobookResult(hit: AudiobookHit): BookSearchResult {
  return {
    id: String(hit.id),
    title: hit.title,
    philosophers: hit.philosophers ?? [],
    cover: hit.coverArtURL || `${API_BASE}/Images/LibriVox/${hit.id}.jpg`,
    detail: hit.totalTime || null,
  };
}

/**
 * Where a result opens. Both pages live under a philosopher's profile, so the first of the book's
 * philosophers we know a username for is used. An ebook can also open on its own; an audiobook can't,
 * so without a username it has no link.
 */
export function bookSearchPath(
  kind: BookSearchKind,
  result: BookSearchResult,
  usernames: Map<string, string>
): string | null {
  const username = result.philosophers.map((name) => usernames.get(name)).find(Boolean);
  if (kind === 'ebooks') {
    return username ? `/profile/${username}/ebooks/${result.id}` : `/read/${result.id}`;
  }
  return username ? `/profile/${username}/audiobooks/${result.id}` : null;
}

const PHILOSOPHER_USERNAMES = gql`
  query PhilosopherUsernames {
    allPhilosophers {
      id
      name
      username
    }
  }
`;

interface PhilosopherUsernamesData {
  allPhilosophers: { id?: string | null; name: string; username: string }[];
}

interface BookSearchListProps {
  kind: BookSearchKind;
  searchTerm?: string;
}

const BookSearchList: React.FC<BookSearchListProps> = ({ kind, searchTerm }) => {
  const [results, setResults] = React.useState<BookSearchResult[] | null>(null);
  const [loading, setLoading] = React.useState(false);
  const [failed, setFailed] = React.useState(false);
  const { data: philosophersData } = useQuery<PhilosopherUsernamesData>(PHILOSOPHER_USERNAMES);

  const usernames = React.useMemo(() => {
    const map = new Map<string, string>();
    philosophersData?.allPhilosophers.forEach((p) => map.set(p.name, p.username));
    return map;
  }, [philosophersData]);

  const term = searchTerm?.trim() ?? '';

  React.useEffect(() => {
    if (!term) {
      setResults(null);
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    setFailed(false);
    const path = kind === 'ebooks' ? 'books' : 'audiobooks';
    fetch(`${API_BASE}/api/${path}/search?keyword=${encodeURIComponent(term)}&limit=${RESULT_LIMIT}`, {
      signal: controller.signal,
    })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((hits: unknown) => {
        const list = Array.isArray(hits) ? hits : [];
        setResults(kind === 'ebooks' ? list.map(ebookResult) : list.map(audiobookResult));
        setLoading(false);
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        console.error(`Error searching ${kind}:`, err);
        setResults(null);
        setFailed(true);
        setLoading(false);
      });
    return () => controller.abort();
  }, [kind, term]);

  const isEbook = kind === 'ebooks';
  const label = isEbook ? 'ebooks' : 'audiobooks';
  // An audiobook needs a username to link to, so hold its rows until the usernames are in.
  const waitingForUsernames = !isEbook && !philosophersData;
  const visible = (results ?? []).filter((result) => bookSearchPath(kind, result, usernames));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
      {(loading || (waitingForUsernames && results)) && <LoadingBounce />}

      {failed && (
        <div style={{ padding: '20px', textAlign: 'center', color: 'red' }}>
          Couldn't search {label}. Try again.
        </div>
      )}

      {!loading && !failed && !waitingForUsernames && results && visible.length === 0 && (
        <div style={{ padding: '20px', textAlign: 'center', color: '#666' }}>
          No {label} found matching "{term}"
        </div>
      )}

      {!waitingForUsernames && visible.map((result) => {
        const subtitle = [result.philosophers.join(', '), result.detail].filter(Boolean).join(' · ');
        return (
          <NavLink
            key={result.id}
            to={bookSearchPath(kind, result, usernames) as string}
            className="nav-link"
            style={{ padding: 0, borderRadius: '10px' }}
          >
            <div style={{
              display: 'flex',
              gap: '12px',
              padding: '8px',
              alignItems: 'center',
              borderRadius: '8px',
              textDecoration: 'none',
            }}>
              <BookCover src={result.cover} title={result.title} isEbook={isEbook} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <h3 style={{
                  fontSize: '16px',
                  fontWeight: 600,
                  color: theme.textPrimary,
                  textDecoration: 'none',
                  margin: 0,
                  lineHeight: 1.3,
                }}>{result.title}</h3>
                {subtitle && (
                  <p style={{
                    fontSize: '13.5px',
                    color: theme.textMuted,
                    textDecoration: 'none',
                    margin: '4px 0 0 0',
                  }}>{subtitle}</p>
                )}
              </div>
            </div>
          </NavLink>
        );
      })}
    </div>
  );
};

const BookCover: React.FC<{ src: string | null; title: string; isEbook: boolean }> = ({ src, title, isEbook }) => {
  const [broken, setBroken] = React.useState(false);
  React.useEffect(() => setBroken(false), [src]);

  return (
    <div className={isEbook ? 'hardback is-small' : undefined} style={{
      width: isEbook ? '54px' : '72px',
      height: isEbook ? '81px' : '72px',
      flexShrink: 0,
      backgroundColor: theme.borderBar,
      borderRadius: '6px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      overflow: 'hidden',
      boxShadow: '0 2px 6px rgba(0, 0, 0, 0.08)',
      color: colors.blue,
    }}>
      {src && !broken ? (
        <img
          src={src}
          alt={title}
          loading="lazy"
          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          onError={() => setBroken(true)}
        />
      ) : (
        <FontAwesomeIcon icon={isEbook ? faBook : faHeadphones} size="lg" />
      )}
    </div>
  );
};

export default BookSearchList;
