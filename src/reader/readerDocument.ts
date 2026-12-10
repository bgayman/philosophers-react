/**
 * Direct TypeScript port of iOS `Misc/ReaderDocument.swift`.
 * Parses Project Gutenberg HTML or plain text into semantic blocks and inline runs,
 * strips Gutenberg license boilerplate, and supports lossless printed page-number hiding.
 */

export type ReaderBlockKind =
  | { type: 'heading'; level: number }
  | { type: 'paragraph' }
  | { type: 'blockQuote' }
  | { type: 'verse' }
  | { type: 'listItem' }
  | { type: 'preformatted' }
  | { type: 'footnote' }
  | { type: 'sectionBreak' };

export const ReaderInline = {
  NONE: 0,
  ITALIC: 1 << 0,
  BOLD: 1 << 1,
  SMALL_CAPS: 1 << 2,
  SUPERSCRIPT: 1 << 3,
  MONOSPACED: 1 << 4,
} as const;

export interface ReaderRun {
  text: string;
  inline: number;
  link?: string;
  isPageNumber?: boolean;
}

export interface ReaderBlock {
  id: number;
  kind: ReaderBlockKind;
  startsChapter: boolean;
  runs: ReaderRun[];
  text: string;
  charStart: number;
  charEnd: number;
  anchors: string[];
}

export interface ReaderChapter {
  title: string;
  level: number;
  charOffset: number;
  blockIndex: number;
}

export interface ReaderDocument {
  blocks: ReaderBlock[];
  totalChars: number;
  hasPageNumbers: boolean;
  chapters: ReaderChapter[];
  anchorToChar: Record<string, number>;
}

const BLOCK_TAGS = new Set([
  'p', 'div', 'section', 'article', 'header', 'footer', 'main', 'aside',
  'blockquote', 'pre', 'ul', 'ol', 'li', 'dl', 'dt', 'dd', 'table', 'tbody',
  'thead', 'tfoot', 'tr', 'figure', 'figcaption', 'center', 'body', 'html',
  'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'hr', 'address', 'nav',
]);

const PAGE_NUMBER_CLASSES = new Set(['pagenum', 'pageno', 'pagenumber', 'tei-pb']);

const IGNORED_TAGS = new Set([
  'script', 'style', 'head', 'title', 'meta', 'link', 'noscript',
  'img', 'svg', 'math', 'iframe', 'button', 'form', 'input', 'map',
]);

const PAGE_NUMBER_REGEX = /\[[Pp][Gg]\.?\s?[0-9ivxlcdmIVXLCDM]+\]/g;

interface WalkContext {
  kind: ReaderBlockKind;
  inline: number;
  link?: string;
  preservesWhitespace: boolean;
  listDepth: number;
  isPageNumber: boolean;
}

interface RawBlock {
  kind: ReaderBlockKind;
  startsChapter: boolean;
  runs: ReaderRun[];
  anchors: string[];
}

class BuilderState {
  blocks: RawBlock[] = [];
  currentKind: ReaderBlockKind | null = null;
  currentRuns: ReaderRun[] = [];
  currentAnchors: string[] = [];
  nextStartsChapter = false;
  endsWithSpace = true;
  pendingAnchors: string[] = [];

  beginBlock(kind: ReaderBlockKind): void {
    this.endBlock();
    this.currentKind = kind;
    this.currentRuns = [];
    this.currentAnchors = [];
    this.endsWithSpace = true;
  }

  endBlock(): void {
    if (!this.currentKind) return;
    const kind = this.currentKind;
    this.currentKind = null;

    // Trim trailing spaces / line breaks from the last run(s)
    while (this.currentRuns.length > 0) {
      const last = this.currentRuns[this.currentRuns.length - 1];
      const trimmed = last.text.replace(/[ \u2028\n]+$/, '');
      if (trimmed.length === 0) {
        this.currentRuns.pop();
      } else {
        last.text = trimmed;
        break;
      }
    }

    const hasContent = this.currentRuns.some((r) => r.text.length > 0);
    if (!hasContent && kind.type !== 'sectionBreak') {
      this.currentRuns = [];
      this.currentAnchors = [];
      return;
    }

    if (kind.type === 'sectionBreak') {
      this.currentRuns = [{ text: '\u2042', inline: ReaderInline.NONE }];
    }

    this.blocks.push({
      kind,
      startsChapter: this.nextStartsChapter,
      runs: mergeAdjacentRuns(this.currentRuns),
      anchors: this.currentAnchors,
    });
    this.nextStartsChapter = false;
    this.currentRuns = [];
    this.currentAnchors = [];
    this.endsWithSpace = true;
  }

