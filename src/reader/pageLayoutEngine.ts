import { computeBreakTiePenalties } from './breakTies';
import { breakParagraphLines, TextMeasurer } from './paragraphBreaker';
import { ReaderBlock, ReaderBlockKind, ReaderDocument, ReaderInline, ReaderRun } from './readerDocument';
import {
  doesHyphenate,
  getDisplayFontCssFamily,
  getFontCssFamily,
  getPointSize,
  LINE_SPACING_MULTIPLIERS,
  ReaderSettings,
} from './readerSettings';

/**
 * Direct TypeScript port of iOS `Misc/PageLayoutEngine.swift` + `Misc/ReaderStyle.swift`:
 * - Paragraph-after-paragraph 1.5em indent (no inter-paragraph gap)
 * - Optical hanging punctuation (0.7x left/right margin hang)
 * - Exact pixel-accurate justification via Canvas text metrics + Knuth–Plass line breaks
 * - Widow/orphan protection, heading keep-with-next (2 lines), chapter page breaks,
 *   consecutive title-heading grouping, and section-break bottom-quarter guard.
 */

export interface StyledLineSegment {
  text: string;
  inline: number;
  link?: string;
  fontSize: number;
  fontFamily: string;
  isDisplay: boolean;
}

export interface TypesetPageLine {
  x: number;
  y: number;
  height: number;
  fontSize: number;
  fontFamily: string;
  isDisplay: boolean;
  isMuted: boolean;
  segments: StyledLineSegment[];
  hyphenated: boolean;
  wordSpacing: number;
  scaleX?: number;
  charStart: number;
  charEnd: number;
  kind: ReaderBlockKind;
}

export interface TypesetPage {
  pageNumber: number;
  charStart: number;
  charEnd: number;
  chapterTitle: string | null;
  lines: TypesetPageLine[];
}

interface ParagraphMetrics {
  alignment: 'left' | 'center' | 'justified';
  firstLineIndent: number;
  headIndent: number;
  tailIndent: number;
  spacingBefore: number;
  spacingAfter: number;
  lineHeightMultiple: number;
  hyphenates: boolean;
  fontSize: number;
  isDisplay: boolean;
  baseInline: number;
  isMuted: boolean;
}

interface LayoutEntry {
  x: number;
  y: number;
  height: number;
  fontSize: number;
  fontFamily: string;
  isDisplay: boolean;
  isMuted: boolean;
  segments: StyledLineSegment[];
  hyphenated: boolean;
  wordSpacing: number;
  scaleX?: number;
  charStart: number;
  charEnd: number;
  lineIndex: number;
  lineCount: number;
  spacingBefore: number;
  spacingAfter: number;
  kind: ReaderBlockKind;
  startsChapter: boolean;
  headingText: string | null;
}

const OPENING_PUNCTUATION = new Set(['\u201C', '\u2018', '"', "'", '(', '[']);
const CLOSING_PUNCTUATION = new Set([
  '.', ',', ';', ':', '-', '\u201D', '\u2019', '"', "'", ')', ']', '!', '?',
]);

const MONO_FAMILY = 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace';

function buildCanvasFontString(
  inline: number,
  fontSize: number,
  fontFamily: string,
  isDisplay: boolean
): string {
  const effectiveSize = (inline & ReaderInline.SUPERSCRIPT) !== 0 ? Math.round(fontSize * 0.7) : fontSize;
  const italic = (inline & ReaderInline.ITALIC) !== 0 ? 'italic ' : '';
  const bold =
    (inline & ReaderInline.BOLD) !== 0 || (isDisplay && (inline & ReaderInline.ITALIC) === 0)
      ? '700 '
      : '400 ';
  const family = (inline & ReaderInline.MONOSPACED) !== 0 ? MONO_FAMILY : fontFamily;
  return `${italic}${bold}${effectiveSize}px ${family}`;
}

