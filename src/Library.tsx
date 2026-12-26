import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faBookOpen,
  faHeadphones,
  faMagnifyingGlass,
  faMicrophoneLines,
  faXmark,
} from '@fortawesome/free-solid-svg-icons';
import colors from './color';
import theme from './theme';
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
    const needle = query.trim().toLowerCase();
    return data.items.filter((item) => {
      if (filter === 'read-along' && !(item.hasEBook && item.hasAudio)) return false;
      if (filter === 'narrated' && !item.isNarrated) return false;
      if (filter === 'ebooks' && !item.hasEBook) return false;
      if (filter === 'audiobooks' && !item.hasAudio) return false;
      if (!needle) return true;
      return (
        item.title.toLowerCase().includes(needle) ||
        item.philosopher.toLowerCase().includes(needle) ||
        item.subjects.some((s) => s.toLowerCase().includes(needle))
      );
    });
  }, [data, filter, query]);

  useEffect(() => {
    setVisibleCount(48);
  }, [filter, query]);

  const filterPills: { id: FilterMode; label: string; count?: number }[] = [
    { id: 'all', label: 'All', count: data?.items.length },
    { id: 'read-along', label: 'Read-Along', count: data?.readAlongCount },
    { id: 'narrated', label: 'Narrated Editions', count: data?.narratedCount },
    { id: 'ebooks', label: 'Ebooks', count: data?.ebooksCount },
    { id: 'audiobooks', label: 'Audiobooks', count: data?.audiobooksCount },
  ];

  return (
    <main style={{ minHeight: '100vh', backgroundColor: theme.bg, color: theme.textPrimary, paddingBottom: '96px' }}>
      <header
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 10,
          backgroundColor: theme.bgFrosted,
          backdropFilter: 'blur(12px)',
          WebkitBackdropFilter: 'blur(12px)',
          borderBottom: `1px solid ${theme.borderBar}`,
          padding: '16px 20px 14px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap' }}>
          <h1 style={{ margin: 0, fontSize: '1.35rem', fontWeight: 800, color: theme.textStrong }}>
            Philosophy Library
          </h1>
          {data && (
            <span style={{ fontSize: '0.85rem', color: theme.textMuted }}>
              {data.ebooksCount} free ebooks · {data.readAlongCount} word-synced read-along
            </span>
          )}
        </div>

        <p style={{ margin: '6px 0 12px', fontSize: '0.9rem', color: theme.textSecondary, lineHeight: 1.45 }}>
          Classic philosophy books and audiobooks — free to read online, download as EPUB, or follow word-by-word with synced audio.
        </p>

        <div style={{ position: 'relative', marginBottom: '10px' }}>
          <FontAwesomeIcon
            icon={faMagnifyingGlass}
            style={{
              position: 'absolute',
              left: '14px',
              top: '50%',
              transform: 'translateY(-50%)',
              color: theme.textMuted,
              fontSize: '0.9rem',
            }}
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by title, philosopher, or topic (e.g. Kant, Stoicism, Meditations)…"
            aria-label="Search library"
            style={{
              width: '100%',
              boxSizing: 'border-box',
              padding: '10px 36px 10px 38px',
              borderRadius: '22px',
              border: `1px solid ${theme.borderInput}`,
              backgroundColor: theme.bgInput,
              color: theme.textPrimary,
              fontSize: '0.92rem',
              outline: 'none',
            }}
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search"
              style={{
                position: 'absolute',
                right: '10px',
                top: '50%',
                transform: 'translateY(-50%)',
                border: 'none',
                background: 'transparent',
                color: theme.textMuted,
                cursor: 'pointer',
                padding: '4px 6px',
              }}
            >
              <FontAwesomeIcon icon={faXmark} />
            </button>
          )}
        </div>

        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          {filterPills.map((pill) => {
            const active = filter === pill.id;
            return (
              <button
                key={pill.id}
                type="button"
                onClick={() => setFilter(pill.id)}
                style={{
                  border: active ? `1px solid ${colors.darkBlue}` : `1px solid ${theme.borderSubtle}`,
                  backgroundColor: active ? colors.darkBlue : theme.bgPill,
                  color: active ? colors.white : theme.textSecondary,
                  borderRadius: '999px',
                  padding: '6px 12px',
                  fontSize: '0.82rem',
                  fontWeight: active ? 700 : 600,
                  cursor: 'pointer',
                  transition: 'background-color 0.15s ease',
                }}
              >
                {pill.label}
                {pill.count !== undefined ? ` (${pill.count})` : ''}
              </button>
            );
          })}
        </div>
      </header>

      <div style={{ padding: '18px 20px' }}>
        {loading && <LoadingBounce />}
        {error && (
          <div style={{ padding: '20px', borderRadius: '14px', backgroundColor: theme.errorBg, color: theme.errorText }}>
            Could not load library: {error}
          </div>
        )}

        {!loading && !error && (
          <>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(175px, 1fr))',
                gap: '16px',
              }}
            >
              {filtered.slice(0, visibleCount).map((item) => {
                const yearLabel = formatYear(item.year);
                const wordLabel = formatWords(item.wordCount);
                return (
                  <Link
                    key={item.slug}
                    to={`/library/${item.slug}`}
                    style={{
                      textDecoration: 'none',
                      color: 'inherit',
                      display: 'flex',
                      flexDirection: 'column',
                      backgroundColor: theme.bgCard,
                      border: `1px solid ${theme.borderCard}`,
                      borderRadius: '14px',
                      overflow: 'hidden',
                      boxShadow: theme.shadowCard,
                      transition: 'transform 0.15s ease',
                    }}
                  >
                    <div
                      style={{
                        position: 'relative',
                        width: '100%',
                        aspectRatio: item.hasEBook ? '2 / 3' : '1 / 1',
                        backgroundColor: theme.bgSubtle,
                        overflow: 'hidden',
                      }}
                    >
                      {(item.thumbnailURL || item.coverURL) ? (
                        <img
                          src={item.thumbnailURL || item.coverURL || ''}
                          alt={`Cover of ${item.title}`}
                          loading="lazy"
                          style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                        />
                      ) : (
                        <div
                          style={{
                            width: '100%',
                            height: '100%',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            color: theme.textMuted,
                            fontSize: '2rem',
                          }}
                        >
                          <FontAwesomeIcon icon={faBookOpen} />
                        </div>
                      )}
                      {item.isNarrated ? (
                        <span
                          style={{
                            position: 'absolute',
                            top: '8px',
                            left: '8px',
                            backgroundColor: 'rgba(20, 28, 42, 0.86)',
                            color: '#F7EAD4',
                            fontSize: '0.68rem',
                            fontWeight: 700,
                            letterSpacing: '0.03em',
                            padding: '3px 8px',
                            borderRadius: '999px',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '5px',
                          }}
                        >
                          <FontAwesomeIcon icon={faMicrophoneLines} />
                          Narrated
                        </span>
                      ) : item.hasEBook && item.hasAudio ? (
                        <span
                          style={{
                            position: 'absolute',
                            top: '8px',
                            left: '8px',
                            backgroundColor: 'rgba(20, 28, 42, 0.82)',
                            color: '#FFFFFF',
                            fontSize: '0.68rem',
                            fontWeight: 700,
                            padding: '3px 8px',
                            borderRadius: '999px',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '5px',
                          }}
                        >
                          <FontAwesomeIcon icon={faHeadphones} />
                          Read-Along
                        </span>
                      ) : null}
                    </div>

                    <div style={{ padding: '10px 12px 12px', display: 'flex', flexDirection: 'column', gap: '4px', flex: 1 }}>
                      <div
                        style={{
                          fontWeight: 700,
                          fontSize: '0.9rem',
                          lineHeight: 1.3,
                          color: theme.textStrong,
                          display: '-webkit-box',
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: 'vertical',
                          overflow: 'hidden',
                        }}
                      >
                        {item.title}
                      </div>
                      <div style={{ fontSize: '0.8rem', color: theme.textSecondary }}>
                        {item.philosopher}
                        {yearLabel ? ` · ${yearLabel}` : ''}
                      </div>
                      <div style={{ fontSize: '0.74rem', color: theme.textMuted, marginTop: 'auto', paddingTop: '4px' }}>
                        {[item.audioDuration ? `🎧 ${item.audioDuration}` : null, wordLabel]
                          .filter(Boolean)
                          .join(' · ') || (item.hasEBook ? 'Free Ebook' : 'Free Audiobook')}
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>

            {filtered.length === 0 && (
              <div style={{ textAlign: 'center', padding: '48px 16px', color: theme.textMuted }}>
                No books or audiobooks match “{query}”.
              </div>
            )}

            {visibleCount < filtered.length && (
              <div style={{ textAlign: 'center', marginTop: '24px' }}>
                <button
                  type="button"
                  onClick={() => setVisibleCount((n) => n + 48)}
                  style={{
                    padding: '10px 22px',
                    borderRadius: '999px',
                    border: `1px solid ${theme.borderCard}`,
                    backgroundColor: theme.bgCard,
                    color: theme.textStrong,
                    fontWeight: 700,
                    fontSize: '0.9rem',
                    cursor: 'pointer',
                  }}
                >
                  Show more ({filtered.length - visibleCount} remaining)
                </button>
              </div>
            )}
            <footer
              style={{
                marginTop: '32px',
                paddingTop: '16px',
                borderTop: `1px solid ${theme.borderSubtle}`,
                textAlign: 'center',
                fontSize: '0.82rem',
                color: theme.textMuted,
              }}
            >
              Powered by the free, no-key{' '}
              <a
                href="https://philosophersapi.com"
                target="_blank"
                rel="noopener noreferrer"
                style={{ color: colors.darkBlue, fontWeight: 600, textDecoration: 'none' }}
              >
                Philosophers API
              </a>
              {' · '}
              <a
                href="https://philosophersapi.com/mcp"
                target="_blank"
                rel="noopener noreferrer"
                style={{ color: colors.darkBlue, fontWeight: 600, textDecoration: 'none' }}
              >
                Remote MCP Server
              </a>
            </footer>
          </>
        )}
      </div>
    </main>
  );
};

export default Library;