  append(text: string, context: WalkContext): void {
    if (!text) return;
    if (!this.currentKind) {
      this.beginBlock(context.kind);
    }
    if (this.pendingAnchors.length > 0) {
      this.currentAnchors.push(...this.pendingAnchors);
      this.pendingAnchors = [];
    }
    this.currentRuns.push({
      text,
      inline: context.inline,
      link: context.link,
      isPageNumber: context.isPageNumber || undefined,
    });
    const last = text[text.length - 1];
    this.endsWithSpace = last === ' ' || last === '\u2028' || last === '\n';
  }

  appendLineBreak(): void {
    if (!this.currentKind || this.currentRuns.length === 0) return;
    const ch = this.currentKind.type === 'verse' ? '\n' : '\u2028';
    this.currentRuns.push({ text: ch, inline: ReaderInline.NONE });
    this.endsWithSpace = true;
  }
}

function mergeAdjacentRuns(runs: ReaderRun[]): ReaderRun[] {
  const merged: ReaderRun[] = [];
  for (const run of runs) {
    if (!run.text) continue;
    const prev = merged[merged.length - 1];
    if (
      prev &&
      prev.inline === run.inline &&
      prev.link === run.link &&
      Boolean(prev.isPageNumber) === Boolean(run.isPageNumber)
    ) {
      prev.text += run.text;
    } else {
      merged.push({ ...run });
    }
  }
  return merged;
}

function normalizeHref(href: string): string | undefined {
  const trimmed = href.trim();
  if (!trimmed) return undefined;
  if (trimmed.startsWith('#')) {
    return trimmed;
  }
  const hashIdx = trimmed.indexOf('#');
  if (hashIdx >= 0 && !trimmed.startsWith('http://') && !trimmed.startsWith('https://')) {
    return trimmed.slice(hashIdx);
  }
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return trimmed;
  }
  return undefined;
}

function listMarkerFor(element: Element): string {
  const parent = element.parentElement;
  if (!parent || parent.tagName.toLowerCase() !== 'ol') {
    return '•\u00A0';
  }
  let idx = 1;
  for (let i = 0; i < parent.children.length; i++) {
    const sibling = parent.children[i];
    if (sibling === element) break;
    if (sibling.tagName.toLowerCase() === 'li') idx++;
  }
  return `${idx}.\u00A0`;
}

function walkNode(node: Node, context: WalkContext, state: BuilderState): void {
  if (node.nodeType === 3) {
    // Text node
    appendText(node.nodeValue ?? '', context, state);
    return;
  }
  if (node.nodeType !== 1) return;

  const element = node as Element;
  const tag = element.tagName.toLowerCase();
  if (IGNORED_TAGS.has(tag)) return;

  const classAttr = element.getAttribute('class') ?? '';
  const classes = new Set(classAttr.split(/\s+/).filter(Boolean));
  const idAttr = element.getAttribute('id') ?? '';
  if (idAttr) {
    state.pendingAnchors.push(idAttr);
  }

  const nextCtx: WalkContext = { ...context };
  switch (tag) {
    case 'br':
      if (
        nextCtx.kind.type === 'verse' ||
        nextCtx.kind.type === 'preformatted' ||
        state.currentKind !== null
      ) {
        state.appendLineBreak();
      }
      return;
    case 'hr': {
      let isChapterRule = false;
      classes.forEach((cls) => {
        if (cls.startsWith('chap')) isChapterRule = true;
      });
      if (isChapterRule) {
        state.endBlock();
        state.nextStartsChapter = true;
        return;
      }
      state.beginBlock({ type: 'sectionBreak' });
      state.endBlock();
      return;
    }
    case 'em':
    case 'i':
    case 'cite':
    case 'dfn':
    case 'var':
      nextCtx.inline |= ReaderInline.ITALIC;
      break;
    case 'strong':
    case 'b':
      nextCtx.inline |= ReaderInline.BOLD;
      break;
    case 'sup':
      nextCtx.inline |= ReaderInline.SUPERSCRIPT;
      break;
    case 'code':
    case 'tt':
    case 'kbd':
    case 'samp':
      nextCtx.inline |= ReaderInline.MONOSPACED;
      break;
    case 'a': {
      const href = element.getAttribute('href');
      if (href) {
        const normalized = normalizeHref(href);
        if (normalized) nextCtx.link = normalized;
      }
      break;
    }
    default:
      break;
  }

  if (classes.has('smcap') || classes.has('smallcaps') || classes.has('sc')) {
    nextCtx.inline |= ReaderInline.SMALL_CAPS;
  }
  if (classes.has('chapter')) {
    state.nextStartsChapter = true;
  }
  classes.forEach((cls) => {
    if (PAGE_NUMBER_CLASSES.has(cls)) {
      nextCtx.isPageNumber = true;
    }
  });

  if (BLOCK_TAGS.has(tag)) {
    walkBlock(element, tag, classes, nextCtx, state);
  } else {
    for (let i = 0; i < element.childNodes.length; i++) {
      walkNode(element.childNodes[i], nextCtx, state);
    }
  }
}

