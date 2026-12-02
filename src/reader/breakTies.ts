/**
 * Direct TypeScript port of iOS `Misc/BreakTies.swift`.
 * Computes Knuth–Plass non-breaking space penalties so titles ("Mr. Locke"), citations ("p. 42"),
 * initials ("J. S. Mill"), dates ("May 5"), and short words ("a", "I") avoid awkward line endings.
 */

export const BreakTieStrength = {
  TIE: 1000,
  NAME: 300,
  SHORT_WORD: 50,
} as const;

const TITLES = new Set([
  'mr.', 'mrs.', 'messrs.', 'mme.', 'mlle.', 'dr.', 'st.', 'mt.', 'prof.',
  'rev.', 'hon.', 'gen.', 'col.', 'capt.', 'lt.', 'sr.', 'jr.', 'm.',
]);

const NUMBERED_ABBREVIATIONS = new Set([
  'p.', 'pp.', 'vol.', 'vols.', 'no.', 'nos.', 'ch.', 'chap.',
  'sect.', 'sec.', 'art.', 'fig.', 'bk.', 'lib.', 'pt.', 'ed.',
  'l.', 'll.', 'v.', 'vv.', 'n.', 'nn.', 'prop.', 'a.d.', 'b.c.',
]);

const NUMBERED_WORDS = new Set([
  'page', 'pages', 'chapter', 'chapters', 'book', 'books', 'part',
  'section', 'sections', 'volume', 'volumes', 'article', 'note',
  'line', 'lines', 'verse', 'proposition', 'theorem', 'letter',
  'canto', 'act', 'scene', 'lecture', 'essay', 'number', 'figure',
  'appendix', 'corollary', 'lemma', 'definition', 'axiom',
]);

const UNITS = new Set([
  'per', 'percent', 'years', 'feet', 'foot', 'miles', 'inches', 'pounds',
  'a.d.', 'b.c.', 'a.d', 'b.c', "o'clock", 'degrees', 'cubits', 'stadia',
]);

const LEANING_ABBREVIATIONS = new Set(['cf.', 'viz.', 'i.e.', 'e.g.', 'ibid.', 'op.', 'vs.']);

const MONTHS = new Set([
  'january', 'february', 'march', 'april', 'may', 'june', 'july', 'august',
  'september', 'october', 'november', 'december', 'jan.', 'feb.', 'mar.',
  'apr.', 'jun.', 'jul.', 'aug.', 'sep.', 'sept.', 'oct.', 'nov.', 'dec.',
]);

const HEADING_WORDS = new Set([
  'of', 'the', 'a', 'an', 'on', 'in', 'that', 'this', 'how', 'what',
  'general', 'introduction', 'and', 'to', 'concerning', 'whether', 'it', 'if',
  'we', 'there', 'but', 'as', 'for', 'all', 'by', 'with', 'from', 'is',
]);

