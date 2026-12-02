import React from 'react';
import { useQuery } from '@apollo/client';
import { gql } from '@apollo/client';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faArrowLeft, faArrowUpFromBracket, faBook, faBookOpen, faChevronRight } from '@fortawesome/free-solid-svg-icons';
import { useParams, useNavigate } from 'react-router-dom';
import colors from './color';
import IconButton from './IconButton';
import { PhilosopherEBooksQuery } from './gql/graphql';
import Spacer from './Spacer';
import BooksCollection from './BooksCollection';
import { Book } from './BooksCollection';
import QuoteImage from './QuoteImage';
import LoadingBounce from './LoadingBounce';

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

    const { loading, error, data } = useQuery(PHILOSOPHER_EBOOKS_QUERY, {
        variables: { username }
    });

    if (loading) return (
        <LoadingBounce />
    );

    if (error) return null;

    const philosopher = data?.philosopherByUsername;
    if (!philosopher) return null;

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

    return (
        <div style={{
            minHeight: '100vh',
            backgroundColor: colors.white
        }}>
            {/* Navigation Bar */}
            <div style={{
                position: 'sticky',
                top: 0,
                backgroundColor: `${colors.white}aa`,
                backdropFilter: 'blur(20px)',
                WebkitBackdropFilter: 'blur(20px)',
                zIndex: 200,
                height: '62px',
                width: '100%',
                borderBottomColor: colors.tan,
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
                        color: colors.black,
                    }}>
                        {data?.philosopherByUsername.name ?? ''}
                    </div>
                    {data && <div style={{
                        fontWeight: 500,
                        fontSize: '0.8em',
                        color: colors.black,
                        opacity: 0.9,
                    }}>
                        {philosopher.ebooks.length === 1 ? `${philosopher.ebooks.length ?? 0} ebook` : `${philosopher.ebooks.length ?? 0} ebooks`}
                    </div>}
                </div>
                <Spacer />
                <IconButton onClick={handleShare}>
                    <FontAwesomeIcon icon={faArrowUpFromBracket} size="lg" />
                </IconButton>
            </div>

            {/* Header Section */}
            <div style={{
                padding: '16px',
                backgroundColor: `${colors.black}10`,
                borderBottomColor: colors.tan,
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
                            image: book.formats.image  // Note: it's formats not format
                        }))}
                    />
                    <div>
                        <h2 style={{
                            fontSize: '20px',
                            fontWeight: 'bold',
                            color: '#111827',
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

            {/* Books List */}
            <div style={{ padding: '16px' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {philosopher.ebooks.map((book: PhilosopherEBook) => (
                        <button
                            key={book.id}
                            type="button"
                            className="ebook-row"
                            onClick={() =>
                                navigate(`/profile/${username}/ebooks/${book.id}`, {
                                    state: {
                                        book: {
                                            id: book.id,
                                            title: book.title,
                                            authors: book.authors,
                                        },
                                        philosopherName: philosopher.name,
                                    },
                                })
                            }
                            style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '12px',
                                padding: '10px',
                                borderRadius: '10px',
                                border: 'none',
                                backgroundColor: 'transparent',
                                textAlign: 'left',
                                width: '100%',
                                cursor: 'pointer',
                                transition: 'background-color 0.15s ease',
                            }}
                        >
                            <div style={{
                                width: '64px',
                                height: '84px',
                                flexShrink: 0,
                                backgroundColor: colors.tan,
                                borderRadius: '6px',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                color: colors.blue,
                                overflow: 'hidden',
                                boxShadow: '0 2px 6px rgba(0, 0, 0, 0.08)',
                            }}>
                                {book.formats.image ? (
                                    <img
                                        src={book.formats.image}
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
                                    fontSize: '16px',
                                    fontWeight: 600,
                                    color: '#111827',
                                    margin: 0,
                                    lineHeight: 1.3,
                                }}>{book.title}</h3>
                                <p style={{
                                    fontSize: '14px',
                                    color: '#6b7280',
                                    margin: '4px 0 0 0',
                                }}>{book.authors.map(author => author.name).join(', ')}</p>
                                <div style={{
                                    marginTop: '8px',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '6px',
                                    fontSize: '12.5px',
                                    fontWeight: 600,
                                    color: colors.blue,
                                }}>
                                    <FontAwesomeIcon icon={faBookOpen} size="sm" />
                                    <span>Read</span>
                                </div>
                            </div>
                            <FontAwesomeIcon
                                icon={faChevronRight}
                                style={{
                                    color: '#9ca3af',
                                    fontSize: '13px',
                                    flexShrink: 0,
                                    paddingRight: '4px',
                                }}
                            />
                        </button>
                    ))}
                </div>
            </div>

            <style>
                {`
          @keyframes spin {
            from { transform: rotate(0deg); }
            to { transform: rotate(360deg); }
          }
          .ebook-row:hover {
            background-color: rgba(35, 87, 137, 0.06) !important;
          }
          .ebook-row:focus-visible {
            outline: 2px solid ${colors.blue};
            outline-offset: 2px;
          }
        `}
            </style>
        </div >
    );
};

export default EBooks;