/** Shared offscreen Canvas context for fast, font-accurate text measurement. */
let sharedMeasureCtx: CanvasRenderingContext2D | null = null;
let sharedMeasureCtxInitialized = false;
function getMeasureContext(): CanvasRenderingContext2D | null {
  if (typeof document === 'undefined') return null;
  if (!sharedMeasureCtxInitialized) {
    sharedMeasureCtxInitialized = true;
    try {
      const canvas = document.createElement('canvas');
      sharedMeasureCtx = canvas.getContext('2d');
    } catch {
      sharedMeasureCtx = null;
    }
  }
  return sharedMeasureCtx;
}

function measureCanvasText(text: string, font: string, fallbackSize: number): number {
  const ctx = getMeasureContext();
  if (!ctx) {
    return text.length * fallbackSize * 0.48;
  }
  ctx.font = font;
  return ctx.measureText(text).width;
}

interface FlatParagraph {
  text: string;
  runs: { start: number; end: number; inline: number; link?: string }[];
  charStart: number;
}

function splitBlockIntoParagraphs(block: ReaderBlock): FlatParagraph[] {
  // Verse blocks use `\n` between lines so each line gets hanging indent; other blocks are 1 paragraph.
  if (!block.text.includes('\n')) {
    const runs: FlatParagraph['runs'] = [];
    let cursor = 0;
    for (const r of block.runs) {
      runs.push({ start: cursor, end: cursor + r.text.length, inline: r.inline, link: r.link });
      cursor += r.text.length;
    }
    return [{ text: block.text, runs, charStart: block.charStart }];
  }

  const out: FlatParagraph[] = [];
  let pText = '';
  let pRuns: FlatParagraph['runs'] = [];
  let pCharStart = block.charStart;
  let globalCursor = block.charStart;

  for (const r of block.runs) {
    const parts = r.text.split('\n');
    for (let i = 0; i < parts.length; i++) {
      if (i > 0) {
        out.push({ text: pText, runs: pRuns, charStart: pCharStart });
        globalCursor += 1;
        pText = '';
        pRuns = [];
        pCharStart = globalCursor;
      }
      const part = parts[i];
      if (part.length > 0) {
        const start = pText.length;
        pText += part;
        pRuns.push({ start, end: pText.length, inline: r.inline, link: r.link });
        globalCursor += part.length;
      }
    }
  }
  out.push({ text: pText, runs: pRuns, charStart: pCharStart });
  return out;
}

class CanvasParagraphMeasurer implements TextMeasurer {
  private readonly text: string;
  private readonly runs: FlatParagraph['runs'];
  private readonly metrics: ParagraphMetrics;
  private readonly bodyFamily: string;
  private readonly displayFamily: string;
  private readonly hyphenCache = new Map<string, number>();

  constructor(
    text: string,
    runs: FlatParagraph['runs'],
    metrics: ParagraphMetrics,
    bodyFamily: string,
    displayFamily: string
  ) {
    this.text = text;
    this.runs = runs;
    this.metrics = metrics;
    this.bodyFamily = bodyFamily;
    this.displayFamily = displayFamily;
  }

  private fontFor(inline: number): string {
    const combined = inline | this.metrics.baseInline;
    const family = this.metrics.isDisplay ? this.displayFamily : this.bodyFamily;
    return buildCanvasFontString(combined, this.metrics.fontSize, family, this.metrics.isDisplay);
  }

  private inlineAt(index: number): number {
    for (let i = 0; i < this.runs.length; i++) {
      const r = this.runs[i];
      if (index >= r.start && index < r.end) return r.inline;
    }
    return ReaderInline.NONE;
  }

  width(start: number, end: number): number {
    if (end <= start) return 0;
    // Fast path: single run covers the slice
    if (this.runs.length <= 1) {
      const inline = this.runs[0]?.inline ?? ReaderInline.NONE;
      const font = this.fontFor(inline);
      return measureCanvasText(this.text.slice(start, end), font, this.metrics.fontSize);
    }

    let total = 0;
    for (let i = 0; i < this.runs.length; i++) {
      const r = this.runs[i];
      if (r.end <= start) continue;
      if (r.start >= end) break;
      const s = Math.max(start, r.start);
      const e = Math.min(end, r.end);
      if (e > s) {
        total += measureCanvasText(this.text.slice(s, e), this.fontFor(r.inline), this.metrics.fontSize);
      }
    }
    return total;
  }

