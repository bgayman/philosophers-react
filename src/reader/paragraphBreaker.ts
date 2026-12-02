import { findHyphenationPoints } from './hyphenator';

/**
 * Direct TypeScript port of iOS `Misc/ParagraphBreaker.swift`:
 * Full Knuth–Plass optimal paragraph line breaking (boxes, glue, penalties, tolerance passes,
 * double/final/fitness demerits, ragged-right stretch, and BreakTies penalties).
 */

export interface BrokenLine {
  /** Start character offset within the paragraph string (inclusive). */
  start: number;
  /** End character offset within the paragraph string (exclusive); trailing spaces omitted. */
  end: number;
  /** Whether the line ends in a soft hyphen added by breaking a word. */
  hyphenated: boolean;
  /** Adjustment ratio (positive = stretched, negative = shrunk). */
  ratio: number;
  /** Whether this line is justified across its available width. */
  isJustified: boolean;
}

export interface ParagraphBreakerOptions {
  justified: boolean;
  hyphenates: boolean;
  firstLineWidth: number;
  lineWidth: number;
  hyphenPenalty?: number;
  linePenalty?: number;
  doubleHyphenDemerits?: number;
  finalHyphenDemerits?: number;
  fitnessDemerits?: number;
  spacePenalties?: Map<number, number>;
}

/** Measures any substring of a paragraph in pixels (matching exact inline font styles). */
export interface TextMeasurer {
  width(start: number, end: number): number;
  hyphenWidth(at: number): number;
}

type Item =
  | { kind: 'box'; width: number; start: number; end: number }
  | { kind: 'glue'; width: number; stretch: number; shrink: number; position: number }
  | { kind: 'penalty'; width: number; penalty: number; flagged: boolean; position: number };

interface ActiveNode {
  position: number;
  line: number;
  fitness: number;
  totalWidth: number;
  totalStretch: number;
  totalShrink: number;
  demerits: number;
  ratio: number;
  flagged: boolean;
  previous: ActiveNode | null;
}

export const KP_INFINITY = 10_000;
const INFINITE_STRETCH = 1e7;

interface ResolvedOptions {
  justified: boolean;
  hyphenates: boolean;
  firstLineWidth: number;
  lineWidth: number;
  hyphenPenalty: number;
  linePenalty: number;
  doubleHyphenDemerits: number;
  finalHyphenDemerits: number;
  fitnessDemerits: number;
  spacePenalties: Map<number, number>;
}

function resolveOptions(opts: ParagraphBreakerOptions): ResolvedOptions {
  return {
    justified: opts.justified,
    hyphenates: opts.hyphenates,
    firstLineWidth: opts.firstLineWidth,
    lineWidth: opts.lineWidth,
    hyphenPenalty: opts.hyphenPenalty ?? 100,
    linePenalty: opts.linePenalty ?? 10,
    doubleHyphenDemerits: opts.doubleHyphenDemerits ?? 10_000,
    finalHyphenDemerits: opts.finalHyphenDemerits ?? 5000,
    fitnessDemerits: opts.fitnessDemerits ?? 10_000,
    spacePenalties: opts.spacePenalties ?? new Map<number, number>(),
  };
}

/**
 * Breaks a single paragraph (`text`, with no trailing newline) into optimal lines using Knuth–Plass.
 */
export function breakParagraphLines(
  text: string,
  measurer: TextMeasurer,
  rawOptions: ParagraphBreakerOptions
): BrokenLine[] {
  if (text.length === 0) return [];
  const options = resolveOptions(rawOptions);

  // As TeX does: try unhyphenated first at tolerance 1; split words only if needed.
  const unhyphenatedOpts: ResolvedOptions = { ...options, hyphenates: false };
  const plainItems = makeItems(text, measurer, unhyphenatedOpts);
  const pass1 = solve(plainItems, options, 1);
  if (pass1) return pass1;

  const items = options.hyphenates ? makeItems(text, measurer, options) : plainItems;
  for (const tolerance of [2, 10]) {
    const solved = solve(items, options, tolerance);
    if (solved) return solved;
  }

  return greedyLines(text, measurer, options);
}

