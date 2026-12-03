import React, { useMemo, useState } from 'react';
import { gql, useQuery } from '@apollo/client';
import { useParams, useNavigate } from 'react-router-dom';
import QuoteRow, { RandomQuote } from './QuoteRow';
import { QuoteQuery, QuoteQueryVariables } from './gql/graphql';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
    faArrowLeft,
    faArrowUpFromBracket,
    faLock,
    faPaperPlane,
    faPen,
    faTrash,
} from '@fortawesome/free-solid-svg-icons';
import IconButton from './IconButton';
import colors from './color';
import Spacer from './Spacer';
import LoadingBounce from './LoadingBounce';
import { useAccount } from './account/AccountContext';

const QUOTE_QUERY = gql`
  query Quote($idString: String!) {
    quote(idString: $idString) {
      id
      quote
      work
      year
      philosopher {
        id
        name
        username
        birthDate
        deathDate
        images {
          thumbnailIllustrations {
            thumbnailIll150x150
          }
        }
      }
      relatedQuotes {
        id
        quote
        work
        year
        philosopher {
          id
          name
          username
          birthDate
          deathDate
          images {
            thumbnailIllustrations {
              thumbnailIll150x150
            }
          }
        }
      }
    }
  }
`;

export interface QuoteWithDates {
    id: string;
    quote: string;
    work?: string | null;
    year?: string | null;
    philosopher: {
        id?: string | null;
        name: string;
        username: string;
        birthDate?: string | null;
        deathDate?: string | null;
        images?: {
            thumbnailIllustrations?: {
                thumbnailIll150x150: string;
            } | null;
        } | null;
    };
}

const getQuoteSortValue = (quote: QuoteWithDates): number => {
    // If year is available, convert it to number (removing "BC" or "AD")
    if (quote.year) {
        const yearNum = parseInt(quote.year.replace(/[^-\d]/g, ''));
        return yearNum || Infinity;
    }

    // If philosopher's death date is available
    if (quote.philosopher.deathDate) {
        const deathYear = parseInt(quote.philosopher.deathDate.replace(/[^-\d]/g, ''));
        return deathYear || Infinity;
    }

    // If philosopher's birth date is available
    if (quote.philosopher.birthDate) {
        const birthYear = parseInt(quote.philosopher.birthDate.replace(/[^-\d]/g, ''));
        return birthYear || Infinity;
    }

    // If no dates are available, return -Infinity to sort to the beginning
    return -Infinity;
};

