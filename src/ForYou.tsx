import React, { useState, useEffect, useCallback, useRef } from 'react';
import { gql, useQuery } from '@apollo/client';
import { useLocation, useNavigate } from 'react-router-dom';
import { GetQuotesQuery } from './gql/graphql';
import QuoteRow from './QuoteRow';
import PostInput from './PostInput';
import { v4 as uuidv4 } from 'uuid';
import { User } from './User';
import Divider from './Divider';
import LoadingBounce from './LoadingBounce';
import OwlImage from './OwlImage';
import theme from './theme';
import colors from './color';
import { useAccount } from './account/AccountContext';

const API_BASE = 'https://philosophersapi.com';

const GET_QUOTES = gql`
  query GetQuotes {
    randomQuotes(count: 15) {
      id
      quote
      work
      year
      citation
      gutenbergBookID
      bookPassage
      philosopher {
        id
        name
        username
        images {
          thumbnailIllustrations {
            thumbnailIll150x150
          }
        }
      }
    }
  }
`;

type RandomQuote = GetQuotesQuery['randomQuotes'][number];

interface SemanticQuoteApiItem {
  id?: string | null;
  quote: string;
  work?: string | null;
  year?: string | null;
  score?: number;
  matchType?: string;
  philosopher: {
    id?: string | null;
    name: string;
    username: string;
    images: {
      thumbnailIllustrations: {
        thumbnailIll150x150: string;
      };
    };
  };
}

interface UserPostThread {
  id: string;
  text: string;
  authorName: string;
  authorUsername: string;
  year: string;
  loading: boolean;
  error: string | null;
  replies: RandomQuote[];
}

