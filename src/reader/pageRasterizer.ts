import { HighlightItem } from '../account/passkeyApi';
import { CharRange } from './narrationAligner';
import { TypesetPage, TypesetPageLine } from './pageLayoutEngine';
import { HIGHLIGHT_FILL, splitTextByHighlights } from './ReaderPageView';
import { ReaderInline } from './readerDocument';
import { ReaderTheme } from './readerSettings';

/**
 * Draws a reader page onto a 2D canvas so it can be used as a WebGL texture by the page curl.
 *
 * This mirrors what `ReaderPageView` / `ReaderCoverPageView` put in the DOM: the same header, lines,
 * footer, highlights and cover, at the same positions. The layout engine already measured every line
 * with canvas text metrics, so drawing the lines here lands them where the DOM has them.
 */

export interface PageRasterMetrics {
  pageWidth: number;
  pageHeight: number;
  horizontalPadding: number;
  headerHeight: number;
  footerHeight: number;
}

export type PageRasterContent =
  | { type: 'page'; page: TypesetPage; runningHeader: string; totalPages: number | null }
  | { type: 'cover'; image: CanvasImageSource }
  | { type: 'blank' };

export interface PageRasterOptions {
  metrics: PageRasterMetrics;
  theme: ReaderTheme;
  content: PageRasterContent;
  /** Which edge sits at the book's spine in a two-page spread; that edge gets the soft gutter shadow. */
  spineEdge?: 'left' | 'right' | null;
  highlightCharOffset?: number | null;
  spokenRange?: CharRange | null;
  savedHighlights?: HighlightItem[];
  /** Device pixels per CSS pixel. */
  scale: number;
}

const UI_SERIF = 'ui-serif, Georgia, serif';

type Ctx = CanvasRenderingContext2D & {
  letterSpacing?: string;
  wordSpacing?: string;
  fontKerning?: string;
  textRendering?: string;
};

function segmentFont(
  inline: number,
  isDisplay: boolean,
  fontSize: number,
  fontFamily: string
): { font: string; size: number; isSuper: boolean } {
  const isItalic = (inline & ReaderInline.ITALIC) !== 0;
  const isBold = (inline & ReaderInline.BOLD) !== 0 || (isDisplay && !isItalic);
  const isSmallCaps = (inline & ReaderInline.SMALL_CAPS) !== 0;
  const isSuper = (inline & ReaderInline.SUPERSCRIPT) !== 0;
  const size = isSuper ? Math.round(fontSize * 0.7) : fontSize;
  const font = `${isItalic ? 'italic ' : ''}${isSmallCaps ? 'small-caps ' : ''}${
    isBold ? 700 : 400
  } ${size}px ${fontFamily}`;
  return { font, size, isSuper };
}

