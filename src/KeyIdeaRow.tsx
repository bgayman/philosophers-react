import React from 'react';
import { gql, useQuery } from '@apollo/client';
import { NavLink } from 'react-router-dom';
import colors from './color';
import theme from './theme';
import FormattedText from './FormattedText';

export const KEY_IDEAS_CONNECTIONS_QUERY = gql`
  query KeyIdeasConnections($ids: [String!]!) {
    keyIdeas(ids: $ids) {
      id
      agreeingKeyIdeas {
        id
      }
      disagreeingKeyIdeas {
        id
      }
    }
  }
`;

export interface KeyIdeaConnectionFlags {
  hasPositive: boolean;
  hasNegative: boolean;
}

interface KeyIdeasConnectionsData {
  keyIdeas: Array<{
    id?: string | null;
    agreeingKeyIdeas?: Array<{ id?: string | null } | null> | null;
    disagreeingKeyIdeas?: Array<{ id?: string | null } | null> | null;
  }>;
}

interface KeyIdeasConnectionsVars {
  ids: string[];
}

export function useKeyIdeaConnections(
  ids: Array<string | null | undefined>
): Map<string, KeyIdeaConnectionFlags> {
  const normalizedIds = React.useMemo(() => {
    const unique = new Set<string>();
    for (const id of ids) {
      if (id) unique.add(id);
    }
    return Array.from(unique).sort();
  }, [ids]);

  const { data } = useQuery<KeyIdeasConnectionsData, KeyIdeasConnectionsVars>(
    KEY_IDEAS_CONNECTIONS_QUERY,
    {
      variables: { ids: normalizedIds },
      skip: normalizedIds.length === 0,
    }
  );

  return React.useMemo(() => {
    const map = new Map<string, KeyIdeaConnectionFlags>();
    for (const idea of data?.keyIdeas ?? []) {
      if (!idea?.id) continue;
      map.set(idea.id, {
        hasPositive: (idea.agreeingKeyIdeas?.length ?? 0) > 0,
        hasNegative: (idea.disagreeingKeyIdeas?.length ?? 0) > 0,
      });
    }
    return map;
  }, [data]);
}

export const KEY_IDEA_DOT_SIZE = 10;
export const KEY_IDEA_TEXT_INSET = 30; // 8px horizontal padding + 10px dot + 12px gap

export function parseHistoricalYear(yearStr: string | null | undefined): number | null {
  if (!yearStr) return null;
  const match = yearStr.match(/-?\d+/);
  if (!match) return null;
  const num = parseInt(match[0], 10);
  if (Number.isNaN(num)) return null;
  const upper = yearStr.toUpperCase();
  if (upper.includes('BC') || upper.includes('BCE')) {
    return -Math.abs(num);
  }
  return num;
}

export function comparePhilosophersChronologically(
  a: { birthYear?: string | null; deathYear?: string | null; name: string },
  b: { birthYear?: string | null; deathYear?: string | null; name: string }
): number {
  const yearA = parseHistoricalYear(a.birthYear) ?? parseHistoricalYear(a.deathYear);
  const yearB = parseHistoricalYear(b.birthYear) ?? parseHistoricalYear(b.deathYear);
  if (yearA !== null && yearB !== null && yearA !== yearB) {
    return yearA - yearB;
  }
  if (yearA !== null && yearB === null) return -1;
  if (yearA === null && yearB !== null) return 1;
  return a.name.localeCompare(b.name);
}

interface KeyIdeaRowProps {
  id: string;
  text: string;
  hasPositive: boolean;
  hasNegative: boolean;
  highlight?: string;
  isCurrent?: boolean;
  rowId?: string;
  positiveDotId?: string;
  negativeDotId?: string;
}

const KeyIdeaRow: React.FC<KeyIdeaRowProps> = ({
  id,
  text,
  hasPositive,
  hasNegative,
  highlight,
  isCurrent = false,
  rowId,
  positiveDotId,
  negativeDotId,
}) => {
  return (
    <NavLink
      to={`/keyIdea/${id}`}
      id={rowId}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: '12px',
        textDecoration: 'none',
        color: theme.textPrimary,
        padding: '10px 8px',
        borderRadius: '8px',
        fontSize: '1em',
        lineHeight: '1.5',
      }}
      onMouseEnter={e => {
        if (!isCurrent) {
          e.currentTarget.style.backgroundColor = theme.bgHover;
        }
      }}
      onMouseLeave={e => {
        if (!isCurrent) {
          e.currentTarget.style.backgroundColor = 'transparent';
        }
      }}
    >
      <span
        id={positiveDotId}
        title={hasPositive ? 'Agrees with other key ideas' : undefined}
        aria-label={hasPositive ? 'Agrees with other key ideas' : undefined}
        aria-hidden={!hasPositive || undefined}
        style={{
          width: `${KEY_IDEA_DOT_SIZE}px`,
          height: `${KEY_IDEA_DOT_SIZE}px`,
          borderRadius: '50%',
          backgroundColor: colors.green,
          flexShrink: 0,
          opacity: hasPositive ? 1 : 0,
          transition: 'opacity 0.15s ease',
        }}
      />
      <span style={{ flex: 1, minWidth: 0 }}>
        <FormattedText text={text} highlight={highlight} />
      </span>
      <span
        id={negativeDotId}
        title={hasNegative ? 'Disagrees with other key ideas' : undefined}
        aria-label={hasNegative ? 'Disagrees with other key ideas' : undefined}
        aria-hidden={!hasNegative || undefined}
        style={{
          width: `${KEY_IDEA_DOT_SIZE}px`,
          height: `${KEY_IDEA_DOT_SIZE}px`,
          borderRadius: '50%',
          backgroundColor: colors.darkRed,
          flexShrink: 0,
          opacity: hasNegative ? 1 : 0,
          transition: 'opacity 0.15s ease',
        }}
      />
    </NavLink>
  );
};

export default KeyIdeaRow;
