import React from 'react';
import { NavLink } from 'react-router-dom';
import { GetQuotesQuery } from './gql/graphql'; // Import the generated type
import Spacer from './Spacer';

// Define the type for a single RandomQuote using the generated type
type RandomQuote = GetQuotesQuery['randomQuotes'][number];

// Create a new component to display a RandomQuote
interface QuoteFooterProps {
    quote: RandomQuote;
}

type QuoteSource = {
    quote: string;
    citation?: string | null;
    gutenbergBookID?: number | null;
    bookPassage?: string | null;
};

/** The reader link for a quote found in one of the ebooks: the book, opened at the passage. */
export const readInContextPath = (quote: QuoteSource): string | null => {
    if (!quote.gutenbergBookID) return null;
    const passage = (quote.bookPassage || quote.quote).slice(0, 400);
    return `/read/${quote.gutenbergBookID}?find=${encodeURIComponent(passage)}`;
};

const QuoteFooter: React.FC<QuoteFooterProps> = ({ quote }) => {
    const source = quote as RandomQuote & QuoteSource;
    const readPath = readInContextPath(source);
    return (
        <div style={{
            display: 'flex',
            flexDirection: 'row',
            justifyContent: 'space-between',
            // Both sides share a font and line height, so bottom alignment puts the year on the baseline
            // of the last line when the work wraps.
            alignItems: 'flex-end',
            gap: '8px',
            fontSize: '0.7em',
            fontWeight: 300,
            opacity: '0.6',
        }}>
            <div style={{ whiteSpace: 'nowrap' }}>
                {quote.year || "A long time ago"}
            </div>
            <Spacer />
            <div style={{
                textAlign: 'end',
            }}>
                {source.citation || quote.work || ""}
                {readPath && (
                    <>
                        {' · '}
                        <NavLink
                            to={readPath}
                            onClick={(event) => event.stopPropagation()}
                            style={{ color: 'inherit', fontWeight: 500, whiteSpace: 'nowrap' }}
                        >
                            Read in context
                        </NavLink>
                    </>
                )}
            </div>
        </div>
    );
};

export default QuoteFooter;