const ForYou: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { session } = useAccount();
  const accountUser = session?.user ?? null;
  const [quotes, setQuotes] = useState<GetQuotesQuery['randomQuotes']>([]);
  const [threads, setThreads] = useState<UserPostThread[]>([]);
  const consumedComposeRef = useRef<string | null>(null);

  const handlePost = useCallback(
    (text: string) => {
      const trimmed = text.trim();
      if (!trimmed) return;

      const currentYear = `${new Date().getFullYear()} AD`;
      const authorName = accountUser?.displayName || User.current?.name || 'You';
      const fallbackHandle = accountUser?.displayName
        ? accountUser.displayName.toLowerCase().replace(/[^a-z0-9]+/g, '') || 'you'
        : 'you';
      const rawHandle = User.current?.username || fallbackHandle;
      const authorUsername = rawHandle.startsWith('@') ? rawHandle : `@${rawHandle}`;
      const threadId = uuidv4();

      const newThread: UserPostThread = {
        id: threadId,
        text: trimmed,
        authorName,
        authorUsername,
        year: currentYear,
        loading: true,
        error: null,
        replies: [],
      };
      setThreads((prev) => [newThread, ...prev]);

      const url = `${API_BASE}/api/quotes/semantic?q=${encodeURIComponent(trimmed)}&limit=4`;
      fetch(url)
        .then(async (res) => {
          if (!res.ok) {
            throw new Error(`HTTP ${res.status}`);
          }
          return (await res.json()) as SemanticQuoteApiItem[];
        })
        .then((items) => {
          const replies: RandomQuote[] = items.map((item) => ({
            __typename: 'PhilosopherQuoteResponse' as const,
            id: item.id ?? uuidv4(),
            quote: item.quote,
            work: item.work ?? null,
            year: item.year ?? null,
            philosopher: {
              __typename: 'PhilosopherResponse' as const,
              id: item.philosopher.id ?? null,
              name: item.philosopher.name,
              username: item.philosopher.username,
              images: {
                __typename: 'PhilosopherImages' as const,
                thumbnailIllustrations: {
                  __typename: 'SmallIllustrationImages' as const,
                  thumbnailIll150x150:
                    item.philosopher.images?.thumbnailIllustrations?.thumbnailIll150x150 ?? '',
                },
              },
            },
          }));
          setThreads((prev) =>
            prev.map((t) =>
              t.id === threadId ? { ...t, loading: false, replies, error: null } : t
            )
          );
        })
        .catch(() => {
          setThreads((prev) =>
            prev.map((t) =>
              t.id === threadId
                ? {
                    ...t,
                    loading: false,
                    error: 'Could not find philosopher replies right now.',
                  }
                : t
            )
          );
        });
    },
    [accountUser]
  );

  // Support posting from the sidebar /compose/post modal
  useEffect(() => {
    const state = location.state as { composePostText?: string; composeNonce?: string } | null;
    const text = state?.composePostText?.trim();
    const key = state?.composeNonce || text || null;
    if (text && key && consumedComposeRef.current !== key) {
      consumedComposeRef.current = key;
      handlePost(text);
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [location.state, location.pathname, handlePost, navigate]);

  const { loading, error, fetchMore } = useQuery<GetQuotesQuery>(GET_QUOTES, {
    onCompleted: (data) => {
      setQuotes(data.randomQuotes);
    },
  });

  // Load more as the end of the feed comes near. The app's own container scrolls, not the window, so scrolls are
  // caught on their way down to whatever holds the feed.
  const feed = useRef<HTMLDivElement>(null);
  const fetchingMore = useRef(false);
  useEffect(() => {
    const handleScroll = (event: Event) => {
      const scroller = event.target;
      if (loading || fetchingMore.current || !(scroller instanceof HTMLElement) || !scroller.contains(feed.current)) return;
      if (scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight > 800) return;
      fetchingMore.current = true;
      fetchMore({
        updateQuery: (prevResult, { fetchMoreResult }) => {
          if (!fetchMoreResult) return prevResult;
          const newQuotes = fetchMoreResult.randomQuotes.filter(
            (newQuote) => !prevResult.randomQuotes.some((prevQuote) => prevQuote.id === newQuote.id)
          );
          setQuotes([...prevResult.randomQuotes, ...newQuotes]);
          return {
            randomQuotes: [...prevResult.randomQuotes, ...newQuotes],
          };
        },
      })
        .catch(() => {}) // The next scroll tries again.
        .finally(() => { fetchingMore.current = false; });
    };
    window.addEventListener('scroll', handleScroll, true);
    return () => window.removeEventListener('scroll', handleScroll, true);
  }, [fetchMore, loading]);

  if (error) return <p>Error: {error.message}</p>;

  return (
    <div
      ref={feed}
      style={{
        padding: '20px 20px calc(20px + var(--tab-bar-height))',
      }}
    >
      <PostInput onPost={handlePost} />
      <Divider />
      {threads.map((thread) => (
        <div
          key={thread.id}
          style={{
            margin: '0 auto 8px auto',
            maxWidth: '500px',
          }}
        >
          {/* User's posted thought */}
          <div style={{ padding: '16px 10px 10px 10px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
              <OwlImage width="42px" height="42px" />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 700, fontSize: '1em', color: theme.textStrong }}>
                  {thread.authorName}
                </div>
                <div style={{ fontSize: '0.85em', color: theme.textMuted }}>
                  {thread.authorUsername} · {thread.year}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setThreads((prev) => prev.filter((t) => t.id !== thread.id))}
                aria-label="Dismiss post"
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: theme.textMuted,
                  fontSize: '0.82em',
                  cursor: 'pointer',
                  padding: '4px 8px',
                }}
              >
                Dismiss
              </button>
            </div>
            <div
              style={{
                fontSize: '1.1em',
                lineHeight: 1.5,
                color: theme.textStrong,
                paddingLeft: '52px',
                whiteSpace: 'pre-wrap',
              }}
            >
              {thread.text}
            </div>
          </div>

          {/* Semantically matched philosopher replies */}
          <div
            style={{
              marginLeft: '24px',
              paddingLeft: '16px',
              borderLeft: `2px solid ${colors.blue}66`,
              marginBottom: '12px',
            }}
          >
            <div
              style={{
                fontSize: '0.8em',
                fontWeight: 600,
                color: theme.accentStrong,
                letterSpacing: '0.02em',
                marginBottom: '4px',
                paddingLeft: '8px',
              }}
            >
              {thread.loading
                ? 'Philosophers weighing in…'
                : thread.replies.length > 0
                ? 'Philosophers weighing in'
                : thread.error ?? 'No matching quotes found'}
            </div>
            {thread.loading && (
              <div style={{ padding: '8px 0' }}>
                <LoadingBounce />
              </div>
            )}
            {thread.replies.map((reply) => (
              <QuoteRow key={`${thread.id}-${reply.id}`} quote={reply} />
            ))}
          </div>
          <Divider />
        </div>
      ))}
      {quotes.map((quote) => (
        <div key={quote.id} style={{ margin: 'auto', maxWidth: '500px' }}>
          <QuoteRow quote={quote} />
        </div>
      ))}
      {loading && <LoadingBounce />}
    </div>
  );
};

export default ForYou;