function walkBlock(
  element: Element,
  tag: string,
  classes: Set<string>,
  context: WalkContext,
  state: BuilderState
): void {
  const nextCtx: WalkContext = { ...context };
  let kind: ReaderBlockKind;

  switch (tag) {
    case 'h1':
    case 'h2':
    case 'h3':
    case 'h4':
    case 'h5':
    case 'h6': {
      const level = parseInt(tag.slice(1), 10) || 2;
      kind = { type: 'heading', level };
      if (level <= 2) state.nextStartsChapter = true;
      break;
    }
    case 'blockquote':
      kind = { type: 'blockQuote' };
      break;
    case 'pre':
      kind = { type: 'preformatted' };
      nextCtx.preservesWhitespace = true;
      break;
    case 'li':
    case 'dd':
      kind = { type: 'listItem' };
      break;
    case 'ul':
    case 'ol':
    case 'dl':
      nextCtx.listDepth += 1;
      kind = nextCtx.kind;
      break;
    default:
      if (classes.has('poem') || classes.has('stanza') || classes.has('verse')) {
        kind = { type: 'verse' };
      } else if (classes.has('footnote') || classes.has('footnotes')) {
        kind = { type: 'footnote' };
      } else if (classes.has('ph1') || classes.has('ph2')) {
        kind = { type: 'heading', level: 2 };
      } else if (classes.has('ph3') || classes.has('secthead')) {
        kind = { type: 'heading', level: 3 };
      } else if (nextCtx.kind.type === 'blockQuote' && (tag === 'p' || tag === 'div')) {
        kind = { type: 'blockQuote' };
      } else if (nextCtx.kind.type === 'verse') {
        kind = { type: 'verse' };
      } else if (nextCtx.kind.type === 'footnote') {
        kind = { type: 'footnote' };
      } else {
        kind = { type: 'paragraph' };
      }
      break;
  }

  nextCtx.kind = kind;
  if (kind.type === 'heading') {
    nextCtx.inline &= ~ReaderInline.BOLD;
  }

  let hasBlockChildren = false;
  for (let i = 0; i < element.children.length; i++) {
    const childTag = element.children[i].tagName.toLowerCase();
    if (BLOCK_TAGS.has(childTag) && childTag !== 'br') {
      hasBlockChildren = true;
      break;
    }
  }

  if (hasBlockChildren) {
    state.endBlock();
    for (let i = 0; i < element.childNodes.length; i++) {
      const child = element.childNodes[i];
      if (child.nodeType === 3 && !(child.nodeValue ?? '').trim()) continue;
      walkNode(child, nextCtx, state);
    }
    state.endBlock();
    return;
  }

  state.beginBlock(kind);
  if (tag === 'li') {
    state.append(listMarkerFor(element), {
      kind,
      inline: ReaderInline.NONE,
      preservesWhitespace: false,
      listDepth: nextCtx.listDepth,
      isPageNumber: false,
    });
  }
  for (let i = 0; i < element.childNodes.length; i++) {
    walkNode(element.childNodes[i], nextCtx, state);
  }
  state.endBlock();
}

function appendText(text: string, context: WalkContext, state: BuilderState): void {
  if (context.preservesWhitespace) {
    const lines = text.replace(/\r\n/g, '\n').split('\n');
    for (let i = 0; i < lines.length; i++) {
      if (i > 0) state.appendLineBreak();
      if (lines[i].length > 0) state.append(lines[i], context);
    }
    return;
  }
  let collapsed = '';
  let lastWasSpace = state.currentKind === null || state.endsWithSpace;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === ' ' || ch === '\n' || ch === '\t' || ch === '\r' || ch === '\f') {
      if (!lastWasSpace) collapsed += ' ';
      lastWasSpace = true;
    } else {
      collapsed += ch;
      lastWasSpace = false;
    }
  }
  if (collapsed.length > 0) {
    state.append(collapsed, context);
  }
}

