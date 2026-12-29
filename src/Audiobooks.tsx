import React, { useMemo } from 'react';
import { useQuery } from '@apollo/client';
import { gql } from '@apollo/client';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faArrowLeft, faArrowUpFromBracket } from '@fortawesome/free-solid-svg-icons';
import { useParams, useNavigate, NavLink } from 'react-router-dom';
import colors from './color';
import theme from './theme';
import IconButton from './IconButton';
import QuoteImage from './QuoteImage';
import BooksCollection from './BooksCollection';
import LoadingBounce from './LoadingBounce';
import { PhilosopherAudiobooksQuery } from './gql/graphql';
import Spacer from './Spacer';
import { buildBookShelfSections, formatPublicationYear } from './bookShelf';

const PHILOSOPHER_AUDIOBOOKS_QUERY = gql`
  query PhilosopherAudiobooks($name: String!) {
    philosopherByUsername(name: $name) {
      id
      name
      username
      images {
        illustrations {
          ill750x750
        }
      }
      libriVoxBooks {
        id
        title
        totalTime
        relation
        year
        series
        volume
      }
    }
  }
`;

type Audiobook = PhilosopherAudiobooksQuery['philosopherByUsername']['libriVoxBooks'][number];

const Audiobooks = () => {
    const { username } = useParams();
    const navigate = useNavigate();

    const { loading, error, data } = useQuery<PhilosopherAudiobooksQuery>(PHILOSOPHER_AUDIOBOOKS_QUERY, {
        variables: { name: username || '' }
    });

    const philosopher = data?.philosopherByUsername;

    const sections = useMemo(() => {
        if (!philosopher) return [];
        // Matches iOS AudiobooksViewController: group by Works / Collections / About,
        // sorted by year, with series parts listed in volume order inline.
        return buildBookShelfSections(philosopher.libriVoxBooks, philosopher.name, {
            groupingSeries: false,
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
                    title: `${philosopher.name}'s Audiobooks`,
                    url: window.location.href
                });
            } catch (err) {
                console.error('Share failed:', err);
            }
        }
    };

    // Transform audiobooks data for BooksCollection
    const bookCollectionData = philosopher.libriVoxBooks.map((book: Audiobook) => ({
        id: book.id,
        title: book.title,
        image: `https://philosophersapi.com/Images/LibriVox/${book.id}.jpg`
    }));

    return (
        <div style={{
            minHeight: '100vh',
            paddingBottom: 'calc(24px + var(--tab-bar-height))',
            backgroundColor: theme.bg,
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
                        {philosopher.libriVoxBooks.length === 1
                            ? '1 audiobook'
                            : `${philosopher.libriVoxBooks.length} audiobooks`}
                    </div>
                </div>
                <Spacer />
                <IconButton onClick={handleShare}>
                    <FontAwesomeIcon icon={faArrowUpFromBracket} size="lg" />
                </IconButton>
            </div>

            {/* Header */}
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
                    <BooksCollection books={bookCollectionData} />
                    <div>
                        <h2 style={{
                            fontSize: '20px',
                            fontWeight: 'bold',
                            color: theme.textStrong,
                            margin: 0,
                        }}>{philosopher.name}</h2>
                        <a
                            href="https://librivox.org"
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{
                                color: colors.blue,
                                fontSize: '14px',
                                textDecoration: 'none',
                            }}
                        >
                            LibriVox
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

            {/* Grouped Audiobooks List (Works, Collections, About <Philosopher>) */}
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
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                            {section.items.map((item) => {
                                if (item.type !== 'book') return null;
                                const book = item.book;
                                const yearLabel = formatPublicationYear(book.year);
                                const subtitle = [book.totalTime, yearLabel].filter(Boolean).join(' · ');

                                return (
                                    <NavLink
                                        key={book.id}
                                        to={`/profile/${philosopher.username}/audiobooks/${book.id}`}
                                        className="nav-link"
                                        style={{ padding: 0, borderRadius: '10px' }}
                                    >
                                        <div
                                            style={{
                                                display: 'flex',
                                                gap: '12px',
                                                padding: '8px',
                                                alignItems: 'center',
                                                borderRadius: '8px',
                                                textDecoration: 'none',
                                            }}
                                        >
                                            <div style={{
                                                width: '72px',
                                                height: '72px',
                                                flexShrink: 0,
                                                backgroundColor: theme.borderBar,
                                                borderRadius: '6px',
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                overflow: 'hidden',
                                                boxShadow: '0 2px 6px rgba(0, 0, 0, 0.08)',
                                            }}>
                                                <img
                                                    src={`https://philosophersapi.com/Images/LibriVox/${book.id}.jpg`}
                                                    alt={book.title}
                                                    style={{
                                                        width: '100%',
                                                        height: '100%',
                                                        objectFit: 'cover',
                                                    }}
                                                    onError={(e) => {
                                                        const target = e.target as HTMLImageElement;
                                                        target.style.display = 'none';
                                                        target.parentElement!.innerHTML = `<div style="color: ${colors.blue}"><font-awesome-icon icon="headphones" size="lg" /></div>`;
                                                    }}
                                                />
                                            </div>
                                            <div style={{ flex: 1, minWidth: 0 }}>
                                                <h3 style={{
                                                    fontSize: '16px',
                                                    fontWeight: 600,
                                                    color: theme.textPrimary,
                                                    textDecoration: 'none',
                                                    margin: 0,
                                                    lineHeight: 1.3,
                                                }}>{book.title}</h3>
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
                    </section>
                ))}
            </div>
        </div>
    );
};

export default Audiobooks;