function roundedRect(ctx: Ctx, x: number, y: number, w: number, h: number, r: number) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawLine(
  ctx: Ctx,
  line: TypesetPageLine,
  originX: number,
  originY: number,
  theme: ReaderTheme,
  isHighlighted: boolean,
  spokenRange: CharRange | null,
  savedHighlights: HighlightItem[]
) {
  const overlapping = savedHighlights.filter(
    (h) => h.location < line.charEnd && h.location + h.length > line.charStart
  );
  const lineSpoken =
    spokenRange &&
    spokenRange.location < line.charEnd &&
    spokenRange.location + spokenRange.length > line.charStart
      ? spokenRange
      : null;

  ctx.save();
  ctx.translate(originX + line.x, originY + line.y);
  if (line.scaleX) ctx.scale(line.scaleX, 1);
  ctx.textBaseline = 'alphabetic';
  // Justification is extra space after each word. The canvas's own `wordSpacing` isn't dependable
  // (Chrome ignores it for some font and ordering combinations), so the extra is added by hand:
  // each word is placed at its natural position plus the spacing owed for the spaces before it.
  ctx.wordSpacing = '0px';
  const extraPerSpace = line.wordSpacing;
  const countSpaces = (text: string) => {
    let count = 0;
    for (let i = 0; i < text.length; i++) if (text.charCodeAt(i) === 32) count++;
    return count;
  };
  const setFont = (font: string) => {
    ctx.font = font;
  };
  const fillSpaced = (text: string, x: number, y: number) => {
    if (extraPerSpace === 0 || text.indexOf(' ') === -1) {
      ctx.fillText(text, x, y);
      return;
    }
    let wordStart = 0;
    let spacesBefore = 0;
    for (let i = 0; i <= text.length; i++) {
      if (i < text.length && text.charCodeAt(i) !== 32) continue;
      if (i > wordStart) {
        const natural = wordStart === 0 ? 0 : ctx.measureText(text.slice(0, wordStart)).width;
        ctx.fillText(text.slice(wordStart, i), x + natural + spacesBefore * extraPerSpace, y);
      }
      spacesBefore++;
      wordStart = i + 1;
    }
  };

  // The DOM line box is `line.height` tall with the line's own font; its baseline sits where the
  // font's ascent and descent are centred in that box.
  setFont(`400 ${line.fontSize}px ${line.fontFamily}`);
  const lineMetrics = ctx.measureText('Hg');
  // Browsers lay lines out with the ascent and descent rounded to whole pixels and the space above
  // rounded down, so the same rounding here keeps the text from shifting when a turn starts.
  const ascent = Math.round(lineMetrics.fontBoundingBoxAscent ?? line.fontSize * 0.8);
  const descent = Math.round(lineMetrics.fontBoundingBoxDescent ?? line.fontSize * 0.2);
  const baseline = Math.floor((line.height - (ascent + descent)) / 2) + ascent;

  // First pass: measure every piece, so backgrounds can be drawn beneath the text.
  type Piece = {
    text: string;
    font: string;
    x: number;
    width: number;
    y: number;
    color: string;
    link: boolean;
    highlight: HighlightItem | null;
    isSpoken: boolean;
    ascent: number;
    descent: number;
  };
  const pieces: Piece[] = [];
  let cursorX = 0;
  let segCursor = line.charStart;
  for (const seg of line.segments) {
    const segStart = segCursor;
    segCursor += seg.text.length;
    const { font, isSuper } = segmentFont(seg.inline, seg.isDisplay, seg.fontSize, seg.fontFamily);
    setFont(font);
    const color = seg.link ? theme.accent : line.isMuted ? theme.mutedText : theme.text;
    const y = isSuper ? baseline - line.fontSize * 0.34 : baseline;
    const parts = seg.link
      ? [{ text: seg.text, highlight: null, isSpoken: false }]
      : splitTextByHighlights(seg.text, segStart, overlapping, lineSpoken);
    for (const part of parts) {
      const m = ctx.measureText(part.text);
      const width = m.width + countSpaces(part.text) * extraPerSpace;
      pieces.push({
        text: part.text,
        font,
        x: cursorX,
        width,
        y,
        color,
        link: Boolean(seg.link),
        highlight: part.highlight,
        isSpoken: part.isSpoken,
        ascent: m.fontBoundingBoxAscent ?? seg.fontSize * 0.8,
        descent: m.fontBoundingBoxDescent ?? seg.fontSize * 0.2,
      });
      cursorX += width;
    }
  }

  if (isHighlighted) {
    ctx.fillStyle = theme.highlight;
    roundedRect(ctx, -3, 0, cursorX + 6, line.height, 4);
    ctx.fill();
  }

  for (const piece of pieces) {
    if (!piece.highlight && !piece.isSpoken) continue;
    const top = piece.y - piece.ascent - 1;
    const height = piece.ascent + piece.descent + 2;
    ctx.fillStyle = piece.highlight ? HIGHLIGHT_FILL : `${theme.accent}24`;
    roundedRect(ctx, piece.x, top, piece.width, height, 3);
    ctx.fill();
    if (piece.isSpoken) {
      ctx.fillStyle = theme.accent;
      ctx.fillRect(piece.x, top + height, piece.width, 2.5);
    } else if (piece.highlight?.note) {
      ctx.save();
      ctx.strokeStyle = 'rgba(180, 130, 0, 0.85)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([1.5, 2.5]);
      ctx.beginPath();
      ctx.moveTo(piece.x, top + height + 0.75);
      ctx.lineTo(piece.x + piece.width, top + height + 0.75);
      ctx.stroke();
      ctx.restore();
    }
  }

  for (const piece of pieces) {
    setFont(piece.font);
    ctx.fillStyle = piece.color;
    fillSpaced(piece.text, piece.x, piece.y);
    if (piece.link) {
      ctx.fillStyle = `${theme.accent}66`;
      ctx.fillRect(piece.x, piece.y + 3, piece.width, 1);
    }
  }
  ctx.restore();
}

