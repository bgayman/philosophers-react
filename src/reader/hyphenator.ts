/**
 * Lightweight English hyphenation point finder for Knuth–Plass line breaking.
 * Enforces iOS `ParagraphBreaker`'s rule: words >= 6 letters with at least 3 letters on each side.
 */

const VOWELS = new Set(['a', 'e', 'i', 'o', 'u', 'y']);
const DIGRAPHS = new Set([
  'ch', 'gh', 'ph', 'sh', 'th', 'wh', 'ck', 'ng', 'qu',
  'bl', 'br', 'cl', 'cr', 'dr', 'fl', 'fr', 'gl', 'gr', 'pl', 'pr', 'sc', 'sk', 'sl', 'sm', 'sn', 'sp', 'st', 'sw', 'tr', 'tw',
]);

const PREFIXES = [
  'counter', 'electro', 'inter', 'intra', 'macro', 'micro', 'multi', 'over', 'para',
  'photo', 'poly', 'post', 'pre', 'proto', 'pseudo', 'semi', 'super', 'trans', 'ultra',
  'under', 'anti', 'auto', 'extra', 'hyper', 'meta', 'non', 'sub', 'dis', 'mis', 'out', 'un',
];

const SUFFIXES = [
  'ification', 'ational', 'ization', 'ibility', 'ability', 'logical', 'ishment',
  'mental', 'tional', 'scious', 'cious', 'tious', 'ation', 'ition', 'ution', 'ment',
  'ness', 'less', 'ship', 'hood', 'able', 'ible', 'ical', 'ious', 'eous', 'ance',
  'ence', 'sion', 'tion', 'ward', 'wise', 'some', 'like', 'ism', 'ist', 'ity', 'ing',
];

const cache = new Map<string, number[]>();

/**
 * Returns sorted hyphenation offsets relative to `word` (each >= 3 and <= word.length - 3).
 */
export function findHyphenationPoints(word: string): number[] {
  if (word.length < 6) return [];
  const lower = word.toLowerCase();
  if (!/^[a-z]+$/.test(lower)) return [];

  const cached = cache.get(lower);
  if (cached) return cached;

  const points = new Set<number>();
  const len = lower.length;
  const addPoint = (idx: number) => {
    if (idx >= 3 && len - idx >= 3) {
      points.add(idx);
    }
  };

  // 1. Known prefixes & suffixes
  for (const pre of PREFIXES) {
    if (lower.startsWith(pre)) {
      addPoint(pre.length);
      break;
    }
  }
  for (const suf of SUFFIXES) {
    if (lower.endsWith(suf)) {
      addPoint(len - suf.length);
      break;
    }
  }

  // 2. Consonant-cluster & V-CV syllable boundaries
  for (let i = 2; i < len - 2; i++) {
    const prev = lower[i - 1];
    const curr = lower[i];
    const next = lower[i + 1];
    const after = lower[i + 2];

    const prevV = VOWELS.has(prev);
    const currV = VOWELS.has(curr);
    const nextV = VOWELS.has(next);
    const afterV = VOWELS.has(after);

    // Double consonant between vowels: "but-ter", "let-ter"
    if (prevV && !currV && curr === next && afterV) {
      addPoint(i + 1);
      continue;
    }

    // VC-CV where CC is not an indivisible onset cluster
    if (prevV && !currV && !nextV && afterV) {
      const pair = curr + next;
      if (!DIGRAPHS.has(pair)) {
        addPoint(i + 1);
      } else {
        addPoint(i);
      }
      continue;
    }

    // V-CV (avoiding silent trailing 'e')
    if (prevV && !currV && nextV && !(next === 'e' && i + 1 === len - 1)) {
      addPoint(i);
    }
  }

  const sorted = Array.from(points).sort((a, b) => a - b);
  if (cache.size > 20_000) cache.clear();
  cache.set(lower, sorted);
  return sorted;
}