  hyphenWidth(at: number): number {
    const clamped = Math.max(0, Math.min(at, Math.max(this.text.length - 1, 0)));
    const font = this.fontFor(this.inlineAt(clamped));
    const cached = this.hyphenCache.get(font);
    if (cached !== undefined) return cached;
    const w = measureCanvasText('-', font, this.metrics.fontSize);
    this.hyphenCache.set(font, w);
    return w;
  }
}

function sliceSegments(
  paragraph: FlatParagraph,
  start: number,
  end: number,
  hyphenated: boolean,
  metrics: ParagraphMetrics,
  bodyFamily: string,
  displayFamily: string
): StyledLineSegment[] {
  const family = metrics.isDisplay ? displayFamily : bodyFamily;
  const out: StyledLineSegment[] = [];

  for (const r of paragraph.runs) {
    if (r.end <= start) continue;
    if (r.start >= end) break;
    const s = Math.max(start, r.start);
    const e = Math.min(end, r.end);
    if (e <= s) continue;
    const inline = r.inline | metrics.baseInline;
    out.push({
      text: paragraph.text.slice(s, e),
      inline,
      link: r.link,
      fontSize: metrics.fontSize,
      fontFamily: (inline & ReaderInline.MONOSPACED) !== 0 ? MONO_FAMILY : family,
      isDisplay: metrics.isDisplay,
    });
  }

  if (hyphenated && out.length > 0) {
    out[out.length - 1] = {
      ...out[out.length - 1],
      text: out[out.length - 1].text + '-',
    };
  }
  return out;
}