function looksLikeHeading(line: string): boolean {
  if (line.length > 60) return false;
  const letters = line.match(/[A-Za-z]/g);
  if (!letters || letters.length < 3) return false;
  const uppercase = letters.filter((c) => c === c.toUpperCase()).length;
  if (uppercase / letters.length > 0.8) return true;
  const lower = line.toLowerCase();
  const prefixes = ['chapter ', 'book ', 'part ', 'section ', 'preface', 'introduction'];
  return prefixes.some((p) => lower.startsWith(p)) && !line.endsWith('.');
}

function splitInlinePageNumbers(runs: ReaderRun[]): { runs: ReaderRun[]; found: boolean } {
  let found = false;
  const out: ReaderRun[] = [];
  for (const run of runs) {
    if (run.isPageNumber) {
      found = true;
      out.push(run);
      continue;
    }
    PAGE_NUMBER_REGEX.lastIndex = 0;
    let cursor = 0;
    let match: RegExpExecArray | null;
    while ((match = PAGE_NUMBER_REGEX.exec(run.text)) !== null) {
      found = true;
      if (match.index > cursor) {
        out.push({ ...run, text: run.text.slice(cursor, match.index) });
      }
      out.push({ ...run, text: match[0], isPageNumber: true });
      cursor = match.index + match[0].length;
    }
    if (cursor < run.text.length) {
      out.push({ ...run, text: run.text.slice(cursor) });
    }
  }
  return { runs: out, found };
}

function trimGutenbergBoilerplate(blocks: RawBlock[]): RawBlock[] {
  let startIdx = 0;
  let endIdx = blocks.length;
  const quarter = Math.floor(blocks.length / 4);
  const threeQuarters = Math.floor((blocks.length * 3) / 4);

  for (let i = 0; i < quarter; i++) {
    const text = blocks[i].runs.map((r) => r.text).join('');
    if (text.includes('*** START OF')) {
      startIdx = i + 1;
      break;
    }
  }
  for (let i = blocks.length - 1; i >= threeQuarters; i--) {
    const text = blocks[i].runs.map((r) => r.text).join('');
    if (text.includes('*** END OF')) {
      endIdx = i;
      break;
    }
  }
  return blocks.slice(startIdx, endIdx);
}

function finalizeBlocks(rawBlocks: RawBlock[], showPageNumbers: boolean): ReaderDocument {
  const trimmed = trimGutenbergBoilerplate(rawBlocks);
  let hasPageNumbers = false;
  let carryChapter = false;
  let carryAnchors: string[] = [];

  const blocks: ReaderBlock[] = [];
  const chapters: ReaderChapter[] = [];
  const anchorToChar: Record<string, number> = {};
  let charOffset = 0;

  for (let i = 0; i < trimmed.length; i++) {
    const raw = trimmed[i];
    const marked = splitInlinePageNumbers(raw.runs);
    if (marked.found) hasPageNumbers = true;

    let runs = marked.runs;
    if (!showPageNumbers) {
      runs = runs.filter((r) => !r.isPageNumber);
      // Clean doubled spaces left where an inline [Pg 12] was removed
      runs = mergeAdjacentRuns(runs).map((r, idx, arr) => {
        let t = r.text.replace(/ {2,}/g, ' ');
        if (idx === 0) t = t.replace(/^ +/, '');
        if (idx === arr.length - 1) t = t.replace(/ +$/, '');
        return { ...r, text: t };
      }).filter((r) => r.text.length > 0);
    }

    const anchors = [...carryAnchors, ...raw.anchors];
    const startsChapter: boolean = carryChapter || raw.startsChapter;

    if (runs.length === 0 && raw.kind.type !== 'sectionBreak') {
      carryAnchors = anchors;
      carryChapter = startsChapter;
      continue;
    }

    carryAnchors = [];
    carryChapter = false;

    const text = runs.map((r) => r.text).join('');
    const charStart = charOffset;
    const charEnd = charStart + text.length;
    const blockIndex = blocks.length;

    for (const anchor of anchors) {
      if (anchorToChar[anchor] === undefined) {
        anchorToChar[anchor] = charStart;
      }
    }

    if (raw.kind.type === 'heading' && raw.kind.level <= 3) {
      const cleanTitle = text.replace(/\u2028/g, ' ').replace(/\s+/g, ' ').trim();
      if (cleanTitle.length > 0 && cleanTitle.length <= 120) {
        chapters.push({
          title: cleanTitle,
          level: raw.kind.level,
          charOffset: charStart,
          blockIndex,
        });
      }
    }

    blocks.push({
      id: blockIndex,
      kind: raw.kind,
      startsChapter,
      runs,
      text,
      charStart,
      charEnd,
      anchors,
    });

    charOffset = charEnd + 1; // +1 for block-ending newline
  }

  return {
    blocks,
    totalChars: Math.max(charOffset - 1, 0),
    hasPageNumbers,
    chapters,
    anchorToChar,
  };
}

