import { ReaderDocument } from './readerDocument';

/** A word heard in a recording, and when, in seconds from the start of its section's audio file. */
export interface TimedWord {
  text: string;
  start: number;
  end: number;
}

/** Character range in `ReaderDocument` character coordinates. */
export interface CharRange {
  location: number;
  length: number;
}

/**
 * Where a recorded section's words fall in the book's text: for each matched word,
 * when it was spoken and which book word index it corresponds to.
 */
export interface SectionAlignment {
  /** When each matched word was spoken, in order (seconds). */
  times: number[];
  /** Book word indices into `NarrationAligner.words`; strictly increasing. */
  bookWords: number[];
  /** Share of non-boilerplate recognized words, after the reading began, that matched the book. */
  matchRate: number;
  firstBookWord: number | null;
  lastBookWord: number | null;
}

/** The book word being read at `time`, interpolated between matched words around it. */
export function bookWordAtTime(alignment: SectionAlignment, time: number): number | null {
  const { times, bookWords } = alignment;
  if (times.length === 0 || bookWords.length === 0) return null;
  if (time <= times[0]) return bookWords[0];
  if (time >= times[times.length - 1]) return bookWords[bookWords.length - 1];

  let low = 0;
  let high = times.length - 1;
  while (low < high) {
    const mid = (low + high + 1) >> 1;
    if (times[mid] <= time) {
      low = mid;
    } else {
      high = mid - 1;
    }
  }
  const next = Math.min(low + 1, times.length - 1);
  if (next <= low || times[next] <= times[low]) return bookWords[low];

  const bookGap = bookWords[next] - bookWords[low];
  const timeGap = times[next] - times[low];
  // If a large stretch of text was skipped in a brief moment, hold the last spoken word until the reader lands.
  if (bookGap > 20 && bookGap / timeGap > 15) return bookWords[low];

  const fraction = (time - times[low]) / timeGap;
  return bookWords[low] + Math.floor(bookGap * fraction);
}

/** When book word `word` was spoken, if this section reads it. */
export function timeAtBookWord(alignment: SectionAlignment, word: number): number | null {
  const { times, bookWords } = alignment;
  if (bookWords.length === 0 || word < bookWords[0] || word > bookWords[bookWords.length - 1]) {
    return null;
  }
  let low = 0;
  let high = bookWords.length - 1;
  while (low < high) {
    const mid = (low + high + 1) >> 1;
    if (bookWords[mid] <= word) {
      low = mid;
    } else {
      high = mid - 1;
    }
  }
  const next = Math.min(low + 1, bookWords.length - 1);
  if (next <= low || bookWords[next] <= bookWords[low]) return times[low];
  const fraction = (word - bookWords[low]) / (bookWords[next] - bookWords[low]);
  return times[low] + (times[next] - times[low]) * fraction;
}

interface Pair {
  heard: number;
  book: number;
}

const LIBRI_PREFIXES = new Set(['libri', 'libre', 'libra', 'libby', 'liberty']);
const VOX_SUFFIXES = new Set(['vox', 'box', 'fox', 'locks', 'rocks']);

function isWordChar(ch: string): boolean {
  return /[\p{L}\p{N}]/u.test(ch);
}

function isApostrophe(ch: string): boolean {
  return ch === "'" || ch === '\u2019';
}

/** Lowercase, without diacritics or apostrophes, so "Émile" and "emile", "don't" and "dont" match. */
export function normalizeWord(word: string): string {
  return word
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]/gu, '');
}