function makeItems(text: string, measurer: TextMeasurer, options: ResolvedOptions): Item[] {
  const length = text.length;
  const items: Item[] = [];
  const emWidth = Math.max(measurer.hyphenWidth(0) * 3.0, 12);

  const appendWord = (start: number, end: number) => {
    if (end <= start) return;
    const points: { position: number; explicit: boolean }[] = [];

    for (let i = start; i < end - 1; i++) {
      const ch = text[i];
      if (ch === '-' || ch === '\u2014' || ch === '\u2013' || ch === '/') {
        if (i > start) points.push({ position: i + 1, explicit: true });
      }
    }

    if (options.hyphenates && end - start >= 6 && points.length === 0) {
      // Strip leading/trailing punctuation around the core alphabetic word before hyphenating
      let wordStart = start;
      let wordEnd = end;
      while (wordStart < wordEnd && !/[A-Za-z]/.test(text[wordStart])) wordStart++;
      while (wordEnd > wordStart && !/[A-Za-z]/.test(text[wordEnd - 1])) wordEnd--;
      if (wordEnd - wordStart >= 6) {
        const core = text.slice(wordStart, wordEnd);
        for (const rel of findHyphenationPoints(core)) {
          points.push({ position: wordStart + rel, explicit: false });
        }
      }
    }

    let cursor = start;
    for (const pt of points) {
      items.push({
        kind: 'box',
        width: measurer.width(cursor, pt.position),
        start: cursor,
        end: pt.position,
      });
      if (pt.explicit) {
        items.push({
          kind: 'penalty',
          width: 0,
          penalty: options.hyphenPenalty,
          flagged: true,
          position: pt.position,
        });
      } else if (options.justified) {
        items.push({
          kind: 'penalty',
          width: measurer.hyphenWidth(pt.position - 1),
          penalty: options.hyphenPenalty,
          flagged: true,
          position: pt.position,
        });
      } else {
        // Ragged right: allow line ending at soft hyphen to stretch like any other line end
        items.push({ kind: 'penalty', width: 0, penalty: KP_INFINITY, flagged: false, position: pt.position });
        items.push({ kind: 'glue', width: 0, stretch: emWidth, shrink: 0, position: pt.position });
        items.push({
          kind: 'penalty',
          width: measurer.hyphenWidth(pt.position - 1),
          penalty: options.hyphenPenalty,
          flagged: true,
          position: pt.position,
        });
        items.push({ kind: 'glue', width: 0, stretch: -emWidth, shrink: 0, position: pt.position });
      }
      cursor = pt.position;
    }
    items.push({
      kind: 'box',
      width: measurer.width(cursor, end),
      start: cursor,
      end,
    });
  };

  const appendSpace = (index: number, previousChar: string | null) => {
    const width = measurer.width(index, index + 1);
    const penalty = options.spacePenalties.get(index) ?? 0;
    if (options.justified) {
      if (penalty > 0) {
        items.push({ kind: 'penalty', width: 0, penalty, flagged: false, position: index });
      }
      let stretch = width;
      if (previousChar === '.' || previousChar === '?' || previousChar === '!' || previousChar === ':') {
        stretch *= 1.5;
      }
      items.push({ kind: 'glue', width, stretch, shrink: width / 3, position: index });
    } else {
      items.push({ kind: 'glue', width: 0, stretch: emWidth, shrink: 0, position: index });
      items.push({ kind: 'penalty', width: 0, penalty, flagged: false, position: index });
      items.push({ kind: 'glue', width, stretch: -emWidth, shrink: 0, position: index });
    }
  };

  const appendForcedBreak = (index: number) => {
    items.push({ kind: 'penalty', width: 0, penalty: KP_INFINITY, flagged: false, position: index });
    items.push({ kind: 'glue', width: 0, stretch: INFINITE_STRETCH, shrink: 0, position: index });
    items.push({ kind: 'penalty', width: 0, penalty: -KP_INFINITY, flagged: true, position: index });
  };

  let wordStart: number | null = null;
  for (let i = 0; i < length; i++) {
    const ch = text[i];
    if (ch === '\u2028' || ch === '\n') {
      if (wordStart !== null) {
        appendWord(wordStart, i);
        wordStart = null;
      }
      appendForcedBreak(i);
    } else if (ch === ' ') {
      if (wordStart !== null) {
        appendWord(wordStart, i);
        wordStart = null;
      }
      const last = items[items.length - 1];
      if (last && last.kind === 'box') {
        appendSpace(i, i > 0 ? text[i - 1] : null);
      } else if (items.length === 0) {
        items.push({ kind: 'box', width: measurer.width(i, i + 1), start: i, end: i + 1 });
      }
    } else if (wordStart === null) {
      wordStart = i;
    }
  }
  if (wordStart !== null) appendWord(wordStart, length);
  appendForcedBreak(length);
  return items;
}