const Quote: React.FC = () => {
    const { quoteId } = useParams<{ quoteId: string }>();
    const { loading, error, data } = useQuery<QuoteQuery, QuoteQueryVariables>(
        QUOTE_QUERY,
        { variables: { idString: quoteId ?? '' } }
    );
    const navigate = useNavigate();
    const {
        session,
        activeReplies,
        addQuoteReply,
        updateQuoteReply,
        deleteQuoteReply,
    } = useAccount();

    const [replyInput, setReplyInput] = useState('');
    const [editingId, setEditingId] = useState<string | null>(null);
    const [editDraft, setEditDraft] = useState('');

    const myRepliesForQuote = useMemo(
        () =>
            activeReplies
                .filter((r) => r.quoteId === quoteId)
                .sort((a, b) => a.createdAt - b.createdAt),
        [activeReplies, quoteId]
    );

    const handleBack = () => {
        navigate(-1);
    };

    const handleShare = async () => {
        if (navigator.share && data?.quote) {
            try {
                await navigator.share({
                    title: `${data.quote.philosopher.name} quote`,
                    text: `"${data.quote.quote}" — ${data.quote.philosopher.name}`,
                    url: window.location.href,
                });
            } catch {
                // Ignore cancelled share
            }
        }
    };

    const handleSubmitReply = (e: React.FormEvent) => {
        e.preventDefault();
        if (!replyInput.trim() || !data?.quote || !quoteId) return;
        addQuoteReply({
            quoteId,
            quoteText: data.quote.quote,
            philosopherName: data.quote.philosopher.name,
            philosopherUsername: data.quote.philosopher.username,
            body: replyInput,
        });
        setReplyInput('');
    };

    if (error) return null;
    if (!data?.quote) return loading ? <LoadingBounce /> : null;

    // Combine main quote and related quotes into one array for sorting
    const allQuotes = [data.quote, ...data.quote.relatedQuotes ?? []]
        .filter(Boolean)
        .sort((a, b) => getQuoteSortValue(a as QuoteWithDates) - getQuoteSortValue(b as QuoteWithDates));

    return (
        <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', backgroundColor: colors.white }}>
            {/* Navigation Bar */}
            <div style={{
                position: 'sticky',
                top: 0,
                backgroundColor: `${colors.white}aa`,
                backdropFilter: 'blur(20px)',
                WebkitBackdropFilter: 'blur(20px)',
                zIndex: 10,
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
                    fontWeight: 700,
                    fontSize: '1.4em',
                    color: colors.black,
                }}>
                    {loading ? 'Loading...' : 'Quote Thread'}
                </div>
                <Spacer />
                <IconButton onClick={handleShare} accessibilityLabel='Share'>
                    <FontAwesomeIcon icon={faArrowUpFromBracket} size="lg" />
                </IconButton>
            </div>
            {loading && <LoadingBounce />}
            <div style={{
                flex: 1,
                width: '100%',
                maxWidth: '600px',
                margin: '0 auto',
                padding: '20px 20px 110px 20px',
                boxSizing: 'border-box',
            }}>
                {allQuotes.map((quote, index) => (
                    <React.Fragment key={quote.id}>
                        <QuoteRow
                            quote={quote as RandomQuote}
                            key={quote.id}
                            showLeadingMargin={quote.id !== quoteId}
                            showConnector={quote.id !== quoteId && index !== allQuotes.length - 1}
                        />
                    </React.Fragment>
                ))}

                {/* Private User Replies (matching iOS PhilosopherQuoteDetailViewController) */}
                {myRepliesForQuote.length > 0 && (
                    <div style={{ marginTop: '18px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                        <div
                            style={{
                                fontSize: '12px',
                                fontWeight: 700,
                                letterSpacing: '0.04em',
                                textTransform: 'uppercase',
                                color: '#6b7280',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '6px',
                            }}
                        >
                            <FontAwesomeIcon icon={faLock} size="xs" />
                            <span>Your Private Replies</span>
                        </div>
                        {myRepliesForQuote.map((reply) => {
                            const isEditing = editingId === reply.id;
                            return (
                                <div
                                    key={reply.id}
                                    style={{
                                        backgroundColor: '#FFFFFF',
                                        border: '1px solid rgba(90, 106, 128, 0.16)',
                                        borderLeft: `3px solid ${colors.darkBlue}`,
                                        borderRadius: '10px',
                                        padding: '12px 14px',
                                    }}
                                >
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                                        <span style={{ fontSize: '13px', fontWeight: 700, color: colors.black }}>
                                            {session?.user.displayName ?? 'You'}
                                        </span>
                                        <span style={{ fontSize: '11.5px', color: '#6b7280' }}>
                                            {new Date(reply.createdAt).toLocaleDateString()}
                                        </span>
                                    </div>
                                    {isEditing ? (
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                            <textarea
                                                value={editDraft}
                                                onChange={(e) => setEditDraft(e.target.value)}
                                                rows={3}
                                                style={{
                                                    width: '100%',
                                                    boxSizing: 'border-box',
                                                    padding: '8px',
                                                    borderRadius: '8px',
                                                    border: '1px solid rgba(90, 106, 128, 0.3)',
                                                    fontFamily: 'inherit',
                                                    fontSize: '14px',
                                                }}
                                            />
                                            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                                                <button
                                                    type="button"
                                                    onClick={() => setEditingId(null)}
                                                    style={{ border: 'none', background: 'transparent', color: '#6b7280', fontSize: '12.5px', cursor: 'pointer' }}
                                                >
                                                    Cancel
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        if (editDraft.trim()) updateQuoteReply(reply.id, editDraft);
                                                        setEditingId(null);
                                                    }}
                                                    style={{
                                                        border: 'none',
                                                        backgroundColor: colors.darkBlue,
                                                        color: '#FFFFFF',
                                                        borderRadius: '8px',
                                                        padding: '5px 12px',
                                                        fontSize: '12.5px',
                                                        fontWeight: 600,
                                                        cursor: 'pointer',
                                                    }}
                                                >
                                                    Save
                                                </button>
                                            </div>
                                        </div>
                                    ) : (
                                        <>
                                            <p style={{ margin: 0, fontSize: '14.5px', color: '#111827', lineHeight: 1.5, whiteSpace: 'pre-wrap' }}>
                                                {reply.body}
                                            </p>
                                            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '8px' }}>
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setEditingId(reply.id);
                                                        setEditDraft(reply.body);
                                                    }}
                                                    style={{ border: 'none', background: 'transparent', color: '#6b7280', fontSize: '12px', cursor: 'pointer' }}
                                                >
                                                    <FontAwesomeIcon icon={faPen} /> Edit
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => deleteQuoteReply(reply.id)}
                                                    style={{ border: 'none', background: 'transparent', color: '#DC2626', fontSize: '12px', cursor: 'pointer' }}
                                                >
                                                    <FontAwesomeIcon icon={faTrash} /> Delete
                                                </button>
                                            </div>
                                        </>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>

            {/* Sticky Private Reply Composer (matches iOS CommentEntryView) */}
            <form
                onSubmit={handleSubmitReply}
                style={{
                    position: 'sticky',
                    bottom: 0,
                    backgroundColor: `${colors.white}ee`,
                    backdropFilter: 'blur(16px)',
                    WebkitBackdropFilter: 'blur(16px)',
                    borderTop: `2px solid ${colors.tan}`,
                    padding: '10px 16px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    zIndex: 20,
                }}
            >
                <input
                    type="text"
                    value={replyInput}
                    onChange={(e) => setReplyInput(e.target.value)}
                    placeholder={`Write a private reply to ${data.quote.philosopher.name}…`}
                    style={{
                        flex: 1,
                        padding: '10px 14px',
                        borderRadius: '20px',
                        border: '1px solid rgba(90, 106, 128, 0.24)',
                        backgroundColor: '#FFFFFF',
                        fontSize: '14px',
                        outline: 'none',
                    }}
                />
                <button
                    type="submit"
                    disabled={!replyInput.trim()}
                    aria-label="Save private reply"
                    style={{
                        width: '38px',
                        height: '38px',
                        borderRadius: '50%',
                        border: 'none',
                        backgroundColor: colors.darkBlue,
                        color: '#FFFFFF',
                        cursor: replyInput.trim() ? 'pointer' : 'not-allowed',
                        opacity: replyInput.trim() ? 1 : 0.4,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                    }}
                >
                    <FontAwesomeIcon icon={faPaperPlane} size="sm" />
                </button>
            </form>
        </div>
    );
};

export default Quote;