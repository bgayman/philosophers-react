import React, { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@apollo/client';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faArrowLeft,
  faArrowUpFromBracket,
  faArrowUpRightFromSquare,
  faBookOpen,
  faDownload,
  faHeadphones,
  faMicrophoneLines,
} from '@fortawesome/free-solid-svg-icons';
import colors from './color';
import theme from './theme';
import IconButton from './IconButton';
import './Library.css';
import './Hardback.css';
import LoadingBounce from './LoadingBounce';
import usePageTitle from './usePageTitle';
import { LibraryEditionSummary } from './Library';
import { AUDIOBOOK_QUERY } from './Audiobook';
import { AudiobookQuery, AudiobookQueryVariables } from './gql/graphql';
import { useAccount } from './account/AccountContext';
import { useAudiobookPlayer } from './audiobook/AudiobookPlayerContext';
import { ActiveAudiobookMeta, sortAudiobookSections } from './audiobook/gutenbergText';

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
  externalURL?: string | null;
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

function formatExternalHost(url?: string | null): string | null {
  if (!url) return null;
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return null;
  }
}

const LibraryWork: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();

  const [edition, setEdition] = useState<LibraryEditionDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  usePageTitle(edition ? `${edition.title} — ${edition.philosopher}` : 'Library');

  // "Read & Listen Along" has to start the recording inside the click, or the browser refuses to play it. The
  // library's own listing has no audio addresses, so the recording is fetched as soon as the page knows it,
  // ready for the click.
  const player = useAudiobookPlayer();
  const { library } = useAccount();
  const recordingID = edition?.book || !edition?.philosopherHandle ? edition?.audiobooks[0]?.id : undefined;
  const { data: recording } = useQuery<AudiobookQuery, AudiobookQueryVariables>(AUDIOBOOK_QUERY, {
    variables: { idString: recordingID ?? '' },
    skip: !recordingID,
  });
  const narration = useMemo(() => {
    const { philosopher, audiobook } = recording?.philosopherByAudiobookID || {};
    const bookID = edition?.book?.id;
    if (!philosopher || !audiobook || bookID === undefined) return null;
    const sections = sortAudiobookSections(audiobook.sections ?? []);
    const meta: ActiveAudiobookMeta = {
      id: audiobook.id,
      title: audiobook.title,
      language: audiobook.language,
      totalTimeSecs: audiobook.totalTimeSecs,
      sections,
      gutenbergTexts: audiobook.gutenbergTexts ?? [],
      philosopherName: philosopher.name,
      philosopherUsername: philosopher.username,
    };
    // The run of sections that reads this book: from its first section to the next text's first, as the reader
    // works it out for a recording that is already playing.
    const texts = [...meta.gutenbergTexts].sort((a, b) => a.firstSection - b.firstSection);
    const at = texts.findIndex(text => text.gutenbergID === bookID);
    if (at < 0) return null;
    const sectionStart = Math.max(0, texts[at].firstSection - 1);
    const sectionEnd = at + 1 < texts.length ? Math.max(sectionStart, texts[at + 1].firstSection - 1) : sections.length;
    return { audiobook: meta, sectionStart, sectionEnd };
  }, [recording, edition?.book?.id]);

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

  // The library can spell a name differently from the profile ("Jean Jacques Rousseau"), and then it sends no
  // handle; the recording knows whose it is.
  const handle = edition.philosopherHandle || recording?.philosopherByAudiobookID?.philosopher?.username.replace(/^@/, '') || null;
  const primaryAudio = edition.audiobooks[0] || null;
  const yearLabel = formatYear(edition.year);
  const externalUrl = edition.externalURL || null;
  const externalHost = formatExternalHost(externalUrl);
  const readerUrl = edition.book && !externalUrl ? `/read/${edition.book.id}` : null;
  const audioUrl =
    primaryAudio && handle ? `/profile/${handle}/audiobooks/${primaryAudio.id}` : null;

  // `listen` starts the recording as well, from where the listener left it if that is inside this book.
  const openReader = (listen = false, chapter?: number) => {
    if (!edition.book || !readerUrl) return;
    if (listen && narration) {
      const { audiobook, sectionStart, sectionEnd } = narration;
      if (player.audiobook?.id === audiobook.id) {
        if (!player.isPlaying) player.togglePlayPause();
      } else {
        const saved = library.listeningProgress[audiobook.id];
        const resume = saved && saved.sectionIndex >= sectionStart && saved.sectionIndex < sectionEnd;
        const index = resume ? saved.sectionIndex : sectionStart;
        if (audiobook.sections[index]?.listenURL) {
          player.playAudiobookSection(audiobook, index, resume ? saved.secondsIn : 0, true);
        }
      }
    }
    navigate(readerUrl, {
      state: {
        ...(listen && narration ? { narration } : {}),
        ...(chapter === undefined ? {} :
          { jumpToChapter: { title: edition.chapters[chapter], index: chapter }, chapterTitles: edition.chapters }),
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
      {/* The same bar as the app's other detail pages: back, the title, share. */}
      <header
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 10,
          height: '62px',
          boxSizing: 'border-box',
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          padding: '0 16px',
          backgroundColor: theme.bgFrosted,
          backdropFilter: 'blur(20px)',
          WebkitBackdropFilter: 'blur(20px)',
          borderBottom: `4px solid ${theme.borderBar}`,
        }}
      >
        <IconButton onClick={() => navigate(-1)} accessibilityLabel="Back">
          <FontAwesomeIcon icon={faArrowLeft} size="lg" />
        </IconButton>
        <div
          style={{
            flex: 1,
            minWidth: 0,
            fontSize: '1.4em',
            fontWeight: 700,
            color: theme.textPrimary,
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}
        >
          {edition.title}
        </div>
        <IconButton onClick={handleShare} accessibilityLabel="Share">
          <FontAwesomeIcon icon={faArrowUpFromBracket} size="lg" />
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
            <span
              className={edition.hasEBook ? 'hardback' : undefined}
              style={{
                display: 'block',
                width: '185px',
                maxWidth: '45vw',
                borderRadius: '12px',
                overflow: 'hidden',
                boxShadow: '0 10px 28px rgba(0,0,0,0.18)',
                flexShrink: 0,
              }}
            >
              <img
                src={edition.coverURL}
                alt={`Cover of ${edition.title}`}
                style={{ display: 'block', width: '100%', objectFit: 'cover' }}
              />
            </span>
          )}

          <div style={{ flex: '1 1 280px', minWidth: 0 }}>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '10px' }}>
              {edition.isNarrated && (
                <span
                  style={{
                    backgroundColor: theme.bgActive,
                    color: theme.accentStrong,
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
                  Original Recording
                </span>
              )}
              {edition.hasEBook && edition.hasAudio && (
                <span
                  style={{
                    backgroundColor: theme.bgActive,
                    color: theme.accentStrong,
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

            <h1 style={{ margin: '0 0 8px', fontSize: '1.4rem', lineHeight: 1.2, fontWeight: 700, color: theme.textPrimary }}>
              {edition.title}
            </h1>

            <div style={{ fontSize: '1rem', color: theme.textSecondary, marginBottom: '8px' }}>
              {handle ? (
                <Link
                  to={`/profile/${handle}`}
                  style={{ color: theme.textPrimary, fontWeight: 700, textDecoration: 'none' }}
                >
                  {edition.philosopher}
                </Link>
              ) : (
                <strong style={{ color: theme.textPrimary }}>{edition.philosopher}</strong>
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
              {externalUrl && (
                <a
                  href={externalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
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
                    textDecoration: 'none',
                  }}
                >
                  <FontAwesomeIcon icon={faArrowUpRightFromSquare} />
                  {externalHost ? `Read on ${externalHost}` : 'Read on Original Site'}
                </a>
              )}

              {readerUrl && (
                <button
                  type="button"
                  onClick={() => openReader(edition.hasAudio)}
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
                    border: 'none',
                    backgroundColor: theme.bgSubtle,
                    color: theme.accentStrong,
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
                    border: 'none',
                    backgroundColor: theme.bgSubtle,
                    color: theme.accentStrong,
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
            <h2 style={{ fontSize: '1.2rem', fontWeight: 750, margin: '0 0 14px', color: theme.textPrimary }}>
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
            <h2 style={{ fontSize: '1.2rem', fontWeight: 750, margin: '0 0 14px', color: theme.textPrimary }}>
              {edition.audiobooks.length === 1 ? 'Synced Audiobook' : `Audio Recordings (${edition.audiobooks.length})`}
            </h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {edition.audiobooks.map((ab) => {
                const abLink = handle ? `/profile/${handle}/audiobooks/${ab.id}` : null;
                const readers = Array.from(new Set(ab.sections.flatMap((s) => s.readers))).slice(0, 3);
                const cardStyle: React.CSSProperties = {
                  display: 'flex',
                  alignItems: 'center',
                  gap: '14px',
                  padding: '12px 14px',
                  borderRadius: '12px',
                  backgroundColor: theme.bgCard,
                  border: `1px solid ${theme.borderCard}`,
                };
                const card = (
                  <>
                    <img
                      src={ab.coverArtURL}
                      alt={ab.title}
                      style={{ width: '54px', height: '54px', borderRadius: '8px', objectFit: 'cover', flexShrink: 0 }}
                    />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 700, fontSize: '0.94rem', color: theme.textPrimary }}>{ab.title}</div>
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
                      <span
                        style={{
                          padding: '7px 14px',
                          borderRadius: '999px',
                          backgroundColor: theme.bgSubtle,
                          color: theme.accentStrong,
                          fontWeight: 600,
                          fontSize: '0.82rem',
                          flexShrink: 0,
                        }}
                      >
                        Open Player
                      </span>
                    )}
                  </>
                );
                // The whole card opens the recording's chapter list and player.
                return abLink ? (
                  <Link key={ab.id} to={abLink} style={{ ...cardStyle, color: 'inherit', textDecoration: 'none' }}>
                    {card}
                  </Link>
                ) : (
                  <div key={ab.id} style={cardStyle}>
                    {card}
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Table of Contents */}
        {edition.chapters.length > 0 && (
          <section style={{ marginBottom: '28px' }}>
            <h2 style={{ fontSize: '1.2rem', fontWeight: 750, margin: '0 0 14px', color: theme.textPrimary }}>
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
                      onClick={() => openReader(false, idx)}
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
            <h2 style={{ fontSize: '1.2rem', fontWeight: 750, margin: '0 0 14px', color: theme.textPrimary }}>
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
                    onClick={() => openReader()}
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
            <h2 style={{ fontSize: '1.2rem', fontWeight: 750, margin: '0 0 14px', color: theme.textPrimary }}>
              More Works by {edition.philosopher}
            </h2>
            {/* The same cards as the Library itself. */}
            <div className="library-grid">
              {edition.related.map((rel) => {
                const cover = rel.thumbnailURL || rel.coverURL;
                return (
                  <Link key={rel.slug} to={`/library/${rel.slug}`} className="library-card">
                    <span className={'library-cover' + (rel.hasEBook ? ' hardback' : ' is-square')}>
                      {cover ? <img src={cover} alt={`Cover of ${rel.title}`} loading="lazy" /> : <FontAwesomeIcon icon={faBookOpen} />}
                    </span>
                    <strong>{rel.title}</strong>
                  </Link>
                );
              })}
            </div>
          </section>
        )}

        <p className="library-notice">
          Hosted texts and recordings are in the public domain in the United States. Readers outside the United States should check their local copyright laws before reading or downloading.
        </p>
      </article>
    </main>
  );
};

export default LibraryWork;
