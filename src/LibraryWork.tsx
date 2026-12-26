import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faArrowLeft,
  faArrowUpFromBracket,
  faBookOpen,
  faDownload,
  faHeadphones,
  faMicrophoneLines,
} from '@fortawesome/free-solid-svg-icons';
import colors from './color';
import theme from './theme';
import IconButton from './IconButton';
import LoadingBounce from './LoadingBounce';
import usePageTitle from './usePageTitle';
import { LibraryEditionSummary } from './Library';

const API_BASE = 'https://philosophersapi.com';

interface CatalogAudiobookSection {
  id: string;
  sectionNumber: string;
  title?: string | null;
  playtimeSeconds?: string | null;
  readers: string[];
}

interface CatalogAudiobook {
  id: string;
  title: string;
  description?: string | null;
  language?: string | null;
  totalTime?: string | null;
  totalTimeSecs: number;
  numberOfSections: number;
  coverArtURL: string;
  sections: CatalogAudiobookSection[];
}

interface CatalogBook {
  id: number;
  title: string;
  authors: { name: string }[];
  coverURL?: string | null;
  thumbnailURL?: string | null;
}

interface LibraryEditionDetail {
  slug: string;
  title: string;
  philosopher: string;
  philosophers: string[];
  philosopherHandle?: string | null;
  year?: number | null;
  relation?: string | null;
  translators: string[];
  description?: string | null;
  coverURL?: string | null;
  epubURL?: string | null;
  hasEBook: boolean;
  hasAudio: boolean;
  isNarrated: boolean;
  wordCount?: number | null;
  chapters: string[];
  excerpt?: string | null;
  subjects: string[];
  book?: CatalogBook | null;
  audiobooks: CatalogAudiobook[];
  related: LibraryEditionSummary[];
}

function formatYear(year?: number | null): string | null {
  if (year === null || year === undefined) return null;
  return year < 0 ? `${Math.abs(year)} BCE` : String(year);
}