function paragraphStyleMetrics(
  kind: ReaderBlockKind,
  isFirst: boolean,
  isLast: boolean,
  previousKind: ReaderBlockKind | null,
  settings: ReaderSettings
): ParagraphMetrics {
  const size = getPointSize(settings);
  const em = size;
  const lineMultiple = LINE_SPACING_MULTIPLIERS[settings.lineSpacing];
  const bodyAlign: 'left' | 'justified' = settings.justified ? 'justified' : 'left';
  const bodyHyphenates = doesHyphenate(settings);

  switch (kind.type) {
    case 'paragraph':
      return {
        alignment: bodyAlign,
        firstLineIndent: previousKind?.type === 'paragraph' ? Math.round(em * 1.5) : 0,
        headIndent: 0,
        tailIndent: 0,
        spacingBefore: 0,
        spacingAfter: 0,
        lineHeightMultiple: lineMultiple,
        hyphenates: bodyHyphenates,
        fontSize: size,
        isDisplay: false,
        baseInline: ReaderInline.NONE,
        isMuted: false,
      };
    case 'heading': {
      const level = kind.level;
      const fontSize =
        level === 1
          ? Math.round(size * 1.6)
          : level === 2
          ? Math.round(size * 1.35)
          : level === 3
          ? Math.round(size * 1.1)
          : size;
      return {
        alignment: level <= 2 ? 'center' : 'left',
        firstLineIndent: 0,
        headIndent: 0,
        tailIndent: 0,
        spacingBefore: isFirst ? Math.round(em * (level <= 2 ? 2.5 : 1.5)) : 0,
        spacingAfter: isLast ? Math.round(em * (level <= 2 ? 1.25 : 0.6)) : 0,
        lineHeightMultiple: 1.0,
        hyphenates: false,
        fontSize,
        isDisplay: level <= 2,
        baseInline: level >= 3 ? ReaderInline.BOLD : ReaderInline.NONE,
        isMuted: false,
      };
    }
    case 'blockQuote':
      return {
        alignment: bodyAlign,
        firstLineIndent: Math.round(em * 1.5),
        headIndent: Math.round(em * 1.5),
        tailIndent: Math.round(em * 1.5),
        spacingBefore: isFirst ? Math.round(em * 0.6) : 0,
        spacingAfter: isLast ? Math.round(em * 0.6) : 0,
        lineHeightMultiple: lineMultiple,
        hyphenates: bodyHyphenates,
        fontSize: Math.round(size * 0.92),
        isDisplay: false,
        baseInline: ReaderInline.NONE,
        isMuted: false,
      };
    case 'verse':
      return {
        alignment: 'left',
        firstLineIndent: Math.round(em * 1.5),
        headIndent: Math.round(em * 3.0),
        tailIndent: 0,
        spacingBefore: isFirst ? Math.round(em * 0.6) : 0,
        spacingAfter: isLast ? Math.round(em * 0.6) : 0,
        lineHeightMultiple: lineMultiple,
        hyphenates: false,
        fontSize: size,
        isDisplay: false,
        baseInline: ReaderInline.NONE,
        isMuted: false,
      };
    case 'listItem': {
      const indent = Math.round(em * 1.5);
      return {
        alignment: bodyAlign,
        firstLineIndent: 0,
        headIndent: indent,
        tailIndent: 0,
        spacingBefore: isFirst && previousKind?.type !== 'listItem' ? Math.round(em * 0.5) : 0,
        spacingAfter: Math.round(em * 0.3),
        lineHeightMultiple: lineMultiple,
        hyphenates: bodyHyphenates,
        fontSize: size,
        isDisplay: false,
        baseInline: ReaderInline.NONE,
        isMuted: false,
      };
    }
    case 'preformatted':
      return {
        alignment: 'left',
        firstLineIndent: 0,
        headIndent: 0,
        tailIndent: 0,
        spacingBefore: isFirst ? Math.round(em * 0.6) : 0,
        spacingAfter: isLast ? Math.round(em * 0.6) : 0,
        lineHeightMultiple: lineMultiple,
        hyphenates: false,
        fontSize: Math.round(size * 0.82),
        isDisplay: false,
        baseInline: ReaderInline.MONOSPACED,
        isMuted: false,
      };
    case 'footnote':
      return {
        alignment: bodyAlign,
        firstLineIndent: 0,
        headIndent: 0,
        tailIndent: 0,
        spacingBefore: isFirst ? Math.round(em * 0.5) : 0,
        spacingAfter: isLast ? Math.round(em * 0.75) : 0,
        lineHeightMultiple: lineMultiple,
        hyphenates: bodyHyphenates,
        fontSize: Math.round(size * 0.82),
        isDisplay: false,
        baseInline: ReaderInline.NONE,
        isMuted: true,
      };
    case 'sectionBreak':
      return {
        alignment: 'center',
        firstLineIndent: 0,
        headIndent: 0,
        tailIndent: 0,
        spacingBefore: Math.round(em),
        spacingAfter: Math.round(em),
        lineHeightMultiple: lineMultiple,
        hyphenates: false,
        fontSize: size,
        isDisplay: false,
        baseInline: ReaderInline.NONE,
        isMuted: true,
      };
  }
}

