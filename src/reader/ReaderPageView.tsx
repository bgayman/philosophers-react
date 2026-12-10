import React from 'react';
import { HighlightItem } from '../account/passkeyApi';
import { CharRange } from './narrationAligner';
import { StyledLineSegment, TypesetPage, TypesetPageLine } from './pageLayoutEngine';
import { ReaderInline } from './readerDocument';
import { ReaderTheme } from './readerSettings';

interface TypesetLineRowProps {
  line: TypesetPageLine;
  theme: ReaderTheme;
  isHighlighted?: boolean;
  spokenRange?: CharRange | null;
  savedHighlights?: HighlightItem[];
  onAnchorClick?: (anchor: string) => void;
  onHighlightClick?: (highlight: HighlightItem, rect: DOMRect) => void;
}

export const HIGHLIGHT_FILL = 'rgba(255, 204, 0, 0.28)';

interface HighlightedPiece {
  text: string;
  highlight: HighlightItem | null;
  isSpoken: boolean;
}

export function splitTextByHighlights(
  text: string,
  segCharStart: number,
  overlapping: HighlightItem[],
  spokenRange: CharRange | null
): HighlightedPiece[] {
  const segCharEnd = segCharStart + text.length;
  const hasSpoken =
    spokenRange !== null &&
    spokenRange.length > 0 &&
    spokenRange.location < segCharEnd &&
    spokenRange.location + spokenRange.length > segCharStart;

  if ((overlapping.length === 0 && !hasSpoken) || text.length === 0) {
    return [{ text, highlight: null, isSpoken: false }];
  }

  const cuts = new Set<number>([segCharStart, segCharEnd]);
  for (const h of overlapping) {
    const hs = Math.max(segCharStart, h.location);
    const he = Math.min(segCharEnd, h.location + h.length);
    if (he > hs) {
      cuts.add(hs);
      cuts.add(he);
    }
  }
  if (hasSpoken && spokenRange) {
    const ss = Math.max(segCharStart, spokenRange.location);
    const se = Math.min(segCharEnd, spokenRange.location + spokenRange.length);
    if (se > ss) {
      cuts.add(ss);
      cuts.add(se);
    }
  }

  const sorted = Array.from(cuts).sort((a, b) => a - b);
  const out: HighlightedPiece[] = [];
  for (let i = 0; i < sorted.length - 1; i++) {
    const a = sorted[i];
    const b = sorted[i + 1];
    if (b <= a) continue;
    const hit =
      overlapping.find((h) => h.location <= a && h.location + h.length >= b) ?? null;
    const isSpoken =
      hasSpoken &&
      spokenRange !== null &&
      spokenRange.location <= a &&
      spokenRange.location + spokenRange.length >= b;
    out.push({
      text: text.slice(a - segCharStart, b - segCharStart),
      highlight: hit,
      isSpoken,
    });
  }
  return out;
}

