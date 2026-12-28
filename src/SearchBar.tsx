import React, { useEffect, useMemo, useRef, useState } from 'react';
import { gql, useLazyQuery } from '@apollo/client';
import { useNavigate } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faLayerGroup, faSearch, faXmark } from '@fortawesome/free-solid-svg-icons';
import colors from './color';
import theme from './theme';
import { categorySlug } from './categorySlug';
import TintedImage from './TintedImage';
import { getColorPairsForUUID } from './colorForUUID';

const TYPEAHEAD_QUERY = gql`
  query SearchTypeahead($search: String!) {
    searchPhilosophers(search: $search) {
      id
      name
      username
      life
      images {
        thumbnailIllustrations {
          thumbnailIll150x150
        }
      }
    }
    searchCategories(search: $search) {
      id
      name
      description
      images {
        banner800x600
      }
    }
  }
`;

interface TypeaheadResult {
  searchPhilosophers: {
    id?: string | null;
    name: string;
    username: string;
    life: string;
    images: {
      thumbnailIllustrations: {
        thumbnailIll150x150: string;
      };
    };
  }[];
  searchCategories: {
    id?: string | null;
    name: string;
    description: string;
    images?: {
      banner800x600?: string | null;
    } | null;
  }[];
}

type SuggestionItem =
  | {
      kind: 'philosopher';
      key: string;
      title: string;
      subtitle: string;
      thumbnail: string;
      path: string;
    }
  | {
      kind: 'category';
      key: string;
      id: string;
      title: string;
      subtitle: string;
      image: string;
      path: string;
    }
  | {
      kind: 'search';
      key: string;
      query: string;
    };

interface SearchBarProps {
  onSearch: (query: string) => void;
  initialSearchTerm?: string;
  resetOnSubmit?: boolean;
  liveSearch?: boolean;
}

