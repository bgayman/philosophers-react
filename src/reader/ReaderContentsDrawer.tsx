import React, { useEffect, useMemo, useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faListUl, faMagnifyingGlass, faXmark } from '@fortawesome/free-solid-svg-icons';
import { ReaderDocument } from './readerDocument';
import { ReaderTheme } from './readerSettings';

interface ReaderContentsDrawerProps {
  doc: ReaderDocument;
  theme: ReaderTheme;
  currentCharOffset: number;
  initialTab: 'contents' | 'search';
  onSelectCharOffset: (charOffset: number, highlight?: boolean) => void;
  onClose: () => void;
}

interface SearchHit {
  charOffset: number;
  before: string;
  match: string;
  after: string;
  chapterTitle: string | null;
}

const MAX_SEARCH_HITS = 120;

export const ReaderContentsDrawer: React.FC<ReaderContentsDrawerProps> = ({
  doc,
  theme,
  currentCharOffset,
  initialTab,
  onSelectCharOffset,
  onClose,
}) => {
  const [tab, setTab] = useState<'contents' | 'search'>(initialTab);
  const [query, setQuery] = useState('');

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const activeChapterIndex = useMemo(() => {
    let idx = -1;
    for (let i = 0; i < doc.chapters.length; i++) {
      if (doc.chapters[i].charOffset <= currentCharOffset + 4) {
        idx = i;
      } else {
        break;
      }
    }
    return idx;
  }, [doc.chapters, currentCharOffset]);

  const searchHits = useMemo<SearchHit[]>(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) return [];
    const needle = trimmed.toLowerCase();
    const hits: SearchHit[] = [];

    let chapterIdx = 0;
    for (const block of doc.blocks) {
      if (hits.length >= MAX_SEARCH_HITS) break;
      while (
        chapterIdx + 1 < doc.chapters.length &&
        doc.chapters[chapterIdx + 1].charOffset <= block.charStart
      ) {
        chapterIdx++;
      }
      const lower = block.text.toLowerCase();
      let from = 0;
      while (hits.length < MAX_SEARCH_HITS) {
        const found = lower.indexOf(needle, from);
        if (found === -1) break;
        const snippetStart = Math.max(0, found - 38);
        const snippetEnd = Math.min(block.text.length, found + needle.length + 52);
        const chapterTitle =
          doc.chapters[chapterIdx] && doc.chapters[chapterIdx].charOffset <= block.charStart
            ? doc.chapters[chapterIdx].title
            : null;
        hits.push({
          charOffset: block.charStart + found,
          before: (snippetStart > 0 ? '…' : '') + block.text.slice(snippetStart, found),
          match: block.text.slice(found, found + needle.length),
          after:
            block.text.slice(found + needle.length, snippetEnd) +
            (snippetEnd < block.text.length ? '…' : ''),
          chapterTitle,
        });
        from = found + needle.length;
      }
    }
    return hits;
  }, [doc, query]);

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 550,
        display: 'flex',
        justifyContent: 'flex-end',
        backgroundColor: 'rgba(0, 0, 0, 0.28)',
      }}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <aside
        role="dialog"
        aria-label="Contents and search"
        style={{
          width: 'min(380px, 92vw)',
          height: '100%',
          backgroundColor: theme.pageBackground,
          color: theme.text,
          borderLeft: `1px solid ${theme.border}`,
          boxShadow: `-12px 0 36px ${theme.shadow}`,
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        {/* Drawer Header */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '12px 14px',
            borderBottom: `1px solid ${theme.border}`,
          }}
        >
          <div
            style={{
              flex: 1,
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '4px',
              padding: '3px',
              borderRadius: '9px',
              backgroundColor: theme.background,
              border: `1px solid ${theme.border}`,
            }}
          >
            <button
              type="button"
              onClick={() => setTab('contents')}
              style={{
                border: 'none',
                borderRadius: '7px',
                padding: '6px 10px',
                fontSize: '13px',
                fontWeight: tab === 'contents' ? 600 : 500,
                backgroundColor: tab === 'contents' ? theme.pageBackground : 'transparent',
                color: tab === 'contents' ? theme.text : theme.mutedText,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px',
              }}
            >
              <FontAwesomeIcon icon={faListUl} size="sm" />
              Contents
            </button>
            <button
              type="button"
              onClick={() => setTab('search')}
              style={{
                border: 'none',
                borderRadius: '7px',
                padding: '6px 10px',
                fontSize: '13px',
                fontWeight: tab === 'search' ? 600 : 500,
                backgroundColor: tab === 'search' ? theme.pageBackground : 'transparent',
                color: tab === 'search' ? theme.text : theme.mutedText,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px',
              }}
            >
              <FontAwesomeIcon icon={faMagnifyingGlass} size="sm" />
              Search
            </button>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close panel"
            style={{
              border: 'none',
              background: 'transparent',
              color: theme.mutedText,
              width: '32px',
              height: '32px',
              borderRadius: '8px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <FontAwesomeIcon icon={faXmark} />
          </button>
        </div>

        {/* Contents Tab */}
        {tab === 'contents' && (
          <div style={{ flex: 1, overflowY: 'auto', padding: '8px 0' }}>
            {doc.chapters.length === 0 ? (
              <div style={{ padding: '24px 18px', fontSize: '14px', color: theme.mutedText }}>
                No chapter headings detected in this edition.
              </div>
            ) : (
              doc.chapters.map((chapter, idx) => {
                const isActive = idx === activeChapterIndex;
                const indent = chapter.level === 1 ? 16 : chapter.level === 2 ? 24 : 36;
                return (
                  <button
                    key={`${chapter.blockIndex}-${idx}`}
                    type="button"
                    onClick={() => {
                      onSelectCharOffset(chapter.charOffset, false);
                      onClose();
                    }}
                    style={{
                      width: '100%',
                      textAlign: 'left',
                      border: 'none',
                      borderBottom: `1px solid ${theme.border}`,
                      padding: `11px 16px 11px ${indent}px`,
                      backgroundColor: isActive ? theme.highlight : 'transparent',
                      color: isActive ? theme.accent : theme.text,
                      fontSize: chapter.level === 1 ? '15px' : '14px',
                      fontWeight: isActive || chapter.level === 1 ? 600 : 400,
                      cursor: 'pointer',
                      lineHeight: 1.35,
                    }}
                  >
                    {chapter.title}
                  </button>
                );
              })
            )}
          </div>
        )}

        {/* Search Tab */}
        {tab === 'search' && (
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
            <div style={{ padding: '12px 14px', borderBottom: `1px solid ${theme.border}` }}>
              <input
                type="search"
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search in book…"
                style={{
                  width: '100%',
                  boxSizing: 'border-box',
                  padding: '9px 12px',
                  borderRadius: '9px',
                  border: `1px solid ${theme.border}`,
                  backgroundColor: theme.background,
                  color: theme.text,
                  fontSize: '14px',
                  outline: 'none',
                }}
              />
              {query.trim().length >= 2 && (
                <div style={{ marginTop: '6px', fontSize: '12px', color: theme.mutedText }}>
                  {searchHits.length >= MAX_SEARCH_HITS
                    ? `Showing first ${MAX_SEARCH_HITS} matches`
                    : `${searchHits.length} ${searchHits.length === 1 ? 'match' : 'matches'}`}
                </div>
              )}
            </div>
            <div style={{ flex: 1, overflowY: 'auto' }}>
              {query.trim().length < 2 ? (
                <div style={{ padding: '24px 18px', fontSize: '14px', color: theme.mutedText }}>
                  Type at least 2 characters to search the book.
                </div>
              ) : searchHits.length === 0 ? (
                <div style={{ padding: '24px 18px', fontSize: '14px', color: theme.mutedText }}>
                  No passages matched “{query.trim()}”.
                </div>
              ) : (
                searchHits.map((hit, idx) => (
                  <button
                    key={`${hit.charOffset}-${idx}`}
                    type="button"
                    onClick={() => {
                      onSelectCharOffset(hit.charOffset, true);
                      onClose();
                    }}
                    style={{
                      width: '100%',
                      textAlign: 'left',
                      border: 'none',
                      borderBottom: `1px solid ${theme.border}`,
                      padding: '11px 16px',
                      backgroundColor: 'transparent',
                      color: theme.text,
                      cursor: 'pointer',
                    }}
                  >
                    {hit.chapterTitle && (
                      <div
                        style={{
                          fontSize: '11px',
                          fontWeight: 600,
                          color: theme.mutedText,
                          marginBottom: '4px',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                        }}
                      >
                        {hit.chapterTitle}
                      </div>
                    )}
                    <div style={{ fontSize: '13.5px', lineHeight: 1.45 }}>
                      <span>{hit.before}</span>
                      <mark
                        style={{
                          backgroundColor: theme.highlight,
                          color: theme.text,
                          borderRadius: '3px',
                          padding: '0 2px',
                        }}
                      >
                        {hit.match}
                      </mark>
                      <span>{hit.after}</span>
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>
        )}
      </aside>
    </div>
  );
};