function trimEdgePunctuation(s: string): string {
  return s.replace(/^["'“”‘’([{]+|["'“”‘’([{]+$/g, '');
}

function trimTrailingWordPunctuation(s: string): string {
  return s.replace(/["'“”‘’)\]},;:.]+$/g, '');
}

function isUpperStart(s: string): boolean {
  if (!s) return false;
  const ch = s[0];
  return ch !== ch.toLowerCase() && ch === ch.toUpperCase();
}

function isDigitStart(s: string): boolean {
  return /^[0-9]/.test(s);
}

function isInitial(word: string): boolean {
  return word.length === 2 && isUpperStart(word) && word[1] === '.';
}

function isRomanNumeral(word: string): boolean {
  if (!word || word.length > 8) return false;
  if (/^[IVXLCDM]+$/.test(word)) return true;
  if (/^[ivx]+$/.test(word)) return true;
  return false;
}

function strengthBetween(rawBefore: string, rawAfter: string): number {
  const before = trimEdgePunctuation(rawBefore);
  const after = trimEdgePunctuation(rawAfter);
  if (!before || !after) return 0;

  const lower = before.toLowerCase();
  const beforeStartsUpper = isUpperStart(before);
  const afterStartsUpper = isUpperStart(after);
  const afterStartsDigit = isDigitStart(after);
  const afterWord = trimTrailingWordPunctuation(after);
  const afterLower = afterWord.toLowerCase();
  const afterIsNumeral = afterStartsDigit || isRomanNumeral(afterWord);

  // "May 5", "Dec. 25", "July 1789"
  if (MONTHS.has(lower) && beforeStartsUpper && afterStartsDigit) return BreakTieStrength.TIE;
  // "14 July"
  if (/^\d{1,2}$/.test(before)) {
    const day = parseInt(before, 10);
    if (day >= 1 && day <= 31 && afterStartsUpper && MONTHS.has(afterLower)) return BreakTieStrength.TIE;
  }
  // "May 5, 1789"
  if (before.endsWith(',') && /^\d{1,2},$/.test(before)) {
    const day = parseInt(before.slice(0, -1), 10);
    if (day >= 1 && day <= 31 && /^\d{4}$/.test(afterWord)) return BreakTieStrength.NAME;
  }

  // "§ 12", "¶ 3"
  if (before === '§' || before === '¶' || before === '§§') return BreakTieStrength.TIE;
  // "Mr. Locke", "St. Augustine"
  if (TITLES.has(lower) && afterStartsUpper) return BreakTieStrength.TIE;
  // "J. S. Mill"
  if (
    isInitial(before) &&
    afterStartsUpper &&
    !HEADING_WORDS.has(afterLower) &&
    (afterWord !== afterWord.toUpperCase() || afterWord.length === 1 || isInitial(after))
  ) {
    return BreakTieStrength.TIE;
  }
  // "p. 42", "vol. ii."
  if (NUMBERED_ABBREVIATIONS.has(lower) && (afterIsNumeral || isInitial(after))) {
    return BreakTieStrength.TIE;
  }
  // "Chapter IV", "page 12", "Book XII"
  if (NUMBERED_WORDS.has(lower) && afterIsNumeral) return BreakTieStrength.TIE;
  // "Henry VIII", "Louis XIV"
  if (
    beforeStartsUpper &&
    !/[^A-Za-zÀ-ÖØ-öø-ÿ]/.test(before) &&
    afterWord.length >= 2 &&
    isRomanNumeral(afterWord)
  ) {
    return BreakTieStrength.TIE;
  }
  // "1781 A.D.", "20 per cent"
  if (/^[0-9,]+$/.test(before) && UNITS.has(afterLower)) return BreakTieStrength.TIE;
  // "cf. Hume", "i.e. the"
  if (LEANING_ABBREVIATIONS.has(lower)) return BreakTieStrength.NAME;
  // "a" or "I" ending a line
  if (before === 'a' || before === 'A' || before === 'I') return BreakTieStrength.SHORT_WORD;

  return 0;
}

/**
 * Returns a map of space character offsets in `text` to Knuth–Plass break penalties.
 */
export function computeBreakTiePenalties(text: string): Map<number, number> {
  const penalties = new Map<number, number>();
  const len = text.length;
  const isBreakable = (ch: string) => ch === ' ' || ch === '\n' || ch === '\u2028';

  for (let i = 1; i < len - 1; i++) {
    if (text[i] !== ' ' || isBreakable(text[i - 1]) || isBreakable(text[i + 1])) continue;
    let start = i - 1;
    while (start > 0 && !isBreakable(text[start - 1])) start--;
    let end = i + 1;
    while (end < len && !isBreakable(text[end])) end++;

    const before = text.slice(start, i);
    const after = text.slice(i + 1, end);
    const strength = strengthBetween(before, after);
    if (strength > 0) {
      penalties.set(i, Math.max(penalties.get(i) ?? 0, strength));
    }
  }
  return penalties;
}