function layoutBlockEntries(
  block: ReaderBlock,
  previousKind: ReaderBlockKind | null,
  pageWidth: number,
  settings: ReaderSettings,
  bodyFamily: string,
  displayFamily: string
): LayoutEntry[] {
  const paragraphs = splitBlockIntoParagraphs(block);
  const allEntries: LayoutEntry[] = [];

  for (let pIdx = 0; pIdx < paragraphs.length; pIdx++) {
    const para = paragraphs[pIdx];
    const metrics = paragraphStyleMetrics(
      block.kind,
      pIdx === 0,
      pIdx === paragraphs.length - 1,
      previousKind,
      settings
    );
    const lineHeight = Math.ceil(metrics.fontSize * 1.32 * metrics.lineHeightMultiple);
    const headingText =
      block.kind.type === 'heading'
        ? para.text.replace(/\u2028/g, ' ').replace(/\s+/g, ' ').trim()
        : null;

    if (para.text.length === 0) {
      allEntries.push({
        x: 0,
        y: 0,
        height: lineHeight,
        fontSize: metrics.fontSize,
        fontFamily: metrics.isDisplay ? displayFamily : bodyFamily,
        isDisplay: metrics.isDisplay,
        isMuted: metrics.isMuted,
        segments: [],
        hyphenated: false,
        wordSpacing: 0,
        charStart: para.charStart,
        charEnd: para.charStart,
        lineIndex: 0,
        lineCount: 1,
        spacingBefore: metrics.spacingBefore,
        spacingAfter: metrics.spacingAfter,
        kind: block.kind,
        startsChapter: block.startsChapter && pIdx === 0,
        headingText,
      });
      continue;
    }

    const measurer = new CanvasParagraphMeasurer(
      para.text,
      para.runs,
      metrics,
      bodyFamily,
      displayFamily
    );
    const firstLineWidth = Math.max(pageWidth - metrics.firstLineIndent - metrics.tailIndent, 24);
    const lineWidth = Math.max(pageWidth - metrics.headIndent - metrics.tailIndent, 24);

    const broken = breakParagraphLines(para.text, measurer, {
      justified: metrics.alignment === 'justified',
      hyphenates: metrics.hyphenates,
      firstLineWidth,
      lineWidth,
      spacePenalties: computeBreakTiePenalties(para.text),
    });

    for (let i = 0; i < broken.length; i++) {
      const bl = broken[i];
      const indent = i === 0 ? metrics.firstLineIndent : metrics.headIndent;
      const available = i === 0 ? firstLineWidth : lineWidth;
      const lineStr = para.text.slice(bl.start, bl.end);
      const naturalWidth =
        measurer.width(bl.start, bl.end) + (bl.hyphenated ? measurer.hyphenWidth(bl.end - 1) : 0);

      // Optical hanging punctuation: 0.7x margin hang on opening quotes & closing stops
      let leftHang = 0;
      let rightHang = 0;
      if (lineStr.length > 0 && metrics.alignment !== 'center') {
        if (OPENING_PUNCTUATION.has(lineStr[0])) {
          leftHang = measurer.width(bl.start, bl.start + 1) * 0.7;
        }
        const lastChar = bl.hyphenated ? '-' : lineStr[lineStr.length - 1];
        if (metrics.alignment === 'justified' && bl.isJustified && CLOSING_PUNCTUATION.has(lastChar)) {
          const lastW = bl.hyphenated
            ? measurer.hyphenWidth(bl.end - 1)
            : measurer.width(bl.end - 1, bl.end);
          rightHang = lastW * 0.7;
        }
      }

      // Compute exact wordSpacing so justified lines reach `available + leftHang + rightHang`
      let wordSpacing = 0;
      if (bl.isJustified && lineStr.length > 0) {
        let spaceCount = 0;
        for (let c = 0; c < lineStr.length; c++) {
          if (lineStr[c] === ' ') spaceCount++;
        }
        if (spaceCount > 0) {
          const targetWidth = available + leftHang + rightHang;
          const delta = targetWidth - naturalWidth;
          // Clamp extreme word spacing if a rare fallback line is overly sparse
          const perSpace = delta / spaceCount;
          if (perSpace > -metrics.fontSize * 0.25 && perSpace < metrics.fontSize * 1.2) {
            wordSpacing = perSpace;
          }
        }
      }

      let scaleX: number | undefined;
      let drawnWidth = naturalWidth;
      if (block.kind.type === 'preformatted' && naturalWidth > available && naturalWidth > 0) {
        scaleX = available / naturalWidth;
        drawnWidth = available;
      }

      let x = indent - leftHang;
      if (metrics.alignment === 'center') {
        x = indent + Math.max((available - drawnWidth) / 2, 0);
      }

      const segments = sliceSegments(
        para,
        bl.start,
        bl.end,
        bl.hyphenated,
        metrics,
        bodyFamily,
        displayFamily
      );

      allEntries.push({
        x: Math.round(x * 10) / 10,
        y: 0,
        height: lineHeight,
        fontSize: metrics.fontSize,
        fontFamily: metrics.isDisplay ? displayFamily : bodyFamily,
        isDisplay: metrics.isDisplay,
        isMuted: metrics.isMuted,
        segments,
        hyphenated: bl.hyphenated,
        wordSpacing,
        scaleX,
        charStart: para.charStart + bl.start,
        charEnd: para.charStart + bl.end,
        lineIndex: i,
        lineCount: broken.length,
        spacingBefore: i === 0 ? metrics.spacingBefore : 0,
        spacingAfter: i === broken.length - 1 ? metrics.spacingAfter : 0,
        kind: block.kind,
        startsChapter: block.startsChapter && pIdx === 0 && i === 0,
        headingText: i === 0 ? headingText : null,
      });
    }
  }

  return allEntries;
}