/** Split a recognized token (which may contain punctuation or "librivox.org") into normalized words. */
export function splitWords(text: string): string[] {
  const parts = text.split(/[^\p{L}\p{N}'\u2019]+/u);
  const out: string[] = [];
  for (const part of parts) {
    if (!part) continue;
    const norm = normalizeWord(part);
    if (norm) out.push(norm);
  }
  return out;
}

/**
 * Marks spoken LibriVox boilerplate ("This is a LibriVox recording. All LibriVox recordings are in the
 * public domain. For more information, or to volunteer, please visit librivox.org.") so its words are
 * excluded from alignment.
 */
export function boilerplateMask(words: string[]): boolean[] {
  const n = words.length;
  if (n === 0) return [];
  const spans: Array<[number, number]> = [];

  const addSpan = (start: number, end: number) => {
    const lo = Math.max(0, start);
    const hi = Math.min(n - 1, end);
    if (lo <= hi) spans.push([lo, hi]);
  };

  for (let i = 0; i < n; i++) {
    const w = words[i];
    if (w.startsWith('librivox')) {
      addSpan(i - 4, i + 4);
    } else if (i + 1 < n && LIBRI_PREFIXES.has(w) && VOX_SUFFIXES.has(words[i + 1])) {
      addSpan(i - 4, i + 5);
    } else if (
      w === 'org' &&
      i >= 1 &&
      words
        .slice(Math.max(0, i - 4), i)
        .some((prev) => prev === 'visit' || prev.startsWith('librivox') || VOX_SUFFIXES.has(prev))
    ) {
      addSpan(i - 5, i + 2);
    } else if (
      i + 4 < n &&
      w === 'are' &&
      words[i + 1] === 'in' &&
      words[i + 2] === 'the' &&
      words[i + 3] === 'public' &&
      words[i + 4] === 'domain'
    ) {
      addSpan(i - 4, i + 7);
    } else if (
      i + 3 < n &&
      w === 'recordings' &&
      words[i + 1] === 'are' &&
      words[i + 2] === 'in' &&
      words[i + 3] === 'the'
    ) {
      addSpan(i - 3, i + 7);
    } else if (
      i + 4 < n &&
      w === 'for' &&
      words[i + 1] === 'more' &&
      words[i + 2] === 'information' &&
      words[i + 3] === 'or' &&
      words[i + 4] === 'to'
    ) {
      addSpan(i - 2, i + 9);
    } else if (i + 2 < n && w === 'volunteer' && words[i + 1] === 'please' && words[i + 2] === 'visit') {
      addSpan(i - 4, i + 6);
    }
  }

  if (spans.length === 0) return new Array<boolean>(n).fill(false);

  spans.sort((a, b) => a[0] - b[0]);
  const merged: Array<[number, number]> = [spans[0]];
  for (let i = 1; i < spans.length; i++) {
    const span = spans[i];
    const last = merged[merged.length - 1];
    if (span[0] <= last[1] + 15) {
      last[1] = Math.max(last[1], span[1]);
    } else {
      merged.push(span);
    }
  }

  // If a "recording by [name]" or "read by [name]" credit sits right after a disclaimer, mask it too.
  for (let idx = 0; idx < merged.length; idx++) {
    const after = merged[idx][1];
    const limit = Math.min(n - 2, after + 8);
    for (let j = after; j <= limit; j++) {
      if ((words[j] === 'recording' || words[j] === 'read') && words[j + 1] === 'by') {
        merged[idx][1] = Math.min(n - 1, j + 5);
        break;
      }
    }
  }

  const mask = new Array<boolean>(n).fill(false);
  for (const [lo, hi] of merged) {
    for (let i = lo; i <= hi; i++) mask[i] = true;
  }
  return mask;
}

function trigramKey(a: number, b: number, c: number): string {
  return `${a}:${b}:${c}`;
}

/** Longest chain of pairs increasing in both `heard` and `book` (patience sorting). */
function longestIncreasingChain(pairs: Pair[]): Pair[] {
  if (pairs.length === 0) return [];
  const sorted = [...pairs].sort((a, b) => (a.heard !== b.heard ? a.heard - b.heard : b.book - a.book));
  const tails: number[] = [];
  const previous = new Array<number>(sorted.length).fill(-1);

  for (let i = 0; i < sorted.length; i++) {
    const pair = sorted[i];
    let low = 0;
    let high = tails.length;
    while (low < high) {
      const mid = (low + high) >> 1;
      if (sorted[tails[mid]].book < pair.book) {
        low = mid + 1;
      } else {
        high = mid;
      }
    }
    if (low > 0) previous[i] = tails[low - 1];
    if (low === tails.length) {
      tails.push(i);
    } else {
      tails[low] = i;
    }
  }

  const chain: Pair[] = [];
  let idx = tails.length > 0 ? tails[tails.length - 1] : -1;
  while (idx >= 0) {
    chain.push(sorted[idx]);
    idx = previous[idx];
  }
  chain.reverse();
  return chain;
}

/**
 * Splits `chain` into diagonally continuous clusters and discards isolated outlier jumps (such as a stray
 * match during a spoken intro, outro, or aside) that lack sustained support.
 */
function pruneOutliers(chain: Pair[]): Pair[] {
  if (chain.length === 0) return [];

  const clusters: Pair[][] = [];
  let current: Pair[] = [chain[0]];
  for (let i = 1; i < chain.length; i++) {
    const prev = current[current.length - 1];
    const pair = chain[i];
    const dh = pair.heard - prev.heard;
    const db = pair.book - prev.book;
    const isContinuous = dh > 0 && db > 0 && dh <= 80 && db <= 80 && db <= Math.max(25, Math.floor(dh * 2.0) + 20);
    if (isContinuous) {
      current.push(pair);
    } else {
      clusters.push(current);
      current = [pair];
    }
  }
  clusters.push(current);

  const uniqueBookWords = (cluster: Pair[]): number => {
    let count = 0;
    let last = -1;
    for (const pair of cluster) {
      for (let k = 0; k < 3; k++) {
        const b = pair.book + k;
        if (b > last) {
          count += 1;
          last = b;
        }
      }
    }
    return count;
  };

  const wordCounts = clusters.map(uniqueBookWords);
  let anchorIndex = 0;
  for (let i = 1; i < clusters.length; i++) {
    if (
      wordCounts[i] > wordCounts[anchorIndex] ||
      (wordCounts[i] === wordCounts[anchorIndex] && clusters[i].length > clusters[anchorIndex].length)
    ) {
      anchorIndex = i;
    }
  }

  if (clusters[anchorIndex].length < 3 || wordCounts[anchorIndex] < 5) return [];

  const isSupported = (clusterIndex: number, gapBook: number, gapHeard: number): boolean => {
    const leap = Math.max(0, gapBook - Math.floor(gapHeard * 1.5));
    if (leap <= 40) {
      return clusters[clusterIndex].length >= 3 && wordCounts[clusterIndex] >= 5;
    }
    const minPairs = Math.min(20, Math.max(4, Math.floor(leap / 80) + 3));
    const minWords = Math.min(22, Math.max(6, Math.floor(leap / 80) + 5));
    return clusters[clusterIndex].length >= minPairs && wordCounts[clusterIndex] >= minWords;
  };

  const keptIndices: number[] = [anchorIndex];

  let firstKept = clusters[anchorIndex][0];
  for (let i = anchorIndex - 1; i >= 0; i--) {
    const last = clusters[i][clusters[i].length - 1];
    if (isSupported(i, firstKept.book - last.book, firstKept.heard - last.heard)) {
      keptIndices.push(i);
      firstKept = clusters[i][0];
    }
  }

  let lastKept = clusters[anchorIndex][clusters[anchorIndex].length - 1];
  for (let i = anchorIndex + 1; i < clusters.length; i++) {
    const first = clusters[i][0];
    if (isSupported(i, first.book - lastKept.book, first.heard - lastKept.heard)) {
      keptIndices.push(i);
      lastKept = clusters[i][clusters[i].length - 1];
    }
  }

  keptIndices.sort((a, b) => a - b);
  const out: Pair[] = [];
  for (const idx of keptIndices) {
    for (const pair of clusters[idx]) out.push(pair);
  }
  return out;
}

/**
 * Direct TypeScript port of iOS `Misc/NarrationAligner.swift` (including LibriVox boilerplate masking,
 * whole-transcript diagonal offset voting, and cluster-based outlier pruning).
 */
export class NarrationAligner {
  readonly words: string[];
  readonly ranges: CharRange[];
  private readonly vocabulary: Map<string, number>;
  private readonly trigrams: Map<string, number[]>;

  constructor(words: string[], ranges: CharRange[]) {
    this.words = words;
    this.ranges = ranges;
    this.vocabulary = new Map<string, number>();
    const ids: number[] = new Array(words.length);
    for (let i = 0; i < words.length; i++) {
      const w = words[i];
      let id = this.vocabulary.get(w);
      if (id === undefined) {
        id = this.vocabulary.size;
        this.vocabulary.set(w, id);
      }
      ids[i] = id;
    }

    this.trigrams = new Map<string, number[]>();
    for (let pos = 0; pos <= ids.length - 3; pos++) {
      const key = trigramKey(ids[pos], ids[pos + 1], ids[pos + 2]);
      let list = this.trigrams.get(key);
      if (!list) {
        list = [];
        this.trigrams.set(key, list);
      }
      list.push(pos);
    }
  }

  static fromText(text: string): NarrationAligner {
    const words: string[] = [];
    const ranges: CharRange[] = [];
    NarrationAligner.tokenizeInto(text, 0, words, ranges);
    return new NarrationAligner(words, ranges);
  }

  static fromReaderDocument(doc: ReaderDocument): NarrationAligner {
    const words: string[] = [];
    const ranges: CharRange[] = [];
    for (const block of doc.blocks) {
      if (!block.text) continue;
      NarrationAligner.tokenizeInto(block.text, block.charStart, words, ranges);
    }
    return new NarrationAligner(words, ranges);
  }

  private static tokenizeInto(text: string, baseOffset: number, words: string[], ranges: CharRange[]): void {
    const len = text.length;
    let index = 0;
    while (index < len) {
      if (!isWordChar(text[index])) {
        index += 1;
        continue;
      }
      let end = index + 1;
      while (
        end < len &&
        (isWordChar(text[end]) || (isApostrophe(text[end]) && end + 1 < len && isWordChar(text[end + 1])))
      ) {
        end += 1;
      }
      const norm = normalizeWord(text.slice(index, end));
      if (norm) {
        words.push(norm);
        ranges.push({ location: baseOffset + index, length: end - index });
      }
      index = end;
    }
  }

  /** The book word whose text contains `charIndex`, or the next word after it. */
  bookWordContainingCharacter(charIndex: number): number | null {
    let low = 0;
    let high = this.ranges.length;
    while (low < high) {
      const mid = (low + high) >> 1;
      const r = this.ranges[mid];
      if (r.location + r.length <= charIndex) {
        low = mid + 1;
      } else {
        high = mid;
      }
    }
    return low < this.ranges.length ? low : null;
  }

  /**
   * Aligns `transcript` to the book's text. `hint` is a book word index the reading is expected to follow
   * (such as where the previous section ended); falls back to global search if not competitive.
   */
  align(transcript: TimedWord[], hint: number | null = null): SectionAlignment | null {
    const heard: Array<{ word: string; id: number | undefined; time: number }> = [];
    for (const tw of transcript) {
      const pieces = splitWords(tw.text);
      for (const w of pieces) {
        heard.push({ word: w, id: this.vocabulary.get(w), time: tw.start });
      }
    }
    if (heard.length < 3) return null;

    const boilerplate = boilerplateMask(heard.map((h) => h.word));
    const bucketSize = 25;

    const votes = (near: number | null): { offset: number; count: number } | null => {
      const counts = new Map<number, number>();
      for (let i = 0; i < heard.length - 2; i++) {
        if (boilerplate[i] || boilerplate[i + 1] || boilerplate[i + 2]) continue;
        const a = heard[i].id;
        const b = heard[i + 1].id;
        const c = heard[i + 2].id;
        if (a === undefined || b === undefined || c === undefined) continue;
        const positions = this.trigrams.get(trigramKey(a, b, c));
        if (!positions || positions.length > 50) continue;
        for (const position of positions) {
          const offset = position - i;
          if (near !== null && (offset < near - 500 || offset > near + 3000)) continue;
          const bucket = Math.floor(offset / bucketSize);
          counts.set(bucket, (counts.get(bucket) ?? 0) + 1);
        }
      }
      let bestBucket: number | null = null;
      let bestCount = 0;
      counts.forEach((_val, bucket) => {
        const score = (counts.get(bucket - 1) ?? 0) + (counts.get(bucket) ?? 0) + (counts.get(bucket + 1) ?? 0);
        if (score > bestCount) {
          bestCount = score;
          bestBucket = bucket;
        }
      });
      if (bestBucket === null || bestCount < 3) return null;
      return { offset: bestBucket * bucketSize + Math.floor(bucketSize / 2), count: bestCount };
    };

    const globalBest = votes(null);
    const localBest = hint !== null ? votes(hint) : null;
    let start: { offset: number; count: number } | null = null;
    if (localBest && localBest.count >= 3 && localBest.count * 2 >= (globalBest?.count ?? 0)) {
      start = localBest;
    } else if (globalBest) {
      start = globalBest;
    } else {
      return null;
    }

    const low = Math.max(start.offset - 1000, 0);
    const high = start.offset + Math.floor(heard.length * 1.6) + 2000;
    const pairs: Pair[] = [];
    for (let i = 0; i < heard.length - 2; i++) {
      if (boilerplate[i] || boilerplate[i + 1] || boilerplate[i + 2]) continue;
      const a = heard[i].id;
      const b = heard[i + 1].id;
      const c = heard[i + 2].id;
      if (a === undefined || b === undefined || c === undefined) continue;
      const positions = this.trigrams.get(trigramKey(a, b, c));
      if (!positions) continue;
      const nearby = positions.filter((p) => p >= low && p <= high);
      if (nearby.length === 0 || nearby.length > 8) continue;
      for (const position of nearby) {
        pairs.push({ heard: i, book: position });
      }
    }

    const chain = pruneOutliers(longestIncreasingChain(pairs));
    if (chain.length === 0) return null;

    const times: number[] = [];
    const bookWords: number[] = [];
    let lastHeard = -1;
    let lastBook = -1;
    for (const pair of chain) {
      for (let k = 0; k < 3; k++) {
        const h = pair.heard + k;
        const b = pair.book + k;
        if (h <= lastHeard || b <= lastBook || b >= this.words.length) continue;
        times.push(heard[h].time);
        bookWords.push(b);
        lastHeard = h;
        lastBook = b;
      }
    }
    if (bookWords.length < 5) return null;

    for (let i = 1; i < times.length; i++) {
      if (times[i] < times[i - 1]) times[i] = times[i - 1];
    }

    let read = 0;
    for (let i = chain[0].heard; i < heard.length; i++) {
      if (!boilerplate[i]) read += 1;
    }
    const matchRate = read > 0 ? bookWords.length / read : 0;

    return {
      times,
      bookWords,
      matchRate,
      firstBookWord: bookWords[0] ?? null,
      lastBookWord: bookWords[bookWords.length - 1] ?? null,
    };
  }
}