function drawCentredLabel(
  ctx: Ctx,
  text: string,
  font: string,
  color: string,
  centreX: number,
  centreY: number,
  maxWidth: number,
  letterSpacing?: string
) {
  if (!text) return;
  ctx.save();
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  if (letterSpacing) ctx.letterSpacing = letterSpacing;
  // Clip rather than ellipsise: long running headers are rare and this only shows mid-turn.
  ctx.beginPath();
  ctx.rect(centreX - maxWidth / 2, centreY - 20, maxWidth, 40);
  ctx.clip();
  ctx.fillText(text, centreX, centreY);
  ctx.restore();
}

/**
 * Where the page lays out each run of a tabular-figures label, measured from the DOM.
 *
 * The page footer uses `font-variant-numeric: tabular-nums`, which a canvas font can't ask for. In
 * Safari the serif UI font has tabular figures, so the DOM label is wider than the same text drawn on
 * a canvas and the digits would pull together when a turn starts. Each digit is instead drawn centred
 * in the cell the DOM gives it; other runs are drawn whole at the DOM's position.
 */
type LabelRun = { text: string; x: number; width: number; isDigit: boolean };
const tabularLayoutCache = new Map<string, { width: number; runs: LabelRun[] } | null>();

function tabularLabelLayout(text: string, font: string): { width: number; runs: LabelRun[] } | null {
  const key = `${font}|${text}`;
  const cached = tabularLayoutCache.get(key);
  if (cached !== undefined) return cached;
  let result: { width: number; runs: LabelRun[] } | null = null;
  if (typeof document !== 'undefined' && document.body && document.createRange) {
    const span = document.createElement('span');
    span.style.cssText =
      'position:absolute;left:-9999px;top:0;visibility:hidden;white-space:pre;pointer-events:none;' +
      `font:${font};font-variant-numeric:tabular-nums;`;
    span.textContent = text;
    document.body.appendChild(span);
    try {
      const node = span.firstChild;
      const origin = span.getBoundingClientRect();
      if (node && origin.width > 0) {
        const range = document.createRange();
        const runs: LabelRun[] = [];
        const isDigitAt = (i: number) => {
          const c = text.charCodeAt(i);
          return c >= 48 && c <= 57;
        };
        let start = 0;
        while (start < text.length) {
          const isDigit = isDigitAt(start);
          let end = start + 1;
          // Digits are placed one by one; anything else stays together so it keeps its kerning.
          if (!isDigit) while (end < text.length && !isDigitAt(end)) end++;
          range.setStart(node, start);
          range.setEnd(node, end);
          const rect = range.getBoundingClientRect();
          runs.push({ text: text.slice(start, end), x: rect.left - origin.left, width: rect.width, isDigit });
          start = end;
        }
        result = { width: origin.width, runs };
      }
    } catch {
      result = null;
    }
    span.remove();
  }
  if (tabularLayoutCache.size > 400) tabularLayoutCache.clear();
  tabularLayoutCache.set(key, result);
  return result;
}

function drawTabularLabel(
  ctx: Ctx,
  text: string,
  font: string,
  color: string,
  centreX: number,
  centreY: number,
  maxWidth: number
) {
  const layout = text ? tabularLabelLayout(text, font) : null;
  if (!layout) {
    drawCentredLabel(ctx, text, font, color, centreX, centreY, maxWidth);
    return;
  }
  ctx.save();
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  const left = centreX - layout.width / 2;
  for (const run of layout.runs) {
    const inset = run.isDigit ? (run.width - ctx.measureText(run.text).width) / 2 : 0;
    ctx.fillText(run.text, left + run.x + inset, centreY);
  }
  ctx.restore();
}