/**
 * Progressively lays out `doc` into `TypesetPage[]` using our exact iOS pagination rules,
 * yielding to the browser event loop every ~12 ms so initial pages appear instantaneously.
 */
export async function paginateDocumentAsync(
  doc: ReaderDocument,
  pageSize: { width: number; height: number },
  settings: ReaderSettings,
  isCancelled: () => boolean,
  onProgress: (pages: TypesetPage[], isComplete: boolean) => void
): Promise<TypesetPage[]> {
  const bodyFamily = getFontCssFamily(settings.font);
  const displayFamily = getDisplayFontCssFamily();

  const pages: TypesetPage[] = [];
  let current: LayoutEntry[] = [];
  let y = 0;
  let chapterTitle: string | null = null;
  let pageChapterTitle: string | null = null;
  let lastProgressCount = 0;

  const makePage = (entries: LayoutEntry[], header: string | null, pageNum: number): TypesetPage => {
    const charStart = entries[0]?.charStart ?? 0;
    const charEnd = entries[entries.length - 1]?.charEnd ?? charStart;
    return {
      pageNumber: pageNum,
      charStart,
      charEnd,
      chapterTitle: header,
      lines: entries.map((e) => ({
        x: e.x,
        y: e.y,
        height: e.height,
        fontSize: e.fontSize,
        fontFamily: e.fontFamily,
        isDisplay: e.isDisplay,
        isMuted: e.isMuted,
        segments: e.segments,
        hyphenated: e.hyphenated,
        wordSpacing: e.wordSpacing,
        scaleX: e.scaleX,
        charStart: e.charStart,
        charEnd: e.charEnd,
        kind: e.kind,
      })),
    };
  };

  const flush = () => {
    if (current.length === 0) return;
    pages.push(makePage(current, pageChapterTitle, pages.length + 1));
    current = [];
    y = 0;
    pageChapterTitle = chapterTitle;
    if (pages.length === 2 || pages.length - lastProgressCount >= 16) {
      lastProgressCount = pages.length;
      onProgress(pages.slice(), false);
    }
  };

  const place = (entry: LayoutEntry, spacing: number) => {
    current.push({ ...entry, y: y + spacing });
    y += spacing + entry.height;
    if (entry.lineIndex === entry.lineCount - 1) {
      y += entry.spacingAfter;
    }
  };

  const pending: LayoutEntry[] = [];
  let blockCursor = 0;
  let previousKind: ReaderBlockKind | null = null;
  let lastYield = typeof performance !== 'undefined' ? performance.now() : Date.now();

  while (blockCursor < doc.blocks.length || pending.length > 0) {
    if (isCancelled()) return pages;

    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (now - lastYield > 14) {
      await new Promise<void>((resolve) => setTimeout(resolve, 0));
      if (isCancelled()) return pages;
      lastYield = typeof performance !== 'undefined' ? performance.now() : Date.now();
    }

    while (pending.length < 4 && blockCursor < doc.blocks.length) {
      const block = doc.blocks[blockCursor];
      const entries = layoutBlockEntries(
        block,
        previousKind,
        pageSize.width,
        settings,
        bodyFamily,
        displayFamily
      );
      for (const e of entries) pending.push(e);
      previousKind = block.kind;
      blockCursor++;
    }

    if (pending.length === 0) break;
    const entry = pending.shift()!;

    // Consecutive title headings stay together on one page; chapter openings start fresh pages
    if (entry.startsChapter && entry.lineIndex === 0) {
      const allCurrentHeadings =
        current.length > 0 && current.every((line) => line.kind.type === 'heading');
      if (allCurrentHeadings) {
        if (entry.headingText) {
          const lastHeading = current[current.length - 1];
          if (
            entry.kind.type === 'heading' &&
            lastHeading.kind.type === 'heading' &&
            entry.kind.level === lastHeading.kind.level &&
            pageChapterTitle
          ) {
            chapterTitle = `${pageChapterTitle} ${entry.headingText}`;
            pageChapterTitle = chapterTitle;
          } else {
            chapterTitle = entry.headingText;
          }
        }
      } else {
        flush();
        if (entry.headingText) {
          chapterTitle = entry.headingText;
          pageChapterTitle = entry.headingText;
        }
      }
    } else if (
      entry.lineIndex === 0 &&
      entry.kind.type === 'heading' &&
      entry.kind.level <= 2 &&
      entry.headingText
    ) {
      chapterTitle = entry.headingText;
      if (current.length === 0) pageChapterTitle = entry.headingText;
    }

    const spacing = current.length === 0 ? 0 : entry.spacingBefore;
    let needed = spacing + entry.height;

    if (current.length > 0 && entry.lineIndex === 0) {
      if (entry.kind.type === 'heading') {
        // Keep heading with at least 2 lines of what follows
        const following = pending.slice(0, 2);
        const followHeight =
          following.reduce((acc, item) => acc + item.height, 0) +
          (following[0]?.spacingBefore ?? 0);
        needed += followHeight;
      } else if (entry.lineCount >= 2 && pending.length > 0) {
        // Orphan protection: never leave paragraph's first line alone at bottom
        needed += pending[0].height;
      } else if (entry.kind.type === 'sectionBreak' && y > pageSize.height * 0.75) {
        needed = Number.MAX_VALUE;
      }
    }

    if (y + needed > pageSize.height && current.length > 0) {
      // Widow protection: carry penultimate line when last line of >= 4-line paragraph would sit alone
      let carried: LayoutEntry | null = null;
      if (
        entry.lineIndex === entry.lineCount - 1 &&
        entry.lineCount >= 4 &&
        current.length > 1
      ) {
        const last = current[current.length - 1];
        if (last.charStart < entry.charStart && last.lineIndex === entry.lineIndex - 1) {
          carried = current.pop()!;
        }
      }
      flush();
      if (carried) place(carried, 0);
      place(entry, current.length === 0 ? 0 : entry.spacingBefore);
    } else {
      place(entry, spacing);
    }
  }

  flush();

  // Make each page's charEnd reach the next page's charStart
  for (let i = 0; i < pages.length; i++) {
    const start = i === 0 ? 0 : pages[i].charStart;
    const end = i + 1 < pages.length ? pages[i + 1].charStart : doc.totalChars;
    pages[i].charStart = start;
    pages[i].charEnd = Math.max(end, start);
  }

  onProgress(pages, true);
  return pages;
}

