import React from 'react';
import { StyledLineSegment, TypesetPage, TypesetPageLine } from './pageLayoutEngine';
import { ReaderInline } from './readerDocument';
import { ReaderTheme } from './readerSettings';

interface TypesetLineRowProps {
  line: TypesetPageLine;
  theme: ReaderTheme;
  isHighlighted?: boolean;
  onAnchorClick?: (anchor: string) => void;
}

const renderSegment = (
  seg: StyledLineSegment,
  idx: number,
  lineMuted: boolean,
  theme: ReaderTheme,
  onAnchorClick?: (anchor: string) => void
) => {
  const isItalic = (seg.inline & ReaderInline.ITALIC) !== 0;
  const isBold = (seg.inline & ReaderInline.BOLD) !== 0 || (seg.isDisplay && !isItalic);
  const isSmallCaps = (seg.inline & ReaderInline.SMALL_CAPS) !== 0;
  const isSuper = (seg.inline & ReaderInline.SUPERSCRIPT) !== 0;

  const style: React.CSSProperties = {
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
        style={{ ...style, cursor: 'pointer' }}
      >
        {seg.text}
      </a>
    );
  }

  return (
    <span key={idx} style={style}>
      {seg.text}
    </span>
  );
};

export const TypesetLineRow: React.FC<TypesetLineRowProps> = React.memo(
  ({ line, theme, isHighlighted, onAnchorClick }) => {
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

    return (
      <div style={style}>
        {line.segments.map((seg, idx) =>
          renderSegment(seg, idx, line.isMuted, theme, onAnchorClick)
        )}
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
  bookTitle: string;
  onAnchorClick?: (anchor: string) => void;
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
    bookTitle,
    onAnchorClick,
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
            return (
              <TypesetLineRow
                key={`${page.pageNumber}-${i}`}
                line={line}
                theme={theme}
                isHighlighted={isHighlighted}
                onAnchorClick={onAnchorClick}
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