const renderSegment = (
  seg: StyledLineSegment,
  idx: number,
  segCharStart: number,
  overlapping: HighlightItem[],
  spokenRange: CharRange | null,
  lineMuted: boolean,
  theme: ReaderTheme,
  onAnchorClick?: (anchor: string) => void,
  onHighlightClick?: (highlight: HighlightItem, rect: DOMRect) => void
) => {
  const isItalic = (seg.inline & ReaderInline.ITALIC) !== 0;
  const isBold = (seg.inline & ReaderInline.BOLD) !== 0 || (seg.isDisplay && !isItalic);
  const isSmallCaps = (seg.inline & ReaderInline.SMALL_CAPS) !== 0;
  const isSuper = (seg.inline & ReaderInline.SUPERSCRIPT) !== 0;

  const baseStyle: React.CSSProperties = {
    fontFamily: seg.fontFamily,
    fontSize: isSuper ? `${Math.round(seg.fontSize * 0.7)}px` : `${seg.fontSize}px`,
    fontStyle: isItalic ? 'italic' : 'normal',
    fontWeight: isBold ? 700 : 400,
    fontVariant: isSmallCaps ? 'small-caps' : 'normal',
    verticalAlign: isSuper ? 'super' : 'baseline',
    color: seg.link ? theme.accent : lineMuted ? theme.mutedText : theme.text,
    textDecoration: seg.link ? 'underline' : 'none',
    textDecorationColor: seg.link ? `${theme.accent}66` : undefined,
    textUnderlineOffset: seg.link ? '2px' : undefined,
  };

  if (seg.link) {
    const isInternal = seg.link.startsWith('#');
    return (
      <a
        key={idx}
        href={seg.link}
        target={isInternal ? undefined : '_blank'}
        rel={isInternal ? undefined : 'noopener noreferrer'}
        onClick={(e) => {
          e.stopPropagation();
          if (isInternal && onAnchorClick) {
            e.preventDefault();
            onAnchorClick(seg.link!.slice(1));
          }
        }}
        style={{ ...baseStyle, cursor: 'pointer' }}
      >
        {seg.text}
      </a>
    );
  }

  const pieces = splitTextByHighlights(seg.text, segCharStart, overlapping, spokenRange);
  if (pieces.length === 1 && !pieces[0].highlight && !pieces[0].isSpoken) {
    return (
      <span key={idx} style={baseStyle}>
        {seg.text}
      </span>
    );
  }

  return (
    <React.Fragment key={idx}>
      {pieces.map((piece, pIdx) => {
        const spokenStyle: React.CSSProperties | undefined = piece.isSpoken
          ? {
              borderBottom: `2.5px solid ${theme.accent}`,
              backgroundColor: piece.highlight ? HIGHLIGHT_FILL : `${theme.accent}24`,
              borderRadius: '3px',
              padding: '1px 0',
            }
          : undefined;

        if (!piece.highlight) {
          return (
            <span key={pIdx} style={spokenStyle ? { ...baseStyle, ...spokenStyle } : baseStyle}>
              {piece.text}
            </span>
          );
        }
        const hl = piece.highlight;
        return (
          <mark
            key={pIdx}
            title={hl.note ? `Note: ${hl.note}` : 'Highlighted passage — click to edit or remove'}
            onClick={(e) => {
              const sel = window.getSelection()?.toString();
              if (sel && sel.length > 0) return;
              e.stopPropagation();
              if (onHighlightClick) {
                onHighlightClick(hl, e.currentTarget.getBoundingClientRect());
              }
            }}
            style={{
              ...baseStyle,
              backgroundColor: HIGHLIGHT_FILL,
              borderRadius: '3px',
              padding: '1px 0',
              borderBottom: piece.isSpoken
                ? `2.5px solid ${theme.accent}`
                : hl.note
                ? '1.5px dotted rgba(180, 130, 0, 0.85)'
                : undefined,
              cursor: 'pointer',
            }}
          >
            {piece.text}
          </mark>
        );
      })}
    </React.Fragment>
  );
};

export const TypesetLineRow: React.FC<TypesetLineRowProps> = React.memo(
  ({ line, theme, isHighlighted, spokenRange, savedHighlights, onAnchorClick, onHighlightClick }) => {
    const overlapping =
      savedHighlights && savedHighlights.length > 0
        ? savedHighlights.filter(
            (h) => h.location < line.charEnd && h.location + h.length > line.charStart
          )
        : [];
    const lineSpoken =
      spokenRange &&
      spokenRange.location < line.charEnd &&
      spokenRange.location + spokenRange.length > line.charStart
        ? spokenRange
        : null;

    const style: React.CSSProperties = {
      position: 'absolute',
      left: `${line.x}px`,
      top: `${line.y}px`,
      height: `${line.height}px`,
      lineHeight: `${line.height}px`,
      whiteSpace: 'pre',
      wordSpacing: line.wordSpacing !== 0 ? `${line.wordSpacing.toFixed(3)}px` : undefined,
      transform: line.scaleX ? `scaleX(${line.scaleX})` : undefined,
      transformOrigin: line.scaleX ? 'left top' : undefined,
      backgroundColor: isHighlighted ? theme.highlight : undefined,
      borderRadius: isHighlighted ? '4px' : undefined,
      padding: isHighlighted ? '0 3px' : undefined,
      marginLeft: isHighlighted ? '-3px' : undefined,
      fontKerning: 'normal',
      textRendering: 'optimizeLegibility',
      WebkitFontSmoothing: 'antialiased',
    };

    let segCursor = line.charStart;
    return (
      <div
        data-char-start={line.charStart}
        data-char-end={line.charEnd}
        style={style}
      >
        {line.segments.map((seg, idx) => {
          const start = segCursor;
          segCursor += seg.text.length;
          return renderSegment(
            seg,
            idx,
            start,
            overlapping,
            lineSpoken,
            line.isMuted,
            theme,
            onAnchorClick,
            onHighlightClick
          );
        })}
      </div>
    );
  }
);

interface ReaderPageViewProps {
  page: TypesetPage;
  totalPages: number | null;
  pageWidth: number;
  pageHeight: number;
  horizontalPadding: number;
  headerHeight: number;
  footerHeight: number;
  theme: ReaderTheme;
  highlightCharOffset: number | null;
  spokenRange?: CharRange | null;
  savedHighlights?: HighlightItem[];
  bookTitle: string;
  onAnchorClick?: (anchor: string) => void;
  onHighlightClick?: (highlight: HighlightItem, rect: DOMRect) => void;
}