/**
 * Synchronous single-column layout for Scroll mode (reuses exact Knuth–Plass line breaks & hanging punctuation).
 */
export function layoutDocumentForScroll(
  doc: ReaderDocument,
  columnWidth: number,
  settings: ReaderSettings
): { totalHeight: number; lines: TypesetPageLine[] } {
  const bodyFamily = getFontCssFamily(settings.font);
  const displayFamily = getDisplayFontCssFamily();
  const lines: TypesetPageLine[] = [];
  let y = 0;
  let previousKind: ReaderBlockKind | null = null;

  for (const block of doc.blocks) {
    const entries = layoutBlockEntries(
      block,
      previousKind,
      columnWidth,
      settings,
      bodyFamily,
      displayFamily
    );
    for (const entry of entries) {
      const spacing = lines.length === 0 ? 0 : entry.spacingBefore;
      lines.push({
        x: entry.x,
        y: y + spacing,
        height: entry.height,
        fontSize: entry.fontSize,
        fontFamily: entry.fontFamily,
        isDisplay: entry.isDisplay,
        isMuted: entry.isMuted,
        segments: entry.segments,
        hyphenated: entry.hyphenated,
        wordSpacing: entry.wordSpacing,
        scaleX: entry.scaleX,
        charStart: entry.charStart,
        charEnd: entry.charEnd,
        kind: entry.kind,
      });
      y += spacing + entry.height;
      if (entry.lineIndex === entry.lineCount - 1) {
        y += entry.spacingAfter;
      }
    }
    previousKind = block.kind;
  }

  return { totalHeight: y, lines };
}