const LibraryWork: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();

  const [edition, setEdition] = useState<LibraryEditionDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  usePageTitle(edition ? `${edition.title} — ${edition.philosopher}` : 'Library');

  useEffect(() => {
    if (!slug) return;
    let cancelled = false;
    setLoading(true);
    setNotFound(false);
    fetch(`${API_BASE}/api/library/${encodeURIComponent(slug)}`, { headers: { accept: 'application/json' } })
      .then((res) => {
        if (res.status === 404) {
          if (!cancelled) {
            setNotFound(true);
            setLoading(false);
          }
          return null;
        }
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((payload: LibraryEditionDetail | null) => {
        if (!cancelled && payload) {
          setEdition(payload);
          setLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setNotFound(true);
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [slug]);

  const handleShare = async () => {
    if (!edition) return;
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title: `${edition.title} — ${edition.philosopher}`, url });
      } catch {
        // User dismissed share sheet.
      }
    } else if (navigator.clipboard) {
      navigator.clipboard.writeText(url).catch(() => {});
    }
  };

  if (loading) return <LoadingBounce />;

  if (notFound || !edition) {
    return (
      <main style={{ padding: '40px 20px', textAlign: 'center', color: theme.textPrimary }}>
        <h1>Edition not found</h1>
        <p style={{ color: theme.textSecondary }}>We couldn’t find that book or audiobook in the library.</p>
        <Link to="/library" style={{ color: colors.darkBlue, fontWeight: 700 }}>
          Browse the full Philosophy Library →
        </Link>
      </main>
    );
  }

  const primaryAudio = edition.audiobooks[0] || null;
  const yearLabel = formatYear(edition.year);
  const readerUrl = edition.book ? `/read/${edition.book.id}` : null;
  const audioUrl =
    primaryAudio && edition.philosopherHandle
      ? `/profile/${edition.philosopherHandle}/audiobooks/${primaryAudio.id}`
      : null;

  const openReader = () => {
    if (!edition.book || !readerUrl) return;
    navigate(readerUrl, {
      state: {
        book: {
          id: edition.book.id,
          title: edition.book.title,
          authors: edition.book.authors,
          coverImage: edition.coverURL || null,
          epubUrl: edition.epubURL || null,
        },
      },
    });
  };

  const excerptParagraphs = (edition.excerpt || '')
    .split(/\n\n+/)
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <main style={{ minHeight: '100vh', backgroundColor: theme.bg, color: theme.textPrimary, paddingBottom: '96px' }}>
      <header
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 10,
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          padding: '10px 16px',
          backgroundColor: theme.bgFrosted,
          backdropFilter: 'blur(12px)',
          WebkitBackdropFilter: 'blur(12px)',
          borderBottom: `1px solid ${theme.borderBar}`,
        }}
      >
        <IconButton onClick={() => navigate(-1)} accessibilityLabel="Back">
          <FontAwesomeIcon icon={faArrowLeft} />
        </IconButton>
        <nav
          aria-label="Breadcrumb"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            fontSize: '0.86rem',
            color: theme.textMuted,
            overflow: 'hidden',
            whiteSpace: 'nowrap',
            textOverflow: 'ellipsis',
            flex: 1,
          }}
        >
          <Link to="/library" style={{ color: theme.textSecondary, textDecoration: 'none', fontWeight: 600 }}>
            Library
          </Link>
          <span>›</span>
          {edition.philosopherHandle ? (
            <Link
              to={`/profile/${edition.philosopherHandle}`}
              style={{ color: theme.textSecondary, textDecoration: 'none', fontWeight: 600 }}
            >
              {edition.philosopher}
            </Link>
          ) : (
            <span>{edition.philosopher}</span>
          )}
        </nav>
        <IconButton onClick={handleShare} accessibilityLabel="Share">
          <FontAwesomeIcon icon={faArrowUpFromBracket} />
        </IconButton>
      </header>

      <article style={{ padding: '24px 20px', maxWidth: '780px', margin: '0 auto' }}>
        {/* Hero */}
        <div
          style={{
            display: 'flex',
            gap: '24px',
            flexWrap: 'wrap',
            alignItems: 'flex-start',
            marginBottom: '28px',
          }}
        >
          {edition.coverURL && (
            <img
              src={edition.coverURL}
              alt={`Cover of ${edition.title}`}
              style={{
                width: '185px',
                maxWidth: '45vw',
                borderRadius: '12px',
                boxShadow: '0 10px 28px rgba(0,0,0,0.18)',
                objectFit: 'cover',
                flexShrink: 0,
              }}
            />
          )}

          <div style={{ flex: '1 1 280px', minWidth: 0 }}>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '10px' }}>
              {edition.isNarrated && (
                <span
                  style={{
                    backgroundColor: colors.darkBlue,
                    color: '#F7EAD4',
                    fontSize: '0.75rem',
                    fontWeight: 700,
                    padding: '4px 10px',
                    borderRadius: '999px',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                  }}
                >
                  <FontAwesomeIcon icon={faMicrophoneLines} />
                  Narrated Edition
                </span>
              )}
              {edition.hasEBook && edition.hasAudio && (
                <span
                  style={{
                    backgroundColor: theme.bgPill,
                    color: theme.textStrong,
                    border: `1px solid ${theme.borderSubtle}`,
                    fontSize: '0.75rem',
                    fontWeight: 700,
                    padding: '4px 10px',
                    borderRadius: '999px',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                  }}
                >
                  <FontAwesomeIcon icon={faHeadphones} />
                  Word-Synced Read-Along
                </span>
              )}
            </div>

            <h1 style={{ margin: '0 0 8px', fontSize: '1.65rem', lineHeight: 1.2, fontWeight: 800, color: theme.textStrong }}>
              {edition.title}
            </h1>

            <div style={{ fontSize: '1rem', color: theme.textSecondary, marginBottom: '8px' }}>
              {edition.philosopherHandle ? (
                <Link
                  to={`/profile/${edition.philosopherHandle}`}
                  style={{ color: theme.textStrong, fontWeight: 700, textDecoration: 'none' }}
                >
                  {edition.philosopher}
                </Link>
              ) : (
                <strong style={{ color: theme.textStrong }}>{edition.philosopher}</strong>
              )}
              {yearLabel ? ` · ${yearLabel}` : ''}
            </div>

            {edition.translators.length > 0 && (
              <div style={{ fontSize: '0.88rem', color: theme.textMuted, marginBottom: '10px' }}>
                Translated by {edition.translators.join(', ')}
              </div>
            )}

            <div style={{ fontSize: '0.85rem', color: theme.textMuted, marginBottom: '18px' }}>
              {[
                edition.wordCount ? `${edition.wordCount.toLocaleString()} words` : null,
                edition.chapters.length ? `${edition.chapters.length} chapters` : null,
                primaryAudio?.totalTime ? `Audio ${primaryAudio.totalTime}` : null,
              ]
                .filter(Boolean)
                .join(' · ')}
            </div>

            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
              {readerUrl && (
                <button
                  type="button"
                  onClick={openReader}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '8px',
                    padding: '11px 18px',
                    borderRadius: '999px',
                    border: 'none',
                    backgroundColor: colors.darkBlue,
                    color: colors.white,
                    fontWeight: 700,
                    fontSize: '0.92rem',
                    cursor: 'pointer',
                  }}
                >
                  <FontAwesomeIcon icon={faBookOpen} />
                  {edition.hasAudio ? 'Read & Listen Along' : 'Read Free'}
                </button>
              )}

              {audioUrl && primaryAudio && (
                <Link
                  to={audioUrl}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '8px',
                    padding: '11px 18px',
                    borderRadius: '999px',
                    border: `1px solid ${theme.borderCard}`,
                    backgroundColor: theme.bgCard,
                    color: theme.textStrong,
                    fontWeight: 700,
                    fontSize: '0.92rem',
                    textDecoration: 'none',
                  }}
                >
                  <FontAwesomeIcon icon={faHeadphones} />
                  Listen ({primaryAudio.totalTime || `${primaryAudio.numberOfSections} ch`})
                </Link>
              )}

              {edition.epubURL && (
                <a
                  href={edition.epubURL}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '8px',
                    padding: '11px 16px',
                    borderRadius: '999px',
                    border: `1px solid ${theme.borderCard}`,
                    backgroundColor: theme.bgSubtle,
                    color: theme.textSecondary,
                    fontWeight: 600,
                    fontSize: '0.88rem',
                    textDecoration: 'none',
                  }}
                >
                  <FontAwesomeIcon icon={faDownload} />
                  EPUB
                </a>
              )}
            </div>
          </div>
        </div>

        {/* About */}
        {edition.description && (
          <section style={{ marginBottom: '28px' }}>
            <h2 style={{ fontSize: '1.1rem', fontWeight: 700, margin: '0 0 10px', color: theme.textStrong }}>
              About This Edition
            </h2>
            <p style={{ margin: 0, lineHeight: 1.65, color: theme.textSecondary, fontSize: '0.96rem' }}>
              {edition.description}
            </p>
            {edition.subjects.length > 0 && (
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '12px' }}>
                {edition.subjects.slice(0, 8).map((subj) => (
                  <span
                    key={subj}
                    style={{
                      fontSize: '0.78rem',
                      padding: '4px 10px',
                      borderRadius: '999px',
                      backgroundColor: theme.bgPill,
                      color: theme.textMuted,
                    }}
                  >
                    {subj}
                  </span>
                ))}
              </div>
            )}
          </section>
        )}

        {/* Synced Audio Editions */}
        {edition.audiobooks.length > 0 && (
          <section style={{ marginBottom: '28px' }}>
            <h2 style={{ fontSize: '1.1rem', fontWeight: 700, margin: '0 0 12px', color: theme.textStrong }}>
              {edition.audiobooks.length === 1 ? 'Synced Audiobook' : `Audio Recordings (${edition.audiobooks.length})`}
            </h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {edition.audiobooks.map((ab) => {
                const abLink = edition.philosopherHandle
                  ? `/profile/${edition.philosopherHandle}/audiobooks/${ab.id}`
                  : null;
                const readers = Array.from(new Set(ab.sections.flatMap((s) => s.readers))).slice(0, 3);
                return (
                  <div
                    key={ab.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '14px',
                      padding: '12px 14px',
                      borderRadius: '12px',
                      backgroundColor: theme.bgCard,
                      border: `1px solid ${theme.borderCard}`,
                    }}
                  >
                    <img
                      src={ab.coverArtURL}
                      alt={ab.title}
                      style={{ width: '54px', height: '54px', borderRadius: '8px', objectFit: 'cover', flexShrink: 0 }}
                    />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 700, fontSize: '0.94rem', color: theme.textStrong }}>{ab.title}</div>
                      <div style={{ fontSize: '0.82rem', color: theme.textMuted }}>
                        {[
                          ab.totalTime || null,
                          `${ab.numberOfSections} chapters`,
                          readers.length ? `Read by ${readers.join(', ')}` : null,
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                      </div>
                    </div>
                    {abLink && (
                      <Link
                        to={abLink}
                        style={{
                          padding: '7px 14px',
                          borderRadius: '999px',
                          backgroundColor: theme.bgPill,
                          color: theme.textStrong,
                          fontWeight: 700,
                          fontSize: '0.82rem',
                          textDecoration: 'none',
                          flexShrink: 0,
                        }}
                      >
                        Open Player
                      </Link>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Table of Contents */}
        {edition.chapters.length > 0 && (
          <section style={{ marginBottom: '28px' }}>
            <h2 style={{ fontSize: '1.1rem', fontWeight: 700, margin: '0 0 12px', color: theme.textStrong }}>
              Table of Contents ({edition.chapters.length})
            </h2>
            <ol
              style={{
                margin: 0,
                padding: '14px 18px 14px 36px',
                borderRadius: '14px',
                backgroundColor: theme.bgCard,
                border: `1px solid ${theme.borderCard}`,
                lineHeight: 1.75,
                fontSize: '0.92rem',
                color: theme.textSecondary,
              }}
            >
              {edition.chapters.map((ch, idx) => (
                <li key={`${idx}-${ch}`}>
                  {readerUrl ? (
                    <button
                      type="button"
                      onClick={openReader}
                      style={{
                        background: 'none',
                        border: 'none',
                        padding: 0,
                        color: 'inherit',
                        font: 'inherit',
                        textAlign: 'left',
                        cursor: 'pointer',
                      }}
                    >
                      {ch}
                    </button>
                  ) : (
                    ch
                  )}
                </li>
              ))}
            </ol>
          </section>
        )}

        {/* Opening Excerpt */}
        {excerptParagraphs.length > 0 && (
          <section style={{ marginBottom: '32px' }}>
            <h2 style={{ fontSize: '1.1rem', fontWeight: 700, margin: '0 0 12px', color: theme.textStrong }}>
              Opening Excerpt
            </h2>
            <div
              style={{
                padding: '22px 24px',
                borderRadius: '14px',
                backgroundColor: theme.bgCard,
                border: `1px solid ${theme.borderCard}`,
                fontFamily: 'Georgia, "Times New Roman", serif',
                fontSize: '1.02rem',
                lineHeight: 1.78,
                color: theme.textPrimary,
              }}
            >
              {excerptParagraphs.map((para, idx) => (
                <p key={idx} style={{ margin: idx === 0 ? '0 0 1em' : '1em 0' }}>
                  {para}
                </p>
              ))}
              {readerUrl && (
                <div style={{ marginTop: '18px', fontFamily: 'inherit' }}>
                  <button
                    type="button"
                    onClick={openReader}
                    style={{
                      background: 'none',
                      border: 'none',
                      padding: 0,
                      color: theme.accentStrong,
                      fontWeight: 700,
                      fontSize: '0.94rem',
                      cursor: 'pointer',
                    }}
                  >
                    Continue reading in Reader →
                  </button>
                </div>
              )}
            </div>
          </section>
        )}

        {/* Related works */}
        {edition.related.length > 0 && (
          <section>
            <h2 style={{ fontSize: '1.1rem', fontWeight: 700, margin: '0 0 12px', color: theme.textStrong }}>
              More Works by {edition.philosopher}
            </h2>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))',
                gap: '14px',
              }}
            >
              {edition.related.map((rel) => (
                <Link
                  key={rel.slug}
                  to={`/library/${rel.slug}`}
                  style={{
                    textDecoration: 'none',
                    color: 'inherit',
                    backgroundColor: theme.bgCard,
                    border: `1px solid ${theme.borderCard}`,
                    borderRadius: '12px',
                    overflow: 'hidden',
                    display: 'flex',
                    flexDirection: 'column',
                  }}
                >
                  {(rel.thumbnailURL || rel.coverURL) && (
                    <img
                      src={rel.thumbnailURL || rel.coverURL || ''}
                      alt={rel.title}
                      loading="lazy"
                      style={{
                        width: '100%',
                        aspectRatio: rel.hasEBook ? '2 / 3' : '1 / 1',
                        objectFit: 'cover',
                        display: 'block',
                      }}
                    />
                  )}
                  <div style={{ padding: '8px 10px', fontSize: '0.84rem', fontWeight: 700, color: theme.textStrong }}>
                    {rel.title}
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}
      </article>
    </main>
  );
};

export default LibraryWork;
