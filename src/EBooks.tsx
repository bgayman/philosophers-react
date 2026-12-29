import React, { useMemo, useState } from 'react';
import { useQuery } from '@apollo/client';
import { gql } from '@apollo/client';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
    faArrowLeft,
    faArrowUpFromBracket,
    faArrowUpRightFromSquare,
    faBook,
    faChevronDown,
    faChevronRight,
    faLayerGroup,
} from '@fortawesome/free-solid-svg-icons';
import { useParams, useNavigate } from 'react-router-dom';
import colors from './color';
import theme from './theme';
import './Hardback.css';
import IconButton from './IconButton';
import { PhilosopherEBooksQuery } from './gql/graphql';
import Spacer from './Spacer';
import BooksCollection from './BooksCollection';
import { Book } from './BooksCollection';
import QuoteImage from './QuoteImage';
import LoadingBounce from './LoadingBounce';
import { buildBookShelfSections, formatPublicationYear } from './bookShelf';

const PHILOSOPHER_EBOOKS_QUERY = gql`
  query PhilosopherEBooks($username: String!) {
    philosopherByUsername(name: $username) {
      id
      name
      username
      images {
        illustrations {
          ill750x750
        }
      }
      libriVoxIDs
      libriVoxGetRequestLinks
      ebooks {
        id
        title
        relation
        year
        series
        volume
        copyright
        bookshelves
        authors {
          name
          birthYear
          deathYear
        }
        languages
        mediaType
        subjects
        formats {
          epubZip
          html
          image
          thumbnail
          mobi
          plainText
          plainTextISO
          plainTextUTF8
          rdf
          zip
        }
      }
    }
  }
`;

type PhilosopherEBook = PhilosopherEBooksQuery['philosopherByUsername']['ebooks'][number];