const SearchBar: React.FC<SearchBarProps> = ({
  onSearch,
  initialSearchTerm = '',
  resetOnSubmit = false,
  liveSearch = false,
}) => {
  const navigate = useNavigate();
  const [inputValue, setInputValue] = useState<string>(initialSearchTerm);
  const [isFocused, setIsFocused] = useState<boolean>(false);
  const [activeIndex, setActiveIndex] = useState<number>(-1);
  const containerRef = useRef<HTMLDivElement>(null);

  const [runTypeahead, { data }] = useLazyQuery<TypeaheadResult>(TYPEAHEAD_QUERY, {
    fetchPolicy: 'cache-first',
  });

  // Sync external initialSearchTerm changes
  useEffect(() => {
    setInputValue(initialSearchTerm ?? '');
  }, [initialSearchTerm]);

  // Close dropdown on outside click
  useEffect(() => {
    const handlePointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsFocused(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    return () => document.removeEventListener('mousedown', handlePointerDown);
  }, []);

  // Debounced type-ahead query
  useEffect(() => {
    const trimmed = inputValue.trim();
    if (!isFocused || trimmed.length < 2) return;
    const timer = window.setTimeout(() => {
      runTypeahead({ variables: { search: trimmed } }).catch(() => {});
    }, 180);
    return () => window.clearTimeout(timer);
  }, [inputValue, isFocused, runTypeahead]);

  // Optional live debounced search-as-you-type (used on /search page)
  useEffect(() => {
    if (!liveSearch) return;
    const trimmed = inputValue.trim();
    if (trimmed.length < 2) {
      onSearch('');
      return;
    }
    const timer = window.setTimeout(() => {
      onSearch(trimmed);
    }, 280);
    return () => window.clearTimeout(timer);
  }, [inputValue, liveSearch, onSearch]);

  const trimmedQuery = inputValue.trim();

  const suggestions = useMemo<SuggestionItem[]>(() => {
    if (trimmedQuery.length < 2) return [];
    const items: SuggestionItem[] = [];

    const philosophers = (data?.searchPhilosophers ?? []).slice(0, 4);
    for (const p of philosophers) {
      items.push({
        kind: 'philosopher',
        key: `p-${p.id ?? p.username}`,
        title: p.name,
        subtitle: p.username,
        thumbnail: p.images?.thumbnailIllustrations?.thumbnailIll150x150 ?? '',
        path: `/profile/${p.username}`,
      });
    }

    const categories = (data?.searchCategories ?? []).slice(0, 3);
    for (const c of categories) {
      if (!c.id) continue;
      items.push({
        kind: 'category',
        key: `c-${c.id}`,
        id: c.id,
        title: c.name,
        subtitle: c.description,
        image: c.images?.banner800x600 ?? '',
        path: `/category/${categorySlug(c.name) || c.id}`,
      });
    }

    items.push({
      kind: 'search',
      key: `q-${trimmedQuery}`,
      query: trimmedQuery,
    });

    return items;
  }, [data, trimmedQuery]);

  useEffect(() => {
    setActiveIndex(-1);
  }, [trimmedQuery]);

  const showDropdown = isFocused && trimmedQuery.length >= 2 && suggestions.length > 0;

  const triggerSubmit = (query: string) => {
    const q = query.trim();
    if (q.length >= 2) {
      onSearch(q);
    }
    setIsFocused(false);
    if (resetOnSubmit) {
      setInputValue('');
    }
  };

  const selectSuggestion = (item: SuggestionItem) => {
    setIsFocused(false);
    if (item.kind === 'search') {
      triggerSubmit(item.query);
      return;
    }
    if (resetOnSubmit) {
      setInputValue('');
    }
    navigate(item.path);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (activeIndex >= 0 && activeIndex < suggestions.length) {
      selectSuggestion(suggestions[activeIndex]);
      return;
    }
    triggerSubmit(inputValue);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!showDropdown) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % suggestions.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev <= 0 ? suggestions.length - 1 : prev - 1));
    } else if (e.key === 'Escape') {
      setIsFocused(false);
    }
  };

  return (
    <div ref={containerRef} style={{ position: 'relative', marginBottom: '10px' }}>
      <form
        onSubmit={handleSubmit}
        style={{
          position: 'relative',
          display: 'flex',
          alignItems: 'center',
        }}
      >
        <FontAwesomeIcon
          icon={faSearch}
          style={{
            position: 'absolute',
            left: '10px',
            color: theme.textFaint,
            padding: '10px',
            pointerEvents: 'none',
          }}
        />
        <input
          type="text"
          placeholder="Search..."
          value={inputValue}
          onChange={(e) => {
            setInputValue(e.target.value);
            setIsFocused(true);
          }}
          onFocus={() => setIsFocused(true)}
          onKeyDown={handleKeyDown}
          aria-autocomplete="list"
          aria-expanded={showDropdown}
          style={{
            padding: '10px 34px 10px 40px',
            fontSize: '1.15em',
            width: '100%',
            border: `1px solid ${isFocused ? colors.blue : theme.borderInput}`,
            borderRadius: '25px',
            margin: '0px 5px',
            transition: 'border-color 0.2s, box-shadow 0.2s',
            outline: 'none',
            boxShadow: isFocused ? `0 0 0 3px ${colors.blue}25` : 'none',
            backgroundColor: theme.bgInput,
            color: theme.textStrong,
          }}
        />
        {inputValue.length > 0 && (
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => {
              setInputValue('');
              if (liveSearch) onSearch('');
            }}
            style={{
              position: 'absolute',
              right: '14px',
              border: 'none',
              background: 'transparent',
              color: theme.textFaint,
              cursor: 'pointer',
              padding: '4px',
              display: 'flex',
              alignItems: 'center',
            }}
          >
            <FontAwesomeIcon icon={faXmark} size="sm" />
          </button>
        )}
      </form>

      {showDropdown && (
        <div
          role="listbox"
          style={{
            position: 'absolute',
            top: 'calc(100% + 6px)',
            left: '5px',
            right: '5px',
            backgroundColor: theme.bgCard,
            border: `1px solid ${theme.borderCard}`,
            borderRadius: '14px',
            boxShadow: theme.shadowPopover,
            zIndex: 350,
            overflow: 'hidden',
            padding: '4px 0',
          }}
        >
          {suggestions.map((item, idx) => {
            const active = idx === activeIndex;
            const rowStyle: React.CSSProperties = {
              width: '100%',
              border: 'none',
              backgroundColor: active ? theme.bgActive : 'transparent',
              padding: '8px 12px',
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              textAlign: 'left',
              cursor: 'pointer',
            };

            if (item.kind === 'philosopher') {
              return (
                <button
                  key={item.key}
                  type="button"
                  role="option"
                  aria-selected={active}
                  onMouseEnter={() => setActiveIndex(idx)}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    selectSuggestion(item);
                  }}
                  style={rowStyle}
                >
                  <img
                    src={`https://philosophersapi.com${item.thumbnail}`}
                    alt={item.title}
                    style={{
                      width: '32px',
                      height: '32px',
                      borderRadius: '50%',
                      objectFit: 'cover',
                      backgroundColor: colors.tan,
                      flexShrink: 0,
                    }}
                  />
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div
                      style={{
                        fontSize: '13.5px',
                        fontWeight: 600,
                        color: theme.textStrong,
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      {item.title}
                    </div>
                    <div style={{ fontSize: '11.5px', color: theme.textMuted }}>{item.subtitle}</div>
                  </div>
                </button>
              );
            }

            if (item.kind === 'category') {
              const colorPair = getColorPairsForUUID(item.id);
              return (
                <button
                  key={item.key}
                  type="button"
                  role="option"
                  aria-selected={active}
                  onMouseEnter={() => setActiveIndex(idx)}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    selectSuggestion(item);
                  }}
                  style={rowStyle}
                >
                  <div
                    style={{
                      width: '32px',
                      height: '32px',
                      borderRadius: '8px',
                      backgroundColor: item.image ? colorPair[0] : theme.bgActive,
                      color: theme.accentStrong,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      overflow: 'hidden',
                      flexShrink: 0,
                    }}
                  >
                    {item.image ? (
                      <TintedImage
                        src={`https://philosophersapi.com${item.image}`}
                        tintColor={colorPair[1]}
                        width="32px"
                        height="32px"
                      />
                    ) : (
                      <FontAwesomeIcon icon={faLayerGroup} size="sm" />
                    )}
                  </div>
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div
                      style={{
                        fontSize: '13.5px',
                        fontWeight: 600,
                        color: theme.textStrong,
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      {item.title}
                    </div>
                    <div
                      style={{
                        fontSize: '11.5px',
                        color: theme.textMuted,
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      {item.subtitle}
                    </div>
                  </div>
                </button>
              );
            }

            return (
              <button
                key={item.key}
                type="button"
                role="option"
                aria-selected={active}
                onMouseEnter={() => setActiveIndex(idx)}
                onMouseDown={(e) => {
                  e.preventDefault();
                  selectSuggestion(item);
                }}
                style={{
                  ...rowStyle,
                  borderTop: suggestions.length > 1 ? `1px solid ${theme.divider}` : 'none',
                  paddingTop: '9px',
                  paddingBottom: '9px',
                  color: theme.accentStrong,
                  fontSize: '13px',
                  fontWeight: 600,
                }}
              >
                <FontAwesomeIcon icon={faSearch} size="sm" />
                <span>Search all for “{item.query}”</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default SearchBar;