export function buildReaderDocumentFromHTML(html: string, showPageNumbers: boolean): ReaderDocument {
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'text/html');
  const body = doc.body;
  if (!body) {
    return { blocks: [], totalChars: 0, hasPageNumbers: false, chapters: [], anchorToChar: {} };
  }

  // Drop Project Gutenberg header/footer boilerplate containers if explicitly marked
  const pgBoilerplate = body.querySelectorAll('#pg-header, #pg-footer, .pg-boilerplate');
  pgBoilerplate.forEach((el) => el.remove());

  const state = new BuilderState();
  const rootCtx: WalkContext = {
    kind: { type: 'paragraph' },
    inline: ReaderInline.NONE,
    preservesWhitespace: false,
    listDepth: 0,
    isPageNumber: false,
  };
  walkNode(body, rootCtx, state);
  state.endBlock();
  return finalizeBlocks(state.blocks, showPageNumbers);
}

export function buildReaderDocumentFromPlainText(
  plainText: string,
  showPageNumbers: boolean
): ReaderDocument {
  const state = new BuilderState();
  const paragraphs = plainText.replace(/\r\n/g, '\n').split('\n\n');

  for (const rawParagraph of paragraphs) {
    const lines = rawParagraph
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => l.length > 0);
    if (lines.length === 0) continue;

    const joined = lines.join(' ');
    let kind: ReaderBlockKind;
    if (lines.length === 1 && looksLikeHeading(joined)) {
      kind = { type: 'heading', level: 2 };
      state.nextStartsChapter = true;
    } else if (lines.length > 1 && lines.every((l) => l.length < 48)) {
      kind = { type: 'verse' };
    } else {
      kind = { type: 'paragraph' };
    }

    state.beginBlock(kind);
    const bodyText = kind.type === 'verse' ? lines.join('\n') : joined;
    const parts = bodyText.split('_');
    let italic = false;
    for (let i = 0; i < parts.length; i++) {
      if (i > 0) italic = !italic;
      if (!parts[i]) continue;
      state.append(parts[i], {
        kind,
        inline: italic ? ReaderInline.ITALIC : ReaderInline.NONE,
        preservesWhitespace: false,
        listDepth: 0,
        isPageNumber: false,
      });
    }
    state.endBlock();
  }

  return finalizeBlocks(state.blocks, showPageNumbers);
}

/**
 * The character offset where `passage` (a quote as the book prints it) starts, or null.
 *
 * The whole passage is tried first. A passage can run across blocks or be broken by a page number
 * or note marker, so failing that its opening words are tried, then later runs of words; a short run
 * only counts when it occurs once in the book.
 */
export function findPassageCharOffset(doc: ReaderDocument, passage: string): number | null {
  const fold = (text: string) =>
    text
      .toLowerCase()
      .replace(/[\u2018\u2019]/g, "'")
      .replace(/[\u201c\u201d]/g, '"')
      .replace(/\s+/g, ' ');
  const needle = fold(passage).trim();
  if (needle.length < 8) return null;
  const blocks = doc.blocks.map((block) => ({ start: block.charStart, raw: block.text, text: fold(block.text) }));
  // Folding collapses runs of whitespace, so map a folded index back onto the block's own text.
  const offsetIn = (block: { start: number; raw: string }, foldedIndex: number) => {
    let seen = 0;
    let previousWasSpace = false;
    for (let i = 0; i < block.raw.length; i++) {
      const isSpace = /\s/.test(block.raw[i]);
      if (isSpace && previousWasSpace) continue;
      if (seen === foldedIndex) return block.start + i;
      seen++;
      previousWasSpace = isSpace;
    }
    return block.start + block.raw.length;
  };
  const find = (text: string): { offset: number; count: number } => {
    let offset = -1;
    let count = 0;
    for (const block of blocks) {
      let from = block.text.indexOf(text);
      while (from !== -1) {
        if (count === 0) offset = offsetIn(block, from);
        count++;
        from = block.text.indexOf(text, from + text.length);
      }
    }
    return { offset, count };
  };

  const whole = find(needle);
  if (whole.count > 0) return whole.offset;
  const words = needle.split(' ');
  for (const size of [10, 6, 4]) {
    if (words.length <= size) continue;
    for (let start = 0; start + size <= words.length && start <= 24; start++) {
      const hit = find(words.slice(start, start + size).join(' '));
      if (hit.count === 1 || (hit.count > 0 && size >= 10)) return hit.offset;
    }
  }
  return null;
}