const EBooks = () => {
    const { username } = useParams();
    const navigate = useNavigate();
    const [expandedSeries, setExpandedSeries] = useState<Record<string, boolean>>({});

    const { loading, error, data } = useQuery<PhilosopherEBooksQuery>(PHILOSOPHER_EBOOKS_QUERY, {
        variables: { username }
    });

    const philosopher = data?.philosopherByUsername;

    const sections = useMemo(() => {
        if (!philosopher) return [];
        return buildBookShelfSections(philosopher.ebooks, philosopher.name, {
            groupingSeries: true,
        });
    }, [philosopher]);

    if (loading) return <LoadingBounce />;
    if (error || !philosopher) return null;

    const handleBack = () => {
        navigate(-1);
    };

    const handleShare = async () => {
        if (navigator.share) {
            try {
                await navigator.share({
                    title: `${philosopher.name}'s EBooks`,
                    url: window.location.href
                });
            } catch (err) {
                console.error('Share failed:', err);
            }
        }
    };

    const externalUrlFor = (book: PhilosopherEBook): string | null => {
        const html = book.formats.html;
        if (!html || book.id < 9_000_000) return null;
        if (html.includes('tigris.dev/') || html.includes('tigrisblob.io/')) return null;
        return html;
    };

    const externalHostFor = (url: string | null): string | null => {
        if (!url) return null;
        try {
            return new URL(url).hostname.replace(/^www\./, '');
        } catch {
            return null;
        }
    };

    const openBookReader = (book: PhilosopherEBook) => {
        const externalUrl = externalUrlFor(book);
        if (externalUrl) {
            window.open(externalUrl, '_blank', 'noopener,noreferrer');
            return;
        }
        navigate(`/profile/${username}/ebooks/${book.id}`, {
            state: {
                book: {
                    id: book.id,
                    title: book.title,
                    authors: book.authors,
                    coverImage: book.formats.image || book.formats.thumbnail || null,
                    epubUrl: book.formats.epubZip || null,
                },
                philosopherName: philosopher.name,
            },
        });
    };

    const toggleSeries = (key: string) => {
        setExpandedSeries((prev) => ({ ...prev, [key]: !prev[key] }));
    };

    const renderBookRow = (book: PhilosopherEBook, indented = false) => {
        const coverUrl = book.formats.thumbnail || book.formats.image;
        const authorsLine = book.authors.map((a) => a.name).join(', ');
        const yearLabel = formatPublicationYear(book.year);
        const externalUrl = externalUrlFor(book);
        const externalHost = externalHostFor(externalUrl);
        const subtitle = [authorsLine, yearLabel, externalHost ? `on ${externalHost}` : null].filter(Boolean).join(' · ');

        return (
            <button
                key={book.id}
                type="button"
                className="ebook-row"
                onClick={() => openBookReader(book)}
                style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                    padding: indented ? '8px 10px' : '10px',
                    borderRadius: '10px',
                    border: 'none',
                    backgroundColor: 'transparent',
                    textAlign: 'left',
                    width: '100%',
                    cursor: 'pointer',
                    transition: 'background-color 0.15s ease',
                }}
            >
                <div className="hardback is-small" style={{
                    width: indented ? '48px' : '64px',
                    height: indented ? '64px' : '84px',
                    flexShrink: 0,
                    backgroundColor: theme.borderBar,
                    borderRadius: '6px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: colors.blue,
                    overflow: 'hidden',
                    boxShadow: '0 2px 6px rgba(0, 0, 0, 0.08)',
                }}>
                    {coverUrl ? (
                        <img
                            src={coverUrl}
                            alt={book.title}
                            style={{
                                width: '100%',
                                height: '100%',
                                objectFit: 'cover',
                            }}
                        />
                    ) : (
                        <FontAwesomeIcon icon={faBook} />
                    )}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                    <h3 style={{
                        fontSize: indented ? '15px' : '16px',
                        fontWeight: 600,
                        color: theme.textStrong,
                        margin: 0,
                        lineHeight: 1.3,
                    }}>{book.title}</h3>
                    {subtitle && (
                        <p style={{
                            fontSize: '13.5px',
                            color: theme.textMuted,
                            margin: '4px 0 0 0',
                        }}>{subtitle}</p>
                    )}
                </div>
                <FontAwesomeIcon
                    icon={externalUrl ? faArrowUpRightFromSquare : faChevronRight}
                    style={{
                        color: theme.textFaint,
                        fontSize: '13px',
                        flexShrink: 0,
                        paddingRight: '4px',
                    }}
                />
            </button>
        );
    };

    return (
        <div style={{
            minHeight: '100vh',
            paddingBottom: 'calc(24px + var(--tab-bar-height))',
            backgroundColor: theme.bg
        }}>
            {/* Navigation Bar */}
            <div style={{
                position: 'sticky',
                top: 0,
                backgroundColor: theme.bgFrosted,
                backdropFilter: 'blur(20px)',
                WebkitBackdropFilter: 'blur(20px)',
                zIndex: 200,
                height: '62px',
                width: '100%',
                borderBottomColor: theme.borderBar,
                borderBottomWidth: '4px',
                borderBottomStyle: 'solid',
                display: 'flex',
                flexDirection: 'row',
                alignItems: 'center',
                gap: '8px'
            }}>
                <IconButton onClick={handleBack} accessibilityLabel='Go back'>
                    <FontAwesomeIcon icon={faArrowLeft} size="lg" />
                </IconButton>
                <div style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '2px'
                }}>
                    <div style={{
                        fontWeight: 700,
                        fontSize: '1.4em',
                        color: theme.textPrimary,
                    }}>
                        {philosopher.name}
                    </div>
                    <div style={{
                        fontWeight: 500,
                        fontSize: '0.8em',
                        color: theme.textPrimary,
                        opacity: 0.9,
                    }}>
                        {philosopher.ebooks.length === 1 ? '1 ebook' : `${philosopher.ebooks.length} ebooks`}
                    </div>
                </div>
                <Spacer />
                <IconButton onClick={handleShare}>
                    <FontAwesomeIcon icon={faArrowUpFromBracket} size="lg" />
                </IconButton>
            </div>

            {/* Header Section */}
            <div style={{
                padding: '16px',
                backgroundColor: theme.bgSubtle,
                borderBottomColor: theme.borderBar,
                borderBottomWidth: '4px',
                borderBottomStyle: 'solid',
                display: 'grid',
                gridTemplate: '1fr / 1fr'
            }}>
                <div style={{
                    gridArea: '1 / 1',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '16px',
                    flexDirection: 'row'
                }}>
                    <BooksCollection
                        books={philosopher.ebooks.map((book: PhilosopherEBook): Book => ({
                            id: `${book.id}`,
                            title: book.title,
                            image: book.formats.thumbnail || book.formats.image
                        }))}
                    />
                    <div>
                        <h2 style={{
                            fontSize: '20px',
                            fontWeight: 'bold',
                            color: theme.textStrong,
                            margin: 0,
                        }}>{philosopher.name}</h2>
                        <a
                            href="https://www.gutenberg.org"
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{
                                color: colors.blue,
                                fontSize: '14px',
                                textDecoration: 'none',
                            }}
                        >
                            Project Gutenberg
                        </a>
                    </div>
                    <Spacer />
                </div>
                <div style={{
                    width: '190px',
                    height: '190px',
                    borderRadius: '50%',
                    gridArea: '1 / 1',
                    zIndex: 10,
                    display: 'flex',
                    flexDirection: 'row',
                    alignItems: 'end',
                    gap: '20px',
                }}>
                    <Spacer />
                    <div style={{
                        width: '80px',
                        height: '80px',
                        borderRadius: '50%',
                        boxShadow: `0px 0px 10px ${colors.black}bb`
                    }}>
                        <QuoteImage philosopher={{
                            id: philosopher.id,
                            name: philosopher.name,
                            username: philosopher.username,
                            images: {
                                thumbnailIllustrations: {
                                    thumbnailIll150x150: philosopher.images.illustrations.ill750x750
                                }
                            }
                        }} width='80px' height='80px' />
                    </div>
                </div>
            </div>

            {/* Grouped Books List (Works, Collections, About <Philosopher>) */}
            <div style={{ padding: '16px' }}>
                {sections.map((section, sectionIndex) => (
                    <section
                        key={section.title ?? `section-${sectionIndex}`}
                        style={{ marginTop: sectionIndex === 0 ? 0 : '22px' }}
                    >
                        {section.title && (
                            <h2 style={{
                                fontSize: '18px',
                                fontWeight: 700,
                                color: theme.textPrimary,
                                margin: '0 0 10px 8px',
                                letterSpacing: '-0.01em',
                            }}>
                                {section.title}
                            </h2>
                        )}
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                            {section.items.map((item) => {
                                if (item.type === 'book') {
                                    return renderBookRow(item.book);
                                }
                                const seriesKey = `${section.title ?? 'works'}::${item.title}`;
                                const isExpanded = !!expandedSeries[seriesKey];
                                const leadBook = item.volumes[0];
                                const coverUrl = leadBook?.formats.thumbnail || leadBook?.formats.image;
                                const firstYear = formatPublicationYear(leadBook?.year);
                                const seriesMeta = [
                                    `${item.volumes.length} volumes`,
                                    firstYear,
                                ].filter(Boolean).join(' · ');

                                return (
                                    <div key={seriesKey}>
                                        <button
                                            type="button"
                                            className="ebook-row"
                                            aria-expanded={isExpanded}
                                            onClick={() => toggleSeries(seriesKey)}
                                            style={{
                                                display: 'flex',
                                                alignItems: 'center',
                                                gap: '12px',
                                                padding: '10px',
                                                borderRadius: '10px',
                                                border: 'none',
                                                backgroundColor: isExpanded ? theme.bgSubtle : 'transparent',
                                                textAlign: 'left',
                                                width: '100%',
                                                cursor: 'pointer',
                                                transition: 'background-color 0.15s ease',
                                            }}
                                        >
                                            {/* Stacked cover appearance for multivolume series */}
                                            <div style={{
                                                position: 'relative',
                                                width: '64px',
                                                height: '84px',
                                                flexShrink: 0,
                                            }}>
                                                <div style={{
                                                    position: 'absolute',
                                                    top: '-3px',
                                                    left: '4px',
                                                    width: '60px',
                                                    height: '80px',
                                                    borderRadius: '6px',
                                                    backgroundColor: theme.borderBar,
                                                    border: `1px solid ${theme.divider}`,
                                                }} />
                                                <div className="hardback is-small" style={{
                                                    position: 'relative',
                                                    width: '62px',
                                                    height: '82px',
                                                    marginTop: '2px',
                                                    backgroundColor: theme.borderBar,
                                                    borderRadius: '6px',
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    justifyContent: 'center',
                                                    color: colors.blue,
                                                    overflow: 'hidden',
                                                    boxShadow: '0 2px 6px rgba(0, 0, 0, 0.12)',
                                                }}>
                                                    {coverUrl ? (
                                                        <img
                                                            src={coverUrl}
                                                            alt={item.title}
                                                            style={{
                                                                width: '100%',
                                                                height: '100%',
                                                                objectFit: 'cover',
                                                            }}
                                                        />
                                                    ) : (
                                                        <FontAwesomeIcon icon={faLayerGroup} />
                                                    )}
                                                </div>
                                            </div>
                                            <div style={{ flex: 1, minWidth: 0 }}>
                                                <h3 style={{
                                                    fontSize: '16px',
                                                    fontWeight: 600,
                                                    color: theme.textStrong,
                                                    margin: 0,
                                                    lineHeight: 1.3,
                                                }}>{item.title}</h3>
                                                <p style={{
                                                    fontSize: '13.5px',
                                                    color: theme.textMuted,
                                                    margin: '4px 0 0 0',
                                                }}>{seriesMeta}</p>
                                            </div>
                                            <FontAwesomeIcon
                                                icon={isExpanded ? faChevronDown : faChevronRight}
                                                style={{
                                                    color: theme.textFaint,
                                                    fontSize: '13px',
                                                    flexShrink: 0,
                                                    paddingRight: '4px',
                                                }}
                                            />
                                        </button>

                                        {isExpanded && (
                                            <div style={{
                                                marginLeft: '20px',
                                                marginTop: '4px',
                                                paddingLeft: '12px',
                                                borderLeft: `2px solid ${theme.borderBar}`,
                                                display: 'flex',
                                                flexDirection: 'column',
                                                gap: '4px',
                                            }}>
                                                {item.volumes.map((vol) => renderBookRow(vol, true))}
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    </section>
                ))}
            </div>

            <style>
                {`
          @keyframes spin {
            from { transform: rotate(0deg); }
            to { transform: rotate(360deg); }
          }
          .ebook-row:hover {
            background-color: var(--bg-hover) !important;
          }
          .ebook-row:focus-visible {
            outline: 2px solid ${colors.blue};
            outline-offset: 2px;
          }
        `}
            </style>
        </div>
    );
};

export default EBooks;