/** Draws the page into `canvas`, resizing it to the page size at the given scale. */
export function rasterizePage(canvas: HTMLCanvasElement, options: PageRasterOptions): void {
  const { metrics, theme, content, scale } = options;
  const { pageWidth, pageHeight, horizontalPadding, headerHeight, footerHeight } = metrics;
  const pixelWidth = Math.max(1, Math.round(pageWidth * scale));
  const pixelHeight = Math.max(1, Math.round(pageHeight * scale));
  if (canvas.width !== pixelWidth) canvas.width = pixelWidth;
  if (canvas.height !== pixelHeight) canvas.height = pixelHeight;

  const ctx = canvas.getContext('2d') as Ctx | null;
  if (!ctx) return;
  ctx.setTransform(pixelWidth / pageWidth, 0, 0, pixelHeight / pageHeight, 0, 0);
  // Same text settings as the DOM lines.
  ctx.fontKerning = 'normal';
  ctx.textRendering = 'optimizeLegibility';
  ctx.fillStyle = theme.pageBackground;
  ctx.fillRect(0, 0, pageWidth, pageHeight);

  const textWidth = Math.max(pageWidth - horizontalPadding * 2, 120);
  const textHeight = Math.max(pageHeight - headerHeight - footerHeight, 120);

  if (content.type === 'cover') {
    const coverWidth = Math.min(textWidth * 0.8, (textHeight * 0.8) / 1.5);
    const coverHeight = coverWidth * 1.5;
    const x = (pageWidth - coverWidth) / 2;
    const y = (pageHeight - coverHeight) / 2;

    ctx.save();
    ctx.shadowColor = theme.shadow;
    ctx.shadowBlur = 32 * scale;
    ctx.shadowOffsetY = 12 * scale;
    ctx.fillStyle = theme.background;
    roundedRect(ctx, x, y, coverWidth, coverHeight, 6);
    ctx.fill();
    ctx.restore();

    ctx.save();
    roundedRect(ctx, x, y, coverWidth, coverHeight, 6);
    ctx.clip();
    // object-fit: cover
    const image = content.image as { width: number; height: number; naturalWidth?: number; naturalHeight?: number };
    const iw = image.naturalWidth || image.width;
    const ih = image.naturalHeight || image.height;
    if (iw > 0 && ih > 0) {
      const fit = Math.max(coverWidth / iw, coverHeight / ih);
      const dw = iw * fit;
      const dh = ih * fit;
      ctx.drawImage(content.image, x + (coverWidth - dw) / 2, y + (coverHeight - dh) / 2, dw, dh);
    }
    ctx.restore();
  } else if (content.type === 'page') {
    const { page, runningHeader, totalPages } = content;
    const firstLine = page.lines[0];
    const isChapterOpening =
      firstLine && firstLine.kind.type === 'heading' && firstLine.kind.level <= 2;
    drawCentredLabel(
      ctx,
      (isChapterOpening ? '' : page.chapterTitle || runningHeader).toUpperCase(),
      `400 11px ${UI_SERIF}`,
      theme.mutedText,
      pageWidth / 2,
      headerHeight / 2,
      textWidth,
      '0.06em'
    );

    const savedHighlights = options.savedHighlights ?? [];
    const highlightCharOffset = options.highlightCharOffset ?? null;
    for (const line of page.lines) {
      const isHighlighted =
        highlightCharOffset !== null &&
        highlightCharOffset >= line.charStart &&
        highlightCharOffset <= line.charEnd;
      drawLine(
        ctx,
        line,
        horizontalPadding,
        headerHeight,
        theme,
        isHighlighted,
        options.spokenRange ?? null,
        savedHighlights
      );
    }

    drawTabularLabel(
      ctx,
      totalPages ? `${page.pageNumber} of ${totalPages}` : `${page.pageNumber}`,
      `400 12px ${UI_SERIF}`,
      theme.mutedText,
      pageWidth / 2,
      headerHeight + textHeight + footerHeight / 2,
      textWidth
    );
  }

  if (options.spineEdge) {
    // Half of the DOM's 28px gutter gradient (transparent → shadow → transparent across the spine).
    const gradient =
      options.spineEdge === 'right'
        ? ctx.createLinearGradient(pageWidth - 14, 0, pageWidth, 0)
        : ctx.createLinearGradient(14, 0, 0, 0);
    gradient.addColorStop(0, 'rgba(0, 0, 0, 0)');
    gradient.addColorStop(1, theme.shadow);
    ctx.fillStyle = gradient;
    ctx.fillRect(options.spineEdge === 'right' ? pageWidth - 14 : 0, 0, 14, pageHeight);
  }
}