function solve(items: Item[], options: ResolvedOptions, tolerance: number): BrokenLine[] | null {
  const n = items.length;
  const sumWidth = new Float64Array(n + 1);
  const sumStretch = new Float64Array(n + 1);
  const sumShrink = new Float64Array(n + 1);

  for (let i = 0; i < n; i++) {
    const item = items[i];
    let w = 0;
    let y = 0;
    let z = 0;
    if (item.kind === 'box') {
      w = item.width;
    } else if (item.kind === 'glue') {
      w = item.width;
      y = item.stretch;
      z = item.shrink;
    }
    sumWidth[i + 1] = sumWidth[i] + w;
    sumStretch[i + 1] = sumStretch[i] + y;
    sumShrink[i + 1] = sumShrink[i] + z;
  }

  let active: ActiveNode[] = [
    {
      position: 0,
      line: 0,
      fitness: 1,
      totalWidth: 0,
      totalStretch: 0,
      totalShrink: 0,
      demerits: 0,
      ratio: 0,
      flagged: false,
      previous: null,
    },
  ];

  for (let index = 0; index < n; index++) {
    const item = items[index];
    let penalty = 0;
    let penaltyWidth = 0;
    let flagged = false;

    if (item.kind === 'box') {
      continue;
    } else if (item.kind === 'glue') {
      if (index === 0 || items[index - 1].kind !== 'box') continue;
    } else {
      if (item.penalty >= KP_INFINITY) continue;
      penalty = item.penalty;
      penaltyWidth = item.width;
      flagged = item.flagged;
    }

    const isForced = penalty <= -KP_INFINITY;
    const best: ({ demerits: number; node: ActiveNode; ratio: number } | undefined)[] = [
      undefined,
      undefined,
      undefined,
      undefined,
    ];
    const remaining: ActiveNode[] = [];

    for (let a = 0; a < active.length; a++) {
      const node = active[a];
      const lineWidth = node.line === 0 ? options.firstLineWidth : options.lineWidth;
      const width = sumWidth[index] - node.totalWidth + penaltyWidth;
      let ratio: number;
      if (width < lineWidth) {
        const stretch = sumStretch[index] - node.totalStretch;
        ratio = stretch > 0 ? (lineWidth - width) / stretch : KP_INFINITY;
      } else if (width > lineWidth) {
        const shrink = sumShrink[index] - node.totalShrink;
        ratio = shrink > 0 ? (lineWidth - width) / shrink : -KP_INFINITY;
      } else {
        ratio = 0;
      }

      if (isForced && width > lineWidth) ratio = -KP_INFINITY;
      if (!(ratio < -1 || isForced)) {
        remaining.push(node);
      }

      if (!(ratio >= -1 && (ratio <= tolerance || (isForced && ratio >= 0)))) continue;

      const clamped = Math.abs(Math.min(ratio, tolerance));
      const badness = 100 * clamped * clamped * clamped;
      let demerits: number;
      if (penalty >= 0) {
        demerits = Math.pow(options.linePenalty + badness, 2) + penalty * penalty;
      } else if (penalty > -KP_INFINITY) {
        demerits = Math.pow(options.linePenalty + badness, 2) - penalty * penalty;
      } else {
        demerits = Math.pow(options.linePenalty + badness, 2);
      }

      if (flagged && node.flagged) demerits += options.doubleHyphenDemerits;
      if (isForced && node.flagged && node.position > 0) demerits += options.finalHyphenDemerits;
      const fitness = ratio < -0.5 ? 0 : ratio <= 0.5 ? 1 : ratio <= 1 ? 2 : 3;
      if (Math.abs(fitness - node.fitness) > 1) demerits += options.fitnessDemerits;
      demerits += node.demerits;

      const existing = best[fitness];
      if (!existing || demerits < existing.demerits) {
        best[fitness] = { demerits, node, ratio };
      }
    }

    active = remaining;
    let hasBest = false;
    for (let f = 0; f < 4; f++) {
      if (best[f]) {
        hasBest = true;
        break;
      }
    }

    if (hasBest) {
      let w = sumWidth[index];
      let y = sumStretch[index];
      let z = sumShrink[index];
      let next = index;
      while (next < n) {
        const nextItem = items[next];
        if (nextItem.kind === 'box') break;
        if (nextItem.kind === 'glue') {
          w += nextItem.width;
          y += nextItem.stretch;
          z += nextItem.shrink;
          next++;
          continue;
        }
        if (nextItem.penalty <= -KP_INFINITY && next > index) break;
        next++;
      }

      for (let f = 0; f < 4; f++) {
        const cand = best[f];
        if (!cand) continue;
        active.push({
          position: index,
          line: cand.node.line + 1,
          fitness: f,
          totalWidth: w,
          totalStretch: y,
          totalShrink: z,
          demerits: cand.demerits,
          ratio: cand.ratio,
          flagged,
          previous: cand.node,
        });
      }
    }

    if (active.length === 0) return null;
  }

  let bestLast: ActiveNode | null = null;
  for (const node of active) {
    if (node.position === n - 1 && (!bestLast || node.demerits < bestLast.demerits)) {
      bestLast = node;
    }
  }
  if (!bestLast) return null;

  const breaks: ActiveNode[] = [];
  let cursor: ActiveNode | null = bestLast;
  while (cursor && cursor.previous !== null) {
    breaks.push(cursor);
    cursor = cursor.previous;
  }
  breaks.reverse();

  return extractLines(breaks, items, options);
}

