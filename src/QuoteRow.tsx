import React from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCommentDots, faHeart as faHeartSolid } from '@fortawesome/free-solid-svg-icons';
import { faHeart as faHeartRegular } from '@fortawesome/free-regular-svg-icons';
import { GetQuotesQuery } from './gql/graphql';
import QuoteHeader from './QuoteHeader';
import Divider from './Divider';
import QuoteFooter from './QuoteFooter';
import colors from './color';
import { NavLink } from 'react-router-dom';
import Spacer from './Spacer';
import { useAccount } from './account/AccountContext';

export type RandomQuote = GetQuotesQuery['randomQuotes'][number];

interface QuoteRowProps {
  quote: RandomQuote;
  searchTerm?: string;
  showLeadingMargin?: boolean;
  showConnector?: boolean;
}

const QuoteRow: React.FC<QuoteRowProps> = React.memo(({ quote, searchTerm, showLeadingMargin = false, showConnector = false }) => {
  const { isFavoriteQuote, toggleFavoriteQuote, activeReplies } = useAccount();
  const quoteId = quote.id ?? '';
  const favorited = quoteId ? isFavoriteQuote(quoteId) : false;
  const replyCount = quoteId ? activeReplies.filter((r) => r.quoteId === quoteId).length : 0;

  const handleToggleFavorite = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!quoteId) return;
    toggleFavoriteQuote({
      id: quoteId,
      quote: quote.quote,
      work: quote.work ?? null,
      year: quote.year ?? null,
      philosopherId: quote.philosopher.id ?? null,
      philosopherName: quote.philosopher.name,
      philosopherUsername: quote.philosopher.username,
      philosopherThumbnail: quote.philosopher.images?.thumbnailIllustrations?.thumbnailIll150x150 ?? '',
    });
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(quote.quote)
    } catch (err) {
      console.error('Failed to copy text:', err);
    }
  }
  // Function to highlight matched text
  const highlightText = (text: string, highlight?: string) => {
    if (!highlight || highlight.trim() === '') {
      return <span>{text}</span>;
    }

    // Escape special characters in the search term
    const escapedHighlight = highlight.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

    // Create regex with case-insensitive flag
    const regex = new RegExp(`(${escapedHighlight})`, 'gi');

    // Split text into parts
    const parts = text.split(regex);

    return (
      <span>
        {parts.map((part, i) => (
          regex.test(part) ? (
            <span key={i} style={{
              fontWeight: 'bold',
              color: `${colors.black}`
            }}>
              {part}
            </span>
          ) : (
            <span key={i}>{part}</span>
          )
        ))}
      </span>
    );
  };

  return (
    <div>
      <div style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'stretch',
        gap: '8px',
        margin: '10px',
      }}>
        <QuoteHeader philosopher={quote.philosopher} onCopy={handleCopy} />
        <div style={{
          display: 'flex',
          flexDirection: 'row'
        }}>
          {showLeadingMargin &&
        <div style={{
          display: 'flex',
          flexDirection: 'row',
          gap: '4px',
        }}>
          <div style={{width: '24px'}} />
          <div style={{
            height: '100%',
            width: '4px',
            borderRadius: '2px',
            backgroundColor: colors.black,
            zIndex: -1,
            opacity: showConnector ? 1.0 : 0.0,
          }} />
          <div style={{width: '30px'}} />
        </div>}
          <div style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'stretch',
            gap: '8px',
            width: '100%',
          }}>
            <NavLink to={`/quote/${quote.id ?? ""}`} style={{
              textDecoration: 'none',
              color: 'black',
            }}>
              <div style={{
                opacity: '0.8',
                marginBottom: '8px',
                lineHeight: '1.2', // Added for better readability
              }}>
                {highlightText(quote.quote, searchTerm)}
              </div>
              <Spacer />
            </NavLink>
            <QuoteFooter quote={quote} />
            {quoteId && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '14px',
                  marginTop: '2px',
                }}
              >
                <button
                  type="button"
                  onClick={handleToggleFavorite}
                  aria-label={favorited ? 'Remove quote from favorites' : 'Save quote to favorites'}
                  style={{
                    border: 'none',
                    background: 'transparent',
                    padding: '2px 4px',
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '5px',
                    fontSize: '12.5px',
                    color: favorited ? colors.darkRed : '#6b7280',
                  }}
                >
                  <FontAwesomeIcon icon={favorited ? faHeartSolid : faHeartRegular} />
                  {favorited && <span>Saved</span>}
                </button>
                <NavLink
                  to={`/quote/${quoteId}`}
                  style={{
                    textDecoration: 'none',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '5px',
                    fontSize: '12.5px',
                    color: replyCount > 0 ? colors.darkBlue : '#6b7280',
                    padding: '2px 4px',
                  }}
                >
                  <FontAwesomeIcon icon={faCommentDots} />
                  {replyCount > 0 && <span>{replyCount}</span>}
                </NavLink>
              </div>
            )}
            <Divider />
          </div>
        </div>
      </div>
    </div>
  );
});

export default QuoteRow;