export const ReaderPageView: React.FC<ReaderPageViewProps> = React.memo(
  ({
    page,
    totalPages,
    pageWidth,
    pageHeight,
    horizontalPadding,
    headerHeight,
    footerHeight,
    theme,
    highlightCharOffset,
    spokenRange,
    savedHighlights,
    bookTitle,
    onAnchorClick,
    onHighlightClick,
  }) => {
    const firstLine = page.lines[0];
    const isChapterOpening =
      firstLine && firstLine.kind.type === 'heading' && firstLine.kind.level <= 2;
    const runningHeader = isChapterOpening ? '' : page.chapterTitle || bookTitle;

    const textWidth = Math.max(pageWidth - horizontalPadding * 2, 120);
    const textHeight = Math.max(pageHeight - headerHeight - footerHeight, 120);

    return (
      <article
        aria-label={`Page ${page.pageNumber}`}
        style={{
          width: `${pageWidth}px`,
          height: `${pageHeight}px`,
          backgroundColor: theme.pageBackground,
          color: theme.text,
          position: 'relative',
          boxSizing: 'border-box',
          overflow: 'hidden',
          userSelect: 'text',
        }}
      >
        {/* Running Chapter Header */}
        <div
          style={{
            height: `${headerHeight}px`,
            padding: `0 ${horizontalPadding}px`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '11px',
            letterSpacing: '0.06em',
            textTransform: 'uppercase',
            color: theme.mutedText,
            fontFamily: 'ui-serif, Georgia, serif',
            userSelect: 'none',
          }}
        >
          <span
            style={{
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              maxWidth: '100%',
            }}
          >
            {runningHeader}
          </span>
        </div>

        {/* Typeset Text Column */}
        <div
          style={{
            position: 'relative',
            width: `${textWidth}px`,
            height: `${textHeight}px`,
            marginLeft: `${horizontalPadding}px`,
          }}
        >
          {page.lines.map((line, i) => {
            const isHighlighted =
              highlightCharOffset !== null &&
              highlightCharOffset >= line.charStart &&
              highlightCharOffset <= line.charEnd;
            const lineSpoken =
              spokenRange &&
              spokenRange.location < line.charEnd &&
              spokenRange.location + spokenRange.length > line.charStart
                ? spokenRange
                : null;
            return (
              <TypesetLineRow
                key={`${page.pageNumber}-${i}`}
                line={line}
                theme={theme}
                isHighlighted={isHighlighted}
                spokenRange={lineSpoken}
                savedHighlights={savedHighlights}
                onAnchorClick={onAnchorClick}
                onHighlightClick={onHighlightClick}
              />
            );
          })}
        </div>

        {/* Page Number Footer */}
        <div
          style={{
            height: `${footerHeight}px`,
            padding: `0 ${horizontalPadding}px`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '12px',
            fontVariantNumeric: 'tabular-nums',
            color: theme.mutedText,
            fontFamily: 'ui-serif, Georgia, serif',
            userSelect: 'none',
          }}
        >
          {totalPages ? `${page.pageNumber} of ${totalPages}` : `${page.pageNumber}`}
        </div>
      </article>
    );
  }
);

interface ReaderCoverPageViewProps {
  coverUrl: string;
  title: string;
  pageWidth: number;
  pageHeight: number;
  horizontalPadding: number;
  headerHeight: number;
  footerHeight: number;
  theme: ReaderTheme;
  onImageError?: () => void;
}

/**
 * Matches iOS `ReaderPageView` cover rendering: centered 2:3 cover framed at 80% of the
 * text area with rounded corners and a soft ambient drop shadow, no running header or footer.
 */
export const ReaderCoverPageView: React.FC<ReaderCoverPageViewProps> = React.memo(
  ({
    coverUrl,
    title,
    pageWidth,
    pageHeight,
    horizontalPadding,
    headerHeight,
    footerHeight,
    theme,
    onImageError,
  }) => {
    const textWidth = Math.max(pageWidth - horizontalPadding * 2, 120);
    const textHeight = Math.max(pageHeight - headerHeight - footerHeight, 120);
    const coverWidth = Math.min(textWidth * 0.8, (textHeight * 0.8) / 1.5);
    const coverHeight = coverWidth * 1.5;

    return (
      <article
        aria-label={`Cover: ${title}`}
        style={{
          width: `${pageWidth}px`,
          height: `${pageHeight}px`,
          backgroundColor: theme.pageBackground,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          boxSizing: 'border-box',
          overflow: 'hidden',
          userSelect: 'none',
        }}
      >
        <div
          style={{
            width: `${coverWidth}px`,
            height: `${coverHeight}px`,
            borderRadius: '6px',
            overflow: 'hidden',
            backgroundColor: theme.background,
            boxShadow: `0 12px 32px ${theme.shadow}, 0 3px 10px ${theme.shadow}`,
          }}
        >
          <img
            src={coverUrl}
            alt={title}
            onError={onImageError}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              display: 'block',
            }}
          />
        </div>
      </article>
    );
  }
);