function extractLines(breaks: ActiveNode[], items: Item[], options: ResolvedOptions): BrokenLine[] {
  const result: BrokenLine[] = [];
  let lineStartItem = 0;

  for (const node of breaks) {
    let start: number | null = null;
    let end: number | null = null;
    for (let i = lineStartItem; i < node.position; i++) {
      const item = items[i];
      if (item.kind === 'box') {
        if (start === null) start = item.start;
        end = item.end;
      }
    }

    let hyphenated = false;
    let justified = options.justified;
    const breakItem = items[node.position];
    if (breakItem.kind === 'penalty') {
      hyphenated = breakItem.width > 0;
      if (breakItem.penalty <= -KP_INFINITY) justified = false;
    }

    if (start !== null && end !== null) {
      result.push({ start, end, hyphenated, ratio: node.ratio, isJustified: justified });
    } else if (breakItem.kind === 'penalty' && breakItem.penalty <= -KP_INFINITY) {
      result.push({
        start: breakItem.position,
        end: breakItem.position,
        hyphenated: false,
        ratio: 0,
        isJustified: false,
      });
    }
    lineStartItem = node.position + 1;
  }

  return result;
}

/** Fallback greedy word wrapper when a single unbreakable token exceeds line width. */
function greedyLines(
  text: string,
  measurer: TextMeasurer,
  options: ResolvedOptions
): BrokenLine[] {
  const lines: BrokenLine[] = [];
  const len = text.length;
  let start = 0;

  while (start < len) {
    const maxWidth = lines.length === 0 ? options.firstLineWidth : options.lineWidth;
    let end = start;
    let lastBreak = -1;

    while (end < len) {
      const ch = text[end];
      if (ch === '\n' || ch === '\u2028') {
        break;
      }
      if (ch === ' ') {
        lastBreak = end;
      }
      if (end > start && measurer.width(start, end + 1) > maxWidth) {
        if (lastBreak > start) {
          end = lastBreak;
        }
        break;
      }
      end++;
    }

    if (end === start && end < len && text[end] !== '\n' && text[end] !== '\u2028') {
      end = start + 1;
    }

    let trimmed = end;
    while (trimmed > start && (text[trimmed - 1] === ' ' || text[trimmed - 1] === '\u2028' || text[trimmed - 1] === '\n')) {
      trimmed--;
    }

    const hitForced = end < len && (text[end] === '\u2028' || text[end] === '\n');
    const isLast = end >= len;
    lines.push({
      start,
      end: trimmed,
      hyphenated: false,
      ratio: 0,
      isJustified: options.justified && !isLast && !hitForced,
    });

    start = end;
    while (start < len && text[start] === ' ') start++;
    if (start < len && (text[start] === '\u2028' || text[start] === '\n')) start++;
  }

  return lines;
}
