import React from 'react';
import { gql, useLazyQuery } from '@apollo/client';
import { NavLink } from 'react-router-dom';
import { SearchKeyIdeasQuery, SearchKeyIdeasQueryVariables } from './gql/graphql';
import QuoteImage from './QuoteImage';
import theme from './theme';
import LoadingBounce from './LoadingBounce';
import Divider from './Divider';
import KeyIdeaRow, {
    KEY_IDEA_TEXT_INSET,
    comparePhilosophersChronologically,
} from './KeyIdeaRow';

export const SEARCH_KEY_IDEAS = gql`
  query SearchKeyIdeas($search: String!) {
    searchKeyIdeas(search: $search) {
      text
      id
      agreeingKeyIdeas {
        id
      }
      disagreeingKeyIdeas {
        id
      }
      philosopher {
        id
        name
        username
        life
        birthYear
        deathYear
        images {
          thumbnailIllustrations {
            thumbnailIll150x150
          }
        }
      }
    }
  }
`;

interface KeyIdeaListProps {
    searchTerm?: string;
}

const KeyIdeaList: React.FC<KeyIdeaListProps> = ({ searchTerm }) => {
    const [searchKeyIdeas, { loading, error, data }] = useLazyQuery<
        SearchKeyIdeasQuery,
        SearchKeyIdeasQueryVariables
    >(SEARCH_KEY_IDEAS);

    React.useEffect(() => {
        if (searchTerm) {
            const trimmedTerm = searchTerm.trim();
            if (trimmedTerm) {
                searchKeyIdeas({
                    variables: { search: trimmedTerm }
                }).catch(err => {
                    console.error('Error searching key ideas:', err);
                });
            }
        }
    }, [searchTerm, searchKeyIdeas]);

    if (loading) return <LoadingBounce />;
    if (error) return (
        <div style={{
            padding: '20px',
            textAlign: 'center',
            color: 'red'
        }}>
            Error: {error.message}
        </div>
    );

    if (!data?.searchKeyIdeas || data.searchKeyIdeas.length === 0) {
        return (
            <div style={{
                padding: '20px',
                textAlign: 'center',
                color: '#666'
            }}>
                No key ideas found matching "{searchTerm}"
            </div>
        );
    }

    // Group key ideas by philosopher and sort chronologically (matching iOS)
    const keyIdeasByPhilosopher = data.searchKeyIdeas.reduce((acc, keyIdea) => {
        const philosopherId = keyIdea.philosopher.id;
        if (!acc[philosopherId ?? '']) {
            acc[philosopherId ?? ''] = {
                philosopher: keyIdea.philosopher,
                keyIdeas: []
            };
        }
        acc[philosopherId ?? ''].keyIdeas.push(keyIdea);
        return acc;
    }, {} as Record<string, { philosopher: typeof data.searchKeyIdeas[0]['philosopher'], keyIdeas: typeof data.searchKeyIdeas }>);

    const chronologicalSections = Object.values(keyIdeasByPhilosopher).sort((a, b) =>
        comparePhilosophersChronologically(a.philosopher, b.philosopher)
    );

    return (
        <div style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '24px',
            padding: '20px 12px'
        }}>
            {chronologicalSections.map(({ philosopher, keyIdeas }) => (
                <div key={philosopher.id} style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '12px'
                }}>
                    <NavLink
                        to={`/profile/${philosopher.username}`}
                        style={{
                            textDecoration: 'none',
                            color: theme.textPrimary,
                            padding: `0 ${KEY_IDEA_TEXT_INSET}px`
                        }}
                    >
                        <div style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px',
                        }}>
                            <QuoteImage
                                philosopher={philosopher}
                                width="48px"
                                height="48px"
                            />
                            <div style={{
                                display: 'flex',
                                flexDirection: 'column',
                                gap: '4px'
                            }}>
                                <div style={{
                                    fontSize: '1.2em',
                                    fontWeight: 800
                                }}>
                                    {philosopher.name}
                                </div>
                                <div style={{
                                    fontSize: '0.8em',
                                    fontWeight: 700,
                                    opacity: 0.9,
                                }}>
                                    {philosopher.life}
                                </div>
                            </div>
                        </div>
                    </NavLink>

                    <div style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '4px',
                    }}>
                        {keyIdeas.map(keyIdea => (
                            <KeyIdeaRow
                                key={keyIdea.id ?? keyIdea.text}
                                id={keyIdea.id ?? ''}
                                text={keyIdea.text}
                                highlight={searchTerm}
                                hasPositive={(keyIdea.agreeingKeyIdeas?.length ?? 0) > 0}
                                hasNegative={(keyIdea.disagreeingKeyIdeas?.length ?? 0) > 0}
                            />
                        ))}
                    </div>

                    <div style={{ padding: `0 ${KEY_IDEA_TEXT_INSET}px` }}>
                        <Divider />
                    </div>
                </div>
            ))}
        </div>
    );
};

export default KeyIdeaList;