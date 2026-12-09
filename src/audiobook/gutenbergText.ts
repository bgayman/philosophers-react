export interface LibriVoxGutenbergText {
  gutenbergID: number;
  firstSection: number;
}

export interface AudiobookSectionItem {
  id: string;
  title?: string | null;
  listenURL?: string | null;
  playtime?: string | null;
  sectionNumber: string;
  language?: string | null;
  readers?: Array<{ displayName?: string | null; readerID?: string | null }> | null;
}

export interface ActiveAudiobookMeta {
  id: string;
  title: string;
  language?: string | null;
  totalTimeSecs?: number;
  sections: AudiobookSectionItem[];
  gutenbergTexts: LibriVoxGutenbergText[];
  philosopherName: string;
  philosopherUsername: string;
}

export interface GutenbergTextMatch {
  gutenbergID: number;
  firstSection: number;
  /** Inclusive 0-based start section index. */
  sectionStart: number;
  /** Exclusive 0-based end section index. */
  sectionEnd: number;
}

/**
 * Direct TypeScript port of iOS `LibriVoxBook.gutenbergText(forSection:)`.
 * Returns the Gutenberg text read by 0-based `sectionIndex`, along with the
 * half-open `[sectionStart, sectionEnd)` range of sections reading that text.
 */
export function findGutenbergTextForSection(
  gutenbergTexts: LibriVoxGutenbergText[] | null | undefined,
  sectionIndex: number,
  sectionCount: number
): GutenbergTextMatch | null {
  if (!gutenbergTexts || gutenbergTexts.length === 0) return null;
  const sorted = [...gutenbergTexts].sort((a, b) => a.firstSection - b.firstSection);
  const effectiveCount = sectionCount > 0 ? sectionCount : Number.MAX_SAFE_INTEGER;
  for (let i = 0; i < sorted.length; i++) {
    const text = sorted[i];
    const start = Math.max(0, text.firstSection - 1);
    const end = i + 1 < sorted.length ? Math.max(start, sorted[i + 1].firstSection - 1) : effectiveCount;
    if ((sectionIndex >= start && sectionIndex < end) || (i === 0 && sectionIndex < start)) {
      return {
        gutenbergID: text.gutenbergID,
        firstSection: text.firstSection,
        sectionStart: start,
        sectionEnd: end,
      };
    }
  }
  return null;
}

export function sortAudiobookSections<T extends { sectionNumber: string }>(sections: T[]): T[] {
  return [...sections].sort((a, b) => {
    const na = parseInt(a.sectionNumber, 10);
    const nb = parseInt(b.sectionNumber, 10);
    const va = Number.isNaN(na) ? Number.MAX_SAFE_INTEGER : na;
    const vb = Number.isNaN(nb) ? Number.MAX_SAFE_INTEGER : nb;
    return va - vb;
  });
}
